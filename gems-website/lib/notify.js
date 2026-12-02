// Enquiry notifications.
//
// A form submission is emailed to the GEMS inbox, and stored in Firestore when
// Firebase is configured. Where it is not — the current arrangement — this
// email IS the enquiry, the only copy of it, which is why nothing in here may
// throw: a mail server having a bad afternoon must never show a visitor an
// error for something that already worked, and must never lose the message
// quietly. A failed send is logged in full.
//
// The SMTP conventions match gems-invitation/lib/notify.js, so both properties
// send through the same Hostinger mailbox in the same way.
import nodemailer from 'nodemailer';
import { isConfigured as firebaseConfigured } from './firebase/admin';
import { FORMS } from './submissions';

// Visitor-supplied text goes into an HTML email, so it is escaped on the way in.
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

/**
 * Undo what a hosting panel does to a secret on the way in.
 *
 * Hostinger's environment editor escapes shell-special characters: the panel
 * holds a 14-character password and the process receives 15, which fails
 * authentication with a password that is otherwise correct. Rather than
 * require a password with no `$` or `!` in it, the escaping is reversed here.
 *
 * Deliberately conservative — it removes a backslash only where it precedes a
 * character a shell would have needed it for, and strips a wrapping pair of
 * quotes. A trailing space is left alone: it could be part of the password.
 */
export function normalizeSecret(raw) {
  let v = String(raw ?? '');
  v = v.replace(/^(['"])([\s\S]*)\1$/, '$2');
  v = v.replace(/\\([$!`"'\\])/g, '$1');
  v = v.replace(/[\r\n]+$/, '');
  return v;
}

export function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = normalizeSecret(process.env.SMTP_PASS);
  if (!host || !user || !pass) return null;

  // 465 is implicit TLS; 587 upgrades with STARTTLS.
  const port = Number(process.env.SMTP_PORT || 465);

  return {
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    // Hostinger rejects a From that is not the authenticated mailbox, so the
    // sender defaults to the account we log in as.
    from: process.env.SMTP_FROM || `GEMS World Dialogue <${user}>`,
  };
}

/** Who gets told about a new enquiry. Comma-separated in the environment. */
export function recipients() {
  const configured = process.env.ENQUIRY_NOTIFICATION_EMAILS || process.env.SMTP_USER || '';
  return configured
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function composeEnquiryEmail({ type, values }) {
  const form = FORMS[type];
  const label = form?.label || type;

  // Only the fields this form actually declares, and only the ones filled in —
  // so a shared idea does not arrive with six empty rows.
  const rows = (form?.fields || [])
    .map((f) => {
      const raw = values[f.key];
      if (f.type === 'boolean') return [f.key, raw ? 'Yes' : 'No'];
      return [f.key, typeof raw === 'string' ? raw.trim() : ''];
    })
    .filter(([, v]) => v !== '');

  const LABELS = {
    name: 'Name',
    email: 'Email',
    org: 'Organisation',
    title: 'Title / Role',
    country: 'Country',
    interest: 'Writing as',
    message: 'Message',
    updates: 'Wants updates',
    consent: 'Consented to contact',
  };

  const subject = `${label}: ${values.name || 'New enquiry'}`;

  // The admin inbox is only pointed at when there is one — with Firebase
  // unconfigured /admin does not exist, and an email should not send its reader
  // to a 404. Replying to this message reaches the enquirer either way.
  const hasInbox = firebaseConfigured();
  const footer = hasInbox
    ? 'Read and reply in the admin inbox: https://www.gemsworlddialogue.com/admin'
    : 'Reply to this email to answer them directly.';

  const text = [
    `A new ${label.toLowerCase()} has come in through gemsworlddialogue.com.`,
    '',
    ...rows.map(([k, v]) => `${(LABELS[k] || k).padEnd(22)} ${v}`),
    '',
    footer,
  ].join('\n');

  const html = `
    <div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:620px;color:#1c2331">
      <p style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#b8862f;margin:0 0 6px">
        GEMS World Dialogue
      </p>
      <h2 style="margin:0 0 18px;font-size:19px">${esc(label)}</h2>
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px">
        ${rows
          .map(
            ([k, v]) => `
          <tr>
            <td style="padding:8px 14px 8px 0;color:#6b7385;vertical-align:top;white-space:nowrap">
              ${esc(LABELS[k] || k)}
            </td>
            <td style="padding:8px 0;vertical-align:top;white-space:pre-wrap">${esc(v)}</td>
          </tr>`
          )
          .join('')}
      </table>
      <p style="margin:22px 0 0;font-size:13px;color:#6b7385">
        ${
          hasInbox
            ? '<a href="https://www.gemsworlddialogue.com/admin" style="color:#b8862f">Open the admin inbox</a>'
            : 'Reply to this email to answer them directly.'
        }
      </p>
    </div>`;

  return {
    to: recipients(),
    subject,
    text,
    html,
    // A reply goes straight back to the person who wrote in.
    replyTo: typeof values.email === 'string' && values.email.includes('@') ? values.email : undefined,
  };
}

async function deliver(message) {
  const smtp = smtpConfig();

  if (!smtp || message.to.length === 0) {
    const why = !smtp ? 'no SMTP credentials' : 'no ENQUIRY_NOTIFICATION_EMAILS set';
    // Logged in full so the enquiry is recoverable from the server log even
    // when mail is not configured.
    console.log(
      `\n=== ENQUIRY NOTIFICATION (not sent — ${why}) ===\n` +
        `To: ${message.to.join(', ') || '(nobody)'}\n` +
        `Subject: ${message.subject}\n\n${message.text}\n` +
        `=== END ENQUIRY NOTIFICATION ===\n`
    );
    return { sent: false, reason: why };
  }

  const { from, ...transportOptions } = smtp;
  const transport = nodemailer.createTransport(transportOptions);

  const info = await transport.sendMail({
    from,
    to: message.to.join(', '),
    subject: message.subject,
    text: message.text,
    html: message.html,
    ...(message.replyTo ? { replyTo: message.replyTo } : {}),
  });

  console.log(`Enquiry notification sent to ${message.to.join(', ')} (${info.messageId})`);
  return { sent: true, messageId: info.messageId };
}

/** Best-effort. Never throws — the caller has a visitor waiting. */
export async function sendEnquiryNotification(submission) {
  try {
    return await deliver(composeEnquiryEmail(submission));
  } catch (e) {
    // Log loudly: this line is the record of an enquiry whose email did not
    // arrive. The Firestore document is still there either way.
    console.error('ENQUIRY NOTIFICATION FAILED (the submission was still saved):', e);
    console.error('Unnotified enquiry:', JSON.stringify(submission));
    return { sent: false, reason: e.message };
  }
}
