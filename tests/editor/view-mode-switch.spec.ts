import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Script Editor: View Mode Switch', () => {
  test.beforeAll(async ({ browser }) => {
    // Create a shared project for both tests in this describe block
    const context = await browser.newContext({
      storageState: 'fixtures/.auth/user.json',
    });
    const page = await context.newPage();
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';
    await context.close();
  });

  test('[smoke] clicking the recorder toggle should switch the URL to mode=record and back', async ({ page }) => {
    await page.goto(`/project/${scriptId}`);

    await page.getByTestId('view-mode-recorder').click();
    await expect(page).toHaveURL(/mode=record/, { timeout: 5_000 });

    await page.getByTestId('view-mode-editor').click();
    await expect(page).not.toHaveURL(/mode=record/, { timeout: 5_000 });
  });

  test('[regression] navigating directly to ?mode=record should initialise the app in recorder mode', async ({ page }) => {
    await page.goto(`/project/${scriptId}?mode=record`);
    await expect(page).toHaveURL(/mode=record/, { timeout: 5_000 });

    await page.getByTestId('view-mode-editor').click();
    await expect(page).not.toHaveURL(/mode=record/, { timeout: 5_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
