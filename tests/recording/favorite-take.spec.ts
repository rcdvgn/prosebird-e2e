import { test, expect } from '@playwright/test';
import { createTestTake, deleteTestTake, deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;
let takeId: string;

test.describe('Recording: Favorite a Take', () => {
  test.beforeAll(async ({ browser, request }) => {
    // Create a project via the browser so we have a real scriptId
    const context = await browser.newContext({
      storageState: 'fixtures/.auth/user.json',
    });
    const page = await context.newPage();
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';
    await context.close();

    // Seed a take directly into Firestore (no recording flow needed)
    takeId = await createTestTake(request, scriptId);
  });

  test('[regression] toggling the heart button should mark a take as favourite and the favourites filter should keep it visible', async ({ page }) => {
    // TakesFullView renders only when viewMode === "takes" (?mode=takes)
    await page.goto(`/project/${scriptId}?mode=takes`);

    await expect(page.getByTestId('take-row')).toBeVisible({ timeout: 10_000 });

    await page.getByTestId('take-row').hover();
    await page.getByTestId('take-favorite-btn').click();

    // The button adopts text-favorite immediately via optimistic update before Firestore confirms
    await expect(page.getByTestId('take-favorite-btn')).toHaveClass(/text-favorite/, { timeout: 5_000 });

    await page.getByTestId('takes-filter-btn').click();
    await page.getByTestId('takes-filter-favorites-item').click();

    await expect(page.getByTestId('take-row')).toBeVisible({ timeout: 5_000 });
  });

  test.afterAll(async ({ request }) => {
    if (takeId) await deleteTestTake(request, takeId);
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
