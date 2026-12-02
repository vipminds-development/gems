// The endpoint behind "Send my selection" on /get-involved.
//
// A selection is kept the same two ways an enquiry is (see api/submissions.js):
// a Firestore document, which /admin/selections reads, and an email to the GEMS
// inbox. Either landing is enough to tell the visitor it arrived. The visitor's
// own confirmation email is sent too, but it is a courtesy: a bounced
// confirmation does not make the selection lost.
//
// Prices are never taken from the browser. The cart arrives as project ids and
// quantities and is priced here from lib/sdg-projects.js.
import { FieldValue } from 'firebase-admin/firestore';
import { SELECTIONS } from '../../lib/admin-data';
import { adminDb, isConfigured } from '../../lib/firebase/admin';
import { smtpConfig } from '../../lib/notify';
import { clientIp, createRateLimiter } from '../../lib/rate-limit';
import { sendSelectionEmails } from '../../lib/selection-email';
import { priceSelection } from '../../lib/sdg-projects';
import { SOURCE } from '../../lib/submissions';

// Each send also emails whatever address was typed in, so this is held tighter
// than the enquiry forms.
const rateLimited = createRateLimiter(3);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const config = {
  api: { bodyParser: { sizeLimit: '16kb' } },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!isConfigured() && !smtpConfig()) {
    return res
      .status(503)
      .json({ error: 'Sending is not connected yet. Please email info@gemsworlddialogue.com instead.' });
  }

  const body = req.body || {};

  // A field no person sees. Anything that fills it in is a bot; it is told the
  // send worked so it has no reason to try again.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true, confirmationSent: true });

  if (rateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'Too many sends. Please wait a minute and try again.' });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 254);
  const message = clean(body.message, 3000);
  const selection = priceSelection(body.items && typeof body.items === 'object' ? body.items : {});

  const fields = {};
  if (!name) fields.name = 'Please tell us your name.';
  if (!EMAIL.test(email)) fields.email = 'Please enter a valid email address.';
  if (Object.keys(fields).length) {
    return res.status(400).json({ error: 'Please complete the required fields.', fields });
  }
  if (selection.lines.length === 0) {
    return res.status(400).json({ error: 'Your selection is empty. Choose at least one project.' });
  }

  let stored = false;
  if (isConfigured()) {
    try {
      await adminDb()
        .collection(SELECTIONS)
        .add({
          source: SOURCE,
          status: 'new',
          name,
          email,
          message,
          lines: selection.lines.map(({ id, sdg, name: project, country, unit, price, qty, subtotal }) => ({
            id, sdg, name: project, country, unit, price, qty, subtotal,
          })),
          items: selection.items,
          goals: selection.goals,
          total: selection.total,
          currency: 'USD',
          createdAt: FieldValue.serverTimestamp(),
          meta: {
            ip: clientIp(req),
            userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
          },
        });
      stored = true;
    } catch (e) {
      console.error('Selection write failed:', e);
    }
  }

  const sent = await sendSelectionEmails({ name, email, message, selection });

  if (!stored && !sent.team) {
    return res.status(502).json({ error: 'We could not send your selection. Please try again shortly.' });
  }
  if (!stored) console.error('Selection emailed but NOT stored — it will be missing from /admin.');

  return res.status(200).json({ ok: true, confirmationSent: sent.visitor });
}
