"use client";

import type { QuickMessage } from "@uno/protocol";

const MESSAGES: QuickMessage[] = ["Nice!", "Dang!", "GG", "Hurry up!", "Oops", "Wow!", "Your turn", "Good game"];

export function QuickMessagePicker({ onChoose }: { onChoose: (message: QuickMessage) => void }) {
  return (
    <div className="absolute bottom-[calc(100%+8px)] left-1/2 z-50 -translate-x-1/2 grid w-[min(240px,calc(100vw-24px))] grid-cols-2 gap-1 rounded-button border border-white/15 bg-uno-panel p-2 shadow-panel" role="dialog" aria-label="Quick messages">
      {MESSAGES.map((message) => <button className="min-h-8 rounded-lg bg-white/[.09] text-[11px] font-extrabold text-white hover:bg-white/15" key={message} type="button" onClick={() => onChoose(message)}>{message}</button>)}
    </div>
  );
}
