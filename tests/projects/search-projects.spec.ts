import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Projects Hub: Search', () => {
  test('[regression] search input should filter the project list in real time', async ({ page }) => {
    // Create a project so the list is guaranteed to be non-empty
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.goto('/home');
    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).toBeVisible({ timeout: 10_000 });

    await page.getByTestId('search-input').fill('xyznonexistent999');
    await expect(page.locator('text=No projects found')).toBeVisible();

    await page.getByTestId('search-input').fill('');
    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
