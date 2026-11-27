#!/usr/bin/env bash
# Sets up an EMPTY database for the archived client-finder copy (branch archive/client-finder, shared/flags.ts
# ARCHIVE_COPY). Run once, by hand, from this branch's folder:
#
#   bash script/archive-db-setup.sh            (it asks for the connection string, hidden)
#
# Use the database's DIRECT (unpooled) connection string. What it does:
#   1. Refuses unless the database has no tables at all, so it can never touch production or any database in use.
#   2. Creates every table from shared/schema.ts (drizzle-kit push), with no other environment: no .env is read, so
#      DATABASE_URL_UNPOOLED from somewhere else can't redirect it (drizzle.config.ts prefers that variable).
#   3. Writes the two rows a fresh database needs and the migrate scripts would otherwise add:
#        - the money ledger key the server's boot gate checks (an empty database has no whole-rupee amounts to
#          convert, and schema.ts already has the minor-unit columns, so the conversion itself has nothing to do);
#        - the top-up lineup from script/migrate-pack-lineup.ts (5 searches ₹299, 25 drafts ₹199).
set -euo pipefail

URL="${1:-}"
if [[ -z "$URL" ]]; then
  # Asked for here rather than typed on the command line, so the password stays out of shell history and chat.
  read -rsp "Paste the database's direct connection string (it won't show), then press Enter: " URL
  echo
fi
if [[ "$URL" != postgres* ]]; then
  echo "That doesn't look like a postgresql:// connection string." >&2
  exit 1
fi
command -v psql >/dev/null || { echo "psql is needed (brew install libpq, or postgresql)" >&2; exit 1; }

TABLES=$(psql "$URL" -Atc "select count(*) from information_schema.tables where table_schema = 'public'")
if [[ "$TABLES" != "0" ]]; then
  echo "REFUSING: this database already has $TABLES table(s). Use a brand-new, empty database." >&2
  exit 1
fi
echo "1/3  Empty database confirmed."

env -i PATH="$PATH" HOME="$HOME" DATABASE_URL="$URL" npx drizzle-kit push --force
echo "2/3  Tables created: $(psql "$URL" -Atc "select count(*) from information_schema.tables where table_schema = 'public'")"

psql "$URL" -v ON_ERROR_STOP=1 -q <<'SQL'
INSERT INTO app_migrations (key) VALUES ('2026_09_money_minor_units') ON CONFLICT (key) DO NOTHING;
INSERT INTO credit_packs (kind, units, price_rupees, sort_order, active)
SELECT v.kind, v.units, v.price, 1, true
FROM (VALUES ('search', 5, 299), ('draft', 25, 199)) AS v(kind, units, price)
WHERE NOT EXISTS (SELECT 1 FROM credit_packs);
SQL
echo "3/3  Seeded: $(psql "$URL" -Atc "select count(*) from app_migrations") ledger key, $(psql "$URL" -Atc "select count(*) from credit_packs") top-up packs."
echo "Done. Put this same connection string in the host's DATABASE_URL."
