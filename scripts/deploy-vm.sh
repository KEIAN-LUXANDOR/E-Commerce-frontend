#!/usr/bin/env bash
# Save as: scripts/deploy-vm.sh   (must use LF line endings, not CRLF)
#
# Runs ON kl-backend-vm. GitHub Actions calls it over SSH after uploading
# /tmp/keian-frontend-release.tgz. It builds the new version in a separate
# folder, swaps folders, restarts PM2, and rolls back if the app doesn't come up.

set -euo pipefail

APP_NAME="keian-frontend"                  # PM2 process name
APP_DIR="$HOME/keian-frontend"             # live folder
NEW_DIR="$HOME/keian-frontend-new"         # next version being prepared
PREV_DIR="$HOME/keian-frontend-prev"       # previous version (for rollback)
FAILED_DIR="$HOME/keian-frontend-failed"   # kept if a deploy fails, for debugging
RELEASE="/tmp/keian-frontend-release.tgz"
PORT=3000

# Load Node/PM2 if they were installed with nvm
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

echo "==> Node $(node -v), PM2 $(pm2 -v)"

echo "==> Unpacking new release"
rm -rf "$NEW_DIR"
mkdir -p "$NEW_DIR"
tar -xzf "$RELEASE" -C "$NEW_DIR"

# Runtime secrets stay on the server; copy them into the new version
cp "$APP_DIR/.env.production" "$NEW_DIR/.env.production"

echo "==> Installing production dependencies"
if [ -d "$APP_DIR/node_modules" ] && cmp -s "$APP_DIR/package-lock.json" "$NEW_DIR/package-lock.json"; then
  echo "    package-lock.json unchanged -> reusing node_modules (fast, no extra RAM)"
  cp -al "$APP_DIR/node_modules" "$NEW_DIR/node_modules"
else
  echo "    package-lock.json changed -> npm ci (installs ARM builds of native packages)"
  (cd "$NEW_DIR" && npm ci --omit=dev --no-audit --no-fund)
fi

echo "==> Switching to new version"
rm -rf "$PREV_DIR"
mv "$APP_DIR" "$PREV_DIR"
mv "$NEW_DIR" "$APP_DIR"
pm2 restart "$APP_NAME" --update-env

echo "==> Health check on http://127.0.0.1:$PORT"
for i in $(seq 1 20); do
  if curl -fsS -o /dev/null "http://127.0.0.1:$PORT"; then
    echo "==> App is up (attempt $i). Deploy finished."
    pm2 save
    rm -f "$RELEASE"
    exit 0
  fi
  sleep 3
done

echo "!! App did not respond after 60s. Rolling back to previous version."
pm2 logs "$APP_NAME" --lines 40 --nostream || true
rm -rf "$FAILED_DIR"
mv "$APP_DIR" "$FAILED_DIR"
mv "$PREV_DIR" "$APP_DIR"
pm2 restart "$APP_NAME" --update-env
echo "!! Rolled back. Failed version kept in $FAILED_DIR"
exit 1
