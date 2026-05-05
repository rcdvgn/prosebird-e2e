import { test, expect } from '@playwright/test';

test.describe('Authentication: Email Check', () => {
  test('[regression] existing email should advance to the sign-in password step', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
    await page.getByTestId('continue-email-btn').click();

    // auth-submit-btn reads "Sign in" in the signin branch, "Get started" in the signup branch
    await expect(page.getByTestId('auth-submit-btn')).toHaveText('Sign in', {
      timeout: 10_000,
    });
  });

  test('[regression] new email should advance to the sign-up password step', async ({ page }) => {
    await page.goto('/login');

    // Static address on a reserved domain, will never exist in Firebase
    await page.getByTestId('email-input').fill('new-user@example.com');
    await page.getByTestId('continue-email-btn').click();

    await expect(page.getByTestId('auth-submit-btn')).toHaveText('Get started', {
      timeout: 10_000,
    });
  });
});
