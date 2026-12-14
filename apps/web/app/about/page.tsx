import { profile, repository } from "../landing-chrome";
import { Article } from "../article";
import { pageMetadata } from "../seo";

const path = "/about";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="About" accent="PlayUNO"
      intro="Tushar built PlayUNO because he couldn’t find a decent way to play multiplayer Uno online with friends. He wanted to send a link to the group and get everyone around the same table without asking them to create accounts.">
      <section>
        <h2 className="arcade-heading">From group chat to game</h2>
        <p className="arcade-body">A friend on a phone can tap an invite while someone at a computer enters the code from the same message. Both land in one private lobby. A display name is enough for the group to recognize who has arrived. Playing is free.</p>
        <p className="arcade-body">One question tends to come up just before the first Draw Two. Can you put another one on top? The host can settle that in the lobby. The <a href="/uno-house-rules">house rules guide</a> shows what happens with stacking on and off, along with the other choices each group can make.</p>
      </section>
      <section>
        <h2 className="arcade-heading">How the table works</h2>
        <p className="arcade-body">Next.js builds the pages you read here. React draws the controls and updates your hand as the round changes. TypeScript helps the different parts of the project agree on what a card, a move and a room look like.</p>
        <p className="arcade-body">During play, your browser keeps a connection to the game server. When you drag a card, the server checks the move and sends the result to the players. A guest identifier saved in your browser helps the room recognize you after a connection drops. The <a href="/privacy">privacy page</a> explains what stays on your device.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Report a bug or suggest a feature</h2>
        <p className="arcade-body">If something goes wrong, <a href={repository + "/issues/new?template=bug-report.yml"}>file a bug report on GitHub</a>. Include your browser, device, the room settings and what happened just before the problem. For a turn that seemed to go the wrong way, mention how many people were playing and which card came last. Leave out private invites and guest identifiers.</p>
        <p className="arcade-body">To <a href={repository + "/issues/new?template=feature-request.yml"}>request a feature</a>, describe a situation from a round and what you wish you could have done. You can also find Tushar on <a href={profile.github}>GitHub</a> and <a href={profile.x}>X</a>. PlayUNO is an independent project with no affiliation with Mattel.</p>
      </section>
    </Article>
  );
}
