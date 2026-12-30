#!/usr/bin/env bash
# Runs on the production server after CI uploads new files.
set -euo pipefail

APP_DIR="${1:-/var/www/FAST_LEARNING_PORTAL}"
BACKEND_DIR="$APP_DIR/learnmore"

if [ -z "${DEPLOY_RESTART_CMD:-}" ]; then
  echo "DEPLOY_RESTART_CMD is required to restart the application after deployment." >&2
  exit 1
fi

if [ ! -d "$BACKEND_DIR" ]; then
  echo "Backend directory not found: $BACKEND_DIR" >&2
  exit 1
fi

cd "$BACKEND_DIR"

if [ -f "$APP_DIR/venv/bin/activate" ]; then
  # shellcheck disable=SC1091
  source "$APP_DIR/venv/bin/activate"
elif [ -f "$BACKEND_DIR/venv/bin/activate" ]; then
  # shellcheck disable=SC1091
  source "$BACKEND_DIR/venv/bin/activate"
fi

python -m pip install --upgrade pip
pip install -r requirements.txt

python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py check

echo "Restarting application..."
bash -lc "$DEPLOY_RESTART_CMD"

echo "Remote deploy finished."
