import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

let scriptId: string;

test.describe('Script Editor: Paste Multi-Scene', () => {
  test('[smoke] pasting text with multiple sections should split into separate scene blocks', async ({ page }) => {
    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-text-input').first()).toBeVisible({ timeout: 5_000 });

    // The input must be document.activeElement when the paste event fires
    await page.getByTestId('scene-text-input').first().click();

    // Two sections separated by a blank line: 1 fills the existing block, 1 creates a new one
    const pasteText = 'Opening scene\n\nThis is the content of scene two.';

    // parseScenes intercepts paste only when there are 2 or more sections, so a synthetic ClipboardEvent is needed
    await page.evaluate((text) => {
      const el = document.activeElement as HTMLElement;
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      el.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })
      );
    }, pasteText);

    await expect(page.getByTestId('scene-block')).toHaveCount(2, { timeout: 5_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
