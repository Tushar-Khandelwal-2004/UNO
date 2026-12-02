"use client";

import type { Card } from "@uno/game-engine";
import type { RefObject } from "react";
import { Card as UnoCard, CardBack } from "./Card";

const chipColors: Record<string, string> = {
  red: "bg-card-red-start",
  blue: "bg-card-blue-start",
  green: "bg-card-green-start",
  yellow: "bg-card-yellow-start",
};

export function DiscardPile({ topCard, currentColor, targetRef, pileRef, active, pendingDraw, onClick }: { topCard?: Card; currentColor?: string; targetRef: RefObject<HTMLDivElement | null>; pileRef?: RefObject<HTMLDivElement | null>; active: boolean; pendingDraw?: number; onClick?: () => void }) {
  const chipColor = chipColors[currentColor ?? ""] ?? "bg-uno-muted";
  return (
    <div ref={targetRef} data-layout-role="discard-drop-zone" className={`relative grid place-items-center rounded-card ${active ? "ring-4 ring-uno-accent/80" : ""}`} onClick={onClick}>
      {pendingDraw ? <span data-testid="pending-draw" className="absolute -right-5 -top-5 z-30 grid min-h-8 min-w-8 place-items-center rounded-full border-2 border-white/80 bg-red-600 px-2 text-sm font-black text-white shadow-lg">+{pendingDraw}</span> : null}
      <div ref={pileRef} data-layout-role="discard-pile" data-card-stack className="relative h-[var(--card-height)] w-[var(--card-width)]">
        <CardBack dark className="absolute inset-0 translate-x-[12px] translate-y-[12px] opacity-25" />
        <CardBack dark className="absolute inset-0 translate-x-[6px] translate-y-[6px] opacity-45" />
        {topCard ? <UnoCard card={topCard} variant="discard" /> : null}
      </div>
      <span data-layout-role="color-chip" title={currentColor ? `Current color: ${currentColor}` : undefined} className="absolute left-[calc(100%+16px)] top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-full bg-black/30 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[.08em] text-white/75 max-[700px]:left-[calc(100%+10px)] max-[700px]:gap-0.5 max-[700px]:px-1 max-[700px]:text-[9px] max-[520px]:left-[calc(100%+6px)]">
        <span className={`size-2 rounded-full ${chipColor}`} />
        <span className="max-[520px]:sr-only">{currentColor ?? "waiting"}</span>
      </span>
    </div>
  );
}
