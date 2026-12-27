import { afterEach, describe, expect, it, vi } from "vitest";
import { io as connect, type Socket } from "socket.io-client";
import { createRealtimeServer, type RealtimeServer, type Room } from "../../../apps/realtime/src/server.js";
import { createRoomRuntime } from "../../../apps/realtime/src/room-runtime.js";
import type { PublicRoom } from "@uno/protocol";

type AckResult = { ok: boolean; room?: PublicRoom; code?: string; message?: string };
type Match = { url: string; runtime: RealtimeServer; sockets: Socket[]; roomCode: string };
const openSockets: Socket[] = [];
const runtimes: RealtimeServer[] = [];

function emitAck(socket: Socket, event: string, payload?: unknown): Promise<AckResult> {
  return new Promise((resolve) => payload === undefined ? socket.emit(event, resolve) : socket.emit(event, payload, resolve));
}

async function socketFor(url: string, id: string): Promise<Socket> {
  const socket = connect(url, { auth: { guestId: id }, transports: ["websocket"] });
  openSockets.push(socket);
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", () => resolve());
    socket.once("connect_error", reject);
  });
  return socket;
}

async function createMatch(count = 3, options: Parameters<typeof createRealtimeServer>[0] = {}): Promise<Match> {
  const runtime = createRealtimeServer({ logger: false, ...options });
  runtimes.push(runtime);
  const port = await runtime.start(0, "127.0.0.1");
  const url = `http://127.0.0.1:${port}`;
  const sockets = await Promise.all(Array.from({ length: count }, (_, index) => socketFor(url, `settings-test-p${index + 1}`)));
  const created = await emitAck(sockets[0]!, "room:create", { displayName: "P1" });
  if (!created.ok || !created.room) throw new Error(created.message ?? "create failed");
  for (let index = 1; index < count; index += 1) {
    const joined = await emitAck(sockets[index]!, "room:join", { roomCode: created.room.code, displayName: `P${index + 1}` });
    if (!joined.ok) throw new Error(joined.message ?? "join failed");
  }
  return { url, runtime, sockets, roomCode: created.room.code };
}

function roomOf(match: Match): Room {
  const room = match.runtime.rooms.get(match.roomCode);
  if (!room) throw new Error("room missing");
  return room;
}

async function disconnectPlayer(match: Match, index: number) {
  const client = match.sockets[index]!;
  const serverSocket = match.runtime.io.sockets.sockets.get(client.id!)!;
  const disconnected = new Promise<void>(resolve => serverSocket.once("disconnect", () => resolve()));
  client.disconnect();
  await disconnected;
  expect(roomOf(match).players[index]!.connected).toBe(false);
}

afterEach(async () => {
  for (const socket of openSockets.splice(0)) socket.disconnect();
  for (const runtime of runtimes.splice(0)) await runtime.close();
  vi.useRealTimers();
});

describe("room settings, kick, swap, and authoritative timers", () => {
  it.each(["wild", "wildDraw4"] as const)("only opens a missed UNO after a %s has a valid color", async (kind) => {
    const match = await createMatch(2);
    const [host, peer] = match.sockets as [Socket, Socket];
    await emitAck(host, "room:start");
    const room = roomOf(match);
    const player = room.game!.players[0]!;
    player.hand = [
      { id: "wild-play", kind, color: "wild" },
      { id: "keep", kind: "number", color: "blue", value: 3 },
    ];
    const catchUno = () => emitAck(peer, "game:call-uno", { targetPlayerId: player.id });
    expect((await emitAck(host, "game:play", { cardId: "wild-play" })).code).toBe("INVALID_MOVE");
    expect(room.unoMissed).toBeUndefined();
    expect((await catchUno()).code).toBe("INVALID_MOVE");
    expect(player.hand).toHaveLength(2);

    const played = await emitAck(host, "game:play", { cardId: "wild-play", chosenColor: "green" });
    expect(played.room?.game?.currentColor).toBe("green");
    expect(played.room?.game?.unoMissed?.playerId).toBe(player.id);
    expect((await catchUno()).ok).toBe(true);
    expect(player.hand).toHaveLength(1 + room.settings.unoPenaltyCards);
  });

  it("uses saved characters on creation and join while keeping existing seats on reconnect", async () => {
    const { sockets } = await createMatch(2);
    const host = { color: "Gold", eyes: "Happy", nose: "Tiny", mouth: "Grin" };
    const guest = { ...host, color: "Mint" };
    const created = await emitAck(sockets[0]!, "room:create", { displayName: "Host", character: host });
    expect(created.room?.players[0]?.character).toEqual(host);
    const join = (character: unknown) => emitAck(sockets[1]!, "room:join", {
      roomCode: created.room?.code, displayName: "Guest", character,
    });
    expect(await join({ ...guest, eyes: "invalid" })).toMatchObject({ code: "INVALID_INPUT" });
    expect((await join(guest)).room?.players.map(p => p.character)).toEqual([host, guest]);
    expect((await join(host)).room?.players[1]?.character).toEqual(guest);
  });

  it("lets guests customize only their own character before play", async () => {
    const { sockets } = await createMatch(2);
    const face = { color: "Mint", eyes: "Dizzy", nose: "Tiny", mouth: "Fangs" };
    const save = (value: unknown) => emitAck(sockets[1]!, "room:character", value);
    expect(await save({ ...face, playerId: "other" })).toMatchObject({ code: "INVALID_INPUT" });
    expect(await save({ ...face, eyes: "unknown" })).toMatchObject({ code: "INVALID_INPUT" });
    expect((await save(face)).ok).toBe(true);
    const started = await emitAck(sockets[0]!, "room:start");
    expect(started.room?.players.map(p => p.character)).toEqual([undefined, face]);
    expect(await save(face)).toMatchObject({ code: "ROOM_NOT_READY" });
  });

  it("skips offline players for manual and automatic host transfers", async () => {
    const match = await createMatch(3, { random: () => 0, hostDisconnectGraceMs: 10 });
    const room = roomOf(match);
    match.sockets[1]!.disconnect();
    await vi.waitFor(() => expect(room.players[1]!.connected).toBe(false));
    const result = await emitAck(match.sockets[0]!, "room:transfer-host", { playerId: room.players[1]!.id });
    expect(result.code).toBe("INVALID_INPUT");
    expect(room.hostId).toBe(room.players[0]!.id);
    match.sockets[0]!.disconnect();
    await vi.waitFor(() => expect(room.hostId).toBe("settings-test-p3"));
  });

  it.each(["leave", "disconnect"])("recovers host on reconnect after the last online host's %s", async (action) => {
    const match = await createMatch(3, { hostDisconnectGraceMs: 10 });
    const room = roomOf(match);
    match.sockets[1]!.disconnect();
    match.sockets[2]!.disconnect();
    await vi.waitFor(() => expect(room.players.filter(p => p.connected)).toHaveLength(1));
    if (action === "leave") await emitAck(match.sockets[0]!, "room:leave");
    else match.sockets[0]!.disconnect();
    await vi.waitFor(() => {
      expect(room.players.every(p => !p.connected)).toBe(true);
      expect(room.hostTransferAt).toBeUndefined();
    });
    const guest = await socketFor(match.url, "settings-test-p3");
    const joined = await emitAck(guest, "room:join", { roomCode: match.roomCode, displayName: "P3" });
    expect(joined.room?.players.filter(p => p.isHost).map(p => p.id)).toEqual(["settings-test-p3"]);
  });

  it("requires two connected players without removing anyone on a failed start", async () => {
    const match = await createMatch(2);
    match.sockets[1]!.disconnect();
    await vi.waitFor(() => expect(roomOf(match).players[1]!.connected).toBe(false));
    expect(await emitAck(match.sockets[0]!, "room:start")).toMatchObject({ ok: false, code: "ROOM_NOT_READY" });
    expect(roomOf(match).players).toHaveLength(2);
    expect(roomOf(match).status).toBe("open");
  });

  it("deals only to connected players and lets the others rejoin the next lobby", async () => {
    const match = await createMatch(3);
    const room = roomOf(match);
    match.sockets[1]!.disconnect();
    await vi.waitFor(() => expect(room.players[1]!.connected).toBe(false));
    const started = await emitAck(match.sockets[0]!, "room:start");
    expect(started.room?.players.map(p => p.displayName)).toEqual(["P1", "P3"]);
    expect(room.game?.players.map(p => p.id)).toEqual(["settings-test-p1", "settings-test-p3"]);
    const returning = await socketFor(match.url, "settings-test-p2");
    const join = () => emitAck(returning, "room:join", { roomCode: match.roomCode, displayName: "P2" });
    expect((await join()).code).toBe("ROOM_NOT_READY");
    await emitAck(match.sockets[2]!, "room:leave");
    expect((await join()).ok).toBe(true);
  });

  it("accepts valid host settings and rejects non-host or invalid settings", async () => {
    const match = await createMatch();
    const nonHost = await emitAck(match.sockets[1]!, "room:settings", { startingHand: 5 });
    expect(nonHost).toMatchObject({ ok: false, code: "NOT_HOST" });
    const invalid = await emitAck(match.sockets[0]!, "room:settings", { startingHand: 4, turnSeconds: 20 });
    expect(invalid).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    const valid = await emitAck(match.sockets[0]!, "room:settings", {
      startingHand: 5,
      turnSeconds: 15,
      stackDrawCards: true,
      unoPenaltyCards: 2,
      drawUntilPlayable: true,
      sevenZero: true,
    });
    expect(valid.ok).toBe(true);
    expect(valid.room?.settings).toEqual({ startingHand: 5, turnSeconds: 15, stackDrawCards: true, unoPenaltyCards: 2, drawUntilPlayable: true, sevenZero: true });
  });

  it("locks settings after the game starts and deals the configured hand size", async () => {
    const match = await createMatch(3);
    await emitAck(match.sockets[0]!, "room:settings", { startingHand: 5, turnSeconds: 0 });
    const started = await emitAck(match.sockets[0]!, "room:start");
    expect(started.ok).toBe(true);
    expect(started.room?.settings.startingHand).toBe(5);
    const room = roomOf(match);
    expect(room.game?.players.every((player) => player.hand.length === 5)).toBe(true);
    const locked = await emitAck(match.sockets[0]!, "room:settings", { startingHand: 10 });
    expect(locked).toMatchObject({ ok: false, code: "ROOM_NOT_READY" });
  });

  it("kicks a lobby player and blocks that guest from rejoining", async () => {
    const match = await createMatch(3);
    const kicked = new Promise<unknown>((resolve) => match.sockets[1]!.once("room:kicked", resolve));
    const result = await emitAck(match.sockets[0]!, "room:kick", { targetPlayerId: "settings-test-p2" });
    expect(result.ok).toBe(true);
    expect(await kicked).toEqual({ roomCode: match.roomCode, reason: "You were kicked by the host." });
    expect(roomOf(match).players.map((player) => player.id)).not.toContain("settings-test-p2");
    const blocked = await emitAck(match.sockets[1]!, "room:join", { roomCode: match.roomCode, displayName: "P2-again" });
    expect(blocked).toMatchObject({ ok: false, code: "ROOM_NOT_READY" });
  });

  it("enforces host-only kick and removes a player during a game", async () => {
    const match = await createMatch(3);
    await emitAck(match.sockets[0]!, "room:start");
    const rejected = await emitAck(match.sockets[1]!, "room:kick", { targetPlayerId: "settings-test-p3" });
    expect(rejected).toMatchObject({ ok: false, code: "NOT_HOST" });
    const kicked = await emitAck(match.sockets[0]!, "room:kick", { targetPlayerId: "settings-test-p3" });
    expect(kicked.ok).toBe(true);
    const room = roomOf(match);
    expect(room.players).toHaveLength(2);
    expect(room.game?.players).toHaveLength(2);
  });

  it.each(["leave", "kick"])("reopens the same room after a two-player %s", async (action) => {
    const match = await createMatch(2, { turnSeconds: 15 });
    const [host, guest] = match.sockets as [Socket, Socket];
    await emitAck(host, "room:start");
    const result = action === "leave"
      ? await emitAck(host, "room:leave")
      : await emitAck(host, "room:kick", { targetPlayerId: "settings-test-p2" });
    const winner = action === "leave" ? guest : host;
    const room = roomOf(match);
    expect(result.ok).toBe(true);
    expect(room.status).toBe("open");
    expect(room.lastWinner).toEqual({ id: room.players[0]!.id, displayName: action === "leave" ? "P2" : "P1" });
    expect(room.game).toBeUndefined();
    expect(room.turnTimer).toBeUndefined();
    expect(room.turnEndsAt).toBeUndefined();
    const newcomer = await socketFor(match.url, "settings-test-new");
    expect((await emitAck(newcomer, "room:join", { roomCode: match.roomCode, displayName: "New" })).ok).toBe(true);
    expect((await emitAck(winner, "room:start")).ok).toBe(true);
  });

  it("supports a seven swap and enforces swap authorization", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(3);
    await emitAck(match.sockets[0]!, "room:settings", { sevenZero: true, turnSeconds: 15 });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    const current = room.game!.players[room.game!.currentPlayerIndex]!;
    const target = room.game!.players.find((player) => player.id !== current.id)!;
    current.hand = [
      { id: "seven", color: "red", kind: "number", value: 7 },
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ];
    room.game!.discardPile = [{ id: "top", color: "red", kind: "number", value: 5 }];
    room.game!.currentColor = "red";
    room.game!.drawPile = [];
    const currentSocket = match.sockets.find((socket) => socket.id === room.players.find((player) => player.id === current.id)?.socketId)!;
    const played = await emitAck(currentSocket, "game:play", { cardId: "seven" });
    expect(played.ok).toBe(true);
    expect(played.room?.game?.pendingSwapPlayerId).toBe(current.id);
    expect(played.room?.game?.currentPlayerId).toBe(current.id);
    expect(room.game!.players.find((player) => player.id === current.id)!.hand[0]?.id).toBe("spare");
    const wrong = await emitAck(match.sockets.find((socket) => socket.id !== currentSocket.id)!, "game:swap", { targetPlayerId: target.id });
    expect(wrong).toMatchObject({ ok: false, code: "INVALID_MOVE" });
    const swapped = await emitAck(currentSocket, "game:swap", { targetPlayerId: target.id });
    expect(swapped.ok).toBe(true);
    expect(swapped.room?.game?.pendingSwapPlayerId).toBeUndefined();
    expect(swapped.room?.game?.currentPlayerId).toBe(target.id);
    expect(swapped.room?.game?.turnEndsAt! - swapped.room?.game?.serverTime!).toBe(15_000);
  });

  it("supports a no-timer room and preserves a deadline on non-turn state emits", async () => {
    vi.useFakeTimers({ now: 0 });
    const noTimer = await createMatch(2);
    await emitAck(noTimer.sockets[0]!, "room:settings", { turnSeconds: 0 });
    const startedNoTimer = await emitAck(noTimer.sockets[0]!, "room:start");
    expect(startedNoTimer.room?.game?.turnEndsAt).toBeUndefined();
    expect(roomOf(noTimer).turnTimer).toBeUndefined();

    const timed = await createMatch(2, { now: () => Date.now() });
    const timedStart = await emitAck(timed.sockets[0]!, "room:start");
    expect(timedStart.room!.game!.turnEndsAt! - timedStart.room!.game!.serverTime!).toBe(30_000);
    const room = roomOf(timed);
    const deadline = room.turnEndsAt;
    const reaction = await emitAck(timed.sockets[0]!, "player:reaction", { messageId: "😄" });
    expect(reaction.ok).toBe(true);
    expect(room.turnEndsAt).toBe(deadline);
    expect(reaction.room?.game?.serverTime).toBeDefined();
  });

  it.each([0, 15] as const)("skips a disconnected player after ten seconds with a %i second timer", async (turnSeconds) => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { turnSeconds });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    const game = room.game!;
    const count = game.players[0]!.hand.length;
    vi.advanceTimersByTime(12_000);
    await disconnectPlayer(match, 0);
    expect(room.turnEndsAt).toBe(22_000);
    vi.advanceTimersByTime(9_999);
    expect(game.currentPlayerIndex).toBe(0);
    vi.advanceTimersByTime(1);
    expect(game.currentPlayerIndex).toBe(1);
    expect(game.players[0]!.hand).toHaveLength(count);
    expect(room.turnEndsAt).toBe(turnSeconds ? 37_000 : undefined);
  });

  it.each([0, 15] as const)("resumes the remaining %i second timer on reconnect", async (turnSeconds) => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { turnSeconds });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    vi.advanceTimersByTime(4_000);
    await disconnectPlayer(match, 0);
    vi.advanceTimersByTime(8_000);
    const returning = await socketFor(match.url, "settings-test-p1");
    expect((await emitAck(returning, "room:join", { roomCode: match.roomCode, displayName: "P1" })).ok).toBe(true);
    expect(room.turnEndsAt).toBe(turnSeconds ? 23_000 : undefined);
    vi.advanceTimersByTime(10_999);
    expect(room.game!.currentPlayerIndex).toBe(0);
    vi.advanceTimersByTime(1);
    expect(room.game!.currentPlayerIndex).toBe(turnSeconds ? 1 : 0);
  });

  it("waits for an offline player's turn before starting grace and applies the whole stack", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { settings: { turnSeconds: 0, stackDrawCards: true } });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    const game = room.game!;
    await disconnectPlayer(match, 1);
    vi.advanceTimersByTime(20_000);
    expect(room.turnEndsAt).toBeUndefined();
    game.players[0]!.hand.push({ id: "stack", color: "red", kind: "draw2" });
    game.pendingDraw = 2;
    game.discardPile = [{ id: "top", color: "red", kind: "draw2" }];
    game.currentColor = "red";
    const count = game.players[1]!.hand.length;
    expect((await emitAck(match.sockets[0]!, "game:play", { cardId: "stack" })).ok).toBe(true);
    expect(room.turnEndsAt).toBe(30_000);
    vi.advanceTimersByTime(10_000);
    expect(game.players[1]!.hand).toHaveLength(count + 4);
    expect(game.pendingDraw).toBeUndefined();
    expect(game.currentPlayerIndex).toBe(0);
  });

  it("resolves an offline player's pending swap even without a turn timer", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(3, { settings: { turnSeconds: 0, sevenZero: true }, random: () => 0 });
    await emitAck(match.sockets[0]!, "room:start");
    const game = roomOf(match).game!;
    game.pendingSwapPlayerId = game.players[0]!.id;
    const targetHand = game.players[1]!.hand;
    await disconnectPlayer(match, 0);
    vi.advanceTimersByTime(10_000);
    expect(game.pendingSwapPlayerId).toBeUndefined();
    expect(game.players[0]!.hand).toEqual(targetHand);
    expect(game.currentPlayerIndex).toBe(1);
  });

  it("restores the original offline deadline from a serialized room with timers off", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { turnSeconds: 0 });
    await emitAck(match.sockets[0]!, "room:start");
    await disconnectPlayer(match, 0);
    const room = roomOf(match);
    vi.advanceTimersByTime(6_000);
    const snapshot = JSON.stringify(room, (key, value) => key.endsWith("Timer") ? undefined : value);
    clearTimeout(room.turnTimer);
    const restored: Room = { ...JSON.parse(snapshot), kickedGuestIds: new Set() };
    const runtime = createRoomRuntime({ findSocket: () => undefined, broadcast: () => {} });
    runtime.restore(restored);
    vi.advanceTimersByTime(3_999);
    expect(restored.game!.currentPlayerIndex).toBe(0);
    vi.advanceTimersByTime(1);
    expect(restored.game!.currentPlayerIndex).toBe(1);
    expect(restored.turnEndsAt).toBeUndefined();
  });

  it("fires a timeout once and clears it when the game ends", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2);
    await emitAck(match.sockets[0]!, "room:settings", { turnSeconds: 15 });
    await emitAck(match.sockets[0]!, "room:start");
    const beforeTimeoutPlayer = roomOf(match).game!.players[roomOf(match).game!.currentPlayerIndex]!.id;
    vi.advanceTimersByTime(15_000);
    expect(roomOf(match).game!.players[roomOf(match).game!.currentPlayerIndex]!.id).not.toBe(beforeTimeoutPlayer);
    const versionAfterTimeout = roomOf(match).game!.version;
    vi.advanceTimersByTime(1);
    expect(roomOf(match).game!.version).toBeGreaterThanOrEqual(versionAfterTimeout);
    const room = roomOf(match);
    room.game!.players[room.game!.currentPlayerIndex]!.hand = [{ id: "win", color: room.game!.currentColor as "red" | "yellow" | "green" | "blue", kind: "number", value: 7 }];
    room.game!.discardPile = [{ id: "top-win", color: room.game!.currentColor as "red" | "yellow" | "green" | "blue", kind: "number", value: 5 }];
    const currentId = getCurrentPlayerId(room);
    const currentSocket = match.sockets.find((socket) => room.players.find((player) => player.id === currentId)?.socketId === socket.id)!;
    await emitAck(currentSocket, "game:play", { cardId: "win" });
    expect(room.turnTimer).toBeUndefined();
  });

  it("does not double-fire when a draw arrives at the timer boundary", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2);
    await emitAck(match.sockets[0]!, "room:settings", { turnSeconds: 15 });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    const current = room.game!.players[room.game!.currentPlayerIndex]!;
    room.game!.drawPile = [{ id: "boundary-draw", color: "red", kind: "number", value: 9 }];
    room.game!.currentColor = "red";

    vi.advanceTimersByTime(14_999);
    const draw = await emitAck(match.sockets[0]!, "game:draw");
    expect(draw.ok).toBe(true);
    expect(room.game!.players[room.game!.currentPlayerIndex]!.id).toBe(current.id);
    vi.advanceTimersByTime(1);
    expect(room.game!.players[room.game!.currentPlayerIndex]!.id).not.toBe(current.id);
    expect(room.turnEndsAt).toBe(30_000);
  });

  it("chooses a random target when a seven swap times out", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(3, { turnSeconds: 15, random: () => 0 });
    await emitAck(match.sockets[0]!, "room:settings", { sevenZero: true });
    await emitAck(match.sockets[0]!, "room:start");
    const room = roomOf(match);
    const current = room.game!.players[room.game!.currentPlayerIndex]!;
    const target = room.game!.players.find((player) => player.id !== current.id)!;
    current.hand = [
      { id: "timeout-seven", color: "red", kind: "number", value: 7 },
      { id: "timeout-spare", color: "blue", kind: "number", value: 1 },
    ];
    target.hand = [{ id: "timeout-target", color: "green", kind: "number", value: 2 }];
    room.game!.discardPile = [{ id: "timeout-top", color: "red", kind: "number", value: 5 }];
    room.game!.currentColor = "red";
    const currentSocket = match.sockets.find((socket) => socket.id === room.players.find((player) => player.id === current.id)?.socketId)!;

    const played = await emitAck(currentSocket, "game:play", { cardId: "timeout-seven" });
    expect(played.room?.game?.pendingSwapPlayerId).toBe(current.id);
    vi.advanceTimersByTime(15_000);

    expect(room.game!.pendingSwapPlayerId).toBeUndefined();
    expect(room.game!.currentPlayerIndex).not.toBe(room.game!.players.findIndex((player) => player.id === current.id));
    expect(room.game!.players.find((player) => player.id === current.id)!.hand[0]?.id).toBe("timeout-target");
  });

  it("rejects the non-public two-second timer override in production", () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      expect(() => createRealtimeServer({ turnSeconds: 2 as never })).toThrow("unavailable in production");
      expect(() => createRealtimeServer({ settings: { turnSeconds: 2 as never } })).toThrow("unavailable in production");
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});

function getCurrentPlayerId(room: Room): string {
  return room.game!.players[room.game!.currentPlayerIndex]!.id;
}

describe("bot seats", () => {
  it("randomly picks unused names and rejects duplicate human and bot names regardless of case", async () => {
    const match = await createMatch(1, { random: () => 0.99 });
    const host = match.sockets[0]!;
    const join = (socket: Socket, displayName: string) =>
      emitAck(socket, "room:join", { roomCode: match.roomCode, displayName });
    const guest = await socketFor(match.url, "guest");
    expect((await join(guest, " p1 ")).code).toBe("NAME_TAKEN");
    expect((await join(guest, "oRbIt")).ok).toBe(true);
    const add = () => emitAck(host, "room:add-bot", { level: "Dumb" });
    expect((await add()).room?.players[2]?.displayName).toBe("Luna");
    const late = await socketFor(match.url, "late");
    expect((await join(late, "LUNA")).code).toBe("NAME_TAKEN");
    expect((await join(guest, "oRbIt")).ok).toBe(true);
    for (let i = 0; i < 5; i++) expect((await add()).ok).toBe(true);
    expect(new Set(roomOf(match).players.map(p => p.displayName.toLowerCase())).size).toBe(8);
  });

  it("randomizes a character on each bot addition and keeps it through match start", async () => {
    const random = vi.fn(() => 0);
    const { sockets } = await createMatch(1, { random });
    const host = sockets[0]!;
    const add = async () => (await emitAck(host, "room:add-bot", { level: "Hard" })).room!.players;
    const first = (await add())[1]!;
    expect(first.character).toEqual({ color: "Gold", eyes: "Round", nose: "Button", mouth: "Smile" });
    const second = (await add())[2]!;
    expect(second.character?.color).toBe("Coral");

    await emitAck(host, "room:kick", { targetPlayerId: first.id });
    random.mockReturnValueOnce(0).mockReturnValue(0.99);
    const players = await add();
    expect(players[2]?.displayName).toBe(first.displayName);
    expect(players[2]?.character).toEqual({ color: "Lime", eyes: "Tears", nose: "None", mouth: "Drool" });
    expect(players[1]?.character).toEqual(second.character);
    const started = await emitAck(host, "room:start");
    expect(started.room?.players.map(p => p.character)).toEqual(players.map(p => p.character));
  });

  it("reserves seats, checks levels and limits changes to the lobby host", async () => {
    const match = await createMatch(2);
    const [host, guest] = match.sockets as [Socket, Socket];
    const add = (level: string) => emitAck(host, "room:add-bot", { level });
    expect((await emitAck(guest, "room:add-bot", { level: "Dumb" })).code).toBe("NOT_HOST");
    expect((await add("Unknown")).code).toBe("INVALID_INPUT");
    for (let i = 0; i < 6; i++) expect((await add(i % 2 ? "Dumb" : "Moderate")).ok).toBe(true);
    const room = roomOf(match);
    const bot = room.players[2]!;
    expect(new Set(room.players.map(p => p.displayName)).size).toBe(8);
    expect(room.players.filter(p => p.connected)).toHaveLength(2);
    expect((await add("Dumb")).code).toBe("ROOM_FULL");
    const late = await socketFor(match.url, "late-guest");
    const join = () => emitAck(late, "room:join", { roomCode: match.roomCode, displayName: "Late" });
    expect((await join()).code).toBe("ROOM_FULL");
    const impostor = await socketFor(match.url, bot.id);
    expect((await emitAck(impostor, "room:join", { roomCode: match.roomCode, displayName: "Test" })).ok).toBe(false);
    expect((await emitAck(host, "room:transfer-host", { playerId: bot.id })).ok).toBe(false);
    const remove = (socket: Socket, targetPlayerId: string) => emitAck(socket, "room:kick", { targetPlayerId });
    expect((await remove(guest, bot.id)).code).toBe("NOT_HOST");
    expect((await remove(host, bot.id)).ok).toBe(true);
    expect((await join()).ok).toBe(true);
    expect((await emitAck(host, "room:start")).ok).toBe(true);
    expect((await add("Dumb")).code).toBe("ROOM_NOT_READY");
    expect((await remove(host, room.players[2]!.id)).code).toBe("ROOM_NOT_READY");
    await emitAck(host, "room:leave");
    expect(room.players.find(p => p.id === room.hostId)?.connected).toBe(true);
  });

  it("keeps a bot at start, restores its deadline, pauses, resumes and expires", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { turnSeconds: 0 });
    const host = match.sockets[0]!;
    await disconnectPlayer(match, 1);
    await emitAck(host, "room:add-bot", { level: "Hard" });
    const start = await emitAck(host, "room:start");
    expect(start.room?.players).toHaveLength(2);
    expect(start.room?.players[1]).toMatchObject({ connected: false, botLevel: "Hard", isHost: false });
    const room = roomOf(match);
    await emitAck(host, "game:draw");
    if (room.game!.drewThisTurn) await emitAck(host, "game:pass");
    const state = await emitAck(host, "chat:send", { text: "hello" });
    expect(state.room?.game?.currentPlayerId).toBe(room.players[1]!.id);
    expect(state.room?.game?.turnEndsAt).toBeUndefined();
    const deadline = room.turnEndsAt!;
    expect(deadline).toBeGreaterThanOrEqual(1000);
    expect(deadline).toBeLessThanOrEqual(2000);
    vi.advanceTimersByTime(750);
    const snapshot = JSON.stringify(room, (key, value) => key.endsWith("Timer") ? undefined : value);
    const runtime = createRoomRuntime({ findSocket: () => undefined, broadcast: () => {} });
    const restored: Room = { ...JSON.parse(snapshot), kickedGuestIds: new Set() };
    runtime.restore(restored);
    const version = room.game!.version;
    await disconnectPlayer(match, 0);
    vi.advanceTimersByTime(deadline - 751);
    expect(restored.game!.version).toBe(version);
    vi.advanceTimersByTime(1);
    expect(restored.game!.version).toBeGreaterThan(version);
    runtime.clearRoomTimers(restored);
    vi.advanceTimersByTime(10000);
    expect(room.game!.version).toBe(version);
    const rejoined = await socketFor(match.url, room.players[0]!.id);
    expect((await emitAck(rejoined, "room:join", { roomCode: room.code, displayName: "P1" })).ok).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(room.game!.version).toBeGreaterThan(version);
    match.sockets[0] = rejoined;
    await disconnectPlayer(match, 0);
    vi.advanceTimersByTime(300000);
    expect(match.runtime.rooms.has(room.code)).toBe(false);
  });
});

describe("Ultimate rooms", () => {
  it("restores the opening turn and sends each socket only its own hand", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await createMatch(2, { random: () => 0.32, settings: { sevenZero: true, drawUntilPlayable: true } });
    const [host, guest] = match.sockets as [Socket, Socket];
    const room = roomOf(match);
    const privateHands = match.sockets.map(socket => new Promise<unknown>(resolve => socket.once("player:hand", resolve)));
    await emitAck(host, "room:add-bot", { level: "Ultimate" });
    const started = await emitAck(host, "room:start");
    const game = room.game!;
    const bot = game.players[2]!;
    expect(started.room?.game?.currentPlayerId).toBe(bot.id);
    expect(room.turnEndsAt).toBeGreaterThanOrEqual(1850);
    expect(room.turnEndsAt).toBeLessThanOrEqual(2000);
    expect(started.room?.game?.turnEndsAt).toBeUndefined();
    expect(await Promise.all(privateHands)).toEqual(game.players.slice(0, 2).map(p => p.hand));
    const json = JSON.stringify(started.room);
    expect(json).not.toContain("ultimateIds");
    for (const card of bot.hand) expect(json).not.toContain(JSON.stringify(card.id));

    vi.advanceTimersByTime(500);
    const saved: Room = {
      ...JSON.parse(JSON.stringify(room, (key, value) => key.endsWith("Timer") ? undefined : value)),
      kickedGuestIds: new Set(),
    };
    const runtime = createRoomRuntime({ findSocket: () => undefined, broadcast: () => {} }, { random: () => 0.32 });
    runtime.restore(saved);
    vi.advanceTimersByTime(saved.turnEndsAt! - 501);
    expect(saved.game!.players[2]!.hand).toHaveLength(7);
    vi.advanceTimersByTime(1);
    expect(saved.game!.players[2]!.hand).toHaveLength(6);
    expect(saved.game!.discardPile).toEqual(game.discardPile);
    runtime.clearRoomTimers(saved);

    // Force a missed call and put forbidden cards at the front of the draw order.
    const offender = game.players[0]!;
    game.drawPile.unshift(...offender.hand.splice(1));
    game.drawPile.sort((a, b) => Number(a.kind === "number") - Number(b.kind === "number"));
    room.unoMissed = { playerId: offender.id, openedAt: Date.now() };
    expect((await emitAck(guest, "game:call-uno", { targetPlayerId: offender.id })).ok).toBe(true);
    expect(offender.hand).toHaveLength(5);
    await disconnectPlayer(match, 1);
    vi.advanceTimersByTime(600000);
    for (const seat of game.players.slice(0, 2)) {
      expect(seat.hand.every(c => c.kind === "wild" ||
        (c.kind === "number" && c.value !== 0 && c.value !== 7))).toBe(true);
    }
    expect(room.lastWinner?.id).toBe(bot.id);
  });
});
