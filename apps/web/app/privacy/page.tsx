import type { Metadata } from "next";
import { repository } from "../landing-chrome";
import { LegalPage, LegalSection } from "../landing-legal";

export const metadata: Metadata = {
  title: "Privacy Policy | PlayUNO",
  description: "Learn what PlayUNO stores to run guest games, when rooms are cleared, and how to contact the project about your data.",
  alternates: { canonical: "https://playuno.xyz/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Your" accent="privacy">
      <LegalSection title="What we" accent="use">
        You can play without an account or sign in. The game uses the display name you enter and a random guest identifier to put you in a room and recognize you if you reconnect. Other players in your room can see your display name and preset quick messages. The server also uses room codes, settings, player connections, and game state to run the match.
      </LegalSection>
      <LegalSection title="In your" accent="browser">
        Your browser stores the guest identifier, room display names, the last room code, and your sound and vibration preferences in local storage. It briefly stores a notice if a host removes you. The other entries stay until replaced or cleared through your browser’s site data settings. PlayUNO’s app does not set cookies or load third-party analytics or advertising scripts.
      </LegalSection>
      <LegalSection title="Room" accent="retention">
        The server keeps active rooms in memory. In production, Cloudflare Durable Objects also store room snapshots so rooms can survive a restart. The game schedules cleanup after about five minutes when a room finishes or everyone disconnects. If players return to the lobby for another match, the room can stay active.
      </LegalSection>
      <LegalSection title="Hosting and" accent="sharing">
        Cloudflare serves the site and runs the current game backend. It can process requests and log technical data such as IP addresses, request URLs, and timestamps for delivery and security. Its <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a> describes how it handles that data. The older game backend on <a href="https://render.com/privacy">Render</a> can receive connections for legacy room codes. PlayUNO does not sell your data.
      </LegalSection>
      <LegalSection title="Removal and" accent="contact">
        Clear site data in your browser to remove local game data. To ask about removing information held by the project, <a href={repository + "/issues/new/choose"}>open a GitHub issue</a>. Issues are public, so leave out guest identifiers, room codes, and personal details. GitHub handles information you submit there under its own privacy policy.
      </LegalSection>
      <LegalSection title="Children and" accent="privacy">
        The game does not ask for your age, real name, or contact details. Choose a display name that does not identify you. If you are a child, ask a parent or guardian before sharing personal information. A parent or guardian can contact the project about information a child has shared.
      </LegalSection>
      <LegalSection title="Policy" accent="changes">
        If the game’s data practices change, we’ll update this page and its last updated date.
      </LegalSection>
    </LegalPage>
  );
}
