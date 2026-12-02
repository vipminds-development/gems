// Admin sessions.
//
// The browser signs in with Firebase Auth and gets a short-lived ID token. That
// token is traded once, at /api/auth/session, for a Firebase *session cookie*:
// httpOnly, so no script can read it, and verifiable on the server without a
// round trip to the client. Every admin page and admin API route is gated on
// that cookie, so a protected page never renders — not even for a flash —
// before access has been decided.
//
// Being signed in is not enough. Access requires the custom claim `admin: true`
// on the account, granted with `npm run grant-admin -- you@example.com`.
import { adminAuth, isConfigured } from './admin';

export const SESSION_COOKIE = '__session';

// Firebase caps session cookies at 14 days. Five is a reasonable middle: long
// enough not to nag, short enough that a forgotten laptop expires on its own.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

/**
 * Trade a freshly minted ID token for a session cookie, refusing anyone who is
 * not an admin. Throws if the token is bad; returns null if the account is
 * valid but not an admin, so the caller can tell the two apart.
 */
export async function createSessionCookie(idToken) {
  const auth = adminAuth();
  // checkRevoked: a token issued before the account was disabled must not work.
  const decoded = await auth.verifyIdToken(idToken, true);
  if (decoded.admin !== true) return null;

  const expiresIn = SESSION_MAX_AGE_SECONDS * 1000;
  const cookie = await auth.createSessionCookie(idToken, { expiresIn });
  return { cookie, decoded };
}

/** Decoded claims for the request's session, or null if there is no valid one. */
export async function verifySession(req) {
  const value = readCookie(req.headers?.cookie, SESSION_COOKIE);
  if (!value) return null;
  try {
    // checkRevoked again: revoking a user's tokens must log them out everywhere
    // on their next request, not whenever the cookie happens to expire.
    const decoded = await adminAuth().verifySessionCookie(value, true);
    return decoded.admin === true ? decoded : null;
  } catch {
    // Expired, revoked, tampered with, or signed by another project — all the
    // same answer from here: not signed in.
    return null;
  }
}

/**
 * Wrap a getServerSideProps so the page only renders for an admin. Anyone else
 * is redirected to the login page, with `next` set so they land back where they
 * were aiming after signing in.
 */
export function withAdminPage(getProps) {
  return async function guarded(ctx) {
    // The console is only meaningful with Firebase behind it. Without it the
    // whole of /admin answers 404 rather than presenting a sign-in that cannot
    // work — and it comes back on its own once Firebase is configured.
    if (!isConfigured()) return { notFound: true };

    const session = await verifySession(ctx.req);
    if (!session) {
      const next = encodeURIComponent(ctx.resolvedUrl || '/admin');
      return { redirect: { destination: `/admin/login?next=${next}`, permanent: false } };
    }
    const admin = { uid: session.uid, email: session.email || null, name: session.name || null };
    if (!getProps) return { props: { admin } };
    const result = await getProps(ctx, session);
    // Merge, so a wrapped page can add props without restating `admin`.
    if (result?.props) return { ...result, props: { admin, ...result.props } };
    return result;
  };
}

/** Wrap an API route so only an admin can reach it. */
export function withAdminApi(handler) {
  return async function guarded(req, res) {
    // Matches withAdminPage: with no Firebase there is no console, so its
    // endpoints are absent rather than merely unauthorised.
    if (!isConfigured()) return res.status(404).json({ error: 'Not found.' });

    const session = await verifySession(req);
    if (!session) return res.status(401).json({ error: 'Not signed in.' });
    return handler(req, res, session);
  };
}

// --- cookie plumbing -------------------------------------------------------
// Hand-rolled rather than pulling in a dependency: this is all it needs to do.

export function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}

export function sessionCookieHeader(value, maxAge) {
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax', // Lax, not Strict: the cookie must survive an OAuth redirect back.
  ];
  // Secure would make the cookie unusable over plain http://localhost in dev.
  if (process.env.NODE_ENV === 'production') attrs.push('Secure');
  return attrs.join('; ');
}
