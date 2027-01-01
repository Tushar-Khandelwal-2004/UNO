import type { Metadata } from "next";

export const origin = "https://playuno.xyz";

// Editorial revision dates. Update only when the page content changes.
export const pages = {
  "/": {
    name: "PlayUNO",
    title: "Play Uno Online Free, No Login or Download | PlayUNO",
    description: "Play Uno online free in a private room for 2 to 8 players. Invite friends by link or add bots. Pick house rules on mobile or desktop. No login or download.",
    updated: "2027-01-01",
  },
  "/how-to-play-uno": {
    name: "How to play Uno",
    title: "How to Play Uno: Cards and Rules for 2 Players | PlayUNO",
    description: "Learn how to match cards, draw, call Uno and win a round. See each action card in play and find out why Reverse gives you another turn with two players.",
    updated: "2026-12-15",
  },
  "/uno-house-rules": {
    name: "Uno house rules",
    title: "Uno House Rules for Stacking, Seven and Zero | PlayUNO",
    description: "Find out which draw cards stack, who gets your hand after a zero and how a seven works. Compare all six room settings with examples before you deal.",
    updated: "2026-12-15",
  },
  "/play-uno-online-with-friends": {
    name: "Play with friends",
    title: "Play Uno Online With Friends in a Private Room | PlayUNO",
    description: "Create a private Uno room, invite friends by link or code and reconnect if you drop out. Play alongside Google Meet without showing your hand to the group.",
    updated: "2026-12-15",
  },
  "/play-uno-against-computer": {
    name: "Play against the computer",
    title: "Play Uno Against the Computer Online Free | PlayUNO",
    description: "Start a private Uno game with bots in your browser. Choose from four levels, practice two-player turns or mix friends and bots at a table for up to eight.",
    updated: "2027-01-01",
  },
  "/guides": {
    name: "Uno guides",
    title: "Uno Guides for Players and Room Hosts | PlayUNO",
    description: "Choose a guide to learn your first turn, settle a draw card dispute or invite friends to a private room. See the rules that apply when you play on PlayUNO.",
    updated: "2027-01-01",
  },
  "/about": {
    name: "About PlayUNO",
    title: "About PlayUNO and Its Creator Tushar | PlayUNO",
    description: "Meet Tushar, the developer behind PlayUNO. Learn why he built a free browser game for friends, how rooms work and where to report bugs or suggest features.",
    updated: "2026-12-14",
  },
  "/privacy": {
    name: "Privacy",
    title: "Privacy Policy for Guest Players | PlayUNO",
    description: "Learn what PlayUNO saves in your browser, how long rooms stay available, which providers handle connections and how to ask about removing your data.",
    updated: "2026-12-14",
  },
  "/terms": {
    name: "Terms",
    title: "Terms of Use for Private Uno Rooms | PlayUNO",
    description: "Read the rules for using PlayUNO with friends, including guest access, acceptable behavior and service availability. Find out how to contact the creator.",
    updated: "2026-12-07",
  },
};

export type Path = keyof typeof pages;
export const guides = ["/how-to-play-uno", "/uno-house-rules", "/play-uno-online-with-friends", "/play-uno-against-computer"] as const;

export function pageMetadata(path: Path): Metadata {
  const { title, description } = pages[path];
  const url = origin + path;
  const images = [{ url: origin + "/og.png", width: 1200, height: 630, alt: "PlayUNO homepage with the game on desktop and phone" }];
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "PlayUNO", type: "website", images },
    twitter: { title, description, card: "summary_large_image", images },
  };
}
