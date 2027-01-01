# PlayUNO search audit · 1 January 2027

## What to measure first

These are intent hypotheses. No search position, volume, difficulty or top-five outcome was measured. Requests for all eight searches below on Google, Bing and DuckDuckGo failed at the network proxy. Direct requests to playuno.xyz, robots.txt and sitemap.xml also failed (CONNECT 403). This says nothing about Googlebot access. GSC Wizard returned subscription_required. Competitor listings, Google indexing and field performance remain unverified.

| Searches attempted | Destination and decision |
| --- | --- |
| play uno against computer · uno bots online | Prioritize /play-uno-against-computer. A solo visitor previously had to discover bots inside the lobby. Explain the four controls, seat limits, setup and practice examples. |
| uno online private room · uno with friends no download · uno online 8 players | Keep /play-uno-online-with-friends for invites and troubleshooting. Eight is a seat limit, so a separate page would repeat the same instructions. |
| uno online no login | Home now states both entry requirements and the choice between friends and bots before room creation. |
| uno stacking online · uno seven zero online | Keep the existing examples and direct homepage links to /uno-house-rules#stacking and #seven-zero. Both switches belong in the same setup guide. |

## Evidence and changes

[Production run 52099422441](https://github.com/Tushar-Khandelwal-2004/UNO/actions/runs/52099422441) successfully deployed and verified the realtime and frontend Workers for 9efbb87. The protocol enum, LobbyPanel selector and room-runtime handler in that release support Dumb, Moderate, Hard and Ultimate. This is deployment evidence. The interactive check used local services.

- Added one guide through the shared metadata, breadcrumb, footer and sitemap registry. Linked it from home and Guides. Updated editorial dates. The old /how-to-play redirect now leads to card instructions instead of hosting advice.
- Local production build with the canonical Host passed scripts/seo_check.mjs and scripts/check-icons.mjs. Nine unique sitemap URLs returned 200 with distinct titles and descriptions, one H1, self canonical, matching social tags, linked anchors and parseable JSON-LD. Home includes WebSite, Person and WebApplication with a free offer. Guides use BreadcrumbList. No review markup added.
- robots.txt permits public pages and lists the sitemap. Room, proof, API and socket paths are excluded. Sample room and proof pages carry noindex, preview hosts send noindex and a missing page returns 404. Blocked crawlers may never see noindex. Keep private links out of public navigation.
- Removed unused Nunito preload and bundled the Latin Source Code Pro variable font through npm after the build could not reach Google Fonts. Replaced the phone image's deprecated priority flag with preload. No game logic changed.
- The UI proof caught scrolling in the eight-player lobby at 360 × 640. Reduced the narrow-screen gap between players from 8 to 4 pixels. The lobby check then passed with the menu open.
- A second UI check found the reaction image had a zero-width container around absolutely positioned emoji. Gave the accessible image a centered box without changing timing or game behavior.
- Chromium at 360 × 800 showed no document overflow on the new guide or home. One local run recorded first contentful paint of 180 ms and 156 ms respectively. No throttling or production speed comparison. Followed Start a bot room to Quick start, created a room, checked all four options, added Dumb and started a match.
- npm run build, npm run typecheck, npm test (104 tests), smoke:settings and smoke:realtime passed.

## Search Console after release

1. Verify the playuno.xyz domain property via DNS if needed. Submit https://playuno.xyz/sitemap.xml and confirm nine discovered URLs. Inspect home and the new guide, run Live Test, check rendered links and selected canonical, then request indexing once.
2. Review Page indexing for unexpected exclusions, duplicate canonicals and soft 404s. Check mobile Core Web Vitals and run PageSpeed Insights on home and guide if field data is sparse.
3. Export Web performance for the last 28 settled days and prior 28 by query, page, device and country. Repeat four weeks after indexing. Track impressions, clicks, CTR and average position by group. Investigate queries with impressions around positions 6–15 first. Check competing URLs before adding content.
4. Repeat the searches in the target market. Record date, device, location, first five organic URLs, whether each allows immediate play and which setup questions are unanswered. Revisit priorities with those observations.

## Unpublished launch drafts

### Reddit

**I built a browser Uno table for friends who can’t all make game night**

I’m the developer of https://playuno.xyz. You can send a private link and fill empty seats with bots. I’d love feedback from phone players. Could you find the bot selector and start a round without help? This is an independent project with no Mattel affiliation.

### Product Hunt

**PlayUNO — a private Uno table in your browser**

Share one link for up to eight seats or practice against the computer. No account or download needed. I built this for quick games with friends. Try stacking or seven and zero and tell me which rule needs a clearer explanation. https://playuno.xyz

### Discord

Anyone up for a browser card game? I built https://playuno.xyz. Create a room and share the invite privately with your group. If you’re trying it solo, open Players and choose Add bot. I’d appreciate feedback on the phone layout.
