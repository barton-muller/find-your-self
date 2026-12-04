// Runs src/model.ts (dates, nights, overnight legs) in Node: no browser, no network.
//   npm run test:model
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const dir = mkdtempSync(join(tmpdir(), 'model-check-'));
writeFileSync(join(dir, 'entry.ts'), `export * from '${process.cwd()}/src/model'; export { seedPlan } from '${process.cwd()}/src/seed';`);
await (await rolldown({ input: join(dir, 'entry.ts'), platform: 'node' })).write({ file: join(dir, 'm.mjs'), format: 'esm' });
const m = await import(pathToFileURL(join(dir, 'm.mjs')));

const opt = (id, extra = {}) => ({ id, mode: 'Train', duration: '', cost: '', notes: '', overnight: false, extraDays: 0, ...extra });
const plan = (stops, legs) => ({
  v: 1, start: '2026-12-01', end: '2026-12-10', startId: 'a', metaUpdatedAt: 1, todos: {},
  stops: Object.fromEntries(Object.entries(stops).map(([id, nights]) => [id, { id, name: id, nights, lat: null, lng: null, notes: '', days: [], activeOut: null, updatedAt: 1 }])),
  legs: Object.fromEntries(legs.map(([id, from, to, o]) => [id, { id, from, to, options: [o], chosen: o.id, updatedAt: 1 }])),
});
let failed = 0;
let count = 0;
const test = (name, fn) => { count++; try { fn(); } catch (e) { failed++; console.error('FAIL', name, '\n ', e?.message ?? e); } };

test('a day ride arrives after the stop\'s nights', () => {
  const p = plan({ a: 3, b: 1 }, [['a-b', 'a', 'b', opt('o')]]);
  assert.equal(m.schedule(p).arrive.b, 3);
});

test('an overnight ride is its own night: nights stay hotel nights and the next stop is a day later', () => {
  const p = plan({ a: 3, b: 1 }, [['a-b', 'a', 'b', opt('o', { overnight: true })]]);
  const s = m.schedule(p);
  assert.equal(s.arrive.b, 4); // 3 hotel nights, the night on the train, arrive on day 4
  assert.equal(m.hotelNights(p, s, 'a'), 3);
});

test('extra days and an overnight ride add up', () => {
  const p = plan({ a: 2, b: 1 }, [['a-b', 'a', 'b', opt('o', { overnight: true, extraDays: 1 })]]);
  assert.equal(m.schedule(p).arrive.b, 4);
});

test('a chain with two overnight legs', () => {
  const p = plan({ a: 1, b: 2, c: 1 }, [['a-b', 'a', 'b', opt('o', { overnight: true })], ['b-c', 'b', 'c', opt('p', { overnight: true })]]);
  const s = m.schedule(p);
  assert.deepEqual([s.arrive.a, s.arrive.b, s.arrive.c], [0, 2, 5]);
});

test('the example trip keeps its dates: 17 days, one stop at the end', () => {
  const p = m.seedPlan();
  const s = m.schedule(p);
  const names = s.path.map((id) => `${p.stops[id].name}:${s.arrive[id]}`);
  assert.deepEqual(names, ['Bangkok:0', 'Chiang Mai:2', 'Chiang Rai:5', 'Luang Prabang:8', 'Vang Vieng:11', 'Vientiane:13', 'Bangkok:15', 'Amsterdam:17']);
});

test('the example trip forks still rejoin on different days', () => {
  const p = m.seedPlan();
  const s = m.schedule(p);
  const deltas = m.branchesOf(p, s, 'vte').map((b) => b.delta);
  assert.equal(new Set(deltas).size, deltas.length);
});

rmSync(dir, { recursive: true, force: true });
console.log(failed ? `${failed} of ${count} failed` : `${count} checks passed`);
process.exit(failed ? 1 : 0);
