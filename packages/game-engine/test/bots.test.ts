import { expect, it } from "vitest";
import { createGame, DEFAULT_GAME_SETTINGS } from "../src/index.js";
import { createRoomRuntime, type Room, type TimeoutHandle } from "../../../apps/realtime/src/room-runtime.js";
import type { BotLevel } from "@uno/protocol";

function simulate(seed: number, levels: BotLevel[], rules: number) {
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
    game: createGame(seats.map(({ id, displayName }) => ({ id, displayName })), { settings, random }),
  };
  runtime.restore(room);
  for (let actions = 0; actions < 2000; actions++) {
    if (!next) throw Error("Missing bot turn");
    const version = room.game!.version;
    next();
    if (room.lastWinner) return levels[Number(room.lastWinner.id)];
    if (room.game!.version <= version) throw Error("Turn made no progress");
  }
  throw Error("Game failed to finish");
}

it("finishes mixed tables under all eight rule combinations", () => {
  for (let i = 0; i < 160; i++) {
    simulate(i + 1, Array.from({ length: 3 + Math.floor(i / 8) % 6 }, (_, j) => j % 2 ? "Moderate" : "Dumb"), i % 8);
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
