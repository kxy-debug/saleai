#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:3000/api}"
USERNAME="${USERNAME:-admin}"
PASSWORD="${PASSWORD:-admin123}"

login_response="$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")"

token="$(printf "%s" "$login_response" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
if [ -z "$token" ]; then
  echo "Login failed"
  exit 1
fi

check_get() {
  local path="$1"
  local status
  status="$(curl -sS -o /dev/null -w "%{http_code}" "$BASE_URL$path" -H "Authorization: Bearer $token")"
  if [ "$status" != "200" ]; then
    echo "GET $path failed with HTTP $status"
    exit 1
  fi
  echo "GET $path ok"
}

check_get "/health"
check_get "/auth/permissions"
check_get "/channels"
check_get "/stores"
check_get "/materials/featured"
check_get "/materials/mobile-visible"
check_get "/ai/config"
check_get "/posters/templates"
check_get "/performance/overview"
check_get "/feedback/recent"

echo "Smoke API passed: $BASE_URL"
