import {
  createDeck, drawOne, getCurrentPlayer, isPlayable, playCard, swapHands,
  type Card, type GameState,
} from "@uno/game-engine";
import type { Choice, Plan } from "./bots.js";

const colors = ["red", "green", "blue", "yellow"] as const;
const deck = createDeck();
const byId = new Map(deck.map(card => [card.id, card]));
type Random = () => number;

function moves(choice: Choice, preferred: Plan) {
  const plans: Plan[] = [];
  const seen = new Set<string>();
  for (const card of choice.legal) {
    const face = card.color + card.kind + card.value;
    if (seen.has(face)) continue;
    seen.add(face);
    if (card.color === "wild") {
      for (const color of colors) plans.push({ card, color });
    } else plans.push({ card });
  }
  if (preferred.draw && !choice.pendingDraw && !choice.drewThisTurn) plans.push(preferred);
  // Use the tactical policy to break ties, including when every simulation loses.
  const index = plans.findIndex(p => p.card === preferred.card &&
    (p.draw || !preferred.draw) && (!p.color || p.color === preferred.color));
  if (index > 0) plans.unshift(...plans.splice(index, 1));
  return plans;
}

function sample(choice: Choice, unseen: Card[], nextCardId: number, random: Random) {
  const pool = unseen.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  const hands = choice.opponents.map(({ id, cardCount }) => {
    const weak = choice.memory?.clues.filter(c => c.id === id).map(c => c.color);
    const hand: Card[] = [];
    for (let i = 0; i < cardCount; i++) {
      // Soft evidence only. A voluntary draw can happen with a playable card.
      let k = pool.length - 1;
      for (let tries = 0; tries < 3 && weak?.includes(pool[k]!.color); tries++) {
        k = Math.floor(random() * pool.length);
      }
      hand.push(pool[k]!);
      pool[k] = pool.at(-1)!;
      pool.pop();
    }
    return hand;
  });
  return { hands, pool, nextCardId, seed: Math.floor(random() * 2 ** 32) };
}

// Lightweight policy for subsequent turns. Each simulated seat sees only its
// own cards and public counts. Use the real engine for all state transitions.
function reply(game: GameState): Plan | undefined {
  const hand = getCurrentPlayer(game).hand;
  const count = game.players.length;
  const next = game.players[(game.currentPlayerIndex + game.direction + count) % count]!;
  let best: Card | undefined;
  let high = -Infinity;
  for (const card of hand) {
    if (!isPlayable(card, game)) continue;
    let score = card.color === "wild" ? -10 : 0;
    if (card.kind === "skip" || (card.kind === "reverse" && count === 2)) score += 5;
    if (card.kind === "draw2" || card.kind === "wildDraw4") score += next.hand.length <= 2 ? 20 : 6;
    if (game.settings.sevenZero && (card.value === 7 || card.value === 0)) {
      score += hand.length - 1 > next.hand.length ? 12 : -16;
    }
    if (card.color !== "wild" && hand.length <= 10) {
      for (const other of hand) if (other.color === card.color) score++;
    }
    if (score > high) { best = card; high = score; }
  }
  if (!best) return;
  if (game.settings.sevenZero && (best.value === 7 || best.value === 0) &&
      !game.drewThisTurn && hand.length > 1 &&
      (hand.length === 2 || hand.length < next.hand.length)) return;
  if (best.color !== "wild") return { card: best };
  const counts = { red: 0, green: 0, blue: 0, yellow: 0 };
  for (const card of hand) if (card.color !== "wild") counts[card.color]++;
  return { card: best, color: colors.reduce((a, b) => counts[a] >= counts[b] ? a : b) };
}

function playOut(choice: Choice, world: ReturnType<typeof sample>, discards: Card[], first: Plan) {
  let seed = world.seed;
  const players = [choice.hand, ...world.hands].map((hand, i) => ({
    id: String(i), displayName: String(i), hand: hand.slice(),
  }));
  // Opponents already arrive in turn order, so forward is always +1 initially.
  const game: GameState = {
    players, currentPlayerIndex: 0, direction: 1, settings: choice.settings,
    status: "playing", rulesetVersion: "standard-v1", version: 1,
    drawPile: world.pool.slice(), discardPile: discards.slice(), currentColor: choice.currentColor,
    pendingDraw: choice.pendingDraw, drewThisTurn: choice.drewThisTurn,
    nextCardId: world.nextCardId, random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32),
  };
  for (let turn = 0; turn < 160; turn++) {
    const player = getCurrentPlayer(game);
    const plan = turn === 0 ? first : reply(game);
    if (!plan || plan.draw) {
      drawOne(game, player.id);
      continue;
    }
    const result = playCard(game, player.id, plan.card.id, plan.color);
    if (game.status === "finished") return game.winnerId === "0";
    if (result.awaitingSwap) {
      let target = players.find(p => p !== player)!;
      for (const other of players) {
        if (other !== player && other.hand.length < target.hand.length) target = other;
      }
      swapHands(game, player.id, target.id);
    }
  }
  return undefined;
}

export function rolloutPlan(choice: Choice, preferred: Plan, random: Random): Plan {
  const plans = moves(choice, preferred);
  if (plans.length === 1) return plans[0]!;
  const discards: Card[] = [];
  for (const id of choice.memory?.played ?? []) {
    const card = byId.get(id);
    if (card && id !== choice.top.id) discards.push(card);
  }
  discards.push(choice.top);
  const seen = new Set([...choice.hand, ...discards].map(c => c.id));
  const unseen = deck.filter(c => !seen.has(c.id));
  const required = choice.opponents.reduce((n, p) => n + p.cardCount, 0);
  // The engine adds complete decks when recycling cannot cover a draw.
  let nextCardId = deck.length;
  while (required > unseen.length) {
    unseen.push(...createDeck(nextCardId).filter(c => !seen.has(c.id)));
    nextCardId += deck.length;
  }
  const wins = plans.map(() => 0);
  // Spend more samples where a single reply can decide the game.
  const late = choice.hand.length <= 4 || choice.opponents[0]!.cardCount <= 3;
  // Long draw-until-playable games can leave several dozen cards in play.
  // Scale the number of paired trials down as the simulated hands grow.
  const budget = (late ? 96 : 48) * Math.min(1, 10 / (required + choice.hand.length));
  const rounds = Math.max(1, Math.min(32, Math.floor(budget / plans.length)));
  for (let i = 0; i < rounds; i++) {
    const world = sample(choice, unseen, nextCardId, random);
    const results = plans.map(plan => playOut(choice, world, discards, plan));
    if (results.includes(undefined)) continue;
    results.forEach((won, j) => { if (won) wins[j]!++; });
    const leader = wins.indexOf(Math.max(...wins));
    const left = rounds - i - 1;
    if (wins.every((n, j) => j === leader || n + left < wins[leader]!)) break;
  }
  return plans[wins.indexOf(Math.max(...wins))]!;
}
