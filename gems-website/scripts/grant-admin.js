// Create, grant, revoke, and list GEMS admins.
//
//   npm run grant-admin -- someone@example.com                    grant admin
//   npm run grant-admin -- someone@example.com --create           create the account too, prompting for a password
//   npm run grant-admin -- someone@example.com --create --password 'secret'
//   npm run grant-admin -- someone@example.com --revoke           remove access, sign them out now
//   npm run grant-admin -- --list                                 who currently has access
//
// Access is a custom claim, `admin: true`, on the Firebase Auth account. Being
// able to sign in is not enough — /api/auth/session refuses to issue a session
// cookie to an account without it.
//
// Claims live in the ID token, so an admin who is already signed in keeps their
// old access until their session cookie expires. Revoking therefore also
// revokes their refresh tokens, which the `checkRevoked` verification in
// lib/firebase/session.js turns into an immediate sign-out.
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Next.js loads .env.local for the app; a plain node script has to do it itself.
// Minimal on purpose: KEY=VALUE, optional quotes, # comments, blank lines.
function loadEnv(file) {
  const full = path.join(__dirname, '..', file);
  if (!fs.existsSync(full)) return;
  for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    const value = m[2].trim().replace(/^"(.*)"$/s, '$1').replace(/^'(.*)'$/s, '$1');
    if (!(m[1] in process.env)) process.env[m[1]] = value;
  }
}

loadEnv('.env.local');

// --- arguments -------------------------------------------------------------

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : null;
};
// The bare argument, skipping anything that is a flag or a flag's value.
const email = (() => {
  const consumed = new Set();
  argv.forEach((a, i) => {
    if (a === '--password') {
      consumed.add(i);
      consumed.add(i + 1);
    } else if (a.startsWith('--')) consumed.add(i);
  });
  return argv.find((a, i) => !consumed.has(i)) || null;
})();

const doList = flag('list');
const doRevoke = flag('revoke');
const doCreate = flag('create');

// --- credentials -----------------------------------------------------------

const missing = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'].filter(
  (k) => !process.env[k]
);
if (missing.length) {
  console.error(`\nMissing ${missing.join(', ')} in .env.local.\n`);
  console.error('Firebase console -> Project settings -> Service accounts ->');
  console.error('"Generate new private key", then copy client_email and private_key across.');
  console.error('Full walkthrough: BACKEND.md step 5.\n');
  process.exit(1);
}

const { cert, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});

const auth = getAuth();

// --- actions ---------------------------------------------------------------

/**
 * Ask for the password at the terminal rather than taking it on the command
 * line, where it would be recorded in shell history. --password is still there
 * for scripted use.
 */
function askPassword() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    // Suppress the echo so the password is not left on screen.
    const stdout = process.stdout;
    const write = stdout.write.bind(stdout);
    rl.question('Password for the new account: ', (answer) => {
      stdout.write = write;
      stdout.write('\n');
      rl.close();
      resolve(answer);
    });
    stdout.write = (chunk, ...rest) => {
      if (!/Password for the new account: $/.test(String(chunk))) return true;
      return write(chunk, ...rest);
    };
  });
}

async function list() {
  const { users } = await auth.listUsers(1000);
  const admins = users.filter((u) => u.customClaims?.admin === true);
  if (!admins.length) {
    console.log('No admins yet. Grant one with: npm run grant-admin -- you@example.com');
    return;
  }
  console.log(`GEMS admins (${admins.length}):`);
  for (const u of admins) {
    const how = u.providerData.map((p) => p.providerId).join(', ') || 'unknown';
    console.log(`  ${u.email || u.uid}   [${how}]`);
  }
}

/** Find the account, creating it first if --create was passed and it is absent. */
async function findOrCreate() {
  try {
    return await auth.getUserByEmail(email);
  } catch (e) {
    if (e.code !== 'auth/user-not-found' || !doCreate) throw e;
  }

  const password = option('password') || (await askPassword());
  if (!password || password.length < 6) {
    console.error('Firebase requires a password of at least 6 characters.');
    process.exit(1);
  }

  const user = await auth.createUser({ email, password, emailVerified: true });
  console.log(`Created account ${email}.`);
  return user;
}

async function apply() {
  const user = doRevoke ? await auth.getUserByEmail(email) : await findOrCreate();

  // Replace the whole claims object rather than merging: admin is the only
  // claim GEMS uses, and a stale one should not survive a revoke.
  await auth.setCustomUserClaims(user.uid, doRevoke ? null : { admin: true });

  if (doRevoke) {
    // Kick every live session immediately instead of waiting five days.
    await auth.revokeRefreshTokens(user.uid);
    console.log(`Revoked admin access for ${email}. Existing sessions are signed out.`);
  } else {
    console.log(`Granted admin access to ${email}.`);
    console.log('Sign in at /admin/login.');
  }
}

async function main() {
  if (doList) return list();
  if (!email) {
    console.error('Usage: npm run grant-admin -- someone@example.com [--create] [--revoke]');
    console.error('       npm run grant-admin -- --list');
    process.exit(1);
  }
  return apply();
}

main().catch((e) => {
  if (e.code === 'auth/user-not-found') {
    console.error(`\nNo Firebase account for ${email}.`);
    console.error(`Create it here:  npm run grant-admin -- ${email} --create`);
    console.error('(A Google-only admin should sign in once first, then just grant.)\n');
  } else if (e.code === 'auth/email-already-exists') {
    console.error(`${email} already exists — drop --create to just grant admin.`);
  } else if (e.code === 'auth/configuration-not-found') {
    console.error('\nEmail/Password sign-in is not enabled on this Firebase project.');
    console.error('Console -> Authentication -> Sign-in method -> enable Email/Password.\n');
  } else {
    console.error(e.message || e);
  }
  process.exit(1);
});
