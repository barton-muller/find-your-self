// Does the new build do what the old one did? Runs two builds through the same actions (phone, laptop, example trip, then the old
// build's saved data opened by the new build) and compares what is on screen and what is stored in the browser.
//   node scripts/parity.mjs <old dist folder> [new dist folder, default dist]
// To get the old build: `git worktree add ../old-gfy <old commit> && cd ../old-gfy && npm ci && npm run build`, then pass its dist/.
// Known, wanted differences are normalised below (the budget moved from the page header into the top bar).
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const [oldDist, newDist = 'dist'] = process.argv.slice(2);
if (!oldDist) { console.error('usage: node scripts/parity.mjs <old dist> [new dist]'); process.exit(2); }
const servers = [];
const serve = async (dist, port) => {
  servers.push(spawn('npx', ['vite', 'preview', '--outDir', resolve(dist), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' }));
  await new Promise((r) => setTimeout(r, 2500));
  return `http://127.0.0.1:${port}/`;
};
const OLD = await serve(oldDist, 4180);
const NEW = await serve(newDist, 4181);
const browser = await chromium.launch();

const dump = (p) => p.evaluate(async () => {
  const db = await new Promise((res) => { const o = indexedDB.open('gfy-db'); o.onsuccess = () => res(o.result); });
  const tx = db.transaction('keyval', 'readonly'); const st = tx.objectStore('keyval');
  const keys = await new Promise((res) => { const r = st.getAllKeys(); r.onsuccess = () => res(r.result); });
  const vals = await new Promise((res) => { const r = st.getAll(); r.onsuccess = () => res(r.result); });
  db.close();
  return Object.fromEntries(keys.map((k, i) => [String(k), vals[i]]));
});
const load = (p, data) => p.evaluate(async (d) => {
  const db = await new Promise((res) => { const o = indexedDB.open('gfy-db'); o.onsuccess = () => res(o.result); });
  const tx = db.transaction('keyval', 'readwrite');
  for (const [k, v] of Object.entries(d)) tx.objectStore('keyval').put(v, k);
  await new Promise((res) => { tx.oncomplete = res; });
  db.close();
}, data);

// Times and random ids differ between runs: replace them.
const norm = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === 'updatedAt' || k === 'metaUpdatedAt' ? 0 : x))
  .replace(/"(?:id|key|path)":"[a-z0-9]{8,12}"/g, '"id":"#"').replace(/"[a-z0-9]{8,12}":\{"id":"#"/g, '"#":{"id":"#"'));
// The budget used to be in the page header (with the dates after it); now it is the top bar's title.
const budget = async (p, base) => {
  if (base !== OLD) return p.locator('m-top-app-bar').getAttribute('headline');
  const t = (await p.locator('.budget').innerText()).replace(/\s+/g, ' ');
  return `${t.match(/\d+\/\d+ nights/)?.[0]}${(t.match(/ · \d+ (?:over|free)/) ?? [''])[0]}`;
};
const text = async (p, sel) => (await p.locator(sel).first().innerText()).replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim();
const hash = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500); };

async function session(base, opts, name) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...opts });
  await ctx.route(/tile\.openstreetmap\.org|geocoding-api|api\.open-meteo\.com|router\.project-osrm\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
  const out = {};
  await p.goto(base); await p.waitForTimeout(800);
  await hash(p, '#/plan');
  out.budget0 = await budget(p, base);
  out.plan0 = await text(p, 'main');
  await p.getByRole('button', { name: 'more nights' }).first().click(); await p.waitForTimeout(400);
  out.budget1 = await budget(p, base);
  await hash(p, '#/todo');
  await p.locator('.addtodo input').first().fill('Parity todo');
  await p.locator('.addtodo button[type=submit]').click(); await p.waitForTimeout(400);
  out.todo = await text(p, 'main');
  await hash(p, '#/timeline');
  out.timeline = (await p.locator('svg[aria-label="Trip timeline"] text').allInnerTexts()).join('|');
  await hash(p, '#/map');
  out.pins = (await p.locator('.pin').allInnerTexts()).join('|');
  await hash(p, '#/plan');
  out.plan1 = await text(p, 'main');
  await p.waitForTimeout(600);
  out.stored = norm(await dump(p));
  out.raw = await dump(p);
  await ctx.close();
  return out;
}

let bad = 0;
const paths = (a, b, p = '') => (a && b && typeof a === 'object' && typeof b === 'object')
  ? [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => paths(a[k], b[k], `${p}/${k}`))
  : (JSON.stringify(a) === JSON.stringify(b) ? [] : [`${p}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`]);
const same = (label, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(`${ok ? 'ok  ' : 'DIFF'} ${label}`); if (!ok) { bad++; for (const d of paths(a, b).slice(0, 8)) console.log('   ', d.slice(0, 300)); } };

for (const [name, opts] of [['phone', devices['Pixel 7']], ['laptop', { viewport: { width: 1280, height: 800 } }]]) {
  const o = await session(OLD, opts, name);
  const n = await session(NEW, opts, name);
  for (const k of ['budget0', 'plan0', 'budget1', 'todo', 'timeline', 'pins', 'plan1']) same(`${name}: ${k}`, o[k], n[k]);
  same(`${name}: stored data`, o.stored, n.stored);

  // Upgrade: the new build opens what the old build saved.
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...opts });
  await ctx.route(/tile\.openstreetmap\.org|geocoding-api|api\.open-meteo\.com|router\.project-osrm\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
  await p.goto(NEW); await p.waitForTimeout(800);
  await load(p, o.raw);
  await p.goto(`${NEW}#/plan`); await p.reload(); await p.waitForTimeout(800);
  same(`${name}: upgrade, Plan`, o.plan1, await text(p, 'main'));
  await hash(p, '#/todo');
  same(`${name}: upgrade, To-do`, o.todo, await text(p, 'main'));
  await ctx.close();
}
await browser.close();
servers.forEach((s) => s.kill());
console.log(bad ? `\n${bad} difference(s)` : '\nNo differences');
process.exit(bad ? 1 : 0);
