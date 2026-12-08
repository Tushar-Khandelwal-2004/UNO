# Contributing to PlayUNO

Please follow our [Code of Conduct](CODE_OF_CONDUCT.md) in project discussions and reviews.

## Run a local match

Install Node.js 24 to match CI. Clone your fork and run these commands from the repository root:

```sh
npm ci
npm run dev:realtime
```

Keep the realtime server running and start the frontend in a second terminal:

```sh
npm run dev:web
```

Open http://localhost:3000 in a regular browser window and a private window. Create a room in one, join from the invite in the other, then start a match. See the [project structure](README.md#project-structure) to find the code you need.

## Open a pull request

1. For a bug, open or find an issue with steps to reproduce it, the expected behavior, and your browser and device. For a larger change, discuss the scope in an issue first.
2. Create a branch from the latest `main` in your fork. Keep the PR focused and update tests or documentation where behavior changes.
3. Run `npm test`, `npm run typecheck`, and `npm run build`. For gameplay or networking changes, also try a local two-player match. For UI changes, include desktop and mobile screenshots where relevant.
4. Open a PR against `main` with the problem, your changes, and what you tested. Link the issue if there is one. Respond to review feedback in the PR.

Review your diff for secrets and personal data before pushing. If you find a security issue, use GitHub's [private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/privately-reporting-a-security-vulnerability) if it is enabled. Otherwise, ask the maintainer for a private contact method without sharing vulnerability details publicly.
