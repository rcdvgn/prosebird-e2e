import { test, expect } from '@playwright/test';
import { deleteTestAccount } from '../../utils/firebase-helpers';

const testEmail = `vigliano.it+onboard${Date.now()}@gmail.com`;
const testPassword = 'TestPass123!';

test.describe('Onboarding: Complete Flow', () => {
  test('[smoke] user should be able to complete all 4 steps and be redirected to pricing', async ({ page }) => {
    // Sign up to get a fresh account with no onboardCompleted flag
    await page.goto('/login');
    await page.getByTestId('email-input').fill(testEmail);
    await page.getByTestId('continue-email-btn').click();
    await page.getByTestId('password-input').fill(testPassword);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10_000 });

    // Step 1: both name and consent are required; next-btn stays disabled until both are filled
    await page.getByTestId('name-input').fill('Test User');
    await page.getByTestId('consent-checkbox').click();
    await page.getByTestId('next-btn').click();

    await page.getByTestId('role-option-creator').click();
    await page.getByTestId('next-btn').click();

    // Making a selection on the optional steps changes the button label from "Skip" to "Next"
    await page.getByTestId('content-chip-Tutorials').click();
    await page.getByTestId('next-btn').click();

    await page.getByTestId('source-option-google').click();
    await page.getByTestId('next-btn').click();

    // Non-exempt user, completeOnboarding() redirects to /pricing?source=onboarding
    await expect(page).toHaveURL(/\/pricing/, { timeout: 15_000 });
  });

  test.afterAll(async ({ request }) => {
    await deleteTestAccount(request, testEmail, testPassword);
  });
});
