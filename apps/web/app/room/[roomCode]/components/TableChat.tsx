"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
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

const compactChat = () => window.matchMedia("(max-width: 1023px), (max-height: 479px)").matches;

const colors = ["#f7c948", "#7dd3fc", "#86efac", "#fda4af", "#d8b4fe"];

function nameColor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length];
}

export function TableChat({ messages, open, onClose, onReact, socket }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const lastLine = useRef<HTMLParagraphElement | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState<"compact" | "desktop" | null>(null);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const feed = log.current;
    const previous = lastLine.current;
    lastLine.current = feed?.querySelector<HTMLParagraphElement>("p:last-child") ?? null;
    if (!feed) return;
    // A new message can arrive before the browser dispatches a pending scroll event.
    // Follow the feed only if the previous last line was still in view.
    if (!previous || !feed.contains(previous) ||
        previous.offsetTop + previous.offsetHeight - feed.scrollTop - feed.clientHeight < 4) {
      feed.scrollTop = feed.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && !compactChat()) input.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function keepTyping(event: MouseEvent) {
      if (event.button !== 0 || compactChat() || document.activeElement !== input.current) return;
      // Suppress mouse focus transfer only. Card pointer events and button clicks still run.
      const target = event.target;
      if (target instanceof Element && (target.closest('[data-layout-role="game-content"]') ||
          (panel.current?.contains(target) && target.closest('button[type="submit"]')))) {
        event.preventDefault();
      }
    }
    function dismiss(event: PointerEvent) {
      if (!compactChat()) return;
      const target = event.target;
      if (target instanceof Element && !panel.current?.contains(target) && !log.current?.contains(target) && !target.closest('[data-testid="chat-button"]')) onClose();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", keepTyping);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", keepTyping);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    const compact = compactChat();
    if (!compact) {
      input.current?.focus({ preventScroll: true });
      setDraft("");
    }
    setSending(compact ? "compact" : "desktop");
    setError("");
    // Keep any new text typed while waiting for the server.
    const restoreDraft = () => setDraft(current => current || draft);
    try {
      if (!socket?.connected) throw new Error();
      const result = await socket.timeout(5000).emitWithAck("chat:send", { text: draft.trim() });
      if (!result.ok) {
        restoreDraft();
        setError(result.message ?? "Message failed.");
        return;
      }
      // The message broadcast can reach us before the acknowledgement.
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
      if (compact) {
        setDraft("");
        onClose();
      }
    } catch {
      restoreDraft();
      setError("Connection interrupted. Try again.");
    } finally {
      setSending(null);
    }
  }

  return (<>
    {messages.length > 0 && (
      <div ref={log} role="log" aria-label="Live chat" tabIndex={0} className={styles.feed}>
        {messages.map(message => (
          <p key={message.id}>
            <strong style={{ color: nameColor(message.playerId) }}><bdi>{message.displayName}</bdi> </strong>
            <bdi>{message.text}</bdi>
          </p>
        ))}
      </div>
    )}
    {open && <aside ref={panel} aria-label="Table chat" className={styles.panel}>
      <header className="flex items-center justify-between pl-2 text-sm font-extrabold">
        Table chat
        <span id="chat-length" className={`ml-auto mr-2 text-xs tabular-nums ${draft.length >= CHAT_LIMIT ? "text-uno-accent" : "text-uno-muted"}`}>
          {draft.length}/{CHAT_LIMIT}
        </span>
        <button aria-label="Close chat" className="size-8 rounded-full hover:bg-white/10" onClick={onClose}>✕</button>
      </header>
      <div className="grid grid-cols-6 gap-1">
        {reactionSchema.shape.messageId.options.map(emoji => (
          <button key={emoji} className="h-9 rounded-lg bg-white/5 text-xl transition hover:bg-white/15 active:scale-90 motion-reduce:transition-none"
            onClick={() => { onReact(emoji); onClose(); }}>{emoji}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
      <form onSubmit={send} className="flex gap-1">
        <input ref={input} aria-label="Message" aria-describedby="chat-length" placeholder="Message the table…" maxLength={CHAT_LIMIT} value={draft}
          readOnly={sending === "compact"} onChange={event => setDraft(event.target.value)}
          className="min-w-0 flex-1 rounded-button bg-black/25 px-3 text-base outline-uno-accent" />
        <button type="submit" disabled={sending !== null || !draft.trim()} className="min-h-10 rounded-button bg-uno-accent px-3 text-sm font-extrabold text-[#493600] disabled:opacity-50">Send</button>
      </form>
    </aside>}
  </>);
}
