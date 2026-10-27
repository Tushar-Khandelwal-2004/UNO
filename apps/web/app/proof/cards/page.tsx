import type { Card } from "@uno/game-engine";
import type { CSSProperties } from "react";
import { Card as UnoCard, CardBack } from "../../room/[roomCode]/components/Card";

const cards: Card[] = [
  { id: "proof-number", color: "red", kind: "number", value: 7 },
  { id: "proof-skip", color: "yellow", kind: "skip" },
  { id: "proof-reverse", color: "green", kind: "reverse" },
  { id: "proof-draw2", color: "blue", kind: "draw2" },
  { id: "proof-wild", color: "wild", kind: "wild" },
  { id: "proof-wild4", color: "wild", kind: "wildDraw4" },
];
const sizes = [64, 80, 96];

export default function CardProofPage() {
  return <main data-card-proof className="min-h-screen overflow-auto bg-uno-background p-6 text-uno-text"><h1 className="mb-6 text-3xl font-extrabold">UNO card proof</h1><div className="grid gap-6">{sizes.map((size) => <section key={size} data-card-proof-size={size} className="grid gap-3"><h2 className="m-0 text-sm font-extrabold uppercase tracking-[.15em] text-uno-muted">{size}px</h2><div className="flex flex-wrap items-end gap-4">{cards.map((card) => <div key={card.id} data-card-proof-type={card.kind} className="grid justify-items-center gap-1 text-[10px] text-uno-muted"><UnoCard card={card} variant="discard" legal isMyTurn cardStyle={{ "--card-width": `${size}px`, "--card-height": `${size * 1.47}px` } as CSSProperties} /><span>{card.kind}</span></div>)}<div className="grid justify-items-center gap-1 text-[10px] text-uno-muted"><CardBack dark style={{ "--card-width": `${size}px`, "--card-height": `${size * 1.47}px` } as CSSProperties} /><span>back</span></div></div></section>)}</div></main>;
}
