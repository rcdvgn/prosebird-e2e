import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Script Editor: Scene Navigation', () => {
  test('[regression] clicking a scene item in the IndexOverlay should scroll that scene into view', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(1, { timeout: 5_000 });
    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(2, { timeout: 5_000 });

    // The IndexOverlay expands on hover via a JS mouseEnter handler with a 400ms animation
    await page.getByTestId('index-overlay').hover();
    await expect(page.getByTestId('index-scene-item').first()).toBeVisible({ timeout: 2_000 });

    await page.getByTestId('index-scene-item').nth(1).click();

    await expect(page.getByTestId('scene-block').nth(1)).toBeInViewport({ timeout: 5_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
