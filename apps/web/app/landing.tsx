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
        <div className="flex shrink-0 items-center [&>a]:grid [&>a]:size-11 [&>a]:place-items-center [&>a]:rounded-full [&>a]:text-stone-300 [&>a:focus-visible]:outline-2 [&>a:focus-visible]:outline-offset-2 [&>a:focus-visible]:outline-white">
          <a href="https://github.com/Tushar-Khandelwal-2004" aria-label="GitHub profile">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 translate-x-1 fill-current hover:text-white">
              <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.5-.29-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.64 0c2.15-1.45 3.09-1.15 3.09-1.15.62 1.55.23 2.69.12 2.98.72.79 1.15 1.79 1.15 3.02 0 4.32-2.63 5.27-5.14 5.55.41.35.76 1.03.76 2.08v3.1c0 .3.21.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
            </svg>
          </a>
          <a href="https://x.com/Beluga_69_69" aria-label="X profile">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] -translate-x-1 fill-current hover:text-white">
              <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.2L5.7 22H2.6l7.3-8.4L2.2 2h6.5l4.4 6.6L18.9 2Zm-1.1 18h1.7L7.7 3.9H5.9L17.8 20Z" />
            </svg>
          </a>
        </div>
      </header>

      <section data-landing-content className="relative z-10 grid min-h-0 place-items-center px-[clamp(16px,5vw,48px)]">
        {mode === "choose" ? (
          <div className="grid justify-items-center gap-[clamp(8px,2.4dvh,24px)] text-center">
            {kickedMessage ? <p role="alert" className="text-sm text-stone-200">{kickedMessage}</p> : null}
            <h1 className="text-[clamp(46px,min(12vw,15dvh),156px)] leading-[.94] font-black tracking-[-.075em] motion-safe:animate-[landing-rise_700ms_cubic-bezier(.2,.75,.25,1)_both]">
              Deal me in<span className="text-[#f3ca65]">.</span>
            </h1>
            <p className="text-[clamp(14px,2.7dvh,22px)] tracking-wide text-stone-300 motion-safe:animate-[landing-rise_700ms_100ms_cubic-bezier(.2,.75,.25,1)_both]">Play UNO online with friends. Free, no sign-in.</p>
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
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-end px-[clamp(10px,3vw,48px)] pb-[env(safe-area-inset-bottom)] text-[11px] leading-tight">
        <Link href="/how-to-play" className="pointer-events-auto inline-flex min-h-11 items-center rounded-sm text-stone-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">How to play</Link>
      </footer>
    </main>
  );
}
