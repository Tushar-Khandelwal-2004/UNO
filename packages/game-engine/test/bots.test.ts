import { expect, it } from "vitest";
import { createDeck, DEFAULT_GAME_SETTINGS } from "../src/index.js";
import { rolloutPlan } from "../../../apps/realtime/src/rollouts.js";
import type { BotLevel } from "@uno/protocol";
import { setup, simulate } from "./simulation.js";

it("chooses the winning continuation over the preferred card on identical sampled deals", () => {
  const deck = createDeck();
  const red = deck.filter(c => c.color === "red");
  const top = red.find(c => c.value === 3)!;
  const number = red.find(c => c.value === 1)!;
  const skip = red.find(c => c.kind === "skip")!;
  const last = red.find(c => c.value === 2)!;
  const hand = [number, skip];
  // Public discards leave one possible opponent card. Playing the number
  // lets them finish, while the skip gives us a second turn and the win.
  const played = deck.filter(c => c !== last && !hand.includes(c)).map(c => c.id);
  const plan = rolloutPlan({
    hand, legal: hand, top, settings: DEFAULT_GAME_SETTINGS, currentColor: "red",
    opponents: [{ id: "1", cardCount: 1 }], drewThisTurn: false,
    sevenZero: false, stacking: false, memory: { played, clues: [], recycle: 0 },
  }, { card: number }, () => 0.5);
  expect(plan.card).toBe(skip);
  expect(hand).toEqual([number, skip]);
});

it("finishes mixed tables under all eight rule combinations", () => {
  for (let i = 0; i < 160; i++) {
    const levels: BotLevel[] = ["Dumb", "Moderate", "Hard", "Extreme"];
    simulate(i + 1, Array.from({ length: 3 + Math.floor(i / 8) % 6 }, (_, j) => levels[(j + i) % 4]!), i % 8);
  }
}, 90000);

it("wins clearly more often with Moderate on both sides of the same deals", () => {
  let wins = 0;
  for (let seed = 1; seed <= 500; seed++) {
    if (simulate(seed, ["Dumb", "Moderate"], seed % 8) === "Moderate") wins++;
    if (simulate(seed, ["Moderate", "Dumb"], seed % 8) === "Moderate") wins++;
  }
  console.info("Moderate wins", wins, "of 1000");
  expect(wins).toBeGreaterThan(600);
}, 30000);

// Regression floors are the whole percentages from the held-out benchmark.
// They are distinct from the 55% strength goal.
it.each<[BotLevel, BotLevel, number]>([["Hard", "Moderate", 54], ["Extreme", "Hard", 49]])(
  "%s vs %s on paired deals (at least %i%%)", (upper, lower, floor) => {
    let wins = 0;
    // Six starting sizes × two penalties × eight rule sets × 25 paired deals.
    for (let i = 0; i < 2400; i++) {
      const rules = 8 + i % 96;
      const seed = 920001 + i;
      if (simulate(seed, [upper, lower], rules) === upper) wins++;
      if (simulate(seed, [lower, upper], rules) === upper) wins++;
    }
    console.info(upper, wins, "of 4800");
    expect(wins).toBeGreaterThanOrEqual(48 * floor);
  }, 600000,
);

it.each(["Hard", "Extreme"] as const)("keeps %s decisions independent of hidden cards", level => {
  for (let seed = 1; seed <= 60; seed++) {
    function decision(changeHidden: boolean) {
      const { room, restore, step } = setup(seed, [level, "Moderate"], seed % 8);
      const game = room.game!;
      const opponent = game.players[1]!;
      if (changeHidden) {
        const replacement = game.drawPile.splice(0, opponent.hand.length);
        game.drawPile.unshift(...opponent.hand);
        game.drawPile.reverse();
        opponent.hand = replacement;
      }
      restore();
      step();
      return [game.discardPile.at(-1)?.id, game.currentColor];
    }
    // Draw results can differ. The chosen action and declared colour must agree.
    expect(decision(true)).toEqual(decision(false));
  }
});

it("moves public colour clues through swaps and rotations and forgets recycled cards", () => {
  const { room, restore, step } = setup(42, ["Extreme", "Hard", "Hard"], 2);
  const game = room.game!;
  room.memory!.clues = [{ id: "1", color: "blue" }];
  room.memory!.played = ["old"];
  game.pendingSwapPlayerId = "0";
  game.players[1]!.hand.length = 1;
  restore();
  step();
  expect(room.memory!.clues[0]?.id).toBe("0");
  game.currentColor = "red";
  game.players[1]!.hand = [{ id: "spare", color: "green", kind: "number", value: 2 },
    { id: "zero", color: "red", kind: "number", value: 0 }];
  game.drewThisTurn = true;
  step();
  expect(room.memory!.clues[0]?.id).toBe("1");
  game.drawPile = [];
  game.pendingDraw = 2;
  game.players[2]!.hand = [{ id: "test", color: "blue", kind: "number", value: 1 }];
  step();
  expect(room.memory!.played).toEqual(["zero"]);
});
