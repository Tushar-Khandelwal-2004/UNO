"use client";

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { Card as UnoCard } from "@uno/game-engine";

export type CardVariant = "hand" | "discard" | "ghost" | "picker";

interface CardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  card: UnoCard;
  variant?: CardVariant;
  legal?: boolean;
  isMyTurn?: boolean;
  selected?: boolean;
  shaking?: boolean;
  cardStyle?: CSSProperties;
  children?: ReactNode;
}

const FACE: Record<UnoCard["color"], { background: string; text: string; glow: string }> = {
  red: { background: "bg-card-red-start", text: "text-card-red-end", glow: "[--card-glow:var(--color-card-red-end)]" },
  yellow: { background: "bg-card-yellow-start", text: "text-card-yellow-end", glow: "[--card-glow:var(--color-card-yellow-end)]" },
  green: { background: "bg-card-green-start", text: "text-card-green-end", glow: "[--card-glow:var(--color-card-green-end)]" },
  blue: { background: "bg-card-blue-start", text: "text-card-blue-end", glow: "[--card-glow:var(--color-card-blue-end)]" },
  wild: { background: "bg-card-wild-start", text: "text-card-wild-end", glow: "[--card-glow:#111827]" },
};

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function cardLabel(card: UnoCard): string {
  if (card.kind === "number") return String(card.value);
  if (card.kind === "wildDraw4") return "+4";
  if (card.kind === "draw2") return "+2";
  if (card.kind === "skip") return "Skip";
  if (card.kind === "reverse") return "Reverse";
  return "Wild";
}

export function cardAriaLabel(card: UnoCard): string {
  const color = card.color === "wild" ? "Wild" : `${card.color.charAt(0).toUpperCase()}${card.color.slice(1)}`;
  return `${color} ${cardLabel(card).toLowerCase()} card`;
}

function CardIcon({ card }: { card: UnoCard }) {
  if (card.kind === "number") {
    return <span className={cn("relative z-10 font-black leading-none tracking-[-.12em] [text-shadow:0_1px_0_white,0_-1px_0_white,1px_0_white,-1px_0_white]", FACE[card.color].text, "text-[calc(var(--card-width)*.68)]")} data-card-main-value>{card.value}</span>;
  }
  if (card.kind === "wild" || card.kind === "wildDraw4") {
    return <span className="relative z-10 grid h-[46%] w-[46%] rotate-[-22deg] grid-cols-2 grid-rows-2 overflow-hidden rounded-[35%] border-2 border-white shadow-sm" aria-hidden="true"><span className="bg-red-500" /><span className="bg-yellow-300" /><span className="bg-blue-500" /><span className="bg-green-500" />{card.kind === "wildDraw4" ? <b className="absolute inset-0 grid place-items-center rotate-[22deg] text-xl font-black text-white [text-shadow:0_1px_2px_black]">+4</b> : null}</span>;
  }
  if (card.kind === "skip") return <svg aria-hidden="true" className={cn("relative z-10 h-[42%] w-[42%]", FACE[card.color].text)} viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="7" /><path d="M17 47 47 17" stroke="currentColor" strokeWidth="8" strokeLinecap="round" /></svg>;
  if (card.kind === "reverse") return <svg aria-hidden="true" className={cn("relative z-10 h-[44%] w-[44%]", FACE[card.color].text)} viewBox="0 0 64 64" fill="none"><path d="M10 23h37m0 0-9-9m9 9-9 9M54 41H17m0 0 9-9m-9 9 9 9" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return <svg aria-hidden="true" className={cn("relative z-10 h-[44%] w-[44%]", FACE[card.color].text)} viewBox="0 0 64 64" fill="none"><rect x="12" y="15" width="27" height="32" rx="5" stroke="currentColor" strokeWidth="6" /><path d="M25 10h25v32" stroke="currentColor" strokeWidth="6" /><path d="M45 25v15m-7.5-7.5h15" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>;
}

export function Card({ card, variant = "hand", legal = false, isMyTurn = false, selected = false, shaking = false, cardStyle, className, children, ...buttonProps }: CardProps) {
  const interactive = variant === "hand";
  const state = interactive
    ? isMyTurn
      ? legal
        ? "cursor-grab touch-none -translate-y-1.5 ring-2 ring-white/90 shadow-[0_0_14px_var(--card-glow)] hover:z-40 hover:-translate-y-3 hover:shadow-card-hover active:cursor-grabbing"
        : "cursor-not-allowed brightness-[.65]"
      : "cursor-default brightness-[.72]"
    : "cursor-default";
  const { style: buttonStyle, ...restButtonProps } = buttonProps;
  const style = { ...cardStyle, ...buttonStyle };
  return (
    <button
      type="button"
      data-card-id={card.id}
      data-card-legal={legal}
      data-card-surface
      aria-label={cardAriaLabel(card)}
      aria-pressed={selected}
      aria-disabled={interactive && (!isMyTurn || !legal)}
      className={cn("relative isolate grid shrink-0 place-items-center overflow-hidden rounded-card border-[3px] border-white bg-clip-padding shadow-card transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-uno-accent/80 motion-reduce:transition-none", FACE[card.color].background, FACE[card.color].glow, `h-[var(--card-height)] w-[var(--card-width)]`, state, selected && "z-40 -translate-y-3 scale-[1.04] shadow-card-hover ring-4 ring-uno-accent", shaking && "animate-[card-shake_150ms_ease-in-out]", variant === "discard" && "shadow-card-hover", variant === "ghost" && "pointer-events-none scale-[1.08] shadow-[0_22px_38px_rgb(0_0_0_/_55%)]", variant === "picker" && "[--card-width:96px] [--card-height:141px]", className)}
      style={style}
      {...restButtonProps}
    >
      <span className="absolute inset-[13%_10%] rotate-[-22deg] rounded-[50%] bg-white/95" />
      <span className={cn("absolute left-[9%] top-[7%] z-10 text-[calc(var(--card-width)*.19)] font-black leading-none text-white [text-shadow:0_1px_2px_black]")}>{card.kind === "skip" ? "⊘" : card.kind === "reverse" ? "⇄" : card.kind === "wild" ? "◈" : cardLabel(card)}</span>
      <CardIcon card={card} />
      <span className={cn("absolute bottom-[7%] right-[9%] z-10 rotate-180 text-[calc(var(--card-width)*.19)] font-black leading-none text-white [text-shadow:0_1px_2px_black]")}>{card.kind === "skip" ? "⊘" : card.kind === "reverse" ? "⇄" : card.kind === "wild" ? "◈" : cardLabel(card)}</span>
      {children}
    </button>
  );
}

export function CardBack({ dark = false, className, style, top = false }: { dark?: boolean; className?: string; style?: CSSProperties; top?: boolean }) {
  return <span data-card-back data-card-top={top ? true : undefined} className={cn(className?.includes("absolute") ? "absolute" : "relative", "grid h-[var(--card-height)] w-[var(--card-width)] shrink-0 place-items-center overflow-hidden rounded-card border-[3px] border-white/85 shadow-card", dark ? "bg-card-stripes bg-[#152b43]" : "bg-[repeating-linear-gradient(135deg,#d3d4cf_0_3px,#a8aba8_3px_5px,#e8e9e4_5px_8px)] bg-[#b9bbb7]", className)} style={style} aria-hidden="true"><span className="absolute h-[62%] w-[78%] rotate-[-22deg] rounded-[50%] border-2 border-red-400 bg-red-600 shadow-inner" /><span className="relative z-10 rotate-[-22deg] text-[clamp(14px,2vw,24px)] font-black italic tracking-[-.08em] text-white [text-shadow:0_2px_2px_rgb(0_0_0_/_55%)]">UNO</span></span>;
}
