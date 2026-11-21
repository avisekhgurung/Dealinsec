# Audit: DealInSec against the AI Prospecting & Opportunity Intelligence spec

Read before any code is written, as the spec asks. Every number here is measured from the codebase or from the
production database (restored locally), not estimated.

**Headline:** roughly 70% of this specification already exists and is running in production, with 283 prospects
and 1,683 evidence findings behind it. The spec reads as a greenfield brief; it is not. The genuine gaps are
narrower, more specific, and in a different order of value than the spec's own phase list.

---

## 1. Current architecture

Express + Vite/React + Drizzle + PostgreSQL, one deployable process, multi-tenant by `organization_id`.

| Subsystem | Files | Lines | What it is |
|---|---:|---:|---|
| `server/tools/` | 17 | 7,209 | the agent's tool surface |
| `server/agent/` | 44 | 6,194 | V2 agent, eval harness |
| `server/mail/` | 32 | 5,470 | Gmail integration, sync, send jobs |
| **`server/outbound/`** | **21** | **3,748** | **the prospecting engine** |
| `server/copilot/` | 12 | 3,045 | dashboard insights |
| `server/ai-league/` | 16 | 2,489 | Nibo, Mika, Zee |
| `server/sales/` | 10 | 1,928 | outreach drafting, follow-ups |
| `server/channels/` | 8 | 1,557 | WhatsApp, LinkedIn/X drafts |
| `server/discovery/` | 9 | 417 | search providers |

Cross-cutting facts that constrain any new work:

- **Durable jobs.** Long work is Postgres rows held by a lease and checkpointed (`server/workflow/runner.ts`), so
  a deploy or restart resumes rather than repeats. `BACKGROUND_WORKER` unset means the web process runs them.
- **Fail-closed schema gates.** The server refuses to serve against an unmigrated database. It never migrates on
  boot, with one deliberate additive exception.
- **Spend ceilings already exist**: per-task, per-workspace ($1.50) and global daily caps, enforced before a call.
- **Cost accounting already exists**: every model call lands in `llm_calls`, every paid API call in
  `provider_calls`, both with `cost_micro_usd`. This is why section 8 below is measured rather than guessed.

---

## 2. The existing Client Radar workflow

`server/outbound/pipeline.ts` (756 lines). A run is a durable, budgeted, resumable state machine:

```
search → rank → verify → enrich → research → score → finalize
   └── opportunityScan (Phase 3B: Hacker News demand posts, gated by OPPORTUNITY_SOURCES)
```

| Step | What it does |
|---|---|
| **search** | Runs a query plan across configured providers. Candidates collected and **deduplicated by registrable domain**; junk filtered (`junkReason`); relevance scored. |
| **rank** | `preRank` + relevance; below `MIN_RELEVANCE` is rejected with a reason. Already-leads skipped. |
| **verify** | Fetches the site and confirms the company is who the result claimed (`checkSite`: title, text or domain identity). |
| **enrich** | Reads the homepage + 2 linked pages, extracts structured company facts with a model, stores each with its source URL and a supporting quote. |
| **research** | Reads homepage + up to 4 more pages (sitemap fallback), extracts dated signals, pain points, opportunities and named people. |
| **score** | Classifies into `ready` / `qualified` / `insufficient_evidence` / `not_a_fit`, with the missing items named. |

Budgets are per run (`runBudget(quantity)` → queries, resultsPerQuery, verify, enrich, research, llmCalls).
Failures retry to `MAX_ATTEMPTS`, then record a specific error code. Every step writes under a fence, so two
workers cannot both advance one run.

**The evidence model is the system's most valuable asset**, and the spec asks for it as though it were new:

`prospect_findings` — `kind` × `status`, plus `source_url`, `source_type`, `quote`, `observed_at`, `confidence`,
`content_hash`, `supporting_ids`, `meta`, `batch`, `retrieved_at`.

Real production distribution:

```
fact           / confirmed  1045      opportunity  184     services        145
opportunity    / inferred    184      pain_point   146     description     145
signal         / confirmed   179      industry     121     target_customers 136
fact           / inferred    159      location     103     CONTENT_ACTIVITY 60
decision_maker / confirmed   116      HIRING        25     business_email   49
```

So **pain points (146) and opportunities (184) already exist as first-class, sourced findings.**

Also already built, and directly matching spec requirements:

- **12 signal types**: `HIRING, NEW_SERVICE, EXPANSION, NEW_LOCATION, NEW_LEADERSHIP, FUNDING, NEW_CASE_STUDY,
  TECH_CHANGE, CONTENT_ACTIVITY, GROWTH_SIGNAL, PARTNERSHIP, OTHER`.
- **Fact vs inference separation** — the spec's "never present a hypothesis as an established problem" is
  `FindingStatus = confirmed | inferred | unknown | conflicting`, enforced in the prompts and the scorer.
- **Evidence dating with precision** (`day | month | year`) and freshness bands (`Last 30 days`, `Last 3 months`,
  `Last 12 months`, `Over a year old`, `Undated`), plus `timingOf` (strong / context / stale / undated).
- **"Missing information must not be interpreted as poor fit"** is already an invariant: silence never lowers a
  score, and `readiness()` names what is missing instead.

---

## 3. Nibo and Mika today

**Nibo** (`server/ai-league/tasks/nibo.ts`) — does not have its own research engine. It parses a request into an
ICP, starts the *same* Client Radar run the `/outbound` page starts, parks until the durable job finishes, then
saves the qualified companies to Leads, de-duplicated on domain. `nibo.campaign` (`tasks/campaign.ts`) is the
scheduled/overnight variant.

**Mika** (`server/ai-league/tasks/mika.ts`) — calls `draftOutreach` in `server/sales/outreach.ts`. That service is
the gate: verified facts only, do-not-contact list, one unsent message per lead, an address on record, the plan's
draft allowance. **Mika sends nothing.** Drafts wait for the person to read, edit, approve and send.

This is exactly the agent architecture the spec asks for in section 7 — agents call validated application
services, they do not touch records directly.

---

## 4. Search and research integrations

| Provider | File | Status |
|---|---|---|
| Tavily | `discovery/tavily.ts` | **in use** — 72 paid searches |
| Brave | `discovery/brave.ts` | implemented |
| Serper | `discovery/serper.ts` | implemented |
| LangSearch | `discovery/langsearch.ts` | implemented |
| Google Places | `discovery/google-places.ts` | live (local mode; listings never stored, only place IDs) |
| Hacker News | `discovery/hn.ts` | Phase 3B, **dark** (`OPPORTUNITY_SOURCES` unset) |
| **Hunter.io** | `outbound/providers.ts` | **interface built, no API key** — `emailStatus: verified / accept_all / invalid / unknown` |
| DeepSeek Flash | `server/llm/` | all model work |
| Gmail | `server/mail/` | full read/sync; **sending off** (`GMAIL_SENDING_ENABLED` unset, by decision) |

---

## 5. Relevant schema

```
prospects          283   domain name website status reject_reason sources profile fit score
                         angle ready content_hash verified_at researched_at lead_id
prospect_findings 1683   kind type value status source_url source_type quote content_hash
                         observed_at confidence supporting_ids meta batch retrieved_at
prospect_runs       12   prospect_run_items 306
leads               11   lead_claims 183   lead_events 252   lead_messages 11   lead_research 0
outreach_events     20   outreach_followups 6   outreach_suppressions 2
mail_send_jobs       6   (status: sending | sent | uncertain | failed | blocked, body-hash idempotent)
llm_calls          258   provider_calls 74
knowledge_*          0   (RAG built, unused)
```

Note `lead_research = 0`: the research table on the Leads side is unused — all evidence lives on `prospects`.
Worth resolving before adding a parallel `ResearchReport` model, or you will have three homes for one concept.

---

## 6. What is actually missing

Ordered by value, not by the spec's phase numbering.

### 6.1 External business intelligence does not exist — the single biggest gap

The spec's **Stage 2** asks for per-company searches for funding, hiring, partnerships, launches, leadership
changes and complaints, each with a source URL and date.

**Today, research reads only the company's own website.** `searchProviders` is called in `searchStep` (discovery)
and nowhere else. Nothing searches the web *about* a specific company.

This is why your signal mix is thin: `CONTENT_ACTIVITY 60` and `HIRING 25` — the things a company says on its own
pages. Funding rounds, partnerships and leadership changes are almost entirely invisible, because a company's own
homepage rarely states them in a dated, extractable form.

Everything downstream is capped by this. Pain points inferred only from a company's marketing copy will always be
weaker than pain points backed by a dated external event.

### 6.2 Website crawling is shallow

Enrichment reads **3 pages**; research reads **up to 5** (`pickResearchLinks`, sitemap fallback). The spec names
eleven page types — pricing, case studies, portfolio, careers, blog. Cheap to widen, improves every stage below.

### 6.3 No campaign engine

Missing entirely: campaigns, segmentation, templates, sequences, bounce tracking, unsubscribe management,
per-campaign analytics.

Already present, and reusable: `lead_messages` (draft → variant → approved), `outreach_events`,
`outreach_followups` (durable outbox), `outreach_suppressions`, `mail_send_jobs` (body-hash idempotent).

So this is "build the campaign layer over an existing send pipeline", not "build sending".

### 6.4 Contact discovery is an interface with no key

`HunterProvider` is implemented, with the four-state verification the spec asks for. It is not configured. All
116 `decision_maker` findings came from company websites and carry `email: null`.

This is the **largest single lift to your Ready rate**, because `readiness()` requires a way to reach someone, and
most prospects fail on exactly that.

### 6.5 No research report UI

The evidence exists; the product barely shows it. `outbound.tsx` is 573 lines of prospect cards;
`lead-details.tsx` is 504. The spec's 12-section report does not exist. **This is mostly a presentation gap over
data you already have** — the cheapest way to make the product feel like the spec describes.

### 6.6 Scoring exists but not in the spec's shape

There is a score, a readiness classification, named missing items and claim-level explanations. There is **not**
the spec's six-component 0–100 breakdown (ICP 20 / pain 25 / signals 25 / relevance 15 / decision-maker 10 /
contact 5) displayed component by component.

### 6.7 Two places the spec contradicts decisions already made

Flagging rather than resolving — these are yours to decide:

1. **"Send approved emails… schedule compliant follow-ups"** vs. your standing rule that nothing sends
   automatically and `GMAIL_SENDING_ENABLED` stays off. The campaign engine in section 6 of the spec is only
   useful once sending is on.
2. **"Discover hundreds or thousands of companies"** vs. the allowance model and the $1.50/workspace ceiling. At
   measured cost, 1,000 deeply-researched companies is roughly $24 — about sixteen times that ceiling. Either the
   ceiling rises for a paid tier, or bulk discovery stays shallow and only selected companies get deep research.
   The spec's own "bulk and deep research must remain separate workflows" points the same way, and the current
   design already honours it.

---

## 7. Recommended architecture

Extend, do not re-model. Specifically:

- **Do not add `ResearchJob` / `ResearchReport` / `PainPoint` / `BusinessOpportunity` / `CompanySignal` /
  `DecisionMaker` tables.** All six already exist as `prospect_findings` rows discriminated by `kind` and `type`,
  with provenance columns the new tables would have to reinvent. Splitting them now would fork 1,683 live rows
  across two models and break the scorer, which reads one shape.
- **Add external intelligence as a new `batch`**, beside `enrich`, `company`, `research` and `opportunity`. The
  storage, dedup, scoring and UI then work on day one.
- **Keep retrieval separate from reasoning**, as the spec asks and the code already does: readers and providers
  return text; the model only ever sees collected evidence; every output is normalized and checked against the
  pages it came from before storage.
- **Resolve `lead_research` (0 rows)** before building, so there is one home for research, not three.
- **New providers behind `discovery/types.ts`**, matching `OpportunitySource` and `DiscoveryProvider`, so an
  unconfigured provider is simply absent rather than a failure.

One infrastructure note: a crawl-heavy engine on the **1 vCPU** MilesWeb box will contend with request serving.
If external research ships, that is the point to set `BACKGROUND_WORKER=external` and run `dist/worker.cjs` as a
second process — which, on a VPS, is free.

---

## 8. Costs — measured, not estimated

From `llm_calls` and `provider_calls` in production:

| Task | Calls | Tokens in | Tokens out | Cost | **Per call** |
|---|---:|---:|---:|---:|---:|
| enrich | 152 | 383,766 | 291,291 | $0.4240 | **$0.0028** |
| signals | 71 | 253,446 | 241,563 | $0.3341 | **$0.0047** |
| icp | 12 | 5,084 | 11,208 | $0.0137 | $0.0011 |
| team | 15 | 15,091 | 8,275 | $0.0132 | $0.0009 |
| draft | 7 | 5,653 | 3,253 | $0.0051 | $0.0007 |
| **Tavily search** | 72 | — | — | $0.5760 | **$0.0080** |

**Totals to date: $0.79 model + $0.58 search = $1.37, across 12 runs and 283 prospects.**

That is **$0.11 per run** and **$0.005 per prospect discovered**.

Projection for the proposed work:

| Scenario | Per company | 100 companies | 1,000 companies |
|---|---:|---:|---:|
| Today (enrich + signals) | $0.0075 | $0.75 | $7.50 |
| **+ external intelligence** (2 searches + 1 extraction) | **~$0.027** | **~$2.70** | **~$27** |
| + contact discovery (Hunter) | + subscription | | |

Hunter.io is a monthly subscription, not per-call — budget it as a fixed line, and gate it to prospects that have
already passed scoring, never to every discovered company.

Infrastructure is unchanged: this all runs on the one VPS. External research roughly **quadruples** per-company
cost, which is why it must stay opt-in per prospect rather than running across a bulk discovery sweep.

---

## 9. Prioritized roadmap

Reordered from the spec's ten phases by value-per-effort given what already exists.

| # | Work | Why here | Effort |
|---|---|---|---|
| **1** | **External business intelligence** (spec Stage 2 / Phase 4) | The one true engine gap. Every pain point and opportunity is currently capped by reading only the company's own marketing copy. | M |
| **2** | **Research report UI** (Phase 6) | 1,683 findings already carry sources, dates and confidence and are barely shown. Cheapest route to the "premium research workspace" feel. | M |
| **3** | **Contact discovery + verification** (Phase 7) | Wire the existing Hunter interface. Biggest lift to Ready rate, because most prospects fail readiness on contact alone. | S |
| **4** | **Deeper, prioritized crawling** (Phase 3) | Pricing, case studies, careers, blog. Small change, improves stages 3–5 at once. | S |
| **5** | **Six-component score display** (Phase 6) | Scoring logic exists; this is mostly presentation. Do with #2. | S |
| **6** | **Campaign engine** (Phase 9) | Largest build, heaviest compliance surface, and **worthless until sending is switched on**. Do last, deliberately. | L |

Phases 1 and 2 of the spec (audit, discovery improvements) are complete; 3A and 3B-1 shipped on 4 and 6 November.

**Two things to settle before any of this starts:**

1. Production is offline (Render bandwidth cap) and mid-migration to MilesWeb. None of this reaches a user until
   that lands. The migration does not depend on this work and should not wait for it.
2. The decisions in 6.7 — the spend ceiling, and whether sending ever turns on — determine whether items 1 and 6
   are worth building at all. Answer those first; they change the roadmap, not just its order.
