#!/usr/bin/env bash
set -euo pipefail

HOST="${1:-39.105.168.41}"
USER="${2:-root}"

ssh "$USER@$HOST" '
echo "--- system"; hostnamectl
echo "--- disk"; df -h
echo "--- memory"; free -h
echo "--- node"; node -v 2>/dev/null || true; npm -v 2>/dev/null || true; pm2 -v 2>/dev/null || true
echo "--- services"; systemctl is-active mysqld mysql mariadb redis nginx 2>/dev/null || true
echo "--- mysql"; mysql --version 2>/dev/null || true
echo "--- app paths"; ls -lah /opt/haojisong-sales 2>/dev/null || true
echo "--- pm2"; pm2 list 2>/dev/null || true
echo "--- health"; curl -fsS http://127.0.0.1:3100/api/health 2>/dev/null || true; echo
echo "--- ports"; ss -lntp | sed -n "1,100p"
echo "--- nginx conf"; find /etc/nginx -maxdepth 3 -type f -name "*.conf" -print 2>/dev/null
'
