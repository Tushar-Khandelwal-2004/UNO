import Image from "next/image";
import { Article } from "../article";
import { ghost, primary } from "../landing-styles";
import { pageMetadata } from "../seo";

const path = "/play-uno-online-with-friends";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Play Uno online" accent="with friends"
      intro="Create a private room for 2 to 8 players. Send a link or a six-character code. Everyone plays free in a phone or desktop browser without an account or download.">
      <div className="arcade-actions mt-5">
        <a className={primary} href="/#play-now">Create a room</a>
        <a className={ghost} href="/#join">Join with a code</a>
      </div>
      <nav aria-label="Room help" className="arcade-body">
        <a href="#eight-players">Eight players</a> · <a href="#google-meet">Google Meet</a> · <a href="#join-help">Trouble joining</a> · <a href="#rejoin">Rejoining a game</a>
      </nav>
      <section>
        <h2 className="arcade-heading">Pick one person to host</h2>
        <p className="arcade-body">If everyone presses Create room, everyone ends up at a different table. Choose one host before you begin. That person should open Quick start, type a display name and select Create room. The lobby shows the code for this particular room. Keep that tab open while everyone else joins.</p>
          <Image src="/guide/create-room.webp" width={577} height={130} alt="Create room form with Alex entered as the display name" className="mt-4 h-auto max-w-full rounded-xl" />
        <p className="arcade-body">Use a name your friends will recognize beside your cards. Each name needs to be distinct within the room. PlayUNO treats Sam and SAM as the same name.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Send a link or read out the code</h2>
          <Image src="/guide/copy-invite.webp" width={374} height={44} alt="PlayUNO room toolbar with the Copy invite button beside the room code" className="mt-4 h-auto max-w-full rounded-xl" />
        <p className="arcade-body">Choose Copy invite in the lobby and paste the link into your group chat. Send it privately because someone with the invite can try to join an open seat. If your chat contains links from previous games, pin the current one or send it with a short note identifying the host.</p>
        <p className="arcade-body">A code is handy when the group chat is on your phone but you want to play on a laptop. Read the six characters in two groups of three and say whether a character is a letter or a digit if it sounds ambiguous. Enter the whole code together without spaces.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Join from your own device</h2>
          <Image src="/guide/join-on-mobile.webp" width={332} height={199} alt="Join room form on a phone with the room code filled from an invite link" className="mt-4 h-auto max-w-full rounded-xl" />
        <p className="arcade-body">Open the invite in the browser you plan to use for the whole game. The link fills in the room code. Enter your display name and select Join room. If you have a code instead, go to Quick start, choose Join by code and enter both your name and the code. You can also paste the whole invite link into the Room code field.</p>
        <p className="arcade-body">If a chat app opens links inside its own viewer, you can open the invite in your usual browser before joining. That way you know where to go if you need to return later. Once inside, compare the names in the lobby with the people on your call.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Agree on the rules before starting</h2>
        <p className="arcade-body">The host can open Rules while everyone gathers. Ask whether the group expects to stack draw cards and whether a seven should swap hands. Both options start off. If someone has only played with a physical deck, explain the <a href="/uno-house-rules">house rules and penalty choices</a> before changing them.</p>
        <p className="arcade-body">For a first round on phones, try a longer timer so people have time to find the draw pile and the color picker. With two people you can already start. If you expect four, wait until all four names appear. A new player cannot take an empty seat once the match begins.</p>
      </section>
      <section id="eight-players" tabIndex={-1}>
        <h2 className="arcade-heading">Playing Uno with eight players</h2>
        <p className="arcade-body">The host takes the first seat, so send the same link to seven friends. Before dealing, open Players and check for 8/8. Read the names too. If someone shows as Offline, wait for them to reconnect so they get a hand.</p>
        <p className="arcade-body">Bots count toward the limit. If a friend arrives while the lobby is full, use Remove beside a bot and ask your friend to join again. If only six people can make it, you can <a href="/play-uno-against-computer">add two bots</a> or start with six.</p>
      </section>
      <section id="google-meet" tabIndex={-1}>
        <h2 className="arcade-heading">How to play Uno on Google Meet</h2>
        <p className="arcade-body">Use Meet for the call and open PlayUNO in a separate browser tab for the cards. Each player needs their own view of the table. Sharing the host’s screen would reveal their hand.</p>
        <ol className="arcade-body list-decimal pl-6">
          <li>One person creates the room. If only your players are on the call, paste the invite into the meeting chat. Otherwise send it privately.</li>
          <li>Each friend opens the link and joins with a display name. If the call is on a laptop and you want to play on your phone, type the code on the phone instead.</li>
          <li>Check the lobby names against the call before starting. Keep the game visible so you can see whose turn it is after a Reverse.</li>
        </ol>
        <p className="arcade-body">Even if everyone on the call hears you shout Uno, tap UNO in the game before playing down to one card.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Playing without a call</h2>
        <p className="arcade-body">Use the table chat during play for short messages like “One more round?” or send an emoji reaction. Everyone in the room can see what you send. Save any hints about your hand until after the round.</p>
        <p className="arcade-body">For the first move, drag a highlighted card onto the middle pile. If you cannot find a match, draw. Keep the <a href="/how-to-play-uno">turn and action card guide</a> handy for questions about playing after a draw.</p>
      </section>
      <section id="rejoin" tabIndex={-1}>
        <h2 className="arcade-heading">Get back after a disconnect</h2>
        <p className="arcade-body">If the connection drops, give the open game a chance to reconnect. If you closed the tab, reopen the room in the same browser and profile on the same device. PlayUNO uses a guest identifier stored in that browser to recognize your seat. Typing the same name on another computer does not restore it.</p>
        <p className="arcade-body">Avoid clearing site data while trying to return. The host role can move to another player if the host disconnects, so check who has the controls when you get back. If everyone leaves, the room can expire. Ask for a fresh invite if it is gone.</p>
      </section>
      <section id="join-help" tabIndex={-1}>
        <h2 className="arcade-heading">Why can’t I join my friend’s Uno room?</h2>
        <dl className="arcade-body space-y-4">
          <div>
            <dt className="font-bold">The room code doesn’t work</dt>
            <dd>Ask the host to copy a fresh invite from the current lobby. If you <a href="/#join">join with a code</a>, enter all six characters without spaces. Capitalization doesn’t matter. If the room has expired, the host needs to create another one.</dd>
          </div>
          <div>
            <dt className="font-bold">My name is rejected</dt>
            <dd>Use 1 to 20 characters. Letters, numbers, spaces, underscores and hyphens work. Leave out emoji. If Sam is taken, try Sam B.</dd>
          </div>
          <div>
            <dt className="font-bold">Both tabs show the same hand</dt>
            <dd>Two tabs in the same browser profile share a guest seat. Have the second player open the invite on their own device so each of you can keep your cards private.</dd>
          </div>
          <div>
            <dt className="font-bold">The match has started or the room is full</dt>
            <dd>If you were already playing, <a href="#rejoin">return to your seat</a>. New players can join the same lobby after someone wins and before the host deals again, provided a seat is free. Eight players fill the room.</dd>
          </div>
        </dl>
      </section>
    </Article>
  );
}
