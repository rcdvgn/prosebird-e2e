import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Projects Hub: Delete Project', () => {
  test('[smoke] deleting a project via the dropdown menu should remove it from the list', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.goto('/home');

    const projectRow = page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`);
    await expect(projectRow).toBeVisible({ timeout: 10_000 });

    await projectRow.hover();
    await projectRow.getByTestId('project-menu-trigger').click();
    await page.getByTestId('project-delete-btn').click();

    await page.getByTestId('delete-confirm-btn').click();

    // Modal closing confirms the delete request completed
    await expect(page.getByTestId('delete-confirm-btn')).not.toBeVisible({ timeout: 10_000 });

    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).not.toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    // No-op if the UI already deleted it, deleteTestScript fails silently
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
