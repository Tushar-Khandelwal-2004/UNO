import type { Metadata } from "next";
import Link from "next/link";
import Landing from "./landing";

export const metadata: Metadata = {
  title: "Play UNO Online With Friends for Free | PlayUNO",
  description: "Play UNO online for free in private rooms for 2–8 players. Create a private room, share an invite link, and play on desktop or mobile without signing in.",
  alternates: { canonical: "https://playuno.xyz/" },
};

const steps = [
  { title: "Create a room", description: "Choose Create room and enter a display name. Your lobby opens as soon as the room is ready." },
  { title: "Invite your friends", description: "Copy the invite link from the lobby. Friends can open the link or use Join with a code and enter the six-character room code." },
  { title: "Start the game", description: "Choose your house rules in the lobby. When at least two players are ready, the host can start the match." },
];

const rules = [
  { title: "Starting hand", description: "Deal 5 to 10 cards per player. The default is 7." },
  { title: "Turn timer", description: "Choose 15, 30, 45, or 60 seconds per turn, or turn the timer off." },
  { title: "Draw card stacking", description: "Let matching draw cards build up a penalty for the next player." },
  { title: "Draw until playable", description: "Keep drawing until you find a card you can play." },
  { title: "Seven and zero", description: "Play a 7 to swap hands with another player, or a 0 to rotate everyone’s hands." },
  { title: "Missed UNO penalty", description: "Set a 2- or 4-card penalty for a player who gets caught with one card before calling UNO." },
];

export default function HomePage() {
  return (
    <Landing>
      <section id="how-to-play" aria-labelledby="setup-heading" className="mx-auto max-w-7xl px-5 py-14 sm:px-10 sm:py-20 lg:px-16">
        <h2 id="setup-heading" className="text-3xl font-black tracking-tight sm:text-5xl">Get your friends to the table</h2>
        <ol className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {steps.map(({ title, description }, index) => (
            <li key={title} className="rounded-2xl border border-white/10 bg-[#1c1f22] p-5 sm:p-6">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-[#f7c948]/15 font-black text-[#f7c948]">{index + 1}</span>
              <h3 className="mt-4 text-xl font-black">{title}</h3>
              <p className="mt-2 leading-relaxed text-stone-300">{description}</p>
            </li>
          ))}
        </ol>
        <div className="mt-7 border-l-2 border-[#f7c948] pl-4">
          <h3 className="text-xl font-black">How to win</h3>
          <p className="mt-1 max-w-3xl leading-relaxed text-stone-300">
            Match the top card by color, number, or symbol, or play a Wild when allowed. Draw if you can’t play, call UNO when you’re down to one card, and be the first to empty your hand.
          </p>
          <Link href="/how-to-play" className="mt-3 inline-block font-bold text-[#f7c948] underline underline-offset-4">Read the game guide</Link>
        </div>
      </section>

      <section id="house-rules" aria-labelledby="rules-heading" className="border-y border-white/10 bg-[#191c1f]">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-10 sm:py-20 lg:px-16">
          <h2 id="rules-heading" className="text-3xl font-black tracking-tight sm:text-5xl">Your room, your rules</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-stone-300">The host can adjust these settings before starting a match.</p>
          <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {rules.map(({ title, description }) => (
              <div key={title} className="border-t border-white/15 pt-4">
                <dt className="text-lg font-black text-[#f7c948]">{title}</dt>
                <dd className="mt-1 leading-relaxed text-stone-300">{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-9 sm:px-10 lg:px-16">
        <div>
          <p className="font-black">playuno.xyz</p>
          <p className="mt-1 text-sm text-stone-400">An independent project. Not affiliated with Mattel.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
          <Link href="/how-to-play" className="text-stone-300 hover:text-white">Game guide</Link>
          <a href="https://github.com/Tushar-Khandelwal-2004/UNO" className="text-stone-300 hover:text-white">GitHub</a>
          <a href="#play" className="rounded-full bg-[#f7c948] px-5 py-3 font-black text-[#241b0a] hover:bg-[#ffdb73]">Play UNO</a>
        </nav>
      </footer>
    </Landing>
  );
}
