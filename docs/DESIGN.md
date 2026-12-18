# Design

- **Material 3 Expressive** through [mtrl](https://md3.io): the top app bar, bottom bar and rail, dialogs, buttons, text fields and the sync steps come from the starter. Theme: `tealcaramel` by default; people can pick another, light or dark, and a contrast level in Settings, Appearance (`BRAND.theme` in `brand.ts` and the import in `main.tsx` set the default).
- **Colour:** tokens, not hex. Route colours on the map and timeline (`--c0`..`--c7`) and the fork violet are fixed on purpose: they tell routes apart, so they do not follow the theme.
- **Layout:** phone, the bottom bar (Map, Timeline, Plan, To-do, Settings) and a top bar with the nights budget, sync state, undo and redo. Laptop, a rail on the left. Map and timeline fill the space between the bars. Check every change at 412 px and 1280 px wide with no sideways scroll.
- **Plan, Place, To-do, Timeline** keep their own controls (steppers, pills, the night tile for overnight legs), styled with the theme's tokens. They are dense and edited a lot, and converting every input to an mtrl element would change focus and save behaviour. Do that view by view if wanted, with a test each.
- **Icons:** Material Symbols only (`icons.ts`). No emoji.
- **Class names:** the starter's styles use short generic names (`card`, `line`, `sub`, `actions`, `actgrid`, `sync`). This app's own classes that clashed were renamed (`gsub`, `gactions`, `lrail`); the rest are still short (`row`, `chip`, `pill`, `label`...). If the starter starts using one, rename it here with a `gfy-` prefix.
- **Text:** short plain sentences, no hype words, no emoji.
