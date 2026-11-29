import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { layoutTest as test } from './fixtures/guildLayout';
import {
  createEmptyGarden,
  openPlanSessionDrawer,
  registerAndReachImport,
  selectGardenFile,
  waitForMainApp,
} from './helpers';
import { expect, test as baseTest } from './test';

const selectPlan = (page: Page) =>
  selectGardenFile(page, join(import.meta.dirname, 'fixtures', 'emptyPlan.json'));

// Each case needs a fresh account and the real API to verify the redirect and request count.
for (const [action, name, openGarden] of [
  ['creation', 'My garden', createEmptyGarden],
  ['import', 'emptyPlan', selectPlan],
] as const) {
  test(`opens the editor after ${action} with one list request`, async ({ page }) => {
    let listRequests = 0;
    page.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (request.method() === 'GET' && pathname === '/api/gardens') {
        listRequests += 1;
      }
    });
    await page.goto('/guilds');
    await expect(page.getByRole('heading', { name: 'Set up your garden' })).toBeVisible();
    expect(listRequests).toBe(1);

    await openGarden(page);
    await openPlanSessionDrawer(page);
    const plan = page.getByRole('dialog', { name: 'Plan' });
    await expect(plan).toContainText(name);
    await expect(plan.getByText(/^Last saved:/)).toHaveText(/Last saved:\s*\d/);
    expect(listRequests).toBe(1);
  });
}

// A real browser decides whether selecting the same file triggers another import.
baseTest('retries the same garden file after a failed import', async ({ page }) => {
  await registerAndReachImport(page);
  await page.route(
    '**/api/legacy-import/local',
    (route) => route.fulfill({ status: 503 }),
    { times: 1 },
  );
  await selectPlan(page);
  await expect(page.getByRole('alert')).toHaveText('API 503');

  await selectPlan(page);
  await waitForMainApp(page);
});
