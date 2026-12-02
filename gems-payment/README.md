# GEMS Supporter Journey — Square backend

This tiny server completes the actual charge for `gems_supporter_journey.html`. Square requires the final "create payment" call to happen server-side, since it needs a secret access token that must never be embedded in a webpage.

## Setup (Sandbox / testing)

1. Get your Sandbox credentials from the [Square Developer Console](https://developer.squareup.com/apps):
   - Create (or open) an application.
   - Toggle the dashboard to **Sandbox** mode (top of the page).
   - Under **Credentials**: copy the **Sandbox Application ID** and **Sandbox Access Token**.
   - Under **Locations**: copy the **Sandbox Location ID**.

2. In `gems_supporter_journey.html`, near the bottom `<script>` block, set:
   ```js
   const SQUARE_APP_ID = 'your-sandbox-application-id';
   const SQUARE_LOCATION_ID = 'your-sandbox-location-id';
   ```

3. In this folder:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and paste in your Sandbox Access Token.

4. Install and run:
   ```bash
   npm install
   npm start
   ```
   You should see `Square payment server running on http://localhost:4000 (sandbox mode)`.

5. Open `gems_supporter_journey.html` in a browser (serve it locally rather than opening as a `file://` path, e.g. `npx serve .` from the folder it's in — the browser's fetch to `http://localhost:4000/payment` needs the page loaded over `http://`, not `file://`).

6. On step 4, use a [Square Sandbox test card](https://developer.squareup.com/docs/devtools/sandbox/payments) (e.g. `4111 1111 1111 1111`, any future expiry, any CVC, any postal code) and click **Pay $120**. A successful test payment advances to step 5 and shows up under **Transactions** in your Sandbox Square Dashboard.

## Going live (production)

When you're ready to accept real payments:

1. In the Square Developer Console, switch to **Production** mode and grab your production Application ID, Location ID, and access token (the access token comes from completing Square's OAuth flow or the console's own production credentials).
2. In `gems_supporter_journey.html`:
   - Change the SDK `<script>` tag in `<head>` from `sandbox.web.squarecdn.com` to `web.squarecdn.com`.
   - Replace `SQUARE_APP_ID` / `SQUARE_LOCATION_ID` with your production values.
   - Point `PAYMENT_ENDPOINT` at your deployed backend's URL (not `localhost`).
3. In this backend, set `SQUARE_ENV=production` and replace `SQUARE_ACCESS_TOKEN` with your production token in `.env` — and deploy this server somewhere (Render, Railway, Fly.io, a VPS, etc.) rather than running it locally.
4. Never commit `.env` or any real access token to source control.
