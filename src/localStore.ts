import { BRAND } from './brand';

// localStorage and sessionStorage under this app's prefix (keys `gfy:...`). IndexedDB is in storage.ts (managed by the starter).
const P = BRAND.storage;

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
