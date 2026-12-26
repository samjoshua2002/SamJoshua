#!/bin/bash
# Run as root once a day by backup.timer: a copy of the games and of the accounts, kept for a week.
# To bring a copy back, from /data/workspace/sam-joshua-chess/server, with DAY=2026-12-26 for example:
#   games:     docker compose stop games; docker compose cp ../backups/$DAY/games.db games:/data/games.db; docker compose run --rm --no-deps -u root games sh -c 'rm -f /data/games.db-wal /data/games.db-shm; chown node:node /data/games.db'; docker compose up -d games
#   accounts:  systemctl stop chess-sign-in; docker compose exec -T database pg_restore -U keycloak -d keycloak --clean --if-exists --single-transaction < ../backups/$DAY/accounts.dump; systemctl start chess-sign-in
set -euo pipefail
umask 077; at=${BACKUPS:-/data/workspace/sam-joshua-chess/backups}; cd "$(dirname "$0")/../server"; mkdir -p "$at"; chmod 700 "$at"
new=$(mktemp -d "$at/.new-XXXXXX"); trap 'rm -rf "$new"; docker compose exec -T games rm -f /tmp/copy.db </dev/null || true' EXIT
# the games: SQLite writes a clean copy by itself while people play on, and the copy is checked before it leaves
docker compose exec -T games sh -c 'rm -f /tmp/copy.db; exec node --no-warnings -e "$1"' - 'const { DatabaseSync } = require("node:sqlite"); new DatabaseSync("/data/games.db").exec("PRAGMA busy_timeout = 5000; VACUUM INTO \x27/tmp/copy.db\x27"); const c = new DatabaseSync("/tmp/copy.db").prepare("PRAGMA integrity_check").get(); if (c.integrity_check !== "ok") throw new Error("The copy of the games is damaged.")' </dev/null
docker compose cp games:/tmp/copy.db "$new/games.db" 2>/dev/null
# the accounts, and everything else the sign-in service knows
docker compose exec -T database pg_dump -U keycloak -Fc keycloak </dev/null > "$new/accounts.dump"; docker compose exec -T database pg_restore --list < "$new/accounts.dump" | grep -c 'TABLE DATA public user_entity ' >/dev/null
[ -s "$new/games.db" ]; chmod 600 "$new"/*; day=$(date +%F); rm -rf "${at:?}/$day"; mv "$new" "$at/$day"
# only after a good copy: whatever is older than a week goes
for old in "$at"/20??-??-??; do [[ $(basename "$old") > $(date -d '7 days ago' +%F) ]] || rm -rf "$old"; done
echo "Copied: $(du -sh "$at/$day" | cut -f1). Days kept: $(ls "$at" | wc -l)."
