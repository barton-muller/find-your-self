import { createStore, del as idel, get as iget, set as iset, type UseStore } from 'idb-keyval';
import { BRAND } from './brand';

// All of this app's data lives under its own prefix, so other apps on the same origin cannot touch it
// (browser storage is shared by every page of one origin, for example barton-muller.github.io/...).
// The GitHub sign-in token is the exception: auth.ts keeps it in the default store so sites can share one sign-in.

const P = BRAND.storage;
const db: UseStore = createStore(`${P}-db`, 'keyval');

export const get = <T = unknown>(key: IDBValidKey) => iget<T>(key, db);
export const set = (key: IDBValidKey, value: unknown) => iset(key, value, db);
export const del = (key: IDBValidKey) => idel(key, db);

export const lsGet = (k: string): string | null => {
  try { return localStorage.getItem(`${P}:${k}`); } catch { return null; }
};
export const lsSet = (k: string, v: string) => {
  try { localStorage.setItem(`${P}:${k}`, v); } catch { /* ignore */ }
};
export const ssGet = (k: string): string | null => {
  try { return sessionStorage.getItem(`${P}:${k}`); } catch { return null; }
};
export const ssSet = (k: string, v: string) => {
  try { sessionStorage.setItem(`${P}:${k}`, v); } catch { /* ignore */ }
};
