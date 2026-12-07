import type { Metadata } from "next";
import { profile, repository } from "../landing-chrome";
import { LegalPage, LegalSection } from "../landing-legal";

export const metadata: Metadata = {
  title: "Terms of Use | PlayUNO",
  description: "Read the PlayUNO terms for guest games, acceptable use, and how to contact the project.",
  alternates: { canonical: "https://playuno.xyz/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of" accent="use">
      <LegalSection title="Playing with" accent="friends">
        PlayUNO is a free browser game. You can create or join a room with a display name and a room code. No account or sign in is required. Share your room link or code with the people you want to invite.
      </LegalSection>
      <LegalSection title="Acceptable" accent="use">
        Treat other players with respect. Do not harass players, use abusive names, cheat, bypass room restrictions, or attack or deliberately disrupt the site or its game servers.
      </LegalSection>
      <LegalSection title="Service" accent="availability">
        PlayUNO is provided as is. Games or rooms may be interrupted, changed, or removed. The project does not promise uninterrupted access or that a game can be recovered after a disconnect.
      </LegalSection>
      <LegalSection title="Independent" accent="project">
        PlayUNO is an independent project and is not affiliated with Mattel.
      </LegalSection>
      <LegalSection title="Contact and" accent="changes">
        For questions, <a href={repository + "/issues/new/choose"}>open a GitHub issue</a> or <a href={profile.x}>message Tushar on X</a>. If these terms change, we’ll update this page and its last updated date.
      </LegalSection>
    </LegalPage>
  );
}
