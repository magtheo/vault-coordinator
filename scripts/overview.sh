#!/usr/bin/env bash
# Project overview on http://127.0.0.1:8655/overview — needs `gh auth login` done once.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -c 'import fastapi, uvicorn, yaml' 2>/dev/null || .venv/bin/pip install -q fastapi uvicorn pyyaml
(cd frontend && { [ -d node_modules ] || npm ci; } && npm run build)
exec .venv/bin/uvicorn src.overview_app:app --host 127.0.0.1 --port "${PORT:-8655}"
