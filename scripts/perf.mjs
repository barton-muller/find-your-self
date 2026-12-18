// Speed of two builds on a slow CPU (4x slower): start, a change, a view switch, and the size of what is downloaded.
//   node scripts/perf.mjs <old dist folder> [new dist folder, default dist]
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const [oldDist, newDist = 'dist'] = process.argv.slice(2);
if (!oldDist) { console.error('usage: node scripts/perf.mjs <old dist> [new dist]'); process.exit(2); }
const RUNS = 7;
const servers = [];
const serve = async (dist, port) => {
  servers.push(spawn('npx', ['vite', 'preview', '--outDir', resolve(dist), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' }));
  await new Promise((r) => setTimeout(r, 2500));
  return `http://127.0.0.1:${port}/`;
};
const builds = { old: [await serve(oldDist, 4190), oldDist], new: [await serve(newDist, 4191), newDist] };
const browser = await chromium.launch();
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

const gz = (dist) => {
  const dir = join(resolve(dist), 'assets');
  const sum = (ext) => readdirSync(dir).filter((f) => f.endsWith(ext)).reduce((n, f) => n + gzipSync(readFileSync(join(dir, f))).length, 0);
  return { js: sum('.js'), css: sum('.css') };
};

async function run(base, viewport) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...viewport });
  await ctx.route(/tile\.openstreetmap\.org|geocoding-api|api\.open-meteo\.com|router\.project-osrm\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.goto(base); await p.waitForTimeout(600); // first launch goes to Settings once
  await p.evaluate(() => { location.hash = '#/plan'; }); await p.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // start: from navigation to the first stop on screen
  const t0 = Date.now();
  await p.reload();
  await p.waitForSelector('main h3');
  const start = await p.evaluate(() => performance.now());
  // a change: one more night, until the numbers on screen change
  const before = await p.locator('main').innerText();
  const t1 = await p.evaluate(() => performance.now());
  await p.getByRole('button', { name: 'more nights' }).first().click();
  await p.waitForFunction((b) => document.querySelector('main').innerText !== b, before);
  const change = (await p.evaluate(() => performance.now())) - t1;
  // a view switch: Plan to Timeline
  const t2 = await p.evaluate(() => performance.now());
  await p.evaluate(() => { location.hash = '#/timeline'; });
  await p.waitForSelector('svg[aria-label="Trip timeline"]');
  const view = (await p.evaluate(() => performance.now())) - t2;
  await ctx.close();
  return { start, change, view, wall: Date.now() - t0 };
}

for (const [name, vp] of [['phone', devices['Pixel 7']], ['laptop', { viewport: { width: 1280, height: 800 } }]]) {
  const res = {};
  for (const [k, [base]] of Object.entries(builds)) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await run(base, vp));
    res[k] = Object.fromEntries(['start', 'change', 'view'].map((m) => [m, Math.round(median(runs.map((r) => r[m])))]));
  }
  console.log(`${name} (CPU 4x slower, median of ${RUNS}): start ${res.old.start} -> ${res.new.start} ms, one more night ${res.old.change} -> ${res.new.change} ms, Plan to Timeline ${res.old.view} -> ${res.new.view} ms`);
}
const o = gz(oldDist), n = gz(newDist);
console.log(`gzip: JS ${(o.js / 1024).toFixed(0)} -> ${(n.js / 1024).toFixed(0)} KB, CSS ${(o.css / 1024).toFixed(0)} -> ${(n.css / 1024).toFixed(0)} KB`);
await browser.close();
servers.forEach((s) => s.kill());
