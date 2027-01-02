import { HomeSchema } from "./structured-data";
import { pageMetadata } from "./seo";
import Image from "next/image";
import Link from "next/link";
import QuickStart from "./landing";
import { LandingChrome, profile } from "./landing-chrome";
import { primary } from "./landing-styles";
import { CardFan, CatchScene, TableScene } from "./landing-scenes";
import RulesDemo from "./landing-rules";

export const metadata = pageMetadata("/");

const steps = [
  { title: "Make a room", description: "Enter a display name and create a private lobby." },
  { title: "Fill the seats", description: "Share the invite link or six-character code with friends. To play solo, choose Add bot in the lobby." },
  { title: "Play", description: "Choose house rules and select Start game with 2 to 8 players, including bots." },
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
  ["Can I play Uno online for free without signing in?", "Yes. Enter a display name to create or join a free PlayUNO room. You don’t need an account or a download."],
  ["How many people can play?", <>Each room seats 2 to 8 players, including the host and any bots. To <a className="underline" href="/play-uno-online-with-friends#eight-players">play with eight people</a>, invite seven friends.</>],
  ["Can I play against the computer?", "Yes. Create a room, choose Dumb, Moderate, Hard or Ultimate under Players, then select Add bot and Start game."],
  ["Can two friends play Uno together?", <>Yes. Create a room, invite one friend and start when both names appear. With two players, Reverse works like Skip. See <a className="underline" href="/how-to-play-uno#two-players">who plays next with two players</a>.</>],
  ["Does it work on phones?", "Yes. Open PlayUNO in a browser on your phone, tablet, or computer."],
  ["How do I invite friends?", <>Copy the invite link from your lobby or share the six character code. If a friend gets stuck, see <a className="underline" href="/play-uno-online-with-friends#join-help">how to fix room join problems</a>.</>],
  ["Can we chat while playing?", <>Yes. Use live text chat and emoji reactions at the table. For voice, follow the <a className="underline" href="/play-uno-online-with-friends#google-meet">Google Meet setup guide</a> to keep your cards private.</>],
  ["Can we play with house rules?", <>Yes. The host can enable <a className="underline" href="/uno-house-rules#stacking">draw card stacking</a>, <a className="underline" href="/uno-house-rules#seven-zero">seven and zero</a>, or draw until playable in the lobby.</>],
  ["Is PlayUNO affiliated with Mattel?", "No. Tushar built PlayUNO independently."],
] as const;

const facts = ["Free", "No sign in", "2 to 8 players", "Works on phones", "Host rules", "Catch UNO"];

export default function HomePage() {
  return (
    <LandingChrome home>
      <main>
        <HomeSchema />
        <section className="arcade-wrap arcade-hero" aria-labelledby="hero-title">
          <div className="arcade-hero-copy">
            <h1 id="hero-title">Play Uno online <span>for free<i aria-hidden="true" className="arcade-cursor" /></span></h1>
            <p className="arcade-body">Invite friends or <a className="underline" href="/play-uno-against-computer">play against bots</a> in a private room for 2 to 8 players. No login or download.</p>
            <QuickStart />
          </div>
          <figure className="arcade-devices">
            <div aria-hidden="true" className="arcade-glow" />
            <div className="arcade-monitor">
              <div className="arcade-dots" aria-hidden="true"><i /><i /><i /></div>
              <Image src="/brand/game-desktop.webp" width={2880} height={1800} sizes="(max-width: 767px) 1px, (max-width: 1200px) 50vw, 620px" fetchPriority="high" alt="Three-player desktop match with highlighted playable cards" />
            </div>
            <div className="arcade-phone">
              <Image src="/brand/game-phone.webp" width={780} height={1688} sizes="(max-width: 767px) 126px, (max-width: 1416px) 12vw, 170px" alt="PlayUNO on a phone with an opponent’s message and the discard pile visible" loading="eager" fetchPriority="high" />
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

        <section tabIndex={-1} id="how-it-works" className="arcade-band arcade-carbon" aria-labelledby="steps-heading">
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
            <a className="arcade-nav arcade-label" href="/play-uno-online-with-friends">Invite friends to a private room</a>
          </div>
        </section>

        <section className="arcade-wrap arcade-section arcade-split" aria-labelledby="table-heading" data-arcade-reveal>
          <TableScene />
          <div>
            <p className="arcade-kicker">03 / The table</p>
            <h2 id="table-heading" className="arcade-heading">The table in <span>action</span></h2>
            <p className="arcade-body">Drag a playable card onto the discard pile with your mouse or finger. Cards you can’t play stay locked.</p>
            <p className="arcade-body">Match the top card by color, number, or symbol, or play a Wild when allowed. Draw if you can’t play. Empty your hand first to win.</p>
            <Link href="/how-to-play-uno" className="arcade-nav arcade-label">Learn how to play Uno <span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section tabIndex={-1} id="house-rules" className="arcade-band" aria-labelledby="rules-heading">
          <div className="arcade-wrap arcade-section" data-arcade-reveal>
            <p className="arcade-kicker">04 / Customize</p>
            <h2 id="rules-heading" className="arcade-heading">House <span>rules</span></h2>
            <p className="arcade-body">Try the controls here, then open Rules in your lobby to apply your choices. See <a className="underline" href="/uno-house-rules#stacking">which draw cards stack</a> and <a className="underline" href="/uno-house-rules#seven-zero">how the 7-0 rule moves hands</a>.</p>
            <RulesDemo rules={rules} />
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

        <section tabIndex={-1} id="faq" className="arcade-band" aria-labelledby="faq-heading">
          <div className="arcade-wrap arcade-section arcade-split arcade-faq" data-arcade-reveal>
            <div>
              <p className="arcade-kicker">06 / FAQ</p>
              <h2 id="faq-heading" className="arcade-heading">Common <span>questions</span></h2>
              <p className="arcade-body">Still have a question? <a href={profile.github} className="underline underline-offset-4">Contact me on GitHub</a>.</p>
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
            <a href="#quick-start" data-entry-focus="create" className={primary}>Play now <span aria-hidden="true">↗</span></a>
            <CardFan />
          </div>
        </section>
      </main>

    </LandingChrome>
  );
}
