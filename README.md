# prosebird-e2e

End-to-end test suite for [Prosebird](https://prosebird.com), a browser-based teleprompter and audio recording tool for content creators.

Built with **Playwright + TypeScript**. Covers authentication, onboarding, project management, script editing, recording, and billing flows across 29 tests.

I built and shipped Prosebird without a test suite. Writing one retroactively, over a weekend against an app that had been in production for months, meant working against existing behavior rather than testing alongside development. The app held up better than I expected.

**[View latest test report →](https://rcdvgn.github.io/prosebird-e2e/)**

## Tested Against

Prosebird [`df5c8ef`](https://github.com/rcdvgn/prosebird/commit/df5c8ef)

![Prosebird script editor](docs/app-screenshot.png)

---

## Tech Stack

| Tool                                       | Purpose                            |
| ------------------------------------------ | ---------------------------------- |
| [Playwright](https://playwright.dev) v1.59 | Browser automation and test runner |
| TypeScript                                 | Type-safe test code                |
| dotenv                                     | Environment variable management    |
| GitHub Actions                             | CI pipeline                        |

---

## Test Coverage

| Suite                                |  Tests | Tags                     | What's Covered                                                                                                   |
| ------------------------------------ | -----: | ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Auth** (`tests/auth/`)             |      9 | smoke, regression        | Sign-up, sign-in, wrong password, empty field validation, two-step email check, logout, protected route redirect |
| **Onboarding** (`tests/onboarding/`) |      3 | smoke, regression        | Complete 4-step flow, skip optional steps, back navigation with state preservation                               |
| **Projects Hub** (`tests/projects/`) |      5 | smoke, regression        | Create, delete, search, star/unstar, bulk delete                                                                 |
| **Script Editor** (`tests/editor/`)  |      6 | smoke, regression        | Auto-save + persistence, multi-scene paste, undo/redo, scene navigation, view mode toggle                        |
| **Recording** (`tests/recording/`)   |      3 | smoke, regression        | Session init, record take (WebSocket + mic mocked), favorite filter                                              |
| **Billing** (`tests/billing/`)       |      3 | smoke, regression        | Paywall redirect for unsubscribed users, pricing page load, billing cycle toggle                                 |
| **Total**                            | **29** | 14 smoke · 15 regression |                                                                                                                  |

Run smoke suite only:

```bash
npx playwright test --grep "\[smoke\]"
```

---

## How to Run

### Prerequisites

- Node.js 18+
- A Prosebird test account with an active Stripe test-mode subscription

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Install Playwright browsers
npx playwright install --with-deps chromium

# 3. Configure environment
cp .env.example .env
# Fill in TEST_USER_EMAIL, TEST_USER_PASSWORD, TEST_USER_NO_SUB_EMAIL,
# TEST_USER_NO_SUB_PASSWORD, FIREBASE_API_KEY
```

### Run

```bash
# Full suite
npx playwright test

# Smoke tests only (fast, ~30s)
npx playwright test --grep "\[smoke\]"

# Single suite
npx playwright test tests/auth/
npx playwright test tests/billing/

# Single file
npx playwright test tests/auth/login-email.spec.ts

# View HTML report after a run
npx playwright show-report
```

---

## Architecture

### `data-testid` selectors

Prosebird had no `data-testid` attributes. Before writing a single test, I mapped every interactive element tests would need to reach, then used AI to apply the attributes across the codebase systematically. The naming decisions and coverage map were mine.

Tests never use text content, CSS classes, or positional selectors.

### Auth state reuse

`fixtures/auth.setup.ts` logs in once at the start of the run and saves the browser storage state (cookies + localStorage) to `fixtures/.auth/user.json`. Suites that don't test auth itself (projects, editor, recording, billing) load this saved state instead of repeating the login flow. This cuts ~5s per test.

Tests that do test auth (auth suite, onboarding suite) manage their own sessions and don't touch the shared state file.

### Parallel execution

`fullyParallel: true` in `playwright.config.ts`. Every test is written to be independent, no test depends on state left by another. Project and take IDs are captured at the test level; selectors are identity-based (`data-script-id`, `data-testid`) not position-based (`.first()`). The full suite runs in ~35s on a local machine.

### Test data cleanup

Every test that creates data cleans it up in `afterAll`. `utils/firebase-helpers.ts` handles this via two Firebase REST API calls: sign in to get an ID token, then delete the Firestore document. For accounts created by signup tests, the Firebase Auth account is also deleted. Tests leave no residual data.

### Mocking for recording tests

Recording is the feature I least wanted to skip (it's core to what Prosebird does), but it's also the hardest to test automatically. The flow depends on two external connections, both intercepted via `page.addInitScript()` before navigation.

The AssemblyAI WebSocket gets replaced with a minimal mock that fires `onopen` on the next tick:

```js
class MockWebSocket {
  readyState = 1;
  onopen = null;
  constructor(_url) {
    setTimeout(() => { if (this.onopen) this.onopen(new Event('open')); }, 0);
  }
  send(_data) {}
  close() { this.readyState = 3; }
}
window.WebSocket = MockWebSocket;
```

`getUserMedia` returns a silent stream from an AudioContext instead of requesting the real microphone:

```js
navigator.mediaDevices.getUserMedia = async () => {
  const ctx = new AudioContext();
  return ctx.createMediaStreamDestination().stream;
};
```

RecordRTC records from the silent stream and produces a valid (silent) WebM blob, which is enough to exercise the full recording state machine without capturing real audio or hitting external APIs.

### Error assertions

Prosebird delivers all user-facing errors via Sonner toast notifications (no inline error DOM elements). Knowing this from building the app made error assertions straightforward - `page.locator('[data-sonner-toast][data-type="error"]')` is the selector throughout.

---

## CI/CD

The GitHub Actions workflow (`.github/workflows/e2e.yml`) uses `workflow_dispatch` (manual trigger) rather than `on: push`. Playwright requires a live application to test against, so the workflow is designed for a self-hosted runner environment. The manual trigger reflects this constraint and shows the pipeline structure without implying it runs automatically.

---

## Test Report

The full interactive HTML report (test tree, timings, per-test traces) is published to GitHub Pages on every workflow run:

**[View latest report →](https://rcdvgn.github.io/prosebird-e2e/)**

To generate and view the report locally:

```bash
npx playwright test
npx playwright show-report
```

![Playwright HTML report](docs/report-screenshot.png)
