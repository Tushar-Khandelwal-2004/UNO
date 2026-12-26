import type { Card, CardColor } from "@uno/game-engine";
import type { BotLevel } from "@uno/protocol";

type Color = Exclude<CardColor, "wild">;
type Random = () => number;
type Opponent = { id: string; cardCount: number };
type Choice = {
  hand: readonly Card[];
  legal: readonly Card[];
  opponents: Opponent[];
  sevenZero: boolean;
};
type Strategy = {
  card: (choice: Choice, random: Random) => Card;
  color: (hand: readonly Card[], random: Random) => Color;
  swap: (others: Opponent[], random: Random) => Opponent;
  callChance: number;
  catchChance: number;
};

const colors: Color[] = ["red", "green", "blue", "yellow"];

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)]!;
}

const dumb: Strategy = {
  card: ({ legal }, random) => pick(legal, random),
  color: (_, random) => pick(colors, random),
  swap: pick,
  callChance: 0.25,
  catchChance: 0,
};

function count(hand: readonly Card[], color: CardColor) {
  return hand.filter(card => card.color === color).length;
}

function smallest(others: Opponent[]) {
  return others.reduce((a, b) => a.cardCount <= b.cardCount ? a : b);
}

const moderate: Strategy = {
  card({ legal, hand, opponents, sevenZero }) {
    function score(card: Card) {
      if (card.color === "wild") return card.kind === "wildDraw4" ? -50 : -51;
      if (sevenZero && card.kind === "number" && (card.value === 7 || card.value === 0)) {
        const target = card.value === 7 ? smallest(opponents) : opponents.at(-1)!;
        return hand.length - 1 > target.cardCount ? 20 : -10;
      }
      const extraTurn = card.kind === "skip" || card.kind === "draw2" || (card.kind === "reverse" && opponents.length === 1);
      return count(hand, card.color) + (extraTurn ? 10 : 0);
    }
    return legal.reduce((a, b) => score(a) >= score(b) ? a : b);
  },
  color: hand => colors.reduce((a, b) => count(hand, a) >= count(hand, b) ? a : b),
  swap: smallest,
  callChance: 0.93,
  catchChance: 0.65,
};

export const strategies: Record<BotLevel, Strategy> = { Dumb: dumb, Moderate: moderate };
