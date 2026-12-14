#!/usr/bin/env bash
# Creates a PostgreSQL custom-format dump; pair with the data volume for full restore.
set -euo pipefail
umask 077
command -v docker >/dev/null || { echo 'Docker Compose is required.' >&2; exit 2; }
backup_dir=${1:-backups}
mkdir -p "$backup_dir"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="$backup_dir/database-${stamp}.dump"
test ! -e "$target" || { echo 'Backup already exists; refusing overwrite.' >&2; exit 2; }
docker compose exec -T db pg_dump -U hydrolens -d hydrolens --format=custom --no-owner --no-acl > "${target}.partial"
mv "${target}.partial" "$target"
echo "Database backup written: $target"
echo 'For a consistent document store snapshot, stop writes before pairing this with the research_data volume.'
