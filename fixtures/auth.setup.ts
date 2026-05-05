import { test as setup, expect } from '@playwright/test';

const authFile = 'fixtures/.auth/user.json';

// Runs once before any test that depends on the 'setup' project.
// Logs in as the main test user and saves the browser storage state to disk.
// Tests in the 'chromium-authenticated' project load this file so they
// start already logged in without repeating the auth flow.
setup('authenticate as test user', async ({ page }) => {
  await page.goto('/login');

  await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
  await page.getByTestId('continue-email-btn').click();
  await page.getByTestId('password-input').fill(process.env.TEST_USER_PASSWORD!);
  await page.getByTestId('auth-submit-btn').click();

  await expect(page).toHaveURL(/\/home/, { timeout: 15_000 });

  await page.context().storageState({ path: authFile });
});
