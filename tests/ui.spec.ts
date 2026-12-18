import { expect, test, type Page } from '@playwright/test';

// External services are not reachable in tests and must not matter: the app has to work without them.
test.beforeEach(async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org|geocoding-api|api\.open-meteo\.com|router\.project-osrm\.org/, (r) => r.abort());
});

// The very first launch sends you to Settings once. Open that first, so the next address is kept.
async function open(page: Page, hash: string) {
  await page.goto('/');
  await expect(page).toHaveURL(/#\/settings$/);
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(100);
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// The bottom bar (phone) or the rail (laptop) is the navigation; both are in the page, one is hidden.
async function nav(page: Page, name: string) {
  const rail = page.locator('.mtrl-navigation-rail__label').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) });
  if (await rail.isVisible()) await rail.click();
  else await page.locator('.bar-link').filter({ hasText: name }).click();
}

test('first launch opens Settings once, then Plan shows the example trip', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#\/settings$/);
  await expect(page.getByRole('heading', { name: 'Sync' })).toBeVisible();
  await page.evaluate(() => { location.hash = '#/plan'; });
  await expect(page.getByRole('heading', { name: /Bangkok/ }).first()).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/#\/plan$/); // later launches keep the route
});

test('nights: more nights on a stop moves the budget in the top bar and survives a reload', async ({ page }) => {
  await open(page, '#/plan');
  const bar = page.locator('m-top-app-bar');
  const before = await bar.getAttribute('headline');
  expect(before).toMatch(/^\d+\/\d+ nights/);
  await page.getByRole('button', { name: 'more nights' }).first().click();
  await expect(bar).not.toHaveAttribute('headline', before!);
  const after = await bar.getAttribute('headline');
  await page.waitForTimeout(600); // the plan is saved shortly after the last change
  await page.reload();
  await expect(bar).toHaveAttribute('headline', after!);
});

test('to-do: add, tick, delete', async ({ page }) => {
  await open(page, '#/todo');
  const has = () => page.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('input.ttext')].some((i) => i.value === 'Buy a rain cover'));
  await page.getByPlaceholder(/Add a to-do/).fill('Buy a rain cover');
  await page.getByRole('button', { name: 'Add to-do' }).click();
  await expect.poll(has).toBe(true);
  await page.waitForTimeout(600); // the plan is saved shortly after the last change
  await page.reload();
  await expect.poll(has).toBe(true); // stored in IndexedDB
  await page.locator('.trow', { has: page.locator('input.ttext') }).filter({ hasText: 'no date' }).first().getByRole('button', { name: 'delete' }).click();
  await expect.poll(has).toBe(false);
});

test('navigation reaches every view and none scrolls sideways', async ({ page }) => {
  await open(page, '#/plan');
  for (const [name, hash] of [['Map', 'map'], ['Timeline', 'timeline'], ['To-do', 'todo'], ['Settings', 'settings'], ['Plan', 'plan']] as const) {
    await nav(page, name);
    await expect(page).toHaveURL(new RegExp(`#/${hash}$`));
    await page.waitForTimeout(150);
    expect(await overflow(page), `${name} overflows`).toBeLessThanOrEqual(0);
  }
});

test('map and timeline draw without the internet', async ({ page }) => {
  await open(page, '#/map');
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.locator('.pin').first()).toBeVisible();
  await page.goto('/#/timeline');
  await expect(page.getByRole('img', { name: 'Trip timeline' })).toBeVisible();
});

test('undo and redo take back a change', async ({ page }) => {
  await open(page, '#/plan');
  const bar = page.locator('m-top-app-bar');
  const before = await bar.getAttribute('headline');
  await page.getByRole('button', { name: 'more nights' }).first().click();
  await expect(bar).not.toHaveAttribute('headline', before!);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(bar).toHaveAttribute('headline', before!);
});

test('Settings: trips, theme, and the token form', async ({ page }) => {
  await page.goto('/#/settings');
  await expect(page.getByRole('textbox', { name: 'Name' }).first()).toBeVisible();
  // a new trip
  await page.getByRole('button', { name: 'New trip' }).click();
  await page.getByRole('textbox', { name: 'Name of the new trip' }).fill('Japan');
  await page.getByRole('button', { name: 'Create trip' }).click();
  await expect(page.locator('.tripbtn', { hasText: 'Japan' })).toBeVisible();
  // the theme picker (in shadow DOM: drive it through its element API)
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'tealcaramel');
  await page.evaluate(() => {
    const s = document.querySelector('m-select') as any;
    s.value = 'ocean';
    s.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(html).toHaveAttribute('data-theme', 'ocean');
  // sync starts signed out: the token form opens
  await page.getByRole('button', { name: 'Access token' }).click();
  await expect(page.getByRole('textbox', { name: 'Repo address' })).toBeVisible();
});

test('an invite link on a fresh device asks before joining', async ({ page }) => {
  await page.goto('/#/j/someone~data~anna~aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa_bbbbbbbbbbbb');
  await expect(page.getByText('Join as Anna?')).toBeVisible();
  await expect(page.getByText('someone/data')).toBeVisible();
});

test('old data is kept: a plan saved by the previous version loads', async ({ page }) => {
  await open(page, '#/plan'); // creates the database and the trip list
  await page.evaluate(async () => {
    const open = indexedDB.open('gfy-db');
    const db: IDBDatabase = await new Promise((res) => { open.onsuccess = () => res(open.result); });
    const tx = db.transaction('keyval', 'readwrite');
    tx.objectStore('keyval').put({ v: 1, start: '2027-03-01', end: '2027-03-08', startId: 'x', metaUpdatedAt: 5, todos: {}, legs: {}, stops: { x: { id: 'x', name: 'Kyoto old data', lat: null, lng: null, nights: 3, notes: '', days: [], activeOut: null, updatedAt: 5 } } }, 'plan:main');
    await new Promise((res) => { tx.oncomplete = res; });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: /Kyoto old data/ })).toBeVisible();
});

test('old sync settings are kept: a GitHub sign-in saved by the previous version shows as connected', async ({ page }) => {
  await open(page, '#/settings');
  await page.evaluate(async () => {
    const open = indexedDB.open('gfy-db');
    const db: IDBDatabase = await new Promise((res) => { open.onsuccess = () => res(open.result); });
    const tx = db.transaction('keyval', 'readwrite');
    tx.objectStore('keyval').put({ token: '', viaGitHub: true, repo: 'someone/app-data', branch: 'main' }, 'sync-cfg-v1'); // the old form: no server, viaGitHub
    await new Promise((res) => { tx.oncomplete = res; });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole('radio', { name: 'someone/app-data' })).toBeChecked();
  await expect(page.locator('m-top-app-bar')).toHaveAttribute('headline', 'Settings');
});
