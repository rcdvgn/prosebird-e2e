import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Projects Hub: Star Project', () => {
  test('[regression] starring a project should persist the state after a page reload', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.goto('/home');

    const projectRow = page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`);
    await expect(projectRow).toBeVisible({ timeout: 10_000 });

    await projectRow.hover();
    await projectRow.getByTestId('project-menu-trigger').click();
    await page.getByTestId('project-star-btn').click();

    // The toast fires after mutateAsync() resolves, confirming the Firestore write completed.
    // Without this wait, the reload below races the async write.
    await expect(page.getByText('Starred')).toBeVisible({ timeout: 5_000 });

    // Reload to verify Firestore persisted the starred state, not just optimistic UI
    await page.reload();
    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
           .getByTestId('project-starred-icon')
    ).toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
