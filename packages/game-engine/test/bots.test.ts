import { expect, it } from "vitest";
import { createGame, DEFAULT_GAME_SETTINGS } from "../src/index.js";
import { createRoomRuntime, type Room, type TimeoutHandle } from "../../../apps/realtime/src/room-runtime.js";
import type { BotLevel } from "@uno/protocol";

function setup(seed: number, levels: BotLevel[], rules: number) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  let next: (() => void) | undefined;
  const runtime = createRoomRuntime({ findSocket: () => undefined, broadcast: () => {} }, {
    random,
    now: () => 0,
    setTimeout(callback, delay) {
      if (delay < 1000 || delay > 2000) throw Error("Unexpected turn delay");
      next = callback;
      return 1 as unknown as TimeoutHandle;
    },
    clearTimeout() { next = undefined; },
  });
  const settings = {
    ...DEFAULT_GAME_SETTINGS,
    startingHand: rules < 8 ? 7 : 5 + Math.floor((rules - 8) / 16),
    unoPenaltyCards: rules >= 8 && (rules & 8) ? 2 as const : 4 as const,
    stackDrawCards: Boolean(rules & 1),
    sevenZero: Boolean(rules & 2),
    drawUntilPlayable: Boolean(rules & 4),
  };
  const seats = levels.map((botLevel, i) => ({
    id: String(i), displayName: String(i), botLevel, connected: false, socketId: "", unoCalled: false,
  }));
  // Keep a connected observer outside the engine so every turn uses the real bot scheduler.
  const room: Room = {
    code: "ABCDEF", status: "in_game", timerToken: 0, nextNoticeId: 1, settings, kickedGuestIds: new Set(),
    players: [...seats, { id: "observer", displayName: "Observer", connected: true, socketId: "observer", unoCalled: false }],
    memory: { clues: [], played: [], recycle: 0 },
    game: createGame(seats.map(({ id, displayName }) => ({ id, displayName })), { settings, random }),
  };
  return {
    room,
    restore: () => runtime.restore(room),
    step() {
      if (!next) throw Error("Missing bot turn");
      const version = room.game!.version;
      next();
      if (room.game && room.game.version <= version) throw Error("Turn made no progress");
    },
  };
}

function simulate(seed: number, levels: BotLevel[], rules: number) {
  const { room, restore, step } = setup(seed, levels, rules);
  restore();
  for (let actions = 0; actions < 2000; actions++) {
    step();
    if (room.lastWinner) return levels[Number(room.lastWinner.id)];
  }
  throw Error("Game failed to finish");
}

it("finishes mixed tables under all eight rule combinations", () => {
  for (let i = 0; i < 160; i++) {
    const levels: BotLevel[] = ["Dumb", "Moderate", "Hard", "Extreme"];
    simulate(i + 1, Array.from({ length: 3 + Math.floor(i / 8) % 6 }, (_, j) => levels[(j + i) % 4]!), i % 8);
  }
}, 30000);

it("wins clearly more often with Moderate on both sides of the same deals", () => {
  let wins = 0;
  for (let seed = 1; seed <= 500; seed++) {
    if (simulate(seed, ["Dumb", "Moderate"], seed % 8) === "Moderate") wins++;
    if (simulate(seed, ["Moderate", "Dumb"], seed % 8) === "Moderate") wins++;
  }
  console.info("Moderate wins", wins, "of 1000");
  expect(wins).toBeGreaterThan(600);
}, 30000);

it.each<[BotLevel, BotLevel]>([["Hard", "Moderate"], ["Extreme", "Hard"]])(
  "%s vs %s on paired deals", (upper, lower) => {
    let wins = 0;
    // Six starting sizes × two penalties × eight rule sets × 25 paired deals.
    for (let i = 0; i < 2400; i++) {
      const rules = 8 + i % 96;
      const seed = 10001 + i;
      if (simulate(seed, [upper, lower], rules) === upper) wins++;
      if (simulate(seed, [lower, upper], rules) === upper) wins++;
    }
    console.info(upper, wins, "of 4800");
    expect(wins).toBeGreaterThan(2400);
  }, 60000,
);

it.each(["Hard", "Extreme"] as const)("keeps %s decisions independent of hidden cards", level => {
  for (let seed = 1; seed <= 60; seed++) {
    function decision(changeHidden: boolean) {
      const { room, restore, step } = setup(seed, [level, "Moderate"], seed % 8);
      const game = room.game!;
      const opponent = game.players[1]!;
      if (changeHidden) {
        const replacement = game.drawPile.splice(0, opponent.hand.length);
        game.drawPile.unshift(...opponent.hand);
        game.drawPile.reverse();
        opponent.hand = replacement;
      }
      restore();
      step();
      return [game.discardPile.at(-1)?.id, game.currentColor];
    }
    // Draw results can differ. The chosen action and declared colour must agree.
    expect(decision(true)).toEqual(decision(false));
  }
});

it("moves public colour clues through swaps and rotations and forgets recycled cards", () => {
  const { room, restore, step } = setup(42, ["Extreme", "Hard", "Hard"], 2);
  const game = room.game!;
  room.memory!.clues = [{ id: "1", color: "blue" }];
  room.memory!.played = ["old"];
  game.pendingSwapPlayerId = "0";
  game.players[1]!.hand.length = 1;
  restore();
  step();
  expect(room.memory!.clues[0]?.id).toBe("0");
  game.currentColor = "red";
  game.players[1]!.hand = [{ id: "spare", color: "green", kind: "number", value: 2 },
    { id: "zero", color: "red", kind: "number", value: 0 }];
  game.drewThisTurn = true;
  step();
  expect(room.memory!.clues[0]?.id).toBe("1");
  game.drawPile = [];
  game.pendingDraw = 2;
  game.players[2]!.hand = [{ id: "test", color: "blue", kind: "number", value: 1 }];
  step();
  expect(room.memory!.played).toEqual(["zero"]);
});
