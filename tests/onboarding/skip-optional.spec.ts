import { test, expect } from '@playwright/test';
import { deleteTestAccount } from '../../utils/firebase-helpers';

const testEmail = `vigliano.it+skip${Date.now()}@gmail.com`;
const testPassword = 'TestPass123!';

test.describe('Onboarding: Skip Optional Steps', () => {
  test('[regression] user should be able to skip optional steps and still complete onboarding', async ({ page }) => {
    // Sign up to land on /onboarding with a fresh account
    await page.goto('/login');
    await page.getByTestId('email-input').fill(testEmail);
    await page.getByTestId('continue-email-btn').click();
    await page.getByTestId('password-input').fill(testPassword);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10_000 });

    await page.getByTestId('name-input').fill('Test User');
    await page.getByTestId('consent-checkbox').click();
    await page.getByTestId('next-btn').click();

    await page.getByTestId('role-option-creator').click();
    await page.getByTestId('next-btn').click();

    // The button label switches from "Next" to "Skip" when no selection is made on optional steps
    await expect(page.getByTestId('next-btn')).toHaveText('Skip');
    await page.getByTestId('next-btn').click();

    await expect(page.getByTestId('next-btn')).toHaveText('Skip');
    await page.getByTestId('next-btn').click();

    // Skipping optional steps still triggers completeOnboarding() and redirects to /pricing
    await expect(page).toHaveURL(/\/pricing/, { timeout: 15_000 });
  });

  test.afterAll(async ({ request }) => {
    await deleteTestAccount(request, testEmail, testPassword);
  });
});
