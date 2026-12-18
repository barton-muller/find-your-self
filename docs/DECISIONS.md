# Decisions

Running log. Change an entry when a decision changes.

## Move to the starter
Version 1.1.0 (December 2026) moved the app onto [md3-git-app-starter](https://github.com/barton-muller/md3-git-app-starter) at its `main` after v0.3.5 (commit 6046753), which includes the fix that saves a GitLab or Codeberg repo's server. The steps and pitfalls come from `appdev/projects/starter-migration.md`, written after PlanHD.

- **Data stays as it was.** Same IndexedDB database, keys, repo folder and `plan.json` layout, so installs keep their data and old and new builds share a repo. Kept apart from the starter's file-per-kind model on purpose (see ARCHITECTURE.md).
- **Web only.** No Tauri shell and no release workflow yet (`release.yml`, `check-android`, `check-tauri`, `setup-release.sh`, `src-tauri/` are in `.starter-ignore`). The Android and Mac app are in TODO.md. The web app still deploys from `main` through the starter's `deploy.yml`.
- **Own `vite.config.ts`.** The managed one cannot add `connect-src` or `img-src` hosts (tiles, OSRM, Open-Meteo, geocoding) and has no tile cache. Starter request 3 asks for an app-owned list. Until then the file is ours; the local-test allowance (`VITE_ALLOW_LOCAL_HOST`) and `__VERSION__` were copied from the starter's.
- **Own trip sync.** The starter's `sync.ts` is for the file-per-kind model. The trip sync is `tripSync.ts`, which talks to the host through the same `git-as-backend/store`. `sync-cfg-v1` is tidied on load (server and provider filled in).
- **Connect screens from the starter.** The old sign-in panel and token form are gone. Two small changes for people: the starter files for an AI agent are added with a button (*Add AI starter files*) instead of automatically when a new repo is made, because the starter's New repo dialog has no hook for it; and the trip dates are in the top bar title as `N/M nights` without the date range.
- **gacb sharing is not offered.** It shares per-kind files; a trip is one file.
- **Theme `tealcaramel`**, the closest mtrl theme to the old teal. Route colours stay fixed.
- **Icons:** Material Symbols for the interface, the drawn glyphs kept where an SVG sits inside another SVG (timeline, weather, map markers).
- **Name:** `package.json` name is `find-your-self`, the repo's name, as `check:starter` requires.

## Lessons from the move (for the next app)
- The first-launch redirect to Settings sends `#/plan` to `#/settings` once. A test that opens `#/plan` in a fresh browser lands on Settings; open `/` first.
- Playwright cannot click `m-navigation-rail-item` (zero-size host). Click its label (`.mtrl-navigation-rail__label`).
- `vite preview` listens on `localhost` (IPv6) only: use `localhost` in URLs, or pass `--host 127.0.0.1`.
- The plan is saved 300 ms after an edit: a test that reloads at once loses the edit. Wait first.
- `getComputedStyle(...).getPropertyValue('--x')` returns a custom property already resolved, so Leaflet (SVG colour attributes, no `var()`) can take theme colours that way.
- The icon `svg` carries `width="48"`; an icon wrapper needs `svg { width:100%; height:100% }` with a fixed-size parent, or the icon overflows.
- `.starter.json` records the starter ref; with `main` it follows main, so pin a tag once the starter releases the next version.

## Product and data (before the move)
- Dates come from the nights on the active path; a fork keeps one outgoing leg active; hotel nights and overnight legs are separate (see AGENTS.md).
- Deletes are tombstones; merge per record, newest `updatedAt` wins; undo restores records with a fresh `updatedAt`.
- No accounts and no server. The data repo is the user's, private; invite links carry a token and are for family.
