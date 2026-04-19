#!/usr/bin/env bash
set -euo pipefail

MESSAGE="${1:-Rollback triggered}"
STAMP="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

echo "[ROLLBACK][${STAMP}] ${MESSAGE}"

# Optional webhook integration for incident notification.
# Set ROLLBACK_WEBHOOK_URL in env to activate.
if [[ -n "${ROLLBACK_WEBHOOK_URL:-}" ]]; then
  curl -sS -X POST "$ROLLBACK_WEBHOOK_URL" \
    -H 'Content-Type: application/json' \
    -d "{\"timestamp\":\"${STAMP}\",\"message\":\"${MESSAGE}\"}" \
    >/dev/null
fi
