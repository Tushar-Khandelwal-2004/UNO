import { strategies, type Memory, type Plan, rememberTop, exchangeClues } from "./bots.js";
import {
  createGame,
  DEFAULT_GAME_SETTINGS,
  drawCards,
  drawOne,
  getCurrentPlayer,
  isPlayable,
  type CardColor,
  passTurn,
  playCard,
  publicGameState,
  removePlayer,
  skipOfflineTurn,
  swapHands,
  type GameSettings,
  type GameState,
} from "@uno/game-engine";
import {
  addBotSchema,
  type BotLevel,
  characterSchema,
  type Character,
  callUnoSchema,
  createRoomSchema,
  joinRoomSchema,
  playCardSchema,
  chatSchema,
  type ChatMessage,
  reactionSchema,
  roomSettingsSchema,
  targetPlayerSchema,
  transferHostSchema,
  type GameNotice,
  type PublicPlayer,
  type PublicRoom,
  type QuickMessage,
} from "@uno/protocol";

const MAX_PLAYERS = 8;
const ROOM_RETENTION_MS = 5 * 60 * 1000;
const OFFLINE_TURN_GRACE_MS = 10_000;
const HOST_DISCONNECT_GRACE_MS = 5_000;
const REACTION_DURATION_MS = 3_000;
const REACTION_COOLDOWN_MS = 1_000;

export type TimeoutHandle = ReturnType<typeof setTimeout>;
export type Scheduler = { now: () => number; setTimeout: (callback: () => void, delay: number) => TimeoutHandle; clearTimeout: (timer: TimeoutHandle) => void };

export type RealtimeServerOptions = {
  turnSeconds?: GameSettings["turnSeconds"];
  settings?: Partial<GameSettings>;
  roomRetentionMs?: number;
  hostDisconnectGraceMs?: number;
  reactionDurationMs?: number;
  reactionCooldownMs?: number;
  webOrigin?: string;
  logger?: boolean;
  debug?: (message: string) => void;
  random?: () => number;
  now?: () => number;
  setTimeout?: (callback: () => void, delay: number) => TimeoutHandle;
  clearTimeout?: (timer: TimeoutHandle) => void;
};

type RoomPlayer = {
  botLevel?: BotLevel;
  character?: Character;
  id: string;
  socketId: string;
  displayName: string;
  connected: boolean;
  unoCalled: boolean;
  reaction?: QuickMessage;
  lastChatAt?: number;
  lastReactionAt?: number;
  reactionTimer?: TimeoutHandle;
  reactionEndsAt?: number;
};

export type Room = {
  code: string;
  status: PublicRoom["status"];
  hostId?: string;
  players: RoomPlayer[];
  settings: GameSettings;
  kickedGuestIds: Set<string>;
  game?: GameState;
  memory?: Memory;
  lastWinner?: PublicRoom["lastWinner"];
  turnEndsAt?: number;
  pausedTurnMs?: number;
  turnTimer?: TimeoutHandle;
  timerToken: number;
  unoMissed?: { playerId: string; openedAt: number };
  cleanupTimer?: TimeoutHandle;
  cleanupAt?: number;
  hostTransferTimer?: TimeoutHandle;
  hostTransferAt?: number;
  nextNoticeId: number;
};

export type AckResult = { ok: true; room: PublicRoom } | { ok: false; code: string; message: string };
type Ack = (result: AckResult) => void;

export interface RoomSocket {
  id: string;
  handshake: { auth?: { guestId?: unknown } };
  on(event: string, listener: (...args: never[]) => void): unknown;
  emit(event: string, payload: unknown): unknown;
  join(room: string): unknown;
  leave(room: string): unknown;
}

export interface RoomTransport {
  findSocket(id: string): RoomSocket | undefined;
  broadcast(room: string, event: string, payload: unknown): void;
}


function defaultScheduler(): Scheduler {
  return { now: () => Date.now(), setTimeout: (callback, delay) => setTimeout(callback, delay), clearTimeout: (timer) => clearTimeout(timer) };
}

function guestId(socket: RoomSocket): string {
  const value = socket.handshake.auth?.guestId;
  return typeof value === "string" && value.length >= 8 ? value : socket.id;
}

function errorAck(ack: Ack | undefined, code: string, message: string): void {
  ack?.({ ok: false, code, message });
}

export function createRoomRuntime(transport: RoomTransport, options: RealtimeServerOptions = {}, fixedCode?: string) {
  const base = defaultScheduler();
  const clock: Scheduler = { now: options.now ?? base.now, setTimeout: options.setTimeout ?? base.setTimeout, clearTimeout: options.clearTimeout ?? base.clearTimeout };
  const defaults: GameSettings = { ...DEFAULT_GAME_SETTINGS, ...options.settings, ...(options.turnSeconds === undefined ? {} : { turnSeconds: options.turnSeconds }) };
  const roomRetentionMs = options.roomRetentionMs ?? ROOM_RETENTION_MS;
  const hostDisconnectGraceMs = options.hostDisconnectGraceMs ?? HOST_DISCONNECT_GRACE_MS;
  const reactionDurationMs = options.reactionDurationMs ?? REACTION_DURATION_MS;
  const reactionCooldownMs = options.reactionCooldownMs ?? REACTION_COOLDOWN_MS;
  const random = options.random ?? Math.random;
  const rooms = new Map<string, Room>();
  const socketRooms = new Map<string, string>();

  function randomRoomCode(): string {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    do code = Array.from({ length: 6 }, () => alphabet[Math.floor(random() * alphabet.length)]).join(""); while (rooms.has(code));
    return code;
  }

  function roomForSocket(socket: RoomSocket): Room | undefined {
    const code = socketRooms.get(socket.id);
    return code ? rooms.get(code) : undefined;
  }

  function roomPlayer(room: Room, playerId: string): RoomPlayer | undefined {
    return room.players.find((player) => player.id === playerId);
  }

  function publicRoom(room: Room): PublicRoom {
    const players: PublicPlayer[] = room.players.map((player) => ({
      id: player.id,
      displayName: player.displayName,
      character: player.character,
      botLevel: player.botLevel,
      isHost: player.id === room.hostId,
      connected: player.connected,
      cardCount: room.game?.players.find((candidate) => candidate.id === player.id)?.hand.length ?? 0,
      unoCalled: player.unoCalled,
      reaction: player.reaction,
      reactionAt: player.reaction ? player.lastReactionAt : undefined,
    }));
    return {
      code: room.code,
      status: room.status,
      players,
      maxPlayers: MAX_PLAYERS,
      rulesetVersion: "standard-v1",
      settings: room.settings,
      turnSeconds: room.settings.turnSeconds,
      lastWinner: room.lastWinner,
      game: room.game ? publicGameState(room.game, {
        turnEndsAt: roomPlayer(room, getCurrentPlayer(room.game).id)?.botLevel ? undefined : room.turnEndsAt,
        serverTime: clock.now(),
        unoMissed: room.unoMissed,
      }) : undefined,
    };
  }

  function debugTimer(message: string): void {
    options.debug?.(message);
  }

  function clearTurnTimer(room: Room): void {
    if (room.turnTimer) clock.clearTimeout(room.turnTimer);
    room.turnTimer = undefined;
    room.turnEndsAt = undefined;
    room.pausedTurnMs = undefined;
    room.timerToken += 1;
  }

  function startTurnTimer(room: Room, remainingMs = room.settings.turnSeconds * 1000): void {
    if (!room.game || room.game.status !== "playing") return clearTurnTimer(room);
    const current = roomPlayer(room, getCurrentPlayer(room.game).id);
    if (current?.botLevel) {
      if (!room.players.some(p => p.connected)) return clearTurnTimer(room);
      scheduleTurnDeadline(room, clock.now() + 1000 + Math.floor(random() * 1000));
    } else if (!current?.connected) {
      scheduleTurnDeadline(room, clock.now() + OFFLINE_TURN_GRACE_MS, remainingMs);
    } else if (room.settings.turnSeconds) {
      scheduleTurnDeadline(room, clock.now() + remainingMs);
    } else {
      clearTurnTimer(room);
    }
  }

  function scheduleTurnDeadline(room: Room, deadline: number, pausedTurnMs?: number): void {
    clearTurnTimer(room);
    if (!room.game) return;
    const playerId = getCurrentPlayer(room.game).id;
    const token = room.timerToken;
    room.pausedTurnMs = pausedTurnMs;
    room.turnEndsAt = deadline;
    debugTimer(`start player=${playerId} deadline=${deadline}`);
    room.turnTimer = clock.setTimeout(() => {
      if (room.timerToken !== token) return;
      debugTimer(`fire player=${playerId} deadline=${deadline}`);
      handleTurnTimeout(room, token);
    }, Math.max(0, deadline - clock.now()));
  }

  function syncTurnTimer(room: Room, previousPlayerId: string): void {
    if (!room.game || room.game.status !== "playing" || room.status !== "in_game") {
      clearTurnTimer(room);
      return;
    }
    if (getCurrentPlayer(room.game).id !== previousPlayerId || roomPlayer(room, previousPlayerId)?.botLevel) startTurnTimer(room);
  }

  function clearReactionTimers(room: Room, clearMessages: boolean): void {
    for (const player of room.players) {
      if (player.reactionTimer) clock.clearTimeout(player.reactionTimer);
      player.reactionTimer = undefined;
      player.reactionEndsAt = undefined;
      if (clearMessages) player.reaction = undefined;
    }
  }

  function clearGameTimers(room: Room): void {
    clearTurnTimer(room);
    room.unoMissed = undefined;
    clearReactionTimers(room, true);
  }

  function clearRoomTimers(room: Room): void {
    clearGameTimers(room);
    if (room.cleanupTimer) clock.clearTimeout(room.cleanupTimer);
    if (room.hostTransferTimer) clock.clearTimeout(room.hostTransferTimer);
    room.cleanupTimer = undefined;
    room.cleanupAt = undefined;
    room.hostTransferTimer = undefined;
    room.hostTransferAt = undefined;
  }

  function emitRoom(room: Room): void {
    if (room.game && !room.players.some(p => p.connected) && roomPlayer(room, getCurrentPlayer(room.game).id)?.botLevel) {
      clearTurnTimer(room);
    }
    if (room.game && room.memory) {
      rememberTop(room.memory, room.game.discardPile.at(-1)!.id, room.game.recycleCount ?? 0);
    }
    transport.broadcast(room.code, "room:state", publicRoom(room));
    for (const player of room.players) {
      if (player.botLevel) continue;
      const socket = transport.findSocket(player.socketId);
      if (!socket || !room.game) continue;
      socket.emit("player:hand", room.game.players.find((candidate) => candidate.id === player.id)?.hand ?? []);
    }
  }

  function emitNotice(room: Room, notice: Omit<GameNotice, "id">): void {
    transport.broadcast(room.code, "game:notice", { id: room.nextNoticeId++, ...notice });
  }

  function scheduleCleanup(room: Room, deadline = clock.now() + roomRetentionMs): void {
    room.cleanupAt = deadline;
    if (room.cleanupTimer) clock.clearTimeout(room.cleanupTimer);
    room.cleanupTimer = clock.setTimeout(() => {
      clearRoomTimers(room);
      rooms.delete(room.code);
    }, Math.max(0, deadline - clock.now()));
  }

  function transferHost(room: Room): void {
    const candidates = room.players.filter((player) => player.connected && player.id !== room.hostId);
    const nextHost = candidates[Math.floor(random() * candidates.length)];
    if (!nextHost) {
      if (!room.players.some((player) => player.id === room.hostId)) room.hostId = undefined;
      if (!room.cleanupTimer) scheduleCleanup(room);
      return;
    }
    room.hostId = nextHost.id;
    room.hostTransferTimer = undefined;
    room.hostTransferAt = undefined;
  }

  function scheduleHostTransfer(room: Room, deadline = clock.now() + hostDisconnectGraceMs): void {
    room.hostTransferAt = deadline;
    if (room.hostTransferTimer) clock.clearTimeout(room.hostTransferTimer);
    room.hostTransferTimer = clock.setTimeout(() => {
      room.hostTransferTimer = undefined;
      room.hostTransferAt = undefined;
      if (!room.hostId || !roomPlayer(room, room.hostId)?.connected) {
        transferHost(room);
        emitRoom(room);
      }
    }, Math.max(0, deadline - clock.now()));
  }

  function updateHandAfterDraw(room: Room, playerId: string): void {
    const player = roomPlayer(room, playerId);
    if (player) player.unoCalled = false;
    if (room.unoMissed?.playerId === playerId) room.unoMissed = undefined;
  }

  function handSizes(game: GameState): Map<string, number> {
    return new Map(game.players.map((player) => [player.id, player.hand.length]));
  }

  function syncUnoAfterHandChanges(room: Room, before: Map<string, number>): void {
    for (const player of room.game?.players ?? []) {
      const previous = before.get(player.id);
      if (previous === undefined) continue;
      if (player.hand.length > previous) updateHandAfterDraw(room, player.id);
      if (player.hand.length !== previous && room.unoMissed?.playerId === player.id) room.unoMissed = undefined;
    }
  }

  function finishIfNeeded(room: Room): void {
    if (room.game?.status !== "finished") return;
    const winner = room.game.winnerId ? roomPlayer(room, room.game.winnerId) : undefined;
    if (winner) {
      room.lastWinner = { id: winner.id, displayName: winner.displayName };
      room.status = "open";
      room.game = undefined;
      room.memory = undefined;
      clearGameTimers(room);
      for (const player of room.players) {
        player.unoCalled = false;
        player.lastReactionAt = undefined;
      }
      return;
    }
    room.status = "finished";
    clearGameTimers(room);
    scheduleCleanup(room);
  }

  function handleTurnTimeout(room: Room, token: number): void {
    if (room.timerToken !== token || room.status !== "in_game" || !room.game || room.game.status !== "playing") return;
    clearTurnTimer(room);
    const current = getCurrentPlayer(room.game);
    const player = roomPlayer(room, current.id);
    if (!player) return;
    if (player.botLevel) return runBot(room, player);
    try {
      if (room.game.pendingSwapPlayerId) {
        const targets = room.game.players.filter((candidate) => candidate.id !== room.game!.pendingSwapPlayerId);
        const target = targets[Math.floor(random() * targets.length)];
        if (target) {
          swapMove(room, player, target.id);
          emitNotice(room, { type: "timeout", playerId: current.id, text: player.displayName + " timed out; a random hand swap was chosen" });
          return emitRoom(room);
        }
      } else if (!player.connected && !room.game.pendingDraw) {
        skipOfflineTurn(room.game);
        emitNotice(room, { type: "skip", playerId: current.id, text: `${player.displayName} is offline and was skipped` });
      } else if (room.game.drewThisTurn) {
        passTurn(room.game, current.id);
        emitNotice(room, { type: "timeout", playerId: current.id, text: `${player.displayName} timed out` });
      } else {
        const amount = room.game.pendingDraw ?? 1;
        drawOne(room.game, current.id);
        updateHandAfterDraw(room, current.id);
        if (getCurrentPlayer(room.game).id === current.id) passTurn(room.game, current.id);
        emitNotice(room, { type: "timeout", playerId: current.id, amount, text: `${player.displayName} timed out and drew ${amount}` });
      }
      finishIfNeeded(room);
      if (room.status === "in_game") startTurnTimer(room);
      emitRoom(room);
    } catch {
      if (room.status === "in_game" && room.game.status === "playing") startTurnTimer(room);
    }
  }

  function joinSocketToRoom(socket: RoomSocket, room: Room, player: RoomPlayer): void {
    socket.join(room.code);
    socketRooms.set(socket.id, room.code);
    if (player.socketId !== socket.id) {
      transport.findSocket(player.socketId)?.leave(room.code);
      socketRooms.delete(player.socketId);
    }
    player.socketId = socket.id;
    player.connected = true;
    if (room.game && !room.turnTimer && roomPlayer(room, getCurrentPlayer(room.game).id)?.botLevel) startTurnTimer(room);
    if (room.game && room.pausedTurnMs !== undefined && getCurrentPlayer(room.game).id === player.id) {
      startTurnTimer(room, room.pausedTurnMs);
    }
    if (room.cleanupTimer) {
      clock.clearTimeout(room.cleanupTimer);
      room.cleanupTimer = undefined;
      room.cleanupAt = undefined;
    }
    if (!room.hostTransferTimer && (!room.hostId || !roomPlayer(room, room.hostId)?.connected)) room.hostId = player.id;
    if (room.hostTransferTimer && player.id === room.hostId) {
      clock.clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = undefined;
      room.hostTransferAt = undefined;
    }
  }

  function createRoom(socket: RoomSocket, displayName: string, character?: Character): Room {
    const id = guestId(socket);
    const room: Room = {
      code: fixedCode ?? randomRoomCode(),
      status: "open",
      hostId: id,
      players: [{ id, socketId: socket.id, displayName, character, connected: true, unoCalled: false }],
      settings: { ...defaults },
      kickedGuestIds: new Set(),
      nextNoticeId: 1,
      timerToken: 0,
    };
    rooms.set(room.code, room);
    joinSocketToRoom(socket, room, room.players[0]!);
    return room;
  }

  function ensureRoomPlayer(socket: RoomSocket, room: Room): RoomPlayer | undefined {
    const player = roomPlayer(room, guestId(socket));
    return player?.socketId === socket.id ? player : undefined;
  }

  function removeRoomPlayer(room: Room, playerId: string, rememberKick: boolean): void {
    const target = roomPlayer(room, playerId);
    if (!target) return;
    const wasCurrent = room.game ? getCurrentPlayer(room.game).id === playerId : false;
    const hadPendingSwap = Boolean(room.game?.pendingSwapPlayerId);
    if (rememberKick) room.kickedGuestIds.add(playerId);
    if (room.memory) room.memory.clues = room.memory.clues.filter(c => c.id !== playerId);
    if (room.game) removePlayer(room.game, playerId);
    if (room.unoMissed?.playerId === playerId) room.unoMissed = undefined;
    room.players = room.players.filter((player) => player.id !== playerId);
    const socket = transport.findSocket(target.socketId);
    socket?.leave(room.code);
    socketRooms.delete(target.socketId);
    if (playerId === room.hostId) transferHost(room);
    finishIfNeeded(room);
    if (room.game?.status === "playing" && (wasCurrent || hadPendingSwap)) {
      startTurnTimer(room);
    }
    emitRoom(room);
  }

  function handleCallUno(socket: RoomSocket, payload: unknown, ack: Ack | undefined): void {
    const room = roomForSocket(socket);
    if (!room?.game || room.game.status !== "playing") return errorAck(ack, "ROOM_NOT_READY", "The match has not started.");
    const caller = ensureRoomPlayer(socket, room);
    const parsed = callUnoSchema.safeParse(payload);
    if (!caller?.connected || caller.socketId !== socket.id || !parsed.success) return errorAck(ack, "INVALID_INPUT", "Choose a player in this room.");
    const { targetPlayerId } = parsed.data;
    callUno(room, caller, targetPlayerId, ack);
  }

  function callUno(room: Room, caller: RoomPlayer, targetPlayerId: string, ack?: Ack) {
    if (!room.game) return;
    if (targetPlayerId === caller.id) {
      const gamePlayer = room.game.players.find((candidate) => candidate.id === caller.id);
      const count = gamePlayer?.hand.length;
      if (caller.unoCalled || (count !== 1 && (count !== 2 || getCurrentPlayer(room.game).id !== caller.id))) {
        return errorAck(ack, "INVALID_MOVE", "Call UNO on your turn with two cards before playing, or when you have one card.");
      }
      caller.unoCalled = true;
      if (room.unoMissed?.playerId === caller.id) room.unoMissed = undefined;
      room.game.version += 1;
      emitNotice(room, { type: "uno_called", playerId: caller.id, text: `${caller.displayName} called UNO` });
    } else {
      const offender = roomPlayer(room, targetPlayerId);
      const gamePlayer = room.game.players.find((candidate) => candidate.id === targetPlayerId);
      if (room.unoMissed?.playerId !== targetPlayerId || !offender || gamePlayer?.hand.length !== 1 || offender.unoCalled) {
        return errorAck(ack, "INVALID_MOVE", "That player has no missed UNO to catch.");
      }
      const amount = room.settings.unoPenaltyCards;
      drawCards(room.game, targetPlayerId, amount);
      updateHandAfterDraw(room, targetPlayerId);
      emitNotice(room, { type: "uno_penalty", playerId: targetPlayerId, amount, text: `${offender.displayName} draws ${amount} for missing UNO` });
    }
    ack?.({ ok: true, room: publicRoom(room) });
    emitRoom(room);
  }

  function playMove(room: Room, player: RoomPlayer, cardId: string, chosenColor?: Exclude<CardColor, "wild">) {
    if (!room.game) return;
    const previousPlayerId = getCurrentPlayer(room.game).id;
    const before = handSizes(room.game);
    const result = playCard(room.game, player.id, cardId, chosenColor);
    const card = result.playedCard;
    if (room.memory) {
      const color = room.game.currentColor;
      room.memory.clues = room.memory.clues.filter(c => c.id !== player.id || c.color !== color);
    }
    if (room.memory && room.game.status === "playing" && room.settings.sevenZero && card.kind === "number" && card.value === 0) {
      const ids = room.game.players.map(p => p.id);
      for (const clue of room.memory.clues) {
        clue.id = ids[(ids.indexOf(clue.id) + room.game.direction + ids.length) % ids.length]!;
      }
    }
    room.unoMissed = undefined;
    syncUnoAfterHandChanges(room, before);
    if (result.penaltyPlayerId && result.penaltyAmount) {
      const target = roomPlayer(room, result.penaltyPlayerId);
      emitNotice(room, { type: "draw_penalty", playerId: result.penaltyPlayerId, amount: result.penaltyAmount, text: `${target?.displayName ?? "Player"} draws ${result.penaltyAmount}` });
    }
    if (result.skippedPlayerId && (result.playedCard.kind === "skip" || result.penaltyAmount || result.playedCard.kind === "reverse" && room.game.players.length === 2)) {
      const target = roomPlayer(room, result.skippedPlayerId);
      emitNotice(room, { type: "skip", playerId: result.skippedPlayerId, text: `${target?.displayName ?? "Player"} is skipped` });
    }
    if (result.playedCard.kind === "reverse") emitNotice(room, { type: "reverse", playerId: player.id, text: `${player.displayName} reversed direction` });
    if (room.game.status === "playing" && room.game.players.find((candidate) => candidate.id === player.id)?.hand.length === 1 && !player.unoCalled) {
      room.unoMissed = { playerId: player.id, openedAt: clock.now() };
    }
    finishIfNeeded(room);
    if (room.status === "in_game" && (!result.awaitingSwap || player.botLevel)) syncTurnTimer(room, previousPlayerId);
  }

  function drawMove(room: Room, player: RoomPlayer) {
    if (!room.game) return;
    const previousPlayerId = getCurrentPlayer(room.game).id;
    const color = room.game.currentColor;
    const ordinary = !room.game.pendingDraw;
    drawOne(room.game, player.id);
    if (room.memory && ordinary) {
      const clues = room.memory.clues;
      room.memory.clues = clues.filter(c => c.id !== player.id || c.color !== color);
      room.memory.clues.push({ id: player.id, color });
    }
    updateHandAfterDraw(room, player.id);
    syncTurnTimer(room, previousPlayerId);
  }

  function passMove(room: Room, player: RoomPlayer) {
    if (!room.game) return;
    passTurn(room.game, player.id);
    startTurnTimer(room);
  }

  function swapMove(room: Room, player: RoomPlayer, targetPlayerId: string) {
    if (!room.game) return;
    const before = handSizes(room.game);
    swapHands(room.game, player.id, targetPlayerId);
    if (room.memory) exchangeClues(room.memory, player.id, targetPlayerId);
    syncUnoAfterHandChanges(room, before);
    startTurnTimer(room);
  }

  function runBot(room: Room, player: RoomPlayer) {
    const game = room.game;
    if (!game || !player.botLevel || !room.players.some(p => p.connected)) return;
    const strategy = strategies[player.botLevel];
    const missed = room.unoMissed?.playerId;
    if (missed && missed !== player.id && random() < strategy.catchChance) callUno(room, player, missed);

    // Only pass the acting hand, legal choices and public counts in turn order.
    const hand = getCurrentPlayer(game).hand;
    const size = game.players.length;
    const opponents = Array.from({ length: size - 1 }, (_, i) => {
      const index = (game.currentPlayerIndex + game.direction * (i + 1) + size) % size;
      const other = game.players[index]!;
      return { id: other.id, cardCount: other.hand.length };
    });
    if (game.pendingSwapPlayerId) {
      swapMove(room, player, strategy.swap(opponents, random).id);
    } else {
      const legal = hand.filter(card => isPlayable(card, game));
      if (legal.length) {
        const choice = {
          hand, legal, opponents, settings: room.settings, memory: room.memory,
          sevenZero: game.settings.sevenZero, stacking: game.settings.stackDrawCards,
          top: game.discardPile.at(-1)!, currentColor: game.currentColor,
          pendingDraw: game.pendingDraw, drewThisTurn: game.drewThisTurn,
        };
        const plan: Plan = "plan" in strategy ? strategy.plan(choice, random) : { card: strategy.card(choice, random) };
        if (plan.draw && !game.drewThisTurn && !game.pendingDraw) {
          drawMove(room, player);
          return emitRoom(room);
        }
        const card = plan.card;
        if (hand.length === 2 && !player.unoCalled && random() < strategy.callChance) callUno(room, player, player.id);
        const color = card.color !== "wild" ? undefined : "color" in strategy ? strategy.color(hand, random) : plan.color;
        playMove(room, player, card.id, color);
      } else if (game.drewThisTurn) {
        passMove(room, player);
      } else {
        drawMove(room, player);
      }
    }
    emitRoom(room);
  }

  function attach(socket: RoomSocket): void {
    socket.on("room:create", (payload: unknown, ack: Ack) => {
      const parsed = createRoomSchema.safeParse(payload);
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Enter a valid display name.");
      if (fixedCode && rooms.has(fixedCode)) return errorAck(ack, "ROOM_CODE_TAKEN", "Please try creating the room again.");
      const room = createRoom(socket, parsed.data.displayName, parsed.data.character);
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:join", (payload: unknown, ack: Ack) => {
      const parsed = joinRoomSchema.safeParse(payload);
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Enter a six-character room code and display name.");
      const room = rooms.get(parsed.data.roomCode);
      if (!room) return errorAck(ack, "ROOM_NOT_FOUND", "That room does not exist or has expired.");
      const id = guestId(socket);
      if (room.kickedGuestIds.has(id)) return errorAck(ack, "ROOM_NOT_READY", "You were kicked from this room and cannot rejoin it.");
      if (room.status !== "open" && room.status !== "in_game") return errorAck(ack, "ROOM_NOT_READY", "This room is no longer accepting players.");
      const existing = roomPlayer(room, id);
      if (existing?.botLevel) return errorAck(ack, "INVALID_INPUT", "That seat belongs to a bot.");
      if (existing) {
        joinSocketToRoom(socket, room, existing);
        ack({ ok: true, room: publicRoom(room) });
        emitRoom(room);
        return;
      }
      if (room.players.length >= MAX_PLAYERS) return errorAck(ack, "ROOM_FULL", "This room is full.");
      if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "The match has already started.");
      if (room.players.some((player) => player.displayName.toLowerCase() === parsed.data.displayName.toLowerCase())) return errorAck(ack, "NAME_TAKEN", "That display name is already being used in this room.");
      const player: RoomPlayer = { id, socketId: socket.id, displayName: parsed.data.displayName, character: parsed.data.character, connected: true, unoCalled: false };
      room.players.push(player);
      joinSocketToRoom(socket, room, player);
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:character", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      const player = room && ensureRoomPlayer(socket, room);
      if (!room || !player) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "Change your character in the lobby.");
      const parsed = characterSchema.safeParse(payload);
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Invalid character.");
      player.character = parsed.data;
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:settings", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const player = ensureRoomPlayer(socket, room);
      const parsed = roomSettingsSchema.safeParse(payload);
      if (!player || player.id !== room.hostId) return errorAck(ack, "NOT_HOST", "Only the host can change room settings.");
      if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "Settings are locked after the game starts.");
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Invalid settings. Check the allowed values.");
      room.settings = { ...room.settings, ...parsed.data };
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:add-bot", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const host = ensureRoomPlayer(socket, room);
      if (!host || host.id !== room.hostId) return errorAck(ack, "NOT_HOST", "Only the host can add bots.");
      if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "Add bots in the lobby.");
      const parsed = addBotSchema.safeParse(payload);
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Choose a bot level.");
      if (room.players.length >= MAX_PLAYERS) return errorAck(ack, "ROOM_FULL", "This room is full.");

      const names = ["Pip", "Nova", "Mochi", "Bolt", "Ziggy", "Pixel", "Luna", "Orbit"];
      const displayName = names.find(name => !room.players.some(p => p.displayName.toLowerCase() === name.toLowerCase()))!;
      room.players.push({
        id: "bot:" + crypto.randomUUID(), displayName, botLevel: parsed.data.level,
        connected: false, socketId: "", unoCalled: false,
      });
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:start", (ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const player = ensureRoomPlayer(socket, room);
      if (!player || player.id !== room.hostId) return errorAck(ack, "NOT_HOST", "Only the host can start the match.");
      if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "The match has already started.");
      const seats = room.players.filter((candidate) => candidate.connected || candidate.botLevel);
      if (seats.length < 2) return errorAck(ack, "ROOM_NOT_READY", "At least two players are required.");
      for (const candidate of room.players) {
        if (!candidate.connected && candidate.reactionTimer) clock.clearTimeout(candidate.reactionTimer);
      }
      room.players = seats;
      room.status = "in_game";
      room.lastWinner = undefined;
      room.memory = room.players.some(p => p.botLevel === "Extreme") ? { clues: [], played: [], recycle: 0 } : undefined;
      room.game = createGame(room.players.map(({ id, displayName }) => ({ id, displayName })), { random, settings: room.settings });
      startTurnTimer(room);
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("room:transfer-host", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const player = ensureRoomPlayer(socket, room);
      const parsed = transferHostSchema.safeParse(payload);
      if (!player || player.id !== room.hostId) return errorAck(ack, "NOT_HOST", "Only the host can transfer ownership.");
      if (!parsed.success || !roomPlayer(room, parsed.data.playerId)?.connected) return errorAck(ack, "INVALID_INPUT", "Choose a connected player.");
      room.hostId = parsed.data.playerId;
      emitRoom(room);
      ack({ ok: true, room: publicRoom(room) });
    });

    socket.on("room:kick", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const host = ensureRoomPlayer(socket, room);
      const parsed = targetPlayerSchema.safeParse(payload);
      if (!host || host.id !== room.hostId) return errorAck(ack, "NOT_HOST", "Only the host can kick players.");
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Choose a player to kick.");
      if (parsed.data.targetPlayerId === host.id) return errorAck(ack, "INVALID_MOVE", "You cannot kick yourself.");
      const target = roomPlayer(room, parsed.data.targetPlayerId);
      if (!target) return errorAck(ack, "INVALID_INPUT", "That player is not in this room.");
      if (target.botLevel) {
        if (room.status !== "open") return errorAck(ack, "ROOM_NOT_READY", "Remove bots in the lobby.");
        removeRoomPlayer(room, target.id, false);
        return ack({ ok: true, room: publicRoom(room) });
      }
      transport.findSocket(target.socketId)?.emit("room:kicked", { roomCode: room.code, reason: "You were kicked by the host." });
      removeRoomPlayer(room, target.id, true);
      ack({ ok: true, room: publicRoom(room) });
    });

    socket.on("room:leave", (ack: Ack) => {
      const room = roomForSocket(socket);
      const player = room ? ensureRoomPlayer(socket, room) : undefined;
      if (!room || !player) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      removeRoomPlayer(room, player.id, false);
      ack({ ok: true, room: publicRoom(room) });
    });

    socket.on("game:play", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room?.game) return errorAck(ack, "ROOM_NOT_READY", "The match has not started.");
      const player = ensureRoomPlayer(socket, room);
      if (!player) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const parsed = playCardSchema.safeParse(payload);
      if (!parsed.success) return errorAck(ack, "INVALID_INPUT", "Choose a valid card and color.");
      const { cardId, chosenColor } = parsed.data;
      try {
        playMove(room, player, cardId, chosenColor);
        ack({ ok: true, room: publicRoom(room) });
        emitRoom(room);
      } catch (error) {
        errorAck(ack, "INVALID_MOVE", error instanceof Error ? error.message : "That move is not allowed.");
      }
    });

    socket.on("game:swap", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room?.game) return errorAck(ack, "ROOM_NOT_READY", "The match has not started.");
      const player = ensureRoomPlayer(socket, room);
      const parsed = targetPlayerSchema.safeParse(payload);
      if (!player || !parsed.success) return errorAck(ack, "INVALID_INPUT", "Choose a player to swap with.");
      try {
        swapMove(room, player, parsed.data.targetPlayerId);
        ack({ ok: true, room: publicRoom(room) });
        emitRoom(room);
      } catch (error) {
        errorAck(ack, "INVALID_MOVE", error instanceof Error ? error.message : "That swap is not allowed.");
      }
    });

    socket.on("game:draw", (ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room?.game) return errorAck(ack, "ROOM_NOT_READY", "The match has not started.");
      const player = ensureRoomPlayer(socket, room);
      if (!player) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      try {
        drawMove(room, player);
        ack({ ok: true, room: publicRoom(room) });
        emitRoom(room);
      } catch (error) {
        errorAck(ack, "INVALID_MOVE", error instanceof Error ? error.message : "You cannot draw right now.");
      }
    });

    socket.on("game:pass", (ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room?.game) return errorAck(ack, "ROOM_NOT_READY", "The match has not started.");
      const player = ensureRoomPlayer(socket, room);
      if (!player) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      try {
        passMove(room, player);
        ack({ ok: true, room: publicRoom(room) });
        emitRoom(room);
      } catch (error) {
        errorAck(ack, "INVALID_MOVE", error instanceof Error ? error.message : "You cannot pass right now.");
      }
    });

    socket.on("game:call-uno", (payload: unknown, ack: Ack) => handleCallUno(socket, payload, ack));

    socket.on("chat:send", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const player = ensureRoomPlayer(socket, room);
      const parsed = chatSchema.safeParse(payload);
      if (!player || room.status !== "in_game" || !parsed.success) {
        return errorAck(ack, "INVALID_INPUT", "Enter a valid message during the game.");
      }
      const now = clock.now();
      if (player.lastChatAt !== undefined && now - player.lastChatAt < 750) {
        return errorAck(ack, "RATE_LIMITED", "Wait a moment before sending another message.");
      }
      player.lastChatAt = now;
      transport.broadcast(room.code, "chat:message", {
        playerId: player.id, displayName: player.displayName, text: parsed.data.text,
      } satisfies ChatMessage);
      ack({ ok: true, room: publicRoom(room) });
    });

    socket.on("player:reaction", (payload: unknown, ack: Ack) => {
      const room = roomForSocket(socket);
      if (!room) return errorAck(ack, "NOT_IN_ROOM", "Join a room first.");
      const player = ensureRoomPlayer(socket, room);
      const parsed = reactionSchema.safeParse(payload);
      if (!player || !parsed.success) return errorAck(ack, "INVALID_INPUT", "That reaction is not available.");
      const now = clock.now();
      if (player.lastReactionAt !== undefined && now - player.lastReactionAt < reactionCooldownMs) return errorAck(ack, "RATE_LIMITED", "Please wait before sending another reaction.");
      player.lastReactionAt = now;
      player.reaction = parsed.data.messageId;
      scheduleReaction(room, player, now + reactionDurationMs);
      ack({ ok: true, room: publicRoom(room) });
      emitRoom(room);
    });

    socket.on("disconnect", () => {
      const room = roomForSocket(socket);
      if (!room) return;
      const player = ensureRoomPlayer(socket, room);
      if (!player || player.socketId !== socket.id) return;
      socketRooms.delete(socket.id);
      player.connected = false;
      if (room.game && getCurrentPlayer(room.game).id === player.id) {
        const remainingMs = room.turnEndsAt === undefined ? 0 : Math.max(0, room.turnEndsAt - clock.now());
        startTurnTimer(room, remainingMs);
      }
      if (player.id === room.hostId) scheduleHostTransfer(room);
      if (room.players.every((candidate) => !candidate.connected)) scheduleCleanup(room);
      emitRoom(room);
    });

  }

  function scheduleReaction(room: Room, player: RoomPlayer, deadline: number): void {
    if (player.reactionTimer) clock.clearTimeout(player.reactionTimer);
    player.reactionEndsAt = deadline;
    player.reactionTimer = clock.setTimeout(() => {
      player.reactionTimer = undefined;
      player.reactionEndsAt = undefined;
      player.reaction = undefined;
      emitRoom(room);
    }, Math.max(0, deadline - clock.now()));
  }

  function restore(room: Room): void {
    rooms.set(room.code, room);
    for (const player of room.players) {
      if (player.connected) socketRooms.set(player.socketId, room.code);
      if (player.reactionEndsAt !== undefined) scheduleReaction(room, player, player.reactionEndsAt);
    }
    if (room.game?.status === "playing") {
      if (room.memory) rememberTop(room.memory, room.game.discardPile.at(-1)!.id, room.game.recycleCount ?? 0);
      if (room.turnEndsAt !== undefined) scheduleTurnDeadline(room, room.turnEndsAt, room.pausedTurnMs);
      else startTurnTimer(room);
    }
    if (room.hostTransferAt !== undefined) scheduleHostTransfer(room, room.hostTransferAt);
    if (room.cleanupAt !== undefined) scheduleCleanup(room, room.cleanupAt);
  }

  return { attach, restore, rooms, socketRooms, clearRoomTimers };
}
