export type SeatPoint = { x: number; y: number; angle: number };

export function seatPoint(index: number, count: number, compact = false): SeatPoint {
  const angle = 90 + index * (360 / Math.max(1, count));
  const radians = (angle * Math.PI) / 180;
  const rx = compact ? count >= 4 ? 38 : 34 : count >= 7 ? 42 : 44;
  const ry = compact ? 37 : count >= 7 ? 39 : 40;
  return { angle, x: 50 + rx * Math.cos(radians), y: 50 + ry * Math.sin(radians) };
}

export function seatPoints(count: number): SeatPoint[] {
  return Array.from({ length: count }, (_, index) => seatPoint(index, count));
}
