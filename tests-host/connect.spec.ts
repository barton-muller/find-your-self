import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { BRAND } from '../src/brand';

const API = 'http://localhost:3000/api/v1';
const token = (() => { try { return readFileSync(`${process.env.HOME}/dev/appdev/env/.state/gitea/token`, 'utf8').trim(); } catch { return ''; } })();
const auth = { Authorization: `token ${token}` };

test('connect with an access token, add a to-do, the trip lands in the repo', async ({ page, request }) => {
  const up = token && (await request.get(`${API}/version`).then((r) => r.ok(), () => false));
  test.skip(!up, 'local Gitea not running: cd env && nix develop --command gitea-up');

  const branch = `ui-${Date.now()}`;
  await request.post(`${API}/repos/tester/app-data/branches`, { headers: auth, data: { new_branch_name: branch } });

  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Access token' }).click();
  await page.getByRole('textbox', { name: 'Repo address' }).fill('http://localhost:3000/tester/app-data.git');
  await page.getByRole('textbox', { name: 'Access token' }).fill(token);
  await page.getByRole('textbox', { name: 'Branch (optional)' }).fill(branch);
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(page.getByText('tester/app-data').first()).toBeVisible();

  await page.getByRole('button', { name: 'To-do' }).first().click();
  await page.getByPlaceholder(/Add a to-do/).fill('From the UI test');
  await page.getByRole('button', { name: 'Add to-do' }).click();
  await page.getByRole('button', { name: /Sync now/ }).first().click(); // a sync also runs by itself 1.5 s after an edit

  // The trip file is in the app's folder of the repo, and holds the new to-do.
  const read = async () => {
    const tree = await request.get(`${API}/repos/tester/app-data/git/trees/${branch}?recursive=true`, { headers: auth });
    const path = ((await tree.json()).tree as { path: string }[]).map((t) => t.path).find((p) => p.startsWith(`${BRAND.folder}/trips/`) && p.endsWith('/plan.json'));
    if (!path) return '';
    const f = await request.get(`${API}/repos/tester/app-data/contents/${path}?ref=${branch}`, { headers: auth });
    return Buffer.from((await f.json()).content, 'base64').toString();
  };
  await expect.poll(read, { timeout: 20_000 }).toContain('From the UI test');
  await request.delete(`${API}/repos/tester/app-data/branches/${branch}`, { headers: auth });
});
