#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
unset STUDIO_ACCOUNTS STUDIO_REQUIRE_AUTH VERCEL AWS_LAMBDA_FUNCTION_NAME LAMBDA_TASK_ROOT
export NEXT_TELEMETRY_DISABLED=1
scratch="$(mktemp -d "${TMPDIR:-/tmp}/stickup-release.XXXXXX")"
server_pid=""
cleanup_release_check() {
  if [[ -n "$server_pid" ]]; then
    kill "$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  rm -r -- "$scratch"
}
trap cleanup_release_check EXIT
export STUDIO_DATA="$scratch/data"

npm run check
npm run build
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 0 > "$scratch/server.log" 2>&1 &
server_pid=$!
STUDIO_URL=""
for attempt in {1..30}; do
  STUDIO_URL="$(sed -nE 's/.*Local:[[:space:]]*(http:\/\/127\.0\.0\.1:[0-9]+).*/\1/p' "$scratch/server.log")"
  if [[ -n "$STUDIO_URL" ]] && curl -fsS --max-time 2 "$STUDIO_URL/healthz" >/dev/null; then break; fi
  STUDIO_URL=""
  if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
  sleep 1
done
if [[ -z "$STUDIO_URL" ]]; then
  cat "$scratch/server.log"
  exit 1
fi
export STUDIO_URL
STUDIO_TEST_API=1 "${STUDIO_PYTHON:-python}" -m pytest services -q
node --test tests/browser/editor.cjs tests/browser/recovery.cjs
