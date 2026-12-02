# GEMS backend — setup

One Firebase project backs every GEMS property. This site is the first onto it and
carries the admin console; the invitation app and future sub-projects write into the
same collections and are read from the same place.

The Firebase project (`gems-project-52c5d`) exists and the code is live. What follows is
the setup of record — follow it to stand the backend up somewhere new, or to check a
step that was missed. Where an environment variable is absent the site degrades politely
rather than breaking: the forms say "not connected yet" and `/admin/login` says so on
the page.

---

## 1. Create the Firebase project

1. <https://console.firebase.google.com> → **Add project**. Name it something the whole
   organisation will recognise — `gems-world-dialogue` — because sub-projects share it.
2. Google Analytics is optional and can be skipped.

## 2. Turn on Authentication

**Build → Authentication → Get started**, then under **Sign-in method** enable both:

- **Email/Password** — for admins who do not use Google.
- **Google** — pick a support email when prompted.

Then **Authentication → Settings → Authorised domains**, and add every domain the
console will be reached from:

```
localhost                 (already there)
gemsworlddialogue.com
www.gemsworlddialogue.com
<your-project>.vercel.app
```

Google sign-in fails with `auth/unauthorized-domain` from anywhere not on that list.

## 3. Create the Firestore database

**Build → Firestore Database → Create database** → **Production mode** → pick a region
close to your audience (`us-west1` for Los Angeles) and keep it: the region cannot be
changed later.

Production mode denies everything by default, which is what we want — see step 6.

## 4. Register the web app (browser config)

**Project settings → General → Your apps → Web (`</>`)**. Register the app; Firebase
hosting is *not* needed. Copy the config values into `.env.local`:

| Firebase config field | `.env.local` variable |
| --------------------- | ----------------------------------- |
| `apiKey`              | `NEXT_PUBLIC_FIREBASE_API_KEY`      |
| `authDomain`          | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`  |
| `projectId`           | `NEXT_PUBLIC_FIREBASE_PROJECT_ID`   |
| `appId`               | `NEXT_PUBLIC_FIREBASE_APP_ID`       |

These are public by design — they name the project, they do not grant access to it.

## 5. Create the service account (server credentials)

**Project settings → Service accounts → Generate new private key.** A JSON file
downloads. Copy three values out of it into `.env.local`:

| JSON field     | `.env.local` variable   |
| -------------- | ----------------------- |
| `project_id`   | `FIREBASE_PROJECT_ID`   |
| `client_email` | `FIREBASE_CLIENT_EMAIL` |
| `private_key`  | `FIREBASE_PRIVATE_KEY`  |

Wrap the private key in double quotes and keep the literal `\n` sequences exactly as
they appear in the JSON:

```
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIB...\n-----END PRIVATE KEY-----\n"
```

**This key can read and write everything in the project.** Do not commit the JSON file
(`.gitignore` already excludes it), do not paste it into a chat, and delete the download
once the values are in place. If it ever leaks, revoke it from the same screen and
generate a new one.

Start from the template:

```bash
cp .env.example .env.local
```

## 6. Publish the security rules

`firestore.rules` denies all browser access to Firestore. Every read and write in this
codebase goes through a server route using the Admin SDK, which bypasses rules — so this
costs nothing and means the public web config grants no data access at all.

> **The rules file is gitignored** and stays on your machine only. It holds no keys or
> ids — it is a policy, not a credential — but it is deliberately kept out of GitHub.
> Once deployed, the copy of record is in the Firebase console under
> **Firestore → Rules**, which also keeps a version history, so the file is recoverable
> if this checkout is lost.

```bash
npx firebase-tools login
npx firebase-tools use <your-project-id>
npx firebase-tools deploy --only firestore:rules
```

Or paste the file's contents into **Firestore → Rules** in the console and publish.

## 7. Create the first admin

Signing in is not enough — access requires the custom claim `admin: true`.

**For an email/password admin:** one command creates the account and grants the claim.
It prompts for the password rather than taking it as an argument, so it does not end up
in your shell history:

```bash
npm run grant-admin -- info@gemsworlddialogue.com --create
```

If the account already exists (say you added it under **Authentication → Users**), drop
`--create` and it just grants:

```bash
npm run grant-admin -- info@gemsworlddialogue.com
```

**For a Google admin:** have them open `/admin/login` and press *Continue with Google*
once. The sign-in will be refused ("no admin access") but the account now exists, so
the same command works:

```bash
npm run grant-admin -- them@gmail.com
```

Other uses:

```bash
npm run grant-admin -- --list                    # who currently has access
npm run grant-admin -- them@gmail.com --revoke   # remove access, sign them out now
```

## 8. Run it

```bash
npm run dev
```

- <http://localhost:3000/admin> → redirects to the login page
- Sign in → the submissions inbox
- <http://localhost:3000/home> → submit a form → it appears in the inbox

## 9. Enquiry email

Each submission is stored in Firestore **and** emailed to
`ENQUIRY_NOTIFICATION_EMAILS`. The two are attempted independently, so a mail outage
cannot lose an enquiry and a Firestore outage cannot either.

Get the mailbox settings from **hPanel → Emails → gemsworlddialogue.com → the mailbox →
"Connect apps & devices"**, and put the mailbox password in `SMTP_PASS`:

```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=info@gemsworlddialogue.com
SMTP_PASS=<the mailbox password>
ENQUIRY_NOTIFICATION_EMAILS=info@gemsworlddialogue.com
```

Hostinger refuses a `From` that is not the mailbox you authenticate as, so `SMTP_USER`
must be a real mailbox on the domain. `Reply-To` is set to the person who wrote in, so
replying from the inbox reaches them directly.

Leave `SMTP_PASS` blank and nothing breaks — the submission is still stored, and the
message it *would* have sent is written to the server log instead.

## 10. Deploy

Production is **Hostinger**, running Node and deploying from
`github.com/zikkops/gems-website`.

Add every variable from `.env.local` in **hPanel → your Node app → Environment
Variables**, then restart the app — Next.js reads the environment at build and boot, so
a running deployment will not pick them up on its own.

Paste `FIREBASE_PRIVATE_KEY` as the same single line with literal `\n` sequences that is
in `.env.local`.

> Without the `FIREBASE_*` variables, `/api/submissions` and `/api/auth/session` both
> answer 503 and enquiries are lost. That is the first thing to check if the live forms
> stop working.

---

## How it works

```
browser ──sign in──▶ Firebase Auth ──ID token──▶ /api/auth/session
                                                      │ checks admin claim
                                                      ▼
                                            httpOnly session cookie
                                                      │
                     /admin/*  ◀──── verified server-side on every request
```

- **The browser never touches Firestore.** It holds no long-lived credential either: the
  Firebase ID token is exchanged once for an httpOnly cookie and then discarded, so no
  script — including an injected one — can read the session.
- **Pages are guarded server-side.** `withAdminPage` runs before the page renders, so a
  protected screen never flashes into view before access is decided.
- **Sessions last 5 days** and are re-checked against Firebase on every request, so
  revoking someone signs them out immediately rather than at expiry.

### Files

| Path | Role |
| ---- | ---- |
| `lib/firebase/admin.js` | Admin SDK singleton. The only thing that talks to Firestore. |
| `lib/firebase/client.js` | Browser SDK — Auth only, no data access. |
| `lib/firebase/session.js` | Session cookies, `withAdminPage`, `withAdminApi`. |
| `lib/submissions.js` | The two public forms, defined once for browser and server. |
| `lib/admin-data.js` | Reads for the admin screens. |
| `lib/notify.js` | Composes and sends the enquiry email. Never throws. |
| `pages/api/auth/session.js` | Sign in / sign out. |
| `pages/api/submissions.js` | Public form endpoint. |
| `pages/api/selections.js` | "Send my selection" on `/get-involved`: stores it, emails the team and the visitor. |
| `lib/sdg-projects.js` | The 17 Goals and 34 projects. The page draws from it and the server prices every selection from it. |
| `lib/selection-email.js` | The visitor's confirmation and the team's copy of a selection. |
| `pages/admin/selections.js` | Get Involved selections, marked new / replied / archived. |
| `pages/api/admin/submissions.js` | Status changes and deletion. |
| `pages/admin/login.js` | Email/password + Google sign-in. |
| `pages/admin/index.js` | Submissions inbox. |
| `components/AdminShell.js` | Console frame — add new sections to its `NAV`. |
| `scripts/grant-admin.js` | Grant, revoke, and list admins. |
| `firestore.rules` | Denies all client access. Gitignored — local + Firebase console only. |

### Data model

Collection `submissions` — one document per form submission, from any GEMS property:

| Field | Notes |
| ----- | ----- |
| `type` | `interest` \| `idea` — which form |
| `source` | `gems-website` — **which property it came from** |
| `status` | `new` \| `read` \| `archived` |
| `name`, `email` | Always present |
| `org`, `title`, `country`, `interest` | Expression of Interest only |
| `message` | The free-text body of either form |
| `updates`, `consent` | Marketing and contact consent |
| `createdAt` | Server timestamp |
| `handledBy`, `handledAt` | Set when an admin changes the status |
| `meta` | IP, user agent, referer — kept for spam triage |

The inbox loads the most recent 500 documents and filters in memory. That avoids needing
a composite Firestore index per filter combination, which is the right trade for an inbox
of this size. If the collection outgrows one page, move the filters into the query and
add the indexes Firestore asks for.

Collection `selections` — one document per Get Involved selection:

| Field | Notes |
| ----- | ----- |
| `status` | `new` | `replied` | `archived` |
| `name`, `email`, `message` | From the form; message is optional |
| `lines` | One per project: `id`, `sdg`, `name`, `country`, `unit`, `price`, `qty`, `subtotal` |
| `items`, `goals`, `total` | Totals, priced on the server from `lib/sdg-projects.js` |
| `createdAt`, `handledBy`, `handledAt` | As for submissions |

Each selection is also emailed to `ENQUIRY_NOTIFICATION_EMAILS` (Reply-To: the visitor), and
the visitor is sent a confirmation from `SMTP_USER` (Reply-To: info@). No money is
handled: the contribution goes from the visitor to the local organisation directly.

## Bringing the sub-projects in

The `source` field is the hinge. To put another property's data in the same console:

1. Give it the same `FIREBASE_*` server variables (one service account serves them all).
2. Copy `lib/firebase/admin.js` — or extract it to a shared package if the projects ever
   live in one repo.
3. Write with its own `source` value (`gems-invitation`, and so on).
4. Add a page under `pages/admin/` here to read it, and a line in `AdminShell`'s `NAV`.

**Next candidate:** `gems-invitation` currently emails paid Square orders and stores
nothing ([`pages/api/create-payment.js`](../gems-invitation/pages/api/create-payment.js)).
Writing each order to an `orders` collection with `source: 'gems-invitation'` would put
sponsorship revenue in this console alongside the enquiries, and would mean a failed
notification email no longer loses the record of a payment.

## Known limits

- **Spam.** `/api/submissions` validates, caps payload size, and rate-limits per IP —
  but only within one warm serverless instance, so it blunts a naive script rather than
  a determined one. If the forms are ever targeted, put Cloudflare Turnstile or
  reCAPTCHA in front of them.
- **Email delivery is best-effort.** A submission is stored in Firestore *and* emailed
  to `ENQUIRY_NOTIFICATION_EMAILS`. The two are attempted independently, so one being
  down cannot lose an enquiry — but a bounced email is only visible in the server log.
- **No pagination** past the most recent 500 submissions (see above).
