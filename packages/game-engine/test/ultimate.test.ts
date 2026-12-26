import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import {
  createDeck, createGame, drawCards, drawOne, getCurrentPlayer, isPlayable,
  passTurn, playCard, prepareUltimatePlay, removePlayer,
  skipOfflineTurn, type Card, type GameState,
} from "../src/index.js";
import type { BotLevel } from "@uno/protocol";
import { setup } from "./simulation.js";

function rng(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

const players = Array.from({ length: 8 }, (_, i) => ({ id: String(i), displayName: "Player " + i }));
const deck = createDeck();

function verify(game: GameState) {
  // Each ID belongs to exactly one physical deck and must retain its original face.
  const seen = new Uint8Array(game.nextCardId);
  function check(cards: Card[], restricted = false) {
    for (const card of cards) {
      const id = Number(card.id.slice(5));
      const original = deck[id % deck.length]!;
      if (seen[id] !== 0 || original.kind !== card.kind || original.value !== card.value || original.color !== card.color) {
        throw Error("Duplicate or changed card " + card.id);
      }
      seen[id] = 1;
      if (restricted && (card.kind !== "number" && card.kind !== "wild" ||
        game.settings.sevenZero && (card.value === 7 || card.value === 0))) {
        throw Error("Forbidden opponent card " + card.id);
      }
    }
  }
  check(game.drawPile);
  check(game.discardPile);
  for (const p of game.players) check(p.hand, !game.ultimateIds!.includes(p.id));
  if (seen.includes(0) || game.nextCardId % deck.length) throw Error("Incomplete deck");
  if (game.pendingDraw || game.pendingSwapPlayerId || game.direction !== 1) throw Error("Unexpected action effect");
}

it("catches a missed UNO with a restricted penalty before choosing the Ultimate play", () => {
  // Two-card UNO penalty, seven-zero and stacking (no immediate attack draws).
  const { room, restore, step } = setup(42, ["Ultimate", "Hard"], 11);
  const game = room.game!;
  const bot = game.players[0]!;
  const offender = game.players[1]!;
  const top = deck.find(c => c.color === "red" && c.value === 5)!;
  const red = deck.find(c => c.color === "red" && c.value === 2)!;
  const blue = deck.find(c => c.color === "blue" && c.value === 3)!;
  const seven = deck.find(c => c.color === "green" && c.value === 7)!;
  const skip = deck.find(c => c.color === "blue" && c.kind === "skip")!;
  bot.hand = deck.filter(c => c.color === "green" && c.kind === "reverse");
  offender.hand = [deck.find(c => c.color === "yellow" && c.value === 1)!];
  // Red 2 is the only playable card until the penalty takes it and forces recycling.
  game.drawPile = [seven, red, blue, skip];
  const used = new Set([top, ...game.drawPile, ...bot.hand, ...offender.hand]);
  game.discardPile = [...deck.filter(c => !used.has(c)), top];
  game.currentColor = "red";
  room.unoMissed = { playerId: offender.id, openedAt: 0 };
  restore();
  step();

  expect(offender.hand.slice(1)).toEqual([red, blue]);
  expect(room.unoMissed).toBeUndefined();
  expect(bot.hand).toHaveLength(1);
  expect(room.players[0]!.unoCalled).toBe(true);
  verify(game);
});

it("deals ten cards at eight seats with seven-zero and adds a deck only after exhausting eligible cards", () => {
  const game = createGame(players, {
    ultimateIds: ["7"], random: rng(77), settings: { startingHand: 10, sevenZero: true },
  });
  expect(getCurrentPlayer(game).id).toBe("7");
  expect(game.players.every(p => p.hand.length === 10)).toBe(true);
  expect(game.nextCardId).toBe(216);
  const ordinary = game.players.slice(0, 7).flatMap(p => p.hand);
  const eligible = deck.filter(c => c.kind === "wild" || (c.kind === "number" && c.value !== 0 && c.value !== 7));
  expect(eligible).toHaveLength(68);
  const firstDeck = new Set([...ordinary, ...game.discardPile].map(c => c.id));
  expect(eligible.every(c => firstDeck.has(c.id))).toBe(true);
  verify(game);
  drawCards(game, "0", 150);
  verify(game);
});

it("keeps ordinary deals, draws, recycling and legal moves identical without Ultimate", () => {
  function trace(ids?: string[]) {
    const game = createGame(players.slice(0, 4), { random: rng(457), ultimateIds: ids });
    const states = [JSON.stringify(game)];
    for (let i = 0; i < 100 && game.status === "playing"; i++) {
      const current = getCurrentPlayer(game);
      const card = current.hand.find(c => isPlayable(c, game));
      if (card) playCard(game, current.id, card.id, card.color === "wild" ? "blue" : undefined);
      else drawOne(game, current.id);
      states.push(JSON.stringify(game));
    }
    drawCards(game, "0", 120);
    states.push(JSON.stringify(game));
    return states;
  }
  // Full state trace recorded from the unmodified engine at a5f8e19.
  const baseline = trace();
  expect(createHash("sha256").update(baseline.join("\n")).digest("hex"))
    .toBe("ab5e9c060593d7cbbe103c5619f0e044a2a1c9e9cf12f8895f06014232b6286e");
  expect(trace([])).toEqual(baseline);
  expect(trace(["absent"])).toEqual(baseline);
});

const levels: BotLevel[] = ["Dumb", "Moderate", "Hard"];
const colors = ["red", "green", "yellow", "blue"] as const;

it("wins 4032 scheduled games across all sizes, rules, seat positions and mixed opponents", () => {
  for (let n = 2; n <= 8; n++) {
    for (let i = 0; i < 576; i++) {
      const seed = n * 10000 + i;
      const seats = Array.from({ length: n }, (_, j) => levels[(i + j) % levels.length]!);
      seats[i % n] = "Ultimate";
      if (i >= 480 && n > 2) seats[(i + 1) % n] = "Ultimate";
      const { room, restore, step } = setup(seed, seats, 8 + i % 96);
      const game = room.game!;
      const timers = [0, 15, 30, 45, 60, 30] as const;
      game.settings.turnSeconds = room.settings.turnSeconds = timers[Math.floor(i / 96)]!;
      restore();
      verify(game);
      if (!game.ultimateIds!.includes(getCurrentPlayer(game).id)) throw Error("Wrong opener " + seed);
      for (let action = 0; action < n * game.settings.startingHand * 2 && room.game; action++) {
        const actor = getCurrentPlayer(game);
        const before = actor.hand.length;
        step();
        if (game.ultimateIds!.includes(actor.id)) {
          if (actor.hand.length !== before - 1) throw Error("Ultimate did not play exactly once " + seed);
          if (before === 2 && !room.players.find(p => p.id === actor.id)!.unoCalled) throw Error("Missed UNO " + seed);
        }
        verify(game);
      }
      if (!room.lastWinner || !game.ultimateIds!.includes(room.lastWinner.id)) throw Error("Loss or stall " + seed);
    }
  }
}, 90000);

it("beats opponents that target its weakest colour, hoard cards, disconnect or leave in 2688 games", () => {
  for (let n = 2; n <= 8; n++) {
    for (let i = 0; i < 384; i++) {
      const seed = n * 20000 + i;
      const { room } = setup(seed, ["Ultimate", ...Array<BotLevel>(n - 1).fill("Hard")], 8 + i % 96);
      const game = room.game!;
      const leader = game.players[0]!;
      const random = rng(seed);
      for (let action = 0; action < n * game.settings.startingHand && game.status === "playing"; action++) {
        const actor = getCurrentPlayer(game);
        if (actor === leader) {
          const before = leader.hand.length;
          const { card, color } = prepareUltimatePlay(game, random);
          if (before !== leader.hand.length || !isPlayable(card, game)) throw Error("Invalid selection " + seed);
          playCard(game, actor.id, card.id, color);
        } else if (i >= 192 && random() < 0.12) {
          removePlayer(game, actor.id);
        } else if (i >= 192 && random() < 0.15) {
          skipOfflineTurn(game);
        } else {
          // Give the challenger full knowledge of the current Ultimate hand.
          const strength = (color: string) => leader.hand.filter(c => c.color === color).length;
          const weak = colors.reduce((a, b) => strength(a) <= strength(b) ? a : b);
          const legal = actor.hand.filter(c => isPlayable(c, game));
          const attack = legal.find(c => c.color === "wild") ?? legal.sort((a, b) => strength(a.color) - strength(b.color))[0];
          if (attack && (i < 288 || random() < 0.5)) {
            playCard(game, actor.id, attack.id, attack.color === "wild" ? weak : undefined);
          } else {
            const drawn = drawOne(game, actor.id);
            if (getCurrentPlayer(game) === actor) {
              if (i >= 288) passTurn(game, actor.id);
              else playCard(game, actor.id, drawn.id, drawn.color === "wild" ? weak : undefined);
            }
          }
        }
        verify(game);
      }
      if (game.winnerId !== leader.id) throw Error("Loss or stall " + seed);
    }
  }
}, 90000);
