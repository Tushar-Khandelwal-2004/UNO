import type { Metadata } from "next";
import { Source_Code_Pro } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import QuickStart from "./landing";
import LandingMotion from "./landing-motion";
import { ghost, primary } from "./landing-styles";
import { CardFan, CatchScene, TableScene } from "./landing-scenes";
import RulesDemo from "./landing-rules";
import "./landing-design.css";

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

const facts = ["Free", "No sign in", "2 to 8 players", "Works on phones", "Host rules", "Catch UNO"];

export default function HomePage() {
  return (
    <div className={sourceCode.className + " arcade arcade-v3"}>
      <header className="arcade-header">
        <div className="arcade-wrap arcade-bar">
          <Brand />
          <nav aria-label="Main navigation" className="arcade-desktop-nav">
            {nav.map(({ href, label }) => <a className="arcade-nav arcade-label" key={href} href={href}>{label}</a>)}
          </nav>
          <a href="#quick-start" className={primary + " arcade-nav-cta"}>Play now</a>
          <details className="arcade-mobile-nav">
            <summary className={ghost + " cursor-pointer list-none"}>Menu</summary>
            <nav aria-label="Mobile navigation">
              {nav.map(({ href, label }) => <a className="arcade-nav arcade-label" key={href} href={href}>{label}</a>)}
            </nav>
          </details>
        </div>
      </header>

      <main>
        <section className="arcade-wrap arcade-hero" aria-labelledby="hero-title">
          <div className="arcade-hero-copy">
            <h1 id="hero-title" className="arcade-enter">Your <span>turn<i aria-hidden="true" className="arcade-cursor" /></span></h1>
            <p className="arcade-body arcade-enter [--enter-delay:100ms]">Play UNO online with friends in a private room.</p>
            <div className="arcade-actions arcade-enter [--enter-delay:200ms]">
              <a href="#quick-start" className={primary}>Play now <span aria-hidden="true">↗</span></a>
              <a href="#join" className={ghost}>Join with a code</a>
            </div>
            <p className="arcade-label arcade-hero-facts arcade-enter [--enter-delay:300ms]">Free · No sign in · 2 to 8 players</p>
          </div>
          <figure className="arcade-devices arcade-enter [--enter-delay:300ms]">
            <div aria-hidden="true" className="arcade-glow" />
            <div className="arcade-monitor">
              <div className="arcade-dots" aria-hidden="true"><i /><i /><i /></div>
              <Image src="/brand/game-desktop.webp" width={2880} height={1800} sizes="(max-width: 767px) 1px, (max-width: 1200px) 50vw, 620px" alt="Three-player desktop match with highlighted playable cards" />
            </div>
            <div className="arcade-phone">
              <Image src="/brand/game-phone.webp" width={780} height={1688} sizes="(max-width: 767px) 144px, 150px" alt="PlayUNO on a phone with an opponent’s message and the discard pile visible" priority />
            </div>
            <div className="arcade-float arcade-float-time arcade-label" aria-hidden="true">◷ 24s</div>
            <div className="arcade-float arcade-float-message arcade-label" aria-hidden="true">Hurry up</div>
            <div className="arcade-float arcade-float-uno arcade-label" aria-hidden="true">UNO</div>
            <div className="arcade-float arcade-float-penalty arcade-label" aria-hidden="true">+4</div>
          </figure>
        </section>

        <div className="arcade-ticker arcade-label">
          <div className="arcade-ticker-track">{[false, true].map((duplicate) => <div key={String(duplicate)} aria-hidden={duplicate || undefined}>{facts.map((fact) => <span key={fact}>{fact}</span>)}</div>)}</div>
        </div>

        <div className="arcade-wrap arcade-section"><QuickStart /></div>

        <section id="how-it-works" className="arcade-band arcade-carbon" aria-labelledby="steps-heading">
          <div className="arcade-wrap arcade-section" data-arcade-reveal>
            <p className="arcade-kicker">02 / How it works</p>
            <h2 id="steps-heading" className="arcade-heading">How it <span>works</span></h2>
            <ol className="arcade-steps">
              {steps.map(({ title, description }, index) => (
                <li key={title}>
                  <span className="arcade-numeral" aria-hidden="true">0{index + 1}</span>
                  <div className="arcade-step-art" aria-hidden="true">
                    {index === 2 ? <CardFan /> : <span className="arcade-chip">{index === 0 ? "$ create room" : "K7M4Q2 ▢"}</span>}
                  </div>
                  <h3 className="arcade-label">{title}</h3>
                  <p className="arcade-body">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="arcade-wrap arcade-section arcade-split" aria-labelledby="table-heading" data-arcade-reveal>
          <TableScene />
          <div>
            <p className="arcade-kicker">03 / The table</p>
            <h2 id="table-heading" className="arcade-heading">The table in <span>action</span></h2>
            <p className="arcade-body">Drag a playable card onto the discard pile with your mouse or finger. Cards you can’t play stay locked.</p>
            <p className="arcade-body">Match the top card by color, number, or symbol, or play a Wild when allowed. Draw if you can’t play. Empty your hand first to win.</p>
            <Link href="/how-to-play" className="arcade-nav arcade-label">Read the game guide <span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section id="house-rules" className="arcade-band" aria-labelledby="rules-heading">
          <div className="arcade-wrap arcade-section" data-arcade-reveal>
            <p className="arcade-kicker">04 / Customize</p>
            <h2 id="rules-heading" className="arcade-heading">House <span>rules</span></h2>
            <p className="arcade-body">As host, you can adjust these settings before you start a match.</p>
            <div className="arcade-bento">
              <RulesDemo rules={rules} />
              <aside className="arcade-rule-notes">
                <div><b className="arcade-label">Hand swap</b><p className="arcade-body">{rules[4]!.description}</p></div>
                <div><b className="arcade-label">Draw penalty</b><p className="arcade-body">{rules[2]!.description}</p></div>
              </aside>
            </div>
          </div>
        </section>

        <section className="arcade-wrap arcade-section arcade-split" aria-labelledby="catch-heading" data-arcade-reveal>
          <div>
            <p className="arcade-kicker">05 / Watch the table</p>
            <h2 id="catch-heading" className="arcade-heading">Catch <span>UNO</span></h2>
            <p className="arcade-body">Call UNO before you play down to one card. If you forget, another player can tap Catch UNO to make you draw the room’s penalty.</p>
          </div>
          <CatchScene />
        </section>

        <section id="faq" className="arcade-band" aria-labelledby="faq-heading">
          <div className="arcade-wrap arcade-section arcade-split arcade-faq" data-arcade-reveal>
            <div>
              <p className="arcade-kicker">06 / FAQ</p>
              <h2 id="faq-heading" className="arcade-heading">Common <span>questions</span></h2>
              <p className="arcade-body">Still have a question? <a href="https://github.com/Tushar-Khandelwal-2004" className="underline underline-offset-4">Contact me on GitHub</a>.</p>
            </div>
            <div>
              {faq.map(([question, answer], index) => (
                <details key={question} open={index === 0}>
                  <summary className="arcade-label">{question}<span aria-hidden="true">+</span></summary>
                  <p className="arcade-body">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="arcade-wrap arcade-section" aria-labelledby="final-heading">
          <div className="arcade-final" data-arcade-reveal>
            <div className="arcade-glow" aria-hidden="true" />
            <p className="arcade-kicker">07 / Play</p>
            <h2 id="final-heading" className="arcade-heading">Ready to <span>deal</span>?</h2>
            <a href="#quick-start" className={primary}>Play now <span aria-hidden="true">↗</span></a>
            <CardFan />
          </div>
        </section>
      </main>

      <footer className="arcade-band">
        <div className="arcade-wrap arcade-footer">
          <div><Brand /><p>Play UNO online with friends.</p></div>
          <nav aria-label="Footer navigation">
            {nav.map(({ href, label }) => <a className="arcade-nav arcade-label" key={href} href={href}>{label}</a>)}
          </nav>
          <div>
            <a href="https://github.com/Tushar-Khandelwal-2004" className="arcade-nav arcade-label">Contact on GitHub</a>
            <p>Not affiliated with Mattel. © 2026 PlayUNO.</p>
          </div>
        </div>
      </footer>
      <LandingMotion />
    </div>
  );
}
