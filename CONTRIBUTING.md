# Contributing to PlayUNO

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) in project discussions and reviews.

## Before you start

- Search [open issues](https://github.com/Tushar-Khandelwal-2004/UNO/issues) for existing reports and proposals.
- Use the [issue forms](https://github.com/Tushar-Khandelwal-2004/UNO/issues/new/choose) to report a bug or discuss a larger change. For bugs, include what you expected, steps to reproduce, and your browser and device. Hide room codes and personal details in screenshots or logs.
- Fork the repository and create a branch from the latest `main` in your fork.

## Develop and verify

Follow the [local setup](README.md#local-development) to install dependencies with Node.js 24 and run the web app and realtime server. Use the [project structure](README.md#project-structure) to find the code you need.

For code changes, run the same build, type-check, and test commands used by [CI](.github/workflows/cloudflare.yml):

```sh
npm run build:packages
npm run typecheck
npm test
npm run build:cloudflare --workspace @uno/web
```

- **Gameplay or networking changes** — Open the app in a regular window and a private window. Create a room, join via the invite, start a match, and exercise the behavior you changed in both windows.
- **UI changes** — Check the affected screens at desktop and mobile sizes. Include screenshots where they help reviewers see the change.
- **Documentation changes** — Check links and anchors, and verify commands against the repository scripts.

## Open a pull request

Open a focused PR against `main`. Describe the problem and what changed, link the issue if there is one, and summarize what you verified. Update tests or documentation when behavior changes. Review the diff for secrets and personal data before pushing.

## Report a security vulnerability

Under the repository's [Security advisories](https://github.com/Tushar-Khandelwal-2004/UNO/security/advisories), select **Report a vulnerability** if available. If the button is unavailable, ask the maintainer for a private contact method and keep vulnerability details out of public issues and comments. [GitHub's private reporting guide](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately)
