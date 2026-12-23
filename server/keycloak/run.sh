#!/bin/sh
# Runs the sign-in service on this computer only, for trying the website. The admin name and password are made up on the first run and kept in local/admin.env, which git ignores.
set -eu
here=$(cd "$(dirname "$0")" && pwd); local="$here/local"; kc=$(ls -d "$local"/keycloak-*/ 2>/dev/null | tail -1)
[ -n "$kc" ] || { echo "Unpack Keycloak into $local first (https://www.keycloak.org/downloads)."; exit 1; }
if [ ! -f "$local/admin.env" ]; then umask 077; printf 'KC_BOOTSTRAP_ADMIN_USERNAME=admin-%s\nKC_BOOTSTRAP_ADMIN_PASSWORD=%s\n' "$(openssl rand -hex 3)" "$(openssl rand -base64 24 | tr -d '/+=')" > "$local/admin.env"; fi
set -a; . "$local/admin.env"; set +a
mkdir -p "$kc/data/import"; cp "$here/chess-realm.json" "$kc/data/import/"; rm -rf "$kc/themes/chess"; ln -s "$here/theme/chess" "$kc/themes/chess"
export JAVA_OPTS_APPEND="-Dkeycloak.migration.replace-placeholders=true"
exec "$kc/bin/kc.sh" start-dev --import-realm --http-host=127.0.0.1 --http-port=8080
