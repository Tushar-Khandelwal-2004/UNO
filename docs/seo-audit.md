# PlayUNO production build audit, 14 December 2026

Before edits, curl against next start on port 3411 returned 200 directly for every row. All four pages included meaningful HTML without scripts, one H1, a self canonical on https://playuno.xyz and no noindex. Home linked all three inner pages directly. Inner pages linked home and both policies.

| Path | Title | Description | H1 | Open Graph |
| --- | --- | --- | --- | --- |
| / | Play UNO Online With Friends for Free \| PlayUNO | Play UNO online for free in private rooms for 2–8 players. Create a private room, share an invite link, and play on desktop or mobile without signing in. | Play UNO online with friends | Matching title, description and URL, website, PlayUNO, /brand/link-preview.png 1698 × 789 with alt |
| /how-to-play | How to Play UNO Online With Friends \| PlayUNO | See how to create a private PlayUNO room, invite friends on mobile, and set house rules. Learn when to call UNO and how to catch a missed call. | How to play UNO with friends | None |
| /privacy | Privacy Policy \| PlayUNO | Learn what PlayUNO stores to run guest games, when rooms are cleared, and how to contact the project about your data. | Your privacy | None |
| /terms | Terms of Use \| PlayUNO | Read the PlayUNO terms for guest games, acceptable use, and how to contact the project. | Terms of use | None |

Static robots.txt allowed everything and linked the absolute sitemap. Static sitemap.xml listed these four URLs without dates. Neither structured data nor a preview header appeared. /room/ABC123 and /room/bad both returned 200 with Joining room, no H1 and no robots restriction. /proof/cards was also indexable with H1 UNO card proof. These three inherited UNO Rooms and Play UNO with friends using a room code. None had canonical or OG tags. /missing returned the default 404 with noindex and no navigation.

Live HTTP apex redirected once by 301 to HTTPS (200, Cloudflare). www.playuno.xyz failed DNS resolution. The production Worker route covers the apex only. No Vercel alias was referenced.
