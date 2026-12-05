#!/usr/bin/env bash
# Update dependencies within package.json ranges, then compile Sass.
set -e
cd "$(dirname "$0")/.."
command -v npm >/dev/null || { echo "npm not found: install Node.js first"; exit 1; }

echo "== update frontend deps =="
(cd frontend && npm update)

echo "== update backend deps =="
(cd backend && npm update)

echo "== compile sass =="
./scripts/compile-sass.sh

echo "Done. Review the lockfile and CSS changes before committing."
