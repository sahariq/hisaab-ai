#!/usr/bin/env bash
# Production deployment script for HisaabAI
set -euo pipefail

APP_DIR="/opt/hisaabai"
BACKEND_DIR="$APP_DIR/backend"
FRONTEND_DIR="$APP_DIR"
LOG_FILE="/var/log/hisaabai/deploy.log"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"; }
die() { log "ERROR: $*"; exit 1; }

# ── Pre-flight checks ─────────────────────────────────────────────────────────
command -v node  >/dev/null || die "node not found"
command -v npm   >/dev/null || die "npm not found"
command -v pm2   >/dev/null || die "pm2 not found — run: npm install -g pm2"
command -v psql  >/dev/null || die "psql not found"

[ -f "$BACKEND_DIR/.env" ] || die ".env file missing at $BACKEND_DIR/.env"

log "=== HisaabAI Deployment Started ==="

# ── Pull latest code ──────────────────────────────────────────────────────────
log "Pulling latest code..."
cd "$APP_DIR"
git fetch origin
git reset --hard origin/"${DEPLOY_BRANCH:-master}"

# ── Backend dependencies ──────────────────────────────────────────────────────
log "Installing backend dependencies..."
cd "$BACKEND_DIR"
npm ci --omit=dev

# ── Run database migrations ───────────────────────────────────────────────────
log "Running database migrations..."
node "$BACKEND_DIR/scripts/migrate-db.js"

# ── Frontend build ────────────────────────────────────────────────────────────
log "Building frontend..."
cd "$FRONTEND_DIR"
npm ci --omit=dev
npm run build

# ── Restart with PM2 ─────────────────────────────────────────────────────────
log "Restarting PM2 processes..."
cd "$BACKEND_DIR"
pm2 startOrReload ecosystem.config.js --env production
pm2 save

# ── Health check ──────────────────────────────────────────────────────────────
log "Waiting for server to start..."
sleep 5
node "$BACKEND_DIR/scripts/healthcheck.js" || die "Health check failed after deployment"

log "=== Deployment Completed Successfully ==="
