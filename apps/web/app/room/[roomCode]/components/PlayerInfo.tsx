"use client";

import type { QuickMessage } from "@uno/protocol";

export function PlayerInfo({ name, cardCount, isMyTurn, reaction, unoCalled, unoMissed, penaltyAmount, unoBubble, onChat }: { name: string; cardCount: number; isMyTurn: boolean; reaction?: QuickMessage; unoCalled: boolean; unoMissed: boolean; penaltyAmount?: number; unoBubble: boolean; onChat: () => void }) {
  return (
    <div data-testid="my-seat" className={`relative inline-flex items-center gap-2 rounded-button border bg-black/80 px-2 py-1 shadow-lg max-[520px]:flex-col max-[520px]:gap-0.5 ${isMyTurn ? "border-uno-accent" : "border-white/10"}`}>
      {penaltyAmount ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold text-white">+{penaltyAmount}</div> : unoBubble ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-3 py-1 text-xs font-extrabold text-[#493600]">UNO!</div> : reaction ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-3 py-1 text-xs font-extrabold text-white">{reaction}</div> : null}
      <span className={`relative grid h-7 w-7 sm:h-9 sm:w-9 place-items-center rounded-full border-2 border-[#1681e1] bg-[#7a4c31] text-sm font-extrabold text-white ${isMyTurn ? "ring-2 ring-uno-accent animate-[turn-ring_1.4s_ease-out_infinite] motion-reduce:animate-none" : ""}`}>
        {name.slice(0, 1).toUpperCase()}
      </span>
      <span className="grid min-w-0 max-[520px]:place-items-center"><strong className="max-w-28 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-white max-[520px]:max-w-[50px] max-[520px]:text-[10px]">{name}</strong><span className="text-[10px] text-uno-muted max-[520px]:rounded-full max-[520px]:bg-white/10 max-[520px]:px-1.5">{cardCount}<span className="max-[520px]:sr-only"> cards</span></span></span>
      {unoMissed || unoCalled ? <span data-layout-role={unoMissed ? "uno-missed" : undefined} className={`absolute right-[calc(100%+6px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-extrabold ${unoMissed ? "bg-red-600 text-white" : "bg-uno-accent text-[#493600]"}`}>{unoMissed ? "UNO missed" : "UNO"}</span> : null}
      <button data-testid="chat-button" type="button" className="absolute left-[calc(100%+6px)] top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-lg text-white hover:bg-uno-panel-light" aria-label="Open quick messages" onClick={onChat}>♡</button>
    </div>
  );
}
