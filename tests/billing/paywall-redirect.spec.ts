import { test, expect } from '@playwright/test';

// Run without the main test account's session, this test owns its own auth state
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Billing: Paywall Redirect', () => {
  test('[smoke] unsubscribed user navigating to /home should be redirected to /pricing', async ({ page }) => {
    await page.goto('/login');

    // Two-step auth flow (same pattern as login-email.spec.ts)
    await page.getByTestId('email-input').fill(process.env.TEST_USER_NO_SUB_EMAIL!);
    await page.getByTestId('continue-email-btn').click();
    await page.getByTestId('password-input').fill(process.env.TEST_USER_NO_SUB_PASSWORD!);
    await page.getByTestId('auth-submit-btn').click();

    // Post-login destination varies (onboardCompleted true → /home, false → /onboarding).
    // We don't care which, we're testing the paywall gate, not the login flow.
    await page.waitForURL(/\/(home|onboarding|pricing)/, { timeout: 15_000 });

    await page.goto('/home');

    // PrivateLayout checks subscription status; no active subscription → router.push('/pricing')
    await expect(page).toHaveURL(/\/pricing/, { timeout: 10_000 });
  });
});
