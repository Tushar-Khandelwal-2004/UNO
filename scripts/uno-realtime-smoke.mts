import { io as connect, type Socket } from "socket.io-client";
import assert from "node:assert/strict";
import { type Card } from "../packages/game-engine/src/index.ts";
import type { PublicRoom } from "../packages/protocol/src/index.ts";
import { createRealtimeServer, type RealtimeServer } from "../apps/realtime/src/server.ts";

type AckResult = {
  ok: boolean;
  room?: PublicRoom;
  code?: string;
  message?: string;
};

const TURN_SECONDS = 2;
const clients: Socket[] = [];
const observedHands = new Map<string, Card[]>();
const notices: Array<Record<string, unknown>> = [];
let latestRoom: PublicRoom | undefined;

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function emitAck(socket: Socket, event: string, payload?: unknown): Promise<AckResult> {
  return new Promise((resolve) => {
    if (payload === undefined) socket.emit(event, resolve);
    else socket.emit(event, payload, resolve);
  });
}

function attachClient(socket: Socket, playerId: string): void {
  clients.push(socket);
  socket.on("room:state", (room: PublicRoom) => {
    latestRoom = room;
  });
  socket.on("player:hand", (hand: Card[]) => {
    observedHands.set(playerId, hand);
  });
  socket.on("game:notice", (notice: Record<string, unknown>) => {
    notices.push(notice);
  });
}

async function connectClient(url: string, playerId: string): Promise<Socket> {
  const socket = connect(url, {
    auth: { guestId: playerId },
    transports: ["websocket"],
  });
  attachClient(socket, playerId);
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", () => resolve());
    socket.once("connect_error", reject);
  });
  return socket;
}

function roomOrThrow(): PublicRoom {
  if (!latestRoom?.game) throw new Error("The smoke room has no active game");
  return latestRoom;
}

function socketFor(playerId: string, first: Socket, second: Socket): Socket {
  if (playerId === "smoke-p1") return first;
  if (playerId === "smoke-p2") return second;
  throw new Error(`Unknown player ${playerId}`);
}

async function applyAck(result: AckResult): Promise<PublicRoom> {
  if (!result.ok || !result.room) throw new Error(result.message ?? "Smoke action failed");
  latestRoom = result.room;
  await sleep(5);
  return result.room;
}

async function smokeUno() {
  const runtime = createRealtimeServer({ setTimeout: (callback, delay) => setTimeout(callback, delay).unref() });
  const port = await runtime.start(0, "127.0.0.1");
  try {
    const url = `http://127.0.0.1:${port}`;
    const first = await connectClient(url, "smoke-p1");
    const second = await connectClient(url, "smoke-p2");
    const third = await connectClient(url, "smoke-p3");
    for (const lateSelfCall of [false, true]) {
      const created = await applyAck(await emitAck(first, "room:create", { displayName: "Alice" }));
      for (const [socket, displayName] of [[second, "Bob"], [third, "Casey"]] as const) {
        await applyAck(await emitAck(socket, "room:join", { roomCode: created.code, displayName }));
      }
      await applyAck(await emitAck(first, "room:settings", { turnSeconds: 0 }));
      await applyAck(await emitAck(first, "room:start"));
      const game = runtime.rooms.get(created.code)!.game!;
      game.players[0]!.hand = [
        { id: "uno-smoke-play", color: "red", kind: "number", value: 7 },
        { id: "uno-smoke-keep", color: "blue", kind: "number", value: 2 },
      ];
      game.currentColor = "red";
      game.currentPlayerIndex = 0;
      const opened = await applyAck(await emitAck(first, "game:play", { cardId: "uno-smoke-play" }));
      assert.equal(opened.game?.unoMissed?.playerId, "smoke-p1");
      assert.equal(opened.players[0]?.cardCount, 1);
      console.log("[smoke] UNO opened", JSON.stringify({ player: "Alice", cards: opened.players[0]?.cardCount, unoMissed: opened.game?.unoMissed }));

      const final = await applyAck(await emitAck(lateSelfCall ? first : second, "game:call-uno", { targetPlayerId: "smoke-p1" }));
      assert.equal(final.game?.unoMissed, undefined);
      assert.equal(final.players[0]?.cardCount, lateSelfCall ? 1 : 5);
      assert.equal(final.players[0]?.unoCalled, lateSelfCall);
      console.log("[smoke] UNO resolved", JSON.stringify({
        action: lateSelfCall ? "Alice called late" : "Bob caught Alice",
        cards: final.players[0]?.cardCount,
        unoCalled: final.players[0]?.unoCalled,
        unoMissed: final.game?.unoMissed ?? null,
      }));
      for (const socket of [third, second, first]) await emitAck(socket, "room:leave");
    }
  } finally {
    for (const client of clients.splice(0)) client.disconnect();
    await runtime.close();
  }
}

async function run(): Promise<void> {
  const runtime: RealtimeServer = createRealtimeServer({
    logger: false,
    turnSeconds: TURN_SECONDS,
    random: () => 0.999,
    setTimeout: (callback, delay) => setTimeout(callback, delay).unref(),
  });
  try {
    const port = await runtime.start(0, "127.0.0.1");
    const url = `http://127.0.0.1:${port}`;
    const first = await connectClient(url, "smoke-p1");
    const second = await connectClient(url, "smoke-p2");

    const created = await emitAck(first, "room:create", { displayName: "Alice" });
    if (!created.ok || !created.room) throw new Error(created.message ?? "Room creation failed");
    latestRoom = created.room;
    const joined = await emitAck(second, "room:join", { roomCode: created.room.code, displayName: "Bob" });
    await applyAck(joined);
    await applyAck(await emitAck(first, "room:start"));
    await sleep(50);

    const started = roomOrThrow();
    const drawFourPlayerId = started.game.currentPlayerId;
    const drawFourSocket = socketFor(drawFourPlayerId, first, second);
    const drawFourCard = (observedHands.get(drawFourPlayerId) ?? []).find((card) => card.kind === "wildDraw4");
    if (!drawFourCard) throw new Error("The deterministic smoke hand did not contain Wild Draw Four");
    const victimId = started.players.find((player) => player.id !== drawFourPlayerId)?.id ?? "";
    const victimBefore = started.players.find((player) => player.id === victimId)?.cardCount ?? 0;
    const afterDrawFour = await applyAck(await emitAck(drawFourSocket, "game:play", { cardId: drawFourCard.id, chosenColor: "red" }));
    const victimAfter = afterDrawFour.players.find((player) => player.id === victimId)?.cardCount ?? 0;
    console.log("[smoke] draw-four", JSON.stringify({
      currentPlayerBefore: drawFourPlayerId,
      victimId,
      victimCardsBefore: victimBefore,
      victimCardsAfter: victimAfter,
      currentPlayerAfter: afterDrawFour.game?.currentPlayerId,
      notices: notices.slice(-2),
    }));

    await sleep(TURN_SECONDS * 1000 + 250);
    const afterTimeout = roomOrThrow();
    console.log("[smoke] timeout", JSON.stringify({
      currentPlayerAfterTimeout: afterTimeout.game.currentPlayerId,
      turnEndsAt: afterTimeout.game.turnEndsAt,
      serverTime: afterTimeout.game.serverTime,
      timeoutNotice: notices.findLast((notice) => notice.type === "timeout"),
    }));

    const observedBefore = new Set(Array.from(observedHands.values()).flat().map((card) => card.id));
    let explicitDraws = 0;
    while (explicitDraws < 1_000) {
      const room = roomOrThrow();
      const currentPlayerId = room.game.currentPlayerId;
      const result = await emitAck(socketFor(currentPlayerId, first, second), "game:draw");
      if (!result.ok) {
        await sleep(5);
        continue;
      }
      explicitDraws += 1;
      const afterDraw = await applyAck(result);
      if (afterDraw.game?.currentPlayerId === currentPlayerId && afterDraw.game.drewThisTurn) {
        await applyAck(await emitAck(socketFor(currentPlayerId, first, second), "game:pass"));
      }
    }
    await sleep(50);
    const observedAfter = new Set(Array.from(observedHands.values()).flat().map((card) => card.id));
    console.log("[smoke] unlimited-draw", JSON.stringify({
      explicitDraws,
      uniqueObservedCardIdsAdded: observedAfter.size - observedBefore.size,
      drawPileCount: roomOrThrow().game?.drawPileCount,
      gameStatus: roomOrThrow().status,
    }));
  } finally {
    for (const client of clients.splice(0)) client.disconnect();
    await runtime.close();
  }
}

(process.argv.includes("--uno-only") ? smokeUno() : run().then(smokeUno)).catch((error) => {
  console.error("[smoke] failed", error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
});
