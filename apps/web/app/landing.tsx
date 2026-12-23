"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { readCharacter } from "./saved-character";
import { connectRealtime, getRealtimeCredential, type RealtimeSocket } from "./realtime-client";
import { field, ghost, panel, primary } from "./landing-styles";
import { useRouter } from "next/navigation";
import { normalizeRoomCode, roomCodeSchema, type PublicRoom } from "@uno/protocol";

type EntryMode = "create" | "join";

export default function QuickStart() {
  const router = useRouter();
  const [mode, setMode] = useState<EntryMode>("create");
  const [displayName, setDisplayName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [socket, setSocket] = useState<RealtimeSocket | null>(null);
  const [createdCode, setCreatedCode] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const [kickedMessage, setKickedMessage] = useState("");

  useEffect(() => {
    const invite = roomCodeSchema.safeParse(new URLSearchParams(window.location.search).get("room"));
    if (invite.success) {
      title.current?.focus();
      setRoomCode(invite.data);
      setMode("join");
    }
    const section = title.current?.closest("section");
    function selectMode(event: Event) {
      const mode = (event as CustomEvent<EntryMode>).detail;
      setMode(mode);
      setError("");
    }
    if (!invite.success && window.location.hash === "#join") setMode("join");
    section?.addEventListener("playuno:entry-mode", selectMode);
    const message = window.localStorage.getItem("uno-kicked-message");
    if (message) { setKickedMessage(message); window.localStorage.removeItem("uno-kicked-message"); }
    return () => section?.removeEventListener("playuno:entry-mode", selectMode);
  }, []);

  useEffect(() => {
    return () => {
      socket?.disconnect();
    };
  }, [socket]);

  function connect(): RealtimeSocket {
    const room = mode === "create" ? "new" : roomCode;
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
      if (mode === "create") setCreatedCode(result.room.code);
      continueToRoom(result.room, displayName.trim());
    };

    if (mode === "create") {
      activeSocket.emit("room:create", { displayName, character: readCharacter() }, done);
    } else {
      activeSocket.emit("room:join", { roomCode: roomCode, displayName, character: readCharacter() }, done);
    }
  }

  const canSubmit = displayName.trim().length > 0 && !busy && (mode === "create" || roomCode.trim().length === 6);

  return (
    <section aria-labelledby="quick-heading" className="arcade-split arcade-quick relative" id="quick-start" tabIndex={-1}>
      <span id="join" className="absolute top-0 scroll-mt-5" aria-hidden="true" />
      <span id="play-now" className="absolute top-0 scroll-mt-5" aria-hidden="true" />
      <div>
        <p className="arcade-kicker">01 / Get in the game</p>
        <h2 id="quick-heading" ref={title} tabIndex={-1} className="arcade-heading focus-visible:outline-2 focus-visible:outline-offset-4">Quick <span>start</span></h2>
        <p className="arcade-body">Create a private lobby or join your friends with a room code.</p>
      </div>
      <div className={panel + " arcade-terminal"}>
        <div aria-hidden="true" className="mb-5 flex gap-[5px] border-b border-[#333] pb-[15px]">
          <span className="size-[10px] rounded-full border border-white" />
          <span className="size-[10px] rounded-full border border-white" />
          <span className="size-[10px] rounded-full border border-white" />
        </div>
        <div className="mb-5 flex flex-wrap gap-[10px]">
          <a href="#quick-start" data-entry-focus="create" aria-current={mode === "create" ? "true" : undefined} className={ghost} onClick={() => { setMode("create"); setError(""); }}>Create</a>
          <a href="#join" aria-current={mode === "join" ? "true" : undefined} className={ghost} onClick={() => { setMode("join"); setError(""); }}>Join</a>
        </div>
        {kickedMessage && <p role="alert" className="mb-[15px]">{kickedMessage}</p>}
        <form className="grid max-w-xl gap-[15px]" onSubmit={(event) => { event.preventDefault(); if (canSubmit) submit(); }}>
          <label className="arcade-label grid gap-[5px]">
            <span>
              <span className="sr-only">Your name</span>
              <span aria-hidden="true">
                {Array.from("$ Your name", (letter, index) => (
                  <span key={index} className="arcade-prompt-letter" style={{ "--letter": index } as CSSProperties}>{letter}</span>
                ))}
                <span className="arcade-cursor" />
              </span>
            </span>
            <input name="displayName" className={field} value={displayName} maxLength={20} autoComplete="nickname" required onChange={(event) => setDisplayName(event.target.value)} />
          </label>
          {mode === "join" && (
            <label className="arcade-label grid gap-[5px]">
              <span><span aria-hidden="true">$ </span>Room code</span>
              <input name="roomCode" className={field + " uppercase"} value={roomCode} maxLength={6} autoCapitalize="characters" spellCheck={false} required onChange={(event) => setRoomCode(normalizeRoomCode(event.target.value))}
                onPaste={(event) => {
                  const text = event.clipboardData.getData("text").trim();
                  const invite = text.match(/(?:\/room\/|[?&]room=)([a-z0-9]{6})(?=[/?#&\s]|$)/i);
                  const parsed = roomCodeSchema.safeParse(invite?.[1] ?? text);
                  if (parsed.success) {
                    event.preventDefault();
                    setRoomCode(parsed.data);
                  }
                }} />
            </label>
          )}
          <button type="submit" className={primary + " arcade-submit"} disabled={!canSubmit}>{busy ? "Connecting…" : mode === "create" ? "Create room" : "Join room"}</button>
          {error && <p role="alert">{error}</p>}
          <output aria-live="polite" className={createdCode ? "text-3xl font-bold tracking-[.1em]" : "sr-only"}>{createdCode && `Room code: ${createdCode}`}</output>
        </form>
      </div>
    </section>
  );
}
