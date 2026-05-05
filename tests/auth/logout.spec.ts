import { test, expect } from '@playwright/test';

test.describe('Authentication: Logout', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test so we have an authenticated session to log out of
    await page.goto('/login');
    await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
    await page.getByTestId('continue-email-btn').click();
    await page.getByTestId('password-input').fill(process.env.TEST_USER_PASSWORD!);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page).toHaveURL(/\/home/, { timeout: 10_000 });
  });

  test('[smoke] user should be redirected to login after logging out', async ({ page }) => {
    await page.getByTestId('account-menu-btn').click();
    await page.getByTestId('logout-btn').click();

    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });

  test('[regression] protected routes should redirect to login after logging out', async ({ page }) => {
    await page.getByTestId('account-menu-btn').click();
    await page.getByTestId('logout-btn').click();
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });

    // PrivateLayout redirects unauthenticated users to /login
    await page.goto('/home');
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });
});
