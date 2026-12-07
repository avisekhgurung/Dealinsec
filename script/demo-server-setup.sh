#!/usr/bin/env bash
#
# One-time setup ON THE SERVER, as root, for the DEMO COPY of the archived client finder (demo.dealinsec.com).
# Safe to run again: every step checks what is already there and leaves it alone.
#
#     ssh root@<server> 'bash -s' < script/demo-server-setup.sh
#
# The demo copy lives beside the live site and shares nothing with it:
#   its own folder    /srv/dealinsec-demo            (the live site is /srv/dealinsec)
#   its own service   dealinsec-demo on port 5001    (the live site is dealinsec on 5000)
#   its own database  dealinsec_demo, own login      (it cannot read the live database's tables)
#   its own settings  /etc/dealinsec/demo.env        (root only, like the live one)
#   its own address   demo.dealinsec.com             (its own nginx file and its own certificate)
# What it touches that the live site also uses: nginx is RELOADED (not restarted), and only after `nginx -t` passes.
# The live site's files, service, database and settings file are never written. The settings file is only READ, to
# copy the AI and search keys named in COPY_KEYS, so the demo's agents can run; no key is ever printed.
# On a one-CPU server the live site must always win: the demo service gets a small CPU share and a memory ceiling.
set -euo pipefail

DOMAIN="demo.dealinsec.com"
APP="dealinsec-demo"
ROOT="/srv/$APP"
PORT=5001
ENVF="/etc/dealinsec/demo.env"
PROD_ENV="/etc/dealinsec/dealinsec.env"
DB="dealinsec_demo"
DBUSER="dealinsec_demo"
# AI and search keys only. Never payments (Razorpay, PayU), email (Resend), Google sign-in, file storage, the live
# session secret or the live database: the demo cannot take money, send mail or touch live data.
COPY_KEYS="DEEPSEEK_API_KEY DEEPSEEK_MODEL DEEPSEEK_URL TAVILY_API_KEY SERPER_API_KEY BRAVE_SEARCH_API_KEY GOOGLE_PLACES_API_KEY HUNTER_API_KEY OPPORTUNITY_SOURCES TZ"

say()  { printf '\n==> %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }
die()  { printf '\n!!  STOPPED: %s\n' "$*" >&2; exit 1; }
pg()   { runuser -u postgres -- psql -v ON_ERROR_STOP=1 -At "$@"; }

[ "$(id -u)" = "0" ] || die "Run this as root on the server."
[ -f "$PROD_ENV" ] || die "This does not look like the DealInSec server ($PROD_ENV is missing)."
[ "$ROOT" != "/srv/dealinsec" ] && [ "$PORT" != "5000" ] || die "The demo copy must not use the live site's folder or port."

# ── 1. folder ───────────────────────────────────────────────────────────────────────────────────────────────────
say "1/5  Folder"
install -d -o deploy -g deploy "$ROOT" "$ROOT/current"
note "$ROOT is there, owned by deploy"

# ── 2. database and settings ────────────────────────────────────────────────────────────────────────────────────
say "2/5  Database and settings"
if [ -f "$ENVF" ] && grep -q '^DATABASE_URL=' "$ENVF"; then
  note "settings file already there: kept as it is"
else
  PW="$(openssl rand -hex 24)"
  if [ "$(pg -c "select 1 from pg_roles where rolname='$DBUSER'")" = "1" ]; then
    pg -qc "alter role $DBUSER login password '$PW'"
  else
    pg -qc "create role $DBUSER login password '$PW'"
  fi
  [ "$(pg -c "select 1 from pg_database where datname='$DB'")" = "1" ] || pg -qc "create database $DB owner $DBUSER"
  umask 077
  {
    echo "# Demo copy of the archived client finder ($DOMAIN). Written by script/demo-server-setup.sh."
    echo "NODE_ENV=production"
    echo "PORT=$PORT"
    echo "DATABASE_URL=postgresql://$DBUSER:$PW@127.0.0.1:5432/$DB"
    echo "SESSION_SECRET=$(openssl rand -hex 32)"
    echo "APP_URL=https://$DOMAIN"
    echo "CANONICAL_HOST=$DOMAIN"
    echo "# Open only until the demo account exists; then true (server/signup-closed.ts)."
    echo "SIGNUP_CLOSED=false"
  } > "$ENVF"
  chmod 600 "$ENVF"; chown root:root "$ENVF"
  note "database $DB and its own login created; settings written to $ENVF (root only)"
fi
# The login works, and it is the demo database it reaches.
URL="$(grep -m1 '^DATABASE_URL=' "$ENVF" | cut -d= -f2-)"
[ "$(psql "$URL" -Atc 'select current_database()')" = "$DB" ] || die "The demo login could not reach the demo database."
note "the demo login reaches $DB ($(psql "$URL" -Atc "select count(*) from information_schema.tables where table_schema='public'") tables so far)"
# AI and search keys, by name, straight from one root-only file to the other.
copied=""; missing=""
for k in $COPY_KEYS; do
  if grep -q "^$k=" "$ENVF"; then copied="$copied $k"; continue; fi
  line="$(grep -m1 "^$k=" "$PROD_ENV" || true)"
  if [ -n "$line" ]; then printf '%s\n' "$line" >> "$ENVF"; copied="$copied $k"; else missing="$missing $k"; fi
done
note "keys in the demo settings (names only):${copied:- none}"
note "not set on the live site, so not copied:${missing:- none}"

# ── 3. service ──────────────────────────────────────────────────────────────────────────────────────────────────
say "3/5  Service"
cat > "/etc/systemd/system/$APP.service" <<UNIT
[Unit]
Description=DealInSec demo copy (archived client finder, $DOMAIN)
After=network.target postgresql.service

[Service]
User=deploy
WorkingDirectory=$ROOT/current
EnvironmentFile=$ENVF
ExecStart=/usr/bin/node dist/index.cjs
Restart=always
RestartSec=5
# One CPU, shared with the live site, which must always win: a fifth of its share, and a memory ceiling.
CPUWeight=20
Nice=10
MemoryMax=900M

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable "$APP" >/dev/null 2>&1
if [ -f "$ROOT/current/dist/index.cjs" ]; then systemctl restart "$APP"; note "service restarted"; else note "service defined; it starts when the first build is uploaded"; fi

# ── 4. address (needs the DNS record first) ─────────────────────────────────────────────────────────────────────
say "4/5  Web address"
MY_IP="$(ip -4 route get 1.1.1.1 | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}')"
DNS_IP="$(getent ahostsv4 "$DOMAIN" | awk '{print $1; exit}' || true)"
if [ -z "$DNS_IP" ]; then
  note "NOT DONE: $DOMAIN has no DNS record yet. Add an A record 'demo' -> $MY_IP (DNS only), then run this again."
  WEB=no
elif [ "$DNS_IP" != "$MY_IP" ]; then
  note "NOT DONE: $DOMAIN points at $DNS_IP, not this server ($MY_IP). In Cloudflare set it to 'DNS only' (grey cloud), then run this again."
  WEB=no
else
  SITEF="/etc/nginx/sites-available/$APP"
  if [ ! -f "$SITEF" ]; then
    cat > "$SITEF" <<NGINX
# Demo copy of the archived client finder. The live site is the file "dealinsec" beside this one.
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 25m;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade    \$http_upgrade;
        proxy_set_header Connection \$connection_upgrade;
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
NGINX
    ln -sf "$SITEF" "/etc/nginx/sites-enabled/$APP"
    if ! nginx -t >/dev/null 2>&1; then
      rm -f "/etc/nginx/sites-enabled/$APP" "$SITEF"
      die "nginx did not accept the demo's file, so it was removed again. nginx was NOT reloaded; the live site is untouched."
    fi
    systemctl reload nginx
    note "nginx knows $DOMAIN (reloaded after its own check passed)"
  else
    note "nginx file already there: kept as it is"
  fi
  if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    note "certificate already there"
  else
    certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect >/dev/null 2>&1 \
      || die "The certificate could not be issued (certbot). The address answers on http only for now; run this again in a few minutes."
    nginx -t >/dev/null 2>&1 && systemctl reload nginx
    note "HTTPS certificate issued for $DOMAIN; http redirects to https"
  fi
  WEB=yes
fi

# ── 5. summary ──────────────────────────────────────────────────────────────────────────────────────────────────
say "5/5  Where things stand"
note "folder:   $ROOT"
note "service:  $APP ($(systemctl is-active "$APP" 2>/dev/null || true)), port $PORT"
note "database: $DB"
note "address:  https://$DOMAIN ($([ "$WEB" = yes ] && echo ready || echo 'waiting for DNS'))"
note "live site: $(systemctl is-active dealinsec), nginx $(systemctl is-active nginx)"
