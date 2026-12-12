import { get, set, del } from 'idb-keyval';
import { createAuth, type ProviderId } from 'git-as-backend/auth';
import { BRAND } from './brand';

// Sign in with GitHub, GitLab or Codeberg through git-as-backend (client/auth.js): PKCE, the relay swap for GitHub, token renewal.
// This file only wires it to this app's storage and address. After sign-in the app talks to the host directly with the user's token.

export type { ProviderId };
export interface AuthState { provider: ProviderId; login: string }
export interface RepoChoice { id: string; full: string; branch: string; provider: ProviderId }

// The GitHub sign-in stays in the default idb-keyval store, shared by every app on this origin, so one sign-in covers them all.
const KEY = 'gh-auth-v1';
const HOME = 'https://barton-muller.github.io/'; // one registered redirect for GitLab and Codeberg; its home page forwards back here

const auth = createAuth({
  name: 'gh-auth',
  github: {
    clientId: BRAND.auth.clientId, relay: BRAND.auth.relay, appSlug: BRAND.auth.appSlug,
    storage: { get: async () => (await get(KEY)) ?? null, set: (a: unknown) => set(KEY, a), del: () => del(KEY) },
    cleanUrl: () => `${location.pathname}#/settings`,
  },
  gitlab: BRAND.auth.gitlab ? { clientId: BRAND.auth.gitlab } : undefined,
  codeberg: BRAND.auth.codeberg ? { clientId: BRAND.auth.codeberg } : undefined,
  redirectUri: location.origin === new URL(HOME).origin ? HOME : undefined,
  cleanUrl: () => `${location.pathname}#/settings`,
});

/** The createAuth() object itself, for the shared connect panel. */
export const authApi = auth;
export const providers = auth.providers;
export const authAvailable = providers.length > 0;
export const signInWith = (id: ProviderId) => auth.signIn(id);

// The older way back from GitHub's install page: a forwarder page at the origin root reads this note.
export const rememberReturn = () => {
  try { localStorage.setItem('gh-auth-return', `${location.origin}${location.pathname}`); } catch { /* ignore */ }
};
export const installUrl = () => auth.installUrl();

export async function loadAuth(): Promise<AuthState | null> {
  const provider = await auth.active();
  return provider ? { provider, login: (await auth.login().catch(() => null)) ?? '' } : null;
}
export const clearAuth = () => auth.signOut();
// A valid access token for a provider, renewed shortly before it expires. Null when signed out.
export const freshAccess = (provider: ProviderId) => auth.client(provider)?.token() ?? Promise.resolve(null);
export const listRepos = async (): Promise<RepoChoice[]> => {
  const provider = (await auth.active())!;
  return (await auth.repos()).map((r) => ({ ...r, provider }));
};
export const createRepo = async (name: string, description?: string): Promise<RepoChoice> => {
  const provider = (await auth.active())!;
  return { ...(await auth.createRepo(name, { description })), provider };
};
// GitHub only: several files in one commit, the commits of a file, a file at a commit.
const gh = () => auth.client('github')!;
export const writeMany = (repo: string, files: Record<string, string | null>, opts: { branch?: string; message?: string }) => gh().writeMany(repo, files, opts);
export const history = (repo: string, path: string, branch?: string) => gh().history(repo, path, { branch, limit: 20 });
export async function readAt(repo: string, path: string, sha: string): Promise<string | null> {
  const f = await gh().read(repo, path, sha);
  return f && 'text' in f ? f.text : null;
}


// A small notice while a sign-in the URL carries is being finished: the token exchange takes a moment, and without it the page looks as if nothing happened.
function signInNotice(on: boolean) {
  const ID = 'signin-wait';
  document.getElementById(ID)?.remove();
  if (!on) return;
  const s = document.createElement('div');
  s.id = ID;
  s.setAttribute('role', 'status');
  s.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;background:#100f0f;color:#fffcf0;font:14px/1.2 system-ui,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.35)';
  s.innerHTML = '<style>@keyframes siw{to{transform:rotate(360deg)}}</style><span style="width:14px;height:14px;border:2px solid #fffcf0;border-top-color:transparent;border-radius:50%;animation:siw .8s linear infinite"></span>Signing in\u2026';
  document.body.append(s);
}

// Called on every start. Finishes a sign-in the URL carries. Returns the sign-in, null when there was nothing to finish, or throws a readable message.
export async function finishSignIn(): Promise<AuthState | null> {
  const q = new URLSearchParams(location.search);
  const returning = q.has('code') || q.has('error') || q.has('installation_id');
  if (returning) signInNotice(true);
  try {
    if (!(await auth.handleReturn()) || !returning) return null;
    return loadAuth();
  } finally {
    if (returning) { signInNotice(false); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  }
}
