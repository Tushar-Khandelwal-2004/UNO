"use client";

import type { CSSProperties, MouseEventHandler, RefObject } from "react";
import { CardBack } from "./Card";

export function DrawPile({ disabled, pulse, onDraw, pileRef, cardWidth = 64 }: { count?: number; disabled: boolean; pulse: boolean; onDraw: MouseEventHandler<HTMLButtonElement>; pileRef?: RefObject<HTMLDivElement | null>; cardWidth?: number }) {
  const cardStyle = { "--card-width": `${cardWidth}px`, "--card-height": `${cardWidth * 1.47}px` } as CSSProperties;
  return (
    <div ref={pileRef} data-layout-role="draw-pile" data-card-stack className="grid place-items-center">
      <button type="button" onClick={onDraw} disabled={disabled} aria-label="Draw card" className={`grid place-items-center gap-1 rounded-card bg-transparent p-0 text-white ${pulse ? "animate-[legal-pulse_1.6s_ease-in-out_infinite]" : ""} motion-reduce:animate-none`}>
        <span className="relative block h-[var(--card-height)] w-[var(--card-width)]">
          <CardBack dark style={cardStyle} className="absolute inset-0 rotate-[5deg] opacity-35" />
          <CardBack dark style={cardStyle} className="absolute inset-0 translate-x-[3px] translate-y-[3px] rotate-[2deg] opacity-65" />
          <CardBack dark top style={cardStyle} className="absolute inset-0" />
        </span>
        <strong className="text-2xl leading-none">∞</strong>
        <span className="text-[10px] font-extrabold uppercase tracking-[.12em] text-white/70">Draw pile</span>
      </button>
    </div>
  );
}
