import { Article } from "../article";
import { primary } from "../landing-styles";
import { pageMetadata } from "../seo";

const path = "/uno-house-rules";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Uno" accent="house rules"
      intro="To play Uno online with stacking or the 7-0 rule, create a room and open Rules before the deal. Switch on Stack draw cards, Seven and zero or both. Both are off by default.">
      <div className="arcade-actions mt-5">
        <a className={primary} href="/#play-now">Create a room</a>
      </div>
      <nav aria-label="House rules by topic" className="arcade-body">
        <a href="#stacking">Stacking</a> · <a href="#draw-until-playable">Draw until playable</a> · <a href="#seven-zero">Seven and zero</a>
      </nav>
      <section>
        <h2 className="arcade-heading">Choose a starting point</h2>
        <p className="arcade-body">Open Rules in the lobby. For a first game, leave the settings alone and teach everyone <a href="/how-to-play-uno">how a normal turn works</a>. For the next game, change the one thing that caused the most discussion. If someone tried to answer a Draw Two with another Draw Two, start with stacking.</p>
        <ul className="arcade-body list-disc pl-6"><li>Starting hand. Seven cards each.</li><li>Turn timer. Thirty seconds.</li><li>Draw card stacking. Off.</li><li>Missed Uno penalty. Four cards.</li><li>Draw until playable. Off.</li><li>Seven and zero. Off.</li></ul>
      </section>
      <section>
        <h2 className="arcade-heading">Starting hand size</h2>
        <p className="arcade-body">Deal anywhere from five to ten cards per person. The setting applies to everyone. Five is a useful choice for a practice deal because a new player has fewer symbols to learn at once. Ten gives each player more possibilities to compare before deciding which color to leave on the pile.</p>
        <p className="arcade-body">Suppose your first five cards are all red or blue numbers and you face a green Skip on your first turn. You would normally need to draw. If the host dealt a larger hand, you might also have a yellow Skip that lets you change the color immediately. A bigger hand means more cards to shed, but it can also save you from drawing early.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Turn timer</h2>
        <p className="arcade-body">Choose 15, 30, 45 or 60 seconds, or switch the timer off. Try 15 seconds when everyone knows the controls and wants quick decisions. Give people a minute if they are learning to drag cards on a phone. Turn it off if you want to talk through possible moves together.</p>
        <p className="arcade-body">Allow time for decisions after you pick a card. For example, with seven and zero enabled, playing a seven opens a choice of players. If time runs out while you are deciding, the game picks a random swap for you. A short timer can turn a carefully saved seven into a very different trade.</p>
      </section>
      <section id="stacking" tabIndex={-1}>
        <h2 className="arcade-heading">Can you stack a +4 on a +2?</h2>
        <p className="arcade-body">No. While a penalty is pending, a Draw Two (+2) can only be answered with another +2. A Wild Draw Four (+4) can only be answered with another +4. Matching the color won’t work. Once someone draws the penalty, normal matching resumes.</p>
        <p className="arcade-body">With stacking off, a Draw Two costs the next player two cards and a turn. Turn stacking on and that player can answer with another Draw Two instead. Each reply adds its full value to the total. The first player who takes the pile pays the whole amount and the turn moves on.</p>
        <p className="arcade-body">For example, Ali plays a red Draw Two. Bea replies with a blue Draw Two. Chen now faces four cards. A Wild Draw Four would normally work on blue, but it cannot answer this stack. Chen can play another Draw Two to send six along or draw four. If Chen pays, the active color is still blue.</p>
        <p className="arcade-body">Wild Draw Fours form their own stack. If Ali chooses green and Bea answers with another Wild Draw Four and chooses yellow, Chen faces eight cards. A yellow Draw Two cannot help. After Chen draws, yellow is the color to match. Use stacking when your group likes saving a card for defense.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Missed Uno penalty</h2>
        <p className="arcade-body">Choose two or four extra cards. This setting changes the cost of a successful catch. It has no effect on the amount printed on a draw card. Two is a good choice when people are still getting used to pressing UNO before they play down to one card.</p>
        <p className="arcade-body">Imagine Bea forgets to call and Ali presses Catch UNO first. With the smaller penalty Bea goes from one card to three. With the default she goes from one to five. If Bea spots the mistake and calls before Ali catches her, she keeps the single card. The penalty rewards someone who notices the missed call.</p>
      </section>
      <section id="draw-until-playable" tabIndex={-1}>
        <h2 className="arcade-heading">Draw until playable</h2>
        <p className="arcade-body">Normally a draw that gives you no legal move ends your turn. Switch this on if you want a player who draws to keep looking for a match. The game takes the cards together, so you only need to use the draw pile once.</p>
        <p className="arcade-body">On a red 6, imagine you draw a blue 3, a yellow 8 and a green 6 in that order. The first two stay in your hand. The green 6 matches by number, so drawing stops. You can play only that final card or pass and keep it. With the setting off, you would have stopped at the blue 3.</p>
        <p className="arcade-body">This option can make a single unlucky turn expensive. A stack is a separate debt. If you owe four cards, drawing a playable card halfway through that penalty does not cancel the rest.</p>
      </section>
      <section id="seven-zero" tabIndex={-1}>
        <h2 className="arcade-heading">How the 7-0 rule works</h2>
        <p className="arcade-body">One switch enables both moves. Play a seven and choose someone to exchange hands with. Say you have six cards including a playable seven and Chen has two. After you play the seven, Chen receives your five remaining cards and you get Chen’s two. You know the size of the hand you will get, but you cannot inspect it first.</p>
        <p className="arcade-body">A zero moves every hand one seat in the direction of play. Say Ali plays a zero and has five cards left. Bea has four cards and Chen has two. If Bea goes next, she gets Ali’s five cards. If a Reverse changed the direction, Chen gets them instead.</p>
        <table className="arcade-body w-full text-left">
          <caption className="pb-3 text-left font-bold">Cards each player holds after Ali plays a zero</caption>
          <thead>
            <tr className="border-b border-white/40">
              <th scope="col">Player</th>
              <th scope="col" className="px-3">Bea next</th>
              <th scope="col">Chen next</th>
            </tr>
          </thead>
          <tbody>
            {[["Ali", 2, 4], ["Bea", 5, 2], ["Chen", 4, 5]].map(([name, forward, reverse]) => (
              <tr key={name} className="border-b border-white/20">
                <th scope="row" className="py-2">{name}</th>
                <td className="px-3">{forward}</td>
                <td>{reverse}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="arcade-body">With two players both moves exchange hands. With more players a zero can give a small hand to the person you least want to help. Check the direction before you play. If the seven or zero is your final card, you win immediately.</p>
      </section>
      <section>
        <h2 className="arcade-heading">What the room cannot do</h2>
        <p className="arcade-body">There is no jump in option for playing an identical card out of turn, no mixed stacking and no separate switch for sevens alone. If your group usually plays with those rules, mention the differences when you <a href="/play-uno-online-with-friends">send the room invite</a>.</p>
      </section>
    </Article>
  );
}
