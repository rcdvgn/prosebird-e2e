import type { APIRequestContext } from '@playwright/test';

const FIREBASE_PROJECT_ID = 'prosebird-9078d';

/** Signs in with test credentials and returns { idToken, userId }. */
async function signInTestUser(request: APIRequestContext) {
  const apiKey = process.env.FIREBASE_API_KEY!;
  const res = await request.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      data: {
        email: process.env.TEST_USER_EMAIL,
        password: process.env.TEST_USER_PASSWORD,
        returnSecureToken: true,
      },
    }
  );
  const { idToken, localId } = await res.json();
  return { idToken, userId: localId as string };
}

/**
 * Seeds a minimal take via /api/recording/save (Admin SDK, bypasses Firestore client rules).
 * Returns the takeId. Use deleteTestTake in afterAll to clean up.
 */
export async function createTestTake(
  request: APIRequestContext,
  scriptId: string
): Promise<string> {
  const { userId } = await signInTestUser(request);
  const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';

  const res = await request.post(`${baseUrl}/api/recording/save`, {
    data: {
      userId,
      scriptId,
      takeData: {
        sceneId: 'test-scene',
        sceneName: 'Test Scene',
        fileName: 'Test Take 1',
        audioUrl: '',
        audioPath: '',
        durationSeconds: 5,
        transcript: '',
        isFavorite: false,
        fileSizeBytes: 0,
        mimeType: 'audio/webm',
      },
    },
  });

  const body = await res.json();
  if (!body.takeId) throw new Error(`createTestTake failed (${res.status()}): ${JSON.stringify(body)}`);
  return body.takeId as string;
}

/**
 * Deletes a take document from the `takes` Firestore collection.
 * Firestore rules allow authenticated users to delete their own takes (client SDK path).
 * Safe to call even if the take was already deleted.
 */
export async function deleteTestTake(
  request: APIRequestContext,
  takeId: string
): Promise<void> {
  const { idToken } = await signInTestUser(request);

  await request.delete(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/takes/${takeId}`,
    { headers: { Authorization: `Bearer ${idToken}` } }
  );
}

/**
 * Deletes a Firebase Auth account and its Firestore user document.
 * Safe to call even if the account was never created, fails silently.
 */
export async function deleteTestAccount(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<void> {
  const apiKey = process.env.FIREBASE_API_KEY;
  if (!apiKey) return;

  const signInRes = await request.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    { data: { email, password, returnSecureToken: true } }
  );

  if (!signInRes.ok()) return;

  const { idToken, localId } = await signInRes.json();

  // Delete Firestore document first (idToken must still be valid)
  await request.delete(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${localId}`,
    { headers: { Authorization: `Bearer ${idToken}` } }
  );

  await request.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`,
    { data: { idToken } }
  );
}

/**
 * Deletes a Firestore script document created during a test.
 * Uses the main test user credentials from .env to authenticate.
 * Safe to call even if the script was already deleted, fails silently.
 */
export async function deleteTestScript(
  request: APIRequestContext,
  scriptId: string
): Promise<void> {
  const apiKey = process.env.FIREBASE_API_KEY;
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;
  if (!apiKey || !email || !password) return;

  const signInRes = await request.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    { data: { email, password, returnSecureToken: true } }
  );

  if (!signInRes.ok()) return;

  const { idToken } = await signInRes.json();

  await request.delete(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/scripts/${scriptId}`,
    { headers: { Authorization: `Bearer ${idToken}` } }
  );
}
