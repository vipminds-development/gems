// Sign in / sign out.
//
// POST { idToken }  — verify the token, confirm the account is an admin, and
//                     set the httpOnly session cookie.
// DELETE            — clear the cookie.
//
// The browser never holds a long-lived credential: the Firebase ID token is
// used once, here, and the cookie it becomes is unreadable from script.
import { isConfigured } from '../../../lib/firebase/admin';
import {
  SESSION_MAX_AGE_SECONDS,
  createSessionCookie,
  sessionCookieHeader,
} from '../../../lib/firebase/session';

export default async function handler(req, res) {
  if (req.method === 'DELETE') {
    // Max-Age=0 tells the browser to drop it now.
    res.setHeader('Set-Cookie', sessionCookieHeader('', 0));
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!isConfigured()) {
    return res.status(503).json({ error: 'The server is not connected to Firebase yet.' });
  }

  const { idToken } = req.body || {};
  if (!idToken || typeof idToken !== 'string') {
    return res.status(400).json({ error: 'Missing sign-in token.' });
  }

  let session;
  try {
    session = await createSessionCookie(idToken);
  } catch (e) {
    console.error('Session creation failed:', e);
    return res.status(401).json({ error: 'That sign-in could not be verified. Please try again.' });
  }

  // Authenticated, but not an admin. Say so plainly rather than pretending the
  // password was wrong — the person knows they signed in successfully.
  if (!session) {
    return res.status(403).json({
      error: 'This account does not have GEMS admin access.',
    });
  }

  res.setHeader('Set-Cookie', sessionCookieHeader(session.cookie, SESSION_MAX_AGE_SECONDS));
  return res.status(200).json({
    ok: true,
    admin: { uid: session.decoded.uid, email: session.decoded.email || null },
  });
}
