"use client";

import type { CSSProperties } from "react";
import type { PublicPlayer } from "@uno/protocol";

export function OpponentSeat({ player, isTurn, timerSeconds, compact, unoWindowOpen, unoBubble, penaltyAmount, seatStyle, canManage, onKick }: { player: PublicPlayer; isTurn: boolean; timerSeconds?: number; compact?: boolean; unoWindowOpen: boolean; unoBubble: boolean; penaltyAmount?: number; seatStyle?: CSSProperties; canManage?: boolean; onKick?: (playerId: string) => void }) {
  const bubble = penaltyAmount ? `+${penaltyAmount}` : unoBubble ? "UNO!" : player.reaction;
  return (
    <article data-layout-role="opponent-seat" data-opponent-seat data-seat-id={player.id} data-presented-count={player.cardCount} style={seatStyle} aria-label={`${player.displayName}, ${player.cardCount} cards${isTurn ? ", their turn" : ""}`} className="absolute left-1/2 top-1/2 z-20 w-[52px] -translate-x-1/2 -translate-y-1/2 scale-75 text-center transition-transform duration-300 ease-out motion-reduce:transition-none min-[701px]:w-[140px] min-[701px]:scale-100">
      {bubble ? <div className="absolute bottom-[calc(100%+8px)] left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-3 py-1 text-xs font-extrabold text-white shadow-lg animate-[bubble-pop_2.2s_ease-in-out_both]">{bubble}</div> : null}
      <div className={`relative inline-flex max-w-full rounded-button border bg-[#121618]/95 text-left shadow-lg max-[700px]:flex-col max-[700px]:items-center max-[700px]:gap-0 max-[700px]:px-1 max-[700px]:py-1 ${compact ? "flex-col items-center gap-0 px-1 py-1" : "items-center gap-2 px-2 py-1"} ${isTurn ? "border-uno-accent" : "border-white/10"}`}>
        <span className={`relative grid shrink-0 place-items-center rounded-full border-2 border-[#1681e1] bg-[#7a4c31] font-extrabold text-white max-[700px]:h-7 max-[700px]:w-7 max-[700px]:text-[10px] ${compact ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-sm"} ${isTurn ? "animate-[turn-ring_1.4s_ease-out_infinite] motion-reduce:animate-none" : ""} ${!player.connected ? "grayscale opacity-55" : ""}`}>
          {player.displayName.slice(0, 1).toUpperCase()}
          {!player.connected ? <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#17232a] bg-[#879197]" /> : null}
          {isTurn && timerSeconds !== undefined ? <span className={`absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full border-2 bg-[#17232a] text-[9px] font-black ${timerSeconds < 5 ? "border-red-400 text-red-300" : timerSeconds < 10 ? "border-uno-accent text-uno-accent" : "border-white text-white"}`}>{timerSeconds}</span> : null}
        </span>
        <span className={`flex min-w-0 items-center gap-1 max-[700px]:max-w-[50px] max-[700px]:flex-col max-[700px]:leading-none ${compact ? "max-w-[50px] flex-col leading-none" : ""}`}><strong className={`overflow-hidden text-ellipsis whitespace-nowrap text-white max-[700px]:max-w-[50px] max-[700px]:text-[8px] ${compact ? "max-w-[50px] text-[8px]" : "max-w-[78px] text-[11px]"}`}>{player.displayName}</strong><span className="text-[10px] text-uno-muted">{player.cardCount}</span></span>
        {canManage ? <button type="button" aria-label={`Manage ${player.displayName}`} className="ml-1 grid h-6 w-6 place-items-center rounded-full bg-white/10 text-xs text-white" onClick={() => onKick?.(player.id)}>⋮</button> : null}
      </div>
      {unoWindowOpen ? <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#493600] animate-[bubble-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none">UNO?</span> : null}
      {player.unoCalled ? <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#493600]">UNO</span> : null}
    </article>
  );
}
