// The public endpoint behind both home-page forms.
//
// This is the one place on the site where an anonymous visitor causes a write.
// Firestore itself is closed to the browser (see firestore.rules), so
// everything a visitor can create has to come through here, shaped by
// lib/submissions.js and nothing else.
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, isConfigured } from '../../lib/firebase/admin';
import { sendEnquiryNotification, smtpConfig } from '../../lib/notify';
import { clientIp, createRateLimiter } from '../../lib/rate-limit';
import {
  FORM_TYPES,
  SOURCE,
  SUBMISSIONS,
  normalizeSubmission,
  validateSubmission,
} from '../../lib/submissions';

const rateLimited = createRateLimiter(5);

export const config = {
  // These are short text forms; anything larger is not a guest filling one in.
  api: { bodyParser: { sizeLimit: '32kb' } },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  // Either destination is enough to accept an enquiry. Only turn people away
  // when there is nowhere at all to put it.
  if (!isConfigured() && !smtpConfig()) {
    return res.status(503).json({ error: 'The form is not connected yet. Please email us instead.' });
  }

  const { type, values } = req.body || {};
  if (!FORM_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Unknown form.' });
  }

  if (rateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'Too many submissions. Please wait a moment.' });
  }

  const record = normalizeSubmission(type, values);
  const { valid, errors } = validateSubmission(type, record);
  if (!valid) {
    return res.status(400).json({ error: 'Please complete the required fields.', fields: errors });
  }

  // An enquiry is kept two ways: the Firestore document, which the admin inbox
  // reads, and an email to the GEMS mailbox. They are attempted independently
  // so one being down cannot lose the enquiry — if either lands, the visitor's
  // message reached us and they are told so.
  //
  // With no Firebase configured the site runs email-only: the attempt is
  // skipped rather than made and caught, so the logs stay quiet and the
  // visitor is not waiting on a call that cannot succeed.
  let stored = false;
  if (isConfigured()) {
    try {
      await adminDb()
        .collection(SUBMISSIONS)
        .add({
          ...record,
          type,
          source: SOURCE,
          status: 'new',
          createdAt: FieldValue.serverTimestamp(),
          // Kept for spam triage and nothing else.
          meta: {
            ip: clientIp(req),
            userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
            referer: String(req.headers.referer || '').slice(0, 300),
          },
        });
      stored = true;
    } catch (e) {
      console.error('Submission write failed:', e);
    }
  }

  // Never throws; returns { sent } either way.
  const { sent } = await sendEnquiryNotification({ type, values: record });

  if (!stored && !sent) {
    return res.status(502).json({ error: 'We could not record that. Please try again shortly.' });
  }
  if (!stored) {
    // The email got through, so the enquiry is not lost — but the inbox will
    // not show it, which is worth knowing about in the log.
    console.error('Enquiry emailed but NOT stored — it will be missing from /admin.');
  }

  return res.status(200).json({ ok: true });
}
