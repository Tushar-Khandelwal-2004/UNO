"use client";

import { useMemo } from "react";
import { canPlay, type Card } from "@uno/game-engine";
import type { RoomSettings } from "@uno/protocol";

export function useLegalCards(
  hand: Card[],
  topCard: Card | undefined,
  currentColor: string | undefined,
  isMyTurn: boolean,
  settings?: RoomSettings,
  pendingDraw?: number,
): Set<string> {
  return useMemo(() => {
    if (!isMyTurn || !topCard || !currentColor) return new Set<string>();
    return new Set(
      hand
         .filter((card) => !(pendingDraw && !settings?.stackDrawCards) && canPlay(card, topCard, currentColor as Card["color"], { ...(settings ?? {}), stackDrawCards: Boolean(settings?.stackDrawCards && pendingDraw) }))
        .map((card) => card.id),
    );
  }, [currentColor, hand, isMyTurn, pendingDraw, settings, topCard]);
}
