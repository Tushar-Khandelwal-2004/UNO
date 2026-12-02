"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Card as UnoCard } from "@uno/game-engine";
import { Card, CardBack } from "./Card";

export type Flight = { id: string; card?: UnoCard; from: { x: number; y: number }; to: { x: number; y: number }; duration: number; width: number; flip?: boolean; onLand?: () => void };

export function AnimationLayer({ flights, onFlightDone }: { flights: Flight[]; onFlightDone?: (id: string) => void }) {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[180] overflow-hidden">{flights.map((flight) => <FlyingCard key={flight.id} flight={flight} onDone={onFlightDone} />)}</div>;
}

function FlyingCard({ flight, onDone }: { flight: Flight; onDone?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.visibilityState === "hidden";
    const startX = flight.from.x - flight.to.x;
    const startY = flight.from.y - flight.to.y;
    const duration = reduced ? 0 : flight.duration;
    const animation = element.animate([
      { opacity: 1, transform: `translate(${startX}px, ${startY}px)` },
      { offset: .55, opacity: 1, transform: `translate(${startX * .35}px, ${startY * .35}px) scaleX(${flight.flip ? .05 : 1})` },
      { offset: .87, opacity: 1, transform: "translate(0,0) scale(1.04)" },
      { opacity: 1, transform: "translate(0,0) scale(1)" },
    ], { duration, easing: "ease-out", fill: "both" });
    const back = element.querySelector("[data-flight-back]");
    const flip = back?.animate([
      { opacity: 1 },
      { offset: .55, opacity: 1 },
      { offset: .551, opacity: 0 },
      { opacity: 0 },
    ], { duration, easing: "ease-out", fill: "both" });
    animation.finished.then(() => { flight.onLand?.(); onDone?.(flight.id); }).catch(() => undefined);
    return () => { animation.cancel(); flip?.cancel(); };
  }, [flight, onDone]);
  return <div ref={ref} data-animation-flight={flight.id} className="absolute h-[var(--card-height)] w-[var(--card-width)]" style={{ left: flight.to.x - flight.width / 2, top: flight.to.y - flight.width * 1.47 / 2, "--card-width": `${flight.width}px`, "--card-height": `${flight.width * 1.47}px` } as CSSProperties}>
    {flight.card ? <Card card={flight.card} variant="discard" tabIndex={-1} /> : <CardBack dark />}
    {flight.flip && flight.card ? <div data-flight-back className="absolute inset-0"><CardBack dark /></div> : null}
  </div>;
}
