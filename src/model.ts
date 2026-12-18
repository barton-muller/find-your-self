import { diffDays, parseDate } from './dates';
import type { Leg, Plan, Stop, Todo, TransportOption } from './types';

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
export const now = () => Date.now();

export const liveStops = (p: Plan): Stop[] => Object.values(p.stops).filter((s) => !s.deleted);
export const liveLegs = (p: Plan): Leg[] =>
  Object.values(p.legs).filter((l) => !l.deleted && !p.stops[l.from]?.deleted && !p.stops[l.to]?.deleted);

export const outs = (p: Plan, id: string) => liveLegs(p).filter((l) => l.from === id);
export const ins = (p: Plan, id: string) => liveLegs(p).filter((l) => l.to === id);

export const chosenOption = (l: Leg): TransportOption | null =>
  l.options.find((o) => o.id === l.chosen) ?? l.options[0] ?? null;
export const legOvernight = (l: Leg) => !!chosenOption(l)?.overnight;
// Days between leaving the origin stop and arriving at the next one, beyond the origin's nights: an overnight ride is its own night.
export const legExtra = (l: Leg) => (chosenOption(l)?.extraDays ?? 0) + (legOvernight(l) ? 1 : 0);

export const activeOutLeg = (p: Plan, id: string): Leg | null => {
  const o = outs(p, id);
  if (!o.length) return null;
  const s = p.stops[id];
  return o.find((l) => l.id === s.activeOut) ?? o[0];
};

export interface Schedule {
  path: string[];
  onPath: Set<string>;
  activeLegs: Set<string>;
  arrive: Record<string, number>;
}

export const schedule = (p: Plan): Schedule => {
  const path: string[] = [];
  const onPath = new Set<string>();
  const activeLegs = new Set<string>();
  const arrive: Record<string, number> = {};
  let cur: string | undefined = p.stops[p.startId] && !p.stops[p.startId].deleted ? p.startId : liveStops(p)[0]?.id;
  let t = 0;
  while (cur && !onPath.has(cur)) {
    path.push(cur);
    onPath.add(cur);
    arrive[cur] = t;
    const l = activeOutLeg(p, cur);
    if (!l) break;
    activeLegs.add(l.id);
    t += p.stops[cur].nights + legExtra(l);
    cur = l.to;
  }
  // off-path nodes: Kahn order, earliest arrival over scheduled predecessors
  const stops = liveStops(p);
  const legs = liveLegs(p);
  const indeg: Record<string, number> = {};
  stops.forEach((s) => (indeg[s.id] = 0));
  legs.forEach((l) => (indeg[l.to]++));
  const q = stops.filter((s) => indeg[s.id] === 0).map((s) => s.id);
  while (q.length) {
    const id = q.shift()!;
    for (const l of legs.filter((x) => x.from === id)) {
      if (!onPath.has(l.to) && arrive[id] !== undefined) {
        const c = arrive[id] + p.stops[id].nights + legExtra(l);
        if (arrive[l.to] === undefined || c < arrive[l.to]) arrive[l.to] = c;
      }
      if (--indeg[l.to] === 0) q.push(l.to);
    }
  }
  return { path, onPath, activeLegs, arrive };
};

export interface Branch {
  leg: Leg;
  stops: string[];
  merge: string | null;
  nights: number;
  delta: number | null;
  active: boolean;
}

export const branchesOf = (p: Plan, s: Schedule, forkId: string): Branch[] => {
  const fork = p.stops[forkId];
  const active = activeOutLeg(p, forkId);
  return outs(p, forkId).map((leg) => {
    let t = (s.arrive[forkId] ?? 0) + fork.nights + legExtra(leg);
    const seen = new Set<string>([forkId]);
    const list: string[] = [];
    let cur: string | null = leg.to;
    let merge: string | null = null;
    let nights = 0;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      if (ins(p, cur).length > 1) {
        merge = cur;
        break;
      }
      list.push(cur);
      nights += p.stops[cur].nights;
      const nl = activeOutLeg(p, cur);
      if (!nl) {
        cur = null;
        break;
      }
      t += p.stops[cur].nights + legExtra(nl);
      cur = nl.to;
    }
    const delta = merge && s.arrive[merge] !== undefined ? t - s.arrive[merge] : null;
    return { leg, stops: list, merge, nights, delta, active: leg.id === active?.id };
  });
};

// Side lanes for stops that are off the active path. Each alternative chain gets the lowest free lane for the
// days it spans, so lanes are reused once a branch has rejoined and three routes sit symmetrically (1 right, 2 left).
export const lanes = (p: Plan, s: Schedule): Record<string, number> => {
  const lane: Record<string, number> = {};
  s.path.forEach((id) => (lane[id] = 0));
  const chains: string[][] = [];
  const claimed = new Set<string>();
  const collect = (id: string, chain: string[]) => {
    if (lane[id] !== undefined || claimed.has(id)) return;
    claimed.add(id);
    chain.push(id);
    outs(p, id).forEach((l) => collect(l.to, chain));
  };
  for (const id of s.path) {
    for (const l of outs(p, id)) {
      const chain: string[] = [];
      collect(l.to, chain);
      if (chain.length) chains.push(chain);
    }
  }
  liveStops(p).forEach((st) => {
    if (lane[st.id] === undefined && !claimed.has(st.id)) {
      claimed.add(st.id);
      chains.push([st.id]);
    }
  });
  const span = (c: string[]): [number, number] => {
    const ts = c.filter((id) => s.arrive[id] !== undefined);
    if (!ts.length) return [0, 0];
    return [Math.min(...ts.map((id) => s.arrive[id])) - 1, Math.max(...ts.map((id) => s.arrive[id] + Math.max(p.stops[id].nights, 1))) + 1];
  };
  const used: [number, number][][] = [];
  chains.sort((a, b) => span(a)[0] - span(b)[0]);
  for (const c of chains) {
    const [t0, t1] = span(c);
    let k = 0;
    while (used[k]?.some(([a, b]) => t0 < b && a < t1)) k++;
    (used[k] ??= []).push([t0, t1]);
    c.forEach((id) => (lane[id] = k + 1));
  }
  return lane;
};

export const reachable = (p: Plan, from: string): Set<string> => {
  const seen = new Set<string>();
  const st = [from];
  while (st.length) {
    const id = st.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    outs(p, id).forEach((l) => st.push(l.to));
  }
  return seen;
};

export const totals = (p: Plan, s: Schedule) => {
  const budget = diffDays(p.start, p.end);
  const last = s.path[s.path.length - 1];
  const endDay = last ? s.arrive[last] + p.stops[last].nights : 0;
  const nights = s.path.reduce((a, id) => a + p.stops[id].nights, 0);
  return { budget, endDay, nights, over: endDay - budget };
};

// ---------- mutations (operate on a cloned draft) ----------

export const newOption = (mode = 'Bus'): TransportOption => ({
  id: uid(), mode, duration: '', cost: '', notes: '', overnight: false, extraDays: 0,
});

export const touchStop = (p: Plan, id: string) => {
  p.stops[id].updatedAt = now();
};
export const touchLeg = (p: Plan, id: string) => {
  p.legs[id].updatedAt = now();
};

const addLeg = (p: Plan, from: string, to: string): Leg => {
  const o = newOption();
  const leg: Leg = { id: uid(), from, to, options: [o], chosen: o.id, updatedAt: now() };
  p.legs[leg.id] = leg;
  return leg;
};

export const addStop = (p: Plan, name = 'New stop', nights = 2): Stop => {
  const s: Stop = {
    id: uid(), name, lat: null, lng: null, nights, notes: '', days: [], activeOut: null, updatedAt: now(),
  };
  p.stops[s.id] = s;
  return s;
};

export const appendStop = (p: Plan, from: string): string => {
  const out = outs(p, from);
  const s = addStop(p);
  if (out.length === 1) {
    const l = p.legs[out[0].id];
    const oldTo = l.to;
    l.to = s.id;
    touchLeg(p, l.id);
    addLeg(p, s.id, oldTo);
  } else {
    addLeg(p, from, s.id);
  }
  return s.id;
};

export const addBranch = (p: Plan, from: string): string => {
  const s = addStop(p);
  addLeg(p, from, s.id);
  return s.id;
};

export const linkStops = (p: Plan, from: string, to: string) => {
  if (outs(p, from).some((l) => l.to === to)) return;
  addLeg(p, from, to);
};

export const deleteLeg = (p: Plan, id: string) => {
  p.legs[id].deleted = true;
  touchLeg(p, id);
};

export const deleteStop = (p: Plan, id: string) => {
  if (id === p.startId) return;
  const i = ins(p, id);
  const o = outs(p, id);
  if (i.length === 1 && o.length === 1) {
    const l = p.legs[i[0].id];
    l.to = o[0].to;
    touchLeg(p, l.id);
    deleteLeg(p, o[0].id);
  } else {
    [...i, ...o].forEach((l) => deleteLeg(p, l.id));
  }
  p.stops[id].deleted = true;
  touchStop(p, id);
};

export const setActiveOut = (p: Plan, from: string, legId: string) => {
  p.stops[from].activeOut = legId;
  touchStop(p, from);
};

export const insertOnLeg = (p: Plan, legId: string): string => {
  const leg = p.legs[legId];
  const x = addStop(p);
  const oldTo = leg.to;
  leg.to = x.id;
  touchLeg(p, legId);
  addLeg(p, x.id, oldTo);
  return x.id;
};

export const canSwapNext = (p: Plan, b: string): boolean => {
  const o = outs(p, b);
  if (o.length !== 1 || ins(p, b).length > 1) return false;
  const c = o[0].to;
  return ins(p, c).length === 1 && outs(p, c).length <= 1;
};

export const swapWithNext = (p: Plan, b: string) => {
  if (!canSwapNext(p, b)) return;
  const l1 = ins(p, b)[0];
  const l2 = outs(p, b)[0];
  const c = l2.to;
  const l3 = outs(p, c)[0];
  if (l1) {
    p.legs[l1.id].to = c;
    touchLeg(p, l1.id);
  } else if (p.startId === b) {
    p.startId = c;
    p.metaUpdatedAt = now();
  }
  p.legs[l2.id].from = c;
  p.legs[l2.id].to = b;
  touchLeg(p, l2.id);
  if (l3) {
    p.legs[l3.id].from = b;
    touchLeg(p, l3.id);
  }
  p.stops[b].activeOut = l3?.id ?? null;
  p.stops[c].activeOut = l2.id;
  touchStop(p, b);
  touchStop(p, c);
};

const PALETTE = 8;

export const colorIndex = (p: Plan, s: Schedule): Record<string, number> => {
  const idx: Record<string, number> = {};
  s.path.forEach((id, i) => (idx[id] = i % PALETTE));
  const q = [...s.path];
  while (q.length) {
    const id = q.shift()!;
    for (const l of outs(p, id)) {
      if (idx[l.to] === undefined) {
        idx[l.to] = (idx[id] + 1) % PALETTE;
        q.push(l.to);
      }
    }
  }
  liveStops(p).forEach((x) => (idx[x.id] ??= 0));
  return idx;
};

// Nights are hotel nights: a night spent on a train or bus is not counted in the stop's nights.
export const hotelNights = (p: Plan, _s: Schedule, id: string): number => Math.max(0, p.stops[id].nights);

export interface CheckItem {
  key: string;
  kind: 'stay' | 'transport' | 'todo';
  title: string;
  sub: string;
  due: number | null;
  done: boolean;
  stopId?: string;
  legId?: string;
  todoId?: string;
}

const liveTodos = (p: Plan): Todo[] => Object.values(p.todos ?? {}).filter((t) => !t.deleted);

export const checklist = (p: Plan, s: Schedule, today = -1e9): CheckItem[] => {
  const out: CheckItem[] = [];
  for (const id of s.path) {
    const st = p.stops[id];
    const hn = hotelNights(p, s, id);
    if (hn > 0 && s.arrive[id] + st.nights > today) {
      out.push({
        key: `stay-${id}`, kind: 'stay', title: `Book stay · ${st.name || 'Unnamed'}`,
        sub: st.accom || `${hn} ${hn === 1 ? 'night' : 'nights'}`, due: s.arrive[id], done: !!st.accomBooked, stopId: id,
      });
    }
    const l = activeOutLeg(p, id);
    if (l && s.activeLegs.has(l.id) && s.arrive[id] + st.nights >= today) {
      const o = chosenOption(l);
      if (o) {
        out.push({
          key: `leg-${l.id}`, kind: 'transport',
          title: `Book ${o.mode || 'transport'} · ${st.name} → ${p.stops[l.to].name}`,
          sub: [o.duration, o.overnight ? 'overnight' : ''].filter(Boolean).join(' · '),
          due: s.arrive[id] + st.nights, done: !!o.booked, stopId: id, legId: l.id,
        });
      }
    }
  }
  for (const t of liveTodos(p)) {
    out.push({
      key: `todo-${t.id}`, kind: 'todo', title: t.text, sub: '',
      due: t.due ? parseDate(t.due) - parseDate(p.start) : null, done: t.done, todoId: t.id,
    });
  }
  return out.filter((i) => i.due === null || i.due >= today);
};

export const sortCheck = (a: CheckItem, b: CheckItem) =>
  (a.due ?? 1e9) - (b.due ?? 1e9) || a.title.localeCompare(b.title);

export const toggleStay = (p: Plan, id: string) => {
  p.stops[id].accomBooked = !p.stops[id].accomBooked;
  touchStop(p, id);
};

export const toggleLegBooked = (p: Plan, legId: string) => {
  const l = p.legs[legId];
  const o = l.options.find((x) => x.id === l.chosen) ?? l.options[0];
  if (!o) return;
  o.booked = !o.booked;
  touchLeg(p, legId);
};

export const upsertTodo = (p: Plan, t: Partial<Todo> & { id?: string }): string => {
  p.todos ??= {};
  const id = t.id ?? uid();
  const cur = p.todos[id] ?? { id, text: '', done: false, due: null, updatedAt: 0 };
  p.todos[id] = { ...cur, ...t, id, updatedAt: now() };
  return id;
};

export const deleteTodo = (p: Plan, id: string) => {
  if (!p.todos?.[id]) return;
  p.todos[id].deleted = true;
  p.todos[id].updatedAt = now();
};

// An older version of the plan, as a change that syncs: every record of the old version gets a fresh updatedAt so it wins the merge,
// and records that did not exist then are marked deleted rather than removed.
export function restorePlan(current: Plan, old: Plan): Plan {
  const t = now();
  const redo = <T extends { updatedAt: number; deleted?: boolean }>(cur: Record<string, T> = {}, was: Record<string, T> = {}) => {
    const out: Record<string, T> = {};
    for (const [id, r] of Object.entries(was)) out[id] = { ...r, updatedAt: t };
    for (const [id, r] of Object.entries(cur)) if (!(id in was)) out[id] = r.deleted ? r : { ...r, deleted: true, updatedAt: t };
    return out;
  };
  return { ...old, v: 1, metaUpdatedAt: t, stops: redo(current.stops, old.stops), legs: redo(current.legs, old.legs), todos: redo(current.todos, old.todos) };
}


// ---- What the starter's managed code expects from model.ts (see docs/UPDATING.md, "What managed files expect from yours") ----
// This app does not sync with the starter's `syncState`: a trip is one file, `trips/<name>/plan.json`, merged by `mergePlans` in tripSync.ts,
// so that old and new builds keep sharing repos. The names below exist because managed files import them (the share dialog, the connect
// steps, check:starter). The three kinds are the three record maps of a plan; the files they name are not written by the app.
export interface Rec { id: string; updatedAt: number; deleted?: boolean; sample?: boolean }
export interface State { stops: Record<string, Stop>; legs: Record<string, Leg>; todos: Record<string, Todo> }
export type Kind = keyof State;
export const KINDS: readonly Kind[] = ['stops', 'legs', 'todos'];
export const emptyState = (): State => ({ stops: {}, legs: {}, todos: {} });
export const FILE = (k: Kind) => `${k}.json`;
export const isDataPath = (p: string) => KINDS.some((k) => FILE(k) === p);
export const stateOf = (p: Plan): State => ({ stops: p.stops, legs: p.legs, todos: p.todos ?? {} });

const newest = <T extends Rec>(a: Record<string, T>, b: Record<string, T>) => {
  const out: Record<string, T> = { ...a };
  for (const [id, r] of Object.entries(b)) if (!out[id] || r.updatedAt > out[id].updatedAt) out[id] = r;
  return out;
};
export const mergeState = (a: State, b: State): State => ({ stops: newest(a.stops, b.stops), legs: newest(a.legs, b.legs), todos: newest(a.todos, b.todos) });
export function toFiles(s: State): Record<string, string> {
  return Object.fromEntries(KINDS.map((k) => [FILE(k), `${JSON.stringify(s[k], null, 2)}\n`]));
}
export function fromFiles(files: Record<string, string>): State {
  const s = emptyState();
  for (const k of KINDS) { try { (s[k] as Record<string, Rec>) = JSON.parse(files[FILE(k)] ?? '{}'); } catch { /* keep empty */ } }
  return s;
}
export function mergeFile(_path: string, _base: string | undefined, local: string | undefined, remote: string | undefined): string | null {
  if (local === undefined) return remote ?? null;
  if (remote === undefined) return local;
  const k = KINDS.find((x) => FILE(x) === _path);
  if (!k) return local;
  const parse = (t: string) => { try { return JSON.parse(t) as Record<string, Rec>; } catch { return {}; } };
  return `${JSON.stringify(newest(parse(local), parse(remote)), null, 2)}\n`;
}
export const DATA_README = `# Go Find Yourself data

Each trip is one file, \`trips/<name>/plan.json\`, in the \`find-your-self/\` folder of this repo. See the app's docs/SYNC-AND-AI.md for the format and the rules for editing it.
`;
