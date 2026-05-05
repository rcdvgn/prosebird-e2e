import { test, expect } from '@playwright/test';

test.describe('Authentication: Error States', () => {
  test('[regression] wrong password should show a Sonner error toast', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
    await page.getByTestId('continue-email-btn').click();

    await page.getByTestId('password-input').fill('wrongpassword');
    await page.getByTestId('auth-submit-btn').click();

    // Prosebird has no inline error elements, all auth errors surface as Sonner toasts
    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test('[regression] continue button should be disabled when email field is empty', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByTestId('continue-email-btn')).toBeDisabled();
  });

  test('[regression] submit button should be disabled when password field is empty', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email-input').fill(process.env.TEST_USER_EMAIL!);
    await page.getByTestId('continue-email-btn').click();

    await expect(page.getByTestId('auth-submit-btn')).toBeDisabled();
  });
});
