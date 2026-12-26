#!/bin/sh
# Turns on "Continue with Google" for a running sign-in service, or updates it. Needs, from the environment or from local/google.env (which git ignores):
#   GOOGLE_ID, GOOGLE_SECRET      from console.cloud.google.com: APIs & Services, Credentials, OAuth client ID, type "Web application".
#                                 It needs two authorised redirect URIs: <sign-in address>/realms/chess/broker/google/endpoint
#                                 and <sign-in address>/realms/chess/broker/google-move/endpoint (for changing to another Google address)
#   SIGN_IN_SECRET                the same long random text the game server gets; made up in local/server.env when nothing is given
#   OWNER_EMAIL, OWNER_NAME      optional: the username kept for the owner's Google address
#   SIGN_IN_URL                   the sign-in address, http://localhost:8080 if left out
#   KC_BOOTSTRAP_ADMIN_USERNAME, KC_BOOTSTRAP_ADMIN_PASSWORD   read from local/admin.env when it is there
# The website shows its Google buttons when it is built with VITE_GOOGLE=1.
set -eu
here=$(cd "$(dirname "$0")" && pwd); 
if [ -z "${SIGN_IN_SECRET:-}" ] && [ ! -f "$here/local/server.env" ]; then umask 077; mkdir -p "$here/local"; printf 'SIGN_IN_SECRET=%s\n' "$(openssl rand -hex 32)" > "$here/local/server.env"; fi
set -a; for f in admin google server; do [ ! -f "$here/local/$f.env" ] || . "$here/local/$f.env"; done; set +a
exec node "$here/google.mjs"
