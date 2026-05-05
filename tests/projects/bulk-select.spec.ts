import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Projects Hub: Bulk Select', () => {
  test('[smoke] selecting a project and bulk-deleting it removes it from the list', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.goto('/home');
    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).toBeVisible({ timeout: 10_000 });

    await page.getByTestId('select-mode-btn').click();
    await expect(page.getByTestId('bulk-delete-btn')).toBeVisible();

    // In selection mode the row href becomes ""; data-script-id is the only stable selector.
    await page.locator(`[data-testid="project-row"][data-script-id="${scriptId}"]`).click();
    await expect(page.getByText('1 selected')).toBeVisible();

    // Bulk delete triggers window.confirm; register the handler before clicking
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByTestId('bulk-delete-btn').click();

    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).not.toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    // No-op if the UI already deleted it, deleteTestScript fails silently
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
