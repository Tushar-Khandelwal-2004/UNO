"use client";

import { useEffect, useRef } from "react";
import type { Card as UnoCard } from "@uno/game-engine";
import { Card, CardBack } from "./Card";

export type Flight = { id: string; card?: UnoCard; from: { x: number; y: number }; to: { x: number; y: number }; duration: number; delay?: number };

export function AnimationLayer({ flights, onFlightDone }: { flights: Flight[]; onFlightDone?: (id: string) => void }) {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[180] overflow-hidden">{flights.map((flight) => <FlyingCard key={flight.id} flight={flight} onDone={onFlightDone} />)}</div>;
}

function FlyingCard({ flight, onDone }: { flight: Flight; onDone?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.visibilityState === "hidden";
    const startX = flight.from.x - flight.to.x;
    const startY = flight.from.y - flight.to.y;
    const animation = element.animate(
      reduced ? [{ opacity: 1, transform: "translate(0,0) scale(1)" }, { opacity: 1, transform: "translate(0,0) scale(1)" }] : [{ opacity: 1, transform: `translate(${startX}px, ${startY}px) rotate(-8deg) scale(.82)` }, { opacity: 1, transform: "translate(0,0) rotate(0deg) scale(1)" }, { opacity: .96, transform: "translate(0,0) rotate(0deg) scale(1.02)" }, { opacity: 0, transform: "translate(0,0) rotate(0deg) scale(1)" }], { duration: reduced ? 1 : flight.duration, delay: reduced ? 0 : flight.delay ?? 0, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    animation.finished.then(() => onDone?.(flight.id)).catch(() => undefined);
    return () => animation.cancel();
  }, [flight, onDone]);
  return <div ref={ref} data-animation-flight={flight.id} className="absolute h-[var(--card-height)] w-[var(--card-width)]" style={{ left: flight.to.x, top: flight.to.y }}>{flight.card ? <Card card={flight.card} variant="ghost" legal isMyTurn /> : <CardBack dark />}</div>;
}
