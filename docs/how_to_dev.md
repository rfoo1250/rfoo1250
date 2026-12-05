# Branches

- `main` is the live site branch.
- `dev` is the dedicated experimental branch. Keep it when cleaning up merged branches; delete it only when explicitly requested by name.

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
3. Test: with `npm run dev` running and a fake `RESEND_API_KEY` in `.dev.vars` (so nothing is sent), run `./test.sh` (Git Bash on Windows). Dev runs on port 6969 (set in `wrangler.toml`); pass another base URL to test elsewhere, e.g. `./test.sh https://contact.rfoo1250.workers.dev`.
4. To point the local frontend at the local Worker, temporarily set `contactEndpoint` in `frontend/config.js` to `http://localhost:6969/contact` and add that origin to `connect-src` in `index.html`.
5. Logs: `npx wrangler tail`, or the Cloudflare dashboard.

`POST /contact` takes a JSON body (max 10 KB). Any other path or method returns 404. Checks live in `backend/src/index.js`.

| Field | Rule |
|---|---|
| `name` | required, 1–100 chars after trimming |
| `email` | required, valid email |
| `message` | required, 1–2000 chars after trimming |
| `website` | honeypot, leave empty; if filled, replies success but sends nothing |

```sh
curl -X POST localhost:6969/contact -d '{"name":"Test","email":"test@example.com","message":"hello"}'
```
Replies `{"success":true,"message":"Your message has been sent!"}`, or `{"error":"..."}` with status 400 (bad input), 429 (rate limited) or 500 (send failed, e.g. fake key).

# Accessibility checks

Run `node frontend/scripts/check-accessibility.cjs` from the repository root. This checks all five pages' navigation markup and exercises the menu, section-focus and card-detail handlers in a DOM substitute; it does not replace browser testing.

On Safari for Mac, Option–Tab includes links. To use plain Tab for all interactive elements, enable **Safari → Settings → Advanced → Press Tab to highlight each item on a webpage**. The site respects this browser preference instead of adding redundant Tab stops to native links.

Check both portfolio pages and the three hobby pages:

1. Tab/Shift–Tab through the skip link, logo, navigation and page links. Enter on Skip to content should move focus past the header.
2. At phone width, activate the menu with Enter/Space. Check its expanded state with VoiceOver, Tab through the links, and press Escape to close it and return focus to the menu button.
3. Activate an in-page section link. Focus should move to that section's heading; the next Tab should continue within the section.
4. Focus the resume link and check that its Open Resume label appears. Enter should open the PDF.
5. Open Journey details with Enter/Space, with and without a Source/Sauce link. VoiceOver should announce the dialog title; focus should start on the white cross (announced as Close card details) and remain within the dialog. The cross should stay at the screen's top right, outside the card, when scrolling long details and at phone/landscape sizes. Close/Escape should restore the invoking card's focus. Only controls inside the dialog should have a focus ring.
6. Check that form result messages are announced by VoiceOver. Use the local Worker with a fake API key when testing failures; avoid sending test messages to production.

The focus ring uses a brown inner band and gold outer band. Check it at desktop/phone widths and with reduced motion and forced colours enabled. These are targeted checks, not a complete WCAG audit.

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

ngrok is an optional, separately installed tool; the setup and dependency-update scripts do not install it.

## Install once

**macOS** — with [Homebrew](https://brew.sh/) installed:

```sh
brew install ngrok
```

See the [official macOS guide](https://ngrok.com/download/mac-os) for a standalone download.

**Windows** — run in PowerShell or Command Prompt with WinGet available:

```powershell
winget install ngrok -s msstore
```

Alternatively, install through the Microsoft Store using the [official Windows guide](https://ngrok.com/download/windows). Reopen your terminal after installation if the command is not found.

**Linux (Ubuntu / Debian)** — add ngrok's official Apt repository and install:

```sh
curl -fsSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null
echo "deb https://ngrok-agent.s3.amazonaws.com bookworm main" | sudo tee /etc/apt/sources.list.d/ngrok.list
sudo apt update
sudo apt install ngrok
```

For other distributions or a standalone binary, follow the [official Linux guide](https://ngrok.com/download/linux). Put the extracted binary on your `PATH`, or invoke it as `./ngrok` from its directory.

Verify installation on any OS:

```sh
ngrok version
```

## Authenticate and start the tunnel

1. Create an [ngrok account](https://dashboard.ngrok.com/signup), or sign in if you already have one.
2. Open [Your Authtoken](https://dashboard.ngrok.com/get-started/your-authtoken) in the dashboard.
3. Copy the authtoken shown there (not an API key), then replace `YOUR_TOKEN` below with it. Keep the token private; don't commit it to the repo.

Configure it once:

```sh
ngrok config add-authtoken YOUR_TOKEN
```

Keep your local frontend server running on port 8080, then open another terminal and run:

```sh
ngrok http 8080
```

Use the HTTPS forwarding URL printed by ngrok on desktop or mobile. make sure you use the same port (port forwarding, duh). Keep both terminals running; stop the tunnel with `Ctrl+C`. You can run ngrok from any directory; the local web server determines which files are served.
