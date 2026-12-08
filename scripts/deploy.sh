#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/civic-lens}"
cd "$APP_DIR"
test -f .env || { echo "Create the server .env from .env.example first." >&2; exit 1; }

# Keep the project name consistent across first deployment and later SSH runs.
compose=(docker compose --project-name civic-lens -f docker-compose.production.yml)
"${compose[@]}" config --quiet
"${compose[@]}" build
"${compose[@]}" up -d --wait --wait-timeout 180
curl --fail --silent --show-error --retry 5 --retry-connrefused --retry-delay 2 http://127.0.0.1:8080/api/health
printf '\nDeployment healthy at commit %s\n' "$(git rev-parse --short HEAD)"
