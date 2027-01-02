# PlayUNO

Play Uno online for free in a desktop or mobile browser. Each private room seats 2 to 8 players. Invite friends, add bots or mix both. No login or download required.

**[PlayUNO at playuno.xyz](https://playuno.xyz/)** · [Join with a room code](https://playuno.xyz/#join)

## How to play

1. Enter a display name in **Quick start** and choose **Create room**.
2. Select **Copy invite** and send the link to your friends. They can also choose **Join by code**. To [play against the computer](https://playuno.xyz/play-uno-against-computer), choose a level under **Players** and select **Add bot**.
3. Set the house rules in the lobby and select **Start game** when everyone is ready. You can start with just one opponent, including a bot.
4. Match the top card by color, number, or symbol, or play a Wild. Tap **UNO** before playing down to one card. The first player to empty their hand wins.

The table supports drag-and-drop card play, emoji reactions, live chat, and automatic reconnection after a temporary disconnect.

If you are hosting a call, [set up a private table without showing your hand](https://playuno.xyz/play-uno-online-with-friends#google-meet). For a game with just one friend, [check who plays next after each action card](https://playuno.xyz/how-to-play-uno#two-players).

### Room settings

| Setting | Default | Options |
| --- | --- | --- |
| Starting hand | 7 cards | Deal 5–10 cards per player |
| Turn timer | 30 seconds | Off, 15, 30, 45, or 60 seconds |
| UNO penalty | 4 cards | Draw 2 or 4 cards for missing UNO |
| Stack draw cards | Off | Stack a Draw Two on a Draw Two or a Wild Draw Four on a Wild Draw Four |
| Draw until playable | Off | Keep drawing until a playable card appears |
| Seven and zero | Off | A 7 swaps hands with another player. A 0 rotates all hands. |

See the [house rules guide](https://playuno.xyz/uno-house-rules) for examples of how penalties and swaps work.

## Local development

Use Node.js 24 to match CI. The root package declares Node.js 20.9 as its minimum. Run these commands from the repository root:

```sh
npm ci
npm run dev:realtime
```

Leave the game server running and start the web app in a second terminal:

```sh
npm run dev:web
```

Open [localhost:3000](http://localhost:3000). To test a match on one device, create a room in your regular browser window and join it in a private window or a separate browser profile.

The default setup needs no environment variables. The local game server listens on port 4000, and its health endpoint is [localhost:4000/health](http://localhost:4000/health). If you change the ports, set `PORT` on the game server, `NEXT_PUBLIC_REALTIME_URL` on the web app, and `WEB_ORIGIN` on the game server to match your frontend origin.

## Project structure

| Path | What it does |
| --- | --- |
| [apps/web](apps/web) | Next.js, React, and Tailwind CSS frontend for the lobby and game table |
| [apps/realtime](apps/realtime) | Fastify and Socket.IO for local development, plus a Cloudflare Worker for production WebSocket connections |
| [packages/game-engine](packages/game-engine) | Game rules, legal moves, and state transitions |
| [packages/protocol](packages/protocol) | Shared TypeScript types and validation schemas for room settings and messages |

The server validates moves and sends each player a view of the room that includes their own hand and their opponents’ card counts.

## Tests and builds

Run these from the repository root before opening a pull request:

```sh
npm test
npm run typecheck
npm run build
```

Tests cover game rules, room settings, real-time behavior, and table layout. The [scripts](scripts) directory also contains real-time and settings smoke checks and a Playwright script for verifying the game table at different viewport sizes. Run `node scripts/seo_check.mjs` to build and check the public pages, sitemap, robots rules, structured data and start links locally.

## Pull request previews

For branches in this repository targeting `main`, open **View deployment** on the PR's **cloudflare-staging** deployment or use the [shared preview](https://uno-frontend-staging.uno-web.workers.dev). Check the latest deployment's commit before testing. Each deployment replaces the shared frontend and realtime Workers, so another PR can change what you see at that URL. Staging has its own rooms and player counts.

After the build checks pass, GitHub Actions deploys both Workers and runs [a browser test](scripts/preview-smoke.mjs) that creates a room, joins from a second browser session, and starts a game. Fork and Dependabot PRs run build checks only. Vercel Git deployments are limited to `main`.

The preview job uses the repository�s `CLOUDFLARE_ACCOUNT_ID` and a separate `CLOUDFLARE_STAGING_API_TOKEN` with Workers Scripts edit access for `uno-frontend-staging` and `uno-realtime-staging`. Keep the production token scoped to production. If the staging token is missing, the workflow runs the build checks and warns that the preview was skipped. After adding the repository secret, re-run all jobs on the PR.

## Production deployment

[playuno.xyz](https://playuno.xyz) runs on Cloudflare Workers. OpenNext packages the Next.js frontend, while a separate Worker handles WebSocket connections and uses Durable Objects to store room state and track online presence.

The [GitHub Actions workflow](.github/workflows/cloudflare.yml) runs tests, type checks, and a Cloudflare build on pull requests to `main`. On pushes to `main`, it deploys the realtime Worker first, checks its health and presence endpoints, then deploys and verifies the frontend.

The [sitemap check](scripts/verify_sitemap.py) compares the deployed URLs and dates with the release, reads robots.txt and checks each public page for HTTP 200, a self canonical and indexing restrictions. A Cloudflare challenge makes the probe inconclusive. Run its offline tests with `python3 -B -m unittest discover -s scripts -p 'test_*.py'`.

## Contributing

See the [contributing guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

## License

The project is licensed under the [MIT License](LICENSE).
