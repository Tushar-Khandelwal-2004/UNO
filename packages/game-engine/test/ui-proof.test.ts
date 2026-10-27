import { describe, expect, it } from "vitest";
import { seatPoints } from "../../../apps/web/app/room/[roomCode]/seatGeometry.js";
import { getTurnSeconds } from "../../../apps/web/app/room/[roomCode]/timer.js";

describe("UNO UI proof geometry", () => {
  it("counts down from 30, 20, 10 and 0 seconds and resets on a new turn", () => {
    const firstTurn = [
      getTurnSeconds(130_000, 100_000, 100_000, 30, 0),
      getTurnSeconds(130_000, 100_000, 110_000, 30, 0),
      getTurnSeconds(130_000, 100_000, 120_000, 30, 0),
      getTurnSeconds(130_000, 100_000, 130_000, 30, 0),
    ];
    const nextTurn = getTurnSeconds(160_000, 130_000, 130_000, 30, 0);
    console.log("[timer-proof]", JSON.stringify({ firstTurn, nextTurn }));
    expect(firstTurn).toEqual([30, 20, 10, 0]);
    expect(nextTurn).toBe(30);
    expect(getTurnSeconds(130_000, 100_000, 100_000, 0, 0)).toBeUndefined();
  });

  it.each([2, 3, 4, 5, 6, 7, 8])("spaces %i seats evenly around the ellipse", (count) => {
    const points = seatPoints(count);
    const distances = points.map((point, index) => {
      const next = points[(index + 1) % count]!;
      return Math.hypot(next.x - point.x, next.y - point.y);
    });
    const centerDistances = points.map((point) => Math.hypot(point.x - 50, point.y - 50));
    const ratio = Math.max(...distances) / Math.min(...distances);
    console.log("[seat-proof]", JSON.stringify({ count, points, neighbourDistances: distances.map((distance) => Number(distance.toFixed(2))), ratio: Number(ratio.toFixed(3)) }));
    expect(Math.min(...distances)).toBeGreaterThan(10);
    expect(ratio).toBeLessThan(1.8);
    expect(Math.min(...centerDistances)).toBeGreaterThan(30);
  });
});
