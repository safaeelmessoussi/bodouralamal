#!/usr/bin/env bash
# R278 — «الإحصائيات»: a visit is counted, and the Super Admin reads it. See the .mjs.
# The browser presents an ordinary phone's description: «HeadlessChrome» is
# dropped as a robot, and a per-tab override does not reach `keepalive` sends.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
[[ -n "$CHROME" ]] || { echo "SKIP: no Chrome on this machine"; exit 0; }

export ADMIN_COOKIE="$(bash scripts/dev/issue-dev-session.sh)"

WORK="$(mktemp -d)"
cleanup() {
  [[ -n "${CHROME_PID:-}" ]] && kill "$CHROME_PID" 2>/dev/null || true
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

"$CHROME" --headless=new --disable-gpu --no-sandbox \
  --remote-debugging-port=9258 --remote-allow-origins='*' \
  --user-agent='Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' \
  --user-data-dir="$WORK/profile" about:blank >/dev/null 2>&1 &
CHROME_PID=$!
for _ in $(seq 1 60); do
  curl -sf http://127.0.0.1:9258/json/list >/dev/null 2>&1 && break
  sleep 0.5
done

PORT=9258 node scripts/dev/browser/verify-statistics.mjs
