import type { Metadata } from "next";
import Landing from "./landing";

export const metadata: Metadata = {
  title: "Play UNO Online With Friends for Free | PlayUNO",
  description: "Play UNO online with friends for free. Create a private room or join with a room code. No account needed.",
  alternates: { canonical: "https://playuno.xyz/" },
};

export default function HomePage() {
  return <Landing />;
}
