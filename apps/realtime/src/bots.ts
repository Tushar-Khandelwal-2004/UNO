import { createDeck, type Card, type CardColor } from "@uno/game-engine";
import type { BotLevel } from "@uno/protocol";

type Color = Exclude<CardColor, "wild">;
type Random = () => number;
type Opponent = { id: string; cardCount: number };
type Choice = {
  hand: readonly Card[];
  legal: readonly Card[];
  opponents: Opponent[];
  sevenZero: boolean;
  stacking: boolean;
  memory?: Memory;
};
type Strategy = {
  swap: (others: Opponent[], random: Random) => Opponent;
  callChance: number;
  catchChance: number;
} & ({
  plan: (choice: Choice, random: Random) => Plan;
} | {
  card: (choice: Choice, random: Random) => Card;
  color: (hand: readonly Card[], random: Random) => Color;
});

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

export type Memory = {
  clues: { id: string; color: CardColor }[];
  played: string[];
  recycle: number;
};

export function rememberTop(memory: Memory, id: string, recycle: number) {
  if (recycle !== memory.recycle) {
    memory.played = [];
    memory.recycle = recycle;
  }
  if (memory.played.at(-1) !== id) memory.played.push(id);
}

export function exchangeClues(memory: Memory, a: string, b: string) {
  for (const clue of memory.clues) {
    if (clue.id === a) clue.id = b;
    else if (clue.id === b) clue.id = a;
  }
}

export type Plan = { card: Card; color?: Color; draw?: boolean };
const deck = createDeck();

// Draws are evidence, not proof. Occasionally keep a card in a colour the seat drew on.
function sampleHands({ memory, hand, opponents }: Choice, random: Random) {
  const next = opponents[0]!;
  const weak = new Set(memory?.clues.filter(c => c.id === next.id).map(c => c.color));
  const seen = new Set(memory?.played);
  for (const card of hand) seen.add(card.id);
  const pool = deck.filter(card => !seen.has(card.id));
  const size = Math.min(next.cardCount, 10, pool.length);
  const samples: Card[][] = [];
  for (let i = 0; i < 24 && size; i++) {
    const sample: Card[] = [];
    for (let j = 0; j < size; j++) {
      let k = j + Math.floor(random() * (pool.length - j));
      if (weak.has(pool[k]!.color) && random() < 0.9) k = j + Math.floor(random() * (pool.length - j));
      [pool[j], pool[k]] = [pool[k]!, pool[j]!];
      sample.push(pool[j]!);
    }
    samples.push(sample);
  }
  return samples;
}

// Search only guaranteed extra turns. Limit the depth and nodes even for large hands.
function finishChain({ hand, legal, stacking, opponents }: Choice): Plan | undefined {
  if (opponents.length !== 1 || hand.length > 6) return;
  let budget = 80;
  function search(cards: readonly Card[], options: readonly Card[]): Plan | undefined {
    if (--budget < 0) return;
    for (const card of options) {
      if (cards.length === 1) return { card, color: "red" };
      if (card.kind !== "skip" && card.kind !== "reverse" &&
          (stacking || (card.kind !== "draw2" && card.kind !== "wildDraw4"))) continue;
      const rest = cards.filter(c => c !== card);
      const choices = rest.filter(c => card.color === "wild" || c.color === "wild" ||
        c.color === card.color || c.kind === card.kind);
      const follow = search(rest, choices);
      if (follow) return { card, color: follow.card.color === "wild" ? "red" : follow.card.color };
    }
  }
  return search(hand, legal);
}

function planTurn(choice: Choice, samples?: Card[][]): Plan {
  const { hand, legal, opponents, sevenZero, stacking } = choice;
  const next = opponents[0]!;
  const duel = opponents.length === 1;
  const remaining = hand.length - 1;
  const counts = new Map<CardColor, number>();
  for (const card of hand) counts.set(card.color, (counts.get(card.color) ?? 0) + 1);
  const threat = next.cardCount <= 2;
  const bestSwap = smallest(opponents);
  let best: Plan = { card: legal[0]! };
  let high = -Infinity;
  // Equivalent copies have identical outcomes. Evaluate each face once.
  const faces = new Set<string>();
  for (const card of legal) {
    const face = card.color + card.kind + card.value;
    if (faces.has(face)) continue;
    faces.add(face);
    const wild = card.color === "wild";
    const draw = card.kind === "draw2" || card.kind === "wildDraw4";
    const skip = card.kind === "skip" || (duel && card.kind === "reverse") || (draw && !stacking);
    const swap = sevenZero && card.kind === "number" && (card.value === 7 || card.value === 0);
    const gain = remaining - (card.value === 7 ? bestSwap : opponents.at(-1)!).cardCount;
    for (const color of wild ? colors : [card.color]) {
      if (color === "wild") continue;
      const support = (counts.get(color) ?? 0) - Number(!wild);
      let score = Math.min(support, 4) * 2;
      if (wild) score -= 18;
      // Leave a skip or draw for a two-card finish if a plain card can lead into it.
      if (duel && remaining === 2 && card.kind === "number" &&
          hand.some(c => c.color === color && (c.kind === "skip" || c.kind === "reverse"))) score += 10;
      if (draw) score += threat ? 26 : wild ? -4 : 6;
      if (skip) score += threat ? 16 : 5;
      const follow = support || (counts.get("wild") ?? 0) > Number(wild) ||
        hand.some(c => c !== card && c.kind === card.kind && c.value === card.value);
      if (duel && skip && follow && remaining <= 2) score += 22;
      if (remaining <= 2 && !follow) score -= 5;
      if (remaining === 1 && wild && !skip) score -= 20;
      if (duel && remaining === 1 && skip && follow) score = 120;
      if (card.kind === "reverse" && !duel) {
        score += (threat ? 9 : 0) - (opponents.at(-1)!.cardCount <= 2 ? 12 : 0);
      }
      if (swap) score = gain * 12 - (remaining === 1 ? 50 : 3);
      if (wild && support && draw && duel && remaining <= 2 && !stacking) score += 40;
      if (samples && !swap) {
        if (skip && duel) {
          score += follow ? 7 : -12;
          if (remaining === 1 && follow) score = 150;
        } else if (samples.length) {
          let value = 0;
          for (const sample of samples) {
            // Assume the next player takes their strongest reply. A failed stack
            // forces the penalty, while a failed ordinary play can still draw.
            let worst = draw && stacking ? 16 : threat ? 24 : 10;
            for (const reply of sample) {
              if (draw && stacking ? reply.kind !== card.kind :
                reply.color !== "wild" && reply.color !== color &&
                (reply.kind !== card.kind || reply.value !== card.value)) continue;
              if (sample.length === 1) { worst = -80; break; }
              const attack = reply.kind === "draw2" || reply.kind === "wildDraw4";
              const losesTurn = attack || reply.kind === "skip" || (duel && reply.kind === "reverse");
              const canAnswer = counts.get(reply.color) || (counts.get("wild") ?? 0) > Number(wild);
              worst = Math.min(worst, attack ? -18 : losesTurn ? -10 : canAnswer ? 1 : -5);
            }
            value += worst;
          }
          score += value / samples.length;
        }
        if (remaining === 1 && follow) score += 12;
        if (remaining > 1 && wild && !threat) score -= 12;
        // With a wild left we can always go out. Avoid changing hands or spending it early.
        if (remaining === 1 && !wild && counts.get("wild")) score += 24;
        if (draw && stacking && next.cardCount === 1) score += 10;
        if (choice.memory?.clues.some(c => c.id === next.id && c.color === color)) score += 10;
      }
      if (score > high) {
        best = { card, color, draw: swap && remaining > 0 && (remaining === 1 || gain < -1) };
        high = score;
      }
    }
  }
  return best;
}

const hard = {
  swap: smallest,
  plan: (choice: Choice) => planTurn(choice),
  callChance: 0.98,
  catchChance: 0.92,
};

const extreme: Strategy = {
  ...hard,
  plan: (choice, random) => finishChain(choice) ?? planTurn(choice, sampleHands(choice, random)),
  callChance: 1,
  catchChance: 1,
};

export const strategies: Record<BotLevel, Strategy> = { Dumb: dumb, Moderate: moderate, Hard: hard, Extreme: extreme };
