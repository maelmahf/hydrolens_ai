#!/bin/sh
set -eu
umask 077
retention=${BACKUP_RETENTION_DAYS:-7}
case "$retention" in ''|*[!0-9]*) echo 'Invalid backup retention days' >&2; exit 2;; esac
while :; do
    stamp=$(date -u +%Y%m%dT%H%M%SZ)
    # A database transaction snapshot is atomic; cross-store writes must be stopped for a full-consistency snapshot.
    pg_dump --format=custom --no-owner --no-acl --file="/backups/database-${stamp}.dump.partial"
    mv "/backups/database-${stamp}.dump.partial" "/backups/database-${stamp}.dump"
    tar -czf "/backups/research-${stamp}.tar.gz.partial" -C /research .
    mv "/backups/research-${stamp}.tar.gz.partial" "/backups/research-${stamp}.tar.gz"
    find /backups -type f -name 'database-*.dump' -mtime "+$retention" -delete
    find /backups -type f -name 'research-*.tar.gz' -mtime "+$retention" -delete
    sleep 86400
done
