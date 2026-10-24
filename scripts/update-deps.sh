#!/usr/bin/env bash
# Bumps frontend + backend deps to latest (majors included), installs, recompiles Sass.
# Check `git diff */package.json` and test before committing: majors can break.
set -e
cd "$(dirname "$0")/.."
command -v npm >/dev/null || { echo "npm not found: install Node.js first"; exit 1; }

for dir in frontend backend; do
    echo "== $dir =="
    (cd "$dir" && npx --yes npm-check-updates -u && npm install)
done

./scripts/compile-sass.sh
