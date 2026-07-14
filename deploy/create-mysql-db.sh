#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${DB_NAME:-haojisong_sales}"
DB_USER="${DB_USER:-haojisong_sales}"
DB_PASSWORD="${DB_PASSWORD:-change-me}"
DB_HOST="${DB_HOST:-127.0.0.1}"

mysql <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS '${DB_USER}'@'${DB_HOST}'
  IDENTIFIED BY '${DB_PASSWORD}';

GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'${DB_HOST}';
FLUSH PRIVILEGES;
SQL

echo "Database ${DB_NAME} and user ${DB_USER}@${DB_HOST} are ready."
