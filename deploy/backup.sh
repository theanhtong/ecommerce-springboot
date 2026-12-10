#!/bin/sh
set -eu

keep_days="${BACKUP_KEEP_DAYS:-14}"
interval_hours="${BACKUP_INTERVAL_HOURS:-24}"
mkdir -p /backups

run_backup() {
	stamp="$(date +%Y%m%d-%H%M%S)"
	pg_dump --format=custom --file="/backups/db-$stamp.dump.tmp"
	mv "/backups/db-$stamp.dump.tmp" "/backups/db-$stamp.dump"
	tar -czf "/backups/uploads-$stamp.tar.gz.tmp" -C /uploads .
	mv "/backups/uploads-$stamp.tar.gz.tmp" "/backups/uploads-$stamp.tar.gz"
	find /backups -maxdepth 1 -type f \( -name 'db-*.dump' -o -name 'uploads-*.tar.gz' \) -mtime "+$keep_days" -delete
	echo "backup $stamp done"
}

while true; do
	run_backup || echo "backup failed at $(date)" >&2
	sleep "$((interval_hours * 3600))"
done
