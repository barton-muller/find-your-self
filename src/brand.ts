export const BRAND = {
  name: 'Go Find Yourself',
  short: 'Find Yourself',
  tagline: 'A trip planner for routes that branch.',
  // Names this app's data in the browser. Sites on one origin (for example several github.io project pages) share browser storage,
  // so every app that runs there needs its own value. The GitHub sign-in token is shared on purpose.
  storage: 'gfy',
  // The mtrl theme the app starts with. People can change it in Settings, Appearance.
  theme: 'tealcaramel',
  // This app's folder in a data repo that other apps may share. Repos created from the app keep trips under it.
  folder: 'find-your-self',
  repo: 'https://github.com/barton-muller/find-your-self',
  fork: 'https://github.com/barton-muller/find-your-self/fork',
  guide: 'https://github.com/barton-muller/find-your-self/blob/main/docs/MAKE-YOUR-OWN.md',
  syncGuide: 'https://github.com/barton-muller/find-your-self/blob/main/docs/SYNC-AND-AI.md',
  tokenGuide: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token',
  // "Sign in with GitHub" needs these three public values; forks must replace them with their own or leave them empty to turn it off (see docs/GITHUB-SIGN-IN.md). Set them here, or as VITE_GH_CLIENT_ID, VITE_GH_RELAY and VITE_GH_APP_SLUG at build time.
  auth: {
    clientId: (import.meta.env?.VITE_GH_CLIENT_ID as string | undefined) || 'Iv23li69aGBxYokv1i8f', // GitHub App client ID
    relay: (import.meta.env?.VITE_GH_RELAY as string | undefined) || 'https://pages-storage-active.barton-fna.workers.dev', // any Worker address works; set VITE_GH_RELAY to use another
    appSlug: (import.meta.env?.VITE_GH_APP_SLUG as string | undefined) || 'git-as-backendbm', // GitHub App name in its URL: github.com/apps/<slug>
    gitlab: 'ffcb956a1702528e0e6c21af6a4d744822ad3d4ff91677bb9919436dec61a263', // public OAuth app IDs for GitLab and Codeberg, no secret; empty turns the button off
    codeberg: '9eaa1081-32a6-4969-8ffd-c4e69daa65e2',
  },
} as const;
