#!/usr/bin/env bash
# Review preview on http://127.0.0.1:8656/ — needs `gh auth login` done once and
# an untracked review config (see review.example.json).
set -euo pipefail
cd "$(dirname "$0")/.."
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -c 'import fastapi, uvicorn, httpx' 2>/dev/null || .venv/bin/pip install -q fastapi uvicorn httpx
(cd frontend && { [ -d node_modules ] || npm ci; } && npm run build:review)
exec .venv/bin/uvicorn src.review_app:app --host 127.0.0.1 --port "${PORT:-8656}" --proxy-headers --forwarded-allow-ips 127.0.0.1
