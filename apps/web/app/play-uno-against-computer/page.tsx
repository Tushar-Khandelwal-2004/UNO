import { Article } from "../article";
import { primary } from "../landing-styles";
import { pageMetadata } from "../seo";

const path = "/play-uno-against-computer";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Play Uno against" accent="the computer"
      intro="You can start a private game on your own. Enter a display name, select Create room and keep the invite link to yourself.">
      <div className="arcade-actions mt-5">
        <a className={primary} href="/#quick-start">Start a bot room</a>
      </div>
      <section>
        <h2 className="arcade-heading">Add your opponents</h2>
        <ol className="arcade-body list-decimal pl-6 space-y-3">
          <li>Open Players in the lobby. Choose Dumb, Moderate, Hard or Ultimate in the level menu.</li>
          <li>Select Add bot. Check the level beside the new name. To change it, remove that bot and add another.</li>
          <li>For a longer trip around the table, repeat for more seats. Select Start game when the lineup is ready.</li>
        </ol>
      </section>
      <section>
        <h2 className="arcade-heading">Try two different tables</h2>
        <p className="arcade-body">Add one bot to practice <a href="/how-to-play-uno#two-players">two-player turns</a>. Play Reverse and you get another turn. Check which card you can play next before you put it down.</p>
        <p className="arcade-body">With two bots, open Rules before starting and enable <a href="/uno-house-rules#seven-zero">seven and zero</a>. A seven lets you choose between two hands. A zero moves all three hands in the direction of play.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Saving seats for friends</h2>
        <p className="arcade-body">People and bots share eight seats. For three people including you, add at most five bots. If Add bot disappears, check whether the room is full and whether you’re the host. <a href="/play-uno-online-with-friends">Invite friends</a> before you start.</p>
      </section>
    </Article>
  );
}
