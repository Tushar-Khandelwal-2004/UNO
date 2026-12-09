import { afterEach, expect, it, vi } from "vitest";
import type { PublicRoom } from "@uno/protocol";
import { UnoRoom } from "../../../apps/realtime/worker/index.js";

// The Node test project sees the standard CacheStorage interface. The Worker
// also has Cloudflare's default cache, which this test does not use.
declare global {
  interface CacheStorage {
    readonly default: Cache;
  }
}

vi.mock("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(protected ctx: unknown, protected env: unknown) {}
  },
}));

afterEach(() => vi.useRealTimers());

it("keeps an earlier alarm across restore without expiring the next turn early", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);

  const entries = new Map<string, unknown>();
  let alarm: number | null = null;
  let ready: Promise<unknown> = Promise.resolve();
  const sockets: ReturnType<typeof client>[] = [];
  const storage = {
    get: async (key: string) => entries.get(key),
    put: async (key: string, value: unknown) => { entries.set(key, structuredClone(value)); },
    delete: async (key: string) => entries.delete(key),
    getAlarm: async () => alarm,
    setAlarm: vi.fn(async (value: number) => { alarm = value; }),
    deleteAlarm: async () => { alarm = null; },
    transaction: async (run: (tx: { put(key: string, value: unknown): Promise<void>; delete(key: string): Promise<boolean> }) => Promise<void>) => run(storage),
  };
  const ctx = {
    storage,
    blockConcurrencyWhile: (run: () => Promise<unknown>) => { ready = run(); },
    getWebSockets: (tag?: string) => sockets.filter((socket) => socket.open && (!tag || socket.id === tag)),
    abort: (reason: string) => { throw Error(reason); },
  };
  const env = { PRESENCE: { getByName: () => ({ update: async () => {} }) } };
  function client(id: string, playerId = `player-${id}`) {
    const messages: Array<{ id?: number; result?: { ok: boolean; room: PublicRoom }; event?: string; payload?: unknown }> = [];
    return {
      id, open: true, messages,
      get readyState() { return this.open ? WebSocket.OPEN : WebSocket.CLOSED; },
      deserializeAttachment: () => ({ id, playerId, code: "0ABC23", canCreate: id === "host" }),
      send: (frame: string) => { messages.push(JSON.parse(frame)); },
      close() { this.open = false; },
    };
  }
  let object = new UnoRoom(ctx as never, env as never);
  await ready;
  const host = client("host");
  const guest = client("guest");
  sockets.push(host, guest);
  let sequence = 0;
  async function send(socket: ReturnType<typeof client>, event: string, payload?: unknown) {
    const id = ++sequence;
    await object.webSocketMessage(socket as never, JSON.stringify({ id, event, payload }));
    const result = socket.messages.find((frame) => frame.id === id)?.result;
    expect(result?.ok).toBe(true);
    return result!.room;
  }
  await send(host, "room:create", { displayName: "Host" });
  await send(guest, "room:join", { roomCode: "0ABC23", displayName: "Guest" });
  await send(host, "room:settings", { turnSeconds: 15 });
  const initial = await send(host, "room:start");
  const first = initial.game!.turnEndsAt!;
  expect(alarm).toBe(first);
  const player = initial.game!.currentPlayerId === "player-host" ? host : guest;
  const hand = [...player.messages].reverse().find((frame) => frame.event === "player:hand")!.payload as Array<{ id: string; color: string; kind: string; value?: number }>;
  const game = initial.game!;
  vi.setSystemTime(Date.now() + 2_000);
  const card = hand.find((candidate) => candidate.kind === "number" && (candidate.color === game.currentColor || game.topCard.kind === "number" && candidate.value === game.topCard.value));
  let advanced: PublicRoom;
  if (card) {
    advanced = await send(player, "game:play", { cardId: card.id });
  } else {
    advanced = await send(player, "game:draw");
    if (advanced.game!.drewThisTurn) advanced = await send(player, "game:pass");
  }
  const next = advanced.game!.turnEndsAt!;
  expect(next).toBeGreaterThan(first);
  expect(alarm).toBe(first);
  expect(storage.setAlarm).toHaveBeenCalledTimes(1);

  object = new UnoRoom(ctx as never, env as never);
  await ready;
  const rejoined = client("guest-reconnected", "player-guest");
  sockets.push(rejoined);
  const restored = await send(rejoined, "room:join", { roomCode: "0ABC23", displayName: "Guest" });
  expect(restored.game!.version).toBe(advanced.game!.version);
  expect(restored.game!.turnEndsAt).toBe(next);
  expect(rejoined.messages.some((frame) => frame.event === "player:hand")).toBe(true);

  vi.setSystemTime(first);
  alarm = null;
  await object.alarm();
  expect(alarm).toBe(next);
  expect((entries.get("room") as { turnEndsAt: number }).turnEndsAt).toBe(next);
  vi.setSystemTime(next);
  alarm = null;
  await object.alarm();
  expect(alarm).toBeGreaterThan(next);
});
