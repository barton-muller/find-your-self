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

// Called on every start. Finishes a sign-in the URL carries. Returns the sign-in, null when there was nothing to finish, or throws a readable message.
export async function finishSignIn(): Promise<AuthState | null> {
  const q = new URLSearchParams(location.search);
  const returning = q.has('code') || q.has('error') || q.has('installation_id');
  try {
    if (!(await auth.handleReturn()) || !returning) return null;
    return loadAuth();
  } finally {
    if (returning) window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}
