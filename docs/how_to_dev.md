# Quick start
All helper scripts live in `scripts/`: `setup`, `compile-sass` and `update-deps`, each as `.sh` and `.bat`.

Needs Node.js (npm) and Python 3. From the repo root:
```sh
./scripts/setup.sh    # Mac / Linux / Git Bash
scripts\setup.bat     # Windows cmd
```
This installs frontend and backend deps, creates `backend/.dev.vars` from `.dev.vars.example` (fill it in), and compiles Sass. Then:
```sh
python3 -m http.server 8080      # frontend, from repo root (python on Windows), open http://localhost:8080
cd backend && npm run dev        # backend (local Worker), auto-reloads
```

# Backend
Cloudflare Worker (free tier) at `https://contact.rfoo1250.workers.dev`. One endpoint, `POST /contact`, which validates the form and sends mail through Resend (`backend/src/index.js`). Config and the rate limit (1 submit per IP per 10 s) are in `backend/wrangler.toml`.

1. Secrets: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`. Get the API key from resend.com; sign up with the same address as `CONTACT_TO_EMAIL` since the unverified `onboarding@resend.dev` sender can only send to your own account email.
   - Local: in `backend/.dev.vars`, which also sets `ALLOWED_ORIGIN=http://localhost:8080`.
   - Prod: `npx wrangler secret put RESEND_API_KEY` (same for `CONTACT_TO_EMAIL`), from `backend/`.
2. Deploy from `backend/`: `npx wrangler login` once, then `npm run deploy`.
3. Test: with `npm run dev` running and a fake `RESEND_API_KEY` in `.dev.vars` (so nothing is sent), run `./test.sh` (Git Bash on Windows). Dev runs on port 6767 (set in `wrangler.toml`); pass another base URL to test elsewhere, e.g. `./test.sh https://contact.rfoo1250.workers.dev`.
4. To point the local frontend at the local Worker, temporarily set `contactEndpoint` in `frontend/config.js` to `http://localhost:6767/contact` and add that origin to `connect-src` in `index.html`.
5. Logs: `npx wrangler tail`, or the Cloudflare dashboard.

`POST /contact` takes a JSON body (max 10 KB). Any other path or method returns 404. Checks live in `backend/src/index.js`.

| Field | Rule |
|---|---|
| `name` | required, 1–100 chars after trimming |
| `email` | required, valid email |
| `message` | required, 1–2000 chars after trimming |
| `website` | honeypot, leave empty; if filled, replies success but sends nothing |

```sh
curl -X POST localhost:6767/contact -d '{"name":"Test","email":"test@example.com","message":"hello"}'
```
Replies `{"success":true,"message":"Your message has been sent!"}`, or `{"error":"..."}` with status 400 (bad input), 429 (rate limited) or 500 (send failed, e.g. fake key).

# Sass
Edit the `.scss` files, never `css/style.css`, then recompile from the repo root:
```sh
./scripts/compile-sass.sh    # Mac / Linux / Git Bash
scripts\compile-sass.bat     # Windows cmd
```
Both look for `sass` in `frontend/node_modules` (from setup), a `nodevenv/` in the repo root (gitignored), or on PATH (`brew install sass/sass/sass`, `choco install sass`, `npm i -g sass`).
Watch mode, from `frontend/`: `npm run compile:scss`

# Update dependencies
From the repo root:
```sh
./scripts/update-deps.sh    # Mac / Linux / Git Bash
scripts\update-deps.bat     # Windows cmd
```
Bumps frontend and backend deps to their latest versions (majors included), runs `npm install`, then recompiles Sass. Majors can break things, so review `git diff */package.json` and test before committing.
To only check what's outdated, run `npm outdated` in `frontend/` or `backend/`.

# Python local dev server
From the repo root:
```sh
python3 -m http.server 8080    # Mac / Linux
python -m http.server 8080     # Windows
```
Stop it with `Ctrl+C`. If it was left running somewhere else:
```sh
kill $(lsof -ti :8080)         # Mac / Linux
taskkill /F /IM python.exe     # Windows
```

# Port forward to Internet using ngrok
1. 
```cmd
ngrok config add-authtoken <your_auth_token>
```

2. 
```cmd
ngrok http 8080
```

make sure you use the same port (port forwarding, duh)
then you can see on desktop or mobile
