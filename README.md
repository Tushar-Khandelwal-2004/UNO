# UNO Multiplayer

Play UNO with 2–8 players in your browser. Create a room and share the invite link or room code so friends can join. No account required.

[Play online](https://playuno.xyz)

## Run locally

You’ll need Node.js 20.9 or later and npm. From the project root, install dependencies:

```sh
npm ci
```

Start the game server:

```sh
npm run dev:realtime
```

In a second terminal, start the website:

```sh
npm run dev:web
```

Open [localhost:3000](http://localhost:3000). The website connects to the game server at `http://localhost:4000` by default. To try a match on one device, join the same room from a separate browser profile or a private window.

## Project layout

| Folder | Purpose |
| --- | --- |
| `apps/web` | Next.js website |
| `apps/realtime` | Fastify and Socket.IO server for local development, plus the Cloudflare Worker for deployment |
| `packages/game-engine` | Game rules and state |
| `packages/protocol` | Shared types and message schemas |

## Checks

```sh
npm test
npm run typecheck
```
