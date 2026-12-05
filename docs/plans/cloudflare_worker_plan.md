# Plan: move the contact backend from Render to a Cloudflare Worker

**Status (2026-12-05):** steps 1–3 done in code. Both production secrets are recorded as set (`CONTACT_TO_EMAIL` previously confirmed; `RESEND_API_KEY` now set per your update). Worker deployment completed per your Wrangler output: `https://contact.rfoo1250.workers.dev`, version `af4fdab7-a39d-4520-ae56-0df176eeb241`. Live preflight, routing and email-validation checks passed. Your three rapid curl submissions succeeded per your report. **Next: publish the frontend cutover and verify the live form.** The live frontend still points to Render. Keep Render until the migrated live form has worked for a few days. Delete this file once Render is gone.

## Deployment checks (2026-12-05)

- Live `OPTIONS /contact`: **204**, with `Access-Control-Allow-Origin: https://rfoo1250.github.io`, methods `POST, OPTIONS`, and allowed header `Content-Type`.
- Live `GET /nope`: **404**, `{"error":"Not found."}`.
- Live `POST /contact` with an invalid email: **400**, `{"error":"Invalid email address."}`.
- Local frontend config and both HTML CSPs already use the Worker; the wake-up ping is removed locally.
- Live [`frontend/config.js`](https://rfoo1250.github.io/rfoo1250/frontend/config.js) still uses `rfoo1250-web-service.onrender.com` for contact and ping. Frontend cutover is **pending**.
- You reported three successful curl submissions within two seconds, also visible in logs. Inbox receipt and Reply-To have not been explicitly confirmed; the live browser form flow is still pending. The deployment version and new secret are reported from your update, not independently inspected through the Cloudflare account.
- The Worker checks the IP-based limiter before sending, but Cloudflare counters are approximate and eventually consistent, so rapid submissions can exceed the configured limit. Your test did not produce a 429. Strict throttling is intentionally deferred for this portfolio; the browser also has a separate 10-second cooldown. See [Cloudflare rate-limit accuracy](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/#accuracy).

### Preview URL warning

The warning does not indicate a failed deployment. With the `workers.dev` route enabled, preview/version URLs default to enabled. They expose individual Worker versions using their existing resources. If you do not need these URLs, add `preview_urls = false` at the top level of `backend/wrangler.toml` (before `[vars]`) and redeploy. This keeps the main `https://contact.rfoo1250.workers.dev` endpoint available. This optional config change has not been applied. See [Cloudflare's version URL documentation](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/).

**Why:** the backend is one stateless endpoint (`POST /contact` → Resend). Render's free tier sleeps, so the first submit after idle waits 30–60 s, and the frontend pings `/ping` on every page load to wake it. A Worker has no cold start, costs nothing (100k requests/day free), and removes the ping.

## What changes

| Now (Render) | After (Worker) |
|---|---|
| `backend/server.js` + Express, cors, helmet, dotenv | `backend/src/index.js`, one `fetch` handler, no framework |
| `express-rate-limit` (in-memory, 1 per IP per 10 s) | Workers Rate Limiting binding (approximate 1 per IP per 10 s, per Cloudflare location) |
| `backend/.env` | `backend/.dev.vars` locally, `wrangler secret` in prod |
| `GET /ping` + wake-up fetch in `frontend/index.js` | deleted |
| `npm start` / `npm run dev` | `npx wrangler dev` / `npx wrangler deploy` |

Kept as is: honeypot, field validation (`validator`), 10 kb body cap, Resend send, JSON error shape. The frontend form code stays the same apart from the URL.

## Steps

### 1. Worker code (done)
- `backend/wrangler.toml`: name, `main = "src/index.js"`, `compatibility_date`, `ALLOWED_ORIGIN` var, rate-limit binding:
  ```toml
  [[ratelimits]]
  name = "CONTACT_LIMITER"
  namespace_id = "1001"
  simple = { limit = 1, period = 10 }
  ```
- `backend/src/index.js`: port the `/contact` handler from `server.js`:
  - CORS: answer `OPTIONS` preflight; set `Access-Control-Allow-Origin: ALLOWED_ORIGIN` on every response.
  - Reject bodies over 10 kb (`Content-Length` check plus a length check on the text). Return `Invalid request.` if the JSON is malformed.
  - Run the same honeypot, presence and length/email checks.
  - Rate limit by `CF-Connecting-IP` **after** validation, so validation errors do not consume the limit. A failed Resend send can still consume it; this does not exactly match `skipFailedRequests`.
  - Send through the `resend` SDK. It runs on Workers because it only uses `fetch`.
- `backend/package.json`: drop express, cors, helmet, dotenv and express-rate-limit. Keep resend and validator, add `wrangler` as a dev dependency. Scripts: `dev` → `wrangler dev`, `deploy` → `wrangler deploy`.
- Delete `server.js` and `.env.example`, add `.dev.vars.example`. Add `.dev.vars` and `.wrangler/` to `.gitignore`.
- A small `backend/test.sh` that curls the local Worker: valid submit, bad email, honeypot, second submit inside 10 s.

### 2. Frontend (done on the branch)
- `frontend/config.js`: point `contactEndpoint` at `https://<worker>.<subdomain>.workers.dev/contact` and delete `pingEndpoint`.
- `frontend/index.js:2`: delete the wake-up ping.
- `index.html` and `index-pro.html`: swap the onrender domain in the CSP `connect-src` for the Worker domain.

### 3. Docs and scripts (done)
- `docs/how_to_dev.md`: rewrite the Backend section for Wrangler.
- `scripts/setup.sh` / `.bat`: create `backend/.dev.vars` from the example instead of `.env`.

### 4. Cutover
Deploy the Worker, test it with curl, then push the frontend change. Keep the Render service running until the live site has worked for a few days, then delete it.

## What you need to do

1. ~~**Make a Cloudflare account** (free) at dash.cloudflare.com. You don't need a domain; `*.workers.dev` works.~~ Done.
2. ~~**Pick a workers.dev subdomain** in the dashboard (Workers & Pages → your subdomain). It goes in the URL, e.g. `rfoo1250.workers.dev`.~~ Done.
3. ~~**Log in Wrangler** from `backend/`: `npx wrangler login`.~~ Done. If it fails with `No CSRF value available in the session cookie`, log in at dash.cloudflare.com in the same browser first, or use `npx wrangler login --browser=false`.
4. **Set the secrets — done.** Get the values from the Render dashboard (service → Environment) or the local `backend/.env`. If the Resend key isn't visible anywhere, make a new one at resend.com → API Keys. Run from `backend/`; each command prompts for the value:
   ```sh
   npx wrangler secret put RESEND_API_KEY     # done per your update
   npx wrangler secret put CONTACT_TO_EMAIL   # done
   ```
5. **Deploy — done.** Deployed version: `af4fdab7-a39d-4520-ae56-0df176eeb241`. For future deployments, run from `backend/`. It should print `https://contact.rfoo1250.workers.dev`, which the frontend already uses:
   ```sh
   npm run deploy
   ```
6. **Publish the frontend and verify the live form — next.**
   - Curl submissions succeeded per your report. Confirm inbox receipt and Reply-To if not already checked. A second rapid submission is not guaranteed to return 429; the approximate limiter is accepted for this portfolio.
   - Do not run `backend/test.sh` unchanged against production: it includes valid submissions that can send email; its documented setup assumes a fake local Resend key.
   - Commit the plan update, merge `cloudflare-worker` into `main`, and push when ready. Confirm the live config and CSP use the Worker, then test the form at `https://rfoo1250.github.io/rfoo1250/` and confirm inbox receipt.
   - Keep Render running for a few days of successful live use. Then delete the Render service and old `backend/.env`. These cleanup steps are still pending.

Nothing changes in Resend: same API key, same `onboarding@resend.dev` sender.

Deferred items: [cloudflare_worker_deferred.md](cloudflare_worker_deferred.md).
