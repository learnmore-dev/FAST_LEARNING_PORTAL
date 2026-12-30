#!/usr/bin/env bash
# Runs on the EC2 server after GitHub Actions uploads a release.
set -euo pipefail

APP_DIR="$1"
COMMIT="$2"
RELEASE_DIR="$3"
BACKEND_DIR="$APP_DIR/learnmore"
PYTHON="$APP_DIR/venv/bin/python"

cd "$APP_DIR"

# Keep the last 7 database backups outside the app directory.
BACKUP_DIR="$HOME/db-backups"
mkdir -p "$BACKUP_DIR"
if [ -f "$BACKEND_DIR/db.sqlite3" ]; then
  "$PYTHON" - "$BACKEND_DIR/db.sqlite3" "$BACKUP_DIR/db-$(date +%Y%m%d-%H%M%S).sqlite3" <<'PY'
import sqlite3, sys
src, dst = sqlite3.connect(sys.argv[1]), sqlite3.connect(sys.argv[2])
src.backup(dst)
dst.close(); src.close()
PY
  ls -1t "$BACKUP_DIR"/db-*.sqlite3 | tail -n +8 | xargs -r rm -f
fi

# Tracked files follow GitHub. Untracked files (database, venv, .env) are kept.
git fetch "$RELEASE_DIR/code.bundle" HEAD
git checkout --force --detach "$COMMIT"

cd "$BACKEND_DIR"
"$PYTHON" -m pip install --quiet -r requirements.txt gunicorn
"$PYTHON" manage.py migrate --noinput
"$PYTHON" manage.py collectstatic --noinput
"$PYTHON" manage.py check

sudo -n systemctl restart gunicorn

DIST_DIR="$APP_DIR/my-react-app/dist"
rm -rf "$DIST_DIR.new" "$DIST_DIR.old"
cp -r "$RELEASE_DIR/dist" "$DIST_DIR.new"
chmod -R a+rX "$DIST_DIR.new"
if [ -d "$DIST_DIR" ]; then mv "$DIST_DIR" "$DIST_DIR.old"; fi
mv "$DIST_DIR.new" "$DIST_DIR"
rm -rf "$DIST_DIR.old" "$RELEASE_DIR"

# 401 means the API is up and asking for login.
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  site=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/ || true)
  api=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/enquiries/ || true)
  if [ "$site" = "200" ] && [ "$api" = "401" ]; then
    echo "Deploy succeeded: $COMMIT"
    exit 0
  fi
  echo "Waiting for app (site=$site, api=$api, attempt $attempt)"
  sleep 3
done

echo "Health check failed" >&2
sudo -n journalctl -u gunicorn -n 50 --no-pager >&2 || true
exit 1
