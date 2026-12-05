import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";
import { pathToFileURL } from "node:url";
import process from "node:process";
import { Server } from "socket.io";
import { createRoomRuntime, type RealtimeServerOptions, type Room } from "./room-runtime.js";

export type { RealtimeServerOptions, Room } from "./room-runtime.js";

const PORT = Number(process.env.PORT ?? 4000);

export type RealtimeServer = { app: FastifyInstance; io: Server; rooms: Map<string, Room>; socketRooms: Map<string, string>; start: (port?: number, host?: string) => Promise<number>; close: () => Promise<void> };

export function createRealtimeServer(options: RealtimeServerOptions = {}): RealtimeServer {
  const publicTurnSeconds = new Set([0, 15, 30, 45, 60]);
  const requestedTurnSeconds = options.settings?.turnSeconds ?? options.turnSeconds;
  if (requestedTurnSeconds !== undefined && !publicTurnSeconds.has(requestedTurnSeconds) && process.env.NODE_ENV === "production") {
    throw new Error("Non-public turn timer overrides are unavailable in production");
  }
  const webOrigins = (options.webOrigin ?? process.env.WEB_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const app = Fastify({ logger: options.logger ?? false });
  const io = new Server(app.server, { cors: { origin: webOrigins, credentials: true } });
  const { attach, rooms, socketRooms, clearRoomTimers } = createRoomRuntime({
    findSocket: (id) => io.sockets.sockets.get(id),
    broadcast: (room, event, payload) => { io.to(room).emit(event, payload); },
  }, {
    ...options,
    debug: options.debug ?? (process.env.NODE_ENV !== "production" ? (message) => console.debug(`[uno-timer] ${message}`) : undefined),
  });
  io.on("connection", attach);
  void app.register(cors, { origin: webOrigins, credentials: true });
  app.get("/health", async () => ({ ok: true, rooms: rooms.size }));

  return {
    app,
    io,
    rooms,
    socketRooms,
    async start(port = PORT, host = "0.0.0.0") {
      await app.listen({ port, host });
      const address = app.server.address();
      return typeof address === "object" && address ? address.port : port;
    },
    async close() {
      for (const room of rooms.values()) clearRoomTimers(room);
      rooms.clear();
      socketRooms.clear();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      await app.close();
    },
  };
}

const isEntryPoint = process.argv[1] ? pathToFileURL(process.argv[1]).href === import.meta.url : false;
if (isEntryPoint && process.env.NODE_ENV !== "test") {
  const runtime = createRealtimeServer({ logger: true });
  void runtime.start(PORT, "0.0.0.0").then(() => runtime.app.log.info(`UNO realtime server listening on http://localhost:${PORT}`)).catch((error: unknown) => {
    runtime.app.log.error(error);
    process.exitCode = 1;
  });
}
