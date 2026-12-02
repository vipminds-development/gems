// The two emails a Get Involved selection sends.
//
// One goes to the visitor — their confirmation, with every project they chose —
// and one to the GEMS inbox, with Reply-To set to the visitor so the team's
// answer reaches them directly. They go through the same Hostinger mailbox as
// the enquiry notifications (see lib/notify.js).
//
// The visitor's copy is built from the catalogue and their first name only. It
// deliberately leaves out their free-text message: anyone can type any address
// into the form, and a confirmation must not become a way to send a stranger
// arbitrary words from info@.
import nodemailer from 'nodemailer';
import { isConfigured as firebaseConfigured } from './firebase/admin';
import { esc, recipients, smtpConfig } from './notify';
import { SDGS, money, plural } from './sdg-projects';

const SITE = 'https://www.gemsworlddialogue.com';
const LOGO = `${SITE}/images/gems-logo.png?v=2`;
const INBOX = 'info@gemsworlddialogue.com';

const NAVY = '#06122e';
const GOLD = '#B08D57';
const GOLD_LIGHT = '#F3E2BE';
const MUTE = '#6b7385';
const RULE = '#ece6da';

/** "Maya Jones" → "Maya". Empty when no name was given; callers drop the comma then. */
export function firstName(name) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  return first.slice(0, 40);
}

const qtyLabel = (l) => `${l.qty} ${plural(l.unit, l.qty)} × ${money(l.price)}`;

function linesText(sel) {
  return sel.lines
    .map(
      (l) =>
        `- SDG ${l.sdg} · ${l.name} (${l.country}): ${qtyLabel(l)} = ${money(l.subtotal)}`
    )
    .join('\n');
}

function totalsText(sel) {
  return (
    `Total: ${money(sel.total)} ` +
    `(${sel.items} ${sel.items === 1 ? 'item' : 'items'}, ` +
    `${sel.goals} ${sel.goals === 1 ? 'SDG' : 'SDGs'})`
  );
}

/** One row per project: SDG badge in the goal's colour, name, place, quantity, subtotal. */
function linesHtml(sel) {
  return sel.lines
    .map(
      (l) => `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid ${RULE};vertical-align:top;width:52px">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="width:40px;height:40px;background:${l.color};border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font:700 15px/40px Helvetica,Arial,sans-serif">${l.sdg}</td>
          </tr></table>
        </td>
        <td style="padding:14px 10px 14px 4px;border-bottom:1px solid ${RULE};vertical-align:top;font-family:Helvetica,Arial,sans-serif">
          <div style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${l.color};font-weight:700">SDG ${l.sdg} · ${esc(l.goal)}</div>
          <div style="font-size:16px;font-weight:700;color:#0d1d3a;margin-top:3px">${esc(l.name)}</div>
          <div style="font-size:13px;color:${MUTE};margin-top:3px">📍 ${esc(l.country)} &nbsp;·&nbsp; ${esc(qtyLabel(l))}</div>
        </td>
        <td style="padding:14px 0;border-bottom:1px solid ${RULE};vertical-align:top;text-align:right;white-space:nowrap;font:700 16px Helvetica,Arial,sans-serif;color:${GOLD}">${money(l.subtotal)}</td>
      </tr>`
    )
    .join('');
}

function totalsHtml(sel) {
  const box = (value, label) => `
    <td width="33%" style="padding:0 4px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="background:${NAVY};border-radius:10px;padding:16px 6px;text-align:center;font-family:Helvetica,Arial,sans-serif">
          <div style="font-size:24px;font-weight:700;color:${GOLD_LIGHT};line-height:1.2">${value}</div>
          <div style="font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:#aab2cc;font-weight:700;margin-top:4px">${label}</div>
        </td>
      </tr></table>
    </td>`;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr>
      ${box(sel.items, sel.items === 1 ? 'Item chosen' : 'Items chosen')}
      ${box(sel.goals, sel.goals === 1 ? 'SDG you are part of' : 'SDGs you are part of')}
      ${box(money(sel.total), 'Total')}
    </tr></table>`;
}

/*
 * The visitor's confirmation, built to the designer's template ("GEMS -
 * Confirmation Email template for developer.html"). The markup and inline
 * styles are the template's own; only its {{placeholders}} are filled in here.
 */
const FONT = 'Helvetica Neue,Helvetica,Arial,sans-serif';

/** The thin band of all 17 goal colours, top and bottom of the email. */
const sdgStripe = () =>
  `<tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${SDGS.map(
    (s) => `<td height="6" style="background:${s.c};font-size:0;line-height:0">&nbsp;</td>`
  ).join('')}</tr></table></td></tr>`;

const sectionTitle = (label) =>
  `<div style="font-family:${FONT};font-size:12px;letter-spacing:4px;color:#9C7640;font-weight:800;text-transform:uppercase">${label}</div>
<div style="width:46px;height:3px;background:#D4B06A;margin:12px 0 18px"></div>`;

const projectRow = (l) => `<tr><td style="padding:0 0 12px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:12px;border:1px solid #e6dfd1;border-left:8px solid ${l.color};background:#ffffff"><tr>
<td style="padding:14px 16px;font-family:${FONT};">
<span style="display:inline-block;background:${l.color};color:#ffffff;font-size:10.5px;font-weight:700;letter-spacing:1.5px;padding:4px 10px;border-radius:20px;text-transform:uppercase">SDG ${l.sdg}</span>
<div style="font-size:19px;font-weight:800;color:#0d1d3a;margin-top:8px">${esc(l.name)}</div>
<div style="font-size:12.5px;color:#9aa0aa;margin-top:3px">📍 ${esc(l.country)}</div></td>
<td align="right" valign="middle" style="padding:14px 16px;font-family:${FONT};white-space:nowrap"><div style="font-size:13px;color:#666d7c">${l.qty} ${esc(plural(l.unit, l.qty))}</div><div style="font-size:26px;font-weight:800;color:${l.color};margin-top:2px">${money(l.subtotal)}</div></td>
</tr></table></td></tr>`;

const totalBox = (value, label, gold) =>
  `<td align="center" width="${gold ? 34 : 33}%" style="padding:16px 6px;${
    gold
      ? 'background:#F0C566;background:linear-gradient(180deg,#FCE7AE 0%,#F0C566 55%,#DDA94A 100%);'
      : 'background:#0d1d3a;'
  }border-radius:12px;font-family:${FONT};"><div style="font-size:32px;font-weight:900;color:${
    gold ? '#0d1d3a' : '#ffffff'
  }">${value}</div><div style="font-size:10px;letter-spacing:2px;color:${
    gold ? '#0d1d3a' : '#F3E2BE'
  };font-weight:700;text-transform:uppercase;margin-top:2px">${label}</div></td>`;

const nextStep = (n, colour, tint, title, body, last) =>
  `<tr><td style="padding:0 0 ${last ? 0 : 18}px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${tint};border-radius:12px;border-left:8px solid ${colour}"><tr>
<td width="56" valign="top" style="padding:16px 0 16px 16px"><div style="width:44px;height:44px;border-radius:50%;background:${colour};color:#ffffff;font-family:${FONT};font-size:20px;font-weight:900;line-height:44px;text-align:center">${n}</div></td>
<td valign="top" style="padding:16px 18px 16px 12px;font-family:${FONT};"><div style="font-size:18px;font-weight:800;color:#0d1d3a">${title}</div>
<div style="font-size:14.5px;line-height:1.6;color:#4a5263;margin-top:4px">${body}</div></td></tr></table></td></tr>`;

const STEPS = [
  [
    'We connect you with the organisations',
    'Our team will send you the direct payment details of each local organisation you chose. Your contribution goes from you straight to them.',
  ],
  [
    'You hear the problem from the people living it',
    'We send you their story, told in their own words by the local organisation and by people in the community who face this problem every day. This is the Dialogue.',
  ],
  [
    'You see your choice reach their door',
    'We send you the moment your contribution arrives with the people it was meant for, and the change it brings to their lives. This is the Doorstep.',
  ],
];

/** The visitor's confirmation. */
export function composeConfirmationEmail({ name, email, selection }) {
  const first = firstName(name);
  const dear = first ? `Dear ${first},` : 'Dear friend,';
  const subject = 'Your selection has been received';
  const itemsLabel = selection.items === 1 ? 'item' : 'items';
  const goalsLabel = selection.goals === 1 ? 'SDG' : 'SDGs';

  const text = [
    `${dear} your selection has reached our team.`,
    'Thank you for stepping in.',
    '',
    'YOUR SELECTION',
    ...selection.lines.map(
      (l) => `- SDG ${l.sdg} · ${l.name} (${l.country}): ${l.qty} ${plural(l.unit, l.qty)}, ${money(l.subtotal)}`
    ),
    '',
    `${selection.items} ${itemsLabel} · ${selection.goals} ${goalsLabel} · Total ${money(selection.total)}`,
    '',
    'ZERO $ goes to GEMS World Dialogue. Not one cent. Ever.',
    '',
    'WHAT HAPPENS NEXT',
    ...STEPS.map(([title, body], i) => `${i + 1}. ${title}. ${body}`),
    '',
    'If you would like to change anything in your selection, simply reply to this email.',
    '',
    'With gratitude,',
    'The GEMS World Dialogue Team',
    'www.gemsworlddialogue.com',
  ].join('\n');

  const bold = (s) =>
    s.replace(/\b(Dialogue|Doorstep)\.$/, '<b style="color:#0d1d3a">$1</b>.');

  // One change from the template: the "Dear …" line may wrap. The template holds
  // it to one line, which a long first name would push wider than the email.
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title>
<style>@media only screen and (max-width:480px){.ty{font-size:20px!important}.dear{font-size:11.1px!important}.big{font-size:46px!important}}</style></head>
<body style="margin:0;padding:0;background:#e8e2d6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8e2d6"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 40px rgba(13,29,58,.15)">
<tr><td style="background:#0a1838;background:radial-gradient(ellipse at 50% 0%,#1d3a78 0%,#0d1d3a 55%,#0a1838 100%);padding:40px 32px 36px">
<img src="${LOGO}" width="250" alt="GEMS World Dialogue" style="display:block;width:250px;max-width:75%;height:auto;border:0;margin:0 auto">
<table role="presentation" align="left" cellpadding="0" cellspacing="0" style="margin:46px 0 0 0"><tr>
<td class="dear" style="font-family:${FONT};font-size:17.8px;line-height:1.25;color:#dfe5f0;text-align:left">${esc(dear)} your selection has reached our team.</td></tr>
<tr><td class="ty" style="font-family:${FONT};font-size:32px;line-height:1.2;font-weight:800;color:#ffffff;text-align:left;white-space:nowrap">Thank you for <span style="color:#F2C76A">stepping in.</span></td></tr></table>
</td></tr>
${sdgStripe()}
<tr><td style="background:#ffffff;padding:28px 28px 8px">
${sectionTitle('Your selection')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${selection.lines.map(projectRow).join('')}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="8" style="margin:6px -8px 0 -8px;width:calc(100% + 16px)"><tr>
${totalBox(selection.items, itemsLabel)}
${totalBox(selection.goals, goalsLabel)}
${totalBox(money(selection.total), 'total', true)}
</tr></table>
</td></tr>
<tr><td style="background:#ffffff;padding:20px 28px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d1d3a;border-radius:16px"><tr><td align="center" style="padding:30px 20px 28px">
<div class="big" style="font-family:'Arial Black','Helvetica Neue',Helvetica,Arial,sans-serif;font-size:66px;line-height:1;font-weight:900;letter-spacing:-1px"><span style="color:#F2C76A">ZERO</span> <span style="color:#FF3B4E">$</span></div>
<div style="font-family:${FONT};font-size:10.5px;letter-spacing:4px;color:#ffffff;font-weight:700;margin-top:12px;text-transform:uppercase">goes to GEMS World Dialogue</div>
<div style="font-family:${FONT};font-size:20px;font-weight:800;color:#ffffff;margin-top:10px">Not one cent. <span style="color:#FF4757;font-weight:900">Ever.</span></div>
</td></tr></table></td></tr>
<tr><td style="background:#ffffff;padding:28px 28px 30px">
${sectionTitle('What happens next')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${nextStep(1, '#26BDE2', '#E6F7FC', STEPS[0][0], bold(STEPS[0][1]))}
${nextStep(2, '#FD6925', '#FFF0E6', STEPS[1][0], bold(STEPS[1][1]))}
${nextStep(3, '#4C9F38', '#EDF7E8', STEPS[2][0], bold(STEPS[2][1]), true)}
</table>
<div style="font-family:${FONT};font-size:14px;line-height:1.6;color:#666d7c;margin-top:22px">If you would like to change anything in your selection, simply reply to this email.</div>
</td></tr>
${sdgStripe()}
<tr><td align="center" style="background:#0d1d3a;padding:28px 28px 30px">
<div style="font-family:${FONT};font-size:16px;color:#ffffff;font-weight:800">With gratitude,</div>
<div style="font-family:${FONT};font-size:14px;color:#dfe5f0;margin-top:4px">The GEMS World Dialogue Team</div>
<div style="font-family:${FONT};font-size:13px;margin-top:14px"><a href="${SITE}" style="color:#F3E2BE;text-decoration:none;font-weight:700">www.gemsworlddialogue.com</a></div>
<div style="font-family:${FONT};font-size:10.5px;letter-spacing:4px;color:#9aa6bd;margin-top:12px;text-transform:uppercase">Beverly Hills to the world</div>
</td></tr>
</table></td></tr></table></body></html>`;

  return { to: [email], subject, text, html, replyTo: INBOX };
}

/** The team's copy, for the GEMS inbox. Replying reaches the visitor. */
export function composeTeamEmail({ name, email, message, selection }) {
  const subject = `Get Involved selection: ${name} — ${money(selection.total)}`;
  const hasInbox = firebaseConfigured();

  const text = [
    'A new selection has come in through gemsworlddialogue.com/get-involved.',
    '',
    `Name:    ${name}`,
    `Email:   ${email}`,
    ...(message ? ['', 'Message:', message] : []),
    '',
    linesText(selection),
    '',
    totalsText(selection),
    '',
    'Reply to this email to answer them directly with the next steps. They have been sent a confirmation of their selection.',
  ].join('\n');

  const html = `
    <div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:640px;color:#1c2331">
      <p style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#b8862f;margin:0 0 6px">GEMS World Dialogue</p>
      <h2 style="margin:0 0 18px;font-size:19px">Get Involved selection — ${money(selection.total)}</h2>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 14px 4px 0;color:#6b7385">Name</td><td>${esc(name)}</td></tr>
        <tr><td style="padding:4px 14px 4px 0;color:#6b7385">Email</td><td><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
        ${message ? `<tr><td style="padding:4px 14px 4px 0;color:#6b7385;vertical-align:top">Message</td><td style="white-space:pre-wrap">${esc(message)}</td></tr>` : ''}
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">${linesHtml(selection)}</table>
      ${totalsHtml(selection)}
      <p style="margin:22px 0 0;font-size:13px;color:#6b7385">
        Reply to this email to answer ${esc(firstName(name) || 'them')} directly with the next steps. They have been sent a confirmation of their selection.
        ${hasInbox ? `<br><a href="${SITE}/admin/selections" style="color:#b8862f">Open the selections in the admin console</a>` : ''}
      </p>
    </div>`;

  return { to: recipients(), subject, text, html, replyTo: email };
}

/**
 * Send both emails. Never throws — the visitor is waiting, and the selection is
 * already stored (or about to be reported as lost) by the caller.
 * @returns {Promise<{team: boolean, visitor: boolean}>}
 */
export async function sendSelectionEmails(submission) {
  const team = composeTeamEmail(submission);
  const visitor = composeConfirmationEmail(submission);
  const smtp = smtpConfig();

  if (!smtp || team.to.length === 0) {
    // Logged in full so the selection is recoverable from the server log.
    console.log(
      `\n=== GET INVOLVED SELECTION (not sent — ${!smtp ? 'no SMTP credentials' : 'no recipients'}) ===\n` +
        `To: ${team.to.join(', ') || '(nobody)'}\nSubject: ${team.subject}\n\n${team.text}\n` +
        `=== END GET INVOLVED SELECTION ===\n`
    );
    return { team: false, visitor: false };
  }

  const { from, ...transportOptions } = smtp;
  const transport = nodemailer.createTransport(transportOptions);
  const send = async (m, label) => {
    try {
      const info = await transport.sendMail({
        from,
        to: m.to.join(', '),
        subject: m.subject,
        text: m.text,
        html: m.html,
        replyTo: m.replyTo,
      });
      console.log(`Selection ${label} email sent to ${m.to.join(', ')} (${info.messageId})`);
      return true;
    } catch (e) {
      console.error(`SELECTION ${label.toUpperCase()} EMAIL FAILED:`, e);
      if (label === 'team') console.error('Unnotified selection:', JSON.stringify(submission));
      return false;
    }
  };

  // The team's copy first: if only one gets through, it should be that one.
  const teamSent = await send(team, 'team');
  const visitorSent = await send(visitor, 'confirmation');
  return { team: teamSent, visitor: visitorSent };
}
