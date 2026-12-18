# Contributing to Rounds

Use Node 24 and npm. Run `nvm use`, then `npm ci`. See [the README](README.md) for setup and gameplay.

## Making a change

Create a branch from main. Use a descriptive name such as `codex/improve-history`, `feature/player-search` or `fix/countdown-entry`. Keep commits focused and write messages that describe the resulting behavior.

Open a draft pull request while work is in progress. Explain the problem, describe the resulting behavior and include screenshots for visible changes. Mark it ready for review when the applicable checks pass. Merge through a pull request when practical.

## Checks

Run these before submitting code changes.

```sh
npm run typecheck
npm test
npm run build:web
npm run test:browser:local
```

The last command builds a preview, starts a temporary local server, runs the browser scenarios and closes the server. It needs Google Chrome installed. Existing browser tests create fresh profiles and write screenshots to the system temporary directory. Tests use synthetic player names and local data.

Format changed files using the repository Prettier configuration.

```sh
npx prettier --write path/to/changed-file.tsx
```

Add behavioral tests for scoring, storage migrations and substantial interaction changes. For small styling adjustments, check the relevant layouts and document the result. Avoid tests that only restate the implementation.

## Compatibility

Preserve saved games, pending scores, settings and saved groups across updates. Keep the `rounds.v1` storage format readable or provide a migration with tests. Never change player order implicitly.

Verify scoring changes with signed values, countdown rules, custom step sizes and the six-digit score limit. Input changes should preserve pending values when switching methods. Keep controls usable with 2–20 players.

Follow [design guidelines](docs/design-guidelines.md). Respect system and app reduced-motion settings. Keep controls labelled for assistive technology.

## Dependencies and releases

Commit package-lock.json alongside dependency changes. Explain why a new dependency is needed. Keep generated native folders, signing credentials and APKs outside Git. See [release instructions](docs/release-guide.md) before making an installable update.

Contributions to Rounds are provided under the project MIT license. Keep third-party notices intact and confirm licensing before importing assets. Release signing secrets are available only to trusted tagged release jobs.
