# Moving DealInSec to Singapore

**Why Singapore and not India:** neither Render nor Neon has an Indian region. Render offers Oregon, Ohio,
Virginia, Frankfurt and Singapore; Neon's nearest is `ap-southeast-1` (Singapore). India to Singapore is roughly
50–70 ms, against 230–250 ms to Oregon.

**Why both must move together:** a request makes several database queries, so the app-to-database hop is paid
several times per page. Today the app is in Render's default Oregon and the database is in Neon `us-east-2`
(Ohio) — every query crosses the United States. App and database in one region takes that hop to 1–2 ms. An app
in Mumbai talking to a database in Singapore would be *worse* than both in Singapore.

Region is fixed at creation on both platforms, so this is "create new, point the domain, delete old" — not a
setting to flip.

## Before anything: the site is suspended

`www.dealinsec.com` returns 503 with `x-render-routing: suspend-by-user`, and the Render subdomain is blocked.
Resolve that in the Render dashboard first (manual suspend, or billing) — otherwise a new service may be
suspended for the same reason. Nothing is serving today, which is why this is a good moment to migrate: there
are no live writes to lose.

## Done already (verified)

- Production dumped: 61 tables, 3,461 rows, 15 MB → a 484 KB custom-format dump.
- Dump restored into a throwaway PostgreSQL 18 cluster, then compared table by table: **exact row counts
  identical, zero differences**.
- The production bundle booted against that restored copy: every schema gate passed
  (money/locale, audience, engagement) and `/api/health` returned 200.
- `render.yaml` now pins both services to `region: singapore` and declares the background worker.

The dump lives at
`/private/tmp/claude-501/-Users-avisekhgurung-Downloads-Dealinsec/8294b8a9-245c-40f5-bbc3-2f783df754df/scratchpad/dealinsec-prod.dump`.
It holds real customer data and the session scratchpad is temporary — copy it somewhere safe if you want to keep
it. **Never commit it: this repository is public.**

## Step 1 — Neon (you)

Create a **new project** in region **AWS Singapore (`ap-southeast-1`)**, PostgreSQL 18 to match the current
18.6 server. Then add its pooled connection string to `.env` as a *new* key, leaving `DATABASE_URL` alone:

```
DATABASE_URL_SG=postgresql://...ap-southeast-1.aws.neon.tech/neondb?sslmode=require
```

Putting it in `.env` means the value never has to be pasted into chat.

## Step 2 — restore and verify (me)

Say the word once `DATABASE_URL_SG` is set and I will restore the dump into it, re-run the table-by-table row
comparison against production, and boot the production bundle against it to confirm the schema gates pass.

## Step 3 — Render (you)

1. Create a **new Web Service** in region **Singapore** from this repository (the blueprint now sets it).
2. Copy every environment variable from the old service, with `DATABASE_URL` set to the new Singapore string.
   Mind the ones that must *not* be set: `PRO_MONTHLY_PRICE` and `PRO_TRIAL_ENABLED`.
3. Set `OPPORTUNITY_SOURCES=hn` if you want the Hacker News demand scan live (phase 3B ships dark without it).
4. **Leave `BACKGROUND_WORKER` unset and do not create the worker service yet.** One Starter instance does not
   sleep, so it runs the durable jobs itself (`backgroundWorkIsElsewhere` in `server/workflow/runner.ts` is false
   when the variable is absent). That halves the bill. When background work outgrows it, uncomment the worker in
   `render.yaml` and set `BACKGROUND_WORKER=external` on **both** — setting it on the web service alone leaves
   jobs recorded and never run.
5. Confirm the health check at `/api/health` goes green before sending traffic.

## What this costs

| Setup | Monthly | India latency | Who operates it |
|---|---|---|---|
| **One Render Starter (Singapore) + Neon free** | **~$7 (₹620)** | 50–70 ms | Render and Neon |
| Render web + separate worker + Neon free | ~$14 (₹1,250) | 50–70 ms | Render and Neon |
| One 2 GB VPS in Mumbai, Postgres on the same box | ~$5–7 (₹450–620) | 10–25 ms | you |
| Fly.io Mumbai: app machine + self-run Postgres machine | ~$7–10 | 10–25 ms | mostly you |
| Oracle Cloud Always Free | ₹0 | 10–25 ms | you, and see below |

The database is 15 MB against Neon's 0.5 GB free allowance, so Postgres can stay free and managed. Render's own
free tier is not an option: it sleeps, which breaks sessions, streaming and background jobs.

### Render usage limits to respect (from Render's docs, Nov 2026)

| Limit | Hobby | Pro | Scale |
|---|---|---|---|
| Included outbound bandwidth | **5 GB/mo** | 25 GB/mo | 1 TB/mo |
| Pipeline (build) minutes | 500/mo | 1,000/mo | 5,000/mo |

- Bandwidth overage is **$0.15/GB** over the public internet, and unused bandwidth does not roll over. With a
  payment method on file Render bills the overage; **without one it spins down the workspace's services until the
  start of the next month.**
- **5 GB is small**, so let Cloudflare absorb it: cache `/assets/*` hard at the edge. The bundle filenames are
  content-hashed (`index-<hash>.js`), so a long `Cache-Control` is safe and keeps asset downloads off the origin's
  allowance entirely.
- Free instances are 0.1 CPU / 512 MB, spin down after 15 minutes idle, and draw on **750 free instance-hours per
  workspace per calendar month**; exhaust them and Render suspends the free web services until next month. One
  always-on free service alone consumes about 720 hours, so two free services cannot both run a full month.
- Running out of pipeline minutes stops builds but leaves running services serving their existing artifacts.
- Legacy **Starter** is 0.5 CPU / 512 MB (plan ID `0.5c-512mb`). Builds run on the pipeline tier (2 CPU / 8 GB),
  not on the instance, so 512 MB only has to run the app — but if the in-process background worker makes it tight,
  the next step up is 1 CPU / 2 GB. Render's docs don't carry prices; confirm on the pricing page.
- **Never put this database on Render's free Postgres:** 1 GB, no backups of any kind, expires 30 days after
  creation and is deleted 14 days later. Neon is the right home for it.

Oracle's Always Free ARM box looks unbeatable and is the one to avoid for production: free A1 capacity in Mumbai
and Hyderabad is frequently unavailable, the 2026 allocation appears to have been cut, and idle instances are
reclaimed — the published threshold is under 20% CPU, network and memory over seven days, which is exactly what a
low-traffic DealInSec looks like. Fine for experiments, wrong for the thing that takes payments.

## Step 4 — domain (you)

Point `www` at the new service in Cloudflare and let Render issue the certificate. Cloudflare is already in front
and terminating at its Mumbai edge, so the CDN side needs no change.

## Step 5 — after cutover (me, on your word)

Unauthenticated smoke tests, latency measured from this machine before and after, plus the 3A and 3B production
checks that are still outstanding.

## Rollback

The old Neon project and the old Render service stay untouched until you delete them. To roll back, point
`DATABASE_URL` at the old project and the domain at the old service. Keep both for a few days, then delete the
old ones to stop paying twice.
