#!/usr/bin/env bash
# Restores into a new disposable database, checks tables, then drops only that database.
set -euo pipefail
backup_file=${1:?Usage: scripts/backup-verify.sh path/to/database.dump}
test -f "$backup_file" || { echo 'Backup file not found.' >&2; exit 2; }
command -v docker >/dev/null || { echo 'Docker Compose is required.' >&2; exit 2; }
verify_db="hydrolens_restore_check_$(date -u +%Y%m%d%H%M%S)_$$"
cleanup() { docker compose exec -T db dropdb -U hydrolens --if-exists "$verify_db"; }
trap cleanup EXIT
docker compose exec -T db createdb -U hydrolens "$verify_db"
docker compose exec -T db pg_restore -U hydrolens --no-owner --no-acl --exit-on-error -d "$verify_db" < "$backup_file"
docker compose exec -T db psql -U hydrolens -d "$verify_db" -v ON_ERROR_STOP=1 -c "SELECT tablename FROM pg_tables WHERE schemaname='public';"
echo 'Restore completed in a disposable database; this does not verify document files or semantic data correctness.'
