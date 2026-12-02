"use client";

import type { MouseEventHandler, RefObject } from "react";
import { CardBack } from "./Card";

export function DrawPile({ disabled, pulse, onDraw, pileRef }: { count?: number; disabled: boolean; pulse: boolean; onDraw: MouseEventHandler<HTMLButtonElement>; pileRef?: RefObject<HTMLDivElement | null>; cardWidth?: number }) {
  return (
    <div ref={pileRef} data-layout-role="draw-pile" data-card-stack className="grid place-items-center">
      <button type="button" onClick={onDraw} disabled={disabled} aria-label="Draw card" className={`grid place-items-center gap-1 rounded-card bg-transparent p-0 text-white ${pulse ? "animate-[legal-pulse_1.6s_ease-in-out_infinite]" : ""} motion-reduce:animate-none`}>
        <span className="relative block h-[var(--card-height)] w-[var(--card-width)]">
          <CardBack dark className="absolute inset-0 rotate-[5deg] opacity-35" />
          <CardBack dark className="absolute inset-0 translate-x-[3px] translate-y-[3px] rotate-[2deg] opacity-65" />
          <CardBack dark top className="absolute inset-0" />
        </span>
      </button>
    </div>
  );
}
