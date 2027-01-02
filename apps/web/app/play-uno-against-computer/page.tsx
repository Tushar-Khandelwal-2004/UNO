import Image from "next/image";
import { Article } from "../article";
import { primary } from "../landing-styles";
import { pageMetadata } from "../seo";

const path = "/play-uno-against-computer";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Play Uno against" accent="the computer"
      intro="Play solo against one to seven bots in your browser. Enter a nickname, select Create room, then add a bot in the lobby. You can leave the invite link unshared.">
      <div className="arcade-actions mt-5">
        <a className={primary} href="/#play-now">Start a bot room</a>
      </div>
      <section>
        <h2 className="arcade-heading">Add your opponents</h2>
        <ol className="arcade-body list-decimal pl-6 space-y-3">
          <li>Open Players in the lobby. Choose Dumb, Moderate, Hard or Ultimate in the level menu.</li>
          <li>Select Add bot. Check the level beside the new name. To change it, remove that bot and add another.</li>
          <li>You can mix levels. For example, add a Dumb bot, switch to Moderate and add another. Select Start game when you’re ready.</li>
        </ol>
        <Image src="/guide/add-bot.webp" width={388} height={174} className="mt-4 h-auto max-w-full rounded-xl"
          alt="Players tab with the level menu beside Add bot and a Remove button for each bot" />
      </section>
      <section>
        <h2 className="arcade-heading">Try two different tables</h2>
        <p className="arcade-body">Add one bot to practice <a href="/how-to-play-uno#two-players">two-player turns</a>. Play Reverse and you get another turn. Check which card you can play next before you put it down.</p>
        <p className="arcade-body">With two bots, open Rules before starting and enable <a href="/uno-house-rules#seven-zero">seven and zero</a>. A seven lets you choose between two hands. A zero moves all three hands in the direction of play.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Saving seats for friends</h2>
        <p className="arcade-body">People and bots share eight seats. For three people including you, add at most five bots. If Add bot disappears, check whether the room is full and whether you’re the host. <a href="/play-uno-online-with-friends#eight-players">Invite friends</a> before you start.</p>
      </section>
    </Article>
  );
}
