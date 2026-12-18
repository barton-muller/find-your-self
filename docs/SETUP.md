# Setup

## Run it
```
npm install
npm run dev          # http://localhost:5173
npm test             # Node: trip sync on fake hosts, date model
npx playwright install chromium   # once
npm run test:ui      # builds, serves and tests on phone and laptop sizes
```
Real local git server: in `appdev/env` run `nix develop`, then `gitea-up`; then `npm run test:host` and `npm run test:ui:host`.

## Deploy
Push to `main`: `.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages (*Settings, Pages, Source: GitHub Actions*). Repository variables `VITE_GH_CLIENT_ID`, `VITE_GH_RELAY`, `VITE_GH_APP_SLUG` and `VITE_CSP_CONNECT` are optional (see [GITHUB-SIGN-IN.md](GITHUB-SIGN-IN.md)).

## Updates from the starter
`sync-starter.yml` opens a pull request every Monday when the starter has a new release. Read it, run `npm test && npm run test:ui && npm run check:starter` on the branch, merge. By hand: `node scripts/sync-starter.mjs --dry`. The version it synced to is in `.starter.json`. This app was moved on starter `main` at commit 6046753 (after v0.3.5), so the first sync to the next release is expected to be small. Files kept out of the sync, with reasons, are in `.starter-ignore`.

## Versions
`package.json` `version` is the only version. The web app deploys on every push to `main` whatever the version. There is no Android or Mac app yet, so no release workflow (see [../TODO.md](../TODO.md)).

## Checks to run before merging
- `npm test`, `npm run test:ui`, `npm run check:starter`, `npm run build`.
- Against an older build: `node scripts/parity.mjs <old dist>` and `node scripts/perf.mjs <old dist>`. Build the old one with `git worktree add ../old-gfy <commit> && cd ../old-gfy && npm ci && npm run build`.
