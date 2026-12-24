#!/bin/sh
# Turns on "Continue with Google" for a running sign-in service, or updates it. Needs, from the environment or from local/google.env (which git ignores):
#   GOOGLE_ID, GOOGLE_SECRET      from console.cloud.google.com: APIs & Services, Credentials, OAuth client ID, type "Web application".
#                                 Its authorised redirect URI is <sign-in address>/realms/chess/broker/google/endpoint
#   SIGN_IN_URL                   the sign-in address, http://localhost:8080 if left out
#   KC_BOOTSTRAP_ADMIN_USERNAME, KC_BOOTSTRAP_ADMIN_PASSWORD   read from local/admin.env when it is there
# The website shows its Google buttons when it is built with VITE_GOOGLE=1.
set -eu
here=$(cd "$(dirname "$0")" && pwd); set -a; for f in admin google; do [ ! -f "$here/local/$f.env" ] || . "$here/local/$f.env"; done; set +a
exec node "$here/google.mjs"
