import type { Metadata } from "next";
import Landing from "./landing";

export const metadata: Metadata = {
  title: "Play Multiplayer UNO Online Free | No Sign In",
  description: "Play UNO online with friends for free. Create a private room or join with a room code. No account needed.",
  alternates: { canonical: "https://playuno.xyz/" },
};

export default function HomePage() {
  return <Landing />;
}
