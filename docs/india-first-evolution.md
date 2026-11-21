# India-first evolution — audit, plan and Phase 1 report

10 November 2026. Covers the "India-First Product Evolution" brief (7 phases): what the product already does against
each requirement, what is missing, the order to build the rest in, what it depends on, and a completion report for
Phase 1, which is built.

Phase 1 is live (commit `01e22e0`, 10 Nov). Phase 5 is live (commit `27d1f14`, 10 Nov). Phase 6 is live (commit `0a7d443`, 10 Nov). **Phase 7 is built and not committed or deployed**; it needs no migration (§9).

---

## 1. The short version

| Phase | Brief | State today |
|---|---|---|
| 1 | ICP engine: many saved profiles, templates | **Built now** (§5). Was: one "ideal client" per workspace |
| 2 | High-volume discovery | ~90% existed (bulk lists, Google Maps, 4 search adapters, durable jobs, metering). Gaps are limits and money, not code (§3) |
| 3 | Qualification and intelligence | ~90% existed (rules-based fit, score, signals, evidence, freshness, confidence). Gap: no contact provider is connected, so nothing is ever "verified email" |
| 4 | Social Intent | Existed (shipped 10 Nov). X added to the list of platforms nobody may search; paste-a-link covers it |
| 5 | Campaign engine | **Built now** (§7): campaigns, background drafting, per-message approval, a paced sending queue (off until you switch it on), opt-out footer, numbers. Not built: an unsubscribe link, deliverability checks |
| 6 | The Nest | **Built now** (§8): Nibo searches from a saved profile, Mika prepares a campaign's drafts, Zee reports campaigns and reply counts |
| 7 | Analytics and monetisation | **Built now** (§9): discovery funnel, contact coverage, campaign results by profile and plan usage in the Results tab; cost per campaign and gross margin in the operator report |

Two things in the brief do not match the product, and I did not follow them:

1. **"Retain the existing Next.js, React, FastAPI and PostgreSQL architecture."** DealInSec is Express + Vite + React +
   Drizzle on PostgreSQL. There is no Next.js and no FastAPI. I kept what exists; moving to that stack would be the
   rebuild the brief forbids.
2. **"Asynchronous workers."** Background work already runs on a durable job runner on Postgres itself
   (`server/workflow/runner.ts`: lease, checkpoint per step, resume after a crash). No Redis or queue service was
   added: on a one-CPU server it would be a second thing to run and pay for, doing nothing the runner doesn't.

---

## 2. Requirement by requirement

✅ exists and works · 🟡 partly · ❌ missing · 🆕 built in this pass

### Phase 1 — ICP engine
| Requirement | State | Where |
|---|---|---|
| Multiple profiles per workspace | 🆕 | `acquisition_profiles`, `server/profiles`, `shared/acquisition-profile.ts` |
| Services, industries, company size, locations, countries, keywords, excluded industries, contact roles | 🆕 | each one feeds the search a profile starts |
| Buying signals | 🆕 | checked on every company a profile's search finds |
| Company requirements | 🆕 | same; "show only those that meet it" on the results |
| Outreach preferences | 🟡 | saved and editable; **nothing reads them until campaigns exist** |
| Templates: freelancer, marketing agency, development agency | 🆕 | India first, every value editable |

### Phase 2 — discovery
| Requirement | State | Note |
|---|---|---|
| Batch discovery | ✅ | bulk list mode, up to 50 companies a list, no AI cost |
| Multiple source adapters | ✅ | Tavily, LangSearch, Brave, Serper behind one interface |
| Google Maps local discovery | ✅ | Google's storage terms enforced in code (only place IDs kept) |
| Search API, company website discovery | ✅ | every company's own site is fetched and checked |
| Source provenance | ✅ | provider, query, URL and time kept on each company |
| Global company deduplication | ✅ per workspace | one row per registrable domain per workspace (unique index). Not shared across workspaces, on purpose: one customer's finds are not another's |
| Background jobs, progress, retry | ✅ | durable runner; per-company retries with back-off; a search resumes after a restart |
| Provider rate limiting, usage metering | ✅ | every paid call reserved before and settled after; daily and 30-day limits per workspace and platform-wide |
| Discovery separate from AI research | ✅ | a list costs no model call; research is one click per company |
| **High volume** | 🟡 | The code allows it. The limits do not: see §4, decision 1 |

### Phase 3 — qualification
| Requirement | State | Note |
|---|---|---|
| Deterministic qualification, service-fit scoring | ✅ | "Ready" and the score are rules over stored evidence, never a model's opinion |
| Buying-signal, hiring-signal detection | ✅ | 12 signal types, each dated; hiring read for "wants outside help" vs "hiring in-house" |
| Website pain-point analysis | ✅ | page markup observations + model findings, each with its quote |
| Decision-maker discovery | ✅ | from the company's own site; provider adapters (Hunter, Apollo) built |
| Contact verification | 🟡 | adapter built; **no provider key is set**, so no email is ever marked verified |
| Evidence, source tracking, freshness, confidence | ✅ | every finding: source URL, quote, observed date, freshness band, confidence |
| Facts kept apart from AI hypotheses | ✅ | confirmed / inferred / unknown / conflicting; inferences shown in their own section |

### Phase 4 — Social Intent
Hacker News ✅ (live) · public web discussions ✅ (built, never run for real) · Reddit 🟡 (adapter built, off until
Reddit approves the app) · LinkedIn, Facebook, Instagram, X ❌ **cannot be searched through any authorised route** —
paste-a-link ✅ is the permitted way and is built.

### Phase 5 — campaigns
| Requirement | State |
|---|---|
| Bulk lead selection | 🟡 select-and-prepare exists, capped at 10 per request |
| Personalised email generation, individual previews, approval | ✅ one draft per lead, each approved by hash of the exact text |
| Sending queue | 🟡 one job per message, safe against double sends; **no paced queue for many** |
| Gmail integration, reply detection | ✅ |
| Bounce processing | 🟡 bounces seen by the Gmail reply sync are recorded and suppressed; no provider webhook, because Gmail has none |
| Unsubscribe management, suppression lists | 🟡 suppression by address and domain ✅; an unsubscribe **link** ❌ (the footer decision) |
| Audience segmentation, campaign object, campaign analytics | ❌ |
| Sending limits | ✅ 50 a day per mailbox; 10 sends per 30 days on Pro |
| Deliverability monitoring, authentication checks | ❌ |

### Phase 6 — The Nest
Nibo: run discovery ✅ · qualify ✅ · avoid duplicates ✅ · save prospects ✅ · research campaigns over hours ✅.
Mika: research context ✅ · personalised outreach ✅ · follow-ups 🟡 (fixed template, on purpose: no AI spend
unattended) · campaign drafts ❌ (no campaigns).
Zee: overdue actions ✅ · next actions ✅ · campaign performance ❌ · reply summaries ❌ — and note your standing rule
that Gmail content is never sent to an AI model, so a reply summary can only be counts and rule-based labels.
Hand-offs, shared context, audit trail of every tool call ✅.

### Phase 7 — analytics
Discovery → qualified → sent → replied → meeting → proposal → won funnel ✅ · strategy performance ✅ ·
contact verification coverage 🆕 (operator report) · campaign delivery ❌ · revenue attribution 🟡 (deal value on
the funnel's last stages, hidden while the deal suite is hidden) · cost per discovered / researched / qualified
company 🆕 (operator report, `script/sales-engine-report.mts`; estimates from the app's own price table, not
provider bills; read-only) · cost per campaign ❌ · subscription usage ✅ · gross margin ❌ (plan prices and currency
conversion are not in the database, so the report prints each workspace's spend and plan and leaves the sum to you).

These costs are the platform's, so they are shown to you as the operator, not to customers.

---

## 3. What "high volume" really depends on

The pipeline is not the limit. Three numbers are:

- **30 web searches a day for the whole platform**, shared by every customer. One deep search plans up to 8. This
  cap exists to stay inside the search provider's free tier.
- **Pro allowances per 30 days:** 10 deep searches, 30 lists of up to 50 companies, 100 researched companies,
  10 AI drafts, 10 sends.
- **$1.50 of model and provider spend per workspace per 30 days.**

A Pro customer can list about 1,500 companies a month but research 100 and email 10. At ₹199 that is a
find-clients tool, not a high-volume engine. Making it one is a pricing decision before it is an engineering one.

---

## 4. The plan for the rest, and what each part needs from you

Order: **5 → 6 → 7b** (7a is done). Phases 2–4 need decisions, not builds.

| Step | What | Size | Needs from you |
|---|---|---|---|
| 7a | Cost and coverage report per workspace for the operator (you): cost per discovered, qualified and ready company; contact coverage; owner's plan | **done** | nothing. Run on the local copy only so far |
| 5a | Campaign object: a named group of leads from one profile, drafts prepared in the background within the draft allowance, every message still previewed and approved one by one | medium | **Decision 2** |
| 5b | Paced sending queue for approved messages (per-mailbox daily cap, spacing, stop on bounce or reply rate), unsubscribe link, campaign analytics | medium | **Decisions 2 and 3** |
| 6 | Mika prepares a campaign's drafts; Zee reports campaign numbers and overdue replies (counts and rule labels only) | small | 5 done |
| 7b | Campaign delivery, positive replies, meetings, proposals, won, by profile | small | 5 done |

**Decision 1 — volume and price.** Keep ₹199 with today's limits, or add a higher plan with real volume. The search
provider's paid tier and a contact provider are the two costs that scale with it. I have not checked their current
prices; they should be read off the providers' own pricing pages before choosing.

**Decision 2 — how many emails a campaign may send.** Pro includes 10 sends per 30 days. A campaign engine on top of
10 sends is a screen with nothing behind it. Raising it is safe only with the pacing in 5b.

**Decision 3 — the footer.** Still open in `DECISIONS_CONSENT_BILLING.md`: every campaign email needs the sender's
identity and a working way to opt out. Without it, 5b should not ship.

**Also yours:** connecting a contact provider (Hunter or Apollo) so "verified email" can ever be true; applying to
Reddit before its keys are set; watching one real paid list sweep and one web-discussion scan, which have never run.

**Not planned, and why:** a shared cross-customer company database (one customer's research would leak to another);
searching LinkedIn, Facebook, Instagram or X (no authorised route); auto-sending without approval (your rule, and
the brief's).

---

## 5. Phase 1 completion report — client profiles

**What it is.** A workspace can save as many named client profiles as it needs (20 at most): a freelancer has one,
an agency one per kind of client. Client Radar shows them as chips; one click turns a profile into the same search
proposal a typed request gets, and the person still confirms it before anything runs.

**What each field does**
- Kinds of company, keywords, countries, cities, size, exclusions, services, roles → the search itself. A profile
  with several kinds of company asks "which kind this time?", because one search looks for one kind.
- Buying signals and requirements → each company the search finds is checked against them from its stored
  evidence. The card shows "Your profile: 2 of 3" and which wanted signals were found; the results can be narrowed
  to the companies that have everything. It never changes the score or "Ready".
- Outreach preferences → saved only. Nothing reads them yet.

**What it saves you.** Starting from a profile makes **no AI call** (a typed request makes one). Saving, editing
and listing profiles spend nothing.

**Starting points.** Freelancer, Marketing agency, Software agency. India is the first country on each. Services
are left empty and filled from the services saved in Settings: only you know what you sell.

**Not a duplicate.** The existing single "ideal client" (`client_profiles`) stays as it is: what the workspace
sells and its standing exclusions, applied to every search. A profile is who to look for this time. No existing
table or column was changed.

**Checks run**
- Types: clean.
- Tests: 3,099 pass, 1 fails. The failure is the old one from before this work (`outbound-tools.test.ts` reads the
  real clock against a dated fixture). 31 new tests for profiles, plus 6 against a real local Postgres.
- Real Postgres (local): twelve saves at once against a cap of 3 keep exactly 3; one profile per name whatever the
  capitals; one default per workspace even when two are set at once; another workspace's profile cannot be read,
  changed, made default or deleted.
- Failure cases: table missing or database down → the feature answers "not set up" and Client Radar is unaffected;
  invalid input → a plain message and nothing saved; a viewer → read only; a stored value this version doesn't
  know → dropped when read.
- Usage accounting: no allowance is touched. Verified in the browser: the plan's counters were unchanged after
  creating a profile and opening its search proposal.
- Browser (local copy): created a profile from the Marketing agency starting point, edited and saved it, started a
  search proposal from it for "edtech company", and viewed a finished search marked as started from the profile:
  2 of 22 companies met all three requirements and the filter narrowed the list to those 2. Phone width: no
  sideways scrolling.

**Not verified**
- No real search was started from a profile: that spends web searches, which I do not do without your word. The
  results view was checked on a copy of an older local search.
- Dark mode was not looked at.

**Remaining gaps in Phase 1**
- Outreach preferences do nothing yet (Phase 5).
- Nibo cannot start a search from a saved profile by name; it still reads the request you type to it.
- Social Intent's saved searches are separate from client profiles. Joining them would be a small follow-up.
- "A verified email address" can never be met until a contact provider is connected.

---

## 6. Before Phase 1 reaches production

**Migrate first, then deploy.** The migration only creates one new table and its indexes. It is safe against the
code that is live now, and safe to run twice.

The production server has no `tsx` (it installs without dev tools) and its database only listens on the server
itself, so the script cannot run there as it is. On your word I apply the same four statements through the
server's own `psql` and show you the result. Until then nothing is touched.

Without the migration, the new code still runs: profiles simply don't appear and Client Radar works as before.

Rollback: `DROP TABLE IF EXISTS acquisition_profiles;` — searches already started from a profile keep their own
copy of what they looked for.

No new environment variable. No new dependency.


---

## 7. Phase 5 completion report — campaigns

**What it is.** A campaign is a named group of leads you write to together. It lives in Client Radar under a new
**Campaigns** tab. It adds no new kind of message: every message in a campaign is an ordinary outreach message,
drafted from the lead's verified facts, checked by code, and approved by a person who read exactly that text.

**The three steps on the page**

1. **Prepare drafts.** You press the button; a background job writes one draft at a time, as you, inside your
   plan's AI drafts. A lead that can't be written to is skipped and says why (no email address, no verified facts,
   do-not-contact, already contacted). When the allowance runs out the job stops and says so; press the button again
   later to carry on. A lead that already has a draft keeps it: no second draft and no AI call.
2. **Read and approve each one.** Opening a lead shows the same review screen as Outreach: the draft beside the
   facts it was written from, with Edit, Approve and Discard. **There is no "approve all".**
3. **Send.** Two modes:
   - *Queue off (the default, and how production will start):* you send each approved message yourself, as today.
   - *Queue on (`CAMPAIGN_SENDING_ENABLED=true` on the server):* after you press Start sending, approved messages
     leave from **your own Gmail**, one at a time, at most 20 a day and at least 3 minutes apart by default (you can
     set 1–50 a day, 1–60 minutes). It goes through the existing Gmail send, so every existing check applies:
     do-not-contact list, the mailbox's 50-a-day cap, your plan's sends.

**What the queue refuses to do**
- Send anything that isn't approved, or approve anything itself.
- Send a message whose opt-out line was removed. That message is held, with the reason shown; the rest go on.
- Retry a send that may have gone out. It pauses and asks you to check your Sent folder.
- Keep going when something needs you: Gmail disconnected, a limit reached, Gmail refusing a message, or bounces
  (2 or more, and 1 in 10 or more of what was sent). It pauses the whole campaign and says why.

**The footer.** Every campaign draft ends with your optional note (your business name and address) and the line
*"If this isn't relevant, just tell me and I won't write again."* It is added to the draft **before** you approve, so
what you approve is what is sent. Any reply already stops follow-ups; a reply that says "unsubscribe", "please stop"
or "remove me" is already put on your do-not-contact list by the existing reply rules (when Gmail reply sync is on). The line's wording is tested not to trigger those
rules by itself, so a friendly reply that quotes it is not mistaken for an opt-out.

**Numbers per campaign.** Leads, to review, approved, sent, replied (and reply rate), read as interested, bounced
(and bounce rate), asked to stop. Rates show "–" until something has been sent.

**What it costs.** Creating a campaign, picking leads and reading drafts cost nothing. Each prepared draft is one AI
draft from the plan's allowance, exactly as a draft made by hand. Sending uses the plan's sends.

**Checks run**
- Types: clean. Build: succeeds.
- Tests: 3,147 pass, 1 fails (the same old clock test in `outbound-tools.test.ts`, unrelated). 48 new tests for
  campaigns: 16 for the rules, 32 for the service and the background job.
- Real Postgres (local), 11 tests: ten campaigns created at once against a cap of 2 keep 2; twelve passes at once
  each take a different lead to draft for; only one of eight passes takes a due campaign to send from; the next
  message is the oldest approved one not on hold; numbers match the rows; another workspace can read and change
  nothing. **These tests caught two real bugs before anything shipped**: a broken SQL statement, and "is it due
  yet?" being wrong by the time-zone offset on a machine not set to UTC. Both fixed.
- Failure cases covered: tables missing, the AI unavailable (three tries, then that lead is set aside and the others
  go on), the drafting code throwing, the person who started it leaving the workspace, allowance exhausted,
  Gmail disconnected, plan and daily limits, an uncertain send, bounces, the switch turned off mid-campaign.
- Tenant isolation: every user call is filtered by workspace in SQL and tested; a lead id from another workspace is
  dropped silently.
- Usage accounting: drafting and sending go through the existing services, so the existing allowances count them.
  Verified locally that preparing a campaign whose leads needed no new draft made **zero** AI calls.
- Browser (local copy): created a campaign from three leads with a footer note, pressed Prepare drafts, watched
  the job take over an existing draft and add the footer, skip two leads with their reasons, then approved the draft
  on the review screen and saw the campaign's numbers change. Phone width: no sideways scrolling.

**Not verified**
- **No email was sent by the queue, ever.** The queue is proven by tests against a fake mail provider, not by a real
  Gmail send. The first real campaign should be yours, to addresses you own, with the queue switched on for your
  workspace only while you watch.
- No draft was written by the real AI through a campaign (that spends money). The drafting call is the same one
  Outreach already uses.
- Dark mode was not looked at.

**Remaining gaps in Phase 5**
- **No unsubscribe link** and no `List-Unsubscribe` header: opting out is by reply. A link needs a public page and
  a change to how mail is built; it should be its own piece of work.
- **No deliverability checks** (SPF, DKIM, DMARC of the sender's domain) and no warm-up schedule. The bounce stop is
  the only monitoring.
- **No provider webhooks**: Gmail has none. Bounces and replies come from the existing Gmail reply sync.
- Campaigns are **email only**. WhatsApp and LinkedIn drafts are not part of a campaign.
- A profile's outreach preferences (tone, channel, note) are still not read by drafting.
- Segmentation is by lead stage and a text search (company, industry, city, website). Not by score or by profile.
- Follow-ups after a campaign message are the existing ones (a draft appears when due); they are not shown inside
  the campaign.
- Mika and Zee do not know about campaigns yet (Phase 6).

**Your three decisions, as built**
1. *Volume and price:* unchanged. Pro still has 10 AI drafts and 10 sends per 30 days, so a Pro campaign prepares
   and sends at most 10. Your own workspace is unlimited. Raising Pro's numbers is two server settings
   (`OUTBOUND_MONTHLY_DRAFTS_PRO`, `OUTBOUND_MONTHLY_SENDS_PRO`) and a cost decision.
2. *Emails per campaign:* the queue is built and **off**. Nothing changes for customers until you switch it on.
3. *Footer:* built as above (your note + an opt-out by reply). Whether a postal address is **required**, and whether
   you want a link instead of a reply, are still yours to decide.

**Before it reaches production.** Migrate first, then deploy. The migration creates two tables and seven indexes and
touches nothing else; without it the Campaigns tab says "not set up" and everything else works.
Rollback: `DROP TABLE IF EXISTS campaign_members, campaigns;` — every prepared message stays in Outreach.
One new optional setting: `CAMPAIGN_SENDING_ENABLED` (leave it unset to keep the queue off). No new dependency.


---

## 8. Phase 6 completion report — The Nest

The brief lists nine things for the three coworkers. Six already worked. This pass built the three that were
missing, and connected the coworkers to the two things built in Phases 1 and 5.

**Nibo — search from a saved client profile**
- New read tool `list_client_profiles`: Nibo can see your saved profiles.
- Nibo's research task takes a profile and one of its kinds of company. The search is then built from the profile
  by the same rules as the one-click chip in Client Radar: **no AI reads your words, and Nibo cannot add or change
  anything the profile says.** A profile that no longer exists is reported, never replaced by a guess.
- The approval card shows the profile's name. Research still always asks first.
- Unchanged: run discovery, qualify, avoid duplicates, save to Leads.

**Mika — campaign drafts** (a new task, "Campaign drafts")
- In chat: "make a campaign for my newest leads" or "prepare the drafts for the Diwali campaign". Mika makes the
  campaign (from the leads you name, or the newest open leads that are free) and presses Prepare drafts.
- The drafts are written by the campaign's own background job, not by a second copy of the drafting code. Mika
  follows it, reports progress, and finishes with what really happened: drafts ready, leads set aside and why,
  and why drafting stopped if it did. After 30 minutes she reports what is done so far; the campaign carries on.
- It **always asks first** (it uses your plan's AI drafts) and the card says which campaign and how many leads.
- Mika never approves a draft and never starts a campaign's sending. Those stay your own clicks.
- New read tools for Mika and Zee: `list_campaigns`, `get_campaign` (names, counts, stages and reasons; never a
  message's text).

**Zee — campaigns and replies in the briefing**
- What needs you: a campaign whose sending paused itself (with the reason), drafting that stopped with leads still
  waiting, drafts to read.
- How it is doing, once something was sent: sent, replies and reply rate, bounces.
- Replies: how many need reading and how many were read as interested, placed near the top. **Counts only.** No
  subject, sender or word of an email reaches Zee, so none can reach an AI model through her. This keeps your rule
  that Gmail content is never sent to a model, and it means Zee cannot "summarise replies" in words: she tells you
  how many there are and sends you to the Inbox.
- A campaign you paused or stopped yourself is not reported as a problem.
- If campaigns or the inbox can't be read, the briefing still completes without them.

**Hand-offs, shared context, audit trail.** Unchanged and already in place: every task is a recorded run with its
events and report in The Nest → Activity, every tool call is logged, and a hand-off between coworkers always asks you.

**Checks run**
- Types: clean. Build: succeeds.
- Tests: 3,178 pass, 1 fails (the same old clock test). 31 new tests for this phase. One existing test that loads
  every tool was timing out at 5 seconds on a busy machine, with or without this work; it now has a longer limit
  and passes.
- An existing safety test (every read tool must change nothing) caught that my first version of "read a campaign"
  did a small tidy-up write. Fixed: a coworker's read of a campaign now changes nothing, and the test covers it.
- Failure cases covered: profile gone, campaign gone or archived, no free leads, allowance exhausted mid-way,
  a viewer, drafting still running after the follow limit, campaigns or inbox unavailable to Zee.
- Tenant isolation and usage accounting: every call goes through the existing services as the person who asked, so
  the existing workspace filters and allowances apply. Nothing new counts or bypasses anything.
- Run for real on a local copy: Mika's task created a campaign from three leads, the drafts job ran, and her report
  showed 1 draft to review and 2 leads set aside with the reason; the report's button opened that campaign. Zee's
  briefing, through the real campaign and inbox services, listed the campaign's draft and the counts.

**Not verified**
- **No conversation with a coworker was run against the real AI** (it costs money). So whether Nibo, Mika and Zee
  *choose* the new tools well from what you type is untested. The tools, the cards and the tasks behind them are
  tested; the model's judgement is not.
- No search was started from a profile through Nibo (it spends a search).
- The local Zee run had no AI key, so her two-sentence written summary was not produced; the plain summary was.

**Remaining gaps in Phase 6**
- Nibo cannot hand a finished search straight to Mika as a campaign in one step; you ask Mika after Nibo reports.
- Mika's follow-ups are still the fixed template prepared when one falls due. She does not write them.
- Mika's campaign task cannot be scheduled.
- Zee does not read replies, by design (above).
- The read-only MCP server now also exposes the three new read tools.

**Before it reaches production.** No migration, no new setting, no new dependency. Deploy as usual.


---

## 9. Phase 7 completion report — analytics and monetisation

The brief lists thirteen numbers. They fall into two groups, and they are shown to two different people.

**For your customers — the Results tab in Client Radar** (three new cards above the existing funnel)

| Brief | Where | Notes |
|---|---|---|
| Subscription usage | "Your plan, last 30 days" | Searches, bulk lists, companies researched, AI drafts, sends, and the share of the AI budget used. The same counts the limits are enforced with. Never dollars |
| Discovery-to-qualified funnel | "What your searches found" | Found → real, reachable website → fits what you asked for → ready to contact, each as a share of the one before |
| Contact verification coverage | "Who you can reach" | Of the companies with a real website: a named person, a public way in, a verified email |
| Campaign delivery | "Campaigns" | Sent and bounced, per campaign and in total |
| Positive replies | "Campaigns" | Replied, and "read as interested" (the fixed reply rules' label), with rates |
| Meetings, proposals, won | "Campaigns" and the existing funnel | Leads that reached each stage after a campaign's message was sent to them |
| Revenue attribution | "Campaigns" (a "Won value" column appears once there is any) and the existing funnel | By campaign and by client profile |

**For you, the operator — `script/sales-engine-report.mts`** (read-only; costs are the platform's, so customers never see them)

| Brief | Notes |
|---|---|
| Cost per discovered, per qualified, per ready company | Built in the earlier pass |
| Cost per researched company | Already there |
| Cost per campaign | New: what each campaign's drafts cost, per draft, per sent, per reply. Sending from Gmail costs nothing |
| Gross margin | New: payments completed in the window beside the estimated spend, per workspace. Pass `--usd-inr <rupees per dollar>` to get a margin; without it no margin is worked out, because the rate is not guessed |

**What the numbers are, and are not**
- Every figure is a count from your own records. A percentage shows "–" while there is nothing to take it of.
- The page says so when a number is too small to read anything from (fewer than 20).
- "Meetings, proposals and wins" followed a campaign's message. The page says that this does not prove the message
  caused them.
- "Verified email" stays 0 until a contact provider is connected. The page says why.
- The margin is payments received minus estimated AI and research spend. It leaves out hosting, payment fees, GST and
  later refunds, and the spend is an estimate from the app's own price table, not the providers' bills.
- Campaigns are counted by when they were started; found companies by when they were first found.

**Checks run**
- Types: clean. Build: succeeds.
- Tests: 3,194 pass, 1 fails (the same old clock test). 16 new tests for the rules and the endpoint.
- Real Postgres (local), 3 tests on the two new queries: each discovery stage counts the right companies; an
  unconfirmed contact page, a guessed email and an unverified email do not count as a way in; a reply on a message
  that was never sent is not a campaign reply; a lead lost after a proposal still counts as a proposal; other
  workspaces and campaigns from before the window stay out.
- A mistake caught before shipping: I first read stored payment amounts as paise. They are whole rupees, which would
  have made every margin 100 times too small. Checked against the billing code and a local row, and fixed.
- Failure cases: campaigns not set up or not countable → that card is left out and the rest stands; Client Radar
  not set up or not countable → the page says so and shows no numbers.
- Tenant isolation: both queries filter by workspace in SQL, tested with a second workspace holding the same data.
- Usage accounting: nothing here spends or counts anything. It only reads.
- Browser (local copy): a workspace with 31 found companies and two campaigns showed 31 → 27 → 22 → 4, coverage
  7 / 20 / 0 of 27, and the two campaigns with their rates and the by-profile table. Phone width: no sideways scroll.
- Operator report run on the local copy: all four tables print; margin arithmetic checked with one ₹199 payment.

**Not verified**
- **The operator report has not been run on production.** The production database only listens on the server, so
  it needs a tunnel from this machine; I will do that on your word.
- "Read as interested" depends on Gmail reply sync labelling real replies. No real reply has gone through a campaign.
- Dark mode was not looked at.

**Remaining gaps in Phase 7**
- No "delivered" number: Gmail does not tell a sender that a message arrived, only that it bounced.
- Revenue is the value of won deals. While the deal pages are hidden, few leads will carry one, so "Won value" will
  mostly stay empty.
- No charts over time (week by week). These are totals for a window.
- Costs and margin are a script you run, not a screen. A private operator page would be a separate piece of work.
- No cost per campaign for messages a campaign took over that were drafted before it existed.

**Before it reaches production.** No migration, no new setting, no new dependency. Deploy as usual.

---

## 10. Where the brief stands

All seven phases have been worked through. Live: Phase 1 (client profiles), Phase 5 (campaigns), Phase 6 (The Nest).
Built and waiting for your word: Phase 7. Phases 2, 3 and 4 mostly existed; what is left in them is yours to decide,
not mine to build:

1. **Volume and price.** Pro's limits (10 searches, 10 drafts, 10 sends a month) and the platform's 30 web searches a
   day are what stand between today's product and "high volume".
2. **A contact provider** (Hunter or Apollo), so an email can ever be "verified".
3. **The sending queue**: built, switched off.
4. **The footer**: whether an address is required, and a link instead of opt-out by reply.
5. **Reddit**: apply before any key is set.


---

## 11. After the phases — gaps closed (11 Nov)

**Ideal client hotfix (live, `09b3fb2`).** The form refused pasted lists with "String must contain at most 60
character(s)". It now takes anything typed or pasted: lists are split on commas, lines, bullets and double spaces;
nothing is refused for length (200 characters an item, 30 items, 4,000 characters for "What you do"). Where a saved
list feeds something with its own short limit, the copy is shortened there instead of breaking it.

**The old failing test (pushed, `f08b4fd`).** Its example data was dated and it read the real clock. The clock is
pinned in that file; the suite has no failing tests.

**Sender check for campaigns (Phase 5: "authentication checks, deliverability monitoring") — built, not pushed.**
In a campaign's Send step, DealInSec looks up three public DNS records for the domain of your own connected Gmail
and says in plain words what it found:
- **SPF**: which servers may send for your domain.
- **DKIM**: a signature proving a message wasn't altered.
- **DMARC**: what receivers should do when those fail.

It is advice, never a block. A lookup that fails is shown as "couldn't confirm", never as "not set up". A gmail.com
address needs nothing set up, and no lookup is made for it. The domain comes from the mailbox Google confirmed when
it was connected, never from anything typed.

**Audience filters (Phase 5: "audience segmentation") — built, not pushed.** When picking leads for a campaign you
can now also filter by where the lead came from (Client Radar, your AI team, added by hand, imported) and show only
leads with a contact email.

**Found while testing, about dealinsec.com itself** (public DNS, read on 11 Nov):
- SPF is in place and includes Google.
- **There is no DMARC record.**
- No DKIM key is published at Google's usual name, so DKIM is probably not switched on.
Mail from @dealinsec.com addresses is more likely to land in spam until DMARC and DKIM are set up. Both are settings
in your domain's DNS and in Google Workspace Admin; neither is code.

**Gmail connection is blocked for everyone outside your tester list.** Google shows "Access blocked: dealinsec.com
has not completed the Google verification process" because the Google Cloud project is in Testing mode. Adding an
address under Audience → Test users fixes it for that address. Opening it to customers means Google's review:
sending is a "sensitive" permission; reading replies is a "restricted" one that also needs a paid yearly security
assessment. Until then no customer can connect Gmail, and the sending queue has nobody to send for.

**Still open, in the order I would take them**
1. Decide the Gmail verification route (above). It gates everything about sending.
2. Add DMARC and switch on DKIM for dealinsec.com.
3. An unsubscribe link in campaign emails (today: opt-out by reply).
4. Campaign audience by client profile and by fit.
5. One-step hand-off from Nibo's search to a Mika campaign.


---

## 12. Unsubscribe link (Phase 5: "unsubscribe management") — built 11 Nov, not pushed

**What it is.** Every campaign draft now ends with three lines: your optional note, the opt-out-by-reply line, and
*"To stop these emails:"* followed by a link that belongs to that one message. You see all three before you approve.

**What the person sees.** A small page with your business name and their address partly hidden
(`f***@asha-organics.example`), and one button: "Stop these emails". After clicking: "You're unsubscribed".

**What one click does** — exactly what a reply asking to stop already does, through the same do-not-contact list:
- the address goes on your do-not-contact list for good (it can't be removed in the app);
- the opt-out is recorded on that message, so it shows in the campaign's numbers;
- the lead is marked do-not-contact, its unsent messages are discarded and its follow-ups stopped.

**Why a public page with no sign-in is safe**
- The link carries the message's number and a signature made with a server secret. It can't be guessed, and a
  signature for one message doesn't work for another message or another workspace.
- Opening the link only shows the page. Mail scanners open links automatically; the change happens only when the
  person presses the button.
- A valid link can do one thing: stop mail to the address that message went to. The page shows no lead and no
  message text.
- A second click changes nothing. Requests are rate-limited per network address. The page is never indexed or cached.
- The address is never written to the logs.

**Checks run**
- Types: clean. Tests: 3,230 pass, 0 fail (15 new for the link, 2 for the footer).
- Forged links tried in tests: one character changed, a real signature pointed at another message, a link signed for
  another workspace, one signed with another secret, a message that doesn't exist, and malformed ones. All are
  "not found" and change nothing.
- Run for real on a local copy against the real database code: the draft's footer carried the link; opening it
  changed nothing; a forged link answered 404; the click added the address to the list, recorded the opt-out, marked
  the lead do-not-contact and discarded its draft; a second click changed nothing.
- The app's offline cache is told to leave this page to the server, so someone who also uses DealInSec sees the page
  and not the app.

**It switches on by itself.** The link needs a secret to sign with and uses the one the server already has, so
campaign drafts prepared after this is deployed will carry it. Drafts prepared before keep the footer they have.
If the server's session secret is ever changed, links already sent stop working (opt-out by reply still works).

**Not verified**
- Nobody has clicked a link from a real received email, because no campaign email has been sent yet.

**Remaining gaps**
- No `List-Unsubscribe` header (the "Unsubscribe" button some mail apps show next to the sender). That needs a
  change to how the email itself is built.
- The page is English only.


---

## 13. Campaign audience by client profile and by "Ready" — built 11 Nov, not pushed

When you pick leads for a campaign you can now also:
- **Show only leads found for one of your client profiles.** It reads Client Radar's own records: the lead's
  company, the search that found it, and the profile that search started from.
- **Show only Ready companies** (a fit, with a way in and a dated reason to get in touch).
- See both on each row: a "Ready" tag and "for <profile name>".

Choosing "For which client profile?" for the campaign also narrows the list to that profile's leads; you can undo it.

Checks: types clean; 3,231 tests pass, 0 fail; a real-database test covers both filters, a lead from a typed search
(no profile), a lead added by hand, and that the same profile number in another workspace is a different profile.
Tried in the browser on a local copy: 3 leads → 2 for the profile → 1 Ready.

Limits: only leads that came from Client Radar can match these two filters. A lead added by hand has no search behind
it. A search started before saved profiles existed has no profile either.

No database change.


---

## 14. Nibo hands a search's companies to Mika as a campaign — built 11 Nov, not pushed

Closes the Phase 6 gap "Nibo cannot hand a finished search straight to Mika as a campaign".

- In Nibo's chat you can say "write to the companies you just found". Nibo asks you to approve handing them to Mika.
- Mika makes a campaign from **exactly the companies that search found and that were saved to Leads**, names it
  after the search, and has the drafts written. Her report shows what is ready and what was set aside.
- If the search saved nothing to Leads, the report says so and links back to the search. The newest leads are not
  taken instead: they are not what was asked for.
- Mika's own campaign tool accepts a search the same way.
- As before: it always asks first, uses one AI draft per draft written, and approves and sends nothing.

Checks: types clean; 3,240 tests pass, 0 fail (9 new). Run for real on a local copy: a search with three companies,
two of them saved to Leads, became a campaign of those two; one draft was ready and one lead was set aside with the
reason. The first run showed the campaign's name cut mid-word; it is now cut at one of the description's own breaks.

Not verified: the hand-off chosen by Nibo in a real conversation (that needs the real AI, which costs money). The
tool, the approval card and the task behind it are tested.

No database change.


---

## 15. Lost activity notices fixed, and follow-ups shown inside a campaign — live (451de77)

**A live bug, fixed.** The activity log lost two kinds of notice: "follow-up ready for review" (always) and
"lead replied / opted out / bounced" (whenever the reply had no known team member behind it). The code wrote the
word "system" where the database expects a real user or nothing, so the database refused the row (8 refusals in
20 hours on the live server). Nothing else was affected: the follow-up draft and the reply were saved; only the
line in the activity log was lost. The notice is now written with no user and the name "Follow-ups" or "Gmail".

**Follow-ups inside a campaign.** Each lead you have written to now shows what is planned next:

- "Follow-up planned for 15 Nov"
- "Follow-up draft to review"
- "Follow-up approved, not sent"
- "Follow-up on hold"

Above the sender check, one line counts them ("1 follow-up waiting for you … 1 planned for later") and repeats the
rule: a follow-up is never sent by itself, a draft is prepared when it falls due, and a reply cancels it.

This is a view only. It changes nothing about how follow-ups are planned, drafted, approved or sent.

Checks: types clean; 3,246 tests pass, 0 fail (7 new); the query runs against a real database in a test; seen in
the browser on a local copy with three sent leads (one planned, one draft to review, one with none).

Not verified: a real follow-up falling due on the live site (none has yet, because no campaign email has been sent).

No database change.


---

## 16. A saved profile's tone and note now shape the AI drafts — live (18efd09)

Closes a Phase 1 gap. A client profile let you choose a tone and write a note under "How you like to reach out",
but nothing read them. The form itself said "drafts don't read it yet".

**What happens now**

- When an AI first message is written for a lead, DealInSec looks for the saved profile that lead belongs to:
  1. the profile a campaign was built for, when the draft is written for a campaign that has one;
  2. otherwise the profile the newest search that found that company was started from.
- The **tone** (Friendly, Formal, Short and direct) tells the AI how the message should sound.
- The **note** ("mention our Shopify work") is given to the AI as your own instruction on what to stress.
- A lead added by hand, or found by a typed search, has no profile: its draft is written exactly as before.
- A campaign built for a profile says so above its drafts: "New drafts follow your profile "D2C brands": a short and
  direct tone, and the note you saved for these messages."

**What did not change**

- Every safety rule and check on a draft: no price, no link, no promise, nothing invented about the company.
  A tone or a note cannot switch any of them off (tested: a note asking for a price still gets the draft refused).
- You still read and approve every message. Nothing is sent by itself.
- The note's words are never shown on the campaign page or kept in the activity timeline. Only "which profile, which
  tone, was there a note" is recorded.
- One deliberate widening: what the note says about your own work may appear in the draft (it is your own words,
  like "What you do"). A note alone does not count as having described what you offer.

**Still not read:** the profile's channels (Email, WhatsApp, LinkedIn). Campaigns send by email only. The form now
says this plainly. Follow-up drafts and WhatsApp/LinkedIn drafts do not use the tone or note yet.

Checks: types clean; 3,260 tests pass, 0 fail (14 new); the "which profile does this lead belong to" lookup is tested
against a real database (newest search wins, the campaign's profile wins, a deleted profile, another workspace's
profile is never read); the profile form and both campaign pages seen in the browser on a local copy.

**Not verified: what the real AI writes with each tone.** That needs real model calls, which cost money. The prompt
version moved from draft-v6 to draft-v7, so results before and after can be told apart in the reports.

No database change.


---

## 17. WhatsApp, LinkedIn and X drafts follow the profile too, and the lead's page says so — live (d66d5c3)

Finishes §16. The tone and the note now apply to every AI first message for a lead, not only email.

- **Short messages.** An AI draft for WhatsApp, LinkedIn (connection note or message) or X follows the tone and the
  note of the lead's saved profile, the same way an email draft does. "Short and direct" there means "near the
  shortest length that channel allows", not a word count.
- **The lead's page says which profile is followed.** Above the "Write" buttons, on the Email tab and on each channel
  tab: "AI drafts for this lead follow your client profile "Clinics in Pune": a formal tone, and the note you saved
  for these messages. For these clients you also chose WhatsApp and LinkedIn."
- **The channels you tick on a profile are now shown** in that line, as a reminder of how you planned to reach these
  clients. They do not send or choose anything.
- A lead with no profile shows no line and is drafted exactly as before. A message you write yourself is never
  touched.

What did not change: every check on a draft; nothing is offered to be made; you read and approve everything; the
note's words are never sent to the page or kept in the timeline.

Checks: types clean; 3,277 tests pass, 0 fail (17 new, across all four short-message kinds); real-database tests
pass; seen in the browser on a local copy (a lead found from a profile shows the line on Email and LinkedIn; a lead
added by hand shows none).

Not verified: what the real AI writes in each tone (costs money). The short-message prompt version moved from
draft-ch3 to draft-ch4. The email prompt's wording is unchanged from §16 (still draft-v7).

Still open: a campaign sends by email only. Follow-up messages are fixed wording, not AI, so the tone does not
apply to them.

No database change.


---

## 18. The mail app's own "Unsubscribe" button — live (2290f3f)

Closes the last "unsubscribe management" gap in Phase 5.

**What it is.** A campaign email already ends with its own unsubscribe link. When DealInSec sends that email from
your Gmail, it now also puts the same link in two standard hidden headers of the message (`List-Unsubscribe` and
`List-Unsubscribe-Post`). Mail apps such as Gmail read those and can show their own "Unsubscribe" button next to your
name. Pressing it does exactly what clicking the link in the footer does. Google and Yahoo ask bulk senders for
this, and it gives a reader an easy alternative to pressing "Report spam".

**The rule.** The header is added only when the text you approved contains that message's own link. So:
- a one-to-one email written from a lead's page has no link and gets no header (it is not dressed up as a mailing);
- if you delete the link from a campaign draft before approving, there is no header either;
- the header can only ever hold that message's own https link. Anything else is refused before sending.

**A fix found on the way.** The unsubscribe page allowed 30 requests per 10 minutes from one network address. With
the new button, Gmail's own servers send the request for many readers from a few addresses, so the 31st real
unsubscribe could have been refused. Now only links that do NOT check out are counted: guessing is still limited,
real unsubscribes never are.

Checks: types clean; 3,287 tests pass, 0 fail (10 new); real-database tests pass. Run for real on a local copy: a
request shaped like Gmail's (no sign-in, a form body) put the address on the do-not-contact list and marked the lead;
a repeat changed nothing; a forged link was refused. The live site was asked the same with a made-up link and
answered "This link isn't valid", so nothing in front of the app blocks such a request.

**Not verified:** a real campaign email arriving in a real inbox with the button showing. That needs Gmail connected
(still blocked by Google's "Testing" mode) and a real send. Whether a mail app shows the button is its own decision;
Gmail tends to show it only for senders it trusts, which is one more reason to set up DKIM and DMARC for dealinsec.com.

No database change, no new setting.


---

## 19. Working through a campaign one lead after another — live (7924733)

**Why.** Today the sending queue is off and customers cannot connect Gmail, so the real way to run a campaign is:
read each draft, approve it, send it from your own email app, mark it sent. Before this change every lead meant
going back to the list: open, approve, close, find the next one, open. For 20 leads that is a lot of clicking.

**What changed.**
- Step 2 of a campaign has a button **"Review 2 drafts, one after another"**. It opens the first draft.
- An open lead now has a strip at the top: **‹ Lead 2 of 5 ›** and one button on the right:
  **"Next draft to review · 1 left →"**. When no drafts are left it becomes **"Next message to send · 2 left →"**
  (only while there is no sending queue). When nothing else is waiting it says so.
- Step 3 has **"Send 1 approved message, one after another"** when the queue is off.
- Each lead opens at its top, with its own text.

**What did not change.** The strip only moves between leads. Nothing is approved or sent for you: reading, approving,
"open in my email app" and "mark as sent" are still the lead's own buttons, one lead at a time. There is still no
"approve all".

Checks: types clean; 3,292 tests pass, 0 fail (5 new for the "who is next" rule: order, wrapping round, never
naming the open lead, an empty campaign). In the browser on a local copy, a campaign of five leads (one sent, two
drafts, one approved, one waiting): the start button opened the first draft as "Lead 2 of 5 · 1 left"; I approved
it there; "Next draft" went to the other draft as "Lead 4 of 5", where the button had become "Next message to send
· 2 left". Phone width: no sideways scroll.

Not verified: with a sending queue switched on (the "send by hand" buttons are hidden then; tested only by reading
the code path, since the queue is off everywhere).

No database change, no server change: this is a screen-only change plus one shared rule.


---

## 20. Dark mode and phone check of everything built in these phases — live (f472e91)

Earlier reports kept saying "dark mode was not looked at". This pass looked: the campaign page, an open lead inside
a campaign, the client profile form, the Results tab and a lead's own page, each in dark mode on a desktop and at
phone width. Most of it was right. Five things were not, and are fixed.

1. **White scrollbars and white tick-boxes in dark mode, across the whole app.** The page never told the browser
   it was dark, so everything the browser draws itself (scrollbars, tick-boxes, drop-down menus, number arrows)
   stayed bright white. One line in the stylesheet fixes it everywhere. Light mode is untouched.
2. **The seven tabs on Client Radar ran over each other on a phone** ("Outreach", "Campaigns" and "Inbox" overlapped
   and were hard to tap). The row now keeps each tab at its own width and scrolls sideways; the chosen tab is always
   brought into view. On a desktop nothing changes.
3. **A link to a campaign opened at the top of the page.** On a phone the campaign is a long way below the search
   form, so a link from Mika's report looked like it had gone nowhere. It now lands on the campaign.
4. **In a campaign on a phone, a lead's name was cut to a few letters** ("Asha Or…") because its tags took the
   room. The name now has the row to itself and the tags sit under it.
5. **A lead's own page said nothing about its planned follow-up.** After a message was sent it said "Follow-ups are
   written from the conversation, when they reply", even when a follow-up was planned for a known day. It now says
   "A follow-up is planned for 14 Nov: a draft will be prepared here for you to read. It is never sent by itself,
   and a reply cancels it", or that it is on hold because a reply is waiting, or that none is planned.

Checks: types clean; 3,294 tests pass, 0 fail (5 new, three of them against a real database for the follow-up
lookup). One unrelated speed test ("a long reply parses quickly") failed once while the machine was busy and passed
on the next two runs; I did not touch that file. Every fix was looked at again in the browser on a local copy after
it was made.

Not looked at: the rest of the app in dark mode (Home, The Nest, Leads list, Settings). The scrollbar fix applies
there too, but I did not go through those screens one by one. Tablet width was not checked.

No database change.


---

## 21. Dark mode and phone check, the rest of the app — live (0d7bbe9)

The second half of §20: Home, The Nest, the Leads list, Settings, Profile, and the Client Radar tabs not covered
before (Social Intent, All prospects, Outreach, Inbox), in dark mode at phone width, with a look at two of them on a
desktop. An automatic check on each screen looked for anything wider than the phone, tabs running over each other
and cut-off buttons; a screenshot of each was read by eye.

Those screens were all sound: nothing overflowed, no tabs overlapped, dark mode read well. Two things outside the
layout were wrong and are fixed.

1. **A link to a Client Radar tab opened at the top of the page.** The Nest's reports link to "Outreach" and "Inbox";
   on a phone those tabs sit a long way below the search form, so the link looked like it had gone nowhere. Arriving
   by a link to a tab now lands on the tabs. It jumps there at once instead of sliding, stops the moment you scroll
   yourself, and a plain visit to Client Radar still opens at the top. (The same change makes the campaign link from
   §20 jump instead of slide.)
2. **Home promised something Zee no longer does.** For the "get paid" focus, the checklist said "Zee briefs you on
   overdue invoices…". Invoices are hidden in the product now and Zee reads none. The line now says what Zee really
   reports: follow-ups that are due, campaigns waiting for you and new replies.

Checks: types clean; 3,294 tests pass, 0 fail (no new tests: these are screen changes; each was checked in the
browser on a local copy: tab links land on the tabs on a phone and a desktop, a plain visit stays at the top).

A note on how this was found: the landing first looked broken in my test window because the page slides to its
place and the test window was not drawing the slide. That is why it now jumps: a landing that depends on an
animation is fragile.

Not looked at: tablet width; the deal, quote, agreement and invoice pages (hidden in the product); the sign-up and
onboarding screens.

No database change.


---

## 22. The deploy that blanked the site, and the fix — live (b4712b5)

**What happened (10 Nov, about 22:12 to 22:17 UTC).** A deploy was two commands: upload, then restart. The upload
ran; the restart did not until five minutes later. In between, anyone opening the site fresh got a blank page.
People who already had it open were not affected.

**Why.** The running server kept the old page in memory. The upload deleted the old script files that page asks for.
Until the restart, the old page pointed at files that were gone. The health check said 200 throughout, so nothing
warned anyone. The same gap existed on every deploy; it was normally a few seconds.

**The fix, in two layers.**

1. **In the app.** The server now notices when a new page has been uploaded and serves it (it looks at most once a
   second). So the page and the script files on disk always belong to the same build, whenever the restart comes.
   And a script file that is not there now answers "not found" instead of quietly sending the page with a 200.
2. **In how we deploy: one command instead of two.** `bash script/deploy.sh`
   - checks the build on this computer is whole and not older than the latest change;
   - checks the server has the same packages;
   - keeps a copy of the live build to go back to;
   - uploads **without deleting anything**, so the live page never loses its files;
   - restarts and waits until the app answers healthy;
   - opens the live site and checks that the page's script really loads as a script;
   - only then removes build files more than a week old.
   If anything fails it stops and says so in plain words. `bash script/deploy.sh --check` only looks.

Checks: types clean; 3,302 tests pass, 0 fail (8 new). Two of the new tests rebuild the outage exactly (upload a new
build, remove the old script, no restart) and show the page now names the new script and it loads; they fail on the
old code. The deploy command has its own 22 checks against a pretend server on this computer (dropped connections,
a changed package list, a stale build, an unhealthy restart, a restart that did not take): all pass. Its look-only
mode was run against the real server and reported correctly: "The live site is already on this build. The site is up."

**First real run (11 Nov, 05:57 UTC):** the command deployed this very change. All seven steps passed, and I
checked the live site separately afterwards: the server file matches the build, the page's script loads, a missing
build file now answers 404, no errors in the log. While preparing it I found it only compared the page's script, so a
server-only change looked like "already on this build"; it now compares the server file too (26 checks, all pass).

Still true after this: a restart drops connections for a second or two. That is not new and is not fixed here.

No database change.


---

## 23. The assistant lost its how-to knowledge in the server move — live (66cc7da)

**How it was found.** With the brief's buildable items done, I read the live server's log for the last 36 hours
instead of inventing a feature. One line repeated: `knowledge load failed … no such file or directory …
/srv/dealinsec/current/ai-knowledge`.

**What it means.** The in-app assistant answers from two things: verified product facts (generated from the code),
and eight how-to files (navigation, workflows, FAQ, permissions, pricing, terminology, features, product). Those
eight files live in the project, not in the build. On the old host the whole project was there. On our own server a
deploy uploads the build and nothing else, so since the move (10 Nov) the eight files have not been on the server and
the assistant has been answering from the product facts alone: correct on prices and what exists, thin on "how do I…".
Nothing crashed, which is why nobody noticed.

**The fix.**
- The knowledge now travels **inside the build** (`dist/ai-knowledge`). A build with no knowledge files fails.
- The server looks beside its own file first, then in the project folder (for running from source).
- At every start the server says how many how-to files it loaded, and says so loudly if none.
- The deploy command refuses a build without the knowledge, and after uploading checks the files are on the server.

Checks: types clean; 3,310 tests pass, 0 fail (8 new); the deploy command's own checks 28 of 28. The real proof:
I built the app, started the **built** app from an empty folder with no knowledge beside it (as on the server), and
it printed `assistant knowledge: 8 how-to files loaded`.

Also looked at in the same log, and fine: the activity-notice errors stopped at the fix (none since); the draft
refusals are the normal ones (nothing verified to write from; the free plan's drafts used up). Everything else the
server reads at run time (one library file, the uploads folder) is on the server.

Not verified: a real question to the live assistant before and after (that is an AI call on the live site). After
the deploy the startup line in the server log will show the count.

No database change.

## 24. Local business search refused on the new server (found 11 Nov; live b6f7ba7; Google accepts the key again since ~16:00 UTC 11 Nov)

**Found in the live log:** one `POST /api/outbound/local/search 503` (`local_unavailable`, 10 Nov 22:42 UTC). A free
ID-only lookup from the server gave `403 PERMISSION_DENIED / ACCESS_DENIED`. The key was locked on 18 Oct to the old
host's address ranges; the site moved on 10 Nov, so Google refuses every call from the new server. The map half of a
Client Radar city search fails quietly the same way (the web half carries on). No such run has happened since the move.

**The real fix is not code:** in Google Cloud, add the new server's address to the key's allowed addresses (founder).

**Built so this cannot stay silent again:**
- `server/discovery/http.ts`: `refusalReason` (the provider's short codes only, never prose, never anything key-shaped)
  and `keyRefused` (one log line `provider_key_refused` with host, status, reason). Used by `callJson`, Brave, LangSearch.
- `DiscoveryError.reason` (operator only). The map-half log line carries it.
- The customer is told the truth on a refused key: it is down on our side and trying again will not help
  (it used to say "try again in a moment"). Any other failure still says to try again.
- Tests: `server/discovery/http.test.ts` (8), one more in `server/agent/eval/local-discovery.test.ts`.
- Tried end to end on the local copy against a stand-in that answers like Google: message shown, allowance untouched,
  log line written. Preview setup `dealinsec-local-db-places-refused` in `.claude/launch.json`.

Note: the full suite is run WITHOUT `DATABASE_URL`; with it, one feedback test fails by design (it expects no table).

## 25. Scripts and styles went out at full size after the move (found 11 Nov; live 61fbd62)

**Found on the live site:** the old host's network squeezed script and style files on the way out; the new web server
only squeezes pages. So the main script (539 KB) and styles (228 KB) reached every new visitor at full size.

**Built (inside the build, no server setting):**
- `server/precompressed.ts`: `precompressDir` (the build writes `file.br` and `file.gz` beside each script, style, SVG,
  JSON-like file of 1 KB or more, kept only when smaller) and `precompressed` (hands out the copy to a browser that
  can read it; same cache rule as the plain file; never a copy older than its file, since deploys keep old files).
- `script/build.ts` calls it and fails if the page's main script has no copy. `server/static.ts` uses it.
- Tests: `server/precompressed.test.ts` (15).
- Measured in a real browser on the built app, first visit to the sign-up page: scripts and styles 1,629 KB as built,
  371 KB on the wire. Main script 135 KB, styles 28 KB.

**Not covered:** data the app fetches after sign-in (JSON) is still sent as is. The clean fix is a web-server
setting (`gzip_types`), a change on the server for the founder to approve.

## 26. Server health read + protective headers (11 Nov; headers LIVE, commit `1fd389e`)

**Server health (read-only, 16:00 UTC 11 Nov):** app, nginx, Postgres start on boot; app restarts itself (Restart=always,
0 crashes); certificate valid 88 days and the renewal timer is active; disk 8% used; memory fine; hourly LOCAL database
dumps exist (`dealinsec-backup-local.timer`, /var/backups/dealinsec). Open: no copy off the server; a restart of the
whole server is pending for system updates (about a minute of downtime, founder's call); 20 rollback copies (226 MB).
The form's 400s in the log were all before the ideal-client hotfix; nothing else is failing.

**Built:** `server/security-headers.ts` (`useSecurityHeaders`), first thing on the app in `server/index.ts`.
- Everywhere: `X-Content-Type-Options: nosniff`; no `X-Powered-By`.
- Production only: `X-Frame-Options: SAMEORIGIN` + `Content-Security-Policy: frame-ancestors 'self'`;
  `Strict-Transport-Security: max-age=15552000` on answers that came over HTTPS (no includeSubDomains, no preload).
- No script policy on purpose (payments and analytics load from outside; a wrong one blanks the site).
- Tests: `server/security-headers.test.ts` (5). In a real browser on the built app: pages load, a same-origin frame
  loads (the agreement preview case), a frame from another origin is blocked.

HSTS is the one part that cannot be taken back quickly: browsers remember it for 180 days.

**Live (18:18 UTC 11 Nov, commit `1fd389e`, server file `6c3c6cffbae9705c`).** Checked from outside: the page, an API answer, a file, and the redirect from the bare domain all carry the four headers; the "built with" header is gone; the script still goes out squeezed and matches the built file; the page loads in a real browser with only the usual signed-out 401. Startup log: three schema gate lines, serving, 8 knowledge files, 0 errors. Rollback copy: `dist.prev-20261111-181822`.

## 27. Gmail verification submitted + the "nothing to write to" hint (12 Nov; hint LIVE, commit `a49b842`)

**Gmail (Google Cloud project "DealinSec Mail").** Send-only verification (`gmail.send`) submitted by the founder on
12 Nov IST. Reply reading was switched off on the server for it (`GMAIL_REPLY_SYNC_ENABLED=false`, one line, copy of the
old settings file kept beside it) and must stay off while Google reviews. Cost: the app does not notice replies itself;
a follow-up is cancelled only when the person clicks "They replied" or moves the lead on.

**Hint before the click.** The founder pressed "Write a message" four times on leads with no email address and got a
refusal each time. Now `GET /api/sales/leads/:id/messages` also answers `gap` ("address" | "facts" | null) and
`hasWebsite`, from the same two rules the draft uses (`firstMessageGap` in `server/sales/outreach.ts`). The panel says
what is missing and what to do, the two write buttons are off meanwhile, and outside the lead page it links to the lead.
Words live in `client/src/lib/first-message-gap.ts`. No migration, no model call, nothing changes for a lead that is ready.
Checked in a browser on the local copy: lead page (no email → add email in Edit → note changes to "nothing verified"),
and the campaign review sheet (note + "Open the lead"). Full suite 3,343 passed.

**Live (19:24 UTC 11 Nov, commit `a49b842`, server file `c9dccbf3866ee167`).** Clean start, 0 errors; the panel's script on the live site carries the new words and matches the built file; the protective headers and squeezed scripts are unchanged; reply reading is still off. Not checked signed-in on the live site. Rollback copy: `dist.prev-20261111-192357`.

## 28. What the app says about replies, now that reading them is off (12 Nov; LIVE, commit `c299450`)

**Correction to what I told the founder on 12 Nov:** a follow-up is never sent by itself. When it falls due a DRAFT is
prepared for the person to read. So with reply reading off the worst case is a follow-up draft prepared for someone who
already answered, which the person sees before anything goes out. Not "the follow-up still goes out".

Three places said something that is only true with reply reading on:
- Lead page and campaign page: "…and a reply cancels it." Now says that only where replies are really read for this
  person (`client/src/lib/reply-reading.ts`); otherwise "…and it is cancelled once you move the lead to Replied."
- That second sentence was not visibly true either: after moving a lead to Replied the page went on saying "A follow-up
  is planned" until the due day, when the job quietly skipped it. A planned step now counts as open only while the job
  would still prepare it (`plannedStillHappens` in `server/sales/followups.ts`, used by the lead's and the campaign's
  query): lead still in first-contact stages, not archived, not do-not-contact, not a deal. Held steps and waiting
  drafts are still shown. Display only: no follow-up row is changed, and moving the lead back shows the plan again.
- Inbox tab: a person with no Gmail was told "Connect your Gmail to see replies here" even with reading off. The
  "reply sync isn't switched on" line is now checked first.

Tests: helper tests, two real-Postgres cases for the lead's follow-up and one for the campaign's (run against the local
database). Browser on the local copy: both lines, the count going 1 → 0 on moving to Replied, the inbox line.
Full suite 3,348 passed. No migration.

**Live (19:41 UTC 11 Nov, commit `c299450`, server file `96b3e1aa074788f6`).** Clean start, 0 errors; the new sentence is in the panel's live script; headers, squeezed scripts and the reply-reading switch unchanged. The new follow-up query was NOT run against the live database (the read was refused in auto mode); it was tested on local Postgres 18, the same major version. Rollback copy: `dist.prev-20261111-194115`.

## 29. A refused account email was counted as sent (12 Nov; LIVE, commit `cad1d02`)

Found while asking "do account emails still go out from the new server". The email library (Resend) never throws: a
refused key, an unverified sending domain, a rate limit and even a failed connection come back as `{ data: null, error }`.
`sendEmail` only caught throws, so every one of those was counted as sent and wrote nothing to the log. The Nest's report
email even recorded "Report emailed to you" and never used its three retries.

Fix in `server/emails.ts`: `sendProblem(result)` reads the answer; `sendEmail` answers true only when the service accepted
the message and otherwise logs one line, `{"kind":"email_send_failed","reason","status","toDomain"}` (reason code and
status only; never the address, subject, text or the service's message, which can quote an address). The old lines
printed the subject and the full address; those are gone. `email_skipped` / `no_key` when no key is set.

Checked: 9 tests; the real library against a local stand-in (refused → false + line, accepted → true, unreachable → false
+ line); full suite 3,357 passed. Whether the LIVE key is accepted today is not known: the lookup from the server was
refused in auto mode. Public DNS shows the service's sending records for dealinsec.com are in place (DKIM at
`resend._domainkey`, SPF + MX on `send.`). No signup or password reset has happened since the move, so no account email
has been attempted from the new server yet. After deploy: founder tries "Forgot password" with their own address; then
count `email_send_failed` lines.

**Live (20:06 UTC 11 Nov, commit `cad1d02`, server file `701d51cea05c75a3`).** Clean start, 0 errors; the new check is in the live server file. No account email attempted yet since the start, so the live key is still unproven. Rollback copy: `dist.prev-20261111-200638`.

## 30. The AI-draft allowance, said before the click (12 Nov; LIVE, commit `b8815fd`)

Read the live log since the move, grouped by route and reason code. Everything refused was already explained or fixed
(ideal-client 400s before the hotfix; `no_address` → §27) except `NO_CREDITS` ×4: "Write a message" pressed with the
free plan's 3 AI drafts already used, told only afterwards.

The lead's message panel now shows the count beside the buttons ("2 of 3 AI drafts left in this 30-day period."), from
the numbers the Client Radar page already loads (`GET /api/outbound/usage`, same counting rule as the refusal: one pool
for email and the other channels). Used up: the line says so, the AI buttons are off, the free plan gets a link to the
plans page; a paid plan is told more come back as earlier drafts pass 30 days. WhatsApp / LinkedIn / X: same line,
"Write it with AI" off, "Write my own" stays on. Advisory only: no numbers → no line, buttons as before. Words in
`client/src/lib/draft-allowance.ts`; line + hook in `client/src/components/leads/draft-allowance-line.tsx`.

Checked on the local copy (text reads; the browser pane was hidden so screenshots were not usable): 3 of 3 left with
buttons on; after 3 used drafts the line, both buttons off, link to /pricing, and the server answering 402 for the same
state; LinkedIn tab the same with "Write my own" still on. Full suite 3,362 passed.

**Noticed, not built (needs the founder's view):** the email panel has no "Write my own". Its refusal says "or write this
message yourself", but only WhatsApp / LinkedIn / X can do that inside the app. A free user out of AI drafts cannot
start an email in DealInSec at all.

**Live (20:19 UTC 11 Nov, commit `b8815fd`; server file unchanged `701d51cea05c75a3`).** Clean start, 0 errors; the allowance line is in the panel's live script and the main script matches the built file. Rollback copy: `dist.prev-20261111-201941`.

## 31. Phone layout of the lead's message and research cards (12 Nov; LIVE, commit `7e8202e`)

Found by doing the phone-width check I had skipped three times. At 375 px the "First message" card put its words in a
column 31 px wide beside the two buttons: one word per line, the card 582 px tall. Already live (it predates this
week's notes; they only made it longer). The Research card had a milder version (113 px column).

Fix: below 640 px the words go above and the buttons below (`flex-col` → `sm:flex-row`) in `outreach-panel.tsx` and
`sales-card.tsx`; the Research button keeps its own width. Measured on the local copy at 375 px: words 309 px wide, the
card 182 px tall, no sideways scroll; at 1024 px the row is as before (words left, buttons right).

Dark mode, measured (contrast of text on its background): the gap note 17.6, the allowance line 7.5, the used-up line
13.3, its link 8.5. All fine.

**Noticed, not changed (brand colour, founder's call):** in dark mode the main green button is white text on
rgb(34,195,142), contrast 2.3 (the usual minimum for small text is 4.5). App-wide, not this card. In light mode the
green link text on white is 4.2.

Also this round: looked for other outside-service calls that fail quietly, like the email one. Direct calls all check
the answer; the other two libraries (payments, image uploads) raise an error on refusal. Nothing else found.

**Live (20:33 UTC 11 Nov, commit `7e8202e`; server file unchanged).** Clean start, 0 errors; the panel's live script carries the phone layout and the main script matches the built file. Rollback copy: `dist.prev-20261111-203333`. The founder typed the deploy command in chat; I ran it on that word.

## 32. Phone-width sweep of the signed-in app (12 Nov; nothing to change)

After §31, measured every main signed-in page at 375 px on the local copy with one rule: any text block squeezed into a
narrow tall column, anything sticking out past the screen edge, any sideways scroll. Pages: Home, Leads list, lead page
(all four tabs and all four channel tabs, a lead with and without an email), Radar (search, prospects, inbox,
campaign page and its lead sheet), The Nest and a coworker's page, Settings (first tab and Integrations), Profile,
Pricing. Result: none found.

Limits: a fresh free account, so mostly empty states. Not covered: Radar results, a Nest conversation, a written draft
and its three versions, an agreement or invoice (hidden suite), and the public marketing pages.

## 33. "Write my own" for email (12 Nov; founder said yes; LIVE, commit `f790f2b`)

**Decision (founder, 12 Nov):** yes, a person may write the first email themselves.

- Server: `writeOwnMessage` in `server/sales/outreach.ts`, reached with `POST /api/sales/leads/:id/draft`
  `{ write: "own", subject, body }`. The gates every first message has were lifted into `prepareFirstMessage` and are
  shared with the AI draft (permission, workspace, do-not-contact, closed lead, first contact only, one unsent message
  per lead, an address, the do-not-contact list). What it does NOT need: verified facts, an AI draft from the plan, a
  model. The text is held to a person's rules (length, no leftover placeholder), the same as editing a draft.
  Stored with no prompt version → never counted as an AI draft, absent from the strategy numbers, no quality card.
  The message view now says `byAi`.
- Page: a third button, "Write my own", opening a subject + message form in place; it stays on when nothing is
  verified or the AI drafts are used up, and is off only when the lead has no address. The draft then says "Written by
  you". The card now always puts words above buttons: beside three buttons the words had no room in the campaign's side
  sheet, at any screen width.
- The assistant's knowledge (`ai-knowledge/features.md`) and `shared/product-facts.ts` say it too.

Checked: 8 new service tests + 1 against real local Postgres 18 (null prompt version, the unsent index, AI count
untouched); the page end to end on the local copy (form hints, save, "Written by you", approve, mark sent, follow-up
planned, a second first message refused); layout measured at 375 / 700 / 1024 px and inside the campaign sheet.
Full suite 3,374 passed. No migration: `lead_messages.prompt_version` was already nullable.

**What this changes for the business:** the free plan's 3 AI drafts no longer cap how many first emails a free user can
prepare in the app; they cap only how many the AI writes. Sends from Gmail stay capped by the plan (3 on free).

**Live (21:32 UTC 11 Nov, commit `f790f2b`, server file `6887efe0178b450d`).** Clean start, 0 errors; the function is in the live server file, the button in the panel's live script, the assistant's knowledge file on the server mentions it; a signed-out request is refused (401). Rollback copy: `dist.prev-20261111-213245`. Not checked signed-in on the live site.

## 34. "Do all" (12 Nov): restart, dark-mode buttons, DKIM/DMARC steps, off-server backup, real-AI test

**Server restart: DONE.** Founder ran `systemctl reboot` (auto mode refused it for me) at about 22:16 UTC 11 Nov. Down
2 min 10 s. Now on kernel 7.0.0-43, all services up, clean app start. Why 2 minutes: the network is set up by ifupdown,
systemd-networkd manages no link, so `systemd-networkd-wait-online` waits its full 120 s at every boot and the app and
nginx wait on it. Possible fix (not done, server setting): `systemctl disable systemd-networkd-wait-online.service`.

**Dark-mode buttons: LIVE, commit `0879844` (22:32 UTC 11 Nov).** Design by a research agent, checked by two reviewers (workflow
`wf_7af1815c-c35`). Chosen: keep the green, make the label dark. `.dark --primary-foreground: 160 84% 6%` (was white):
plain button 2.27 → 7.86 (hover 7.33, pressed 6.60). `--primary` untouched, so links, rings, tints, charts are as before.
Guards in the same commit: five `gradient-btn` buttons that took their label from the token now say `text-white`
(dashboard ×2, onboarding ×3); member initials in Settings; the radio dot in edit-deal. `.dark .gradient-btn` one shade
deeper (#047857 → #065f46): 3.77–5.48 → 5.48–7.68. Measured in a browser: lead page 7.86, onboarding/dashboard gradient
5.48–7.68, light mode identical to before (4.2). NOT fixed, same in both modes, a brand call: the four emerald→teal
"Upgrade"-style buttons (3.77), ~27 hard-coded emerald chips, light-mode primary 4.2, disabled buttons (exempt).
Rejected: darkening `--primary` (green links would fall to 3.6 on the dark page).

**DKIM/DMARC: steps written** in `docs/email-dkim-dmarc-steps.md` (not committed). DNS is on Cloudflare. Root SPF needs no
change; the app's Resend mail is already aligned; the gap is Google DKIM (none) and DMARC (none). Reviewer corrections
folded in (how to read the report, the "must update DNS" line to ignore, start pct at 10, rollback step).

**Off-server backup: designed and reviewed, nothing installed.** Recommendation: Cloudflare R2 (free at this size, key
limited to one bucket, lock rules against deletion), encrypted on the server with `age` (public key only on the server),
`rclone`, hourly timer; the settings file is backed up too (SESSION_SECRET and MAILBOX_TOKEN_KEYS are needed to use a
restored database). Draft scripts and unit files are in the session scratchpad (`offsite-backup/`), NOT durable. The
review found real gaps to fix before use: full-restore steps that cannot work on an empty server (deploy.sh, nginx,
certbot, /etc/dealinsec), lock rules added before the first restore test, the private key sent to the server for the
monthly test, the unit ordered after the wrong postgres unit. Needs the founder: create the bucket and key in
Cloudflare, turn on 2-step sign-in there, hold the private key.
Also flagged by the review: two unencrypted production dumps sit in the session scratchpad on the Mac.

**Real-AI test: plan written, its review still running.** Not run yet (costs AI calls; founder said do all).

## 35. Real-model test of The Nest and of tone in drafts (12 Nov)

Ran once against the local test database with the production model (`deepseek-flash`, checked by name on the server),
14 model requests, about $0.04. Script and transcripts in the session scratchpad (`nest-real-model-test.mts`,
`nest-real-model-out/`); the test workspace was deleted afterwards.

**Worked:** Mika picked the campaign task with the three hotel leads only, and asked for approval; Nibo read the last
search and handed exactly that search to Mika as a campaign; after approval Mika's task wrote one draft and reported
"1 draft ready for your approval"; Zee answered "How is my campaign doing?" from read tools only with the real numbers
(1 lead, 1 draft to review, 0 sent) and changed nothing. Multi-step tool turns work on this model (the documentation
warning about a 400 on the second request did not happen). Tone: direct + note 79 words, friendly 114 (email); 52 vs
86 (LinkedIn); the note appeared only where set; every safety check passed; free plan's 4th AI draft refused before any
model call; daily and spend limits refuse.

**The 2 failures are the test's own cap:** Mika used 4 requests (it looked at each lead first); the test allowed 3, so
the final reply request was refused and the turn recorded "provider unavailable". The approval card itself was right.
Real product point it shows: when the last request of a turn fails AFTER an approval card was made, the person reads
"I couldn't reach the AI service. Nothing was changed." while a card is waiting. Not fixed.

**Fixed, LIVE `2bde135` (23:16 UTC 11 Nov):** the audit row of an approved hand-off was lost (summary ~315 characters > varchar(300), error
swallowed). `server/agent/store.ts` now cuts every text to its column; real-Postgres test
`server/agent/tool-call-audit.pg.test.ts` fails without the fix and passes with it.

**For the founder to decide:** a lead's email address goes to the model when a coworker reads a waiting draft
(`get_outreach_draft` shows the To: line); coworker chat turns are not counted against the spend ceilings (only 60
messages a user a day). Gmail text: no server file both reads synced mail and calls a model (code search).

## 36. WhatsApp: keep it simple (12 Nov; founder's decision; LIVE, commit `43ecfa4`)

After the Embedded Signup study (docs/whatsapp-connect-plan.md) I recommended keeping only the wa.me path for now; the
founder agreed, to start marketing. WhatsApp switched off for a workspace now reads "Drafts only: you send it" with
"Write the message here, then press Open WhatsApp to send it from your own WhatsApp. Only to people who agreed to hear
from you" (state `sending_unavailable`, like LinkedIn and X), instead of "Not switched on". The Settings card with the
phone number ID / token form shows nothing unless WhatsApp sending is configured. Server: `WHATSAPP_ENABLED=false`.
Checked in a browser on the local copy (switched off): no WhatsApp card in Settings; on a lead, record permission →
Write my own → Approve → "Open WhatsApp" link to wa.me with the text; no "Send through WhatsApp". Full suite 3,374.

**Live (06:32 UTC 12 Nov, commit `43ecfa4`, server file `80e7b69aed881b06`).** Founder set `WHATSAPP_ENABLED=false` (copy kept as `dealinsec.env.bak-waoff`); the running app sees it; clean start, 0 errors; the new note is in the live server file. Rollback copy: `dist.prev-20261112-063232`.

## 37. AI Outreach Studio (12 Nov; built + tested locally, NOT committed)

- Page `/leads/:id/outreach`: left research (facts vs Mika's guesses, dates, sources), centre message (Write with Mika / 3 versions for email / Write my own; edit; Improve = shorten, more professional, more conversational, better first line, clearer ask; preview per platform; "Why Mika wrote this"), right actions (where it goes, approve, copy, open platform, I sent it, they replied + outcome + note, plan follow-up, recent activity).
- Six channels: Email, WhatsApp, LinkedIn, Instagram, X, Messenger. All sent by the person. Copy/open are recorded as copy/open, never as sent.
- Radar → Outreach: overview counts (7/30/90 days); what DealInSec saw (Gmail) kept apart from what you recorded; no open/delivery rates.
- Gmail untouched: Settings card, connect, Send from my Gmail, reply sync code all kept; the Studio offers "Send from my Gmail" when connected.
- Old outreach card on the lead page and campaign sheets unchanged.
- Drafts now built on one strong, dated piece of research each (draft-v8 / draft-ch5); 3 versions use 3 different pieces.
- Before the deploy: widen `channel_messages_channel_ck` on prod (live today: whatsapp, linkedin, x). Without it Instagram/Messenger tabs show greyed "not switched on" (safe).
- Not tried with the real model yet: Write with Mika, Improve (costs a little; needs the founder's OK).
- Tests: 3,396 pass; real-database tests pass; browser QA desktop / 900px / phone, light + dark; throwaway account deleted.
