import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Projects Hub: Create Project', () => {
  test('[smoke] clicking new project should create a script and redirect to the editor', async ({ page }) => {
    await page.goto('/home');

    await page.getByTestId('new-project-btn').click();

    // API creates the script then navigates to /project/{scriptId}
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';
    expect(scriptId).toBeTruthy();

    await page.goto('/home');
    await expect(
      page.locator(`[data-testid="project-row"][href="/project/${scriptId}"]`)
    ).toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
