// The trip sync against a REAL git server, two devices on one repo (the env Gitea by default). Run `gitea-up` first (see ../env).
//   npm run test:host                      local Gitea
//   HOST_URL=https://gitlab.com/me/data.git HOST_TOKEN=... npm run test:host      any host; uses a throwaway branch
// Builds src/tripSync.ts the same way scripts/sync-check.mjs does. For the local http server the build allows it (VITE_ALLOW_LOCAL_HOST).
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const local = !process.env.HOST_URL;
const url = new URL(process.env.HOST_URL ?? 'http://localhost:3000/tester/app-data.git');
const token = process.env.HOST_TOKEN ?? readFileSync(`${process.env.HOME}/dev/appdev/env/.state/gitea/token`, 'utf8').trim();
const branch = `gfy-test-${Date.now()}`;

const dir = mkdtempSync(join(tmpdir(), 'host-check-'));
const bundle = await rolldown({ input: 'src/tripSync.ts', platform: 'node', transform: { define: local ? { 'import.meta.env.VITE_ALLOW_LOCAL_HOST': '"1"' } : {} } });
await bundle.write({ file: join(dir, 'sync.mjs'), format: 'esm' });
const { syncPlan, fetchRemote, listRemoteTrips, FOLDER } = await import(pathToFileURL(join(dir, 'sync.mjs')));
rmSync(dir, { recursive: true, force: true });

const repo = url.pathname.replace(/^\/|\.git$/g, '');
const cfg = { token, repo, server: url.origin, branch, path: `${FOLDER}trips/host-test/plan.json` };
if (local) { // a branch to work on: the first sync makes it from the default branch
  const r = await fetch(`${url.origin}/api/v1/repos/${repo}/branches`, { method: 'POST', headers: { Authorization: `token ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ new_branch_name: branch }) });
  if (!r.ok) { console.error(`Could not make the branch (${r.status}). Is gitea-up running?`); process.exit(1); }
}

let failed = 0;
const check = (n, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) failed++; };
const stop = (id, name, updatedAt) => ({ id, name, lat: null, lng: null, nights: 1, notes: '', days: [], activeOut: null, updatedAt });
const plan = (stops, at) => ({ v: 1, todos: {}, start: '2026-01-01', end: '2026-01-10', startId: 'a', metaUpdatedAt: at, stops, legs: {} });

const A = await syncPlan(cfg, plan({ a: stop('a', 'From A', 10) }, 10));
const B = await syncPlan(cfg, plan({ b: stop('b', 'From B', 11) }, 11));
const A2 = await syncPlan(cfg, A);
check('two devices converge', !!B.stops.a && !!A2.stops.b);
const gone = { ...B, stops: { ...B.stops, a: { ...B.stops.a, deleted: true, updatedAt: 99 } } };
const B2 = await syncPlan(cfg, gone);
const A3 = await syncPlan(cfg, A2);
check('a delete reaches the other device as a tombstone', A3.stops.a?.deleted === true && B2.stops.a?.deleted === true);
const remote = await fetchRemote(cfg);
check('the file is where the app and its AI brief say', !!remote && remote.plan.stops.b.name === 'From B');
const list = await listRemoteTrips(cfg);
check('the trip is listed', list.some((t) => t.path === 'trips/host-test/plan.json'));
console.log(`(throwaway branch ${branch})`);
process.exit(failed ? 1 : 0);
