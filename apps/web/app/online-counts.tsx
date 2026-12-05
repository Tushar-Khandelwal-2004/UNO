"use client";

import { useEffect, useState } from "react";
import { onlineCountsUrl } from "./realtime-client";

type Counts = { playersOnline: number; activeRooms: number };
const REFRESH_MS = 30_000;

export function OnlineCounts() {
  const [counts, setCounts] = useState<Counts>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!onlineCountsUrl) return;
    const url = onlineCountsUrl;
    let active = true;
    let request: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      clearTimeout(timer);
      if (document.hidden || request) return;
      request = new AbortController();
      const timeout = setTimeout(() => request?.abort(), 8_000);
      try {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error("Unable to read live counts");
        const next = await response.json() as Counts;
        if (!Number.isSafeInteger(next.playersOnline) || !Number.isSafeInteger(next.activeRooms)) throw new Error("Invalid live counts");
        if (active) {
          setCounts(next);
          setUnavailable(false);
        }
      } catch {
        if (active) setUnavailable(true);
      } finally {
        clearTimeout(timeout);
        request = undefined;
        if (active && !document.hidden) timer = setTimeout(refresh, REFRESH_MS);
      }
    }

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (!onlineCountsUrl) return null;
  return (
    <p className="my-0 text-center text-sm font-bold text-uno-muted tabular-nums" data-testid="online-counts">
      {unavailable ? "Live count unavailable" : counts
        ? <><span>{counts.playersOnline} {counts.playersOnline === 1 ? "player" : "players"} online</span><span aria-hidden="true"> · </span><span>{counts.activeRooms} active {counts.activeRooms === 1 ? "room" : "rooms"}</span></>
        : "Checking live rooms…"}
    </p>
  );
}
