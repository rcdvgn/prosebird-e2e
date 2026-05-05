import { test, expect } from '@playwright/test';

test.describe('Authentication: Email Sign-in', () => {
  test('[smoke] existing user should be able to sign in with email and be redirected to home', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
    await page.getByTestId('continue-email-btn').click();

    await page.getByTestId('password-input').fill(process.env.TEST_USER_PASSWORD!);
    await page.getByTestId('auth-submit-btn').click();

    // Subscribed user with completed onboarding, PublicLayout redirects to /home
    await expect(page).toHaveURL(/\/home/, { timeout: 10_000 });
  });
});
