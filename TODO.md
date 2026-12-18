# TODO

Open
- Android and Mac app on the starter's Tauri shell and release pipeline (`release.yml`, signing key per app, loopback sign-in callbacks). Not done on purpose in the move to the starter. Needs `src-tauri/`, a Tauri identifier, the icon set, `scripts/setup-release.sh`, and removing the entries in `.starter-ignore`. Read `appdev/projects/starter-migration.md`: bundled files get a new origin, so data not synced in the old app stays behind (press Sync first).
- Travel packing list: a nice list for the To-do view, maybe a banner at the top.
- Airplane mode shows a "cannot connect" error on opening the site. Find out whether the service worker is missing the first load or this was one-off.
- Convert Plan, Place, To-do and Timeline controls to mtrl elements, view by view (see docs/DESIGN.md).
- Flush the plan to storage when the page is hidden (it is saved 300 ms after an edit, so a very fast close can lose the last change).
- Share a to-do list through gacb (Mode 2): needs a file per kind in the repo, which the trip format does not have.

Done
- Moved to md3-git-app-starter (web only). See docs/DECISIONS.md.
