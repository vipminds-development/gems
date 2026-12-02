// Minimal backend for the GEMS Supporter Journey Square integration.
//
// This is the piece that actually charges the card. It exists because
// Square's CreatePayment call requires a secret access token, and secrets
// must never live in a webpage (anyone could view-source and steal it).
//
// SETUP
//   1. npm install
//   2. cp .env.example .env   (then fill in SQUARE_ACCESS_TOKEN)
//   3. npm start
//   The server listens on http://localhost:4000 by default, matching the
//   PAYMENT_ENDPOINT constant in gems_supporter_journey.html.
//
// GOING LIVE
//   Set SQUARE_ENV=production and swap SQUARE_ACCESS_TOKEN for your
//   production access token (from developer.squareup.com/apps, with the
//   dashboard toggled to "Production"). Never commit real tokens to git.

// Hostinger caps processes per account, counting threads, and this app shares
// that cap with the two GEMS Next.js sites. Node starts 4 libuv pool threads by
// default; this server only needs them for the odd DNS lookup or TLS handshake.
// Must be set before anything touches the pool, so it stays at the very top.
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '2';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { SquareClient, SquareEnvironment } = require('square');
const nodemailer = require('nodemailer');

const PORT = process.env.PORT || 4000;
const isProduction = (process.env.SQUARE_ENV || 'sandbox').toLowerCase() === 'production';

if (!process.env.SQUARE_ACCESS_TOKEN) {
  console.error('Missing SQUARE_ACCESS_TOKEN. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const square = new SquareClient({
  environment: isProduction ? SquareEnvironment.Production : SquareEnvironment.Sandbox,
  token: process.env.SQUARE_ACCESS_TOKEN,
});

// Thank-you email — sent via a real Hostinger mailbox over SMTP.
const mailer = process.env.SMTP_USER && process.env.SMTP_PASS
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.hostinger.com',
      port: Number(process.env.SMTP_PORT || 465),
      secure: true, // port 465 uses implicit TLS
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;
const EMAIL_FROM = process.env.EMAIL_FROM || `GEMS World Dialogue <${process.env.SMTP_USER}>`;

function formatUSD(cents) {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

async function sendThankYouEmail({ guestEmail, guestName, tierName, amount }) {
  if (!mailer || !guestEmail) return;
  const name = guestName || 'Friend';
  try {
    await mailer.sendMail({
      from: EMAIL_FROM,
      to: guestEmail,
      subject: `Thank you for standing with GEMS World Dialogue`,
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#1a1a1a;">
          <h2 style="margin-bottom:4px;">Thank you, ${name}.</h2>
          <p>Your ${formatUSD(amount)} contribution as <strong>${tierName || 'a Supporter'}</strong> has been received, and your name is now counted among those carrying GEMS World Dialogue forward.</p>
          <p>Your credential and next steps will follow separately. We're grateful to have you standing with the mission.</p>
          <p style="margin-top:24px;color:#666;font-size:13px;">GEMS World Dialogue &middot; Beverly Hills</p>
        </div>
      `,
    });
  } catch (err) {
    console.error('Thank-you email failed to send:', err);
  }
}

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5500')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

const app = express();
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.post('/payment', async (req, res) => {
  const { sourceId, locationId, amount, currency, idempotencyKey, guestName, guestEmail, tierName } = req.body || {};

  if (!sourceId || !locationId || !amount) {
    return res.status(400).json({ success: false, error: 'Missing sourceId, locationId, or amount.' });
  }

  try {
    const { payment } = await square.payments.create({
      idempotencyKey: idempotencyKey || crypto.randomUUID(),
      locationId,
      sourceId,
      amountMoney: {
        amount: BigInt(amount), // amount is in the smallest currency unit (cents for USD)
        currency: currency || 'USD',
      },
    });

    res.json({
      success: true,
      payment: {
        id: payment.id,
        status: payment.status,
        receiptUrl: payment.receiptUrl,
      },
    });

    // Fire-and-forget: the charge already succeeded and the response is
    // already sent, so a slow or failing email must never affect the payment.
    sendThankYouEmail({ guestEmail, guestName, tierName, amount });
  } catch (err) {
    console.error('Square CreatePayment failed:', err);
    const message = err && err.errors ? JSON.stringify(err.errors) : (err.message || 'Payment failed');
    res.status(502).json({ success: false, error: message });
  }
});

app.get('/health', (req, res) => res.json({ ok: true, environment: isProduction ? 'production' : 'sandbox' }));

app.listen(PORT, () => {
  console.log(`Square payment server running on http://localhost:${PORT} (${isProduction ? 'PRODUCTION' : 'sandbox'} mode)`);
});
