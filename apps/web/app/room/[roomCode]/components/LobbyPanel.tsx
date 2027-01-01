"use client";

import { CharacterFace, characterFor } from "./CharacterFace";

import { useState } from "react";
import { CharacterEditor } from "./CharacterEditor";
import styles from "./LobbyPanel.module.css";
import { botLevelSchema, type BotLevel } from "@uno/protocol";
import type { Character, PublicPlayer, PublicRoom, RoomSettings, RoomSettingsPatch } from "@uno/protocol";

const FALLBACK_SETTINGS: RoomSettings = { startingHand: 7, turnSeconds: 30, stackDrawCards: false, unoPenaltyCards: 4, drawUntilPlayable: false, sevenZero: false };

export function LobbyPanel({ player, onCharacter, room, isHost, onAddBot, onStart, onTransferHost, onKick, onSettings, onCopy, onShare }: { player: PublicPlayer | undefined; onCharacter: (face: Character) => void; room: PublicRoom; isHost: boolean; onAddBot: (level: BotLevel) => void; onStart: () => void; onTransferHost: (playerId: string) => void; onKick: (playerId: string) => void; onSettings: (patch: RoomSettingsPatch) => void; onCopy: () => void; onShare: () => void }) {
  const [level, setLevel] = useState<BotLevel>("Dumb");
  const [rulesOpen, setRulesOpen] = useState(false);
  const [menuPlayerId, setMenuPlayerId] = useState<string>();
  const [confirmKick, setConfirmKick] = useState<string>();
  const settings = { ...FALLBACK_SETTINGS, ...(room.settings ?? {}) };
  const canStart = room.players.filter((candidate) => candidate.connected || candidate.botLevel).length >= 2;
  const hostName = room.players.find((player) => player.isHost)?.displayName ?? "the host";
  const update = <K extends keyof RoomSettings>(key: K, value: RoomSettings[K]) => onSettings({ [key]: value } as RoomSettingsPatch);

  return (
    <div data-layout-role="lobby-panel" className="grid h-full min-h-0 w-full max-w-3xl grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-2 overflow-hidden rounded-panel border border-white/10 bg-[radial-gradient(circle_at_50%_30%,rgb(255_255_255_/_4%),transparent_50%),linear-gradient(145deg,#30383d,#202528)] p-3 text-center shadow-panel sm:p-5 [@media(max-height:479px)]:gap-1 [@media(max-height:479px)]:p-2">
      <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5">
        <h1 className="m-0 text-xl font-extrabold tracking-tight">Room lobby</h1>
        {room.lastWinner ? <p role="status" className="m-0 text-xs font-extrabold text-uno-accent">{room.lastWinner.displayName} won the last game</p> : null}
      </div>
      <div className="relative flex items-center justify-center gap-2 text-xs text-uno-muted sm:gap-3"><span className="hidden font-extrabold uppercase tracking-[.12em] min-[480px]:inline">Room code</span><strong className="text-lg tracking-[.12em] text-white sm:text-xl sm:tracking-[.16em]">{room.code}</strong><button type="button" onClick={onCopy} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white/20">Copy</button>
        <button type="button" onClick={onShare} className="rounded-full bg-uno-blue px-3 py-1.5 text-xs font-extrabold text-white hover:brightness-110">Share</button>
        {player && <CharacterEditor face={characterFor(player)} onSave={onCharacter} />}
      </div>
      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2 text-left">
        <div className="flex gap-2" aria-label="Lobby views">
          <button type="button" aria-pressed={!rulesOpen} onClick={() => setRulesOpen(false)} className="rounded-button bg-white/10 px-3 py-1 text-sm font-bold aria-pressed:bg-white/20">Players</button>
          <button type="button" aria-pressed={rulesOpen} onClick={() => { setRulesOpen(true); setMenuPlayerId(undefined); }} className="rounded-button bg-white/10 px-3 py-1 text-sm font-bold aria-pressed:bg-white/20">Rules</button>
        </div>
        <section hidden={rulesOpen} className="min-h-0 overflow-y-auto space-y-2 rounded-panel border border-white/10 bg-black/10 p-2" aria-label="Players in the room">
          <div className="flex items-center justify-between"><h2 className="m-0 text-xs font-extrabold uppercase tracking-[.12em] text-uno-muted">Players · {room.players.length}/{room.maxPlayers}</h2>
            {isHost && room.players.length < room.maxPlayers ? (
              <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold">
                <select aria-label="Bot level" value={level} onChange={event => setLevel(botLevelSchema.parse(event.target.value))} className={styles.level}>
                  {botLevelSchema.options.map(option => <option key={option}>{option}</option>)}
                </select>
                <button type="button" onClick={() => onAddBot(level)} className="rounded-button bg-uno-blue px-2 py-2 text-white hover:brightness-110">Add bot</button>
              </div>
            ) : <span className="text-xs text-uno-muted">{room.players.length === room.maxPlayers ? "Full" : canStart ? "Ready" : "Need one more"}</span>}
          </div>
          <div className={`grid gap-1 sm:gap-2 ${room.players.length > 4 ? "sm:grid-cols-2 [@media(max-height:479px)_and_(orientation:landscape)]:grid-cols-4" : "grid-cols-1"}`}>
            {room.players.map((player) => {
              if (player.botLevel) return (
                <div key={player.id} data-player-row={player.id} className="flex min-h-9 items-center gap-2 rounded-button border border-white/10 bg-black/15 px-2 text-xs font-extrabold">
                  <span className="h-7 w-7 shrink-0"><CharacterFace face={characterFor(player)} /></span>
                  <span className="min-w-0 flex-1 truncate">{player.displayName}</span>
                  <span className="rounded-full bg-sky-400/15 px-2 py-1 text-[10px] uppercase text-sky-200">Bot · {player.botLevel}</span>
                  {isHost && <button type="button" aria-label={`Remove bot ${player.displayName}`} className="px-1 py-2 text-red-300 hover:text-red-100" onClick={() => onKick(player.id)}>Remove</button>}
                </div>
              );
              const menuOpen = menuPlayerId === player.id && isHost && !player.isHost;
              return <div key={player.id} className="relative">
              <div data-player-row={player.id} aria-expanded={isHost && !player.isHost ? menuOpen : undefined} role={isHost && !player.isHost ? "button" : undefined} tabIndex={isHost && !player.isHost ? 0 : undefined} onClick={() => isHost && !player.isHost && setMenuPlayerId(menuOpen ? undefined : player.id)} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && isHost && !player.isHost) { event.preventDefault(); setMenuPlayerId(menuOpen ? undefined : player.id); } }} className={`relative grid min-h-9 grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2 rounded-button border px-2 ${menuOpen ? "border-uno-accent bg-uno-accent/10" : "border-white/10 bg-black/15"}`}>
                <span className={`grid h-7 w-7 place-items-center rounded-full shrink-0 text-xs font-extrabold text-white ${player.connected ? "" : "grayscale opacity-55"}`}><CharacterFace face={characterFor(player)} /></span>
                <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-xs font-extrabold text-white">{player.displayName}</span>
                <span className="text-[10px] font-extrabold uppercase text-uno-muted">{player.isHost ? "Host" : player.connected ? "Ready" : "Offline"}</span>
              </div>
                {menuOpen ? <div className="absolute right-0 top-[calc(100%+3px)] z-50 grid w-36 gap-1 rounded-button border border-white/15 bg-uno-panel p-1 shadow-panel [@media(max-height:479px)]:[&_button]:py-1" onClick={(event) => event.stopPropagation()}>{player.connected ? <button type="button" className="rounded-lg px-2 py-2 text-left text-xs font-extrabold text-white hover:bg-white/10" onClick={() => { onTransferHost(player.id); setMenuPlayerId(undefined); }}>Make host</button> : null}{confirmKick === player.id ? <button type="button" className="rounded-lg bg-red-500/25 px-2 py-2 text-left text-xs font-extrabold text-red-200" onClick={() => { onKick(player.id); setConfirmKick(undefined); setMenuPlayerId(undefined); }}>Confirm kick</button> : <button type="button" className="rounded-lg px-2 py-2 text-left text-xs font-extrabold text-red-300 hover:bg-red-500/15" onClick={() => setConfirmKick(player.id)}>Kick</button>}</div> : null}
              </div>;
            })}
          </div>
        </section>
        <section hidden={!rulesOpen} className="min-h-0 rounded-panel border border-white/10 bg-black/10 p-2" aria-label="Room rules">
          <div className="grid gap-1.5 text-xs sm:grid-cols-2">
            <RuleRow label="Starting hand" help="Cards dealt to every player." control={<select aria-label="Starting hand size" disabled={!isHost} value={settings.startingHand} onChange={(event) => update("startingHand", Number(event.target.value))} className="rounded-lg bg-white/10 px-2 py-1 font-extrabold text-white"><option className="bg-uno-panel" value={5}>5</option><option className="bg-uno-panel" value={6}>6</option><option className="bg-uno-panel" value={7}>7</option><option className="bg-uno-panel" value={8}>8</option><option className="bg-uno-panel" value={9}>9</option><option className="bg-uno-panel" value={10}>10</option></select>} />
            <RuleRow label="Turn timer" help="Seconds before the turn advances." control={<select aria-label="Turn timer" disabled={!isHost} value={settings.turnSeconds} onChange={(event) => update("turnSeconds", Number(event.target.value) as RoomSettings["turnSeconds"])} className="rounded-lg bg-white/10 px-2 py-1 font-extrabold text-white"><option className="bg-uno-panel" value={0}>Off</option><option className="bg-uno-panel" value={15}>15s</option><option className="bg-uno-panel" value={30}>30s</option><option className="bg-uno-panel" value={45}>45s</option><option className="bg-uno-panel" value={60}>60s</option></select>} />
            <RuleRow label="Stack draw cards" help="Draw Two and Draw Four can build a penalty." control={<input aria-label="Stack draw cards" disabled={!isHost} type="checkbox" checked={settings.stackDrawCards} onChange={(event) => update("stackDrawCards", event.target.checked)} className="h-5 w-5 accent-uno-accent" />} />
            <RuleRow label="UNO penalty" help="Cards drawn when UNO is missed." control={<select aria-label="UNO penalty" disabled={!isHost} value={settings.unoPenaltyCards} onChange={(event) => update("unoPenaltyCards", Number(event.target.value) as 2 | 4)} className="rounded-lg bg-white/10 px-2 py-1 font-extrabold text-white"><option className="bg-uno-panel" value={2}>2 cards</option><option className="bg-uno-panel" value={4}>4 cards</option></select>} />
            <RuleRow label="Draw until playable" help="Keep drawing until a playable card appears." control={<input aria-label="Draw until playable" disabled={!isHost} type="checkbox" checked={settings.drawUntilPlayable} onChange={(event) => update("drawUntilPlayable", event.target.checked)} className="h-5 w-5 accent-uno-accent" />} />
            <RuleRow label="Seven and zero" help="7 swaps a hand; 0 rotates every hand." control={<input aria-label="Seven and zero" disabled={!isHost} type="checkbox" checked={settings.sevenZero} onChange={(event) => update("sevenZero", event.target.checked)} className="h-5 w-5 accent-uno-accent" />} />
          </div>
        </section>
      </div>
      {isHost ? <button type="button" data-layout-role="lobby-footer" disabled={!canStart} onClick={onStart} className="mx-auto min-h-11 w-full max-w-xs rounded-button bg-gradient-to-r from-[#ffd858] to-[#e8ae21] font-extrabold text-[#423100] shadow-lg disabled:cursor-not-allowed disabled:opacity-45">Start game <span aria-hidden="true">→</span></button> : <div className="mx-auto rounded-full border border-white/12 px-4 py-2 text-xs font-extrabold text-white/75">Waiting for {hostName} to start</div>}
    </div>
  );
}

function RuleRow({ label, help, control }: { label: string; help: string; control: React.ReactNode }) {
  return <label className="flex items-center justify-between gap-2 rounded-lg bg-white/[.04] px-2 py-1"><span className="min-w-0"><strong className="block text-xs text-white">{label}</strong><small className="block text-[10px] leading-tight text-uno-muted">{help}</small></span>{control}</label>;
}
