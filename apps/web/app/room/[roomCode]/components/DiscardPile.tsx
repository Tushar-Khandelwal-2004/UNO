"use client";

import type { Card } from "@uno/game-engine";
import type { CSSProperties, RefObject } from "react";
import { Card as UnoCard, CardBack } from "./Card";

export function DiscardPile({ topCard, currentColor, targetRef, pileRef, active, pendingDraw, cardWidth = 64, onClick }: { topCard?: Card; currentColor?: string; targetRef: RefObject<HTMLDivElement | null>; pileRef?: RefObject<HTMLDivElement | null>; active: boolean; pendingDraw?: number; cardWidth?: number; onClick?: () => void }) {
  const color = currentColor ?? "#8c979c";
  const cardStyle = { "--card-width": `${cardWidth}px`, "--card-height": `${cardWidth * 1.47}px` } as CSSProperties;
  return (
    <div ref={targetRef} data-layout-role="discard-drop-zone" className={`relative grid place-items-center rounded-card p-2 ${active ? "ring-4 ring-uno-accent/80" : ""}`} onClick={onClick}>
      {pendingDraw ? <span data-testid="pending-draw" className="absolute -right-5 -top-5 z-30 grid min-h-8 min-w-8 place-items-center rounded-full border-2 border-white/80 bg-red-600 px-2 text-sm font-black text-white shadow-lg">+{pendingDraw}</span> : null}
      <div ref={pileRef} data-layout-role="discard-pile" data-card-stack className="relative h-[var(--card-height)] w-[var(--card-width)]" style={{ boxShadow: `0 0 0 3px ${color}99` }}>
        <CardBack dark style={cardStyle} className="absolute inset-0 translate-x-[6px] translate-y-[6px] rotate-[5deg] opacity-25" />
        <CardBack dark style={cardStyle} className="absolute inset-0 translate-x-[3px] translate-y-[3px] rotate-[2deg] opacity-45" />
        {topCard ? <UnoCard card={topCard} variant="discard" cardStyle={cardStyle} /> : null}
      </div>
      <span className="mt-2 flex items-center gap-1 rounded-full bg-black/30 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[.08em] text-white/75"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />{currentColor ?? "waiting"}</span>
    </div>
  );
}
