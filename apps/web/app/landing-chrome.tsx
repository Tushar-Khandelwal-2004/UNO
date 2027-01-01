import { guides, pages } from "./seo";
import type { ReactNode } from "react";
import Image from "next/image";
import localFont from "next/font/local";
import LandingMotion from "./landing-motion";
import { ghost } from "./landing-styles";
import "./landing-design.css";

const sourceCode = localFont({
  src: "../../../node_modules/@fontsource-variable/source-code-pro/files/source-code-pro-latin-wght-normal.woff2",
  weight: "200 900",
  display: "swap",
  fallback: ["JetBrains Mono", "Fira Code", "IBM Plex Mono", "monospace"],
});

export const profile = {
  github: "https://github.com/Tushar-Khandelwal-2004",
  x: "https://x.com/Beluga_69_69",
  discord: "https://discord.gg/2DdMCVvz8K",
};

export const repository = "https://github.com/Tushar-Khandelwal-2004/UNO";
const external = { target: "_blank", rel: "noopener noreferrer" };

const nav = [
  { hash: "#quick-start", label: "Quick start" },
  { hash: "#how-it-works", label: "How it works" },
  { hash: "#house-rules", label: "House rules" },
  { hash: "#faq", label: "FAQ" },
];

function Brand() {
  return (
    <a href="/" aria-label="PlayUNO home" className="inline-flex min-h-11 items-center py-[5px] focus-visible:outline-2 focus-visible:outline-offset-4">
      <Image src="/brand/logo-primary-dark.svg" alt="" width={1136} height={296} className="h-auto w-[128px]" />
    </a>
  );
}

function SocialIcons({ className = "" }: { className?: string }) {
  return (
    <div className={"arcade-socials " + className}>
      <a href={profile.github} aria-label="Open Tushar's GitHub profile" {...external}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.69.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.23 3.27.93.1-.73.39-1.23.71-1.5-2.5-.29-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.64 0c2.15-1.45 3.09-1.15 3.09-1.15.62 1.55.23 2.69.12 2.98.72.79 1.15 1.79 1.15 3.02 0 4.32-2.62 5.27-5.13 5.55.4.35.76 1.03.76 2.08v3.1c0 .3.21.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
        </svg>
        <span aria-hidden="true" className="arcade-social-tooltip arcade-label">GitHub</span>
      </a>
      <a href={profile.x} aria-label="Open Tushar's X profile" {...external}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.2L5.7 22H2.6l7.3-8.4L2.2 2h6.5l4.4 6.6L18.9 2Zm-1.1 18h1.7L7.7 3.9H5.9L17.8 20Z" />
        </svg>
        <span aria-hidden="true" className="arcade-social-tooltip arcade-label">X</span>
      </a>
      <a href={profile.discord} aria-label="Join the PlayUNO Discord" {...external}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52c-.21.38-.4.77-.58 1.17a18.1 18.1 0 0 0-5.7 0c-.18-.4-.37-.79-.58-1.17a19.8 19.8 0 0 0-4.9 1.53C.57 9.01-.27 13.53.15 17.98a19.9 19.9 0 0 0 6 3.17c.49-.66.92-1.35 1.28-2.08-.7-.26-1.36-.58-2-.95l.49-.38c3.85 1.8 8.31 1.8 12.16 0l.49.38c-.64.37-1.31.69-2.01.95.37.73.8 1.42 1.29 2.08a19.9 19.9 0 0 0 6-3.17c.49-5.15-.84-9.63-3.53-13.61ZM8.02 15.25c-1.18 0-2.15-1.07-2.15-2.38 0-1.32.95-2.39 2.15-2.39 1.2 0 2.17 1.08 2.15 2.39 0 1.31-.95 2.38-2.15 2.38Zm7.96 0c-1.18 0-2.15-1.07-2.15-2.38 0-1.32.95-2.39 2.15-2.39 1.19 0 2.16 1.08 2.15 2.39 0 1.31-.96 2.38-2.15 2.38Z" />
        </svg>
        <span aria-hidden="true" className="arcade-social-tooltip arcade-label">Discord</span>
      </a>
    </div>
  );
}

function SectionLinks({ prefix }: { prefix: string }) {
  return nav.map(({ hash, label }) => <a key={hash} className="arcade-nav arcade-label" href={prefix + hash}>{label}</a>);
}

function Footer({ prefix }: { prefix: string }) {
  return (
    <footer className="arcade-site-footer">
      <div className="arcade-wrap arcade-footer-grid">
        <div>
          <Brand />
          <p>Free multiplayer Uno in your browser. No sign in, just a room code.</p>
          <SocialIcons />
        </div>
        <nav aria-label="Product" className="arcade-footer-links">
          <h2 className="arcade-label">Product</h2>
          <SectionLinks prefix={prefix} />
          <a href={prefix ? "/#play-now" : "#quick-start"} data-entry-focus="create" className="arcade-nav arcade-label">Play now</a>
        </nav>
        <nav aria-label="Guides" className="arcade-footer-links">
          <h2 className="arcade-label">Guides</h2>
          {(["/guides", ...guides, "/about"] as const).map(path => (
            <a key={path} className="arcade-nav arcade-label" href={path}>{pages[path].name}</a>
          ))}
        </nav>
        <nav aria-label="Community" className="arcade-footer-links">
          <h2 className="arcade-label">Community</h2>
          <a className="arcade-nav arcade-label" href={profile.github} {...external}>GitHub</a>
          <a className="arcade-nav arcade-label" href={profile.x} {...external}>X</a>
          <a className="arcade-nav arcade-label" href={profile.discord} {...external}>Discord</a>
          <a className="arcade-nav arcade-label" href={repository + "/issues/new?template=bug-report.yml"} {...external}>Report a bug</a>
          <a className="arcade-nav arcade-label" href={repository + "/issues/new?template=feature-request.yml"} {...external}>Request a feature</a>
          <p>Questions or ideas? Open an issue on <a href={repository + "/issues/new/choose"} {...external}>GitHub</a> or message me on <a href={profile.x} {...external}>X</a>.</p>
        </nav>
        <nav aria-label="Legal" className="arcade-footer-links">
          <h2 className="arcade-label">Legal</h2>
          <a className="arcade-nav arcade-label" href="/terms">Terms</a>
          <a className="arcade-nav arcade-label" href="/privacy">Privacy</a>
          <p>Not affiliated with Mattel.</p>
        </nav>
      </div>
      <div className="arcade-wrap arcade-footer-bottom">
        <p>© 2026 PlayUNO</p>
        <a className="arcade-nav" href={profile.github} {...external}>Built by Tushar</a>
        <div className="flex items-center gap-4 min-[600px]:ml-auto">
          <a href="https://buymeacoffee.com/tushar_khandelwal" className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4" {...external}>
            <Image src="/brand/buy-me-a-coffee.png" alt="Buy Me a Coffee" width={545} height={153} className="h-11 w-auto" unoptimized />
          </a>
          <a className="arcade-nav arcade-label whitespace-nowrap" href="#top">Back to top</a>
        </div>
      </div>
    </footer>
  );
}

export function LandingChrome({ children, home = false }: { children: ReactNode; home?: boolean }) {
  const prefix = home ? "" : "/";
  return (
    <div id="top" tabIndex={-1} className={sourceCode.className + " arcade arcade-v3"}>
      <header className="arcade-header">
        <div className="arcade-wrap arcade-bar">
          <Brand />
          <nav aria-label="Main navigation" className="arcade-desktop-nav"><SectionLinks prefix={prefix} /></nav>
          <SocialIcons className="arcade-desktop-socials" />
          <details className="arcade-mobile-nav">
            <summary className={ghost + " cursor-pointer list-none"}>Menu</summary>
            <nav aria-label="Mobile navigation">
              <SectionLinks prefix={prefix} />
              <SocialIcons />
            </nav>
          </details>
        </div>
      </header>
      {children}
      <Footer prefix={prefix} />
      <LandingMotion />
    </div>
  );
}
