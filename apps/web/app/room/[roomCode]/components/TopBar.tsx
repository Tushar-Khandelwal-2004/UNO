"use client";

import { useState } from "react";
import type { PublicRoom } from "@uno/protocol";

export function TopBar({ room, onLeave, hapticsSupported, hapticsEnabled, onToggleHaptics, soundEnabled, onToggleSound, onCopyInvite }: { room: PublicRoom; onLeave: () => void; hapticsSupported: boolean; hapticsEnabled: boolean; onToggleHaptics: () => void; soundEnabled: boolean; onToggleSound: () => void; onCopyInvite: () => void }) {
  const [open, setOpen] = useState(false);
  const host = room.players.find((player) => player.isHost);
  return (
    <header data-layout-role="top-bar" className="relative z-50 flex min-w-0 items-center justify-between rounded-button bg-gradient-to-r from-[#0965bc] to-[#0d5da5] px-2 shadow-lg sm:px-4">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3"><button type="button" aria-expanded={open} aria-label="Preferences" className="grid size-7 place-items-center rounded-full bg-black/15 text-base" onClick={() => setOpen((value) => !value)}>⚙</button><span className="truncate text-xs font-extrabold sm:text-base">Room: <strong>{room.code.toLowerCase()}</strong></span><button type="button" onClick={onCopyInvite} className="rounded-full bg-black/15 px-2.5 py-1.5 text-[10px] font-extrabold text-white/90 sm:text-xs">Copy invite</button></div>
      <div className="flex items-center gap-2"><span className="rounded-full bg-black/15 px-2.5 py-1.5 text-[10px] font-extrabold text-white/90 sm:text-xs">{room.players.length}/{room.maxPlayers}</span><button type="button" aria-expanded={open} aria-label="Open room settings" className="grid h-9 w-9 place-items-center rounded-full bg-black/15 text-lg text-white" onClick={() => setOpen((value) => !value)}>⋮</button></div>
      {open ? <div className="absolute right-2 top-[calc(100%+8px)] grid max-h-[min(70vh,520px)] overflow-y-auto w-[min(320px,calc(100vw-16px))] gap-2 rounded-panel border border-white/15 bg-uno-panel p-3 text-xs shadow-panel">
        <p className="m-0 text-[10px] font-extrabold uppercase tracking-[.14em] text-uno-muted">Room settings</p>
        <div className="grid grid-cols-2 gap-1 text-white/80"><span>Host</span><strong className="text-right">{host?.displayName ?? "Unknown"}</strong><span>Starting hand</span><strong className="text-right">{room.settings?.startingHand ?? 7}</strong><span>Turn timer</span><strong className="text-right">{room.settings?.turnSeconds === 0 ? "Off" : `${room.settings?.turnSeconds ?? room.turnSeconds}s`}</strong><span>Stack draws</span><strong className="text-right">{room.settings?.stackDrawCards ? "On" : "Off"}</strong>
          <span>Draw until playable</span><strong className="text-right">{room.settings?.drawUntilPlayable ? "On" : "Off"}</strong>
          <span>Seven and zero</span><strong className="text-right">{room.settings?.sevenZero ? "On" : "Off"}</strong>
          <span>UNO penalty</span><strong className="text-right">{room.settings?.unoPenaltyCards ?? 4}</strong></div>
        {hapticsSupported ? <div className="grid gap-0.5"><button type="button" onClick={onToggleHaptics} className="flex min-h-9 items-center justify-between rounded-lg bg-white/10 px-2 text-left font-extrabold text-white">Haptics <strong>{hapticsEnabled ? "On" : "Off"}</strong></button><span className="px-2 text-[10px] text-uno-muted">Works on Android phones only.</span></div> : null}
        <button type="button" onClick={onToggleSound} className="flex min-h-9 items-center justify-between rounded-lg bg-white/10 px-2 text-left font-extrabold text-white">Sound <strong>{soundEnabled ? "On" : "Off"}</strong></button>
        <button type="button" className="min-h-9 rounded-lg bg-red-500/15 px-2 text-left font-extrabold text-red-200" onClick={onLeave}>Leave room</button>
      </div> : null}
    </header>
  );
}
