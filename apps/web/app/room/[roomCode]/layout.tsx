import { roomCodeSchema } from "@uno/protocol";
import { LandingChrome } from "../../landing-chrome";

export const metadata = { title: "Private room | PlayUNO", robots: { index: false, follow: false } };

export default async function RoomLayout({ children, params }: LayoutProps<"/room/[roomCode]">) {
  if (roomCodeSchema.safeParse((await params).roomCode).success) return children;
  return (
    <LandingChrome>
      <main className="arcade-legal">
        <h1 className="arcade-heading">Check your <span>room code</span></h1>
        <p className="arcade-body">Ask the host for six letters or digits, then <a href="/#join">try joining again</a>.</p>
      </main>
    </LandingChrome>
  );
}
