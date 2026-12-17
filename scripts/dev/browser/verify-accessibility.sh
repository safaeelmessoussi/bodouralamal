#!/usr/bin/env bash
# Accessibility pass (2026-12-17, the Owner: «is the website usable by people
# who use accessibility tools such as blind people?»). See the .mjs.
#
# The WCAG rule engine is axe-core, NOT a dependency of the platform: point
# AXE_PATH at an `axe.min.js` (e.g. `npm i axe-core` in a scratch directory).
# Without it, the keyboard and structure checks still run.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
[[ -n "$CHROME" ]] || { echo "SKIP: no Chrome on this machine"; exit 0; }

set -a
# shellcheck disable=SC1091
. ./.env
set +a
export DATABASE_URL="${DATABASE_URL//@db:5432/@127.0.0.1:5433}"

export R98_SCENARIO="$(cd backend && npx tsx scripts/seed-online-join-scenario.ts | tail -1)"
id() { node -e "process.stdout.write(JSON.parse(process.env.R98_SCENARIO).$1)"; }
export STUDENT_COOKIE="$(bash scripts/dev/issue-dev-session.sh "$(id studentA)")"
export TEACHER_COOKIE="$(bash scripts/dev/issue-dev-session.sh "$(id safa)")"
export ADMIN_COOKIE="$(bash scripts/dev/issue-dev-session.sh)"

WORK="$(mktemp -d)"
cleanup() {
  [[ -n "${CHROME_PID:-}" ]] && kill "$CHROME_PID" 2>/dev/null || true
  rm -rf "$WORK" 2>/dev/null || true
  (cd backend && npx tsx scripts/seed-online-join-scenario.ts --clean) >/dev/null 2>&1 || true
}
trap cleanup EXIT

"$CHROME" --headless=new --disable-gpu --no-sandbox \
  --remote-debugging-port=9262 --remote-allow-origins='*' \
  --user-agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' \
  --user-data-dir="$WORK/profile" about:blank >/dev/null 2>&1 &
CHROME_PID=$!
for _ in $(seq 1 60); do
  curl -sf http://127.0.0.1:9262/json/list >/dev/null 2>&1 && break
  sleep 0.5
done

PORT=9262 node scripts/dev/browser/verify-accessibility.mjs
