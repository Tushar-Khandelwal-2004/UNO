import { createGame, DEFAULT_GAME_SETTINGS } from "../src/index.js";
import { createRoomRuntime, type Room, type TimeoutHandle } from "../../../apps/realtime/src/room-runtime.js";
import type { BotLevel } from "@uno/protocol";

export function setup(seed: number, levels: BotLevel[], rules: number) {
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
    game: createGame(seats.map(({ id, displayName }) => ({ id, displayName })), {
      settings, random, ultimateIds: seats.filter(p => p.botLevel === "Ultimate").map(p => p.id),
    }),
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

export function simulate(seed: number, levels: BotLevel[], rules: number) {
  const { room, restore, step } = setup(seed, levels, rules);
  restore();
  for (let actions = 0; actions < 2000; actions++) {
    step();
    if (room.lastWinner) return levels[Number(room.lastWinner.id)];
  }
  throw Error("Game failed to finish");
}
