import { afterEach, describe, expect, it, vi } from "vitest";
import { io as connect, type Socket } from "socket.io-client";
import { createRealtimeServer, type RealtimeServer, type Room } from "../../../apps/realtime/src/server.js";
import type { PublicRoom } from "@uno/protocol";

type AckResult = {
  ok: boolean;
  room?: PublicRoom;
  code?: string;
  message?: string;
};

type TestMatch = {
  runtime: RealtimeServer;
  first: Socket;
  second: Socket;
  third?: Socket;
  roomCode: string;
};

const clients: Socket[] = [];
const runtimes: RealtimeServer[] = [];

function waitForConnect(socket: Socket): Promise<void> {
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve());
    socket.once("connect_error", reject);
  });
}

function emitAck(socket: Socket, event: string, payload?: unknown): Promise<AckResult> {
  return new Promise((resolve) => {
    if (payload === undefined) socket.emit(event, resolve);
    else socket.emit(event, payload, resolve);
  });
}

function roomOf(runtime: RealtimeServer, roomCode: string): Room {
  const room = runtime.rooms.get(roomCode);
  if (!room) throw new Error(`Missing test room ${roomCode}`);
  return room;
}

async function startMatch(options?: { unoPenaltyCards?: 2 | 4; sevenZero?: boolean; three?: boolean }): Promise<TestMatch> {
  const runtime = createRealtimeServer({ logger: false, settings: options ? { turnSeconds: 0, unoPenaltyCards: options.unoPenaltyCards ?? 4, sevenZero: options.sevenZero ?? false } : undefined });
  runtimes.push(runtime);
  const port = await runtime.start(0, "127.0.0.1");
  const first = connect(`http://127.0.0.1:${port}`, {
    auth: { guestId: "server-test-p1" },
    transports: ["websocket"],
  });
  const second = connect(`http://127.0.0.1:${port}`, {
    auth: { guestId: "server-test-p2" },
    transports: ["websocket"],
  });
  clients.push(first, second);
  await Promise.all([waitForConnect(first), waitForConnect(second)]);

  const created = await emitAck(first, "room:create", { displayName: "Alice" });
  if (!created.ok || !created.room) throw new Error(created.message ?? "Could not create test room");
  const roomCode = created.room.code;
  const joined = await emitAck(second, "room:join", { roomCode, displayName: "Bob" });
  if (!joined.ok) throw new Error(joined.message ?? "Could not join test room");
  let third: Socket | undefined;
  if (options?.three) {
    third = connect(`http://127.0.0.1:${port}`, { auth: { guestId: "server-test-p3" }, transports: ["websocket"] });
    clients.push(third);
    await waitForConnect(third);
    expect((await emitAck(third, "room:join", { roomCode, displayName: "Casey" })).ok).toBe(true);
  }
  const started = await emitAck(first, "room:start");
  if (!started.ok) throw new Error(started.message ?? "Could not start test room");
  return { runtime, first, second, third, roomCode };
}

function setCurrentPlayerHand(room: Room, playerId: string, hand: NonNullable<Room["game"]>["players"][number]["hand"]): void {
  if (!room.game) throw new Error("The test game has not started");
  room.game.players.forEach((player) => {
    if (player.id === playerId) player.hand = hand;
  });
  room.game.currentPlayerIndex = room.game.players.findIndex((player) => player.id === playerId);
  room.game.discardPile = [{ id: "test-top", color: "red", kind: "number", value: 5 }];
  room.game.currentColor = "red";
  room.game.drawPile = [];
  room.game.drewThisTurn = false;
}

afterEach(async () => {
  for (const client of clients.splice(0)) client.disconnect();
  for (const runtime of runtimes.splice(0)) await runtime.close();
  vi.useRealTimers();
});

describe("realtime server authoritative rules", () => {
  it("auto draws and passes on a turn timeout, then resets the next deadline", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    const currentPlayerId = room.game!.players[room.game!.currentPlayerIndex]!.id;
    const before = room.game!.players.find((player) => player.id === currentPlayerId)!.hand.length;

    vi.advanceTimersByTime(30_000);

    expect(room.game!.players.find((player) => player.id === currentPlayerId)!.hand).toHaveLength(before + 1);
    expect(room.game!.players[room.game!.currentPlayerIndex]!.id).not.toBe(currentPlayerId);
    expect(room.turnEndsAt).toBe(60_000);
  });

  it("only passes after a player has already drawn", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    const currentPlayer = room.game!.players[room.game!.currentPlayerIndex]!;
    room.game!.drawPile = [{ id: "playable-draw", color: room.game!.currentColor as "red" | "yellow" | "green" | "blue", kind: "number", value: 9 }];
    const before = currentPlayer.hand.length;

    const drawResult = await emitAck(match.first, "game:draw");
    expect(drawResult.ok).toBe(true);
    expect(room.game!.drewThisTurn).toBe(true);
    expect(room.game!.players[room.game!.currentPlayerIndex]!.id).toBe(currentPlayer.id);

    vi.advanceTimersByTime(30_000);

    expect(currentPlayer.hand).toHaveLength(before + 1);
    expect(room.game!.players[room.game!.currentPlayerIndex]!.id).not.toBe(currentPlayer.id);
    expect(room.game!.players.find((player) => player.id === currentPlayer.id)!.hand).toHaveLength(before + 1);
  });

  it("keeps the drawn card private and rejects a previously held match", async () => {
    const match = await startMatch({});
    const room = roomOf(match.runtime, match.roomCode);
    setCurrentPlayerHand(room, "server-test-p1", [{ id: "held", color: "red", kind: "skip" }]);
    room.game!.drawPile = [{ id: "private-draw", color: "red", kind: "number", value: 2 }];
    const received: unknown[] = [];
    match.second.onAny((event, payload) => received.push([event, payload]));
    const update = new Promise<void>(resolve => {
      match.second.on("room:state", (state: PublicRoom) => {
        if (state.game?.drewThisTurn) resolve();
      });
    });
    const draw = await emitAck(match.first, "game:draw");
    await update;
    expect(JSON.stringify(draw.room)).not.toContain("private-draw");
    expect((await emitAck(match.first, "game:play", { cardId: "held" })).code).toBe("INVALID_MOVE");
    expect((await emitAck(match.second, "game:pass")).ok).toBe(false);
    expect(JSON.stringify(received)).not.toContain("private-draw");
    expect((await emitAck(match.first, "game:pass")).ok).toBe(true);
  });

  it("rejects invalid wild colors and lets the player retry", async () => {
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    setCurrentPlayerHand(room, "server-test-p1", [{ id: "w", kind: "wild", color: "wild" }]);
    for (const chosenColor of ["purple", "wild", 1, null]) {
      const result = await emitAck(match.first, "game:play", { cardId: "w", chosenColor });
      expect(result.code).toBe("INVALID_INPUT");
      expect(room.game?.currentColor).toBe("red");
    }
    expect((await emitAck(match.first, "game:play", { cardId: "w", chosenColor: "blue" })).ok).toBe(true);
  });

  it("wins on the last card without opening missed UNO", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    setCurrentPlayerHand(room, "server-test-p1", [{ id: "winning-card", color: "red", kind: "number", value: 7 }]);

    const result = await emitAck(match.first, "game:play", { cardId: "winning-card" });

    expect(result.ok).toBe(true);
    expect(room.status).toBe("open");
    expect(room.game).toBeUndefined();
    expect(result.room?.lastWinner?.id).toBe("server-test-p1");
    expect(room.turnTimer).toBeUndefined();
    expect(room.turnEndsAt).toBeUndefined();
    expect(room.unoMissed).toBeUndefined();
    vi.advanceTimersByTime(5 * 60_000);
    expect(match.runtime.rooms.get(match.roomCode)).toBe(room);
  });

  const alice = "server-test-p1";
  const catchAlice = { targetPlayerId: alice };

  async function openMissedUno(match: TestMatch) {
    const room = roomOf(match.runtime, match.roomCode);
    setCurrentPlayerHand(room, alice, [
      { id: "leave-one", color: "red", kind: "number", value: 7 },
      { id: "remaining", color: "blue", kind: "number", value: 2 },
    ]);
    const played = await emitAck(match.first, "game:play", { cardId: "leave-one" });
    expect(played.ok).toBe(true);
    expect(played.room?.game?.unoMissed).toEqual({ playerId: alice, openedAt: Date.now() });
    return room;
  }

  it("opens missed UNO without starting a timer or penalizing after 60 seconds", async () => {
    vi.useFakeTimers({ now: 123 });
    const match = await startMatch({});
    const timerCount = vi.getTimerCount();
    const room = await openMissedUno(match);
    expect(vi.getTimerCount()).toBe(timerCount);
    vi.advanceTimersByTime(60_000);
    expect(room.unoMissed?.playerId).toBe(alice);
    expect(room.game!.players[0]!.hand).toHaveLength(1);
  });

  it.each([2, 4] as const)("applies a %i-card catch exactly once when two opponents catch together", async (unoPenaltyCards) => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({ unoPenaltyCards, three: true });
    const room = await openMissedUno(match);
    const notice = new Promise((resolve) => match.first.once("game:notice", resolve));
    const catches = await Promise.all([
      emitAck(match.second, "game:call-uno", catchAlice),
      emitAck(match.third!, "game:call-uno", catchAlice),
    ]);
    expect(catches.filter((result) => result.ok)).toHaveLength(1);
    expect(catches.find((result) => !result.ok)).toMatchObject({ code: "INVALID_MOVE" });
    expect(room.unoMissed).toBeUndefined();
    expect(room.game!.players[0]!.hand).toHaveLength(1 + unoPenaltyCards);
    expect(room.players[0]!.unoCalled).toBe(false);
    expect(await notice).toMatchObject({ type: "uno_penalty", playerId: alice, amount: unoPenaltyCards, text: `Alice draws ${unoPenaltyCards} for missing UNO` });
  });

  it("rejects early and closed catches and treats the offender's own action as a late self-call", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({});
    expect(await emitAck(match.second, "game:call-uno", catchAlice)).toMatchObject({ code: "INVALID_MOVE" });
    const room = await openMissedUno(match);
    const notice = new Promise((resolve) => match.second.once("game:notice", resolve));
    expect((await emitAck(match.first, "game:call-uno", catchAlice)).ok).toBe(true);
    expect(room.game!.players[0]!.hand).toHaveLength(1);
    expect(room.unoMissed).toBeUndefined();
    expect(room.players[0]!.unoCalled).toBe(true);
    expect(await notice).toMatchObject({ type: "uno_called", playerId: alice });
    expect(await emitAck(match.second, "game:call-uno", catchAlice)).toMatchObject({ code: "INVALID_MOVE" });
  });

  it("keeps missed UNO open through another player's draw and pass, then closes on the next play", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({});
    const room = await openMissedUno(match);
    room.game!.drawPile = [{ id: "drawn-red", color: "red", kind: "number", value: 4 }];
    expect((await emitAck(match.second, "game:draw")).room?.game?.unoMissed?.playerId).toBe(alice);
    expect((await emitAck(match.second, "game:pass")).room?.game?.unoMissed?.playerId).toBe(alice);
    room.game!.players[0]!.hand[0] = { id: "last-red", color: "red", kind: "number", value: 2 };
    expect((await emitAck(match.first, "game:play", { cardId: "last-red" })).room?.lastWinner).toEqual({ id: alice, displayName: "Alice" });
    expect(room.unoMissed).toBeUndefined();
  });

  it("returns every player to the same lobby after a win and starts a fresh game with updated rules", async () => {
    const match = await startMatch({ three: true });
    const room = roomOf(match.runtime, match.roomCode);
    const settings = { ...room.settings };
    setCurrentPlayerHand(room, alice, [{ id: "winning-red", color: "red", kind: "number", value: 2 }]);
    room.players[0]!.unoCalled = true;
    const lobbyStates = [match.first, match.second, match.third!].map((socket) => new Promise<PublicRoom>((resolve) => {
      const onState = (state: PublicRoom) => {
        if (state.status !== "open") return;
        socket.off("room:state", onState);
        resolve(state);
      };
      socket.on("room:state", onState);
    }));

    expect((await emitAck(match.first, "game:play", { cardId: "winning-red" })).ok).toBe(true);
    for (const lobby of await Promise.all(lobbyStates)) {
      expect(lobby).toMatchObject({ code: match.roomCode, status: "open", settings, lastWinner: { id: alice, displayName: "Alice" } });
      expect(lobby.game).toBeUndefined();
      expect(lobby.players.map(({ displayName, connected, isHost, cardCount, unoCalled }) => [displayName, connected, isHost, cardCount, unoCalled])).toEqual([
        ["Alice", true, true, 0, false], ["Bob", true, false, 0, false], ["Casey", true, false, 0, false],
      ]);
    }
    expect(room.cleanupAt).toBeUndefined();
    expect(room.turnEndsAt).toBeUndefined();
    expect(await emitAck(match.second, "room:settings", { startingHand: 5 })).toMatchObject({ code: "NOT_HOST" });
    expect((await emitAck(match.first, "room:settings", { startingHand: 5, turnSeconds: 30 })).ok).toBe(true);
    const rematch = await emitAck(match.first, "room:start");
    expect(rematch.room).toMatchObject({ code: match.roomCode, status: "in_game", settings: { startingHand: 5, turnSeconds: 30 } });
    expect(rematch.room?.lastWinner).toBeUndefined();
    expect(rematch.room?.players.map((player) => player.cardCount)).toEqual([5, 5, 5]);
    expect(rematch.room?.game?.turnEndsAt).toEqual(expect.any(Number));
  });

  it("closes missed UNO on an ordinary next play without a penalty", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({});
    const room = await openMissedUno(match);
    room.game!.players[1]!.hand = [
      { id: "next-play", color: "red", kind: "number", value: 8 },
      { id: "next-spare", color: "blue", kind: "number", value: 3 },
      { id: "extra-spare", color: "blue", kind: "number", value: 4 },
    ];
    const played = await emitAck(match.second, "game:play", { cardId: "next-play" });
    expect(played.ok).toBe(true);
    expect(played.room?.game?.unoMissed).toBeUndefined();
    expect(room.game!.players[0]!.hand).toHaveLength(1);
  });

  it("replaces a missed UNO on the next play that creates another one", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({});
    const room = await openMissedUno(match);
    room.game!.players[1]!.hand = [
      { id: "bob-play", color: "red", kind: "number", value: 8 },
      { id: "bob-keep", color: "blue", kind: "number", value: 3 },
    ];
    const played = await emitAck(match.second, "game:play", { cardId: "bob-play" });
    expect(played.room?.game?.unoMissed?.playerId).toBe("server-test-p2");
    expect(room.game!.players[0]!.hand).toHaveLength(1);
  });

  it("closes missed UNO when the offender draws", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({});
    const room = await openMissedUno(match);
    room.game!.currentPlayerIndex = 0;
    expect((await emitAck(match.first, "game:draw")).ok).toBe(true);
    expect(room.unoMissed).toBeUndefined();
    expect(room.game!.players[0]!.hand).toHaveLength(2);
  });

  it("closes missed UNO when the offender swaps into a larger hand", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({ sevenZero: true });
    const room = await openMissedUno(match);
    const swap = await emitAck(match.first, "game:swap", { targetPlayerId: "server-test-p2" });
    expect(swap.ok).toBe(true);
    expect(room.game!.players[0]!.hand.length).toBeGreaterThan(1);
    expect(room.unoMissed).toBeUndefined();
  });

  it.each(["leave", "kick"])("closes missed UNO on offender %s", async (action) => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch({ three: true });
    const room = await openMissedUno(match);
    if (action === "kick") {
      expect((await emitAck(match.first, "room:transfer-host", { playerId: "server-test-p2" })).ok).toBe(true);
      expect((await emitAck(match.second, "room:kick", catchAlice)).ok).toBe(true);
    } else {
      expect((await emitAck(match.first, "room:leave")).ok).toBe(true);
    }
    expect(room.status).toBe("in_game");
    expect(room.unoMissed).toBeUndefined();
  });

  it("accepts a pre-call with two cards and rejects a call with five", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    setCurrentPlayerHand(room, "server-test-p1", [
      { id: "two-a", color: "red", kind: "number", value: 7 },
      { id: "two-b", color: "blue", kind: "number", value: 2 },
    ]);

    const preCall = await emitAck(match.first, "game:call-uno", { targetPlayerId: "server-test-p1" });
    expect(preCall.ok).toBe(true);
    expect(room.players.find((player) => player.id === "server-test-p1")?.unoCalled).toBe(true);

    setCurrentPlayerHand(room, "server-test-p1", [
      { id: "five-a", color: "red", kind: "number", value: 1 },
      { id: "five-b", color: "red", kind: "number", value: 2 },
      { id: "five-c", color: "red", kind: "number", value: 3 },
      { id: "five-d", color: "red", kind: "number", value: 4 },
      { id: "five-e", color: "red", kind: "number", value: 5 },
    ]);
    room.players.find((player) => player.id === "server-test-p1")!.unoCalled = false;

    const rejected = await emitAck(match.first, "game:call-uno", { targetPlayerId: "server-test-p1" });
    expect(rejected.ok).toBe(false);
    expect(rejected.message).toContain("two cards");
  });

  it("delivers trimmed chat with server-assigned identity and limits spam", async () => {
    const { first, second } = await startMatch();
    for (const text of ["   ", "x".repeat(81), "one\ntwo"]) {
      expect((await emitAck(first, "chat:send", { text })).code).toBe("INVALID_INPUT");
    }
    const received = new Promise(resolve => second.once("chat:message", resolve));
    expect((await emitAck(first, "chat:send", { text: "  hi  ", displayName: "Bob" })).ok).toBe(true);
    expect((await emitAck(first, "chat:send", { text: "again" })).code).toBe("RATE_LIMITED");
    expect(await received).toEqual({ playerId: "server-test-p1", displayName: "Alice", text: "hi" });
  });

  it("enforces the emoji whitelist and one-second rate limit", async () => {
    vi.useFakeTimers({ now: 0 });
    const match = await startMatch();
    const room = roomOf(match.runtime, match.roomCode);
    const player = room.players.find((candidate) => candidate.id === "server-test-p1")!;

    const first = await emitAck(match.first, "player:reaction", { messageId: "😄" });
    expect(first.ok).toBe(true);
    expect(player.reaction).toBe("😄");

    const invalid = await emitAck(match.first, "player:reaction", { messageId: "Nice!" });
    expect(invalid.ok).toBe(false);
    expect(invalid.code).toBe("INVALID_INPUT");

    const limited = await emitAck(match.first, "player:reaction", { messageId: "😂" });
    expect(limited.ok).toBe(false);
    expect(limited.code).toBe("RATE_LIMITED");

    vi.advanceTimersByTime(1_000);
    const second = await emitAck(match.first, "player:reaction", { messageId: "😂" });
    expect(second.ok).toBe(true);
    expect(player.reaction).toBe("😂");

    vi.advanceTimersByTime(3_000);
    expect(player.reaction).toBeUndefined();
  });
});
