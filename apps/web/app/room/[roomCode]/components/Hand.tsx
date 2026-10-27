"use client";

import type { CSSProperties } from "react";
import type { Card } from "@uno/game-engine";
import type { CardDragState } from "../hooks/useCardDrag";
import { Card as UnoCard } from "./Card";

type HandLayout = ReturnType<typeof import("../hooks/useHandLayout").useHandLayout>;

export function Hand({ cards, layout, drag, legalCardIds, isMyTurn }: { cards: Card[]; layout: HandLayout; drag: CardDragState; legalCardIds: Set<string>; isMyTurn: boolean }) {
  const rows = layout.rows === 2 ? [cards.slice(0, layout.capacity), cards.slice(layout.capacity)] : [cards];
  return (
    <div ref={layout.ref} data-layout-role="hand-zone" onContextMenu={(event) => event.preventDefault()} className="relative flex h-full min-h-0 w-full min-w-0 items-end overflow-visible px-2 pt-5">
      <span className="absolute left-2 top-0 text-[10px] font-extrabold uppercase tracking-[.14em] text-uno-muted">{cards.length} cards</span>
      <span data-card-probe className="absolute h-[var(--card-height)] w-[var(--card-width)] opacity-0" style={{ "--card-width": `${layout.rowLayouts[0]?.cardWidth ?? 64}px`, "--card-height": `${(layout.rowLayouts[0]?.cardWidth ?? 64) * 1.47}px` } as CSSProperties} aria-hidden="true" />
      <div className={`flex w-full min-w-0 flex-col justify-end ${layout.rows === 2 ? "gap-1" : ""}`}>
        {rows.map((row, rowIndex) => {
          const rowLayout = layout.rowLayouts[rowIndex] ?? layout.rowLayouts[0];
          if (!rowLayout) return null;
          return (
            <div className="flex min-w-0 justify-center" key={rowIndex}>
              {row.map((card, index) => {
                const props = drag.getCardProps(card);
                const style = {
                  ...props.style,
                  width: rowLayout.cardWidth,
                  height: rowLayout.cardWidth * 1.47,
                  marginLeft: index === 0 || !rowLayout.overlap ? 0 : -(rowLayout.cardWidth - rowLayout.step),
                  zIndex: 1,
                  "--card-width": `${rowLayout.cardWidth}px`,
                  "--card-height": `${rowLayout.cardWidth * 1.47}px`,
                } as CSSProperties;
                 return <UnoCard key={card.id} card={card} legal={legalCardIds.has(card.id)} isMyTurn={isMyTurn} selected={drag.selectedCardId === card.id} shaking={drag.shakeCardId === card.id} cardStyle={style} {...props} />;
              })}
            </div>
          );
        })}
      </div>
      {drag.ghost ? <div className="pointer-events-none fixed z-drag" style={{ left: drag.ghost.x, top: drag.ghost.y, transform: `translate(-50%, -50%) rotate(${drag.ghost.rotation}deg)` }}><UnoCard card={drag.ghost.card} variant="ghost" legal isMyTurn /></div> : null}
    </div>
  );
}
