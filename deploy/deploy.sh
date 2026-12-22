#!/usr/bin/env bash
# Zero-surprise deploy on the VPS:  bash deploy/deploy.sh <api-image:tag> <web-image:tag>
# Pulls new images, restarts, waits for health; on failure rolls back to the previous tags.
set -euo pipefail

API_IMAGE_NEW="$1"
WEB_IMAGE_NEW="$2"
STATE_FILE=".deployed-images"
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"

# The live server always runs the production config (Atlas) and never the local mongo container.
export APP_ENV=production
export COMPOSE_PROFILES=

[ -f .env ] || { echo "Missing root .env (needs REDIS_PASSWORD)"; exit 1; }
[ -f careervidyabackend/.env.production ] || {
  echo "Missing careervidyabackend/.env.production (API secrets + live MONGODB)."
  [ -f careervidyabackend/.env ] && echo "  An old careervidyabackend/.env exists: rename it → mv careervidyabackend/.env careervidyabackend/.env.production"
  exit 1
}

PREV_API=""; PREV_WEB=""
if [ -f "$STATE_FILE" ]; then
  # shellcheck disable=SC1090
  source "$STATE_FILE"
  PREV_API="${API_IMAGE:-}"; PREV_WEB="${WEB_IMAGE:-}"
fi

up() {
  API_IMAGE="$1" WEB_IMAGE="$2" $COMPOSE pull api web
  API_IMAGE="$1" WEB_IMAGE="$2" $COMPOSE up -d --remove-orphans
}

healthy() {
  for _ in $(seq 1 30); do
    if docker compose exec -T api wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1; then return 0; fi
    sleep 4
  done
  return 1
}

echo "▶ Deploying $API_IMAGE_NEW / $WEB_IMAGE_NEW"
up "$API_IMAGE_NEW" "$WEB_IMAGE_NEW"

if healthy; then
  printf 'API_IMAGE=%s\nWEB_IMAGE=%s\n' "$API_IMAGE_NEW" "$WEB_IMAGE_NEW" > "$STATE_FILE"
  docker image prune -f >/dev/null
  echo "✅ Deploy healthy"
else
  echo "❌ Health check failed"
  docker compose logs --tail=80 api || true
  if [ -n "$PREV_API" ]; then
    echo "↩ Rolling back to $PREV_API / $PREV_WEB"
    up "$PREV_API" "$PREV_WEB"
  fi
  exit 1
fi
