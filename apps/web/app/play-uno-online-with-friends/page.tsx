import Image from "next/image";
import { Article } from "../article";
import { pageMetadata } from "../seo";

const path = "/play-uno-online-with-friends";
export const metadata = pageMetadata(path);

export default function Page() {
  return (
    <Article path={path} title="Play Uno online" accent="with friends"
      intro="Create one free private room for 2 to 8 players and share the invite link or six character code with your friends. Everyone joins in a browser on a phone or computer without creating an account.">
      <section>
        <h2 className="arcade-heading">Pick one person to host</h2>
        <p className="arcade-body">If everyone presses Create room, everyone ends up at a different table. Choose one host before you begin. That person should open Quick start, type a display name and select Create room. The lobby shows the code for this particular room. Keep that tab open while everyone else joins.</p>
          <Image src="/guide/create-room.webp" width={577} height={130} alt="Create room form with Alex entered as the display name" className="mt-4 h-auto max-w-full rounded-xl" />
        <p className="arcade-body">Use a name your friends will recognize when it appears beside a hand of cards. Each name needs to be distinct within the room. If two people want to play as Sam, changing the second name to SAM will still give a conflict. Try Sam B instead.</p>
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
        <p className="arcade-body">Open the invite in the browser you plan to use for the whole game. The link fills in the room code. Enter your display name and select Join room. If you have a code instead, go to Quick start, choose Join and enter both your name and the code.</p>
        <p className="arcade-body">If a chat app opens links inside its own viewer, you can open the invite in your usual browser before joining. That way you know where to go if you need to return later. Once inside, compare the names in the lobby with the people on your call.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Agree on the rules before starting</h2>
        <p className="arcade-body">The host can open Rules while everyone gathers. Ask whether the group expects to stack draw cards and whether a seven should swap hands. Both options start off. If someone has only played with a physical deck, explain the <a href="/uno-house-rules">house rules and penalty choices</a> before changing them.</p>
        <p className="arcade-body">For a first round on phones, try a longer timer so people have time to find the draw pile and the color picker. With two people you can already start. If you expect four, wait until all four names appear. A new player cannot take an empty seat once the match begins.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Play together on a voice call</h2>
        <p className="arcade-body">Keep your usual call running alongside the game. On a phone, return to the browser after you join the call so the table stays visible. On a computer, avoid sharing your whole screen unless you want everyone to see your cards.</p>
        <ul className="arcade-body list-disc pl-6"><li>Let the host announce the chosen rules once everyone is listening.</li><li>Use names when reminding someone that it is their turn. A Reverse can change who was expecting to play.</li><li>Press the UNO button even if you shout Uno into the microphone. The call and the game are separate.</li></ul>
        <p className="arcade-body">For the first move, drag a highlighted card onto the middle pile. If you cannot find a match, draw. Keep the <a href="/how-to-play-uno">turn and action card guide</a> handy for questions about playing after a draw.</p>
      </section>
      <section>
        <h2 className="arcade-heading">Get back after a disconnect</h2>
        <p className="arcade-body">If the connection drops, give the open game a chance to reconnect. If you closed the tab, reopen the room in the same browser and profile on the same device. PlayUNO uses a guest identifier stored in that browser to recognize your seat. Typing the same name on another computer does not restore it.</p>
        <p className="arcade-body">Avoid clearing site data while trying to return. The host role can move to another player if the host disconnects, so check who has the controls when you get back. If everyone leaves, the room can expire. Ask for a fresh invite if it is gone.</p>
      </section>
      <section>
        <h2 className="arcade-heading">When someone cannot join</h2>
        <p className="arcade-body">Check the code against the current lobby first. If all eight seats are taken, a ninth person needs another table. If a friend arrived after the deal, finish the round together and arrange the next lobby before starting again.</p>
      </section>
    </Article>
  );
}
