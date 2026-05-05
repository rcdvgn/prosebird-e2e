import { test, expect } from '@playwright/test';
import { deleteTestAccount } from '../../utils/firebase-helpers';

// A unique alias per run: Firebase treats these as separate accounts,
// Gmail delivers them all to the same inbox.
const testEmail = `vigliano.it+signup${Date.now()}@gmail.com`;
const testPassword = 'TestPass123!';

test.describe('Authentication: Email Sign-up', () => {
  test('[smoke] new user should be able to sign up with email and be redirected to onboarding', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email-input').fill(testEmail);
    await page.getByTestId('continue-email-btn').click();

    await page.getByTestId('password-input').fill(testPassword);
    await page.getByTestId('auth-submit-btn').click();

    // New users have no onboardCompleted flag, so PublicLayout redirects to /onboarding
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    await deleteTestAccount(request, testEmail, testPassword);
  });
});
