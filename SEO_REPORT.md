# PlayUNO search audit · 1–2 January 2027

## What to measure first

These are intent hypotheses. No search position, volume, difficulty or top-five outcome was measured. Requests for the eight specific searches below on Google, Bing and DuckDuckGo failed at the network proxy. A separate Google search for “play uno online” and a request to [Buddy Board Games](https://buddyboardgames.com/uno) were also blocked. Buddy Board Games is the owner's comparison site. Its position, page contents and competitors' gaps could not be verified.

Direct requests to playuno.xyz, robots.txt and sitemap.xml failed from the development network (CONNECT 403). This says nothing about Googlebot access. Production workflow checks and local browser tests are identified separately below. GSC Wizard required an active subscription. Current Google indexing, search performance and real-user speed remain unverified.

| Searches attempted | Destination and decision |
| --- | --- |
| play uno online | Use / for immediate play. Make room creation and joining visible on arrival. Keep invitations, practice and rules on their own guides. |
| play uno against computer · uno bots online | Prioritize /play-uno-against-computer. A solo visitor previously had to discover bots inside the lobby. Explain the four controls, seat limits, setup and practice examples. |
| uno online private room · uno with friends no download · uno online 8 players | Keep /play-uno-online-with-friends for invites and troubleshooting. Eight is a seat limit, so a separate page would repeat the same instructions. |
| uno online no login | Home now states both entry requirements and the choice between friends and bots before room creation. |
| uno stacking online · uno seven zero online | Keep the existing examples and direct homepage links to /uno-house-rules#stacking and #seven-zero. Both switches belong in the same setup guide. |

## Initial release · 1 January

[Production run 52099422441](https://github.com/Tushar-Khandelwal-2004/UNO/actions/runs/52099422441) successfully deployed and verified the realtime and frontend Workers for 9efbb87. The protocol enum, LobbyPanel selector and room-runtime handler in that release support Dumb, Moderate, Hard and Ultimate. This is deployment evidence. The interactive check used local services.

- Added one guide through the shared metadata, breadcrumb, footer and sitemap registry. Linked it from home and Guides. Updated editorial dates. The old /how-to-play redirect now leads to card instructions instead of hosting advice.
- Local production build with the canonical Host passed scripts/seo_check.mjs and scripts/check-icons.mjs. Nine unique sitemap URLs returned 200 with distinct titles and descriptions, one H1, self canonical, matching social tags, linked anchors and parseable JSON-LD. Home includes WebSite, Person and WebApplication with a free offer. Guides use BreadcrumbList. No review markup added.
- robots.txt permits public pages and lists the sitemap. Room, proof, API and socket paths are excluded. Sample room and proof pages carry noindex, preview hosts send noindex and a missing page returns 404. Blocked crawlers may never see noindex. Keep private links out of public navigation.
- Removed unused Nunito preload and bundled the Latin Source Code Pro variable font through npm after the build could not reach Google Fonts. Removed the phone image's deprecated priority flag. No game logic changed.
- The UI proof caught scrolling in the eight-player lobby at 360 × 640. Reduced the narrow-screen gap between players from 8 to 4 pixels. The lobby check then passed with the menu open.
- A second UI check found the reaction image had a zero-width container around absolutely positioned emoji. Gave the accessible image a centered box without changing timing or game behavior.
- Chromium at 360 × 800 showed no document overflow on the new guide or home. One local run recorded first contentful paint of 180 ms and 156 ms respectively. No throttling or production speed comparison. Followed Start a bot room to Quick start, created a room, checked all four options, added Dumb and started a match.
- npm run build, npm run typecheck, npm test (104 tests), smoke:settings and smoke:realtime passed.

[PR 56](https://github.com/Tushar-Khandelwal-2004/UNO/pull/56) shipped in [production run 53179850702](https://github.com/Tushar-Khandelwal-2004/UNO/actions/runs/53179850702). The deployment checked the live homepage and received HTTP 200 for the sitemap with all nine expected entries. This verifies publication only.

## Follow-up for “play uno online” · 2 January

- Moved the actual create and join form into the opening section. The old first button jumped down to the form. The homepage title and H1 now lead with playing online for free. The first paragraph explains private rooms, bots and entry requirements. Invitation URLs keep the homepage canonical.
- Kept nine public URLs. The friends guide explains how to seat eight people and join from a pasted invite. The computer guide shows the actual bot selector. A local test started an eight-seat table with one human and seven bots, using all four levels. The start link leads to room setup where a name and opponent are still required.
- Added a first-turn exercise using the game's card artwork, stacking setup instructions and a table showing both directions of a zero rotation. All four play guides offer a direct link to the form near the top. Checked section links at widths of 320, 390 and 1366 pixels.
- Load the wheel animation library only for fine pointers when motion is allowed. The phone screenshot now uses a closer responsive size, eager loading and high fetch priority. Fixed a chat display race exposed by the mobile test so reading older messages no longer depends on scroll event timing. No game rules, server or protocol changes.
- Added regression checks for the invitation canonical, guide links, mobile room entry and starting against a bot. The local production build passed the nine-page SEO audit, icon checks, type checks, 104 unit tests and both smoke suites.
- The layout test once measured a discard while it was still in flight after a player left. It now requires the card to appear before taking measurements. All 126 layout cases across seven viewport sizes passed, as did the separate desktop and mobile Uno catch checks.
- Extended the production sitemap check to read robots.txt and test each declared URL for a direct HTML response, one self canonical and no blocking robots directives. Five offline tests and a run against the local production build passed. A deployment check can detect obvious regressions. Only Search Console can confirm Google's chosen canonical and indexing status.

### Local measurements

Compared revision `9178212` and this follow-up using local production builds in Chromium. Button positions are the bottom edge in CSS pixels from the top of the page, before scrolling. A lower number means less scrolling.

| Measurement | Before | Follow-up |
| --- | ---: | ---: |
| Create button on 320 × 568 | 1,221 px | 462 px |
| Create button on 360 × 640 | 1,102 px | 442 px |
| Create button on 1366 × 768 | 1,161 px | 613 px |
| First play link on the card rules guide at 390 × 844 | 5,909 px | 494 px |
| First play link on the house rules guide at 390 × 844 | 5,577 px | 494 px |
| Encoded JavaScript at 360 × 640 | 202,315 bytes | 192,341 bytes |
| Phone screenshot at 360 × 640 | 14,820 bytes | 9,288 bytes |

Resource sizes came from the browser's Resource Timing entries 1.3 seconds after load on a touch device emulation with a pixel ratio of 2. A separate Lighthouse 13.9.1 test used three cold runs per version on localhost with mobile simulation at 412 × 823. Median transfer fell from 272 to 262 KiB. Median largest contentful paint increased from 1.06 to 1.21 seconds with the changed first screen. First contentful paint stayed near 1.06 seconds and cumulative layout shift stayed at zero. Check the new layout against field data before drawing conclusions about speed or engagement.

## Search Console after release

1. Open the playuno.xyz property. Check https://playuno.xyz/sitemap.xml under Sitemaps, submit if missing and confirm nine discovered URLs. Inspect the homepage and computer guide. Compare the indexed canonical with the declared URL, run Test live URL, check rendered links and request indexing once for changed pages as needed.
2. Review [Page indexing](https://search.google.com/search-console/index?resource_id=sc-domain%3Aplayuno.xyz) for public guides listed as crawled but unindexed, duplicate canonicals or soft 404s. Confirm that redirects such as /how-to-play lead to the intended 200 page. A redirect source can remain excluded. Check mobile Core Web Vitals and run PageSpeed Insights on home and guide if field data is sparse.
3. In [Search results](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Aplayuno.xyz), select Web and filter by the exact query `play uno online`. Check the Pages tab for the homepage. Repeat by query group using filters such as `(?i)(against (the )?computer|bots?)`, `(?i)(private room|with friends|8 players)` and `(?i)(stacking|seven zero|7-0)`. Check whether the intended URL is receiving impressions before adding any page.
4. Export the 28 complete days before the release and compare with 28 complete days after recrawling. Separate mobile and desktop in the same country. Track clicks, impressions, CTR and average position. Prioritize queries with impressions around positions 6–15 and a relevant page. Average position alone cannot confirm a fixed top-five result.
5. Repeat the searches in the target market. Record date, device, location, first five organic URLs, whether each allows immediate play and which setup questions are unanswered. Compare Buddy Board Games on the same terms and revisit priorities with those observations.

## Unpublished launch drafts

### Reddit

**I built a browser Uno table for friends who can’t all make game night**

I’m the developer of https://playuno.xyz. You can send a private link and fill empty seats with bots. I’d love feedback from phone players. Could you find the bot selector and start a round without help? This is an independent project with no Mattel affiliation.

### Product Hunt

**PlayUNO — a private Uno table in your browser**

Share one link for up to eight seats or practice against the computer. No account or download needed. I built this for quick games with friends. Try stacking or seven and zero and tell me which rule needs a clearer explanation. https://playuno.xyz

### Discord

Anyone up for a browser card game? I built https://playuno.xyz. Create a room and share the invite privately with your group. If you’re trying it solo, open Players and choose Add bot. I’d appreciate feedback on the phone layout.
