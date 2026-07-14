#!/usr/bin/env bash
set -euo pipefail

TARGET_CONF="${1:-/etc/nginx/conf.d/aishop.conf}"
SNIPPET="${SNIPPET:-deploy/nginx-saleai.conf}"
MARK_BEGIN="# BEGIN haojisong saleai"
MARK_END="# END haojisong saleai"

if [ ! -f "$TARGET_CONF" ]; then
  echo "Nginx config not found: $TARGET_CONF" >&2
  exit 1
fi

if [ ! -f "$SNIPPET" ]; then
  echo "Snippet not found: $SNIPPET" >&2
  exit 1
fi

if grep -q "$MARK_BEGIN" "$TARGET_CONF"; then
  echo "SaleAI nginx block already exists in $TARGET_CONF"
else
  tmp_file="$(mktemp)"
  awk -v begin="$MARK_BEGIN" -v end="$MARK_END" -v snippet="$SNIPPET" '
    BEGIN {
      inserted = 0
      while ((getline line < snippet) > 0) {
        block = block "    " line "\n"
      }
      close(snippet)
    }
    /^}[[:space:]]*$/ && inserted == 0 {
      print "    " begin
      printf "%s", block
      print "    " end
      inserted = 1
    }
    { print }
    END {
      if (inserted == 0) {
        exit 2
      }
    }
  ' "$TARGET_CONF" > "$tmp_file" || {
    rm -f "$tmp_file"
    echo "Could not find a top-level server closing brace to insert SaleAI block." >&2
    exit 1
  }
  cp "$TARGET_CONF" "$TARGET_CONF.bak.$(date +%Y%m%d%H%M%S)"
  cp "$tmp_file" "$TARGET_CONF"
  rm -f "$tmp_file"
fi

nginx -t
systemctl reload nginx
echo "Merged SaleAI nginx block into $TARGET_CONF and reloaded nginx."
