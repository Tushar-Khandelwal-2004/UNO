import { Article } from "../article";
import { pageMetadata } from "../seo";

const path = "/guides";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Uno" accent="guides"
      intro="Learn a turn, check a house rule or get friends into the same room. Each guide uses examples from PlayUNO.">
      <section>
        <h2 className="arcade-heading">At the table</h2>
        <p className="arcade-body"><a href="/how-to-play-uno">How to play Uno</a> explains matching, action cards and why a Reverse gives you another turn with two players.</p>
        <p className="arcade-body"><a href="/uno-house-rules">Uno house rules</a> walks through draw penalties, swaps and the direction hands travel after a zero.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Before the deal</h2>
        <p className="arcade-body"><a href="/play-uno-against-computer">Play Uno against the computer</a> with one bot or fill empty seats before a group game.</p>
        <p className="arcade-body"><a href="/play-uno-online-with-friends">Play Uno online with friends</a> shows how to share an invite, join by code and reconnect to a match.</p>
        <p className="arcade-body"><a href="/play-uno-online-with-friends#join-help">Trouble joining a room?</a> Check the code, choose a valid name or find out why two tabs show the same hand.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Settle a question midgame</h2>
        <ul className="arcade-body list-disc pl-6 space-y-3">
          <li><a href="/how-to-play-uno#first-turn">Which cards match a red 5?</a></li>
          <li><a href="/how-to-play-uno#two-players">Who plays after a Reverse with two players?</a></li>
          <li><a href="/uno-house-rules#stacking">Can you put a +4 on a +2?</a></li>
          <li><a href="/uno-house-rules#seven-zero">Which way do hands move after a zero?</a></li>
          <li><a href="/how-to-play-uno#call-uno">Can you call Uno after playing your second to last card?</a></li>
        </ul>
      </section>
    </Article>
  );
}
