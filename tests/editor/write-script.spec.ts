import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Script Editor: Write & Auto-Save', () => {
  test('[smoke] typing in a scene should auto-save and persist content after a page reload', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    // A fresh project starts empty, so the first scene must be added before typing
    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-text-input').first()).toBeVisible({ timeout: 5_000 });

    const content = `Auto-save test ${Date.now()}`;
    await page.getByTestId('scene-text-input').first().click();
    await page.getByTestId('scene-text-input').first().fill(content);

    // 1s debounce + Firestore write round-trip; 3s covers both consistently
    await page.waitForTimeout(3000);

    await page.reload();

    // Wait for the editor to finish loading from Firestore before asserting value
    await expect(page.getByTestId('scene-text-input').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('scene-text-input').first()).toHaveValue(content, { timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
