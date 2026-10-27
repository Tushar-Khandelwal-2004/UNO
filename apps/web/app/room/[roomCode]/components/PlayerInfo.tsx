"use client";

import type { QuickMessage } from "@uno/protocol";

export function PlayerInfo({ name, cardCount, isMyTurn, timerSeconds, reaction, unoBubble, onChat }: { name: string; cardCount: number; isMyTurn: boolean; timerSeconds?: number; reaction?: QuickMessage; unoBubble: boolean; onChat: () => void }) {
  return (
    <div data-testid="my-seat" className={`relative inline-flex items-center gap-2 rounded-button border bg-black/80 px-2 py-1 shadow-lg ${isMyTurn ? "border-uno-accent" : "border-white/10"}`}>
      {unoBubble ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-3 py-1 text-xs font-extrabold text-[#493600]">UNO!</div> : reaction ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-3 py-1 text-xs font-extrabold text-white">{reaction}</div> : null}
      <span className={`relative grid h-10 w-10 place-items-center rounded-full border-2 border-[#1681e1] bg-[#7a4c31] text-sm font-extrabold text-white ${isMyTurn ? "animate-[turn-ring_1.4s_ease-out_infinite] motion-reduce:animate-none" : ""}`}>
        {name.slice(0, 1).toUpperCase()}
        {isMyTurn && timerSeconds !== undefined ? <span className={`absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full border-2 bg-[#17232a] text-[9px] font-black ${timerSeconds < 5 ? "border-red-400 text-red-300" : timerSeconds < 10 ? "border-uno-accent text-uno-accent" : "border-white text-white"}`}>{timerSeconds}</span> : null}
      </span>
      <span className="grid min-w-0"><strong className="max-w-28 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-white">{name}</strong><span className="text-[10px] text-uno-muted">{cardCount} cards</span></span>
      <button data-testid="chat-button" type="button" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-lg text-white hover:bg-white/20" aria-label="Open quick messages" onClick={onChat}>♡</button>
    </div>
  );
}
