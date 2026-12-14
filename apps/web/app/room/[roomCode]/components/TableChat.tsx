"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CHAT_LIMIT, reactionSchema, type ChatMessage, type QuickMessage } from "@uno/protocol";
import type { RealtimeSocket } from "../../../realtime-client";
import styles from "./social.module.css";

type Props = {
  messages: (ChatMessage & { id: number })[];
  open: boolean;
  onClose: () => void;
  onReact: (emoji: QuickMessage) => void;
  socket: RealtimeSocket | null;
};

const colors = ["#f7c948", "#7dd3fc", "#86efac", "#fda4af", "#d8b4fe"];

function nameColor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length];
}

export function TableChat({ messages, open, onClose, onReact, socket }: Props) {
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && !panel.current?.contains(target) && !target.closest('[data-testid="chat-button"]')) onClose();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      if (!socket?.connected) throw new Error();
      const result = await socket.timeout(5000).emitWithAck("chat:send", { text: draft.trim() });
      if (result.ok) setDraft("");
      else setError(result.message ?? "Message failed.");
    } catch {
      setError("Connection interrupted. Try again.");
    } finally {
      setSending(false);
    }
  }

  const renderMessage = (message: Props["messages"][number], preview: boolean) => (
    <p key={message.id} className={preview ? styles.preview : "px-2 py-1 wrap-anywhere"}>
      <strong style={{ color: nameColor(message.playerId) }}><bdi>{message.displayName}</bdi> </strong>
      <bdi>{message.text}</bdi>
    </p>
  );

  return (<>
    <div role="log" aria-hidden={open} className={styles.feed} style={{ visibility: open ? "hidden" : "visible" }}>
      {messages.slice(-4).map(message => renderMessage(message, true))}
    </div>
    {open && <aside ref={panel} aria-label="Table chat" className={styles.panel}>
      <header className="flex items-center justify-between pl-2 text-sm font-extrabold">
        Table chat
        <button aria-label="Close chat" className="size-8 rounded-full hover:bg-white/10" onClick={onClose}>✕</button>
      </header>
      <div ref={log} role="log" className="min-h-0 overflow-y-auto overscroll-contain text-sm leading-snug">
        {messages.map(message => renderMessage(message, false))}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {reactionSchema.shape.messageId.options.map(emoji => (
          <button key={emoji} className="h-9 rounded-lg bg-white/5 text-xl transition hover:bg-white/15 active:scale-90 motion-reduce:transition-none"
            onClick={() => { onReact(emoji); onClose(); }}>{emoji}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
      <form onSubmit={send} className="flex gap-1">
        <input aria-label="Message" placeholder="Message the table…" maxLength={CHAT_LIMIT} value={draft}
          readOnly={sending} onChange={event => setDraft(event.target.value)}
          className="min-w-0 flex-1 rounded-button bg-black/25 px-3 text-base outline-uno-accent" />
        <button disabled={sending || !draft.trim()} className="min-h-10 rounded-button bg-uno-accent px-3 text-sm font-extrabold text-[#493600] disabled:opacity-50">Send</button>
      </form>
    </aside>}
  </>);
}
