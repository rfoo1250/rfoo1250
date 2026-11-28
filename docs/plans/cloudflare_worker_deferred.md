# Deferred: Cloudflare Worker contact backend

Not needed now. Linked from [cloudflare_worker_plan.md](cloudflare_worker_plan.md).

Already in place: honeypot field, server-side field checks (lengths, email, 10 KB body cap), 1 submit per IP per 10 s, client-side double-submit guard, CORS locked to the site, email address kept out of the HTML.

## Contact form
- **Turnstile** (Cloudflare's free captcha). Highest priority. The per-IP limit still allows 8,640 sends/day per IP, and scripts ignore CORS, so a bot can burn Resend's free quota (100/day) and real messages start failing. Add the widget to the form, send its token with the submit, and verify it in `backend/src/index.js` before sending.
- **Daily cap** as a cheaper alternative or backstop: a second rate-limit binding, or a counter in KV, that stops sending after ~50/day total.
- **Stronger honeypot:** hide the `website` field off-screen instead of `display: none`, since some bots skip fields hidden that way.
- **`maxlength` on the inputs** (100 name, 2000 message) to match the server limits. UX only, not security.

## Email setup
- **Email alias** for `CONTACT_TO_EMAIL`, so the real inbox address isn't the one that receives form mail. No code change, just update the secret.
- **A verified domain in Resend** if you want a sender other than `onboarding@resend.dev`, or need to email addresses other than your own. Then set up SPF, DKIM and DMARC records for that domain (Resend shows the records). Not needed while sending from `resend.dev`.

## Accounts
- **Two-factor login** on Resend, Cloudflare and GitHub. These hold the API key, the Worker and the site. About five minutes, no code change.
- **Resend API key scoped to "Sending access"** only, not full access, so a leaked key can't read or delete anything.
