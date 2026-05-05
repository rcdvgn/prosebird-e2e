import { test, expect } from '@playwright/test';
import { deleteTestAccount } from '../../utils/firebase-helpers';

const testEmail = `vigliano.it+backnav${Date.now()}@gmail.com`;
const testPassword = 'TestPass123!';

test.describe('Onboarding: Back Navigation', () => {
  test('[regression] navigating back should preserve selections from the previous step', async ({ page }) => {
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

    await page.getByTestId('back-btn').click();

    await expect(page.getByTestId('step-counter')).toHaveText('2 of 4');

    // next-btn being enabled proves formData.role survived the Back navigation.
    // If state had been lost, isStepValid() would return false and the button would be disabled.
    await expect(page.getByTestId('next-btn')).toBeEnabled();
  });

  test.afterAll(async ({ request }) => {
    await deleteTestAccount(request, testEmail, testPassword);
  });
});
