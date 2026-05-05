import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Script Editor: Undo / Redo', () => {
  test('[regression] Ctrl+Z should undo a scene addition and Ctrl+Y should redo it', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(1, { timeout: 5_000 });

    // Add a second scene, this is the history entry that will be undone
    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(2, { timeout: 5_000 });

    await page.keyboard.press('Control+Z');
    await expect(page.getByTestId('scene-block')).toHaveCount(1, { timeout: 5_000 });

    await page.keyboard.press('Control+Y');
    await expect(page.getByTestId('scene-block')).toHaveCount(2, { timeout: 5_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
