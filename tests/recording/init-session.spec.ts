import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

// Grant mic permission for this file only
test.use({ permissions: ['microphone'] });

let scriptId: string;

test.describe('Recording: Session Initialisation', () => {
  test('[smoke] clicking record should call /api/session/init and enter the recording state', async ({ page }) => {
    // Mock the WebSocket so AssemblyAI connection succeeds without a real token.
    // useRecorder uses Promise.all([wsPromise, micPromise]), both must resolve or
    // startRecording throws and returns to idle state.
    await page.addInitScript(() => {
      class MockWebSocket {
        static OPEN = 1;
        readyState = 1;
        onopen: ((e: Event) => void) | null = null;
        onerror: ((e: Event) => void) | null = null;
        onmessage: ((e: MessageEvent) => void) | null = null;
        onclose: (() => void) | null = null;

        constructor(_url: string) {
          // Auto-open on the next tick so onopen is attached before it fires
          setTimeout(() => { if (this.onopen) this.onopen(new Event('open')); }, 0);
        }

        send(_data: unknown) { /* no-op */ }
        close() { this.readyState = 3; }
      }
      (window as any).WebSocket = MockWebSocket;

      // Return a silent MediaStream so getUserMedia resolves without a real mic
      navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext();
        return ctx.createMediaStreamDestination().stream;
      };
    });

    let sessionInitCalled = false;
    await page.route('**/api/session/init', async (route) => {
      sessionInitCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ allowed: true, token: 'fake-token', usage: { transcriptionSeconds: 0 } }),
      });
    });

    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(1, { timeout: 5_000 });

    await page.getByTestId('view-mode-recorder').click();
    await expect(page).toHaveURL(/mode=record/, { timeout: 5_000 });

    await page.getByTestId('record-btn').click();

    await expect.poll(() => sessionInitCalled, { timeout: 5_000 }).toBe(true);
    await expect(page.getByTestId('stop-btn')).toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
