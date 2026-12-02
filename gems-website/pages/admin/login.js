import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { firebaseAuth, googleProvider, isClientConfigured, signInAuth } from '../../lib/firebase/client';
import { isConfigured as isServerConfigured } from '../../lib/firebase/admin';
import { verifySession } from '../../lib/firebase/session';

// Signing in is two steps, and the second one is the one that matters:
//   1. Firebase Auth proves who you are and hands back an ID token.
//   2. That token goes to /api/auth/session, which checks you are an admin and
//      sets the httpOnly cookie every protected page is gated on.
// The client credential is discarded immediately afterwards — the cookie is the
// session from then on.
async function establishSession(credential) {
  const idToken = await credential.user.getIdToken(true);
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const body = await res.json().catch(() => ({}));

  // Nothing on the client needs the Firebase credential once the cookie exists,
  // and an account that was refused admin should not stay signed in here.
  const { signOut } = await import('firebase/auth');
  await signOut(firebaseAuth()).catch(() => {});

  if (!res.ok) throw new Error(body.error || 'Sign-in failed.');
}

// Firebase's own error strings are written for developers. These are for the
// person at the keyboard.
function readableError(e) {
  const code = e?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'That email and password do not match an account.';
  }
  if (code === 'auth/invalid-email') return 'Enter a valid email address.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a few minutes and try again.';
  if (code === 'auth/user-disabled') return 'This account has been disabled.';
  // The guest closed the Google window themselves — not worth an error message.
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
  if (code === 'auth/popup-blocked') return 'Your browser blocked the Google sign-in window.';
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not on the Firebase authorised list. Add it under Authentication → Settings.';
  }
  return e?.message || 'Sign-in failed. Please try again.';
}

export default function AdminLogin({ configured }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const destination = () => {
    const next = router.query.next;
    // Only ever return to a path on this site — never to an absolute URL
    // someone could have put in the query string.
    return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
      ? next
      : '/admin';
  };

  async function run(kind, fn) {
    if (busy) return;
    setError('');
    setBusy(kind);
    try {
      await fn();
      // replace, not push: the login page should not sit in the back history.
      router.replace(destination());
    } catch (e) {
      const message = readableError(e);
      if (message) setError(message);
      setBusy('');
    }
  }

  const withEmail = () =>
    run('email', async () => {
      if (!email.trim() || !password) throw new Error('Enter your email and password.');
      const { signInWithEmailAndPassword } = await import('firebase/auth');
      const cred = await signInWithEmailAndPassword(await signInAuth(), email.trim(), password);
      await establishSession(cred);
    });

  const withGoogle = () =>
    run('google', async () => {
      const { signInWithPopup } = await import('firebase/auth');
      const cred = await signInWithPopup(await signInAuth(), googleProvider());
      await establishSession(cred);
    });

  const locked = !configured || Boolean(busy);

  return (
    <>
      <Head>
        <title>Admin Sign In — GEMS World Dialogue</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Montserrat:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>

      <div className="gadmin gadmin-login">
        <div className="gadmin-login-card">
          <img className="gadmin-login-logo" src="/images/gems-logo.png?v=2" alt="GEMS World Dialogue" />
          <h1>Administration</h1>
          <p className="gadmin-login-sub">Sign in to the GEMS World Dialogue console.</p>

          {!configured && (
            <div className="gadmin-alert">
              Firebase is not configured on this deployment. Copy <code>.env.example</code> to{' '}
              <code>.env.local</code> and fill it in — see <code>BACKEND.md</code>.
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              withEmail();
            }}
          >
            <label className="gadmin-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="you@gemsworlddialogue.com"
                disabled={locked}
              />
            </label>

            <label className="gadmin-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                disabled={locked}
              />
            </label>

            {error && <div className="gadmin-error">{error}</div>}

            <button type="submit" className="gadmin-btn gadmin-btn-gold" disabled={locked}>
              {busy === 'email' ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="gadmin-or">
            <span>or</span>
          </div>

          <button type="button" className="gadmin-btn gadmin-btn-ghost" onClick={withGoogle} disabled={locked}>
            <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
              />
              <path
                fill="#34A853"
                d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
              />
              <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
              <path
                fill="#EA4335"
                d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
              />
            </svg>
            {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
          </button>

          <p className="gadmin-login-note">Access is limited to accounts granted the GEMS admin role.</p>
        </div>
      </div>
    </>
  );
}

export async function getServerSideProps(ctx) {
  // No Firebase, no console: the sign-in page is absent rather than offering a
  // form that cannot authenticate anyone. It returns as soon as the server
  // credentials are configured.
  if (!isServerConfigured()) return { notFound: true };

  // Already signed in? Skip the form entirely.
  const session = await verifySession(ctx.req).catch(() => null);
  if (session) return { redirect: { destination: '/admin', permanent: false } };
  return { props: { configured: isClientConfigured() } };
}
