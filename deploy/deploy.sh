#!/usr/bin/env bash
# Runs on the VPS. CI calls it over ssh; you can also run it by hand from the app folder.
#
#   bash deploy/deploy.sh init                           one-time: folders, Redis, nginx switch file (→ PM2)
#   bash deploy/deploy.sh staging <api-image> <web-image> update staging.careervidya.in
#   bash deploy/deploy.sh live    <api-image> <web-image> blue-green release of careervidya.in
#   bash deploy/deploy.sh rollback                       send live traffic back to the previous copy
#   bash deploy/deploy.sh stop-standby                   stop the idle live copy (frees memory)
#   bash deploy/deploy.sh refresh-staging-db [--yes]      replace the staging DB with a copy of live
#   bash deploy/deploy.sh status
#
# Blue-green: two copies of the live app exist (blue, green). The new release starts on the
# idle one; only when it passes the health checks does nginx switch traffic to it (one reload,
# no downtime). The old copy keeps running, so "rollback" is one more switch.
set -euo pipefail

APP_DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$APP_DIR"
STATE_DIR="$APP_DIR/state"
DATA_DIR="$APP_DIR/data"
NGINX_DIR="${NGINX_DIR:-/etc/nginx/careervidya}"
UPSTREAM="$NGINX_DIR/live-upstream.conf"
APP_COMPOSE="$APP_DIR/deploy/compose.app.yml"
INFRA_COMPOSE="$APP_DIR/deploy/compose.infra.yml"

die() { echo "❌ $*" >&2; exit 1; }

[ -f .env ] || die "Missing $APP_DIR/.env (needs REDIS_PASSWORD and REDIS_STAGING_PASSWORD)"
set -a; . ./.env; set +a
PM2_WEB_PORT="${PM2_WEB_PORT:-3000}"
PM2_API_PORT="${PM2_API_PORT:-8080}"
# Pages every release must serve before it gets traffic (web → api included).
SMOKE_PATHS="${SMOKE_PATHS:-/ /why-careervidya/career-finder /api/v1/assessments}"

web_port() { case "$1" in blue) echo 3101 ;; green) echo 3102 ;; staging) echo 3201 ;; pm2) echo "$PM2_WEB_PORT" ;; *) die "unknown slot $1" ;; esac; }
api_port() { case "$1" in blue) echo 8101 ;; green) echo 8102 ;; staging) echo 8201 ;; pm2) echo "$PM2_API_PORT" ;; *) die "unknown slot $1" ;; esac; }

live_active() { cat "$STATE_DIR/live.active" 2>/dev/null || echo none; }
other_color() { [ "$1" = blue ] && echo green || echo blue; }

# Images for a slot: IMG_API/IMG_WEB from the caller, else the last good release of that slot.
load_images() {
  if [ -z "${IMG_API:-}" ] && [ -f "$STATE_DIR/$1.images" ]; then
    # shellcheck disable=SC1090
    . "$STATE_DIR/$1.images"
  fi
  [ -n "${IMG_API:-}" ] && [ -n "${IMG_WEB:-}" ] || die "No images known for $1"
}
save_images() { printf 'IMG_API=%s\nIMG_WEB=%s\n' "$IMG_API" "$IMG_WEB" > "$STATE_DIR/$1.images"; }

# app <slot> <docker compose args...>   (slot: blue | green | staging)
app() {
  local slot="$1"; shift
  local app_env=production env_file="careervidyabackend/.env.production" color="$slot" active_file=/state/live.active
  local redis="redis://:${REDIS_PASSWORD:?}@redis-live:6379" uploads="$DATA_DIR/live/uploads"
  if [ "$slot" = staging ]; then
    app_env=staging env_file="careervidyabackend/.env.staging" color="" active_file=""
    redis="redis://:${REDIS_STAGING_PASSWORD:?}@redis-staging:6379" uploads="$DATA_DIR/staging/uploads"
  fi
  [ -f "$env_file" ] || die "Missing $APP_DIR/$env_file"
  ( load_images "$slot"
    API_IMAGE="$IMG_API" WEB_IMAGE="$IMG_WEB" APP_ENV="$app_env" API_ENV_FILE="$APP_DIR/$env_file" \
    REDIS_URL="$redis" DEPLOY_COLOR="$color" ACTIVE_COLOR_FILE="$active_file" \
    API_PORT="$(api_port "$slot")" WEB_PORT="$(web_port "$slot")" UPLOADS_DIR="$uploads" STATE_DIR="$STATE_DIR" \
      docker compose -p "cv-$slot" -f "$APP_COMPOSE" "$@" )
}

infra_up() { docker compose -f "$INFRA_COMPOSE" --env-file "$APP_DIR/.env" up -d --wait; }

# healthy <slot>: API /health plus the smoke pages through the web container.
healthy() {
  local a w p ok
  a=$(api_port "$1"); w=$(web_port "$1")
  for _ in $(seq 1 45); do
    ok=1
    if [ "$1" != pm2 ]; then curl -fsS -m 5 -o /dev/null "http://127.0.0.1:$a/health" || ok=0; fi
    for p in $SMOKE_PATHS; do
      [ "$ok" = 1 ] || break
      [ "$1" = pm2 ] && [ "$p" != / ] && continue # the old PM2 site only has to answer "/"
      curl -fsS -m 20 -o /dev/null "http://127.0.0.1:$w$p" || ok=0
    done
    [ "$ok" = 1 ] && return 0
    sleep 4
  done
  return 1
}

# Point nginx's live upstream at a slot. Checked with nginx -t first; restored if that fails.
switch_live() {
  local slot="$1" prev
  prev=$(live_active)
  [ -w "$UPSTREAM" ] || [ -w "$NGINX_DIR" ] || die "$NGINX_DIR is not writable by $(whoami) (see docs/deployment.md)"
  [ -f "$UPSTREAM" ] && cp "$UPSTREAM" "$STATE_DIR/live-upstream.bak"
  cat > "$UPSTREAM" <<EOF
# Written by deploy/deploy.sh — do not edit by hand. Live traffic → $slot
upstream cv_live_web { server 127.0.0.1:$(web_port "$slot"); }
upstream cv_live_api { server 127.0.0.1:$(api_port "$slot"); }
EOF
  if ! sudo -n nginx -t; then
    [ -f "$STATE_DIR/live-upstream.bak" ] && cat "$STATE_DIR/live-upstream.bak" > "$UPSTREAM"
    die "nginx config test failed — live traffic NOT switched (still $prev)"
  fi
  sudo -n systemctl reload nginx
  [ "$prev" != "$slot" ] && echo "$prev" > "$STATE_DIR/live.previous"
  echo "$slot" > "$STATE_DIR/live.active" # scheduled jobs follow this file
}

need_images() { [ -n "${1:-}" ] && [ -n "${2:-}" ] || die "usage: deploy.sh $CMD <api-image> <web-image>"; }

prepare() {
  mkdir -p "$STATE_DIR" "$DATA_DIR/live/uploads" "$DATA_DIR/staging/uploads"
  # The containers run as user "node" (uid 1000) and write uploads here.
  if [ "$(stat -c %u "$DATA_DIR/live/uploads")" != 1000 ] || [ "$(stat -c %u "$DATA_DIR/staging/uploads")" != 1000 ]; then
    sudo -n chown -R 1000:1000 "$DATA_DIR/live/uploads" "$DATA_DIR/staging/uploads" \
      || echo "⚠️  Uploads will fail until: sudo chown -R 1000:1000 $DATA_DIR/live/uploads $DATA_DIR/staging/uploads"
  fi
  infra_up
}

cmd_init() {
  prepare
  if [ ! -f "$STATE_DIR/live.active" ]; then
    echo "pm2" > "$STATE_DIR/live.active"
    echo "none" > "$STATE_DIR/live.previous"
  fi
  [ -f "$UPSTREAM" ] || switch_live "$(live_active)"
  echo "✅ Ready. Live traffic → $(live_active)"
}

cmd_staging() {
  need_images "$@"
  prepare
  local prev_api="" prev_web=""
  if [ -f "$STATE_DIR/staging.images" ]; then . "$STATE_DIR/staging.images"; prev_api="$IMG_API"; prev_web="$IMG_WEB"; fi
  export IMG_API="$1" IMG_WEB="$2"
  echo "▶ Staging ← $IMG_API / $IMG_WEB"
  app staging pull
  app staging up -d --remove-orphans --force-recreate
  if healthy staging; then
    save_images staging
    docker image prune -f >/dev/null
    echo "✅ staging.careervidya.in updated — test it, then merge develop → main"
  else
    echo "❌ Staging failed its health check"
    app staging logs --tail=80 api web || true
    if [ -n "$prev_api" ]; then
      echo "↩ Putting the previous staging release back"
      IMG_API="$prev_api" IMG_WEB="$prev_web" app staging up -d --force-recreate || true
    fi
    exit 1
  fi
}

cmd_live() {
  need_images "$@"
  prepare
  [ -f "$STATE_DIR/live.active" ] || die "Run 'bash deploy/deploy.sh init' once first"
  local active target
  active=$(live_active)
  target=$(other_color "$active")
  export IMG_API="$1" IMG_WEB="$2"
  echo "▶ Live is served by: $active. Starting the new release on: $target"
  app "$target" pull
  app "$target" up -d --remove-orphans --force-recreate
  if ! healthy "$target"; then
    echo "❌ $target failed its health check — careervidya.in stays on $active (nothing changed for visitors)"
    app "$target" logs --tail=80 api web || true
    app "$target" stop || true
    exit 1
  fi
  save_images "$target"
  switch_live "$target"
  docker image prune -f >/dev/null
  echo "✅ careervidya.in is now served by $target ($IMG_API)"
  echo "   $active is still running as standby. Undo with: bash deploy/deploy.sh rollback"
}

cmd_rollback() {
  local active prev
  active=$(live_active)
  prev=$(cat "$STATE_DIR/live.previous" 2>/dev/null || echo none)
  [ "$prev" != none ] && [ "$prev" != "$active" ] || die "Nothing to roll back to (live: $active)"
  if [ "$prev" != pm2 ]; then
    echo "▶ Making sure $prev is running"
    app "$prev" up -d
  fi
  healthy "$prev" || die "$prev is not healthy — live stays on $active"
  switch_live "$prev"
  echo "✅ Rolled back: careervidya.in is served by $prev again (was $active)"
}

cmd_stop_standby() {
  local active standby
  active=$(live_active)
  [ "$active" = blue ] || [ "$active" = green ] || die "Live is on $active; no blue/green standby to stop"
  standby=$(other_color "$active")
  [ -f "$STATE_DIR/$standby.images" ] || die "No $standby copy exists"
  app "$standby" stop
  echo "✅ Stopped $standby. Rollback still works (it starts $standby again first, ~30s)."
}

# Value of KEY in a dotenv file, without printing it anywhere.
env_value() {
  local v
  v=$(grep -E "^[[:space:]]*$2[[:space:]]*=" "$1" | tail -1 | cut -d= -f2-) || true
  v="${v#"${v%%[![:space:]]*}"}"
  case "$v" in
    \"*) v="${v#\"}"; v="${v%%\"*}" ;;
    \'*) v="${v#\'}"; v="${v%%\'*}" ;;
    *) v="${v%%[[:space:]]#*}"; v="${v%"${v##*[![:space:]]}"}" ;;
  esac
  printf '%s' "$v"
}
db_name() { printf '%s' "$1" | sed -E 's#^mongodb(\+srv)?://[^/]+/?([^?]*).*#\2#'; }
without_db() { printf '%s' "$1" | sed -E 's#^(mongodb(\+srv)?://[^/]+)/[^?]*#\1/#'; }

cmd_refresh_staging_db() {
  local live_uri stage_uri live_db stage_db answer
  live_uri=$(env_value careervidyabackend/.env.production MONGODB)
  stage_uri=$(env_value careervidyabackend/.env.staging MONGODB)
  [ -n "$live_uri" ] && [ -n "$stage_uri" ] || die "MONGODB missing in .env.production or .env.staging"
  live_db=$(db_name "$live_uri"); stage_db=$(db_name "$stage_uri")
  # No database name in the URI → MongoDB uses "test". LIVE_DB=<name> overrides it.
  [ -n "$live_db" ] || live_db=test
  live_db="${LIVE_DB:-$live_db}"
  # Hard stops: the target can never be the live database.
  [ -n "$stage_db" ] && printf '%s' "$stage_db" | grep -qi staging || die "Staging database name must contain 'staging' (got '$stage_db')"
  [ "$stage_db" != "$live_db" ] && [ "$stage_uri" != "$live_uri" ] || die "Staging and live point at the same database"
  echo "This replaces every collection in '$stage_db' with a copy from live '$live_db'."
  echo "Live is only read, never changed."
  echo "Logs and visit counters are skipped (set STAGING_SKIP_COLLECTIONS=\"\" to copy everything)."
  if [ "${1:-}" != "--yes" ]; then
    read -r -p "Type $stage_db to continue: " answer
    [ "$answer" = "$stage_db" ] || die "Cancelled"
  fi
  # count(db, uri): documents in the students collection — proves the copy is not empty.
  count() { docker run --rm -e U="$2" -e D="$1" mongo:7 sh -c 'mongosh "$U" --quiet --eval "print(db.getSiblingDB(process.env.D).students.countDocuments())"' 2>/dev/null | tail -1; }
  local before after
  before=$(count "$live_db" "$live_uri")
  echo "Live '$live_db' has ${before:-?} students."
  [ -n "$before" ] && [ "$before" -gt 0 ] 2>/dev/null \
    || die "Live database '$live_db' looks empty or unreadable. Find the right name, then: LIVE_DB=<name> bash deploy/deploy.sh refresh-staging-db"
  docker run --rm -e SRC="$(without_db "$live_uri")" -e DST="$(without_db "$stage_uri")" -e FROM="$live_db" -e TO="$stage_db" mongo:7 \
    -e SKIP="${STAGING_SKIP_COLLECTIONS-automationlogs realtimenotifications pagevisits visitors courseviews newsletterdeliveries newsletterlogs}" \
    bash -o pipefail -c 'ex=""; for c in $SKIP; do ex="$ex --excludeCollection=$c"; done
      mongodump --uri="$SRC" --db="$FROM" --archive --gzip $ex | mongorestore --uri="$DST" --archive --gzip --drop --nsInclude="$FROM.*" --nsFrom="$FROM.*" --nsTo="$TO.*"' \
    || die "Copy failed — see the mongodump/mongorestore lines above"
  after=$(count "$stage_db" "$stage_uri")
  echo "Staging '$stage_db' now has ${after:-?} students."
  [ "${after:-0}" = "$before" ] || echo "⚠️  Counts differ — check the output above"
  echo "✅ Staging database refreshed from live"
}

cmd_status() {
  echo "Live traffic → $(live_active)   (previous: $(cat "$STATE_DIR/live.previous" 2>/dev/null || echo none))"
  for s in blue green staging; do
    [ -f "$STATE_DIR/$s.images" ] && echo "  $s: $(grep IMG_API "$STATE_DIR/$s.images" | cut -d= -f2)"
  done
  docker ps --filter "name=cv-" --format "  {{.Names}}\t{{.Status}}"
}

CMD="${1:-}"; shift || true
case "$CMD" in
  init) cmd_init ;;
  staging) cmd_staging "$@" ;;
  live) cmd_live "$@" ;;
  rollback) cmd_rollback ;;
  stop-standby) cmd_stop_standby ;;
  refresh-staging-db) cmd_refresh_staging_db "$@" ;;
  status) cmd_status ;;
  *) sed -n '2,13p' "$0"; exit 1 ;;
esac
