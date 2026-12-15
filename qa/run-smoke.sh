#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
qa_logs="$(mktemp -d)"
export IINICIA_API_URL=http://127.0.0.1:3311 NEXT_TELEMETRY_DISABLED=1
npm run build -w web

CAMPUS_DEMO=true ADMIN_EMAIL=qa-admin@example.test ADMIN_PASSWORD=QaIiniciaLocal2026 \
  CAMPUS_DB=:memory: PORT=3311 node api/main.js >"$qa_logs/api.log" 2>&1 &
api_pid=$!
./node_modules/.bin/next start web -H 127.0.0.1 -p 3310 >"$qa_logs/web.log" 2>&1 &
web_pid=$!
cleanup() {
  kill "$api_pid" "$web_pid" 2>/dev/null || true
  if [[ "${1:-0}" == 0 ]]; then
    rm -rf -- "$qa_logs"
  else
    printf 'Registros de la prueba guardados en %s\n' "$qa_logs" >&2
  fi
}
trap 'cleanup "$?"' EXIT
python3 qa/smoke.py
