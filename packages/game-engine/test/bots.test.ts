import { expect, it } from "vitest";
import type { BotLevel } from "@uno/protocol";
import { setup, simulate } from "./simulation.js";

it("finishes mixed tables under all eight rule combinations", () => {
  for (let i = 0; i < 160; i++) {
    const levels: BotLevel[] = ["Dumb", "Moderate", "Hard"];
    simulate(i + 1, Array.from({ length: 3 + Math.floor(i / 8) % 6 }, (_, j) => levels[(j + i) % levels.length]!), i % 8);
  }
}, 30000);

it("wins clearly more often with Moderate on both sides of the same deals", () => {
  let wins = 0;
  for (let seed = 1; seed <= 500; seed++) {
    if (simulate(seed, ["Dumb", "Moderate"], seed % 8) === "Moderate") wins++;
    if (simulate(seed, ["Moderate", "Dumb"], seed % 8) === "Moderate") wins++;
  }
  console.info("Moderate wins", wins, "of 1000");
  expect(wins).toBeGreaterThan(600);
}, 30000);

it("keeps Hard at or above 54% against Moderate on paired deals", () => {
  let wins = 0;
  // Six starting sizes × two penalties × eight rule sets × 25 paired deals.
  for (let i = 0; i < 2400; i++) {
    const rules = 8 + i % 96;
    const seed = 920001 + i;
    if (simulate(seed, ["Hard", "Moderate"], rules) === "Hard") wins++;
    if (simulate(seed, ["Moderate", "Hard"], rules) === "Hard") wins++;
  }
  console.info("Hard wins", wins, "of 4800");
  expect(wins / 4800).toBeGreaterThanOrEqual(0.54);
}, 30000);

it("keeps Hard decisions independent of hidden cards", () => {
  for (let seed = 1; seed <= 60; seed++) {
    function decision(changeHidden: boolean) {
      const { room, restore, step } = setup(seed, ["Hard", "Moderate"], seed % 8);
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
