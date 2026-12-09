import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LandingChrome } from "../landing-chrome";
import { ghost, primary } from "../landing-styles";

export const metadata: Metadata = {
  title: "How to Play UNO Online With Friends | PlayUNO",
  description: "See how to create a private PlayUNO room, invite friends on mobile, and set house rules. Learn when to call UNO and how to catch a missed call.",
  alternates: { canonical: "https://playuno.xyz/how-to-play" },
};

export default function HowToPlayPage() {
  return (
    <LandingChrome>
      <main className="arcade-legal">
        <h1 className="arcade-heading">How to play UNO <span>with friends</span></h1>
        <p className="arcade-body">PlayUNO rooms are free and fit 2–8 players. Everyone joins from their browser with a display name.</p>
        <div className="arcade-actions mt-5">
          <Link href="/#quick-start" className={primary}>Create a room</Link>
          <Link href="/#join" className={ghost}>Join with a code</Link>
        </div>

        <section>
          <h2 className="arcade-heading">Create a private room</h2>
          <p className="arcade-body">Open Quick start, enter your display name, and choose <strong>Create room</strong>. You’ll enter the lobby as the host.</p>
          <Image src="/guide/create-room.webp" width={577} height={130} alt="Create room form with Alex entered as the display name" className="mt-4 h-auto max-w-full rounded-xl" />
        </section>

        <section>
          <h2 className="arcade-heading">Invite your friends</h2>
          <p className="arcade-body">Select <strong>Copy invite</strong> at the top of the lobby and send the link to your group. You can also share the six-character room code for anyone joining from the homepage.</p>
          <Image src="/guide/copy-invite.webp" width={374} height={44} alt="PlayUNO room toolbar with the Copy invite button beside the room code" className="mt-4 h-auto max-w-full rounded-xl" />
        </section>

        <section>
          <h2 className="arcade-heading">Join from a phone</h2>
          <p className="arcade-body">Tap the invite link, enter a display name, and choose <strong>Join room</strong>. With a code, open Quick start, select <strong>Join</strong>, and enter the code and your name. Once at least two people are in the lobby, the host can start.</p>
          <Image src="/guide/join-on-mobile.webp" width={332} height={199} alt="Join room form on a phone with the room code filled from an invite link" className="mt-4 h-auto max-w-full rounded-xl" />
        </section>

        <section>
          <h2 className="arcade-heading">Take your turn and call UNO</h2>
          <p className="arcade-body">Match the top discard by color, number, or symbol, or play a Wild when allowed. On a phone, drag a playable card to the discard pile. If you can’t play, tap the draw pile. The first player to empty their hand wins.</p>
          <p className="arcade-body">Tap <strong>UNO</strong> before playing the card that leaves you with one card. If you miss the call, another player can tap <strong>Catch UNO</strong> and make you draw the room’s penalty.</p>
        </section>

        <section>
          <h2 className="arcade-heading">Choose your house rules</h2>
          <p className="arcade-body">In the lobby, the host can open <strong>Rules</strong> to set the starting hand, change or disable the turn timer, and choose a two- or four-card missed UNO penalty.</p>
          <p className="arcade-body">Enable draw card stacking to pass a growing draw penalty along with matching draw cards, or enable draw until playable to keep drawing until you can make a move. With the seven-and-zero rule, playing a 7 swaps your hand with another player’s and playing a 0 rotates everyone’s hands.</p>
        </section>
      </main>
    </LandingChrome>
  );
}
