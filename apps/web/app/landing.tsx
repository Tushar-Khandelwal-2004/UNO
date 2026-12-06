"use client";

import { useEffect, useState } from "react";
import { connectRealtime, getRealtimeCredential, type RealtimeSocket } from "./realtime-client";
import Image from "next/image";
import Link from "next/link";
import { LandingFan } from "./landing-fan";
import { useRouter } from "next/navigation";
import { roomCodeSchema, type PublicRoom } from "@uno/protocol";

type EntryMode = "choose" | "create" | "join";

function focusFormHeading(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
}

export default function Landing() {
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
    <main
      data-landing-mode={mode}
      className={`fixed inset-0 isolate grid h-dvh grid-rows-[auto_minmax(0,1fr)_var(--fan-space)] overflow-hidden bg-landing-table text-stone-100 [font-family:var(--font-nunito)] ${mode === "choose" ? "[--fan-space:clamp(78px,22dvh,254px)]" : "[--fan-space:clamp(52px,14dvh,112px)] [@media(max-height:400px)_and_(max-width:559px)]:[--fan-space:38px]"}`}
    >
      <header className="relative z-10 flex min-h-14 items-center justify-between gap-3 px-[clamp(14px,4vw,64px)] pt-[env(safe-area-inset-top)] text-xs [@media(max-height:479px)]:min-h-11">
        <a href="/" aria-label="playuno home" className="inline-flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          <Image
            src="/brand/logo-primary-dark.svg"
            alt=""
            width={1136}
            height={296}
            className="h-auto w-28 [@media(max-height:479px)]:w-24"
          />
        </a>
        <a href="https://github.com/Tushar-Khandelwal-2004" className="inline-flex min-h-11 items-center rounded-sm text-stone-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Contact me on GitHub</a>
      </header>

      <section data-landing-content className="relative z-10 grid min-h-0 place-items-center px-[clamp(16px,5vw,48px)]">
        {mode === "choose" ? (
          <div className="grid justify-items-center gap-[clamp(8px,2.4dvh,24px)] text-center">
            {kickedMessage ? <p role="alert" className="text-sm text-stone-200">{kickedMessage}</p> : null}
            <h1 className="text-[clamp(46px,min(12vw,15dvh),156px)] leading-[.94] font-black tracking-[-.075em] motion-safe:animate-[landing-rise_700ms_cubic-bezier(.2,.75,.25,1)_both]">
              Deal me in<span className="text-[#f3ca65]">.</span>
            </h1>
            <p className="text-[clamp(14px,2.7dvh,22px)] tracking-wide text-stone-300 motion-safe:animate-[landing-rise_700ms_100ms_cubic-bezier(.2,.75,.25,1)_both]">Free to play. No sign in.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-[clamp(14px,3vw,32px)] gap-y-1 pt-[clamp(0px,1dvh,12px)] motion-safe:animate-[landing-rise_700ms_200ms_cubic-bezier(.2,.75,.25,1)_both]">
              <button type="button" onClick={() => setMode("create")} className="relative isolate min-h-[clamp(44px,7dvh,68px)] rounded-full bg-[#f3ca65] px-[clamp(26px,5vw,58px)] text-[clamp(16px,2.6dvh,21px)] font-black text-[#241b0a] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none">
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border border-[#f3ca65] opacity-0 motion-safe:animate-[landing-pulse_5s_2s_ease-out_infinite]" />
                Play now
              </button>
              <button type="button" onClick={() => setMode("join")} className="min-h-11 rounded-sm px-1 text-sm font-bold text-stone-300 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Join with a code</button>
            </div>
          </div>
        ) : (
          <div className="grid w-full max-w-lg [grid-template-rows:1fr] motion-safe:animate-[landing-form-in_240ms_ease-out] [@media(max-height:479px)_and_(min-width:560px)]:max-w-3xl">
            <div className="grid min-h-0 items-center gap-[clamp(6px,1.7dvh,20px)] [@media(max-height:479px)_and_(min-width:560px)]:grid-cols-[1fr_1.25fr] [@media(max-height:479px)_and_(min-width:560px)]:gap-x-6">
              <div className="grid gap-1">
                <p className="text-xs font-extrabold tracking-wide text-stone-300">Private rooms · No sign in</p>
                <h1 className="text-[clamp(22px,min(7vw,5dvh),45px)] leading-tight font-black tracking-tight">Ready to play?</h1>
                <p className="max-w-sm text-sm leading-snug text-stone-300 [@media(max-height:400px)_and_(max-width:559px)]:text-xs">Create a room for your friends or join an existing game with a room code.</p>
                {kickedMessage ? <p role="alert" className="text-sm font-bold text-stone-100">{kickedMessage}</p> : null}
              </div>
              <form className={`grid gap-[clamp(5px,1.45dvh,12px)] ${mode === "join" ? "[@media(max-height:450px)_and_(max-width:559px)]:grid-cols-2" : ""}`} onSubmit={(event) => { event.preventDefault(); if (canSubmit) submit(); }}>
                <div className="col-span-full flex items-center gap-3">
                  <button type="button" aria-label="Back to room options" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onClick={() => { setMode("choose"); setError(""); }}>←</button>
                  <div>
                    <span className="block text-xs font-extrabold tracking-wide text-stone-300">{mode === "create" ? "New game" : "Join game"}</span>
                    <h2 tabIndex={-1} ref={focusFormHeading} className="text-[clamp(18px,4dvh,26px)] leading-tight font-black focus:outline-none">{mode === "create" ? "Create your room" : "Join your friends"}</h2>
                  </div>
                </div>
                <label className="grid min-w-0 gap-1 text-sm font-bold text-stone-300">
                  Your name
                  <input className="min-h-11 min-w-0 rounded-lg border border-white/25 bg-[#1c1f22] px-3 text-base text-stone-100 placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white" value={displayName} maxLength={20} onChange={(event) => setDisplayName(event.target.value)} placeholder="e.g. Card Shark" />
                </label>
                {mode === "join" ? (
                  <label className="grid min-w-0 gap-1 text-sm font-bold text-stone-300">
                    Room code
                    <input className="min-h-11 min-w-0 rounded-lg border border-white/25 bg-[#1c1f22] px-3 text-base uppercase tracking-[.18em] text-stone-100 placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white" value={roomCode} maxLength={6} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} placeholder="ABC123" />
                  </label>
                ) : null}
                <button type="submit" className="col-span-full min-h-11 rounded-full bg-[#f3ca65] px-4 font-black text-[#241b0a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-65" disabled={!canSubmit}>{busy ? "Connecting…" : mode === "create" ? "Create room" : "Join room"}</button>
                {error ? <p role="alert" className="col-span-full text-sm text-stone-100">{error}</p> : null}
              </form>
            </div>
          </div>
        )}
      </section>

      <LandingFan compact={mode !== "choose"} />
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between px-[clamp(10px,3vw,48px)] pb-[env(safe-area-inset-bottom)] text-[11px] leading-tight text-stone-400">
        <span className={`mb-3 max-w-[64px] sm:max-w-none ${mode === "choose" ? "" : "[@media(max-height:400px)_and_(max-width:559px)]:mb-1 [@media(max-height:400px)_and_(max-width:559px)]:max-w-[86px]"}`}>Not affiliated with Mattel</span>
        <Link href="/how-to-play" className="pointer-events-auto inline-flex min-h-11 items-center rounded-sm text-stone-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">How to play</Link>
      </footer>
    </main>
  );
}
