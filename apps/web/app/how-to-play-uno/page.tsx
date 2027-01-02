import { Article } from "../article";
import { Card } from "../landing-scenes";
import { primary } from "../landing-styles";
import { pageMetadata } from "../seo";

const path = "/how-to-play-uno";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="How to" accent="play Uno"
      intro="Win a round of Uno by playing the last card in your hand before anyone else does. On your turn, match the color, number or symbol on the pile, play a Wild or draw.">
      <div className="arcade-actions mt-5">
        <a className={primary} href="/#play-now">Play Uno online</a>
      </div>
      <nav aria-label="Rules by topic" className="arcade-body">
        <a href="#first-turn">First turn</a> · <a href="#action-cards">Action cards</a> · <a href="#call-uno">Calling Uno</a> · <a href="#two-players">Two player rules</a>
      </nav>
      <section>
        <h2 className="arcade-heading">Set up the table</h2>
        <p className="arcade-body">You need 2 to 8 players. Create a private room and <a href="/play-uno-online-with-friends">invite friends</a>. To practice on your own, <a href="/play-uno-against-computer">add a bot</a> as the second player.</p>
        <p className="arcade-body">The host starts the round. PlayUNO deals seven cards to each player by default and turns over a number card in the middle. That card starts the discard pile. The pile beside it holds the cards you can draw. Look for the current player indicator before reaching for either pile.</p>
        <p className="arcade-body">Imagine you sit between Jo and Mia. If the order starts with you, then Jo, then Mia, you normally get another turn after Mia. A Skip, a Reverse or a draw penalty can change who goes next. Watch the table even when you have just played.</p>
      </section>
      <section id="first-turn" tabIndex={-1}>
        <h2 className="arcade-heading">Which cards match a red 5?</h2>
        <p className="arcade-body">On your first turn, drag a highlighted card onto the discard pile with your finger or mouse. Suppose the top card is a red 5 and you hold a red 9, a blue 5 and a green 8. Which two can you play?</p>
        <div className="my-4 flex justify-center gap-3" aria-hidden="true">
          <div className="w-1/5 max-w-20"><Card color="red" value={9} /></div>
          <div className="w-1/5 max-w-20"><Card color="blue" value={5} /></div>
          <div className="w-1/5 max-w-20"><Card color="green" value={8} /></div>
        </div>
        <details className="rounded-xl border border-white/40 px-4">
          <summary className="cursor-pointer py-3 font-bold text-uno-accent">Check your answer</summary>
          <p className="arcade-body pb-4">The red 9 matches the color. The blue 5 matches the number and changes the active color to blue. Keep the green 8 because it matches neither.</p>
        </details>
        <p className="arcade-body">A red Skip also works on a red 5. Jo misses a turn and Mia can play a green Skip because the symbols match. A green Reverse would fail on that red Skip because the symbols differ.</p>
      </section>
      <section>
        <h2 className="arcade-heading">What happens when you draw</h2>
        <p className="arcade-body">Suppose the pile shows a yellow 3 and you hold a blue 1 and a green 8. Take a card from the draw pile. Under the default rules, a red 6 ends your turn automatically because it matches neither yellow nor 3. You keep that card for later.</p>
        <p className="arcade-body">Draw a yellow 6 instead and you have a choice. You can play the yellow 6 or pass and keep it. Once you draw, you cannot play a card you already held. You cannot keep tapping the pile to hunt for a better card. If you see several cards arrive on one draw, check whether the host enabled draw until playable or you picked up a penalty.</p>
      </section>
      <section id="action-cards" tabIndex={-1}>
        <h2 className="arcade-heading">Five action cards in play</h2>
        <p className="arcade-body"><strong>Skip.</strong> Play a blue Skip on a blue 4. Jo misses a turn and Mia plays next. This is especially useful when Jo has one card left. Check what color you are leaving for Mia before you commit.</p>
        <p className="arcade-body"><strong>Reverse.</strong> Play a yellow Reverse on a yellow 8. With the same three seats, the order now runs from you to Mia to Jo. The new direction lasts until another Reverse changes it. Mia could play a red Reverse immediately and send the turn straight back to you.</p>
        <p className="arcade-body"><strong>Draw Two.</strong> Play a green Draw Two on a green 6. With stacking off, Jo takes two cards and loses a turn. Mia plays on the green Draw Two. She can match green or put down another Draw Two, but Jo’s penalty has already been paid.</p>
        <p className="arcade-body"><strong>Wild.</strong> You have a Wild and several blue numbers on a red pile. Play the Wild and choose blue. Jo can now play any blue card or a Wild. You may also choose red if you want to keep the current color.</p>
        <p className="arcade-body"><strong>Wild Draw Four.</strong> On a red 8, play this card and choose yellow. Jo takes four and misses a turn under the default rules. Mia faces yellow. PlayUNO allows this move even if you hold a red card. There is no challenge step here.</p>
      </section>
      <section id="call-uno" tabIndex={-1}>
        <h2 className="arcade-heading">Call Uno with two cards in hand</h2>
        <p className="arcade-body">On your turn with two cards, tap UNO before playing the card that will leave you with one. Saying it on a voice call is fun, but only the button tells the game. If you forget, tap UNO as soon as you notice you have one card left.</p>
        <p className="arcade-body">Another player can use Catch UNO while the missed call is available. If they get there first, you draw four cards by default. That leaves you with five in total. In a room with the smaller penalty, you would have three. Simply holding one card after a successful call gives opponents no penalty to claim.</p>
      </section>
      <section id="two-players" tabIndex={-1}>
        <h2 className="arcade-heading">Uno rules for two players</h2>
        <p className="arcade-body">With two players, Reverse works like Skip. If you play either one, you get another turn. You still need a legal match for your next card.</p>
        <table className="arcade-body w-full text-left">
          <caption className="text-left pb-3">Who plays next under the default rules if you still have cards left?</caption>
          <thead><tr className="border-b border-white/40"><th scope="col" className="pr-4">You play</th><th scope="col">What happens next</th></tr></thead>
          <tbody>
            {[
              ["Number", "Jo plays on that color or number, or uses a Wild."],
              ["Skip or Reverse", "Jo misses a turn. You play again."],
              ["Draw Two", "Jo draws two. You play again."],
              ["Wild", "You pick a color. Jo plays next."],
              ["Wild Draw Four", "You pick a color. Jo draws four. You play again."],
            ].map(([card, effect]) => (
              <tr className="border-b border-white/20 align-top" key={card}>
                <th scope="row" className="py-2 pr-4">{card}</th>
                <td className="py-2">{effect}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="arcade-body">If you enable <a href="/uno-house-rules#stacking">stacking</a>, Jo can answer your Draw Two with another Draw Two. Now you face four cards. If you take them, Jo gets the next turn.</p>
        <p className="arcade-body">Try this finish. The pile is red and you hold a red Reverse and a blue Reverse. Call Uno, play the red Reverse, then play the blue one on the matching symbol. You win without giving Jo a chance to change the color. Replace that blue Reverse with a blue 2 and the same plan fails because the 2 has no match.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Finish the round</h2>
        <p className="arcade-body">Your last card can be an action card. In PlayUNO, playing your last card ends the round immediately. If you go out on a Draw Two, Jo draws nothing and cannot stack another Draw Two. A final 7 wins before any hand swap. For a Wild, you still need to choose a color to complete the move.</p>
        <p className="arcade-body">Two common mistakes are waiting for a turn after a plain Wild and assuming you can answer any draw penalty with another draw card. Before a rematch, check the <a href="/uno-house-rules">stacking and hand swap examples</a> so you know exactly which replies the room allows.</p>
      </section>
    </Article>
  );
}
