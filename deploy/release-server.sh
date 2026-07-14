#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/haojisong-sales"
RELEASE_DIR="$APP_DIR/releases/$(date +%Y%m%d%H%M%S)"
INSTALL_DEPS="${INSTALL_DEPS:-0}"

require_path() {
  if [ ! -e "$1" ]; then
    echo "Missing required artifact: $1" >&2
    exit 1
  fi
}

command -v node >/dev/null 2>&1 || {
  echo "Node.js is required on the server before release." >&2
  exit 1
}

echo "--- runtime"
node -v
npm -v
command -v pm2 >/dev/null 2>&1 && pm2 -v || echo "pm2 is not installed yet"

require_path "apps/admin-web/dist"
require_path "apps/backend/dist/main.js"
require_path "apps/mobile-uniapp/dist/build/h5"
require_path "packages/shared/dist"
require_path "package-lock.json"

mkdir -p "$RELEASE_DIR" "$APP_DIR/logs" "$APP_DIR/uploads"

mkdir -p "$RELEASE_DIR/apps/admin-web" "$RELEASE_DIR/apps/backend" "$RELEASE_DIR/apps/mobile-uniapp" "$RELEASE_DIR/packages/shared"
cp -r apps/admin-web/dist "$RELEASE_DIR/apps/admin-web/dist"
cp apps/admin-web/package.json "$RELEASE_DIR/apps/admin-web/package.json"
cp -r apps/backend/dist "$RELEASE_DIR/apps/backend/dist"
cp apps/backend/package.json "$RELEASE_DIR/apps/backend/package.json"
cp -r apps/mobile-uniapp/dist/build/h5 "$RELEASE_DIR/apps/mobile-uniapp/h5"
cp apps/mobile-uniapp/package.json "$RELEASE_DIR/apps/mobile-uniapp/package.json"
cp -r packages/shared/dist "$RELEASE_DIR/packages/shared/dist"
cp packages/shared/package.json "$RELEASE_DIR/packages/shared/package.json"
cp package-lock.json package.json "$RELEASE_DIR/"
cp deploy/ecosystem.config.cjs "$APP_DIR/ecosystem.config.cjs"

if [ ! -f "$APP_DIR/.env" ]; then
  cp deploy/env.production.example "$APP_DIR/.env"
  echo "Created $APP_DIR/.env from template. Please update secrets before starting production."
fi

ln -sfn "$APP_DIR/.env" "$RELEASE_DIR/apps/backend/.env"
ln -sfn "$RELEASE_DIR/apps/admin-web/dist" "$APP_DIR/admin-web"
ln -sfn "$RELEASE_DIR/apps/mobile-uniapp/h5" "$APP_DIR/mobile-h5"
ln -sfn "$RELEASE_DIR" "$APP_DIR/current"

if [ "$INSTALL_DEPS" = "1" ]; then
  npm ci --omit=dev --prefix "$RELEASE_DIR"
fi

echo "Release prepared at $RELEASE_DIR"
echo "Backend current: $APP_DIR/current/apps/backend"
echo "Admin web current: $APP_DIR/admin-web"
echo "Mobile H5 current: $APP_DIR/mobile-h5"
echo "Run or reload: pm2 startOrReload $APP_DIR/ecosystem.config.cjs --env production"
