"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useParams, useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import type { Card } from "@uno/game-engine";
import { checkLayout, type LayoutRect } from "@uno/game-engine/layoutGeometry";
import type { GameNotice, PublicRoom, QuickMessage, RoomSettingsPatch } from "@uno/protocol";
import { ActionBar } from "./components/ActionBar";
import { AnimationLayer, type Flight } from "./components/AnimationLayer";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { DiscardPile } from "./components/DiscardPile";
import { DrawPile } from "./components/DrawPile";
import { Hand } from "./components/Hand";
import { LobbyPanel } from "./components/LobbyPanel";
import { OpponentSeat } from "./components/OpponentSeat";
import { PlayerInfo } from "./components/PlayerInfo";
import { QuickMessagePicker } from "./components/QuickMessagePicker";
import { ResultOverlay } from "./components/ResultOverlay";
import { SwapPicker } from "./components/SwapPicker";
import { Toast } from "./components/Toast";
import { TopBar } from "./components/TopBar";
import { WildColorPicker } from "./components/WildColorPicker";
import { useCardDrag } from "./hooks/useCardDrag";
import { useHandLayout } from "./hooks/useHandLayout";
import { useLegalCards } from "./hooks/useLegalCards";
import { useViewport } from "./hooks/useViewport";
import { seatPoint } from "./seatGeometry";
import { getTurnSeconds } from "./timer";

const REALTIME_URL = process.env.NEXT_PUBLIC_REALTIME_URL ?? "http://localhost:4000";
const DEFAULT_SETTINGS = { startingHand: 7, turnSeconds: 30 as const, stackDrawCards: false, unoPenaltyCards: 4 as const, drawUntilPlayable: false, sevenZero: false };

function getGuestId(): string {
  const existing = window.localStorage.getItem("uno-guest-id");
  if (existing) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem("uno-guest-id", created);
  return created;
}

function sortHand(cards: Card[]): Card[] {
  const colorOrder: Record<Card["color"], number> = { red: 0, yellow: 1, green: 2, blue: 3, wild: 4 };
  const kindOrder: Record<Card["kind"], number> = { number: 0, skip: 1, reverse: 2, draw2: 3, wild: 4, wildDraw4: 5 };
  return [...cards].sort((left, right) => colorOrder[left.color] - colorOrder[right.color] || kindOrder[left.kind] - kindOrder[right.kind] || (left.value ?? -1) - (right.value ?? -1) || left.id.localeCompare(right.id));
}

function rectOf(name: string, element: HTMLElement | null): LayoutRect | undefined {
  if (!element) return undefined;
  const rect = element.getBoundingClientRect();
  return { name, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}

function centerOf(selector: string): { x: number; y: number } {
  const rect = document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
}

export default function RoomPage() {
  const params = useParams<{ roomCode: string }>();
  const router = useRouter();
  const code = String(params.roomCode ?? "").toUpperCase();
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [hand, setHand] = useState<Card[]>([]);
  const [presentedHand, setPresentedHand] = useState<Card[]>([]);
  const [presentedCounts, setPresentedCounts] = useState<Record<string, number>>({});
  const [socket, setSocket] = useState<Socket | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pendingWild, setPendingWild] = useState<Card>();
  const [disconnected, setDisconnected] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [hapticsSupported, setHapticsSupported] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundReady, setSoundReady] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [notice, setNotice] = useState<GameNotice>();
  const [penalties, setPenalties] = useState<Record<string, number>>({});
  const [lastHapticSecond, setLastHapticSecond] = useState<number>();
  const [clockOffset, setClockOffset] = useState(0);
  const [dealSignal, setDealSignal] = useState("");
  const [inputLocked, setInputLocked] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [kickCandidate, setKickCandidate] = useState<string>();
  const tableRef = useRef<HTMLElement>(null);
  const handZoneRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const drawPileRef = useRef<HTMLDivElement>(null);
  const discardPileRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<PublicRoom | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const handRef = useRef<Card[]>([]);
  const dealKeyRef = useRef("");
  const flightIdRef = useRef(0);
  const audioRef = useRef<AudioContext | undefined>(undefined);
  const inputLockedRef = useRef(false);
  const guest = useMemo(() => typeof window === "undefined" ? "" : getGuestId(), []);
  const playerName = typeof window === "undefined" ? "" : window.localStorage.getItem(`uno-name:${code}`) ?? "";
  const player = room?.players.find((candidate) => candidate.id === guest);
  const settings = { ...DEFAULT_SETTINGS, ...(room?.settings ?? {}) };
  const isGame = room?.status === "in_game" || room?.status === "finished";
  const isMyTurn = Boolean(room?.game?.currentPlayerId === guest && room.status === "in_game" && !disconnected && !inputLocked);
  const currentPlayer = room?.players.find((candidate) => candidate.id === room.game?.currentPlayerId);
  const topCard = room?.game?.topCard as Card | undefined;
  const sortedHand = useMemo(() => sortHand(presentedHand), [presentedHand]);
  const viewport = useViewport();
  const handLayout = useHandLayout(sortedHand.length, viewport.cardWidth, viewport.phone, viewport.short);
  const legalCardIds = useLegalCards(sortedHand, topCard, room?.game?.currentColor, isMyTurn, settings, room?.game?.pendingDraw);
  const turnSeconds = getTurnSeconds(room?.game?.turnEndsAt, room?.game?.serverTime, now, settings.turnSeconds, clockOffset);
  const myUnoWindow = room?.game?.unoWindow?.playerId === guest ? room.game.unoWindow : undefined;
  const unoWindowSeconds = myUnoWindow ? getTurnSeconds(myUnoWindow.endsAt, room?.game?.serverTime, now, 1, clockOffset) ?? 0 : 0;
  const canCallUno = Boolean(room?.game && ((isMyTurn && sortedHand.length === 2) || sortedHand.length === 1) && !player?.unoCalled && !disconnected && !inputLocked);
  const noMoves = isMyTurn && sortedHand.length > 0 && legalCardIds.size === 0;
  const unoLabel = player?.unoCalled ? "Called" : myUnoWindow ? `UNO! ${unoWindowSeconds}s` : "Call UNO";
  const orderedPlayers = room ? [player, ...room.players.filter((candidate) => candidate.id !== guest)].filter((candidate): candidate is PublicRoom["players"][number] => Boolean(candidate)) : [];

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }, []);

  const vibrate = useCallback((duration: number) => {
    if (hapticsSupported && hapticsEnabled) navigator.vibrate(duration);
  }, [hapticsEnabled, hapticsSupported]);

  const tone = useCallback((kind: "play" | "draw" | "turn" | "uno" | "penalty") => {
    if (!soundEnabled || !soundReady || typeof window === "undefined") return;
    const AudioContextCtor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    const context = audioRef.current ?? new AudioContextCtor();
    audioRef.current = context;
    const frequencies = { play: 420, draw: 280, turn: 620, uno: 760, penalty: 180 };
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequencies[kind];
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.12);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.13);
  }, [soundEnabled, soundReady]);

  const addFlight = useCallback((flight: Omit<Flight, "id">) => {
    const id = `flight-${flightIdRef.current++}`;
    setFlights((current) => [...current, { ...flight, id }]);
  }, []);

  const emitWithRoom = useCallback((event: string, payload?: unknown) => {
    const activeSocket = socketRef.current ?? socket;
    if (!activeSocket) return;
    const callback = (result: { ok: boolean; room?: PublicRoom; message?: string }) => {
      if (!result.ok) {
        const message = result.message ?? "That action could not be completed.";
        setError(message);
        showToast(message);
      } else if (result.room) {
        if (!roomRef.current?.game && result.room.game) setDealSignal(`${result.room.code}:${result.room.game.version}`);
        setRoom(result.room);
        roomRef.current = result.room;
        setError("");
      }
    };
    if (payload === undefined) activeSocket.emit(event, callback);
    else activeSocket.emit(event, payload, callback);
  }, [showToast, socket]);

  useEffect(() => {
    setHapticsSupported(typeof navigator !== "undefined" && typeof navigator.vibrate === "function");
    const storedHaptics = window.localStorage.getItem("uno-haptics-enabled");
    const storedSound = window.localStorage.getItem("uno-sound-enabled");
    if (storedHaptics !== null) setHapticsEnabled(storedHaptics !== "false");
    if (storedSound !== null) setSoundEnabled(storedSound !== "false");
    const unlockSound = () => setSoundReady(true);
    window.addEventListener("pointerdown", unlockSound, { once: true });
    window.addEventListener("keydown", unlockSound, { once: true });
    return () => { window.removeEventListener("pointerdown", unlockSound); window.removeEventListener("keydown", unlockSound); };
  }, []);

  useEffect(() => {
    if (!playerName) { router.replace("/"); return; }
    const nextSocket = io(REALTIME_URL, { auth: { guestId: guest } });
    socketRef.current = nextSocket;
    setSocket(nextSocket);
    nextSocket.on("connect", () => { setDisconnected(false); setRecovered(true); window.setTimeout(() => setRecovered(false), 1800); });
    nextSocket.on("disconnect", () => setDisconnected(true));
    nextSocket.on("room:kicked", (payload: { roomCode?: string; reason?: string }) => { window.localStorage.setItem("uno-kicked-message", payload.reason ?? "You were kicked from the room."); router.replace("/"); });
    nextSocket.on("room:state", (nextRoom: PublicRoom) => {
      const previous = roomRef.current;
      roomRef.current = nextRoom;
      setRoom(nextRoom);
      if (nextRoom.game?.serverTime !== undefined) setClockOffset(nextRoom.game.serverTime - Date.now());
      if (!previous?.game && nextRoom.game) setDealSignal(`${nextRoom.code}:${nextRoom.game.version}`);
      if (previous?.game && nextRoom.game && JSON.stringify(previous.game.topCard) !== JSON.stringify(nextRoom.game.topCard)) {
        window.setTimeout(() => addFlight({ card: nextRoom.game?.topCard as Card, from: centerOf(`[data-seat-id="${previous.game?.currentPlayerId}"]`), to: centerOf("[data-layout-role='discard-pile']"), duration: 200 }), 20);
        tone("play");
      }
      if (previous?.game?.currentPlayerId !== nextRoom.game?.currentPlayerId && nextRoom.game?.currentPlayerId === guest) { vibrate(90); tone("turn"); }
      for (const nextPlayer of nextRoom.players) {
        const previousCount = previous?.players.find((candidate) => candidate.id === nextPlayer.id)?.cardCount ?? nextPlayer.cardCount;
        if (nextPlayer.cardCount > previousCount && nextPlayer.id !== guest) {
          window.setTimeout(() => addFlight({ from: centerOf("[data-layout-role='draw-pile']"), to: centerOf(`[data-seat-id="${nextPlayer.id}"]`), duration: 300 }), 0);
        }
      }
    });
    nextSocket.on("player:hand", (nextHand: Card[]) => {
      const previousHand = handRef.current;
      handRef.current = nextHand;
      setHand(nextHand);
      if (!inputLockedRef.current && dealKeyRef.current) {
        if (nextHand.length > previousHand.length) { tone("draw"); window.setTimeout(() => addFlight({ card: nextHand[nextHand.length - 1], from: centerOf("[data-layout-role='draw-pile']"), to: centerOf("[data-card-probe]"), duration: 300 }), 0); }
        setPresentedHand(nextHand);
      }
    });
    nextSocket.on("game:notice", (nextNotice: GameNotice) => {
      setNotice(nextNotice);
      showToast(nextNotice.text);
      window.setTimeout(() => setNotice((current) => current?.id === nextNotice.id ? undefined : current), 2200);
      if (nextNotice.type === "draw_penalty" || nextNotice.type === "uno_penalty") {
        setPenalties((current) => ({ ...current, [nextNotice.playerId]: nextNotice.amount ?? 0 }));
        window.setTimeout(() => setPenalties((current) => ({ ...current, [nextNotice.playerId]: 0 })), 2200);
        if (nextNotice.playerId === guest) { vibrate(120); tone("penalty"); }
      }
      if (nextNotice.type === "uno_called") tone("uno");
    });
    nextSocket.on("connect_error", () => setError("Realtime server is unavailable."));
    nextSocket.emit("room:join", { roomCode: code, displayName: playerName }, (result: { ok: boolean; room?: PublicRoom; message?: string }) => {
      if (!result.ok || !result.room) { setError(result.message ?? "Unable to recover this room."); return; }
      roomRef.current = result.room;
      setRoom(result.room);
      if (result.room.game?.serverTime !== undefined) setClockOffset(result.room.game.serverTime - Date.now());
      setError("");
    });
    return () => { socketRef.current = null; nextSocket.disconnect(); };
  }, [addFlight, code, guest, playerName, router, showToast, tone, vibrate]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isMyTurn || turnSeconds !== 5 || lastHapticSecond === 5) return;
    setLastHapticSecond(5);
    vibrate(70);
  }, [isMyTurn, lastHapticSecond, turnSeconds, vibrate]);

  useEffect(() => { if (turnSeconds !== 5) setLastHapticSecond(undefined); }, [turnSeconds]);

  useEffect(() => {
    if (!dealSignal || !room?.game || !hand.length || dealKeyRef.current === dealSignal) return;
    dealKeyRef.current = dealSignal;
    const skip = document.visibilityState === "hidden" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const players = room.players;
    const handSize = settings.startingHand;
    const total = Math.max(1, players.length * handSize);
    const stagger = 1600 / total;
    const draw = centerOf("[data-layout-role='draw-pile']");
    setPresentedHand([]);
    setPresentedCounts(Object.fromEntries(players.map((candidate) => [candidate.id, 0])));
    inputLockedRef.current = true;
    setInputLocked(true);
    if (skip) {
      setPresentedHand(handRef.current);
      setPresentedCounts(Object.fromEntries(players.map((candidate) => [candidate.id, candidate.cardCount])));
      inputLockedRef.current = false;
      setInputLocked(false);
      return;
    }
    const timers: number[] = [];
    for (let cardIndex = 0; cardIndex < handSize; cardIndex += 1) {
      for (let playerIndex = 0; playerIndex < players.length; playerIndex += 1) {
        const delay = (cardIndex * players.length + playerIndex + 1) * stagger;
        const target = players[playerIndex]!;
        timers.push(window.setTimeout(() => {
          setPresentedCounts((current) => ({ ...current, [target.id]: (current[target.id] ?? 0) + 1 }));
          if (target.id === guest) {
            const nextCard = handRef.current[cardIndex];
            if (nextCard) setPresentedHand((current) => [...current, nextCard]);
          }
          addFlight({ card: target.id === guest ? handRef.current[cardIndex] : undefined, from: draw, to: centerOf(target.id === guest ? "[data-card-probe]" : `[data-seat-id="${target.id}"]`), duration: 280 });
        }, delay));
      }
    }
    timers.push(window.setTimeout(() => { setPresentedHand(handRef.current); setPresentedCounts(Object.fromEntries(players.map((candidate) => [candidate.id, candidate.cardCount]))); inputLockedRef.current = false; setInputLocked(false); }, 1700));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [addFlight, dealSignal, guest, hand.length, room, settings.startingHand]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const check = () => {
      const drawMeasure = drawPileRef.current?.querySelector<HTMLElement>("[data-card-top]") ?? null;
      const rects = [rectOf("top-bar", document.querySelector<HTMLElement>("[data-layout-role='top-bar']")), rectOf("hand-zone", handZoneRef.current), ...Array.from(tableRef.current?.querySelectorAll<HTMLElement>("[data-seat-id]") ?? []).map((element, index) => rectOf(`seat-${index}`, element))].filter((rect): rect is LayoutRect => Boolean(rect));
      const report = checkLayout(rects, innerWidth, innerHeight, document.scrollingElement?.scrollHeight ?? 0);
      document.documentElement.dataset.layoutIssues = JSON.stringify(report);
      const handRect = document.querySelector<HTMLElement>("[data-card-probe]")?.getBoundingClientRect();
      const drawElements = drawPileRef.current ? Array.from(drawPileRef.current.querySelectorAll<HTMLElement>("[data-card-back]")) : [];
      const drawElement = drawElements[drawElements.length - 1];
      const pileRect = drawElement?.getBoundingClientRect();
      const discardRect = discardPileRef.current?.querySelector<HTMLElement>("[data-card-surface]")?.getBoundingClientRect();
      document.documentElement.dataset.cardSizes = JSON.stringify({ hand: handRect ? { width: handRect.width, height: handRect.height } : null, draw: pileRect ? { width: pileRect.width, height: pileRect.height, cssWidth: drawElement ? getComputedStyle(drawElement).width : null, variable: drawElement ? getComputedStyle(drawElement).getPropertyValue("--card-width") : null } : null, discard: discardRect ? { width: discardRect.width, height: discardRect.height } : null });
      if (report.overlaps.length || report.outside.length || report.scroll) console.warn("UNO layout checker", report);
    };
    const observer = new ResizeObserver(check);
    if (tableRef.current) observer.observe(tableRef.current);
    check();
    window.addEventListener("resize", check);
    return () => { observer.disconnect(); window.removeEventListener("resize", check); };
  }, [room, presentedHand.length, flights]);

  const playCard = useCallback((card: Card) => {
    if (card.color === "wild") { setPendingWild(card); return; }
    tone("play");
    emitWithRoom("game:play", { cardId: card.id });
  }, [emitWithRoom, tone]);
  const drag = useCardDrag({ hand: sortedHand, legalCardIds, isMyTurn, onPlay: playCard, onIllegalTap: (card) => { vibrate(40); showToast(`${card.color === "wild" ? "Wild" : card.color} ${card.value ?? card.kind} cannot be played here.`); }, onLockedTap: () => showToast(`Waiting for ${currentPlayer?.displayName ?? "the current player"}.`) });

  const copyInvite = async () => { await navigator.clipboard?.writeText(`${window.location.origin}/room/${room?.code ?? code}`); showToast("Invite link copied."); };
  const confirmKick = () => { if (kickCandidate) { emitWithRoom("room:kick", { targetPlayerId: kickCandidate }); setKickCandidate(undefined); } };
  const seatKick = (playerId: string) => setKickCandidate(playerId);

  if (!room) return <main className="fixed inset-0 grid place-items-center overflow-hidden bg-uno-background p-4 text-uno-text"><div className="rounded-panel border border-white/15 bg-uno-panel p-6 text-center shadow-panel"><p>{error || "Joining room…"}</p><button type="button" onClick={() => router.push("/")} className="min-h-11 rounded-button bg-uno-blue px-4 font-extrabold text-white">Back to home</button></div></main>;

  const renderSeat = (seatPlayer: PublicRoom["players"][number], index: number) => {
    const compact = viewport.phone;
    const point = seatPoint(index, orderedPlayers.length, compact);
    return <OpponentSeat key={seatPlayer.id} player={{ ...seatPlayer, cardCount: inputLocked ? presentedCounts[seatPlayer.id] ?? 0 : seatPlayer.cardCount }} compact={compact} isTurn={room.game?.currentPlayerId === seatPlayer.id} timerSeconds={room.game?.currentPlayerId === seatPlayer.id ? turnSeconds : undefined} unoWindowOpen={room.game?.unoWindow?.playerId === seatPlayer.id} unoBubble={Boolean(seatPlayer.unoCalled && notice?.type === "uno_called" && notice.playerId === seatPlayer.id)} penaltyAmount={penalties[seatPlayer.id]} seatStyle={{ left: `${point.x}%`, top: `${point.y}%` }} canManage={Boolean(player?.isHost && seatPlayer.id !== guest && isGame)} onKick={seatKick} />;
  };

  return <main data-screen={isGame ? "game" : "lobby"} data-players={room.players.length} data-hand-size={presentedHand.length} data-current-player={room.game?.currentPlayerId ?? ""} data-animation-phase={inputLocked ? "dealing" : "ready"} className="fixed inset-0 grid min-h-0 grid-rows-[44px_minmax(0,1fr)] gap-2 overflow-hidden bg-uno-background p-2 text-uno-text">
    <TopBar room={room} onLeave={() => router.push("/")} hapticsSupported={hapticsSupported} hapticsEnabled={hapticsEnabled} onToggleHaptics={() => { const next = !hapticsEnabled; setHapticsEnabled(next); window.localStorage.setItem("uno-haptics-enabled", String(next)); }} soundEnabled={soundEnabled} onToggleSound={() => { const next = !soundEnabled; setSoundEnabled(next); window.localStorage.setItem("uno-sound-enabled", String(next)); }} onCopyInvite={copyInvite} />
    <ConnectionBanner disconnected={disconnected} recovered={recovered} />
    {room.status === "open" ? <section className="grid min-h-0 place-items-center overflow-hidden"><LobbyPanel room={room} isHost={player?.isHost ?? false} onStart={() => emitWithRoom("room:start")} onTransferHost={(playerId) => emitWithRoom("room:transfer-host", { playerId })} onKick={(playerId) => emitWithRoom("room:kick", { targetPlayerId: playerId })} onSettings={(patch) => emitWithRoom("room:settings", patch)} onCopy={copyInvite} /></section> : <section ref={tableRef} data-layout-role="table" className="grid min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,calc(var(--card-height)+34px))_44px] gap-1 overflow-hidden">
      <div style={{ "--card-width": `${handLayout.rowLayouts[0]?.cardWidth ?? viewport.cardWidth}px`, "--card-height": `${(handLayout.rowLayouts[0]?.cardWidth ?? viewport.cardWidth) * 1.47}px` } as CSSProperties} className="relative min-h-0 overflow-hidden rounded-panel border border-white/10 bg-[radial-gradient(circle_at_50%_45%,rgb(255_255_255_/_4%),transparent_42%),repeating-linear-gradient(115deg,rgb(255_255_255_/_2%)_0_1px,transparent_1px_5px),radial-gradient(circle_at_50%_50%,#35454b,#27343a_64%,#1c292e)] shadow-[inset_0_0_40px_rgb(0_0_0_/_25%)]">
        {orderedPlayers.slice(1).map((seatPlayer, index) => renderSeat(seatPlayer, index + 1))}
        <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3"><div className="flex items-center gap-5 sm:gap-10"><DrawPile cardWidth={handLayout.rowLayouts[0]?.cardWidth ?? viewport.cardWidth} disabled={!isMyTurn || inputLocked} pulse={noMoves} pileRef={drawPileRef} onDraw={() => { tone("draw"); emitWithRoom("game:draw"); }} /><DiscardPile cardWidth={handLayout.rowLayouts[0]?.cardWidth ?? viewport.cardWidth} topCard={topCard} currentColor={room.game?.currentColor} pendingDraw={room.game?.pendingDraw} targetRef={drag.dropTargetRef} pileRef={discardPileRef} active={drag.isDropActive || Boolean(drag.selectedCardId)} onClick={drag.dropSelectedCard} /></div><div ref={statusRef} data-layout-role="status-line" className={`flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-xs font-extrabold ${turnSeconds !== undefined && turnSeconds < 5 ? "text-red-300" : turnSeconds !== undefined && turnSeconds < 10 ? "text-uno-accent" : "text-white/85"}`}><strong>{isMyTurn ? "Your turn" : `Waiting for ${currentPlayer?.displayName ?? "player"}`}</strong>{turnSeconds !== undefined ? <span data-testid="turn-countdown">{turnSeconds}s</span> : null}<span className="text-white/55">{room.game?.direction === 1 ? "↻" : "↺"}</span></div></div>
        {player ? <div data-seat-id={guest} data-layout-role="my-seat" data-presented-count={inputLocked ? presentedCounts[guest] ?? 0 : presentedHand.length} className="absolute z-30 -translate-x-1/2 -translate-y-1/2" style={{ left: `${seatPoint(0, orderedPlayers.length, viewport.phone).x}%`, top: `${seatPoint(0, orderedPlayers.length, viewport.phone).y}%` }}><PlayerInfo name={playerName} cardCount={inputLocked ? presentedCounts[guest] ?? 0 : presentedHand.length} isMyTurn={isMyTurn} timerSeconds={isMyTurn ? turnSeconds : undefined} reaction={player.reaction} unoBubble={Boolean(player.unoCalled && notice?.type === "uno_called" && notice.playerId === guest)} onChat={() => setMessageOpen((value) => !value)} />{messageOpen ? <QuickMessagePicker onChoose={(message: QuickMessage) => { emitWithRoom("player:reaction", { messageId: message }); setMessageOpen(false); }} /> : null}</div> : null}
      </div>
      <section ref={handZoneRef} data-layout-role="hand-section" className="relative z-30 min-h-0 w-full"><Hand cards={sortedHand} layout={handLayout} drag={drag} legalCardIds={legalCardIds} isMyTurn={isMyTurn} /></section>
      <section data-layout-role="action-section" className="relative z-30 flex items-center"><ActionBar isMyTurn={isMyTurn} hasNoMoves={noMoves} drewThisTurn={Boolean(room.game?.drewThisTurn && isMyTurn)} canCallUno={canCallUno} unoLabel={unoLabel} disabled={inputLocked} onDraw={() => emitWithRoom(room.game?.drewThisTurn && isMyTurn ? "game:pass" : "game:draw")} onCallUno={() => emitWithRoom("game:call-uno", { targetPlayerId: guest })} /></section>
    </section>}
    <AnimationLayer flights={flights} onFlightDone={(id) => setFlights((current) => current.filter((flight) => flight.id !== id))} />
    <div className="sr-only" aria-live="polite">{isMyTurn ? "Your turn" : `Waiting for ${currentPlayer?.displayName ?? "the current player"}`}{error ? ` ${error}` : ""}</div>
    <Toast message={toast} />
    {room.game?.winnerId ? <ResultOverlay winner={room.players.find((candidate) => candidate.id === room.game?.winnerId)?.displayName ?? "Player"} didWin={room.game.winnerId === guest} onHome={() => router.push("/")} /> : null}
    {pendingWild ? <WildColorPicker card={pendingWild} onCancel={() => setPendingWild(undefined)} onChoose={(chosenColor) => { setPendingWild(undefined); emitWithRoom("game:play", { cardId: pendingWild.id, chosenColor }); }} /> : null}
    {room.game?.pendingSwapPlayerId === guest ? <SwapPicker players={room.players.filter((candidate) => candidate.id !== guest)} onChoose={(targetPlayerId) => emitWithRoom("game:swap", { targetPlayerId })} /> : null}
    {kickCandidate ? <div role="dialog" aria-label="Confirm kick" className="fixed inset-0 z-[210] grid place-items-center bg-black/60 p-4"><div className="grid w-full max-w-xs gap-3 rounded-panel bg-uno-panel p-5 text-center shadow-panel"><h2 className="m-0 text-lg font-extrabold">Kick {room.players.find((candidate) => candidate.id === kickCandidate)?.displayName ?? "player"}?</h2><p className="m-0 text-sm text-uno-muted">They cannot rejoin this room.</p><div className="grid grid-cols-2 gap-2"><button type="button" className="min-h-10 rounded-button bg-white/10 font-extrabold text-white" onClick={() => setKickCandidate(undefined)}>Cancel</button><button type="button" className="min-h-10 rounded-button bg-red-600 font-extrabold text-white" onClick={confirmKick}>Kick</button></div></div></div> : null}
  </main>;
}
