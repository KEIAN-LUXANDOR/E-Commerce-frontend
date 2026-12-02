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
FAILED_DIR="$HOME/keian-frontend-failed-$(date +%s)"
RELEASE="/tmp/keian-frontend-release.tgz"
PORT=3000
ROLLBACK_REQUIRED=0

# Load Node/PM2 if they were installed with nvm
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

if [ ! -f "$RELEASE" ]; then
  echo "Release archive not found: $RELEASE" >&2
  exit 1
fi
if [ ! -d "$APP_DIR" ] || [ ! -f "$APP_DIR/.env.production" ]; then
  echo "Live app directory or its .env.production is missing: $APP_DIR" >&2
  exit 1
fi

echo "==> Node $(node -v), npm $(npm -v), PM2 $(pm2 -v)"

rollback_on_failure() {
  local deploy_status=$?
  trap - EXIT

  if [ "$deploy_status" -ne 0 ] && [ "$ROLLBACK_REQUIRED" -eq 1 ]; then
    echo "!! Deployment failed after switching. Restoring the previous version." >&2
    pm2 logs "$APP_NAME" --lines 40 --nostream || true

    if [ -d "$APP_DIR" ]; then
      if mv "$APP_DIR" "$FAILED_DIR"; then
        echo "!! Failed release kept at $FAILED_DIR."
      else
        echo "!! Could not preserve the failed release; previous version remains at $PREV_DIR." >&2
        exit "$deploy_status"
      fi
    fi

    if [ -d "$PREV_DIR" ]; then
      if mv "$PREV_DIR" "$APP_DIR"; then
        if ! pm2 restart "$APP_NAME" --update-env; then
          echo "!! Previous files restored, but PM2 could not restart them." >&2
        fi
      else
        echo "!! Could not restore the previous version from $PREV_DIR." >&2
      fi
    else
      echo "!! Previous version is missing at $PREV_DIR." >&2
    fi
  fi

  exit "$deploy_status"
}
trap rollback_on_failure EXIT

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
  echo "    package-lock.json changed -> npm ci (installs platform-specific optional packages)"
  (cd "$NEW_DIR" && npm ci --omit=dev --include=optional --no-audit --no-fund)
fi

echo "==> Switching to new version"
rm -rf "$PREV_DIR"
mv "$APP_DIR" "$PREV_DIR"
ROLLBACK_REQUIRED=1
mv "$NEW_DIR" "$APP_DIR"
pm2 restart "$APP_NAME" --update-env

echo "==> Health check on http://127.0.0.1:$PORT"
for i in $(seq 1 20); do
  if curl --fail --silent --show-error --output /dev/null \
    --connect-timeout 2 --max-time 5 "http://127.0.0.1:$PORT"; then
    echo "==> App is up (attempt $i). Deploy finished."
    pm2 save
    rm -f "$RELEASE"
    ROLLBACK_REQUIRED=0
    exit 0
  fi
  sleep 3
done

echo "!! App did not respond after 60s." >&2
exit 1
