"use client";

import type { PublicPlayer } from "@uno/protocol";

export function SwapPicker({ players, onChoose }: { players: PublicPlayer[]; onChoose: (playerId: string) => void }) {
  return <div role="dialog" aria-label="Choose a hand to swap" className="fixed inset-0 z-[190] grid place-items-center bg-black/65 p-4 backdrop-blur-sm"><div className="grid w-full max-w-sm gap-3 rounded-panel border border-white/15 bg-uno-panel p-4 text-center shadow-panel"><p className="m-0 text-xs font-extrabold uppercase tracking-[.16em] text-uno-accent">Seven played</p><h2 className="m-0 text-xl font-extrabold text-white">Swap hands with…</h2><div className="grid max-h-[60vh] gap-2 overflow-auto">{players.map((player) => <button key={player.id} type="button" className="flex min-h-12 items-center justify-between rounded-button bg-white/10 px-3 text-left font-extrabold text-white hover:bg-white/20" onClick={() => onChoose(player.id)}><span>{player.displayName}</span><span className="rounded-full bg-red-500/25 px-2 py-1 text-xs text-red-200">{player.cardCount} cards</span></button>)}</div></div></div>;
}
