#!/usr/bin/env bash
# Save as: scripts/deploy-vm.sh   (must use LF line endings, not CRLF)
#
# Runs ON kl-backend-vm. GitHub Actions calls it over SSH after uploading
# /tmp/keian-frontend-release.tgz. It stages the CI-built release in a separate
# folder, swaps folders, restarts PM2, and rolls back if the app doesn't come up.

set -euo pipefail
umask 077

APP_NAME="keian-frontend"                  # PM2 process name
APP_DIR="$HOME/keian-frontend"             # live folder
NEW_DIR="$HOME/keian-frontend-new"         # next version being prepared
PREV_DIR="$HOME/keian-frontend-prev"       # previous version (for rollback)
FAILED_DIR="$HOME/keian-frontend-failed-$(date +%s)"
RELEASE="/tmp/keian-frontend-release.tgz"
PORT=3000
HEALTH_TIMEOUT_SECONDS=60
HEALTH_INTERVAL_SECONDS=3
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
trap 'exit 1' HUP INT TERM

echo "==> Unpacking new release"
if ! tar -tzf "$RELEASE" > /dev/null; then
  echo "Release archive is invalid: $RELEASE" >&2
  exit 1
fi
ARCHIVE_CONTENTS=$(tar -tzf "$RELEASE")
for required_file in .next/BUILD_ID package.json package-lock.json next.config.ts; do
  # Here-string, not a pipe: with pipefail, grep -q exiting early would make
  # the pipe fail on large archives and report a present file as missing.
  if ! grep -Fqx -- "$required_file" <<< "$ARCHIVE_CONTENTS"; then
    echo "Release archive is missing required file: $required_file" >&2
    exit 1
  fi
done

rm -rf "$NEW_DIR"
mkdir -p "$NEW_DIR"
tar -xzf "$RELEASE" -C "$NEW_DIR"

# Runtime secrets stay on the server; copy them into the new version
install -m 600 "$APP_DIR/.env.production" "$NEW_DIR/.env.production"
# The /api and /images rewrites were fixed when the release was BUILT (in CI);
# changing API_INTERNAL_URL here does not change them. Refuse a release whose
# /api rewrite does not point at the backend on this VM, before touching the live site.
EXPECTED_API_REWRITE="http://127.0.0.1:8080/api/v1/:path*"
if ! ACTUAL_API_REWRITE=$(node -e '
  const m = require(process.argv[1]);
  const r = m.rewrites || [];
  const all = Array.isArray(r) ? r : [...(r.beforeFiles || []), ...(r.afterFiles || []), ...(r.fallback || [])];
  const api = all.find((x) => x.source === "/api/:path*");
  process.stdout.write(api ? api.destination : "none");
' "$NEW_DIR/.next/routes-manifest.json"); then
  echo "Could not read .next/routes-manifest.json in the release." >&2
  exit 1
fi
if [ "$ACTUAL_API_REWRITE" != "$EXPECTED_API_REWRITE" ]; then
  echo "Release forwards /api to '$ACTUAL_API_REWRITE', expected '$EXPECTED_API_REWRITE'." >&2
  echo "Rebuild it in CI; the live site was not changed." >&2
  exit 1
fi

# Server-side fetches (config.ts) read API_INTERNAL_URL when the app starts, so set
# it too. The API is on this VM, so use loopback and preserve all other env values.
sed -i -E '/^[[:space:]]*(export[[:space:]]+)?API_INTERNAL_URL[[:space:]]*=/d' "$NEW_DIR/.env.production"
printf '\nAPI_INTERNAL_URL=http://127.0.0.1:8080\n' >> "$NEW_DIR/.env.production"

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

# Match the headers forwarded by the public HTTPS proxy.
PUBLIC_HOST="keianluxandor.in"
PROXY_HEADERS=(
  -H "Host: $PUBLIC_HOST"
  -H "X-Forwarded-Host: $PUBLIC_HOST"
  -H "X-Forwarded-Proto: https"
  -H "X-Forwarded-Port: 443"
  -H "Accept-Language: en"
)
local_status() {
  curl --silent --output /dev/null --write-out '%{http_code}' \
    --connect-timeout "$PROBE_TIMEOUT_SECONDS" --max-time "$PROBE_TIMEOUT_SECONDS" \
    "${PROXY_HEADERS[@]}" "http://127.0.0.1:$PORT$1"
}

echo "==> Checking the homepage, seller login and seller API"
HEALTH_DEADLINE=$((SECONDS + HEALTH_TIMEOUT_SECONDS))
ATTEMPT=0
while [ "$SECONDS" -lt "$HEALTH_DEADLINE" ]; do
  REMAINING_SECONDS=$((HEALTH_DEADLINE - SECONDS))
  PROBE_TIMEOUT_SECONDS=2
  if [ "$REMAINING_SECONDS" -lt "$PROBE_TIMEOUT_SECONDS" ]; then
    PROBE_TIMEOUT_SECONDS=$REMAINING_SECONDS
  fi

  ATTEMPT=$((ATTEMPT + 1))
  HOME_STATUS=$(local_status /) || HOME_STATUS=000
  LOGIN_STATUS=$(local_status /seller/login) || LOGIN_STATUS=000
  API_STATUS=$(local_status /api/seller/me) || API_STATUS=000
  if [ "$HOME_STATUS" = 200 ] && [ "$LOGIN_STATUS" = 200 ] && [ "$API_STATUS" = 401 ]; then
    echo "==> App is up (attempt $ATTEMPT). Deploy finished."
    pm2 save
    rm -f "$RELEASE"
    ROLLBACK_REQUIRED=0
    exit 0
  fi

  REMAINING_SECONDS=$((HEALTH_DEADLINE - SECONDS))
  if [ "$REMAINING_SECONDS" -gt 0 ]; then
    if [ "$REMAINING_SECONDS" -lt "$HEALTH_INTERVAL_SECONDS" ]; then
      sleep "$REMAINING_SECONDS"
    else
      sleep "$HEALTH_INTERVAL_SECONDS"
    fi
  fi
done

echo "!! Readiness check failed (home HTTP ${HOME_STATUS:-000}, seller login HTTP ${LOGIN_STATUS:-000}, seller API HTTP ${API_STATUS:-000})." >&2
exit 1
