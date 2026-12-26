#!/bin/bash
# Run on the machine, once: takes Keycloak out of its container image and runs it from /data.
set -euo pipefail
cd /data/workspace/sam-joshua-chess; . server/.env; cp instabox/compose.override.yml server/
[ -d sign-in ] || { docker cp sam-joshua-chess-sign-in-1:/opt/keycloak ./sign-in.new; mv sign-in.new sign-in; }
rm -rf sign-in/themes/chess; cp -r server/keycloak/theme/chess sign-in/themes/chess
id chess-signin >/dev/null 2>&1 || sudo useradd --system --no-create-home --shell /usr/sbin/nologin chess-signin
umask 077; cat > sign-in.env <<X
KC_HOSTNAME=$SIGN_IN_URL
KC_HTTP_ENABLED=true
KC_HTTP_HOST=127.0.0.1
KC_HTTP_PORT=$SIGN_IN_PORT
KC_HTTP_MANAGEMENT_PORT=8190
KC_PROXY_HEADERS=xforwarded
KC_DB=postgres
KC_DB_URL=jdbc:postgresql://127.0.0.1:5433/keycloak
KC_DB_USERNAME=keycloak
KC_DB_PASSWORD=$DATABASE_PASSWORD
KC_CACHE=local
SITE_URL=$SITE_URL
JAVA_OPTS_APPEND=-Xmx700m
X
umask 022; sudo chown root:root sign-in.env; (cd sign-in && KC_DB=postgres KC_CACHE=local ./bin/kc.sh build | tail -2); mkdir -p sign-in/data
sudo chown -R chess-signin: sign-in; sudo chmod -R go-w sign-in; chmod o+x . ; namei -m sign-in | tail -5
sudo cp instabox/sign-in.service /etc/systemd/system/chess-sign-in.service; sudo systemctl daemon-reload
(cd server; docker compose --profile elsewhere stop sign-in; docker compose up -d --remove-orphans)
sudo systemctl enable --now chess-sign-in
