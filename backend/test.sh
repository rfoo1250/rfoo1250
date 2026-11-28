#!/usr/bin/env bash
# Checks the Worker's responses. Run `npm run dev` first, with a fake
# RESEND_API_KEY in .dev.vars so nothing is sent (valid submits then return 500).
# Usage: ./test.sh [base-url]   (default http://localhost:6767)
URL="${1:-http://localhost:6767}/contact"
fail=0

check() { # name, expected status, curl args...
  local name=$1 want=$2; shift 2
  local got; got=$(curl -s -o /dev/null -w '%{http_code}' "$@")
  if [ "$got" = "$want" ]; then echo "ok   $name"; else echo "FAIL $name: got $got, want $want"; fail=1; fi
}
post() { curl -s -X POST "$URL" -H 'Content-Type: application/json' -d "$1"; }

check 'preflight'      204 -X OPTIONS "$URL"
check 'unknown path'   404 "${URL%/contact}/nope"
check 'malformed json' 400 -X POST "$URL" -d '{oops'
check 'oversized body' 400 -X POST "$URL" -d "{\"message\":\"$(head -c 11000 /dev/zero | tr '\0' a)\"}"
check 'missing fields' 400 -X POST "$URL" -d '{"name":"a"}'
check 'bad email'      400 -X POST "$URL" -d '{"name":"a","email":"nope","message":"hi"}'
check 'honeypot'       200 -X POST "$URL" -d '{"name":"a","email":"a@b.co","message":"hi","website":"x"}'

# Same IP twice inside 10 s: the first passes the limiter, the second is blocked.
# Windows are fixed to the clock (:00, :10, ...), so start just after one rolls over
# or the pair can straddle two windows and both pass.
while [ $(( $(date +%s) % 10 )) -ne 1 ]; do sleep 0.2; done
post '{"name":"a","email":"a@b.co","message":"hi"}' >/dev/null
check 'rate limited'   429 -X POST "$URL" -d '{"name":"a","email":"a@b.co","message":"hi"}'

exit $fail
