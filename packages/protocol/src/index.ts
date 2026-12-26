import { z } from "zod";

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase().replaceAll("O", "0");
}

export const roomCodeSchema = z.string().transform(normalizeRoomCode).pipe(z.string().regex(/^[A-Z0-9]{6}$/));
export const DURABLE_ROOM_PREFIX = "0";

export async function publicPlayerId(guestId: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(guestId));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const displayNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[\p{L}\p{N} _-]+$/u);

export const characterSchema = z.object({
  color: z.enum(["Gold", "Coral", "Peach", "Mint", "Sky", "Lilac", "Rose", "Lime"]),
  eyes: z.enum(["Round", "Wink", "Happy", "Cool", "Hearts", "Dizzy", "Sleepy", "Furious", "Crossed", "Stars", "Knocked out", "Tears"]),
  nose: z.enum(["Button", "Pointy", "Tiny", "None"]),
  mouth: z.enum(["Smile", "Grin", "Surprised", "Smirk", "Tongue", "Fangs", "Kiss", "Wobbly", "Bunny", "Gasp", "Cat", "Drool"]),
}).strict();

export type Character = z.infer<typeof characterSchema>;

export const createRoomSchema = z.object({
  character: characterSchema.optional(),
  displayName: displayNameSchema,
});

export const joinRoomSchema = createRoomSchema.extend({
  roomCode: roomCodeSchema,
});

export const playCardSchema = z.object({
  cardId: z.string().min(1),
  chosenColor: z.enum(["red", "yellow", "green", "blue"]).optional(),
}).strict();

export const transferHostSchema = z.object({
  playerId: z.string().min(1),
});

export const targetPlayerSchema = z.object({
  targetPlayerId: z.string().min(1),
}).strict();

export const roomSettingsSchema = z.object({
  startingHand: z.number().int().min(5).max(10).optional(),
  turnSeconds: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(45), z.literal(60)]).optional(),
  stackDrawCards: z.boolean().optional(),
  unoPenaltyCards: z.union([z.literal(2), z.literal(4)]).optional(),
  drawUntilPlayable: z.boolean().optional(),
  sevenZero: z.boolean().optional(),
}).strict();

export const CHAT_LIMIT = 80;
export const chatSchema = z.object({
  text: z.string().trim().min(1).max(CHAT_LIMIT).regex(/^[^\x00-\x1f\x7f]+$/),
});
export type ChatMessage = { playerId: string; displayName: string; text: string };

export const reactionSchema = z.object({
  messageId: z.enum(["😄", "😂", "😍", "😱", "😭", "😎", "😡", "🤯", "🔥", "👏", "❤️", "👍"]),
});

export const callUnoSchema = z.object({
  targetPlayerId: z.string().min(1),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type ReactionInput = z.infer<typeof reactionSchema>;
export type QuickMessage = ReactionInput["messageId"];
export type TargetPlayerInput = z.infer<typeof targetPlayerSchema>;
export type RoomSettings = {
  startingHand: number;
  turnSeconds: 0 | 15 | 30 | 45 | 60;
  stackDrawCards: boolean;
  unoPenaltyCards: 2 | 4;
  drawUntilPlayable: boolean;
  sevenZero: boolean;
};
export type RoomSettingsPatch = z.infer<typeof roomSettingsSchema>;
export interface KickedPayload {
  roomCode: string;
  reason: string;
}
export type NoticeType = "draw_penalty" | "skip" | "reverse" | "timeout" | "uno_called" | "uno_penalty";

export interface GameNotice {
  id: number;
  type: NoticeType;
  playerId: string;
  amount?: number;
  text: string;
}

export type RoomStatus = "open" | "locked" | "in_game" | "finished";

export const botLevelSchema = z.enum(["Dumb", "Moderate", "Hard", "Ultimate"]);
export type BotLevel = z.infer<typeof botLevelSchema>;
export const addBotSchema = z.object({ level: botLevelSchema });

export interface PublicPlayer {
  botLevel?: BotLevel;
  character?: Character;
  id: string;
  displayName: string;
  isHost: boolean;
  connected: boolean;
  cardCount: number;
  unoCalled: boolean;
  reaction?: QuickMessage;
  reactionAt?: number;
}

export interface PublicRoom {
  code: string;
  status: RoomStatus;
  players: PublicPlayer[];
  maxPlayers: number;
  rulesetVersion: string;
  settings: RoomSettings;
  turnSeconds: RoomSettings["turnSeconds"];
  lastWinner?: { id: string; displayName: string };
  game?: {
    currentPlayerId: string;
    currentColor: string;
    topCard: { color: string; kind: string; value?: number };
    drawPileCount: number;
    version: number;
    winnerId?: string;
    direction?: 1 | -1;
    drewThisTurn?: boolean;
    turnEndsAt?: number;
    serverTime?: number;
      unoMissed?: { playerId: string; openedAt: number };
      pendingDraw?: number;
      pendingSwapPlayerId?: string;
  };
}

export type ServerErrorCode =
  | "INVALID_INPUT"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "NAME_TAKEN"
  | "NOT_HOST"
  | "ROOM_NOT_READY"
  | "NOT_YOUR_TURN"
  | "INVALID_MOVE"
  | "RATE_LIMITED"
  | "NOT_IN_ROOM";
