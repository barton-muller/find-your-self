# Architecture

Go Find Yourself is a static single-page app (Vite, React 19, TypeScript) made from [md3-git-app-starter](https://github.com/barton-muller/md3-git-app-starter). It keeps a trip on the device (IndexedDB) and, when sync is on, in a file in a git repo the user owns. The model, the sync of trips and the views are this app's. The look, the connect and sign-in screens, themes and the test and release tooling come from the starter.

## Who owns which file
| | Files |
|---|---|
| **Starter (managed, do not edit)** | `src/AppShell.tsx`, `Dialog.tsx`, `ui.tsx`, `shell.css`, `theme.ts`, `about.ts`, `auth.ts`, `sync.ts`, `syncCore.ts`, `storage.ts`, `signedIn.ts`, `providerIcons.ts`, `gacb.ts`, `views/connect/`, `views/settings/`, `views/gacb/`, the workflows `check.yml`, `deploy.yml`, `sync-starter.yml`, `scripts/sync-starter.mjs`, `check-starter.mjs`, `tools/usage-tracker/`. List and reasons: `starter.json` in the starter, `.starter-ignore` here. |
| **Starter, but kept as this app's own copy** | `vite.config.ts` (the Content Security Policy needs the tile server, OSRM and Open-Meteo, and the PWA caches map tiles; the managed file cannot add hosts). Listed in `.starter-ignore`. |
| **This app** | `src/model.ts`, `types.ts`, `tripSync.ts`, `store.tsx`, `trips.ts`, `history.ts`, `invite.ts`, `aiBrief.ts`, `dataRepo.ts`, `authExtras.ts`, `localStore.ts`, `gfyUi.tsx`, `glyphs.tsx`, `icons.ts`, `brand.ts`, `App.tsx`, `main.tsx`, `styles.css`, everything in `views/` except the starter folders, `data-template/`, `tests/`, `tests-host/`, `scripts/` (own checks). |

Names that clash with the starter: this app's trip sync is `tripSync.ts` (the starter's `sync.ts` is the connect and config layer), its extra UI helpers are `gfyUi.tsx` (the starter has `ui.tsx`), and its local-storage helpers are `localStore.ts` (the starter's `storage.ts` is IndexedDB only).

## Data
One trip is one file, `find-your-self/trips/<slug>/plan.json`, in the user's data repo (see `types.ts`). Records (stops, legs, to-dos) have `updatedAt` and are never removed, only marked `deleted`. Merging is per record, newest wins (`mergePlans` in `tripSync.ts`).

The starter expects one file per kind and `State`, `toFiles` and friends in `model.ts`. This app does not use that sync: moving to a file per kind would have broken old installs and repos shared between old and new builds. `model.ts` has small versions of the names, only because managed code imports them (see the comment there). Sharing through gacb (Mode 2) therefore is not offered; `gacbKinds.ts` exists to satisfy the managed code.

## Browser storage (unchanged by the move)
IndexedDB `gfy-db`, store `keyval`: `trips-v1`, `plan:<id>`, `sync-cfg-v1`, plus caches (`route-cache-v1`, tile flags, weather). localStorage and sessionStorage keys start with `gfy:` (`localStore.ts`). The sign-in is in the default idb-keyval store, key `gh-auth-v1`, shared with other apps on the origin.

`sync-cfg-v1` is tidied on load (`tidy` in `store.tsx`): older versions saved no `server` for GitHub and `viaGitHub: true` for a sign-in. The starter's code needs `server` and `provider`, so both are filled in. The saved form stays readable by older builds (they treat a missing or github.com server alike).

## Start-up and sync
`StoreProvider` (`store.tsx`) loads trips, the active plan and the sync settings, finishes a sign-in the address carries (`finishSignIn` from the starter's `auth.ts`), and syncs. It exposes the API the starter's screens need (`cfg`, `setCfg`, `auth`, `refreshAuth`, `status`, `message`, `lastSynced`, `sync`) next to the trip API (`plan`, `update`, trips, undo). A sync runs 1.5 s after an edit, when the app returns to the front, when the device comes online, and every 30 s while open.

All talking to a git host goes through `git-as-backend/store` (`tripSync.ts`). Do not put host-specific code there.

## Screens
`App.tsx` puts the five views in the starter's `AppShell` (bottom bar under 600 px, rail from 600 px): Map, Timeline, Plan, To-do and Settings. Place (a stop) and Join (an invite link) are hash routes without a tab (`nav.ts`). The top bar shows the nights budget. Settings is loaded on idle so the first tap does not wait for it.

Settings uses the starter's `ConnectSteps` for the account, repo and sync, and its `Appearance` and `About`. The trip tools, invite links, version history, forecast, offline map and backup are this app's.

## Icons
Interface icons are Material Symbols through `icons.ts` (`Icon` in `gfyUi.tsx` maps this app's names to them). `glyphs.tsx` keeps a few drawn glyphs for places that cannot hold a Material Symbols SVG: the timeline's own SVG, the weather glyphs with rain drops, and Leaflet markers.

## Colours
The interface uses the mtrl theme's tokens (`--mtrl-sys-*`), under short names in `styles.css` (`--bg`, `--ink`, `--accent`...). The route colours (`--c0`..`--c7`) and the fork violet are data colours and stay fixed in light and dark.

## Tests
`npm test`: trip sync against fake hosts, and the date model. `npm run test:ui`: Playwright, phone and laptop. `npm run test:host`, `test:ui:host`: against the local Gitea in `appdev/env`. `node scripts/parity.mjs <old dist>` and `perf.mjs`: compare an older build. `npm run check:starter`: the starter's requirements.
