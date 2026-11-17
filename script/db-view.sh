#!/usr/bin/env bash
#
# DealInSec: LOOK at the production database from this computer, in ONE command. Read-only.
#
#     bash script/db-view.sh             opens a prompt where you type questions (SQL); \q to leave
#     bash script/db-view.sh --tables    lists every table with about how many rows it has, then leaves
#     bash script/db-view.sh --app       keeps the door open for a database app (TablePlus, DBeaver) and puts the
#                                        address to paste into it on your clipboard; Ctrl+C here closes the door
#
# Why a script. The database on the server answers only to the server itself (127.0.0.1), which is what keeps strangers
# out. So this (1) reads the database address from the server's own settings file over SSH, (2) opens a private tunnel
# from this computer to it, (3) connects through the tunnel, (4) closes the tunnel when you leave. The password is
# never shown and never written to a file here.
#
# READ-ONLY. The prompt and --tables refuse every change (the database itself rejects INSERT, UPDATE, DELETE and DROP
# for this connection), and any one question is stopped after 30 seconds so a heavy one cannot slow the live site.
# --app asks the app for the same, but an app may ignore it: in an app, look and do not edit. These are real customers.
#
# Settings come from .deploy.env beside package.json, like script/deploy.sh:
#   DEPLOY_HOST     the server's address                    (required)
#   DEPLOY_KEY      the SSH key          default ~/.ssh/dealinsec_vps
#   DEPLOY_ENV      the settings file    default /etc/dealinsec/dealinsec.env
#   DEPLOY_VIEW_PORT  local tunnel port  default 5434
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
[ -f .deploy.env ] && . ./.deploy.env

MODE="${1:-prompt}"
HOST="${DEPLOY_HOST:-}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/dealinsec_vps}"
ENV_FILE="${DEPLOY_ENV:-/etc/dealinsec/dealinsec.env}"
LPORT="${DEPLOY_VIEW_PORT:-5434}"

die() { printf '\n!!  STOPPED: %s\n' "$*" >&2; exit 1; }
case "$MODE" in prompt|--tables|--app) ;; *) die "Unknown option '$MODE'. Use no option, --tables or --app." ;; esac
[ -n "$HOST" ] || die "No server address. Put DEPLOY_HOST=<address> in .deploy.env beside package.json."
command -v psql >/dev/null 2>&1 || [ "$MODE" = "--app" ] || die "psql is not installed on this computer. Install it with: brew install libpq   (or use: bash script/db-view.sh --app)"

SSH="ssh -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=15 -i $KEY"

printf '==> Reading the database address from the server (never shown)\n'
REMOTE_URL="$($SSH -n "root@$HOST" "grep '^DATABASE_URL=' '$ENV_FILE' | head -1 | cut -d= -f2-" | tr -d '"' | tr -d "'")"
[ -n "$REMOTE_URL" ] || die "The database address was not found in $ENV_FILE on the server."

AUTH="${REMOTE_URL%%@*}"            # scheme://user:password
REST="${REMOTE_URL#*@}"             # host:port/db?...
HOSTPORT="${REST%%/*}"
DBPATH="${REST#*/}"; DBNAME="${DBPATH%%\?*}"
RHOST="${HOSTPORT%%:*}"; RPORT="${HOSTPORT#*:}"; [ "$RPORT" = "$HOSTPORT" ] && RPORT=5432
case "$RHOST" in localhost|127.0.0.1|::1) ;; *) die "The server's database is at $RHOST, not on the server itself, so a tunnel is not the way in." ;; esac
LOCAL_URL="${AUTH}@127.0.0.1:${LPORT}/${DBNAME}"

printf '==> Opening a private tunnel: this computer, port %s -> the server'"'"'s database\n' "$LPORT"
# -n: the tunnel must never read the keyboard. Without it, it and the prompt below would both be waiting on what you
# type, and the tunnel (running in the background) would be frozen by the terminal the moment it tried.
$SSH -n -N -L "${LPORT}:127.0.0.1:${RPORT}" "root@$HOST" &
TUNNEL=$!
trap 'kill $TUNNEL 2>/dev/null || true' EXIT
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$LPORT") 2>/dev/null; then exec 3>&-; break; fi
  sleep 1
done
(exec 3<>"/dev/tcp/127.0.0.1/$LPORT") 2>/dev/null || die "The tunnel did not come up. Is port $LPORT in use? Try: DEPLOY_VIEW_PORT=5435 bash script/db-view.sh"
exec 3>&- 2>/dev/null || true

# Refuse every change, and stop any one question after 30 seconds: this is the live database.
export PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=30000"
export PGAPPNAME="dealinsec-db-view"

if [ "$MODE" = "--tables" ]; then
  printf '==> Every table in PRODUCTION, biggest first (row counts are the database'"'"'s own estimate)\n\n'
  psql "$LOCAL_URL" -X -P pager=off -c "select relname as \"table\", n_live_tup as \"about how many rows\" from pg_stat_user_tables order by n_live_tup desc, relname"
  exit 0
fi

if [ "$MODE" = "--app" ]; then
  APP_URL="${LOCAL_URL}?options=-c%20default_transaction_read_only%3Don"
  if command -v pbcopy >/dev/null 2>&1; then
    printf '%s' "$APP_URL" | pbcopy
    printf '\n==> The address is on your clipboard (it contains the password, so paste it only into your database app).\n'
  else
    printf '\n==> No clipboard here. In your app use: host 127.0.0.1, port %s, database %s, and the user and password from %s on the server.\n' "$LPORT" "$DBNAME" "$ENV_FILE"
  fi
  printf '    In TablePlus: Create a new connection -> Import from URL -> paste -> Connect.\n'
  printf '    In DBeaver:   New connection -> PostgreSQL -> host 127.0.0.1, port %s, database %s (user and password are in the pasted address).\n' "$LPORT" "$DBNAME"
  printf '\n    LOOK, DO NOT EDIT: an app may be able to change live data.\n'
  printf '    The door stays open while this window is open. Press Ctrl+C here to close it.\n'
  wait $TUNNEL
  exit 0
fi

printf '==> Connected to PRODUCTION, read-only. Type a question and end it with ;   Leave with \\q\n'
printf '    \\dt                              every table\n'
printf '    \\d leads                         the columns of one table\n'
printf '    select * from leads limit 10;    the first 10 rows\n'
printf '    \\x                               show each row top to bottom (easier for wide tables); \\x again to switch back\n\n'
psql "$LOCAL_URL" -X
printf '\n==> Done. Tunnel closed.\n'
