import type { Metadata } from "next";
import { Source_Code_Pro } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import QuickStart from "./landing";
import LandingMotion from "./landing-motion";
import { ghost, panel, primary } from "./landing-styles";

const sourceCode = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  fallback: ["JetBrains Mono", "Fira Code", "IBM Plex Mono", "monospace"],
});

const title = "Play UNO Online With Friends for Free | PlayUNO";
const description = "Play UNO online for free in private rooms for 2–8 players. Create a private room, share an invite link, and play on desktop or mobile without signing in.";
const url = "https://playuno.xyz/";
const screenshot = "/brand/game-table.webp";
const logo = "/brand/logo-primary-dark.svg";
const socialImage = { url: url + screenshot.slice(1), width: 540, height: 720, alt: "A live two-player PlayUNO match" };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    type: "website",
    siteName: "PlayUNO",
    images: [socialImage, { url: url + logo.slice(1), width: 1136, height: 296, alt: "PlayUNO" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

const nav = [
  { href: "#quick-start", label: "Quick start" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#house-rules", label: "House rules" },
  { href: "#faq", label: "FAQ" },
];

const steps = [
  { title: "Make a room", description: "Enter a display name and create a private lobby." },
  { title: "Share the code", description: "Send the invite link or the room’s six character code to your friends." },
  { title: "Play", description: "Pick your house rules and start once at least two players have joined." },
];

const rules = [
  { label: "[7 DEFAULT]", title: "Starting hand", description: "Deal 5 to 10 cards per player. The default is 7." },
  { label: "[30S DEFAULT]", title: "Turn timer", description: "Choose 15, 30, 45, or 60 seconds per turn, or turn the timer off." },
  { label: "[OFF BY DEFAULT]", title: "Draw card stacking", description: "Let matching draw cards build up a penalty for the next player." },
  { label: "[4 DEFAULT]", title: "Missed UNO penalty", description: "Set a penalty of 2 or 4 cards for getting caught with one card before calling UNO." },
  { label: "[OFF BY DEFAULT]", title: "Draw until playable", description: "Keep drawing until you find a card you can play." },
  { label: "[OFF BY DEFAULT]", title: "Seven and zero", description: "Play a 7 to swap hands with another player, or a 0 to rotate everyone’s hands." },
];

const faq = [
  ["Is PlayUNO free?", "Yes. You can create and join rooms for free."],
  ["Do I need an account?", "You only need a display name. There’s no sign in or download."],
  ["How many people can play?", "Each room supports 2 to 8 players."],
  ["Does it work on phones?", "Yes. Open PlayUNO in a browser on your phone, tablet, or computer."],
  ["How do I invite friends?", "Copy the invite link from your lobby, or share the room code so friends can join manually."],
];

function Brand() {
  return (
    <a href="/" aria-label="PlayUNO home" className="inline-flex min-h-11 items-center py-[5px] focus-visible:outline-2 focus-visible:outline-offset-4">
      <Image src={logo} alt="" width={1136} height={296} className="h-auto w-[128px]" />
    </a>
  );
}

export default function HomePage() {
  return (
    <div className={sourceCode.className + " arcade min-h-dvh overflow-x-clip bg-black text-white"}>
      <div className="mx-auto max-w-[1200px] px-[15px] sm:px-[30px]">
        <header className="relative z-10 mt-[15px] flex min-h-[60px] items-center justify-between rounded-[15px] border border-white px-[15px] sm:px-5">
          <Brand />
          <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex">
            {nav.map(({ href, label }) => <a className="arcade-nav arcade-label" key={href} href={href}>{label}</a>)}
          </nav>
          <details className="md:hidden">
            <summary className={ghost + " cursor-pointer list-none"}>Menu</summary>
            <nav aria-label="Mobile navigation" className="absolute inset-x-0 top-full mt-[5px] grid rounded-[15px] border border-white bg-black px-[15px] py-[5px]">
              {nav.map(({ href, label }) => <a className="arcade-nav arcade-label" key={href} href={href}>{label}</a>)}
            </nav>
          </details>
        </header>

        <main className="pb-[50px] lg:pb-[100px]">
          <section aria-labelledby="hero-title" className="grid items-center gap-[30px] py-[50px] [@media(max-height:430px)]:pt-5 md:grid-cols-2 lg:gap-[50px] lg:py-[100px]">
            <div className="grid justify-items-start gap-[15px]">
              <h1 id="hero-title" className="arcade-heading arcade-enter">Your <span>turn</span><i aria-hidden="true" className="arcade-cursor" /></h1>
              <p className="arcade-enter max-w-[42ch] [--enter-delay:100ms]">Play UNO online with friends in a private room.</p>
              <div className="arcade-enter flex flex-wrap gap-[10px] [--enter-delay:200ms]">
                <a href="#quick-start" className={primary}>Play now</a>
                <a href="#join" className={ghost}>Join with a code</a>
              </div>
              <p className="arcade-enter text-xs [--enter-delay:300ms]">Free · No sign in · 2 to 8 players</p>
            </div>
            <figure className="relative isolate mx-auto w-full max-w-[300px] sm:max-w-[325px]">
              <div aria-hidden="true" className="arcade-glow absolute inset-[14%] -z-10 rounded-full" />
              <div className="rounded-[40px] border border-white bg-black p-[10px]">
                <Image src={screenshot} width={540} height={720} alt="PlayUNO game table showing the draw pile, discard pile, and a player’s hand" preload className="h-auto w-full rounded-[30px] border border-white" />
              </div>
            </figure>
          </section>

          <div className="grid gap-[50px] lg:gap-[100px]">
            <QuickStart />

            <section id="how-it-works" aria-labelledby="steps-heading" data-arcade-reveal className="scroll-mt-5">
              <h2 id="steps-heading" className="arcade-heading mb-5">How it <span>works</span></h2>
              <ol className="grid gap-[15px] md:grid-cols-3">
                {steps.map(({ title, description }, index) => (
                  <li key={title} className={panel}>
                    <span className="arcade-label" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <h3 className="arcade-label mt-[15px]">{title}</h3>
                    <p className="arcade-body mt-[5px]">{description}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="table-heading" data-arcade-reveal className="grid items-center gap-[30px] md:grid-cols-2 lg:gap-[50px]">
              <div className="arcade-stack relative order-2 grid min-h-[250px] place-items-center overflow-hidden rounded-[15px] border border-white bg-[#29292a] md:order-first" aria-hidden="true">
                {[
                  { face: "#258be8", offset: "-60px", angle: "-17deg", value: "2" },
                  { face: "#0bb96c", offset: "-22px", angle: "-6deg", value: "5" },
                  { face: "#ffdb34", offset: "20px", angle: "6deg", value: "9" },
                  { face: "#f13a43", offset: "60px", angle: "17deg", value: "7" },
                ].map(({ face, offset, angle, value }, index) => (
                  <div className="arcade-card absolute w-[90px] sm:w-[105px]" key={value} style={{ "--card-x": offset, "--card-angle": angle, "--card-delay": `${index * 220}ms` } as React.CSSProperties}>
                    <svg viewBox="0 0 100 145" className="block w-full">
                      <rect x="1" y="1" width="98" height="143" rx="14" fill={face} stroke="white" strokeWidth="2" />
                      <rect x="21" y="36" width="58" height="73" rx="15" fill="#0c1014" transform="rotate(12 50 72)" />
                      <text x="50" y="88" textAnchor="middle" fill="white" fontWeight="700" fontSize="48">{value}</text>
                      <text x="10" y="22" fill="#0c1014" fontWeight="700" fontSize="15">{value}</text>
                      <text x="10" y="22" fill="#0c1014" fontWeight="700" fontSize="15" transform="rotate(180 50 72.5)">{value}</text>
                    </svg>
                  </div>
                ))}
              </div>
              <div>
                <h2 id="table-heading" className="arcade-heading">The table in <span>action</span></h2>
                <p className="arcade-body mt-[15px]">Drag a playable card onto the discard pile with your mouse or finger. Cards you can’t play stay locked.</p>
                <p className="arcade-body mt-[10px]">Match the top card by color, number, or symbol, or play a Wild when allowed. Draw if you can’t play. Empty your hand first to win.</p>
                <Link href="/how-to-play" className="arcade-nav arcade-label mt-[10px]">Read the game guide</Link>
              </div>
            </section>

            <section id="house-rules" aria-labelledby="rules-heading" data-arcade-reveal className="scroll-mt-5">
              <h2 id="rules-heading" className="arcade-heading">House <span>rules</span></h2>
              <p className="arcade-body mt-[10px]">As host, you can adjust these settings before you start a match.</p>
              <dl className="mt-5 grid gap-[15px] md:grid-cols-2">
                {rules.map(({ title, description, label }) => (
                  <div className={panel} key={title}>
                    <dt>
                      <span className="block text-xs">{label}</span>
                      <span className="arcade-label mt-[10px] block">{title}</span>
                    </dt>
                    <dd className="arcade-body mt-[5px]">{description}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="catch-heading" data-arcade-reveal className="grid items-center gap-[25px] md:grid-cols-2">
              <div>
                <h2 id="catch-heading" className="arcade-heading">Catch <span>UNO</span></h2>
                <p className="arcade-body mt-[15px]">Call UNO before you play down to one card. If you forget, another player can tap Catch UNO to make you draw the room’s penalty.</p>
              </div>
              <div className={panel + " bg-[#29292a]"} aria-hidden="true">
                <p className="arcade-label">$ Player forgot to call UNO</p>
                <span className={ghost + " mt-[15px]"}>Catch UNO</span>
              </div>
            </section>

            <section id="faq" aria-labelledby="faq-heading" data-arcade-reveal className="scroll-mt-5">
              <h2 id="faq-heading" className="arcade-heading mb-5">Common <span>questions</span></h2>
              <div className="grid gap-[10px]">
                {faq.map(([question, answer]) => (
                  <details className="rounded-[15px] border border-white px-5 sm:px-[30px]" key={question}>
                    <summary className="arcade-label min-h-11 cursor-pointer py-[15px]">{question}</summary>
                    <p className="arcade-body pb-5">{answer}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="final-heading" data-arcade-reveal className="grid justify-items-center gap-5 border-t border-white pt-[50px] text-center">
              <h2 id="final-heading" className="arcade-heading">Ready to <span>deal</span>?</h2>
              <a href="#quick-start" className={primary}>Play now</a>
            </section>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-[15px] border-t border-white py-[25px]">
          <Brand />
          <p className="text-xs">Not affiliated with Mattel. © 2026 PlayUNO.</p>
          <a href="https://github.com/Tushar-Khandelwal-2004" className="arcade-nav arcade-label">Contact on GitHub</a>
        </footer>
      </div>
      <LandingMotion />
    </div>
  );
}
