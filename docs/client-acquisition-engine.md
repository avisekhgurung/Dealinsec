# Client acquisition & Social Intent engine — audit and build report

10 November 2026. Covers the "Ultimate AI Client Acquisition & Social Intelligence Engine" brief: what the codebase
already had, what was built against each of its 11 phases, what was deliberately not built and why, what it costs,
and what has to happen before any of it reaches production.

**Nothing here is committed or deployed.** Two database migrations must run before the code is pushed (§7).

---

## 1. The short version

| Phase | Brief | State |
|---|---|---|
| 1 | Architecture audit | Done — this document (§2–§4) |
| 2 | Bulk company discovery | **Built**: bulk list mode, its own allowance |
| 3 | Social Intent MVP | **Built**: Hacker News (live-tested), public web discussions, Reddit adapter (off until Reddit approves) |
| 4 | AI intent intelligence | **Built** as rules, not a model: classification, extraction, 0–100 score |
| 5 | Deep research engine | Mostly existed. **Built** the missing part: looking outside a company's own website |
| 6 | Social Intent dashboard | **Built**: scan, saved searches, opportunity cards, score breakdown, add-by-link |
| 7 | Decision-maker discovery | Already existed (Hunter / Apollo adapters). Needs a provider key, nothing else |
| 8 | MCP architecture | **Built**: a local, read-only MCP server over the existing tool registry |
| 9 | Mika outreach from research | Existed. **Built** the link: a saved post becomes evidence a draft can cite |
| 10 | Outreach campaigns | **Not built.** Blocked by decisions that are yours (§5) |
| 11 | Production optimisation | Done per feature: budgets, allowances, tests, kill switches. Deployment is §7 |

Three things in the brief cannot be built by anyone, and are shown honestly instead of faked (§5):
**LinkedIn, Facebook and Instagram cannot be searched through any authorised route.**

---

## 2. What was already there (the audit)

The brief assumes a thinner product than the one that exists. Roughly 70% of it was already built.

**Stack.** Express + Vite + React + Drizzle on PostgreSQL (62 tables). Not Next.js, and no Redis/BullMQ — background
work is a durable job runner on Postgres itself (`server/workflow/runner.ts`: claim with a lease, checkpoint per
step, resume after a crash). Adding Redis would add a service to pay for and operate, for nothing this runner
doesn't already do. It was not added.

**Client Radar** (`server/outbound`). A seven-stage pipeline — search → rank → verify → enrich → research → score →
finalize — durable, fenced, budgeted and resumable. Search providers behind one interface (Tavily, LangSearch, Brave,
Serper). Google Places for local businesses, with Google's storage terms enforced in code. Deduplication by
registrable domain, CSV/XLSX export, a workspace table with filters.

**Evidence model.** `prospect_findings`: kind (fact, signal, decision_maker, opportunity) × status (confirmed,
inferred, unknown, conflicting), each with a source URL, a quote, an observed date and a confidence. "Ready" is a
rule over that evidence, not a model's opinion. The brief's CompanyResearch, ResearchFinding, PainPoint,
BusinessOpportunity, CompanySignal, DecisionMaker and ResearchEvidence tables would all duplicate this one table.
They were not created: forking 1,600+ live rows across seven tables would be a migration with no upside.

**Agents.** Nibo, Mika and Zee (`server/ai-league`) run on a tool registry (`server/agent/tools`) in which every tool
declares a risk class and its own permission check, and every change is previewed and approved by the person.

**Outreach.** Drafts with strategy variants and scorecards, an approval step, a follow-up outbox, Gmail and WhatsApp
Cloud API integrations, suppression lists, reply sync. Sending is switched off by your own standing decision.

**Money controls.** Per-plan allowances over a rolling 30 days, a per-workspace spend ceiling ($1.50), a platform-wide
daily cap on web searches (30/day, sized to stay inside Tavily's 1,000 free credits a month), and per-task daily
model caps. Every billed call is reserved before it is made and settled after.

**Real gaps found** — these are what got built:

1. No bulk mode: every search researched every company it kept, so volume cost model money.
2. Demand discovery covered one source (Hacker News), surfaced only as a read-only list inside a run.
3. No way to classify or score a public post.
4. Research never looked outside a company's own website.
5. A social post could not become evidence a draft would use.
6. No MCP surface.

---

## 3. What was built

### Phase 2 — Bulk list mode

A second kind of search that stops after `verify`, the last step that makes no model call.

```
deep   search → rank → verify → enrich → research → score      model money
list   search → rank → verify → done                           no model calls
```

- Up to 50 companies (verify budget 120) against 10 for a deep search. The 10-company cap exists to limit research
  cost, which a sweep never incurs.
- Its own allowance, `monthlyLists`: Free 3, Pro 30. Counted apart from the 10 deep searches, under the same
  per-workspace lock, so concurrent starts can't slip past either.
- A sweep holds none of the researched-prospects allowance.
- Each company can be researched later, one at a time (`researchProspect` already enriched on demand).
- New state **"Not researched yet"** replaces "Insufficient evidence" for a company nobody has looked at — the old
  label was a verdict on a company we had not read.

**Honest ceiling:** expect tens per sweep, not hundreds. Your own October benchmark measured about 28 usable
candidates per run on Tavily. The search index is the limit, not the code.

Files: `shared/schema.ts` (`prospect_runs.mode`), `shared/outbound-plans.ts`, `server/outbound/{pipeline,service,store,usage,limits}.ts`,
`client/src/pages/outbound.tsx`. Migration: `script/migrate-run-mode.ts`.

Also fixed on the way: Client Radar's Google Maps lookup now runs only as a **fallback** (when the web search came up
short and a city is named), and a bug where a mid-run checkpoint wiped its "done" marker and made a run pay for the
lookup once per query.

### Phases 3, 4, 6 — Social Intent

`Client Radar → Social Intent`. People publicly asking for the kind of work the workspace sells.

**Sources** (`server/discovery`), behind one interface, each existing only when it can honestly work:

| Source | Route | State |
|---|---|---|
| Hacker News | Official public Algolia API | **On. Live-tested** |
| Public web discussions | Tavily, restricted to forum domains, last month | On when `TAVILY_API_KEY` is set. Tested against a fake only — a real run spends search credits |
| Reddit | Official Data API, app-only OAuth | **Off.** Adapter built and tested against a fake. See §5 |
| LinkedIn / Facebook / Instagram / X | — | Cannot be searched. Paste a post's link and text instead |

**Classification and scoring are rules, not a model** (`shared/social-intent.ts`). This is a cost decision as much as a
correctness one: a scan reads dozens of posts, and a model call per post would cost more than the plan earns.

- Intent: wants to hire · asking for a recommendation · looking for a partner · describes a problem · general
  discussion (dropped) · **offering their own services** (a competitor — dropped; half of r/forhire is this).
- Extraction: budget as written, urgency as written, whether they speak for a business.
- Score, the brief's weights exactly: explicit intent 25, clear requirements 20, recency 15, budget 15, relevance 15,
  business context 10. Every component carries its reason. **Unknown is not zero**: a post that names no budget has an
  unknown budget, earns no points for it, and is not treated as a post that said "no budget".

**What a real scan found.** Three live runs against Hacker News improved the rules each time:

1. An iOS contract was kept as "web development" because both said "develop…". → A service now has to be named in
   full (allowing for endings), not share one word.
2. The same post was kept as "design" because, far down, it listed "designers" among its customers. → Relevance is
   now position-aware: full points only when the service is in the ask itself, fewer when merely mentioned.
3. A real 4–5 month React contract at $3–4k/month was then dropped for "React development", because the post says
   "engineer". → Developer, engineer and programmer are one family.

The good finds were real: that React contract, and a part-time contract at $55–75/hr.

**What is stored**, and what is not. A title, a 280-character excerpt, the link, the platform's own date, and the
analysis. Never the whole post, never the author. Unacted opportunities are deleted after 60 days; saved and contacted
ones are the person's records and stay. Any opportunity can be removed for good, which is also how a deletion
request is honoured.

**Dashboard.** Counts (open, new, high-intent, saved); a scan form that starts from the saved ideal client's
services; source switches that show plainly which are connected; saved searches (save, pause, resume, duplicate,
delete, run, schedule); opportunity cards with the score breakdown one click away; view the post, save to Leads, mark
contacted, ignore, remove.

**Allowance.** `monthlySocialScans`: Free 3, Pro 30. A scan no source answered is not counted. The web-discussion
source spends from the same daily search cap and spend ceiling as Client Radar, because it is the same money.

**Scheduled scans** exist but are off (`SOCIAL_SCHEDULE_ENABLED`). When on, they use free sources only — an
unattended scan must never spend from a search cap every workspace shares — and the claim moves the next run forward
in the same statement that picks the search, so a crash or two workers can't run one search twice.

Files: `shared/social-intent.ts`, `shared/opportunity-sources.ts`, `server/discovery/{reddit,web-discussions,provider}.ts`,
`server/social/{service,store,schedule,routes}.ts`, `client/src/components/outbound/social-intent.tsx`.
Migration: `script/migrate-social-intent.ts` (three tables).

### Phase 5 — Looking outside a company's website

Everything Client Radar knew about a company came from that company's own site, which is why it could be called
confirmed. `POST /api/outbound/prospects/:id/outside` adds the other kind: one web search for what other sites say
(funding, hiring, a launch, a partnership, an expansion, a leadership change).

- **On demand only**, one company at a time, never part of a run. It is a billed search and most small companies
  have nothing written about them.
- No model. A result is kept only when it **names the company** and reads like a business event. Dropping results
  that don't name the company is the guard against the classic failure of this kind of research: someone else's news.
- Stored as its own kind of finding (`outside`) that nothing else reads. It cannot make a prospect "Ready", give it
  timing, change its score, or reach a drafted message. `server/outbound/outside.test.ts` proves that against the
  real readiness rules rather than asserting it in a comment.
- Shown in the brief in its own section, "Around the web · not verified".

Not built from the brief's Stage 3–4: nothing new was needed. Pain points and opportunities are already extracted
by the research step, stored as inferred, and kept apart from confirmed facts.

### Phase 8 — MCP server

`script/mcp-server.ts`, on the official SDK, as a thin adapter over the existing tool registry (`server/mcp/tools.ts`).

- **Read-only.** 33 tools: every `READ_ONLY` tool the in-app agent has, plus three for Social Intent. Verified with
  the SDK's own client: a write asked for by name is refused as unknown.
- **Local, not hosted.** stdio only — no port, no token. It acts as one named workspace member with that member's
  role. Whoever can run it already holds the database URL, so it grants nothing new.
- Arguments validated, permission checked per call, 30 calls a minute, 60-second timeout, results capped, one audit
  line per call (tool, outcome, duration — never arguments).

Why read-only: in the app every change the agent makes is previewed and waits for approval. An MCP client has no
such screen, so a write there would be a write nobody approved. Nibo and Mika do not use MCP — they reach the same
tools in-process, with approvals — which is also why the brief's own rule ("do not use MCP unnecessarily") applies.

### Phase 9 — From a post to a message

Saving an opportunity to Leads attaches the post as the lead's evidence: a **confirmed** claim that they asked (the
post's words, its link) and an **inferred** one for what they likely need. A LinkedIn or X draft can then be written
from it straight away.

This was broken in the first version and caught before it shipped: drafts are written only from claims filed under
specific field names, and the first version used names the draft never reads. The message would have said nothing
about the post. It is now guarded by a test that runs the real draft rule over what a saved post leaves behind.

---

## 4. Costs

Measured on production (October 2026) or computed from the provider tables; cash, not list price.

| What | Cost | Notes |
|---|---|---|
| Deep search | $0.073 average, $0.235 at the 90th percentile | Model calls. Unchanged |
| Bulk list sweep | ~$0 | No model calls; searches inside Tavily's free 1,000/month |
| Social scan, Hacker News | $0 | Free official API |
| Social scan, web discussions | $0 inside the free tier; $0.016 list price | Up to 2 Tavily searches |
| Social scan, Reddit | Unknown | Reddit's commercial pricing is negotiated, not published |
| Classification and scoring | $0 | Rules |
| Outside research | $0 inside the free tier; $0.008 list price | One search per click |
| MCP read tools | $0, except tools that call a model | Bounded by the existing daily model caps |

**The limit that will bind first is the platform's 30 web searches a day**, shared by every workspace and now by three
features (deep searches, list sweeps, web-discussion scans). One deep search plans 8. Past a handful of active users
that cap is the product's real ceiling, and raising it means paying Tavily. That is the decision to watch.

At Pro's ₹199 (about $2.40): 10 deep searches average $0.73. The new features add almost nothing in cash. They add
load on the shared search cap.

---

## 5. Not built, and why

**LinkedIn, Facebook, Instagram, X — cannot be searched.** LinkedIn has no API for searching public posts or groups.
Meta retired the Groups API. Instagram's Graph API covers accounts you manage, not other people's posts. X's post
search is a paid enterprise API. Scraping any of them breaks their terms and is what the brief itself rules out. The
page says so, and offers the one authorised route: paste a post's link and its text. Nothing is fetched from the link.

**Reddit — built, switched off, and may stay off.** Reddit now approves API apps by hand (its Responsible Builder
Policy, November 2025) and its Data API Terms require a separate written agreement for commercial use, with no
published price. The adapter uses only the official OAuth API and exists only when both keys are set. *You* have to
apply to Reddit; setting the keys before approval would put the product in breach. The sources I found on Reddit's
current terms are mostly third-party, so confirm them on Reddit's own pages before applying. The adapter has never
called the real service.

**Phase 10, bulk campaigns — not built.** Three reasons, all yours to resolve:
1. Sending is off (`GMAIL_SENDING_ENABLED`) pending the footer and consent decisions in `DECISIONS_CONSENT_BILLING.md`.
2. The send allowance is 10 a month. A campaign engine on top of 10 sends is a screen with nothing behind it.
3. Bulk cold email from a personal Gmail risks the `dealinsec.com` sending reputation, and "do not indiscriminately
   send to scraped or unverified addresses" is the brief's own rule.
What a campaign needs already exists: drafts, approval, a follow-up outbox, suppression, reply sync. The missing part
is a decision, not code.

**A hosted MCP endpoint.** Needs per-user API tokens, revocation, and an approval flow for writes. That is a new
public attack surface on a public repository; it should be its own piece of work with its own review.

**New tables for research.** Covered in §2: `prospect_findings` already is that model.

**Redis / BullMQ.** Covered in §2.

**An LLM classifier for posts.** Rules were chosen on cost. If rule precision proves too low on real data, the right
next step is a model pass over only the top-scoring posts, not over every post.

---

## 6. What has not been verified

Stated plainly, because "tests pass" is not the same as "works in production":

- **No paid search was run.** The web-discussion source, outside research and a bulk list sweep are proven by unit
  tests, real-Postgres tests and the browser — not by a real Tavily call. One real run of each should be watched.
- **Reddit has never been called.** Fake API only.
- **Scheduled scans have never run** on a real always-on process.
- **Rule precision is measured on three Hacker News scans**, a small and unusual sample. Expect to tune it on real use.
- **The real-model agent evaluation was not re-run** (it spends model money). The mocked evaluation suite passes.
- One test fails, and did before this work: `outbound-tools.test.ts` pins a date in its fixtures but the tool reads
  the real clock, so its 5 October fixture has aged out of a 30-day band. The fix is an injectable clock.

Verified: `tsc` clean; 3,068 tests pass; production build succeeds; Social Intent, the depth picker, the outside
section and the MCP server each exercised live against a local database.

---

## 7. Before this reaches production

**Order matters. Migrate first, then push** — both migrations are additive and safe to run against the old code.

```bash
npx tsx --env-file=.env script/migrate-run-mode.ts
```

```bash
npx tsx --env-file=.env script/migrate-social-intent.ts
```

1. Both migrations, on the production database. Each prints what it found.
   - **The first is mandatory.** The new code names `prospect_runs.mode` in every read and write of that table, so
     without the column the whole of Client Radar fails, not just list mode. The reverse is safe: the old code never
     names the column, so migrating first breaks nothing.
   - Without the second, Social Intent answers "not set up" and nothing else is affected.
   - If production moves to the VPS from a dump taken before these ran, run both again there. They are idempotent.
2. Push. Social Intent appears with Hacker News on. Web discussions come on by themselves if `TAVILY_API_KEY` is set;
   set `SOCIAL_SOURCES=hn` to hold that back until you have watched a scan.
3. Watch one real list sweep and one real web-discussion scan.

**A dependency changed.** `@modelcontextprotocol/sdk` was added as a dev dependency (not in the production bundle —
checked). Installing it moved two transitive production packages by a patch version: `proxy-addr` 2.0.7 → 2.0.8 and
`side-channel` 1.1.0 → 1.1.1. Express is unchanged at 4.21.2. Low risk, and the full suite passes on them, but they
are in `package-lock.json` and will be what production installs.

New environment variables are documented in `deploy/dealinsec.env.template`. All are optional and default to off.

Rollback: `ALTER TABLE prospect_runs DROP COLUMN IF EXISTS mode;` and
`DROP TABLE IF EXISTS social_opportunities, social_scans, social_profiles;`
