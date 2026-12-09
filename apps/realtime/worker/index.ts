/// <reference types="@cloudflare/workers-types" />

import { DurableObject } from "cloudflare:workers";
import { DURABLE_ROOM_PREFIX, publicPlayerId, roomCodeSchema } from "@uno/protocol";
import { createRoomRuntime, type AckResult, type Room, type RoomSocket, type TimeoutHandle } from "../src/room-runtime.js";

interface Env {
  ROOMS: DurableObjectNamespace<UnoRoom>;
  PRESENCE: DurableObjectNamespace<OnlinePresence>;
  WEB_ORIGIN: string;
}

type Connection = { id: string; playerId: string; code: string; canCreate: boolean };
type PendingMessage = { socket: WebSocket; data: string };
type Listener = (...args: never[]) => void;
type SavedRoom = Omit<Room, "kickedGuestIds"> & { kickedGuestIds: string[]; presenceTracked?: boolean };
type RoomPresence = { room: string; players: string[]; active: boolean };

const noPayload = new Set(["room:start", "room:leave", "game:draw", "game:pass"]);
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newRoomCode(): string {
  // Render's alphabet excludes 0, so older invites can keep using Render during cutover.
  return DURABLE_ROOM_PREFIX + Array.from(crypto.getRandomValues(new Uint8Array(5)), (byte) => alphabet[byte % alphabet.length]).join("");
}

async function onlineCounts(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (origin && origin !== env.WEB_ORIGIN) return new Response("Forbidden", { status: 403 });
  const cacheKey = new Request(new URL("/online", request.url).href);
  const cache = caches.default;
  let result = await cache.match(cacheKey);
  if (!result) {
    try {
      const counts = await env.PRESENCE.getByName("online").counts();
      result = Response.json(counts, { headers: { "Cache-Control": "public, max-age=15" } });
      ctx.waitUntil(cache.put(cacheKey, result.clone()).catch(() => {}));
    } catch {
      return Response.json({ error: "Online count unavailable" }, { status: 503, headers: { "Access-Control-Allow-Origin": env.WEB_ORIGIN } });
    }
  }
  const headers = new Headers(result.headers);
  headers.set("Access-Control-Allow-Origin", env.WEB_ORIGIN);
  return new Response(result.body, { headers });
}

export class OnlinePresence extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS presence (room TEXT PRIMARY KEY, players TEXT NOT NULL, active INTEGER NOT NULL)");
  }

  update(presence: RoomPresence): void {
    const { room, players, active } = presence;
    if (players.length === 0) {
      this.ctx.storage.sql.exec("DELETE FROM presence WHERE room = ?", room);
    } else {
      this.ctx.storage.sql.exec(
        "INSERT INTO presence VALUES (?, ?, ?) ON CONFLICT(room) DO UPDATE SET players = excluded.players, active = excluded.active",
        room, JSON.stringify(players), Number(active),
      );
    }
  }

  counts(): { playersOnline: number; activeRooms: number } {
    return this.ctx.storage.sql.exec<{ playersOnline: number; activeRooms: number }>(`
      SELECT
        (SELECT COUNT(DISTINCT value) FROM presence, json_each(presence.players)) AS playersOnline,
        (SELECT COUNT(*) FROM presence WHERE active = 1) AS activeRooms
    `).one();
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/health") return Response.json({ ok: true, backend: "durable-objects" });
    if (path === "/online" && request.method === "GET") return onlineCounts(request, env, ctx);
    const target = /^\/rooms\/([^/]+)$/.exec(path)?.[1];
    if (!target) return new Response("Not found", { status: 404 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket required", { status: 426 });
    }
    if (request.headers.get("Origin") !== env.WEB_ORIGIN) return new Response("Forbidden", { status: 403 });
    const url = new URL(request.url);
    const guestId = url.searchParams.get("guestId");
    if (!guestId || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(guestId)) {
      return new Response("Invalid guest ID", { status: 400 });
    }
    const creating = target === "new";
    const code = roomCodeSchema.safeParse(creating ? newRoomCode() : target);
    if (!code.success) return new Response("Invalid room code", { status: 400 });
    url.pathname = creating ? "/create" : "/join";
    url.searchParams.set("code", code.data);
    return env.ROOMS.getByName(code.data).fetch(new Request(url, request));
  },
} satisfies ExportedHandler<Env>;

export class UnoRoom extends DurableObject<Env> {
  private readonly timers = new Map<TimeoutHandle, { when: number; callback: () => void }>();
  private timerSequence = 0;
  private deadline: number | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private outbound: PendingMessage[] = [];
  private runtime?: ReturnType<typeof createRoomRuntime>;
  private presenceTracked = false;
  private pendingPresence?: RoomPresence;
  private presenceRetryAt?: number;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const [saved, deadline, pendingPresence] = await Promise.all([
        ctx.storage.get<SavedRoom>("room"),
        ctx.storage.getAlarm(),
        ctx.storage.get<RoomPresence>("pendingPresence"),
      ]);
      this.deadline = deadline;
      this.presenceTracked = saved?.presenceTracked ?? false;
      this.pendingPresence = pendingPresence;
      if (pendingPresence) this.presenceRetryAt = Date.now();
      if (saved) this.roomRuntime(saved.code).restore({ ...saved, kickedGuestIds: new Set(saved.kickedGuestIds) });
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const code = url.searchParams.get("code")!;
    // The public player ID is derived from the browser credential without exposing it.
    const playerId = await publicPlayerId(url.searchParams.get("guestId")!);
    if (this.ctx.getWebSockets().length >= 24) return new Response("Too many connections", { status: 429 });
    const pair = new WebSocketPair();
    const connection: Connection = { id: crypto.randomUUID(), playerId, code, canCreate: url.pathname === "/create" };
    this.ctx.acceptWebSocket(pair[1], [connection.id]);
    pair[1].serializeAttachment(connection);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private roomRuntime(code: string) {
    return this.runtime ??= createRoomRuntime({
      findSocket: (id) => {
        const socket = this.ctx.getWebSockets(id)[0];
        return socket ? this.adapter(socket) : undefined;
      },
      broadcast: (room, event, payload) => {
        for (const socket of this.ctx.getWebSockets()) {
          const connection = socket.deserializeAttachment() as Connection;
          if (this.runtime?.socketRooms.get(connection.id) === room) this.send(socket, { event, payload });
        }
      },
    }, {
      setTimeout: (callback, delay) => {
        const handle = ++this.timerSequence as unknown as TimeoutHandle;
        this.timers.set(handle, { when: Date.now() + delay, callback });
        return handle;
      },
      clearTimeout: (handle) => { this.timers.delete(handle); },
    }, code);
  }

  private adapter(socket: WebSocket, listeners?: Map<string, Listener>): RoomSocket {
    const connection = socket.deserializeAttachment() as Connection;
    return {
      id: connection.id,
      handshake: { auth: { guestId: connection.playerId } },
      on: (event, listener) => { listeners?.set(event, listener); },
      emit: (event, payload) => this.send(socket, { event, payload }),
      join: () => {},
      leave: () => {},
    };
  }

  private send(socket: WebSocket, frame: object): void {
    this.outbound.push({ socket, data: JSON.stringify(frame) });
  }

  private snapshot(): string | undefined {
    const room = this.runtime?.rooms.values().next().value;
    if (!room) return undefined;
    const { turnTimer, hostTransferTimer, cleanupTimer, players, game, ...state } = room;
    const savedGame = game ? { ...game, random: undefined } : undefined;
    return JSON.stringify({
      ...state, game: savedGame, presenceTracked: this.presenceTracked,
      players: players.map(({ reactionTimer, ...player }) => player),
      kickedGuestIds: [...room.kickedGuestIds],
    } satisfies SavedRoom);
  }

  private presence(): RoomPresence | undefined {
    const room = this.runtime?.rooms.values().next().value;
    if (!room) return undefined;
    return {
      room: room.code,
      players: room.players.filter((player) => player.connected).map((player) => player.id).sort(),
      active: room.status === "in_game",
    };
  }

  private async flushPresence(now: number): Promise<void> {
    if (!this.pendingPresence || (this.presenceRetryAt ?? 0) > now) return;
    try {
      await this.env.PRESENCE.getByName("online").update(this.pendingPresence);
    } catch {
      this.presenceRetryAt = now + 30_000;
      return;
    }
    await this.ctx.storage.delete("pendingPresence");
    this.pendingPresence = undefined;
    this.presenceRetryAt = undefined;
  }

  private enqueue(operation: () => void, fromAlarm = false): Promise<void> {
    const work = this.queue.then(async () => {
      const before = this.snapshot();
      const previousPresence = this.presence();
      if (fromAlarm) this.deadline = null;
      const now = Date.now();
      const due = [...this.timers].filter(([, timer]) => timer.when <= now).sort((a, b) => a[1].when - b[1].when);
      for (const [handle, timer] of due) if (this.timers.delete(handle)) timer.callback();
      operation();
      const currentPresence = this.presence();
      const updatedPresence = currentPresence ?? (previousPresence && { room: previousPresence.room, players: [], active: false });
      const presenceChanged = updatedPresence && (!this.presenceTracked || JSON.stringify(previousPresence) !== JSON.stringify(currentPresence));
      if (presenceChanged) {
        this.presenceTracked = true;
        this.pendingPresence = updatedPresence;
        this.presenceRetryAt = undefined;
      }
      const after = this.snapshot();
      try {
        if (presenceChanged) {
          await this.ctx.storage.transaction(async (storage) => {
            await storage.put("pendingPresence", updatedPresence);
            if (after) await storage.put("room", JSON.parse(after) as SavedRoom);
            else await storage.delete("room");
          });
        } else if (before !== after) {
          if (after) await this.ctx.storage.put("room", JSON.parse(after) as SavedRoom);
          else await this.ctx.storage.delete("room");
        }
        await this.flushPresence(now);
        const next = [...this.timers.values()].reduce<number | null>(
          (earliest, timer) => earliest === null ? timer.when : Math.min(earliest, timer.when),
          this.presenceRetryAt ?? null,
        );
        // An earlier alarm can wake us up without firing any superseded timers.
        // Keep it to avoid a storage write every time a move pushes the turn deadline back.
        if (next !== this.deadline && (next === null || this.deadline === null || next < this.deadline)) {
          if (next === null) await this.ctx.storage.deleteAlarm();
          else await this.ctx.storage.setAlarm(next);
          this.deadline = next;
        }
      } catch (error) {
        this.outbound = [];
        this.ctx.abort("Unable to persist room state");
        throw error;
      }
      for (const { socket, data } of this.outbound.splice(0)) {
        if (socket.readyState === WebSocket.OPEN) {
          try { socket.send(data); } catch { /* A concurrent disconnect needs no broadcast. */ }
        }
      }
    });
    this.queue = work.catch(() => {});
    return work;
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string" || message.length > 4096) {
      socket.close(1009, "Invalid message size");
      return Promise.resolve();
    }
    let frame: { event?: string; id?: number; payload?: unknown };
    try { frame = JSON.parse(message); } catch { return Promise.resolve(); }
    if (!frame || typeof frame.event !== "string" || !Number.isSafeInteger(frame.id)) return Promise.resolve();
    const { event, id, payload } = frame;
    return this.enqueue(() => {
      const connection = socket.deserializeAttachment() as Connection;
      const listeners = new Map<string, Listener>();
      this.roomRuntime(connection.code).attach(this.adapter(socket, listeners));
      const handler = listeners.get(event);
      const ack = (result: AckResult) => this.send(socket, { id, result });
      if (!handler || event === "disconnect" || (event === "room:create" && !connection.canCreate)) {
        ack({ ok: false, code: "INVALID_INPUT", message: "Invalid request." });
        return;
      }
      const invoke = handler as (...args: unknown[]) => void;
      if (noPayload.has(event)) invoke(ack);
      else invoke(payload, ack);
    });
  }

  override webSocketClose(socket: WebSocket): Promise<void> {
    return this.enqueue(() => {
      const connection = socket.deserializeAttachment() as Connection;
      const listeners = new Map<string, Listener>();
      this.roomRuntime(connection.code).attach(this.adapter(socket, listeners));
      listeners.get("disconnect")?.();
      socket.close();
    });
  }

  override webSocketError(socket: WebSocket): Promise<void> {
    return this.webSocketClose(socket);
  }

  override alarm(): Promise<void> {
    return this.enqueue(() => {}, true);
  }
}
