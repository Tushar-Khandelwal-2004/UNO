"use client";

import { EmojiBurst } from "./EmojiBurst";
import { CharacterFace, characterFor } from "./CharacterFace";
import type { PublicPlayer } from "@uno/protocol";

export function PlayerInfo({ player, cardCount, isMyTurn, unoMissed, penaltyAmount, unoBubble, onChat }: { player: PublicPlayer; cardCount: number; isMyTurn: boolean; unoMissed: boolean; penaltyAmount?: number; unoBubble: boolean; onChat: () => void }) {
  const { displayName: name, reaction, reactionAt, unoCalled } = player;
  return (
    <div data-testid="my-seat" className={`relative inline-flex items-center gap-2 rounded-button border bg-black/80 px-2 py-1 shadow-lg max-[520px]:flex-col max-[520px]:gap-0.5 ${isMyTurn ? "border-uno-accent" : "border-white/10"}`}>
      {penaltyAmount ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold text-white">+{penaltyAmount}</div> : unoBubble ? <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-uno-accent px-3 py-1 text-xs font-extrabold text-[#493600]">UNO!</div> : null}
      {reaction && <EmojiBurst key={reactionAt} emoji={reaction} />}
      <span className={`relative grid h-7 w-7 sm:h-9 sm:w-9 place-items-center rounded-full shrink-0 ${isMyTurn ? "ring-2 ring-uno-accent animate-[turn-ring_1.4s_ease-out_infinite] motion-reduce:animate-none" : ""}`}>
        <CharacterFace face={characterFor(player)} />
      </span>
      <span className="grid min-w-0 max-[520px]:place-items-center"><strong className="max-w-28 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-white max-[520px]:max-w-[50px] max-[520px]:text-[10px]">{name}</strong><span className="text-[10px] text-uno-muted max-[520px]:rounded-full max-[520px]:bg-white/10 max-[520px]:px-1.5">{cardCount}<span className="max-[520px]:sr-only"> cards</span></span></span>
      {unoMissed || unoCalled ? <span data-layout-role={unoMissed ? "uno-missed" : undefined} className={`absolute right-[calc(100%+6px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-extrabold ${unoMissed ? "bg-red-600 text-white" : "bg-uno-accent text-[#493600]"}`}>{unoMissed ? "UNO missed" : "UNO"}</span> : null}
      <button data-testid="chat-button" type="button" className="absolute left-[calc(100%+6px)] top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-lg text-white hover:bg-uno-panel-light" aria-label="Open reactions and chat" onClick={onChat}>
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-4.6A9 9 0 1 1 21 11.5Z" />
          <path d="M9 9.5v.5m6-.5v.5m-6 3a4 4 0 0 0 6 0" />
        </svg>
      </button>
    </div>
  );
}
