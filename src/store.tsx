import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { get, set } from './storage';
import { applyEntry, diffEntry, sameTargets, type Entry } from './history';
import { now, uid } from './model';
import { todayStr } from './dates';
import { emptyPlan, uniquePath } from './trips';
import { planPts, prefetchOverview } from './tiles';
import { finishSignIn, freshAccess, loadAuth, type AuthState } from './auth';
import { seedPlan } from './seed';
import { configured, type DirectConfig, type SyncConfig } from './sync';
import { FOLDER, fetchRemote, mergePlans, samePlan, syncPlan } from './tripSync';
import type { Plan, TripMeta, TripsState } from './types';

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error';

interface Ctx {
  plan: Plan;
  update: (fn: (draft: Plan) => void) => void;
  setMeta: (patch: Partial<Pick<Plan, 'start' | 'end'>>) => void;
  replacePlan: (p: Plan) => void;
  resetSeed: () => void;
  cfg: SyncConfig | null;
  setCfg: (c: SyncConfig | null) => void;
  status: SyncStatus;
  message: string;
  lastSynced: number | null;
  sync: () => Promise<void>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  trips: TripsState;
  activeTrip: TripMeta;
  switchTrip: (id: string) => Promise<void>;
  newTrip: (name: string) => Promise<void>;
  renameTrip: (id: string, name: string) => void;
  archiveTrip: (id: string) => Promise<void>;
  importTrip: (name: string, path: string) => Promise<string | null>;
  auth: AuthState | null;
  authError: string;
  refreshAuth: () => Promise<void>;
  effCfg: () => Promise<DirectConfig | null>;
}

const StoreCtx = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreCtx);

const TRIPS_KEY = 'trips-v1';
const CFG_KEY = 'sync-cfg-v1';
const planKey = (id: string) => `plan:${id}`;

// Settings saved by older versions have no `server` for GitHub and may say `viaGitHub` for a sign-in. The starter's code wants both spelled out;
// the extra fields keep older builds working on the same device storage.
const tidy = (c: SyncConfig | null | undefined): SyncConfig | null => {
  if (!c || c.kind === 'gacb') return c ?? null;
  const old = c as DirectConfig & { viaGitHub?: boolean };
  const provider = old.provider ?? (old.viaGitHub ? 'github' as const : undefined);
  return { ...old, provider, server: old.server || 'https://github.com' };
};
// What the trip sync can use: a direct connection to a git host (not a gacb share).
const direct = (c: SyncConfig | null): c is DirectConfig => configured(c) && c.kind !== 'gacb';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [cfg, setCfgState] = useState<SyncConfig | null>(null);
  const [trips, setTrips] = useState<TripsState>({ active: 'main', list: [{ id: 'main', name: 'My trip' }] });
  const tripsRef = useRef<TripsState>(trips);
  const [status, setStatus] = useState<SyncStatus>('off');
  const [message, setMessage] = useState('');
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [authError, setAuthError] = useState('');
  const planRef = useRef<Plan | null>(null);
  const cfgRef = useRef<SyncConfig | null>(null);
  const busy = useRef(false);
  const undoStack = useRef<Entry[]>([]);
  const redoStack = useRef<Entry[]>([]);
  const [, setHv] = useState(0);
  const saveT = useRef<number>(0);
  const syncT = useRef<number>(0);

  planRef.current = plan;
  cfgRef.current = cfg;
  tripsRef.current = trips;

  const saveTrips = useCallback((t: TripsState) => {
    tripsRef.current = t;
    setTrips(t);
    set(TRIPS_KEY, t).catch(() => {});
  }, []);

  // The repo path of the active trip. Assigned on first use so renaming a trip never moves its file.
  const activePath = useCallback((): string => {
    const t = tripsRef.current;
    const cur = t.list.find((x) => x.id === t.active)!;
    if (cur.path?.startsWith('trips/')) return cur.path;
    const path = uniquePath(cur.name, t.list);
    saveTrips({ ...t, list: t.list.map((x) => (x.id === cur.id ? { ...x, path } : x)) });
    return path;
  }, [saveTrips]);

  // the sync settings with a usable token: for a GitHub sign-in the access token is refreshed when it is about to expire
  const effCfg = useCallback(async (): Promise<DirectConfig | null> => {
    const c = cfgRef.current;
    if (!direct(c)) return null;
    if (!c.provider) return c;
    const t = await freshAccess(c.provider);
    return t ? { ...c, token: t } : null;
  }, []);

  const runSync = useCallback(async () => {
    const base = cfgRef.current;
    const p = planRef.current;
    if (!direct(base) || !p || busy.current) return;
    busy.current = true;
    const tid = tripsRef.current.active;
    setStatus('syncing');
    try {
      const c = await effCfg();
      if (!c) throw new Error('Signed out. Sign in again in Settings.');
      const merged = await syncPlan({ ...c, path: `${FOLDER}${activePath()}` }, p);
      if (tripsRef.current.active !== tid) {
        set(planKey(tid), merged).catch(() => {});
      } else if (!samePlan(merged, planRef.current!)) {
        const cur = planRef.current!;
        const final = mergePlans(cur, merged);
        planRef.current = final;
        setPlan(final);
        set(planKey(tid), final).catch(() => {});
      }
      setLastSynced(Date.now());
      setMessage('');
      setStatus('idle');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }, [activePath, effCfg]);

  useEffect(() => {
    (async () => {
      let tr: TripsState | undefined;
      let p: Plan | undefined;
      let c: SyncConfig | undefined;
      let firstRun = false;
      try {
        c = tidy(await get<SyncConfig>(CFG_KEY)) ?? undefined;
        try {
          setAuth((await finishSignIn()) ?? (await loadAuth()));
        } catch (e) {
          setAuthError(e instanceof Error ? e.message : String(e));
          setAuth(await loadAuth());
        }
        tr = await get<TripsState>(TRIPS_KEY);
        if (!tr) {
          tr = { active: 'main', list: [{ id: 'main', name: 'Example trip' }] };
          await set(TRIPS_KEY, tr);
          firstRun = true;
        } else {
          p = await get<Plan>(planKey(tr.active));
        }
      } catch {
        /* storage unavailable */
      }
      const state: TripsState = tr ?? { active: 'main', list: [{ id: 'main', name: 'Example trip' }] };
      const initial = p ?? seedPlan();
      tripsRef.current = state;
      setTrips(state);
      planRef.current = initial;
      cfgRef.current = c ?? null;
      setPlan(initial);
      setCfgState(c ?? null);
      // first launch ever: open Settings to prompt for the setup, but leave invite links and deep links alone
      if (firstRun && /^#?\/?(plan)?$/.test(location.hash)) location.replace('#/settings');
      if (direct(c ?? null)) {
        setStatus('idle');
        runSync();
      }
      setTimeout(() => prefetchOverview(planPts(initial)).catch(() => {}), 4000);
    })();
    // keep in step without a button: on return, focus, reconnect, on leaving (flush) and every 30 s while open (also retries after an error)
    const go = () => runSync();
    const onVis = () => go();
    const tick = window.setInterval(() => document.visibilityState === 'visible' && go(), 30_000);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', go);
    window.addEventListener('online', go);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', go);
      window.removeEventListener('online', go);
    };
  }, [runSync]);

  const persist = useCallback((p: Plan) => {
    window.clearTimeout(saveT.current);
    saveT.current = window.setTimeout(() => set(planKey(tripsRef.current.active), p).catch(() => {}), 300);
    if (direct(cfgRef.current)) {
      window.clearTimeout(syncT.current);
      syncT.current = window.setTimeout(runSync, 1500);
    }
  }, [runSync]);

  const replacePlan = useCallback((p: Plan) => {
    planRef.current = p;
    setPlan(p);
    persist(p);
  }, [persist]);

  const update = useCallback((fn: (d: Plan) => void) => {
    const prev = planRef.current!;
    const d = structuredClone(prev);
    fn(d);
    const e = diffEntry(prev, d);
    if (e) {
      const top = undoStack.current[undoStack.current.length - 1];
      if (top && e.t - top.t < 1200 && sameTargets(top, e)) top.t = e.t;
      else undoStack.current.push(e);
      if (undoStack.current.length > 80) undoStack.current.shift();
      redoStack.current = [];
      setHv((v) => v + 1);
    }
    replacePlan(d);
  }, [replacePlan]);

  const step = useCallback((from: Entry[], to: Entry[]) => {
    const e = from.pop();
    if (!e) return;
    const r = applyEntry(planRef.current!, e);
    to.push(r.inverse);
    setHv((v) => v + 1);
    replacePlan(r.plan);
  }, [replacePlan]);
  const undo = useCallback(() => step(undoStack.current, redoStack.current), [step]);
  const redo = useCallback(() => step(redoStack.current, undoStack.current), [step]);

  const setMeta = useCallback((patch: Partial<Pick<Plan, 'start' | 'end'>>) => {
    update((d) => {
      Object.assign(d, patch);
      d.metaUpdatedAt = now();
    });
  }, [update]);

  const resetSeed = useCallback(() => {
    const s = seedPlan();
    const t = now();
    s.metaUpdatedAt = t;
    Object.values(s.stops).forEach((x) => (x.updatedAt = t));
    Object.values(s.legs).forEach((x) => (x.updatedAt = t));
    // tombstone anything existing so a reset propagates through sync
    const cur = planRef.current;
    if (cur) {
      Object.values(cur.stops).forEach((x) => {
        if (!s.stops[x.id]) s.stops[x.id] = { ...x, deleted: true, updatedAt: t };
      });
      Object.values(cur.legs).forEach((x) => {
        if (!s.legs[x.id]) s.legs[x.id] = { ...x, deleted: true, updatedAt: t };
      });
    }
    replacePlan(s);
  }, [replacePlan]);

  const flush = useCallback(async () => {
    window.clearTimeout(saveT.current);
    window.clearTimeout(syncT.current);
    const p = planRef.current;
    if (p) await set(planKey(tripsRef.current.active), p).catch(() => {});
  }, []);

  const loadTrip = useCallback((next: Plan) => {
    undoStack.current = [];
    redoStack.current = [];
    planRef.current = next;
    setPlan(next);
    setHv((v) => v + 1);
    window.scrollTo(0, 0);
    setTimeout(() => prefetchOverview(planPts(next)).catch(() => {}), 2000);
    if (direct(cfgRef.current)) runSync();
  }, [runSync]);

  const switchTrip = useCallback(async (id: string) => {
    const cur = tripsRef.current;
    if (id === cur.active || !cur.list.some((t) => t.id === id)) return;
    await flush();
    const next = (await get<Plan>(planKey(id)).catch(() => undefined)) ?? emptyPlan(todayStr());
    saveTrips({ ...cur, active: id });
    loadTrip(next);
  }, [flush, saveTrips, loadTrip]);

  const newTrip = useCallback(async (name: string) => {
    await flush();
    const cur = tripsRef.current;
    const id = uid();
    const plan0 = emptyPlan(todayStr());
    await set(planKey(id), plan0).catch(() => {});
    saveTrips({ active: id, list: [...cur.list, { id, name: name.trim() || 'New trip' }] });
    loadTrip(plan0);
  }, [flush, saveTrips, loadTrip]);

  const renameTrip = useCallback((id: string, name: string) => {
    const cur = tripsRef.current;
    saveTrips({ ...cur, list: cur.list.map((t) => (t.id === id ? { ...t, name } : t)) });
  }, [saveTrips]);

  const archiveTrip = useCallback(async (id: string) => {
    const cur = tripsRef.current;
    const left = cur.list.filter((t) => t.id !== id && !t.archived);
    if (!left.length) return;
    const list = cur.list.map((t) => (t.id === id ? { ...t, archived: true } : t));
    if (cur.active === id) {
      await flush();
      const next = (await get<Plan>(planKey(left[0].id)).catch(() => undefined)) ?? emptyPlan(todayStr());
      saveTrips({ active: left[0].id, list });
      loadTrip(next);
    } else saveTrips({ ...cur, list });
  }, [flush, saveTrips, loadTrip]);

  const importing = useRef(new Set<string>());
  const importTrip = useCallback(async (name: string, path: string): Promise<string | null> => {
    if (!direct(cfgRef.current)) return 'Connect a repository first.';
    if (importing.current.has(path)) return null; // a second tap while the first is still downloading
    const same = tripsRef.current.list.find((t) => t.path === path);
    if (same) { // already on this device: open it instead of adding a second copy
      if (same.archived) saveTrips({ ...tripsRef.current, list: tripsRef.current.list.map((t) => (t.id === same.id ? { ...t, archived: false } : t)) });
      await switchTrip(same.id);
      return null;
    }
    importing.current.add(path);
    try {
      const c = await effCfg();
      if (!c) return 'Signed out. Sign in again in Settings.';
      const remote = await fetchRemote({ ...c, path: `${FOLDER}${path}` });
      if (!remote) return `No plan.json found at ${path}.`;
      await flush();
      const cur = tripsRef.current;
      const id = uid();
      await set(planKey(id), remote.plan).catch(() => {});
      saveTrips({ active: id, list: [...cur.list, { id, name, path }] });
      loadTrip(remote.plan);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    } finally {
      importing.current.delete(path);
    }
  }, [flush, saveTrips, loadTrip, effCfg, switchTrip]);

  const setCfg = useCallback((c0: SyncConfig | null) => {
    const c = tidy(c0);
    cfgRef.current = c;
    setCfgState(c);
    set(CFG_KEY, c).catch(() => {});
    setMessage('');
    if (direct(c)) {
      setStatus('idle');
      runSync();
    } else setStatus('off');
  }, [runSync]);

  const refreshAuth = useCallback(async () => { setAuth(await loadAuth().catch(() => null)); }, []);

  const value = useMemo<Ctx | null>(
    () => plan && {
      plan, update, setMeta, replacePlan, resetSeed, cfg, setCfg, status, message, lastSynced, sync: runSync, undo, redo,
      trips, activeTrip: trips.list.find((t) => t.id === trips.active) ?? trips.list[0], switchTrip, newTrip, renameTrip, archiveTrip, importTrip,
      auth, authError, refreshAuth, effCfg,
      canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0,
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan, update, setMeta, replacePlan, resetSeed, cfg, setCfg, status, message, lastSynced, runSync, undo, redo, trips, switchTrip, newTrip, renameTrip, archiveTrip, importTrip, auth, authError, refreshAuth, effCfg, undoStack.current.length, redoStack.current.length],
  );
  if (!value) return <div className="boot">Loading…</div>;
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
