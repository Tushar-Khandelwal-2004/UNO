"use client";

import { CharacterFace, characterFor } from "./CharacterFace";

import { EmojiBurst } from "./EmojiBurst";
import type { CSSProperties } from "react";
import { useState } from "react";
import type { PublicPlayer } from "@uno/protocol";

export function OpponentSeat({ player, isTurn, compact, unoMissed, unoBubble, penaltyAmount, seatStyle, canManage, choosingSwap, bubblePosition, unoTagSide, onKick }: { player: PublicPlayer; isTurn: boolean; compact?: boolean; unoMissed: boolean; unoBubble: boolean; penaltyAmount?: number; seatStyle?: CSSProperties; canManage?: boolean; choosingSwap?: boolean; bubblePosition: "above" | "right" | "bottom-right" | "bottom-left"; unoTagSide: boolean; onKick?: (playerId: string) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const bubble = penaltyAmount ? `+${penaltyAmount}` : unoBubble ? "UNO!" : null;
  return (
    <article data-layout-role="opponent-seat" data-opponent-seat data-seat-id={player.id} data-presented-count={player.cardCount} style={seatStyle} aria-label={`${player.displayName}, ${player.cardCount} cards${isTurn ? ", their turn" : ""}`} className="absolute left-1/2 top-1/2 z-20 w-max max-w-[150px] text-center transition-transform duration-300 ease-out motion-reduce:transition-none">
      {player.reaction && <EmojiBurst key={player.reactionAt} emoji={player.reaction} nearTop={unoTagSide} />}
      {bubble ? <div data-layout-role="reaction-bubble" className={`absolute z-30 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-extrabold shadow-lg ${penaltyAmount ? "bg-red-600 text-white" : unoBubble ? "bg-uno-accent text-[#493600]" : "bg-black/80 text-white"} animate-[bubble-pop_180ms_ease-out_both] motion-reduce:animate-none ${penaltyAmount || bubblePosition === "above" ? "bottom-[calc(100%+4px)] left-1/2 -translate-x-1/2" : bubblePosition === "bottom-right" ? "left-[calc(100%+7px)] top-[60%]" : bubblePosition === "bottom-left" ? "right-[calc(100%+7px)] top-[60%]" : "left-[calc(100%+7px)] top-0"}`}>{bubble}</div> : null}
      <div className={`relative inline-flex max-w-full rounded-button border bg-[#121618]/95 text-left shadow-lg max-[700px]:flex-col max-[700px]:items-center max-[700px]:gap-0 max-[700px]:px-1 max-[700px]:py-1 ${compact ? "flex-col items-center gap-0 px-1 py-1" : "items-center gap-2 px-2 py-1"} ${isTurn ? "border-uno-accent" : "border-white/10"}`}>
        <span className={`relative grid shrink-0 place-items-center rounded-full shrink-0 font-extrabold text-white max-[700px]:h-7 max-[700px]:w-7 max-[700px]:text-[10px] ${compact ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-sm"} ${isTurn ? "ring-2 ring-uno-accent animate-[turn-ring_1.4s_ease-out_infinite] motion-reduce:animate-none" : ""} ${!player.connected && !player.botLevel ? "grayscale opacity-55" : ""}`}>
          <CharacterFace face={characterFor(player)} />
          {!player.connected && !player.botLevel ? <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#17232a] bg-[#879197]" /> : null}
        </span>
        <span className={`flex min-w-0 items-center gap-1 max-[700px]:max-w-[50px] max-[700px]:flex-col max-[700px]:leading-none ${compact ? "max-w-[50px] flex-col leading-none" : ""}`}><strong className={`overflow-hidden text-ellipsis whitespace-nowrap text-white max-[700px]:max-w-[50px] max-[700px]:text-[10px] ${compact ? "max-w-[50px] text-[10px]" : "max-w-[78px] text-[11px]"}`}>{player.displayName}{player.botLevel && <small className="block text-[8px] text-sky-200">Bot · {player.botLevel}</small>}</strong><span className="rounded-full px-1 text-[10px] text-uno-muted max-[700px]:bg-white/10">{player.cardCount}</span></span>
        {!player.botLevel && canManage ? <button type="button" aria-expanded={menuOpen} aria-label={`Manage ${player.displayName}`} className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-uno-panel-light text-xs text-white" onClick={() => setMenuOpen((open) => !open)}>⋮</button> : null}
        {!player.botLevel && canManage && menuOpen ? <div className="absolute left-1/2 top-full z-40 mt-1 -translate-x-1/2 rounded-button bg-uno-panel p-1 shadow-panel"><button type="button" className="rounded-lg bg-red-500/15 px-4 py-2 text-xs font-bold text-red-200" onClick={() => { setMenuOpen(false); onKick?.(player.id); }}>Kick</button></div> : null}
      </div>
      {choosingSwap ? <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/85 px-1.5 text-[9px] text-white">Choosing a swap</span> : null}
      {unoMissed ? <span data-layout-role="uno-missed" className={`absolute whitespace-nowrap rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-extrabold text-white ${unoTagSide ? "left-[calc(100%+7px)] top-6" : "left-1/2 top-full mt-1 -translate-x-1/2"}`}>UNO missed</span> : null}
      {player.unoCalled ? <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#493600]">UNO</span> : null}
    </article>
  );
}
