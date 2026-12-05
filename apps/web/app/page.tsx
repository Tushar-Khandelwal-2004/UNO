"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { connectRealtime, getRealtimeCredential, type RealtimeSocket } from "./realtime-client";
import { OnlineCounts } from "./online-counts";
import { useRouter } from "next/navigation";
import { roomCodeSchema, type PublicRoom } from "@uno/protocol";

type EntryMode = "choose" | "create" | "join";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<EntryMode>("choose");
  const [displayName, setDisplayName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [socket, setSocket] = useState<RealtimeSocket | null>(null);
  const [kickedMessage, setKickedMessage] = useState("");

  useEffect(() => {
    const invite = roomCodeSchema.safeParse(new URLSearchParams(window.location.search).get("room"));
    if (invite.success) {
      setRoomCode(invite.data);
      setMode("join");
    }
    const message = window.localStorage.getItem("uno-kicked-message");
    if (message) { setKickedMessage(message); window.localStorage.removeItem("uno-kicked-message"); }
  }, []);

  useEffect(() => {
    return () => {
      socket?.disconnect();
    };
  }, [socket]);

  function connect(): RealtimeSocket {
    const room = mode === "create" ? "new" : roomCode.trim().toUpperCase();
    const nextSocket = connectRealtime(getRealtimeCredential(room), room);
    setSocket(nextSocket);
    return nextSocket;
  }

  function continueToRoom(room: PublicRoom, name: string) {
    window.localStorage.setItem(`uno-name:${room.code}`, name);
    window.localStorage.setItem("uno-last-room", room.code);
    router.push(`/room/${room.code}`);
  }

  function submit() {
    setError("");
    setBusy(true);
    const activeSocket = connect();
    const done = (result: { ok: boolean; room?: PublicRoom; message?: string }) => {
      setBusy(false);
      if (!result.ok || !result.room) {
        setError(result.message ?? "Unable to enter the room.");
        activeSocket.disconnect();
        return;
      }
      continueToRoom(result.room, displayName.trim());
    };

    if (mode === "create") {
      activeSocket.emit("room:create", { displayName }, done);
    } else {
      activeSocket.emit("room:join", { roomCode: roomCode.trim().toUpperCase(), displayName }, done);
    }
  }

  const canSubmit = displayName.trim().length > 0 && !busy && (mode === "create" || roomCode.trim().length === 6);

  return (
    <main className="fixed inset-0 grid h-dvh place-items-center overflow-hidden bg-uno-background p-3 text-uno-text">
      <section className={`grid w-full max-w-xl gap-[clamp(8px,2dvh,24px)] rounded-panel border border-white/15 bg-gradient-to-br from-[#30383d]/95 to-[#202528]/95 p-[clamp(12px,4dvh,40px)] shadow-panel ${mode !== "choose" ? "[@media(max-height:479px)_and_(min-width:560px)]:max-w-3xl [@media(max-height:479px)_and_(min-width:560px)]:grid-cols-[1fr_1.4fr] [@media(max-height:479px)_and_(min-width:560px)]:gap-x-6" : ""}`}>
        <div className="grid self-center gap-[clamp(8px,2dvh,24px)]">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/logo-primary-dark.svg"
              alt="playuno"
              width={1136}
              height={296}
              className="h-auto w-28 shrink-0 [@media(max-height:400px)]:w-24"
            />
            <span className="text-xs font-extrabold uppercase tracking-[.16em] text-uno-muted">Private rooms · No sign-in</span>
          </div>
          <div>
            <h1 className="text-[clamp(26px,min(9vw,7dvh),64px)] leading-none font-extrabold tracking-[-.06em]">Ready to play?</h1>
            <p className="mt-1 max-w-md text-sm leading-5 text-uno-muted sm:text-base [@media(max-height:400px)]:text-xs [@media(max-height:400px)]:leading-4">Create a room for your friends or join an existing game with a room code.</p>
          </div>
        </div>
        {kickedMessage ? <p role="alert" className="col-span-full rounded-button border border-red-300/30 bg-red-500/15 px-3 py-1 text-sm font-extrabold text-red-100">{kickedMessage}</p> : null}

        {mode === "choose" ? (
          <div className="grid gap-3 [@media(max-height:479px)]:gap-2 [@media(max-height:400px)]:[&_small]:text-xs [@media(max-height:400px)]:[&_button]:gap-2 [@media(max-height:479px)_and_(min-width:560px)]:grid-cols-2">
            <button className="flex items-center gap-4 rounded-panel border border-white/20 bg-gradient-to-r from-[#6e3b34] to-[#3f3030] p-4 text-left transition-transform hover:-translate-y-0.5 hover:border-uno-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-uno-accent [@media(max-height:479px)]:p-2" onClick={() => setMode("create")}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-button bg-white/15 text-3xl">＋</span>
              <span><strong className="block text-base">Create room</strong><small className="block text-sm text-white/75">Start a new game and invite friends</small></span>
            </button>
            <button className="flex items-center gap-4 rounded-panel border border-white/20 bg-gradient-to-r from-[#234e75] to-[#293a4c] p-4 text-left transition-transform hover:-translate-y-0.5 hover:border-uno-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-uno-accent [@media(max-height:479px)]:p-2" onClick={() => setMode("join")}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-button bg-white/15 text-3xl">→</span>
              <span><strong className="block text-base">Join room</strong><small className="block text-sm text-white/75">Enter a room code from a friend</small></span>
            </button>
            <div className="col-span-full"><OnlineCounts /></div>
          </div>
        ) : (
          <form className={`grid gap-[clamp(8px,2dvh,16px)] [@media(max-height:479px)_and_(min-width:560px)]:col-start-2 [@media(max-height:479px)_and_(min-width:560px)]:row-start-1 ${mode === "join" ? "[@media(max-height:450px)_and_(max-width:559px)]:grid-cols-2" : ""}`} onSubmit={(event) => { event.preventDefault(); if (canSubmit) submit(); }}>
            <div className="col-span-full flex items-center gap-3">
              <button type="button" aria-label="Back to room options" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-uno-accent" onClick={() => { setMode("choose"); setError(""); }}>←</button>
              <div>
                <span className="block text-xs font-extrabold uppercase tracking-[.16em] text-uno-muted">{mode === "create" ? "New game" : "Join game"}</span>
                <h2 className="text-[clamp(20px,min(6vw,5dvh),32px)] leading-tight font-extrabold">{mode === "create" ? "Create your room" : "Join your friends"}</h2>
              </div>
            </div>
            <label className="grid gap-1 text-sm font-bold text-uno-muted">
              Your name
              <input className="min-h-11 min-w-0 rounded-button border border-white/20 bg-[#1c2225] px-3 text-base text-uno-text outline-none focus:border-uno-accent focus:ring-2 focus:ring-uno-accent/30" value={displayName} maxLength={20} onChange={(event) => setDisplayName(event.target.value)} placeholder="e.g. Card Shark" />
            </label>
            {mode === "join" ? (
              <label className="grid gap-1 text-sm font-bold text-uno-muted">
                Room code
                <input className="min-h-11 min-w-0 rounded-button border border-white/20 bg-[#1c2225] px-3 text-base uppercase tracking-[.18em] text-uno-text outline-none focus:border-uno-accent focus:ring-2 focus:ring-uno-accent/30" value={roomCode} maxLength={6} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} placeholder="ABC123" />
              </label>
            ) : null}
            <button type="submit" className="col-span-full min-h-11 rounded-button bg-uno-accent px-4 font-extrabold text-[#493600] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40" disabled={!canSubmit}>{busy ? "Connecting…" : mode === "create" ? "Create room" : "Join room"}</button>
            {error ? <p role="alert" className="col-span-full text-sm text-uno-error">{error}</p> : null}
          </form>
        )}
      </section>
    </main>
  );
}
