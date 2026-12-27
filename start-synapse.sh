#!/usr/bin/env sh
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
PYTHON="$ROOT/backend/.venv/bin/python"

if [ ! -x "$PYTHON" ]; then
    echo "[ERROR] Backend environment is missing."
    echo "Install backend dependencies first."
    exit 1
fi

exec "$PYTHON" "$ROOT/runtime.py" "$@"
