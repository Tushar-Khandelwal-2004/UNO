"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useParams, useRouter } from "next/navigation";
import { readCharacter, rememberCharacter } from "../../saved-character";
import { connectRealtime, getRealtimeCredential, realtimePlayerId, type RealtimeSocket } from "../../realtime-client";
import type { Card } from "@uno/game-engine";
import { checkLayout, type LayoutRect } from "@uno/game-engine/layoutGeometry";
import { normalizeRoomCode, type GameNotice, type PublicRoom, type ChatMessage, type RoomSettingsPatch } from "@uno/protocol";
import { ActionBar } from "./components/ActionBar";
import { AnimationLayer, type Flight } from "./components/AnimationLayer";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { DiscardPile } from "./components/DiscardPile";
import { DrawPile } from "./components/DrawPile";
import { Hand } from "./components/Hand";
import { sendInvite } from "./invite";
import { LobbyPanel } from "./components/LobbyPanel";
import { OpponentSeat } from "./components/OpponentSeat";
import { PlayerInfo } from "./components/PlayerInfo";
import { TableChat } from "./components/TableChat";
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

const DEFAULT_SETTINGS = { startingHand: 7, turnSeconds: 30 as const, stackDrawCards: false, unoPenaltyCards: 4 as const, drawUntilPlayable: false, sevenZero: false };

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

function seatCenter(id: string) {
  return centerOf(`[data-seat-id="${CSS.escape(id)}"]`);
}

export default function RoomPage() {
  const params = useParams<{ roomCode: string }>();
  const router = useRouter();
  const code = normalizeRoomCode(params.roomCode);
  const [showResult, setShowResult] = useState(false);
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [hand, setHand] = useState<Card[]>([]);
  const [presentedHand, setPresentedHand] = useState<Card[]>([]);
  const [presentedCounts, setPresentedCounts] = useState<Record<string, number>>({});
  const [socket, setSocket] = useState<RealtimeSocket | null>(null);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<{ message: string }[]>([]);
  const toast = toasts[0];
  const [pendingWild, setPendingWild] = useState<Card>();
  const [disconnected, setDisconnected] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [hapticsSupported, setHapticsSupported] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundReady, setSoundReady] = useState(false);
  const [messages, setMessages] = useState<(ChatMessage & { id: number })[]>([]);
  const [messageOpen, setMessageOpen] = useState(false);
  const [unoBubbles, setUnoBubbles] = useState<Record<string, number | undefined>>({});
  const [penalties, setPenalties] = useState<Record<string, GameNotice | undefined>>({});
  const [lastHapticSecond, setLastHapticSecond] = useState<number>();
  const [clockOffset, setClockOffset] = useState(0);
  const [dealSignal, setDealSignal] = useState("");
  const [inputLocked, setInputLocked] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [pendingLandings, setPendingLandings] = useState<Record<string, number>>({});
  const [flyingDiscardId, setFlyingDiscardId] = useState<string>();
  const [kickCandidate, setKickCandidate] = useState<string>();
  const tableRef = useRef<HTMLElement>(null);
  const handZoneRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const drawPileRef = useRef<HTMLDivElement>(null);
  const discardPileRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<PublicRoom | null>(null);
  const socketRef = useRef<RealtimeSocket | null>(null);
  const handRef = useRef<Card[]>([]);
  const dealKeyRef = useRef("");
  const flightIdRef = useRef(0);
  const audioRef = useRef<AudioContext | undefined>(undefined);
  const inputLockedRef = useRef(false);
  const playedCardOrigin = useRef<{ id: string; x: number; y: number } | undefined>(undefined);
  const [identity, setIdentity] = useState<{ code: string; playerId: string; credential: string }>();
  const guest = identity?.code === code ? identity.playerId : "";
  const credential = identity?.code === code ? identity.credential : "";
  const playerName = typeof window === "undefined" ? "" : window.localStorage.getItem(`uno-name:${code}`) ?? "";
  const player = room?.players.find((candidate) => candidate.id === guest);
  const settings = { ...DEFAULT_SETTINGS, ...(room?.settings ?? {}) };
  const isGame = room?.status === "in_game" || room?.status === "finished";
  const isMyTurn = Boolean(room?.game?.currentPlayerId === guest && room.status === "in_game" && !disconnected && !inputLocked);
  const currentPlayer = room?.players.find((candidate) => candidate.id === room.game?.currentPlayerId);
  const topCard = room?.game?.topCard as Card | undefined;
  const canDraw = isMyTurn && !room?.game?.pendingSwapPlayerId && !pendingLandings[guest];
  const sortedHand = useMemo(() => sortHand(presentedHand), [presentedHand]);
  const viewport = useViewport();
  const handLayout = useHandLayout(sortedHand.length, viewport.cardWidth, viewport.short, isGame);
  const cardWidth = handLayout.rowLayouts[0]?.cardWidth ?? viewport.cardWidth;
  const flightWidth = useRef(cardWidth);
  useEffect(() => { flightWidth.current = cardWidth; }, [cardWidth]);
  // The server sends our private hand in draw order. The displayed hand is sorted.
  const playableHand = room?.game?.drewThisTurn
    ? (hand.length === player?.cardCount ? hand.slice(-1) : [])
    : sortedHand;
  const legalCardIds = useLegalCards(playableHand, topCard, room?.game?.currentColor, canDraw, settings, room?.game?.pendingDraw);
  const turnSeconds = getTurnSeconds(room?.game?.turnEndsAt, room?.game?.serverTime, now, currentPlayer?.connected === false && !currentPlayer.botLevel ? 10 : settings.turnSeconds, clockOffset);
  const [unoPending, setUnoPending] = useState(false);
  const missedId = room?.game?.unoMissed?.playerId;
  // Keep the player's own UNO call available while opponents wait for the Wild to land.
  const revealingWild = topCard?.color === "wild" && flyingDiscardId === topCard.id;
  const missedPlayer = revealingWild && missedId !== guest
    ? undefined
    : room?.players.find(candidate => candidate.id === missedId);
  const unoTarget = missedPlayer?.id ?? guest;
  const unoMode = missedPlayer ? missedPlayer.id === guest ? "urgent" : "catch" : "normal";
  const canCallUno = room?.status === "in_game" && !disconnected && !inputLocked && !unoPending && (
    Boolean(missedPlayer) || Boolean(player && !player.unoCalled && (player.cardCount === 1 || (isMyTurn && player.cardCount === 2)))
  );
  const noMoves = isMyTurn && sortedHand.length > 0 && legalCardIds.size === 0;
  const ownIndex = room?.players.findIndex((candidate) => candidate.id === guest) ?? -1;
  const orderedPlayers = room ? [...room.players.slice(Math.max(0, ownIndex)), ...room.players.slice(0, Math.max(0, ownIndex))] : [];

  const showToast = useCallback((message: string) => {
    setToasts((queue) => [...queue, { message }]);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToasts((queue) => queue[0] === toast ? queue.slice(1) : queue);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const feedback = useRef({ tone, vibrate });
  useEffect(() => { feedback.current = { tone, vibrate }; }, [tone, vibrate]);

  const addFlight = useCallback((flight: Omit<Flight, "id" | "width">) => {
    const id = `flight-${flightIdRef.current++}`;
    setFlights((current) => [...current, { ...flight, id, width: flightWidth.current }]);
  }, []);
  const finishFlight = useCallback((id: string) => setFlights((current) => current.filter((flight) => flight.id !== id)), []);

  const emitWithRoom = useCallback((event: string, payload?: unknown, onSuccess?: () => void) => {
    const activeSocket = socketRef.current ?? socket;
    if (!activeSocket) return;
    const callback = (result: { ok: boolean; room?: PublicRoom; message?: string }) => {
      if (!result.ok) {
        const message = result.message ?? "That action could not be completed.";
        setError(message);
        showToast(message);
      } else {
        setError("");
        onSuccess?.();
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
    const unlockSound = () => {
      const Audio = window.AudioContext;
      if (!Audio) return;
      audioRef.current ??= new Audio();
      void audioRef.current.resume();
      setSoundReady(true);
    };
    window.addEventListener("pointerdown", unlockSound, { once: true });
    window.addEventListener("keydown", unlockSound, { once: true });
    return () => { window.removeEventListener("pointerdown", unlockSound); window.removeEventListener("keydown", unlockSound); };
  }, []);

  useEffect(() => {
    let active = true;
    const guestId = getRealtimeCredential(code);
    void realtimePlayerId(guestId, code).then((playerId) => {
      if (active) setIdentity({ code, playerId, credential: guestId });
    }).catch(() => {
      if (active) setError("Unable to identify this browser.");
    });
    return () => { active = false; };
  }, [code]);

  useEffect(() => {
    if (!playerName) {
      router.replace(`/?${new URLSearchParams({ room: code })}`);
      return;
    }
    if (!credential) return;
    const nextSocket = connectRealtime(credential, code, false);
    socketRef.current = nextSocket;
    setSocket(nextSocket);
    let reconnecting = false;
    const roundTimers = new Set<number>();
    const scheduleRoundTask = (task: () => void, delay: number) => {
      const timer = window.setTimeout(() => {
        roundTimers.delete(timer);
        task();
      }, delay);
      roundTimers.add(timer);
    };
    const clearRoundTasks = () => {
      for (const timer of roundTimers) window.clearTimeout(timer);
      roundTimers.clear();
    };
    const updateRoom = (nextRoom: PublicRoom) => {
      if (nextRoom.status === "open" && roomRef.current?.game) {
        setShowResult(Boolean(nextRoom.lastWinner));
        clearRoundTasks();
        handRef.current = [];
        dealKeyRef.current = "";
        inputLockedRef.current = false;
        playedCardOrigin.current = undefined;
        setHand([]);
        setPresentedHand([]);
        setPresentedCounts({});
        setDealSignal("");
        setInputLocked(false);
        setFlights([]);
        setPendingLandings({});
        setFlyingDiscardId(undefined);
        setPendingWild(undefined);
        setKickCandidate(undefined);
        setMessageOpen(false);
        setMessages([]);
        setPenalties({});
        setToasts([]);
        setUnoBubbles({});
      }
      if (nextRoom.game) setShowResult(false);
      roomRef.current = nextRoom;
      setRoom(nextRoom);
    };
    nextSocket.on("connect", () => {
      nextSocket.emit("room:join", { roomCode: code, displayName: playerName, character: readCharacter() }, (result: { ok: boolean; room?: PublicRoom; message?: string }) => {
        if (!result.ok || !result.room) { setError(result.message ?? "Unable to recover this room."); return; }
        updateRoom(result.room);
        const receivedAt = Date.now();
        setNow(receivedAt);
        if (result.room.game?.serverTime !== undefined) setClockOffset(result.room.game.serverTime - receivedAt);
        setError("");
        setDisconnected(false);
        if (reconnecting) {
          reconnecting = false;
          setRecovered(true);
          window.setTimeout(() => setRecovered(false), 1800);
        }
      });
    });
    nextSocket.on("disconnect", () => { reconnecting = true; setDisconnected(true); });
    nextSocket.on("room:kicked", (payload: { roomCode?: string; reason?: string }) => { window.localStorage.setItem("uno-kicked-message", payload.reason ?? "You were kicked from the room."); router.replace("/"); });
    nextSocket.on("room:state", (nextRoom: PublicRoom) => {
      const previous = roomRef.current;
      const missed = nextRoom.game?.unoMissed;
      const previousMissed = previous?.game?.unoMissed;
      if (missed && missed.playerId !== guest && (missed.playerId !== previousMissed?.playerId || missed.openedAt !== previousMissed.openedAt)) {
        feedback.current.vibrate(45);
      }
      updateRoom(nextRoom);
      const receivedAt = Date.now();
      setNow(receivedAt);
      if (nextRoom.game?.serverTime !== undefined) setClockOffset(nextRoom.game.serverTime - receivedAt);
      if (previous?.status === "open" && nextRoom.game) {
        inputLockedRef.current = true;
        setInputLocked(true);
        setPresentedCounts({});
        setPresentedHand([]);
        setDealSignal(`${nextRoom.code}:${nextRoom.game.version}`);
      }
      const nextTop = nextRoom.game?.topCard as Card | undefined;
      const previousTop = previous?.game?.topCard as Card | undefined;
      if (previous?.game && nextTop && JSON.stringify(nextTop) !== JSON.stringify(previousTop)) {
        const ownPlay = playedCardOrigin.current?.id === nextTop.id;
        const from = ownPlay ? playedCardOrigin.current! : seatCenter(previous.game.currentPlayerId ?? "");
        setFlyingDiscardId(nextTop.id);
        addFlight({ card: nextTop, from, to: centerOf("[data-layout-role='discard-pile']"), duration: ownPlay ? 250 : 200, flip: !ownPlay,
          onLand: () => setFlyingDiscardId((id) => id === nextTop.id ? undefined : id),
        });
        playedCardOrigin.current = undefined;
        feedback.current.tone("play");
      }
      if (previous?.game?.currentPlayerId !== nextRoom.game?.currentPlayerId && nextRoom.game?.currentPlayerId === guest) { feedback.current.vibrate(90); feedback.current.tone("turn"); }
      for (const nextPlayer of nextRoom.players) {
        const previousCount = previous?.players.find((candidate) => candidate.id === nextPlayer.id)?.cardCount ?? nextPlayer.cardCount;
        const increase = nextPlayer.cardCount - previousCount;
        if (increase > 0 && nextPlayer.id === guest && previous?.game?.currentPlayerId === guest && previous.game.pendingDraw && !nextRoom.game?.pendingDraw) {
          feedback.current.vibrate(120);
          feedback.current.tone("penalty");
        }
        if (previous?.game && nextRoom.game && !previous.game.pendingSwapPlayerId && increase > 0 && nextPlayer.id !== guest) {
          setPendingLandings((current) => ({ ...current, [nextPlayer.id]: (current[nextPlayer.id] ?? 0) + increase }));
          for (let index = 0; index < increase; index += 1) {
            scheduleRoundTask(() => addFlight({
              from: centerOf("[data-layout-role='draw-pile']"),
              to: seatCenter(nextPlayer.id),
              duration: 300,
              onLand: () => setPendingLandings((current) => ({ ...current, [nextPlayer.id]: Math.max(0, (current[nextPlayer.id] ?? 0) - 1) })),
            }), index * 120);
          }
        }
      }
    });
    nextSocket.on("player:hand", (nextHand: Card[]) => {
      const previousHand = handRef.current;
      handRef.current = nextHand;
      setHand(nextHand);
      if (inputLockedRef.current || !roomRef.current?.game) return;
      const knownIds = new Set(previousHand.map((card) => card.id));
      const added = nextHand.filter((card) => !knownIds.has(card.id));
      if (!previousHand.length || added.length !== nextHand.length - previousHand.length || !added.length) {
        const nextIds = new Set(nextHand.map((card) => card.id));
        setPresentedHand(added.length ? nextHand : (current) => current.filter((card) => nextIds.has(card.id)));
        return;
      }
      feedback.current.tone("draw");
      setPendingLandings((current) => ({ ...current, [guest]: (current[guest] ?? 0) + added.length }));
      added.forEach((card, index) => scheduleRoundTask(() => addFlight({
        card,
        from: centerOf("[data-layout-role='draw-pile']"),
        to: centerOf("[data-layout-role='hand-section']"),
        duration: 300,
        onLand: () => {
          if (handRef.current.some((entry) => entry.id === card.id)) {
            setPresentedHand((current) => current.some((entry) => entry.id === card.id) ? current : [...current, card]);
          }
          setPendingLandings((current) => ({ ...current, [guest]: Math.max(0, (current[guest] ?? 0) - 1) }));
        },
      }), index * 120));
    });
    nextSocket.on("chat:message", (message: ChatMessage) => {
      setMessages(previous => [
        ...previous.slice(-49),
        { ...message, id: (previous.at(-1)?.id ?? 0) + 1 },
      ]);
    });
    nextSocket.on("game:notice", (nextNotice: GameNotice) => {
      showToast(nextNotice.text);
      if (nextNotice.type === "draw_penalty" || nextNotice.type === "uno_penalty") {
        setPenalties((current) => ({ ...current, [nextNotice.playerId]: nextNotice }));
        scheduleRoundTask(() => setPenalties((current) => current[nextNotice.playerId] === nextNotice ? { ...current, [nextNotice.playerId]: undefined } : current), 2200);
        if (nextNotice.playerId === guest) { feedback.current.vibrate(120); feedback.current.tone("penalty"); }
      }
      if (nextNotice.type === "uno_called") {
        const { playerId, id } = nextNotice;
        setUnoBubbles((current) => ({ ...current, [playerId]: id }));
        scheduleRoundTask(() => setUnoBubbles((current) => current[playerId] === id ? { ...current, [playerId]: undefined } : current), 2000);
        feedback.current.tone("uno");
      }
    });
    nextSocket.on("connect_error", () => setError("Realtime server is unavailable."));
    nextSocket.connect();
    return () => { clearRoundTasks(); socketRef.current = null; nextSocket.disconnect(); };
  }, [addFlight, code, credential, guest, playerName, router, showToast]);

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

  const hasHand = hand.length > 0;
  useLayoutEffect(() => {
    const room = roomRef.current;
    if (!dealSignal || !room?.game || !hasHand || dealKeyRef.current === dealSignal) return;
    dealKeyRef.current = dealSignal;
    const skip = document.visibilityState === "hidden" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const players = room.players;
    const first = Math.max(0, players.findIndex((candidate) => candidate.id === room.game?.currentPlayerId));
    const dealOrder = [...players.slice(first), ...players.slice(0, first)];
    const handSize = settings.startingHand;
    const total = Math.max(1, players.length * handSize);
    const stagger = 1270 / Math.max(1, total - 1);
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
    const finishDeal = () => {
      setPresentedHand(handRef.current);
      setPresentedCounts(Object.fromEntries((roomRef.current?.players ?? players).map((candidate) => [candidate.id, candidate.cardCount])));
      inputLockedRef.current = false;
      setInputLocked(false);
    };
    for (let cardIndex = 0; cardIndex < handSize; cardIndex += 1) {
      for (let playerIndex = 0; playerIndex < players.length; playerIndex += 1) {
        const delay = (cardIndex * players.length + playerIndex) * stagger;
        const target = dealOrder[playerIndex]!;
        timers.push(window.setTimeout(() => {
          const nextCard = target.id === guest ? handRef.current[cardIndex] : undefined;
          addFlight({
            card: nextCard,
            from: draw,
            to: centerOf(target.id === guest ? "[data-layout-role='hand-section']" : `[data-seat-id="${target.id}"]`),
            duration: 280,
            onLand: () => {
              setPresentedCounts((current) => ({ ...current, [target.id]: (current[target.id] ?? 0) + 1 }));
              if (nextCard) setPresentedHand((current) => current.some((card) => card.id === nextCard.id) ? current : [...current, nextCard]);
            },
          });
        }, delay));
      }
    }
    timers.push(window.setTimeout(() => {
      const pile = centerOf("[data-layout-role='discard-pile']");
      addFlight({ card: room.game?.topCard as Card | undefined, from: pile, to: pile, duration: 140, flip: true, onLand: finishDeal });
    }, 1550));
    const stop = () => timers.forEach((timer) => window.clearTimeout(timer));
    const skipWhenHidden = () => {
      if (document.visibilityState !== "hidden" || !inputLockedRef.current) return;
      stop();
      setFlights([]);
      finishDeal();
    };
    document.addEventListener("visibilitychange", skipWhenHidden);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", skipWhenHidden);
    };
  }, [addFlight, dealSignal, guest, hasHand, settings.startingHand]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const check = () => {
      const drawMeasure = drawPileRef.current?.querySelector<HTMLElement>("[data-card-top]") ?? null;
      const rects = [rectOf("top-bar", document.querySelector<HTMLElement>("[data-layout-role='top-bar']")), rectOf("hand-zone", handZoneRef.current),
        rectOf("actions", document.querySelector<HTMLElement>("[data-layout-role='action-section']")),
        rectOf("draw", drawMeasure),
        rectOf("discard", discardPileRef.current),
        rectOf("status", statusRef.current),
        rectOf("color", document.querySelector<HTMLElement>("[data-layout-role='color-chip']")),
        ...Array.from(tableRef.current?.querySelectorAll<HTMLElement>("[data-seat-id]") ?? []).map((element, index) => rectOf(`seat-${index}`, element))].filter((rect): rect is LayoutRect => Boolean(rect));
      const report = checkLayout(rects, innerWidth, innerHeight, document.scrollingElement?.scrollHeight ?? 0);
      document.documentElement.dataset.layoutIssues = JSON.stringify(report);
      const handRect = handZoneRef.current?.querySelector<HTMLElement>("[data-card-surface]")?.getBoundingClientRect();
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

  const leaveRoom = async () => {
    try {
      const activeSocket = socketRef.current;
      if (activeSocket?.connected) await activeSocket.timeout(2_000).emitWithAck("room:leave");
    } catch {
      // Navigation still lets the player exit if the connection drops.
    }
    router.push("/");
  };

  const submitUno = async () => {
    const activeSocket = socketRef.current;
    if (!canCallUno || !activeSocket?.connected) return;
    setUnoPending(true);
    try {
      const result = await activeSocket.timeout(5_000).emitWithAck("game:call-uno", { targetPlayerId: unoTarget });
      if (!result.ok) showToast(result.message ?? "That UNO call could not be completed.");
    } catch {
      showToast("The server did not confirm the UNO call.");
    } finally {
      setUnoPending(false);
    }
  };

  const playCard = useCallback((card: Card) => {
    playedCardOrigin.current = { id: card.id, ...centerOf(`[data-card-id="${CSS.escape(card.id)}"]`) };
    if (card.color === "wild") { setPendingWild(card); return; }
    emitWithRoom("game:play", { cardId: card.id });
  }, [emitWithRoom]);
  const drag = useCardDrag({ hand: sortedHand, legalCardIds, isMyTurn, onPlay: playCard, onIllegalTap: (card) => { vibrate(40); showToast(`${card.color === "wild" ? "Wild" : card.color} ${card.value ?? card.kind} cannot be played here.`); }, onLockedTap: () => showToast(`Waiting for ${currentPlayer?.displayName ?? "the current player"}.`) });

  const invite = async (share: boolean) => {
    const message = await sendInvite(`${window.location.origin}/room/${room?.code ?? code}`, share);
    if (message) showToast(message);
  };
  const confirmKick = () => { if (kickCandidate) { emitWithRoom("room:kick", { targetPlayerId: kickCandidate }); setKickCandidate(undefined); } };
  const seatKick = (playerId: string) => setKickCandidate(playerId);

  if (!room) return <main className="fixed inset-0 grid place-items-center overflow-hidden bg-uno-background p-4 text-uno-text"><div className="rounded-panel border border-white/15 bg-uno-panel p-6 text-center shadow-panel"><p>{error || "Joining room…"}</p><button type="button" onClick={() => router.push("/")} className="min-h-11 rounded-button bg-uno-blue px-4 font-extrabold text-white">Back to home</button></div></main>;

  const seatStyle = (index: number): CSSProperties => {
    const angle = seatPoint(index, orderedPlayers.length).angle * Math.PI / 180;
    return {
      transform: `translate(calc(-50% + var(--seat-rx) * ${Math.cos(angle)}), calc(-50% + (50cqh - var(--seat-inset)) * ${Math.sin(angle)}))`,
    };
  };

  const renderSeat = (seatPlayer: PublicRoom["players"][number], index: number) => {
    const compact = viewport.phone;
    const angle = seatPoint(index, orderedPlayers.length).angle * Math.PI / 180;
    const y = Math.sin(angle);
    const bubblePosition = viewport.short && y > .25
      ? Math.cos(angle) < 0 ? "bottom-right" : "bottom-left"
      : y >= -.45 ? "above" : "right";
    return <OpponentSeat key={seatPlayer.id} player={{ ...seatPlayer, cardCount: inputLocked ? presentedCounts[seatPlayer.id] ?? 0 : Math.max(0, seatPlayer.cardCount - (pendingLandings[seatPlayer.id] ?? 0)) }} compact={compact} isTurn={room.game?.currentPlayerId === seatPlayer.id} unoMissed={missedPlayer?.id === seatPlayer.id} unoBubble={seatPlayer.unoCalled && unoBubbles[seatPlayer.id] !== undefined} penaltyAmount={penalties[seatPlayer.id]?.amount} seatStyle={seatStyle(index)} bubblePosition={bubblePosition} unoTagSide={y < -.85} choosingSwap={room.game?.pendingSwapPlayerId === seatPlayer.id} canManage={Boolean(player?.isHost && seatPlayer.id !== guest && isGame)} onKick={seatKick} />;
  };

  return <main data-screen={isGame ? "game" : "lobby"} data-players={room.players.length} data-hand-size={presentedHand.length} data-current-player={room.game?.currentPlayerId ?? ""} data-animation-phase={inputLocked ? "dealing" : "ready"} className="fixed inset-0 grid h-dvh min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[44px_minmax(0,1fr)] [@media(max-height:479px)]:grid-rows-[36px_minmax(0,1fr)] gap-2 overflow-hidden bg-uno-background p-2 text-uno-text">
    <TopBar room={room} onLeave={leaveRoom} hapticsSupported={hapticsSupported} hapticsEnabled={hapticsEnabled} onToggleHaptics={() => { const next = !hapticsEnabled; setHapticsEnabled(next); window.localStorage.setItem("uno-haptics-enabled", String(next)); }} soundEnabled={soundEnabled} onToggleSound={() => { const next = !soundEnabled; setSoundEnabled(next); window.localStorage.setItem("uno-sound-enabled", String(next)); }} onCopyInvite={() => invite(false)} />
    {isGame && <TableChat messages={messages} open={messageOpen} onClose={() => setMessageOpen(false)}
      onReact={messageId => emitWithRoom("player:reaction", { messageId })}
      socket={socket} />}
    <ConnectionBanner disconnected={disconnected} recovered={recovered} />
    {room.status === "open" ? <section className="grid min-h-0 place-items-center overflow-hidden"><LobbyPanel onAddBot={(level) => emitWithRoom("room:add-bot", { level })} player={player} onCharacter={(face) => emitWithRoom("room:character", face, () => rememberCharacter(face))} room={room} isHost={player?.isHost ?? false} onStart={() => emitWithRoom("room:start")} onTransferHost={(playerId) => emitWithRoom("room:transfer-host", { playerId })} onKick={(playerId) => emitWithRoom("room:kick", { targetPlayerId: playerId })} onSettings={(patch) => emitWithRoom("room:settings", patch)} onCopy={() => invite(false)} onShare={() => invite(true)} /></section> : <section ref={tableRef} data-layout-role="game-content" style={{ "--card-width": `${cardWidth}px`, "--card-height": `${cardWidth * 1.47}px`, "--hand-height": `${cardWidth * 1.47 * handLayout.rows + (handLayout.rows - 1) * 4 + 12}px` } as CSSProperties} className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_var(--hand-height)_44px] gap-1 overflow-hidden [@media(max-height:479px)_and_(orientation:landscape)]:grid-cols-[minmax(0,1fr)_106px] [@media(max-height:479px)_and_(orientation:landscape)]:grid-rows-[minmax(0,1fr)_var(--hand-height)]">
      <div data-layout-role="table" style={{ "--short-seat-rx": orderedPlayers.length >= 5 && orderedPlayers.length <= 7 ? "79cqh" : "96cqh" } as CSSProperties} className="relative min-h-0 [container-type:size] [--seat-inset:34px] [--seat-rx:min(39cqw,65cqh)] max-[520px]:[--seat-rx:min(41cqw,65cqh)] [@media(max-height:479px)_and_(orientation:landscape)]:[--seat-rx:min(43cqw,var(--short-seat-rx))] rounded-panel border border-white/10 bg-table-felt shadow-[inset_0_0_40px_rgb(0_0_0_/_25%)]">
        {orderedPlayers.slice(1).map((seatPlayer, index) => renderSeat(seatPlayer, index + 1))}
        <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3"><div className="flex items-center gap-5 sm:gap-8"><DrawPile disabled={!canDraw} pulse={noMoves} pileRef={drawPileRef} onDraw={() => emitWithRoom(room.game?.drewThisTurn ? "game:pass" : "game:draw")} /><DiscardPile topCard={inputLocked || flyingDiscardId === topCard?.id ? undefined : topCard} currentColor={room.game?.currentColor} pendingDraw={room.game?.pendingDraw} targetRef={drag.dropTargetRef} pileRef={discardPileRef} active={drag.isDropActive || Boolean(drag.selectedCardId)} onClick={drag.dropSelectedCard} /></div><div ref={statusRef} data-layout-role="status-line" className={`flex items-center gap-2 whitespace-nowrap rounded-full bg-black/25 px-3 py-1.5 text-xs font-extrabold max-[520px]:gap-1 max-[520px]:px-2 max-[520px]:text-[10px] ${turnSeconds !== undefined && turnSeconds < 5 ? "text-red-300" : turnSeconds !== undefined && turnSeconds < 10 ? "text-uno-accent" : "text-white/85"}`}><strong className="max-w-48 truncate max-[520px]:max-w-[87px]">{isMyTurn ? "Your turn" : currentPlayer ? `${currentPlayer.displayName}’s turn` : "Waiting for a player"}</strong>{turnSeconds !== undefined ? <span data-testid="turn-countdown">{turnSeconds}s</span> : null}<span className="text-white/55">{room.game?.direction === 1 ? "↻" : "↺"}</span></div></div>
        {player ? <div data-seat-id={guest} data-layout-role="my-seat" data-presented-count={inputLocked ? presentedCounts[guest] ?? 0 : presentedHand.length} className="absolute left-1/2 top-1/2 z-30 transition-transform duration-300 motion-reduce:transition-none" style={seatStyle(0)}><PlayerInfo player={player} cardCount={inputLocked ? presentedCounts[guest] ?? 0 : presentedHand.length} isMyTurn={room.game?.currentPlayerId === guest} unoMissed={missedPlayer?.id === guest} penaltyAmount={penalties[guest]?.amount} unoBubble={player.unoCalled && unoBubbles[guest] !== undefined} onChat={() => setMessageOpen((value) => !value)} /></div> : null}
      </div>
      <section ref={handZoneRef} data-layout-role="hand-section" className="relative z-30 min-h-0 w-full"><Hand cards={sortedHand} layout={handLayout} drag={drag} legalCardIds={legalCardIds} isMyTurn={isMyTurn} /></section>
      <section data-layout-role="action-section" className="relative z-30 flex items-center [@media(max-height:479px)_and_(orientation:landscape)]:col-start-2 [@media(max-height:479px)_and_(orientation:landscape)]:row-span-2 [@media(max-height:479px)_and_(orientation:landscape)]:row-start-1"><ActionBar isMyTurn={isMyTurn} hasNoMoves={noMoves} drewThisTurn={Boolean(room.game?.drewThisTurn && isMyTurn)} canCallUno={canCallUno} unoMode={unoMode} offenderName={missedPlayer?.displayName} unoPending={unoPending} disabled={inputLocked || Boolean(pendingLandings[guest]) || Boolean(room.game?.pendingSwapPlayerId)} onDraw={() => emitWithRoom(room.game?.drewThisTurn && isMyTurn ? "game:pass" : "game:draw")} onCallUno={submitUno} /></section>
    </section>}
    <AnimationLayer flights={flights} onFlightDone={finishFlight} />
    <div className="sr-only" aria-live="polite">{isMyTurn ? "Your turn" : `Waiting for ${currentPlayer?.displayName ?? "the current player"}`}{error ? ` ${error}` : ""}</div>
    <Toast message={toast?.message} />
    {showResult && room.lastWinner ? <ResultOverlay winner={room.lastWinner.displayName} didWin={room.lastWinner.id === guest} onPlayAgain={() => setShowResult(false)} onHome={leaveRoom} /> : null}
    {pendingWild ? <WildColorPicker card={pendingWild} onCancel={() => setPendingWild(undefined)} onChoose={(chosenColor) => { setPendingWild(undefined); emitWithRoom("game:play", { cardId: pendingWild.id, chosenColor }); }} /> : null}
    {room.game?.pendingSwapPlayerId === guest ? <SwapPicker players={room.players.filter((candidate) => candidate.id !== guest)} onChoose={(targetPlayerId) => emitWithRoom("game:swap", { targetPlayerId })} /> : null}
    {kickCandidate ? <div role="dialog" aria-label="Confirm kick" className="fixed inset-0 z-[210] grid place-items-center bg-black/60 p-4"><div className="grid w-full max-w-xs gap-3 rounded-panel bg-uno-panel p-5 text-center shadow-panel"><h2 className="m-0 text-lg font-extrabold">Kick {room.players.find((candidate) => candidate.id === kickCandidate)?.displayName ?? "player"}?</h2><p className="m-0 text-sm text-uno-muted">They cannot rejoin this room.</p><div className="grid grid-cols-2 gap-2"><button type="button" className="min-h-10 rounded-button bg-white/10 font-extrabold text-white" onClick={() => setKickCandidate(undefined)}>Cancel</button><button type="button" className="min-h-10 rounded-button bg-red-600 font-extrabold text-white" onClick={confirmKick}>Kick</button></div></div></div> : null}
  </main>;
}
