import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to Play UNO Online With Friends | PlayUNO",
  description: "Learn how to create a private room, invite friends, play a turn and set house rules on PlayUNO.",
  alternates: { canonical: "https://playuno.xyz/how-to-play" },
};

export default function HowToPlayPage() {
  return (
    <main className="fixed inset-0 grid h-dvh place-items-center overflow-hidden bg-[#131517] px-5 text-stone-100 [font-family:var(--font-nunito)]">
      <article className="grid w-full max-w-2xl gap-[clamp(8px,2dvh,20px)]">
        <h1 className="text-[clamp(26px,5dvh,48px)] leading-tight font-black tracking-tight">How to play UNO online</h1>
        <div className="grid gap-[clamp(8px,2dvh,20px)] text-sm leading-snug text-stone-300 [@media(max-height:479px)]:text-xs [@media(max-height:479px)_and_(min-width:560px)]:grid-cols-2">
          <section>
            <h2 className="font-extrabold text-stone-100">Get your friends together</h2>
            <p>Open a room, enter your name and share the invite link or code.</p>
          </section>
          <section>
            <h2 className="font-extrabold text-stone-100">Take your turn</h2>
            <p>Match color, number or symbol, or play a Wild when allowed. Draw if you cannot play.</p>
          </section>
          <section>
            <h2 className="font-extrabold text-stone-100">Call UNO</h2>
            <p>Call UNO before playing down to one card. Empty your hand first to win.</p>
          </section>
          <section>
            <h2 className="font-extrabold text-stone-100">Pick your rules</h2>
            <p>The host can change the starting hand, timer and other rules in the lobby.</p>
          </section>
        </div>
        <Link href="/" className="inline-flex min-h-11 w-fit items-center rounded-full bg-[#f3ca65] px-6 font-extrabold text-[#231a09] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Back to play</Link>
      </article>
    </main>
  );
}
