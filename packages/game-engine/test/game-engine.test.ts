import { describe, expect, it } from "vitest";
import {
  canPlay,
  createGame,
  createDeck,
  drawCards,
  drawOne,
  isPlayable,
  passTurn,
  skipOfflineTurn,
  playCard,
  publicGameState,
  removePlayer,
  swapHands,
  type Card,
  type GameState,
} from "../src/index.js";

function testState(playerOneHand: Card[], playerTwoHand: Card[] = []): GameState {
  const state = createGame([
    { id: "p1", displayName: "A" },
    { id: "p2", displayName: "B" },
  ], { random: () => 0.5 });
  state.players[0]!.hand = playerOneHand;
  state.players[1]!.hand = playerTwoHand;
  state.drawPile = [];
  state.discardPile = [{ id: "top", color: "red", kind: "number", value: 5 }];
  state.currentColor = "red";
  state.currentPlayerIndex = 0;
  state.direction = 1;
  state.drewThisTurn = false;
  return state;
}

function seededRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x1_0000_0000;
  };
}

describe("UNO game engine", () => {
  it("skips an offline turn without letting a player pass before drawing", () => {
    const state = testState([]);
    const version = state.version;
    expect(() => passTurn(state, "p1")).toThrow("You must draw before passing");
    state.pendingDraw = 4;
    expect(() => skipOfflineTurn(state)).toThrow();
    state.pendingDraw = undefined;
    skipOfflineTurn(state);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.version).toBe(version + 1);
    expect(state.players[0]!.hand).toHaveLength(0);
  });

  it("rejects an invalid wild color before changing the hand or discard pile", () => {
    const state = testState([{ id: "w", kind: "wild", color: "wild" }]);
    // @ts-expect-error Exercise the runtime guard with an untyped caller.
    expect(() => playCard(state, "p1", "w", "purple")).toThrow("Invalid card color");
    expect(state.players[0]!.hand).toHaveLength(1);
    expect(state.discardPile).toHaveLength(1);
    expect(state.currentColor).toBe("red");
  });

  it("creates a 108-card deck", () => {
    expect(createDeck()).toHaveLength(108);
  });

  it("deals seven cards to each player and starts with a public card", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
    ], { random: () => 0.5 });

    expect(state.players.map((player) => player.hand)).toHaveLength(2);
    expect(state.players.every((player) => player.hand.length === 7)).toBe(true);
    expect(state.discardPile).toHaveLength(1);
  });

  it("publishes missed UNO independently of the turn deadline", () => {
    const state = testState([{ id: "last", color: "red", kind: "number", value: 7 }]);
    const unoMissed = { playerId: "p1", openedAt: 1234 };
    const publicState = publicGameState(state, { serverTime: 61_234, unoMissed });
    expect(publicState.unoMissed).toEqual(unoMissed);
    expect(publicState.turnEndsAt).toBeUndefined();
    expect(publicGameState(state).unoMissed).toBeUndefined();
  });

  it("rejects an illegal card", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
    ], { random: () => 0.5 });
    const card = state.players[0]?.hand.find((candidate) => !isPlayable(candidate, state));

    if (!card) return;
    expect(() => playCard(state, "p1", card.id)).toThrow("Card cannot be played");
  });

  it("shares the same legality rule through canPlay", () => {
    const topCard = { id: "top", color: "blue" as const, kind: "number" as const, value: 7 };
    expect(canPlay({ id: "same-color", color: "blue", kind: "number", value: 2 }, topCard, "blue")).toBe(true);
    expect(canPlay({ id: "same-value", color: "red", kind: "number", value: 7 }, topCard, "blue")).toBe(true);
    expect(canPlay({ id: "wild", color: "wild", kind: "wild" }, topCard, "blue")).toBe(true);
    expect(canPlay({ id: "blocked", color: "red", kind: "number", value: 2 }, topCard, "blue")).toBe(false);
  });

  it("never starts with a non-number discard card", () => {
    for (let shuffle = 0; shuffle < 500; shuffle += 1) {
      const state = createGame([
        { id: "p1", displayName: "A" },
        { id: "p2", displayName: "B" },
      ], { random: seededRandom(shuffle + 1) });
      expect(state.discardPile[0]?.kind).toBe("number");
    }
  });

  it("deals two cards for Draw Two and skips the victim", () => {
    const state = testState([
      { id: "draw2", color: "red", kind: "draw2" },
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ]);
    const before = state.players[1]!.hand.length;

    const result = playCard(state, "p1", "draw2");

    expect(result.penaltyAmount).toBe(2);
    expect(state.players[1]!.hand).toHaveLength(before + 2);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.drewThisTurn).toBe(false);
  });

  it("deals four cards for Wild Draw Four and skips the victim", () => {
    const state = testState([
      { id: "wild4", color: "wild", kind: "wildDraw4" },
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ]);
    const before = state.players[1]!.hand.length;

    const result = playCard(state, "p1", "wild4", "green");

    expect(result.penaltyAmount).toBe(4);
    expect(state.players[1]!.hand).toHaveLength(before + 4);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.currentColor).toBe("green");
  });

  it("treats Reverse as Skip with exactly two players", () => {
    const state = testState([
      { id: "reverse", color: "red", kind: "reverse" },
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ]);

    playCard(state, "p1", "reverse");

    expect(state.direction).toBe(-1);
    expect(state.currentPlayerIndex).toBe(0);
  });

  it("draws 1000 cards without failing and never reuses an id", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
    ], { random: seededRandom(42) });

    const drawn = drawCards(state, "p1", 1000);
    const allCards = state.players.flatMap((player) => player.hand).concat(state.drawPile, state.discardPile);
    const ids = allCards.map((card) => card.id);

    expect(drawn).toHaveLength(1000);
    expect(new Set(drawn.map((card) => card.id)).size).toBe(1000);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([false, true])("allows only the final drawn card with draw until playable set to %s", (drawUntilPlayable) => {
    const held: Card = { id: "held", color: "red", kind: "number", value: 9 };
    const state = testState([held]);
    state.settings.drawUntilPlayable = drawUntilPlayable;
    state.drawPile = [{ ...held, id: "final" }];
    if (drawUntilPlayable) state.drawPile.push({ id: "first", color: "blue", kind: "number", value: 1 });
    const drawn = drawOne(state, "p1");
    expect(isPlayable(held, state)).toBe(false);
    expect(() => playCard(state, "p1", held.id)).toThrow("Card cannot be played");
    expect(drawn.id).toBe("final");
    expect(playCard(state, "p1", drawn.id).playedCard).toEqual(drawn);
    expect(state.players[0]!.hand).toContain(held);
    expect(state.drewThisTurn).toBe(false);
  });

  it("allows only one draw during a turn", () => {
    const state = testState([
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ]);
    state.drawPile = [{ id: "draw", color: "red", kind: "number", value: 9 }];

    drawOne(state, "p1");

    expect(state.drewThisTurn).toBe(true);
    expect(() => drawOne(state, "p1")).toThrow("You may draw only once per turn");
  });

  it("allows pass only after a playable draw", () => {
    const state = testState([
      { id: "spare", color: "blue", kind: "number", value: 1 },
    ]);
    state.drawPile = [{ id: "draw", color: "red", kind: "number", value: 9 }];

    expect(() => passTurn(state, "p1")).toThrow("You must draw before passing");
    drawOne(state, "p1");
    passTurn(state, "p1");

    expect(state.currentPlayerIndex).toBe(1);
    expect(state.drewThisTurn).toBe(false);
  });

  it("uses all configurable dealing and rule defaults", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
    ], { settings: { startingHand: 5, turnSeconds: 0, stackDrawCards: true, unoPenaltyCards: 2, drawUntilPlayable: true, sevenZero: true } });

    expect(state.settings).toEqual({ startingHand: 5, turnSeconds: 0, stackDrawCards: true, unoPenaltyCards: 2, drawUntilPlayable: true, sevenZero: true });
    expect(state.players.every((player) => player.hand.length === 5)).toBe(true);
  });

  it("stacks Draw Twos into one pending penalty", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { stackDrawCards: true }, random: () => 0.5 });
    state.players[0]!.hand = [
      { id: "d1", color: "red", kind: "draw2" },
      { id: "p1-spare", color: "blue", kind: "number", value: 1 },
    ];
    state.players[1]!.hand = [
      { id: "d2", color: "red", kind: "draw2" },
      { id: "p2-spare", color: "blue", kind: "number", value: 2 },
    ];
    state.players[2]!.hand = [{ id: "spare", color: "blue", kind: "number", value: 1 }];
    state.discardPile = [{ id: "top", color: "red", kind: "number", value: 5 }];
    state.currentColor = "red";
    state.drawPile = [];

    playCard(state, "p1", "d1");
    playCard(state, "p2", "d2");

    expect(state.pendingDraw).toBe(4);
    expect(state.currentPlayerIndex).toBe(2);
    const before = state.players[2]!.hand.length;
    drawOne(state, "p3");
    expect(state.players[2]!.hand).toHaveLength(before + 4);
    expect(state.pendingDraw).toBeUndefined();
    expect(state.currentPlayerIndex).toBe(0);
  });

  it("stacks Wild Draw Fours only against Wild Draw Fours", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { stackDrawCards: true }, random: () => 0.5 });
    state.players[0]!.hand = [
      { id: "w1", color: "wild", kind: "wildDraw4" },
      { id: "p1-spare", color: "blue", kind: "number", value: 1 },
    ];
    state.players[1]!.hand = [
      { id: "w2", color: "wild", kind: "wildDraw4" },
      { id: "p2-spare", color: "green", kind: "number", value: 2 },
    ];
    state.players[2]!.hand = [{ id: "p3-spare", color: "yellow", kind: "number", value: 3 }];
    state.discardPile = [{ id: "top", color: "red", kind: "number", value: 5 }];
    state.currentColor = "red";
    state.drawPile = [];

    playCard(state, "p1", "w1", "blue");
    playCard(state, "p2", "w2", "green");

    expect(state.pendingDraw).toBe(8);
    expect(state.currentPlayerIndex).toBe(2);
  });

  it("draws until a playable card is found when configured", () => {
    const state = testState([{ id: "spare", color: "blue", kind: "number", value: 1 }]);
    state.settings.drawUntilPlayable = true;
    state.drawPile = [
      { id: "playable", color: "red", kind: "number", value: 9 },
      { id: "unplayable", color: "blue", kind: "number", value: 2 },
    ];

    const card = drawOne(state, "p1");

    expect(card.id).toBe("playable");
    expect(state.players[0]!.hand.some((candidate) => candidate.id === "unplayable")).toBe(true);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.drewThisTurn).toBe(true);
  });

  it("waits for a seven swap and rotates hands for zero", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { sevenZero: true }, random: () => 0.5 });
    state.players[0]!.hand = [
      { id: "seven", color: "red", kind: "number", value: 7 },
      { id: "a", color: "blue", kind: "number", value: 1 },
    ];
    state.players[1]!.hand = [{ id: "b", color: "blue", kind: "number", value: 1 }];
    state.players[2]!.hand = [{ id: "c", color: "green", kind: "number", value: 2 }];
    state.discardPile = [{ id: "top", color: "red", kind: "number", value: 5 }];
    state.currentColor = "red";
    state.drawPile = [];

    playCard(state, "p1", "seven");
    expect(state.pendingSwapPlayerId).toBe("p1");
    expect(state.currentPlayerIndex).toBe(0);
    swapHands(state, "p1", "p2");
    expect(state.players[0]!.hand[0]?.id).toBe("b");
    expect(state.players[1]!.hand[0]?.id).toBe("a");

    state.players[0]!.hand = [
      { id: "zero", color: "red", kind: "number", value: 0 },
      { id: "zero-spare", color: "blue", kind: "number", value: 3 },
    ];
    state.players[1]!.hand = [{ id: "b2", color: "blue", kind: "number", value: 1 }];
    state.players[2]!.hand = [{ id: "c2", color: "green", kind: "number", value: 2 }];
    state.currentPlayerIndex = 0;
    state.discardPile = [{ id: "top2", color: "red", kind: "number", value: 5 }];
    state.currentColor = "red";
    playCard(state, "p1", "zero");
    expect(state.players[1]!.hand[0]?.id).toBe("zero-spare");
    expect(state.players[0]!.hand[0]?.id).toBe("c2");
    expect(state.players[2]!.hand[0]?.id).toBe("b2");
  });

  it("clears a pending penalty when the kicked player was facing it", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { stackDrawCards: true } });
    state.currentPlayerIndex = 1;
    state.pendingDraw = 4;

    removePlayer(state, "p2");

    expect(state.pendingDraw).toBeUndefined();
    expect(state.players[state.currentPlayerIndex]!.id).toBe("p3");
  });

  it("keeps a pending penalty when another player is kicked", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { stackDrawCards: true } });
    state.pendingDraw = 4;

    removePlayer(state, "p3");

    expect(state.pendingDraw).toBe(4);
    expect(state.players[state.currentPlayerIndex]!.id).toBe("p1");
  });

  it("moves a kicked current player to the next player in the current direction", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ]);
    state.currentPlayerIndex = 1;
    state.direction = -1;

    removePlayer(state, "p2");

    expect(state.players[state.currentPlayerIndex]!.id).toBe("p1");
  });

  it("cancels a pending swap when its chooser or a possible target is kicked", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { sevenZero: true } });
    state.pendingSwapPlayerId = "p1";
    removePlayer(state, "p2");
    expect(state.pendingSwapPlayerId).toBeUndefined();
    expect(state.players[state.currentPlayerIndex]!.id).toBe("p3");

    const secondState = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { sevenZero: true } });
    secondState.pendingSwapPlayerId = "p1";
    removePlayer(secondState, "p1");
    expect(secondState.pendingSwapPlayerId).toBeUndefined();
  });

  it("rotates every hand one seat in the current direction", () => {
    const state = createGame([
      { id: "p1", displayName: "A" },
      { id: "p2", displayName: "B" },
      { id: "p3", displayName: "C" },
    ], { settings: { sevenZero: true } });
    state.players[0]!.hand = [
      { id: "zero", color: "red", kind: "number", value: 0 },
      { id: "a", color: "blue", kind: "number", value: 1 },
    ];
    state.players[1]!.hand = [{ id: "b", color: "green", kind: "number", value: 2 }];
    state.players[2]!.hand = [{ id: "c", color: "yellow", kind: "number", value: 3 }];
    state.currentPlayerIndex = 0;
    state.direction = -1;
    state.discardPile = [{ id: "zero-top", color: "red", kind: "number", value: 5 }];
    state.currentColor = "red";

    playCard(state, "p1", "zero");

    expect(state.players[0]!.hand[0]?.id).toBe("b");
    expect(state.players[1]!.hand[0]?.id).toBe("c");
    expect(state.players[2]!.hand[0]?.id).toBe("a");
  });
});
