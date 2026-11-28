# Plan: move the contact backend from Render to a Cloudflare Worker

**Status (2026-11-27):** steps 1–3 done in code (Worker name `contact`, URL `https://contact.rfoo1250.workers.dev`, local dev on port 6767). Account, subdomain and Wrangler login done. **Paused at step 4:** `CONTACT_TO_EMAIL` is set (confirmed with `npx wrangler secret list`); `RESEND_API_KEY` is still missing while you get the key. Left: steps 4–6, then the cutover. Delete this file once Render is gone.

**Why:** the backend is one stateless endpoint (`POST /contact` → Resend). Render's free tier sleeps, so the first submit after idle waits 30–60 s, and the frontend pings `/ping` on every page load to wake it. A Worker has no cold start, costs nothing (100k requests/day free), and removes the ping.

## What changes

| Now (Render) | After (Worker) |
|---|---|
| `backend/server.js` + Express, cors, helmet, dotenv | `backend/src/index.js`, one `fetch` handler, no framework |
| `express-rate-limit` (in-memory, 1 per IP per 10 s) | Workers Rate Limiting binding (same rule, works across instances) |
| `backend/.env` | `backend/.dev.vars` locally, `wrangler secret` in prod |
| `GET /ping` + wake-up fetch in `frontend/index.js` | deleted |
| `npm start` / `npm run dev` | `npx wrangler dev` / `npx wrangler deploy` |

Kept as is: honeypot, field validation (`validator`), 10 kb body cap, Resend send, JSON error shape. The frontend form code stays the same apart from the URL.

## Steps

### 1. Worker code (Claude does this)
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
  - Rate limit by `CF-Connecting-IP` **after** validation, so typos don't count (same as `skipFailedRequests` today).
  - Send through the `resend` SDK. It runs on Workers because it only uses `fetch`.
- `backend/package.json`: drop express, cors, helmet, dotenv and express-rate-limit. Keep resend and validator, add `wrangler` as a dev dependency. Scripts: `dev` → `wrangler dev`, `deploy` → `wrangler deploy`.
- Delete `server.js` and `.env.example`, add `.dev.vars.example`. Add `.dev.vars` and `.wrangler/` to `.gitignore`.
- A small `backend/test.sh` that curls the local Worker: valid submit, bad email, honeypot, second submit inside 10 s.

### 2. Frontend (Claude does this once the Worker URL is known)
- `frontend/config.js`: point `contactEndpoint` at `https://<worker>.<subdomain>.workers.dev/contact` and delete `pingEndpoint`.
- `frontend/index.js:2`: delete the wake-up ping.
- `index.html` and `index-pro.html`: swap the onrender domain in the CSP `connect-src` for the Worker domain.

### 3. Docs and scripts (Claude does this)
- `docs/how_to_dev.md`: rewrite the Backend section for Wrangler.
- `scripts/setup.sh` / `.bat`: create `backend/.dev.vars` from the example instead of `.env`.

### 4. Cutover
Deploy the Worker, test it with curl, then push the frontend change. Keep the Render service running until the live site has worked for a few days, then delete it.

## What you need to do

1. ~~**Make a Cloudflare account** (free) at dash.cloudflare.com. You don't need a domain; `*.workers.dev` works.~~ Done.
2. ~~**Pick a workers.dev subdomain** in the dashboard (Workers & Pages → your subdomain). It goes in the URL, e.g. `rfoo1250.workers.dev`.~~ Done.
3. ~~**Log in Wrangler** from `backend/`: `npx wrangler login`.~~ Done. If it fails with `No CSRF value available in the session cookie`, log in at dash.cloudflare.com in the same browser first, or use `npx wrangler login --browser=false`.
4. **Set the secrets** ← you are here. Get the values from the Render dashboard (service → Environment) or the local `backend/.env`. If the Resend key isn't visible anywhere, make a new one at resend.com → API Keys. Run from `backend/`; each command prompts for the value:
   ```sh
   npx wrangler secret put RESEND_API_KEY     # still to do
   npx wrangler secret put CONTACT_TO_EMAIL   # done
   ```
5. **Deploy** from `backend/`. It should print `https://contact.rfoo1250.workers.dev`, which the frontend already uses:
   ```sh
   npm run deploy
   ```
6. **Commit and push**, test the contact form on the live site, then delete the Render service and the old `backend/.env`.

Nothing changes in Resend: same API key, same `onboarding@resend.dev` sender.

Deferred items: [cloudflare_worker_deferred.md](cloudflare_worker_deferred.md).
