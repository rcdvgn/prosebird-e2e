import { test, expect } from '@playwright/test';
import { deleteTestScript } from '../../utils/firebase-helpers';

test.use({ permissions: ['microphone'] });

let scriptId: string;

test.describe('Recording: Record a Take', () => {
  test('[smoke] recording and stopping should produce a take ready to save', async ({ page }) => {
    // Mock WebSocket (AssemblyAI) and getUserMedia, both must resolve for startRecording
    // to succeed (useRecorder.ts uses Promise.all on both)
    await page.addInitScript(() => {
      class MockWebSocket {
        static OPEN = 1;
        readyState = 1;
        onopen: ((e: Event) => void) | null = null;
        onerror: ((e: Event) => void) | null = null;
        onmessage: ((e: MessageEvent) => void) | null = null;
        onclose: (() => void) | null = null;

        constructor(_url: string) {
          setTimeout(() => { if (this.onopen) this.onopen(new Event('open')); }, 0);
        }

        send(_data: unknown) { /* no-op */ }
        close() { this.readyState = 3; }
      }
      (window as any).WebSocket = MockWebSocket;

      navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext();
        return ctx.createMediaStreamDestination().stream;
      };
    });

    await page.route('**/api/session/init', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ allowed: true, token: 'fake-token', usage: { transcriptionSeconds: 0 } }),
      })
    );

    await page.goto('/home');
    await page.getByTestId('new-project-btn').click();
    await page.waitForURL(/\/project\//, { timeout: 10_000 });
    scriptId = page.url().match(/\/project\/([^/?]+)/)?.[1] ?? '';

    await page.getByTestId('add-scene-btn').click();
    await expect(page.getByTestId('scene-block')).toHaveCount(1, { timeout: 5_000 });

    await page.getByTestId('view-mode-recorder').click();
    await expect(page).toHaveURL(/mode=record/, { timeout: 5_000 });

    await page.getByTestId('record-btn').click();
    await expect(page.getByTestId('stop-btn')).toBeVisible({ timeout: 10_000 });

    await page.waitForTimeout(1000);
    await page.getByTestId('stop-btn').click();

    // stopRecording processes the audio blob (with fallback to raw on error) and sets
    // audioBlob, which triggers the review state where save-take-btn becomes visible.
    // Firebase Storage upload and /api/recording/save are excluded from this E2E test -
    // the full save flow is covered in the API suite.
    await expect(page.getByTestId('save-take-btn')).toBeVisible({ timeout: 10_000 });
  });

  test.afterAll(async ({ request }) => {
    if (scriptId) await deleteTestScript(request, scriptId);
  });
});
