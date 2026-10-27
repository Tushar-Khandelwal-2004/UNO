export function getTurnSeconds(turnEndsAt: number | undefined, _serverTime: number | undefined, clientNow: number, turnSeconds: number | undefined, serverOffset = 0): number | undefined {
  if (!turnEndsAt || !turnSeconds) return undefined;
  return Math.max(0, Math.ceil((turnEndsAt - (clientNow + serverOffset)) / 1000));
}
