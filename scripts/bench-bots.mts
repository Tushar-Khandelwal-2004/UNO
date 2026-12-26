import { simulate } from "../packages/game-engine/test/simulation.ts";
import { strategies } from "../apps/realtime/src/bots.ts";
import type { BotLevel } from "@uno/protocol";

// node --conditions=development --import tsx/esm scripts/bench-bots.mts Extreme 4
// One higher-level bot rotates through every seat on the same deal.
const [upper, size = "2", dealsArg, startArg] = process.argv.slice(2);
if (upper !== "Hard" && upper !== "Extreme") throw Error("Choose Hard or Extreme");
const lower: BotLevel = upper === "Hard" ? "Moderate" : "Hard";
const seats = Number(size);
const level = upper;
const deals = Number(dealsArg ?? (seats === 2 ? 2400 : 192));
const start = Number(startArg ?? (900001 + seats * 10000));
if (![2, 4, 8].includes(seats) || !Number.isSafeInteger(deals) || deals < 1 || !Number.isSafeInteger(start)) {
  throw Error("Expected seats (2, 4 or 8), optional deal count and optional starting seed");
}
const strategy = strategies[level];
if (!("plan" in strategy)) throw Error("Expected a planning strategy");
const original = strategy.plan;
let slowest = 0, calls = 0, total = 0;
strategy.plan = (...args) => {
  const t = performance.now();
  const plan = original(...args);
  const elapsed = performance.now() - t;
  slowest = Math.max(slowest, elapsed);
  total += elapsed;
  calls++;
  return plan;
};
let wins = 0;
for (let i = 0; i < deals; i++) {
  for (let pos = 0; pos < seats; pos++) {
    const table = Array<BotLevel>(seats).fill(lower);
    table[pos] = level;
    if (simulate(start + i, table, 8 + i % 96) === level) wins++;
  }
}
const games = seats * deals;
console.log({ upper, lower, seats, start, games, wins, rate: wins / games, calls, slowestMs: slowest, meanMs: total / calls });
