// Browser-side Firebase. Deliberately narrow: Auth only.
//
// The login page uses this to prove who the user is and get an ID token; that
// token is immediately traded for an httpOnly session cookie at
// /api/auth/session, and from then on the server does the deciding. No
// Firestore access happens from the browser, so nothing here can read data.
import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, setPersistence, inMemoryPersistence } from 'firebase/auth';

// These are publishable by design — Firebase config is not a secret. What
// protects the data is the security rules plus the admin custom claim.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** True when the browser has enough config to attempt a sign-in. */
export function isClientConfigured() {
  return Boolean(config.apiKey && config.authDomain && config.projectId);
}

export function firebaseAuth() {
  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}

/**
 * The auth instance, with persistence already settled.
 *
 * The session cookie is the source of truth, so the SDK has no reason to keep
 * its own copy of the credential in localStorage where an XSS could reach it —
 * in-memory means it is gone the moment the tab closes. Sign-in awaits this so
 * the persistence mode is in force before a credential exists.
 */
export async function signInAuth() {
  const auth = firebaseAuth();
  await setPersistence(auth, inMemoryPersistence);
  return auth;
}

export const googleProvider = () => {
  const p = new GoogleAuthProvider();
  // Always ask which account — admins often have several signed in.
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};
