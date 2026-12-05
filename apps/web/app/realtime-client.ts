"use client";

import { io } from "socket.io-client";
import { DURABLE_ROOM_PREFIX, publicPlayerId, type PublicRoom } from "@uno/protocol";

const endpoint = process.env.NEXT_PUBLIC_REALTIME_URL ?? "http://localhost:4000";
const legacyEndpoint = process.env.NEXT_PUBLIC_LEGACY_REALTIME_URL;
const useWebSocket = process.env.NEXT_PUBLIC_REALTIME_TRANSPORT === "websocket";
export const onlineCountsUrl = useWebSocket ? new URL("/online", endpoint).href : undefined;

type Result = { ok: boolean; room?: PublicRoom; code?: string; message?: string };
type Listener = (...args: never[]) => void;
type Ack = (result: Result) => void;
type Frame = { id: number; event: string; payload?: unknown };
type Pending = { frame: Frame; sent: boolean; timer: ReturnType<typeof setTimeout>; resolve: Ack };

export interface RealtimeSocket {
  readonly connected: boolean;
  on(event: string, listener: Listener): unknown;
  emit(event: string, ...args: unknown[]): unknown;
  timeout(milliseconds: number): { emitWithAck(event: string, payload?: unknown): Promise<Result> };
  connect(): unknown;
  disconnect(): unknown;
}

class RoomWebSocket implements RealtimeSocket {
  private socket?: WebSocket;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private stopped = true;
  private retries = 0;
  private sequence = 0;
  private readonly listeners = new Map<string, Listener[]>();
  private readonly pending = new Map<number, Pending>();

  constructor(private readonly url: URL) {}

  get connected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  on(event: string, listener: Listener): void {
    const listeners = this.listeners.get(event) ?? [];
    listeners.push(listener);
    this.listeners.set(event, listeners);
  }

  private notify(event: string, payload?: unknown): void {
    for (const listener of this.listeners.get(event) ?? []) {
      (listener as (data: unknown) => void)(payload);
    }
  }

  private finish(id: number, result: Result): void {
    const waiting = this.pending.get(id);
    if (!waiting) return;
    this.pending.delete(id);
    clearTimeout(waiting.timer);
    waiting.resolve(result);
  }

  private send(waiting: Pending): void {
    if (!this.connected || waiting.sent) return;
    this.socket!.send(JSON.stringify(waiting.frame));
    waiting.sent = true;
  }

  private request(event: string, payload: unknown, milliseconds: number, resolve: Ack): void {
    const id = ++this.sequence;
    const timer = setTimeout(() => this.finish(id, { ok: false, code: "TIMEOUT", message: "The server did not respond. Try again." }), milliseconds);
    const waiting = { frame: { id, event, payload }, sent: false, timer, resolve };
    this.pending.set(id, waiting);
    this.send(waiting);
  }

  emit(event: string, ...args: unknown[]): void {
    const ack = args.at(-1);
    if (typeof ack !== "function") return;
    this.request(event, args.length > 1 ? args[0] : undefined, 12_000, ack as Ack);
  }

  timeout(milliseconds: number) {
    return {
      emitWithAck: (event: string, payload?: unknown): Promise<Result> =>
        new Promise((resolve, reject) => this.request(event, payload, milliseconds, (result) => {
          if (result.code === "TIMEOUT" || result.code === "DISCONNECTED") reject(new Error(result.message));
          else resolve(result);
        })),
    };
  }

  connect(): void {
    if (this.socket && this.socket.readyState < WebSocket.CLOSING) return;
    this.stopped = false;
    const socket = new WebSocket(this.url);
    this.socket = socket;
    let opened = false;
    socket.addEventListener("open", () => {
      if (this.socket !== socket) return;
      opened = true;
      this.retries = 0;
      this.notify("connect");
      for (const waiting of this.pending.values()) this.send(waiting);
    });
    socket.addEventListener("message", ({ data }) => {
      if (this.socket !== socket || typeof data !== "string") return;
      const frame = JSON.parse(data) as { id?: number; result?: Result; event?: string; payload?: unknown };
      if (frame.id !== undefined && frame.result) this.finish(frame.id, frame.result);
      if (frame.event) this.notify(frame.event, frame.payload);
    });
    socket.addEventListener("close", () => {
      if (this.socket !== socket) return;
      this.socket = undefined;
      for (const [id, waiting] of this.pending) {
        if (waiting.sent) this.finish(id, { ok: false, code: "DISCONNECTED", message: "The connection was interrupted." });
      }
      this.notify(opened ? "disconnect" : "connect_error");
      if (!this.stopped) {
        const delay = Math.min(5_000, 250 * 2 ** this.retries++);
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
      }
    });
  }

  disconnect(): void {
    this.stopped = true;
    clearTimeout(this.reconnectTimer);
    const socket = this.socket;
    this.socket = undefined;
    socket?.close();
    for (const waiting of this.pending.values()) clearTimeout(waiting.timer);
    this.pending.clear();
  }
}

function usesNativeSocket(room: string): boolean {
  return useWebSocket && (!legacyEndpoint || room === "new" || room.startsWith(DURABLE_ROOM_PREFIX));
}

export function getRealtimeCredential(room: string): string {
  const storageKey = usesNativeSocket(room) ? "uno-cloudflare-guest-id" : "uno-guest-id";
  const existing = window.localStorage.getItem(storageKey);
  if (existing) return existing;
  const credential = crypto.randomUUID();
  window.localStorage.setItem(storageKey, credential);
  return credential;
}

export async function realtimePlayerId(guestId: string, room: string): Promise<string> {
  return usesNativeSocket(room) ? publicPlayerId(guestId) : guestId;
}

export function connectRealtime(guestId: string, room: string, autoConnect = true): RealtimeSocket {
  if (!usesNativeSocket(room)) return io(useWebSocket ? legacyEndpoint : endpoint, { auth: { guestId }, autoConnect });
  const url = new URL(`/rooms/${encodeURIComponent(room)}`, endpoint);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("guestId", guestId);
  const socket = new RoomWebSocket(url);
  if (autoConnect) socket.connect();
  return socket;
}
