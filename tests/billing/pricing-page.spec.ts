import { test, expect } from '@playwright/test';

// /pricing is a public page, run without auth so the CTA shows "Start Free Trial" rather than "Manage Subscription"
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Billing: Pricing Page', () => {
  test('[smoke] pricing page should load and display the Pro plan with a CTA', async ({ page }) => {
    await page.goto('/pricing');

    await expect(page.getByTestId('pricing-plan-card')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('plan-name')).toHaveText('Pro');
    await expect(page.getByTestId('plan-cta-btn')).toHaveText('Start Free Trial');
  });

  test('[regression] billing toggle should switch price between monthly ($19) and yearly ($15)', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.getByTestId('plan-price')).toBeVisible({ timeout: 10_000 });

    await expect(page.getByTestId('plan-price')).toHaveText('$19');

    await page.getByTestId('billing-toggle').click();

    await expect(page.getByTestId('plan-price')).toHaveText('$15');
  });
});
