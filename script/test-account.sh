#!/usr/bin/env bash
# Makes one account a TEST account on the live server: unlimited links, and no deal emails.
#
#   bash script/test-account.sh you@example.com
#
# What it does, on the server:
#   1. finds that account's workspace (it must exist: sign up first);
#   2. adds the workspace to UNLIMITED_ORG_IDS (links never use credits) and the address to EMAIL_MUTED_TO (no
#      accepted / signed / paid / invoice / welcome / receipt emails; password reset emails still arrive);
#   3. keeps a dated copy of the settings file, restarts the site, and checks it is back up.
# Running it twice changes nothing the second time. The email is never stored in this repo, only on the server.
# Uses the same server address and key as deploy.sh (.deploy.env, ~/.ssh/dealinsec_vps).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
[ -f .deploy.env ] && . ./.deploy.env
HOST="${DEPLOY_HOST:-}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/dealinsec_vps}"
ENV_FILE="${DEPLOY_ENV:-/etc/dealinsec/dealinsec.env}"
SERVICE="${DEPLOY_SERVICE:-dealinsec}"
[ -n "$HOST" ] || { echo "No server address. Put DEPLOY_HOST=<address> in .deploy.env" >&2; exit 1; }

EMAIL="$(printf '%s' "${1:-}" | tr '[:upper:]' '[:lower:]' | tr -d ' ')"
if ! printf '%s' "$EMAIL" | grep -Eq '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'; then
  echo "Give the account's email, like: bash script/test-account.sh you@example.com" >&2
  exit 1
fi

ssh -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=15 -i "$KEY" "root@$HOST" \
  "ENV_FILE='$ENV_FILE' SERVICE='$SERVICE' EMAIL='$EMAIL' bash -s" <<'REMOTE'
set -euo pipefail
set -a; . "$ENV_FILE"; set +a

ORG="$(psql "$DATABASE_URL" -X -q -A -t -v ON_ERROR_STOP=1 -v email="$EMAIL" <<'SQL'
select coalesce(organization_id::text, '') from users where lower(email) = lower(:'email') limit 1;
SQL
)"
ORG="$(printf '%s' "$ORG" | tr -d '[:space:]')"
if [ -z "$ORG" ]; then
  echo "!! No account with that email, or it has no workspace yet. Sign up with it first, then run this again." >&2
  exit 1
fi
echo "Account found. Workspace: $ORG"

cp -p "$ENV_FILE" "$ENV_FILE.bak-$(date +%Y%m%d-%H%M%S)"

# Adds VALUE to the comma list in KEY (creates the line if missing). Leaves it alone if it is already there.
add_to_list() {
  local key="$1" val="$2" cur new
  cur="$(grep -E "^${key}=" "$ENV_FILE" | tail -1 | cut -d= -f2- | tr -d "\"' " || true)"
  if printf ',%s,' "$cur" | tr '[:upper:]' '[:lower:]' | grep -qF ",${val},"; then
    echo "  $key: already set"
    return 0
  fi
  new="${cur:+$cur,}$val"
  if grep -qE "^${key}=" "$ENV_FILE"; then
    # Rewrite in place with cat, so the file keeps its owner and permissions (it holds the site's secrets).
    awk -v k="$key" -v v="$new" 'index($0, k "=") == 1 { $0 = k "=" v } { print }' "$ENV_FILE" > "$ENV_FILE.tmp"
    cat "$ENV_FILE.tmp" > "$ENV_FILE"
    rm -f "$ENV_FILE.tmp"
  else
    printf '%s=%s\n' "$key" "$new" >> "$ENV_FILE"
  fi
  echo "  $key: added"
}

add_to_list UNLIMITED_ORG_IDS "$ORG"
add_to_list EMAIL_MUTED_TO "$EMAIL"

systemctl restart "$SERVICE"
for i in $(seq 1 30); do
  code="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:5000/healthz || true)"
  if [ "$code" = "200" ]; then echo "Site restarted and up. Done: unlimited links, deal emails off for this account."; exit 0; fi
  sleep 1
done
echo "!! The site did not answer within 30 seconds after the restart. Check it: systemctl status $SERVICE" >&2
exit 1
REMOTE
