"use client";

import type { CSSProperties } from "react";
import type { Card } from "@uno/game-engine";
import type { CardDragState } from "../hooks/useCardDrag";
import { Card as UnoCard } from "./Card";

type HandLayout = ReturnType<typeof import("../hooks/useHandLayout").useHandLayout>;

export function Hand({ cards, layout, drag, legalCardIds, isMyTurn }: { cards: Card[]; layout: HandLayout; drag: CardDragState; legalCardIds: Set<string>; isMyTurn: boolean }) {
  const rows = layout.rows === 2 ? [cards.slice(0, layout.capacity), cards.slice(layout.capacity)] : [cards];
  return (
    <div ref={layout.ref} data-layout-role="hand-zone" onContextMenu={(event) => event.preventDefault()} className="relative flex h-full min-h-0 w-full min-w-0 items-end overflow-visible px-2">
      <div className={`flex w-full min-w-0 flex-col justify-end ${layout.rows === 2 ? "gap-1" : ""}`}>
        {rows.map((row, rowIndex) => {
          const rowLayout = layout.rowLayouts[rowIndex] ?? layout.rowLayouts[0];
          if (!rowLayout) return null;
          return (
            <div className={`flex min-w-0 justify-center ${rowLayout.overlap ? "" : "gap-2"}`} key={rowIndex}>
              {row.map((card, index) => {
                const props = drag.getCardProps(card);
                const style = {
                  marginLeft: index === 0 || !rowLayout.overlap ? 0 : -(rowLayout.cardWidth - rowLayout.step),
                } as CSSProperties;
                return <UnoCard key={card.id} card={card} legal={legalCardIds.has(card.id)} isMyTurn={isMyTurn} selected={drag.selectedCardId === card.id} shaking={drag.shakeCardId === card.id} cardStyle={style} {...props} />;
              })}
            </div>
          );
        })}
      </div>
      {drag.ghost ? <div className="pointer-events-none fixed z-[190]" style={{ left: drag.ghost.x, top: drag.ghost.y, transform: `translate(-50%, -50%) rotate(${drag.ghost.rotation}deg)` }}><UnoCard card={drag.ghost.card} variant="ghost" legal isMyTurn /></div> : null}
    </div>
  );
}
