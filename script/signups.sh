#!/usr/bin/env bash
# Read-only: lists accounts created in the last 24 hours on the live server, and counts for 7 and 30 days.
# Changes nothing. Uses the same server address and key as deploy.sh (.deploy.env, ~/.ssh/dealinsec_vps).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
[ -f .deploy.env ] && . ./.deploy.env
HOST="${DEPLOY_HOST:-}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/dealinsec_vps}"
ENV_FILE="${DEPLOY_ENV:-/etc/dealinsec/dealinsec.env}"
[ -n "$HOST" ] || { echo "No server address. Put DEPLOY_HOST=<address> in .deploy.env" >&2; exit 1; }

ssh -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=15 -i "$KEY" "root@$HOST" "ENV_FILE='$ENV_FILE' bash -s" <<'REMOTE'
set -a; . "$ENV_FILE"; set +a
psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 <<'SQL'
set default_transaction_read_only = on;
\echo
\echo 'New accounts in the last 24 hours (time is India time if the server stores UTC):'
select to_char(created_at + interval '5 hours 30 minutes', 'DD Mon HH24:MI') as joined,
       coalesce(nullif(trim(coalesce(first_name,'') || ' ' || coalesce(last_name,'')), ''), '-') as name,
       email
from users
where created_at >= now() - interval '24 hours'
order by created_at;
\echo 'Totals:'
select count(*) filter (where created_at >= now() - interval '24 hours') as last_24h,
       count(*) filter (where created_at >= now() - interval '7 days')   as last_7_days,
       count(*) filter (where created_at >= now() - interval '30 days')  as last_30_days,
       count(*) as all_accounts
from users;
SQL
REMOTE
