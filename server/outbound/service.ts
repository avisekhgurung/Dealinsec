/**
 * Client Radar: the functions the REST routes and the agent's tools call. Permissions follow the lead pipeline
 * (read = whoever may read deals; anything that spends or writes = whoever may create deals). A run, a prospect or a
 * finding in another workspace answers "not found", like one that does not exist.
 *
 * Nothing here contacts a company. Reading a company's public website, asking a search engine and (when connected)
 * asking a data provider are the only outside calls. A prospect becomes a lead only through addToLeads.
 */
import { createHash } from "node:crypto";
import { sanitizeQuery } from "@shared/discovery";
import { describeIcp, icpSchema, mergeIcp, parseIcpFallback, searchStrategies, withSavedDefaults, withSavedExclusions, type Icp } from "@shared/icp";
import { normalizeAngle, type Angle, type OpportunityPlan } from "@shared/prospect-intel";
import { scoreOpportunity, weightsFrom, type CitedFinding, type OpportunityScore } from "@shared/opportunity-score";
import { FRESHNESS_LABEL, PROSPECT_CLASS_LABEL, REJECT_LABEL, SIGNAL_LABEL, TIMING_LABEL, dateLabel, isContactFormRoute, isDecisionMaker, isSignalType, readiness, runBudget, signalDating, timingOf, type FindingLike, type ProspectClass, type RejectReason, type Timing, hasVerifiedEmail } from "@shared/prospect";
import { mailboxKind, usableEmailStatus, type MailboxKind } from "@shared/site-emails";
import type { ProspectFindingRow, ProspectRow, ProspectRunRow } from "@shared/schema";
import { parseJsonObject } from "../agent/extraction";
import { agentLog } from "../agent/log";
import { CapExceeded, CapUnavailable, GlobalCapExceeded, WorkspaceBudgetExceeded, tracedChat } from "../llm/traced";
import { dailyLimit, utcDayStart } from "@shared/llm-cost";
import { profileStore } from "../leads/profile-store";
import { addClaim, addNote, createLead, fail, readGate, writeGate, type Result, type Who } from "../services/leads";
import { PROMPT_VERSIONS, angleSystemPrompt, angleUserMessage, icpSystemPrompt, icpUserMessage } from "./prompts";
import { pipelineDeps, newRunId, researchOne, enrichOne, scoreProspect, runModeOf, settledSearch, type PipelineDeps, type QueryPlan, type RunCountersExt } from "./pipeline";
import { OUTSIDE_BATCH, OUTSIDE_KIND, OUTSIDE_LABEL, outsideFindings, outsideQuery, type OutsideType } from "@shared/outside-research";
import { prospectsTablesReady, RunActive, RunLimitReached } from "./store";
import { cleanReason, isProspectFeedback, type FeedbackRecord } from "@shared/prospect-feedback";
import { dailyContactLimit, dailyOutsideLimit, dailyRunLimit, dailySearchLimit, globalSearchLimit, outboundAllowance } from "./limits";
import { workspaceCeilingMicroUsd } from "../billing/spend-ceiling";
import { billingConfig } from "../billing/config-cache";
import { outboundTier } from "./plan";
import { OUTBOUND_WINDOW_DAYS, TIER_LABEL, isRunMode, type RunMode, upgradeHint } from "@shared/outbound-plans";
import { outboundRunner } from "./runner";
import { costMicroUsd } from "./providers";

const DAY = 86_400_000;
const NOT_SETUP = () => fail(503, "PROSPECTS_NOT_SETUP", "Client Radar isn't set up on this server yet.");
async function ready(): Promise<boolean> { try { return await prospectsTablesReady(); } catch { return false; } }
const capFail = (e: unknown, task: Parameters<typeof dailyLimit>[0]) =>
  e instanceof WorkspaceBudgetExceeded ? fail(429, "workspace_budget", "This workspace's AI usage for the last 30 days has reached its limit. What's already found and saved stays; it frees up as earlier usage passes 30 days.")
  : e instanceof GlobalCapExceeded ? fail(429, "global_limit", "Today's Client Radar budget for everyone on DealInSec is used up. Lead research and drafting are not affected. It resets at midnight UTC.")
  : e instanceof CapExceeded ? fail(429, "daily_limit", `You've used today's AI allowance for this (${dailyLimit(task)} a day). Try again tomorrow.`)
    : e instanceof CapUnavailable ? NOT_SETUP() : null;

async function savedProfile(orgId: string) { try { return await profileStore.get(orgId); } catch { return null; } }

/* ── 1. the ICP ─────────────────────────────────────────────────────────── */

export interface ParsedIcp { icp: Icp; searches: string[]; description: string; source: "model" | "rules" }

export async function parseIcp(user: Who, request: unknown, d: Partial<PipelineDeps> = {}): Promise<Result<ParsedIcp>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const text = typeof request === "string" ? request.replace(/\s+/g, " ").trim() : "";
  if (text.length < 3 || text.length > 500) return fail(400, "invalid", "Describe who you want to reach in a sentence (for example: US SEO agencies with 5–30 employees that serve SaaS companies).");
  const orgId = user.organizationId!;
  const saved = await savedProfile(orgId);
  const fallback = parseIcpFallback(text);
  let modelOut: Record<string, unknown> | null = null;
  try {
    // A reasoning model counts its thinking against the budget, so it is generous, and an empty or unreadable reply gets one more try.
    for (let attempt = 0; attempt < 2 && !modelOut; attempt++) {
      const reply = await deps.chat({ task: "icp", orgId, userId: user.id, promptVersion: PROMPT_VERSIONS.icp },
        [{ role: "system", content: icpSystemPrompt() }, { role: "user", content: icpUserMessage(text, saved?.about ?? null) }], { maxTokens: 4000 });
      modelOut = parseJsonObject(reply.content) as Record<string, unknown> | null;
    }
  } catch (e) {
    const f = capFail(e, "icp");
    if (f && !fallback) return f;
    agentLog("error", { errorType: (e as Error)?.name ?? "Error", where: "outbound_icp" });
  }
  const merged = mergeIcp(modelOut, fallback);
  if (!merged) return fail(422, "unclear", "I couldn't tell what kind of company you want. Name the kind of business, for example \"digital marketing agencies\".");
  const allowance = outboundAllowance(await outboundTier(user));
  // The saved ideal client fills what the request didn't say: where, the company size, the standing exclusions and
  // the person's own services (which plan the opportunity-led searches). The person sees and edits all of it first.
  const icp = withSavedDefaults({ ...merged, quantity: Math.min(merged.quantity, allowance.maxCompanies) }, saved);
  const extra = Array.isArray(modelOut?.searches) ? (modelOut!.searches as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 4) : [];
  return { ok: true, icp, searches: searchStrategies(icp, extra), description: describeIcp(icp), source: modelOut ? "model" : "rules" };
}

/* ── 2. runs ─────────────────────────────────────────────────────────────── */

export interface RunView {
  id: string; status: string; stage: string; request: string; icp: Icp; description: string; quantity: number;
  /** "deep" researches each company it keeps; "list" is a bulk sweep that stops after checking each website. */
  mode: RunMode;
  counters: RunCountersExt; costUsd: number; errorCode: string | null; createdAt: string; finishedAt: string | null;
  queries: { q: string; provider: string; done: boolean; ok?: boolean; results?: number; error?: string }[];
  /** Who started it: the person on the Client Radar page, or the agent on their behalf (after their approval). */
  by: "user" | "agent";
}
const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);
export const runView = (r: ProspectRunRow): RunView => ({
  id: r.id, status: r.status, stage: r.stage, request: r.request, icp: r.icp as Icp, description: describeIcp(r.icp as Icp), quantity: r.quantity, mode: runModeOf(r),
  counters: (r.counters ?? {}) as RunCountersExt, costUsd: Math.round(r.costMicroUsd / 100) / 10_000, errorCode: r.errorCode, createdAt: iso(r.createdAt)!, finishedAt: iso(r.finishedAt),
  queries: ((r.queries as QueryPlan[]) ?? []).map((q) => ({ q: q.q, provider: q.provider, done: q.done, ok: q.ok, results: q.results, error: q.error })),
  by: r.createdBy === "agent" ? "agent" : "user",
});

const stable = (v: unknown): string => (Array.isArray(v) ? `[${v.map(stable).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v as object).sort().map((k) => `${k}:${stable((v as any)[k])}`).join(",")}}` : JSON.stringify(v));

/** Whether any web-search provider is connected, so a tool can say "not set up" before it spends a model call on the profile. */
export async function searchAvailable(d: Partial<PipelineDeps> = {}): Promise<boolean> {
  const deps = { ...pipelineDeps(), ...d };
  return (await deps.searchProviders()).length > 0;
}

export async function startRun(user: Who, raw: { request?: unknown; icp?: unknown; searches?: unknown; mode?: unknown }, opts: { by?: "user" | "agent" } = {}, d: Partial<PipelineDeps> = {}): Promise<Result<{ run: RunView; existing: boolean }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const parsed = icpSchema.safeParse(raw.icp);
  if (!parsed.success) return fail(400, "invalid", parsed.error.issues[0]?.message ?? "That profile isn't valid.");
  const orgId = user.organizationId!;
  // The plan decides how many searches a month and how many companies one search may look for (shared/outbound-plans.ts).
  const tier = await outboundTier(user);
  const allowance = outboundAllowance(tier);
  const mode: RunMode = isRunMode(raw.mode) ? raw.mode : "deep";
  const list = mode === "list";
  const providers = await deps.searchProviders();
  if (!providers.length) return fail(503, "DISCOVERY_NOT_SETUP", "Web search isn't set up on this server yet, so I can't search for companies.");
  const now = deps.now();
  // Checked here for a quick answer, and again by createRun under a per-workspace lock with the insert, so searches
  // started at the same moment can't go past either limit together.
  const monthly = list ? allowance.monthlyLists : allowance.monthlySearches;
  // Deep searches (not list sweeps) can be paid for with purchased search credits once the plan's window is full; the
  // plan count then ignores credit-funded runs, so the two stay separate (server/billing/credits.ts).
  const credit = list ? undefined : { cost: billingConfig().creditCost.search };
  const limits: { since: Date; max: number; mode?: RunMode; credit?: { cost: number } }[] = [
    { since: new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY), max: monthly, mode, ...(credit ? { credit } : {}) },
    // The daily cap counts every run of either kind: it is there to protect the server, not to ration a plan.
    { since: new Date(now.getTime() - DAY), max: dailyRunLimit(orgId) },
  ];
  // The researched-prospects allowance: a new deep search may research only what is left of it (index limits.length).
  // A list sweep researches nothing, so it neither checks nor holds any of it.
  const prospects = list ? undefined : { since: limits[0].since, max: allowance.monthlyProspects };
  const what = list ? (monthly === 1 ? "bulk list sweep" : "bulk list sweeps") : monthly === 1 ? "Client Radar search" : "Client Radar searches";
  const topUp = credit ? " You can also buy extra searches." : "";
  const extra = credit ? { feature: "outbound", topUp: "search" } : { feature: "outbound" };
  const limitReached = (i: number) => i === 0 || i === limits.length
    ? tier === "free"
      ? fail(402, "NO_CREDITS", i === 0
        ? `You've used the free plan's ${monthly} ${what} for this 30-day period. Upgrade for more.${topUp}`
        : `You've used the free plan's ${allowance.monthlyProspects} researched prospects for this 30-day period. Upgrade for more.${topUp}`, extra)
      : fail(429, "monthly_limit", i === 0
        ? `You've used the ${monthly} ${what} included in ${TIER_LABEL[tier]} for this 30-day period. More become available as earlier ones pass 30 days.${upgradeHint(tier)}${topUp}`
        : `You've used the ${allowance.monthlyProspects} researched prospects included in ${TIER_LABEL[tier]} for this 30-day period. More become available as earlier searches pass 30 days.${upgradeHint(tier)}${topUp}`, credit ? { topUp: "search" } : undefined)
    : fail(429, "daily_limit", `You've started today's ${dailyRunLimit(orgId)} prospect searches. Try again tomorrow.`);
  // A quick answer before the insert: full plan windows are fine while the purchased credits can pay. createRun decides
  // for real, under the per-workspace lock, so this never lets anything past what it would.
  const creditsLeft = async () => (credit && deps.store.creditBalance ? await deps.store.creditBalance(orgId, now) : 0) >= (credit?.cost ?? 1);
  const planWindowFull = (await deps.store.countRunsSince(orgId, limits[0].since, limits[0].mode, !!limits[0].credit)) >= limits[0].max;
  if (planWindowFull && !(credit && (await creditsLeft()))) return limitReached(0);
  if ((await deps.store.countRunsSince(orgId, limits[1].since, limits[1].mode, !!limits[1].credit)) >= limits[1].max) return limitReached(1);
  const held = prospects ? await deps.store.prospectsHeldSince(orgId, prospects.since) : 0;
  if (prospects && held >= prospects.max && !(await creditsLeft())) return limitReached(limits.length);
  // How many companies this search may ask for. maxCompanies caps what a search RESEARCHES, which is where the model
  // money goes (a list sweep researches nothing, so it is bounded by the run budget's verify ceiling instead). A
  // PLAN-funded deep run may not request more than the researched-lead allowance it has left (the plans are sold in
  // researched leads since 20 Nov 2026); never below 1, since a workspace with 0 left was refused just above. A run a
  // purchased credit will pay for is entitled to its full ask (createRun's rule) — clamping it to the plan's leftovers
  // would shortchange the pack buyer. createRun re-decides funding and the clamp under the per-workspace lock.
  const creditWillFund = !list && !!credit && (planWindowFull || (prospects != null && held >= prospects.max)) && (await creditsLeft());
  const prospectsLeft = list || creditWillFund ? Infinity : Math.max(1, (prospects?.max ?? 0) - held);
  const quantity = list ? parsed.data.quantity : Math.min(parsed.data.quantity, allowance.maxCompanies, prospectsLeft);
  const icp = withSavedExclusions({ ...parsed.data, quantity }, await savedProfile(orgId));
  // The searches the person saw (and may have edited) are the plan, each re-checked; none given = the default strategies.
  const given = Array.isArray(raw.searches) ? (raw.searches as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 12) : [];
  const max = runBudget(icp.quantity).queries;
  const checked = Array.from(new Set(given.map((q) => sanitizeQuery(q)).filter((c): c is { ok: true; query: string } => c.ok).map((c) => c.query)));
  const plan = checked.length ? checked.slice(0, max) : searchStrategies(icp, [], max);
  const queries: QueryPlan[] = plan.map((q, i) => ({ q, provider: providers[i % providers.length].name, done: false }));
  if (!queries.length) return fail(422, "unclear", "I couldn't build a search from that profile. Add the kind of business you want.");
  const request = typeof raw.request === "string" && raw.request.trim() ? raw.request.trim().slice(0, 500) : describeIcp(icp);
  const idemKey = createHash("sha256").update(`${orgId}|${mode}|${stable(icp)}`).digest("hex");
  try {
    const run = await deps.store.createRun({ id: newRunId(), orgId, userId: user.id, by: opts.by ?? "user", request, icp, quantity: icp.quantity, mode, idemKey, queries, now, limits, prospects });
    (deps.kick ?? (() => outboundRunner.kick()))();
    return { ok: true, run: runView(run), existing: false };
  } catch (e) {
    if (e instanceof RunLimitReached) return limitReached(e.index);
    if (e instanceof RunActive) {
      const run = e.runId ? await deps.store.getRun(orgId, e.runId) : null;
      if (run) { (deps.kick ?? (() => outboundRunner.kick()))(); return { ok: true, run: runView(run), existing: true }; }
    }
    throw e;
  }
}

export async function listRuns(user: Who, d: Partial<PipelineDeps> = {}): Promise<Result<{ runs: RunView[] }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = readGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  (deps.kick ?? (() => outboundRunner.kick()))();
  // A local business search is recorded as a finished run (it uses a search credit) but has no prospects of its own:
  // its listings were shown once and not kept, so it isn't listed as a search to open.
  return { ok: true, runs: (await deps.store.listRuns(user.organizationId!, 20)).filter((r) => (r.counters as { mode?: unknown } | null)?.mode !== "local").map(runView) };
}

export async function cancelRun(user: Who, id: string, d: Partial<PipelineDeps> = {}): Promise<Result<{ run: RunView }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const run = await deps.store.getRun(user.organizationId!, id);
  if (!run) return fail(404, "not_found", "That search isn't in your workspace.");
  if (run.status !== "running") return { ok: true, run: runView(run) };
  await deps.store.setRunStatus(user.organizationId!, id, "running", "cancelled", deps.now(), "cancelled");
  return { ok: true, run: runView((await deps.store.getRun(user.organizationId!, id))!) };
}

/* ── 3. prospects: the card and the brief ───────────────────────────────── */

/** For a signal: `date` is the date at the precision the page gave ("14 Sep 2026", "Sep 2026", "2026 (year only)", "Undated"); `freshness` its age band, or "Undated" when no usable date. */
export interface Evidence { id: number; kind: string; type: string; label: string; value: string; status: string; source: string; url: string | null; quote: string | null; observedAt: string | null; freshness?: string; date?: string; datePrecision?: string | null; timing?: Timing; senior?: boolean; supports?: number[]; meta?: Record<string, unknown>; confidence: string; retrievedAt: string | null; /** "page_published": the date is the page's own metadata, not one the evidence states. */ dateSource?: string }
export interface ProspectCard {
  id: number; runItemId?: number; name: string; domain: string; website: string; status: string; stage?: string; rejectReason: string | null; rejectLabel: string | null;
  score: { total: number; knownMax: number; unknownPoints: number; confidence: string; components: { key: string; label: string; max: number; points: number | null; reason: string }[]; missing: string[]; readyMissing?: string[] } | null;
  ready: boolean; fit: { verdict: string; headline: string; signals: { key: string; label: string; status: string; detail: string }[] } | null;
  /** Where it stands (shared/prospect.ts readiness): ready / qualified / insufficient evidence / not a fit, and the timing of its best signal. */
  classification: ProspectClass; classificationLabel: string; timing: Timing; timingLabel: string;
  /** What the readiness rule says is still missing today (shared/prospect.ts readiness `missing`), worked out from the stored evidence. */
  blockers: string[];
  profile: { industry: string | null; location: string | null; country: string | null; employees: string | null; serves: string | null };
  /** The best signal: a strong timing signal when there is one, otherwise context (see `timing`). Never a stale one. */
  /** decisionMaker: a SENIOR decision-maker only. contactPerson: when there is none, the best other named employee (a real person, not a decision-maker). */
  whyNow: Evidence | null; opportunity: Evidence | null; decisionMaker: Evidence | null; contactPerson: Evidence | null; evidenceCount: number; leadId: number | null; researched: boolean;
  /**
   * How it can be reached, kept apart from whether it fits: "verified" = an email a contact provider itself verified;
   * "public" = a business email or a confirmed contact form on their own site (found, not verified); "none" = neither yet.
   */
  contact: "verified" | "public" | "none";
  /** Who is likely to read the best address on their site (shared/site-emails.ts mailboxKind); null = no address, or only a form. */
  inbox: MailboxKind | null;
  /**
   * Who to contact and how, for the lead list: the best named person (a decision-maker first), the best address (a named
   * person's own when one was published or verified, otherwise the company's most personal one) and the phone on their site.
   */
  reach: { person: { name: string; title: string | null } | null; email: string | null; emailKind: "person" | MailboxKind | null; phone: string | null };
  /** Deterministic observations from their home page's markup (shared/site-signals.ts): hints, never proof of need. */
  siteSignals: string[];
  /** Types of its confirmed signals that are not over a year old: what a saved profile's buying signals are checked against (shared/acquisition-profile.ts profileMatch). */
  signalTypes: string[];
  /** The person's own verdict on this prospect, when the feedback table exists (prospect-feedback.ts). */
  feedback?: FeedbackRecord | null;
}

const LABEL: Record<string, string> = { description: "What it does", services: "Services", industry: "Industry", location: "Location", country: "Country", team_size: "Team size", target_customers: "Who they serve", business_email: "Business email", business_phone: "Phone", contact_form: "Contact page", pain_point: "Possible pain point", site_signal: "Website check" };

const likeOf = (f: ProspectFindingRow): FindingLike => ({ id: f.id, kind: f.kind, type: f.type, value: f.value, status: f.status, sourceUrl: f.sourceUrl, observedAt: f.observedAt, retrievedAt: f.retrievedAt, meta: f.meta as Record<string, unknown> });

export function evidenceOf(f: ProspectFindingRow, now: Date): Evidence {
  const d = f.kind === "signal" ? signalDating(likeOf(f), now) : null;
  const fr = d ? (d.usable ? { band: d.band } : { band: "unknown" as const }) : null;
  // A named employee who is not a senior decision-maker is labelled for what they are.
  const label = f.kind === OUTSIDE_KIND ? (OUTSIDE_LABEL[f.type as OutsideType] ?? f.type) : f.kind === "signal" ? (isSignalType(f.type) ? SIGNAL_LABEL[f.type] : f.type) : f.kind === "decision_maker" ? (senior(f) ? "Decision maker" : "Employee") : f.kind === "opportunity" ? "Opportunity" : f.type === "contact_form" && !isContactFormRoute(likeOf(f)) ? "Contact page (no form confirmed)" : LABEL[f.type] ?? f.type;
  return {
    id: f.id, kind: f.kind, type: f.type, label, value: f.value, status: f.status, source: f.sourceType, url: f.sourceUrl, quote: f.quote, observedAt: iso(f.observedAt),
    freshness: fr ? FRESHNESS_LABEL[fr.band] : undefined, date: d ? dateLabel(likeOf(f)) : undefined, datePrecision: d ? d.precision : undefined, timing: d ? timingOf([{ ...likeOf(f), status: "confirmed" }], now).timing : undefined, supports: (f.supportingIds as number[]) ?? [], meta: f.kind === "decision_maker" || f.kind === OUTSIDE_KIND ? (f.meta as Record<string, unknown>) : undefined, senior: f.kind === "decision_maker" ? senior(f) : undefined,
    confidence: f.confidence, retrievedAt: iso(f.retrievedAt),
    // "page_published": the date is the PAGE's own metadata, not one the evidence states — the brief marks it.
    dateSource: f.kind === "signal" ? (((f.meta as Record<string, unknown> | null)?.dateSource as string | undefined) ?? undefined) : undefined,
  };
}

/** One signal's timing for the angle model: "strong timing, 14 Sep 2026", "context, Sep 2026", "undated". */
function signalTiming(f: FindingLike, now: Date): string {
  const t = timingOf([{ ...f, status: "confirmed" }], now).timing;
  return t === "strong" ? `strong timing, ${dateLabel(f)}` : t === "context" ? `context, ${dateLabel(f)}` : t === "stale" ? `old, ${dateLabel(f)}` : "undated";
}

/** The signal to show: a concrete event from the last 90 days first, then dated context (an event before a blog post), then an undated one. Never a stale one. */
function bestSignal(fs: ProspectFindingRow[], now: Date): ProspectFindingRow | null {
  const best = timingOf(fs.map(likeOf), now).best;
  return best ? fs.find((f) => f.id === best.id) ?? null : null;
}
const senior = (f: ProspectFindingRow) => isDecisionMaker(likeOf(f));
/** The best person: senior decision-makers first, those with a usable email first among them (then by the ICP's role order), then other named employees. */
function bestPerson(fs: ProspectFindingRow[]): ProspectFindingRow | null {
  return fs.filter((f) => f.kind === "decision_maker").sort((a, b) => {
    if (senior(a) !== senior(b)) return senior(a) ? -1 : 1;
    const ra = Number((a.meta as any)?.rank ?? 99), rb = Number((b.meta as any)?.rank ?? 99);
    const va = usableEmailStatus((a.meta as any)?.emailStatus) ? 0 : 1, vb = usableEmailStatus((b.meta as any)?.emailStatus) ? 0 : 1;
    // A decision-maker who can be written to beats a slightly better-placed title who can't.
    return va - vb || ra - rb || (a.status === "confirmed" ? -1 : 1);
  })[0] ?? null;
}

const MAILBOX_ORDER: MailboxKind[] = ["named", "owner", "unnamed", "free", "shared"];
/** The most personal of the addresses their site shows: "shared" only when every one of them is a shared inbox. */
function bestMailbox(fs: ProspectFindingRow[]): MailboxKind | null {
  const kinds = fs.filter((f) => f.kind === "fact" && f.type === "business_email" && f.status === "confirmed").map((f) => mailboxKind(f.value));
  return MAILBOX_ORDER.find((k) => kinds.includes(k)) ?? null;
}

/** The lead list's contact line (ProspectCard.reach), from confirmed findings only. */
function reachOf(fs: ProspectFindingRow[], person: ProspectFindingRow | null): ProspectCard["reach"] {
  const meta = (f: ProspectFindingRow | null) => ((f?.meta ?? {}) as Record<string, unknown>);
  const withEmail = bestPerson(fs.filter((f) => f.kind === "decision_maker" && typeof meta(f).email === "string" && usableEmailStatus(meta(f).emailStatus)));
  const who = withEmail ?? person;
  const name = typeof meta(who).name === "string" ? String(meta(who).name) : null;
  const mails = fs.filter((f) => f.kind === "fact" && f.type === "business_email" && f.status === "confirmed").map((f) => ({ address: f.value, kind: mailboxKind(f.value) }));
  const company = MAILBOX_ORDER.map((k) => mails.find((m) => m.kind === k)).find(Boolean) ?? null;
  return {
    person: name ? { name, title: typeof meta(who).title === "string" ? String(meta(who).title) : null } : null,
    email: withEmail ? String(meta(withEmail).email) : company?.address ?? null,
    emailKind: withEmail ? "person" : company?.kind ?? null,
    phone: fs.find((f) => f.kind === "fact" && f.type === "business_phone" && f.status === "confirmed")?.value ?? null,
  };
}

export function prospectCard(p: ProspectRow, fs: ProspectFindingRow[], now: Date, item?: { id: number; stage: string; errorCode: string | null }): ProspectCard {
  const prof = (p.profile ?? {}) as Record<string, { value: string } | undefined>;
  const reason = (item?.stage === "rejected" ? item.errorCode : p.status === "rejected" ? p.rejectReason : null) as RejectReason | null;
  const sig = bestSignal(fs, now), person = bestPerson(fs);
  const opp = fs.filter((f) => f.kind === "opportunity").sort((a, b) => (a.confidence === "medium" ? -1 : 1) - (b.confidence === "medium" ? -1 : 1))[0] ?? null;
  const fit = (p.fit as any) ?? null;
  // Worked out again from the stored evidence (pure, cheap), so the card always says what the evidence says today. `ready` stays the stored flag the run counted.
  const r = readiness({ verified: !!p.verifiedAt && p.status !== "rejected", fitVerdict: fit?.verdict ?? null, findings: fs.map(likeOf), now });
  const classification: ProspectClass = p.status === "rejected" && r.classification !== "not_a_fit" ? "insufficient_evidence" : p.ready ? "ready" : r.classification === "ready" ? "qualified" : r.classification;
  return {
    id: p.id, runItemId: item?.id, name: p.name, domain: p.domain, website: p.website, status: p.status, stage: item?.stage, rejectReason: reason, rejectLabel: reason ? REJECT_LABEL[reason] ?? reason : null,
    score: (p.score as any) ?? null, ready: p.ready, fit: fit ? { verdict: fit.verdict, headline: fit.headline, signals: fit.signals ?? [] } : null,
    classification, classificationLabel: PROSPECT_CLASS_LABEL[classification], timing: r.timing, timingLabel: TIMING_LABEL[r.timing], blockers: r.missing,
    profile: { industry: prof.industry?.value ?? null, location: prof.location?.value ?? null, country: prof.country?.value ?? null, employees: prof.team_size?.value ?? null, serves: prof.target_customers?.value ?? null },
    whyNow: sig ? evidenceOf(sig, now) : null, opportunity: opp ? evidenceOf(opp, now) : null, decisionMaker: person && senior(person) ? evidenceOf(person, now) : null, contactPerson: person && !senior(person) ? evidenceOf(person, now) : null,
    evidenceCount: fs.filter((f) => f.kind !== "opportunity" && f.kind !== OUTSIDE_KIND).length, leadId: p.leadId, researched: fs.some((f) => f.batch === "research"),
    contact: fs.some((f) => hasVerifiedEmail(likeOf(f))) ? "verified"
      : fs.some((f) => (f.kind === "fact" && f.type === "business_email" && f.status === "confirmed") || isContactFormRoute(likeOf(f))) ? "public" : "none",
    inbox: bestMailbox(fs),
    reach: reachOf(fs, person),
    siteSignals: fs.filter((f) => f.kind === "fact" && f.type === "site_signal").map((f) => f.value),
    signalTypes: Array.from(new Set(fs.filter((f) => f.kind === "signal" && f.status === "confirmed" && isSignalType(f.type) && signalDating(likeOf(f), now).band !== "stale").map((f) => f.type))),
  };
}

export async function getRun(user: Who, id: string, d: Partial<PipelineDeps> = {}): Promise<Result<{ run: RunView; prospects: ProspectCard[] }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = readGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const run = await deps.store.getRun(orgId, id);
  if (!run) return fail(404, "not_found", "That search isn't in your workspace.");
  if (run.status === "running") (deps.kick ?? (() => outboundRunner.kick()))();
  const items = await deps.store.runItems(orgId, id);
  const fs = await deps.store.findingsFor(orgId, items.map((i) => i.prospectId));
  const by = new Map<number, ProspectFindingRow[]>();
  for (const f of fs) { const a = by.get(f.prospectId) ?? []; a.push(f); by.set(f.prospectId, a); }
  const now = deps.now();
  const verdicts = await feedbackFor(orgId, items.map((i) => i.prospectId));
  const cards = items.map((i) => ({ ...prospectCard(i.prospect, by.get(i.prospectId) ?? [], now, i), feedback: verdicts?.get(i.prospectId) ?? null }))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || Number(!!b.score) - Number(!!a.score) || (b.score?.total ?? -1) - (a.score?.total ?? -1) || Number(!a.rejectReason) - Number(!b.rejectReason));
  return { ok: true, run: runView(run), prospects: cards };
}

export interface StoredAngle { problem: string; opportunity: string; positioning: string; targetPerson: string | null; reason: string; evidenceIds: number[]; confidence: "low" | "medium"; plan?: OpportunityPlan | null; promptVersion?: string; at?: string }
export interface ProspectBrief { prospect: ProspectCard; facts: Evidence[]; signals: Evidence[]; people: Evidence[]; inferences: Evidence[]; opportunities: Evidence[];
  /** What other sites say about the company (shared/outside-research.ts): unverified, shown apart, read by nothing else. */
  outside: Evidence[]; sources: { provider: string; query: string; url: string; title: string }[]; angle: StoredAngle | null; providers: { contact: boolean };
  /** The angle's opportunity score (shared/opportunity-score.ts), worked out again from today's evidence; null without an angle. */
  opportunityScore: OpportunityScore | null }

/* ── the person's verdict on a prospect (shared/prospect-feedback.ts) ───── */

/** The verdicts on these prospects, or null when feedback isn't set up (or can't be read): never a reason to fail the page. */
async function feedbackFor(orgId: string, ids: number[]): Promise<Map<number, FeedbackRecord> | null> {
  try {
    const m = await import("./prospect-feedback");
    if (!(await m.prospectFeedbackReady())) return null;
    return await m.feedbackStore.forProspects(orgId, ids);
  } catch { return null; }
}

/**
 * Records (or with null clears) the person's verdict on a prospect of their workspace, with an optional reason. Keep and
 * Maybe change nothing else; Reject sets the company aside in this workspace's later searches (shared/prospect-feedback.ts).
 */
export async function setProspectFeedback(user: Who, id: number, value: unknown, d: Partial<PipelineDeps> = {}, reasonRaw: unknown = null): Promise<Result<{ feedback: FeedbackRecord | null }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  if (value !== null && !isProspectFeedback(value)) return fail(400, "invalid", "Choose Keep, Maybe or Reject.");
  const orgId = user.organizationId!;
  if (!(await deps.store.getProspect(orgId, id))) return fail(404, "not_found", "That company isn't in your workspace.");
  let m: typeof import("./prospect-feedback");
  try { m = await import("./prospect-feedback"); if (!(await m.prospectFeedbackReady())) throw new Error("not set up"); }
  catch { return fail(503, "FEEDBACK_NOT_SETUP", "Feedback on prospects isn't set up on this server yet."); }
  const reason = value === null ? null : cleanReason(reasonRaw);
  await m.feedbackStore.set({ orgId, prospectId: id, value, reason, userId: user.id, now: deps.now() });
  return { ok: true, feedback: value === null ? null : { value, reason } };
}

/** The stored angle scored against the findings it cites, as they stand now (a finding that is gone cites nothing). */
function opportunityScoreOf(p: ProspectRow, ev: Evidence[]): OpportunityScore | null {
  const a = p.angle as StoredAngle | null;
  if (!a || !Array.isArray(a.evidenceIds)) return null;
  const byId = new Map(ev.map((e) => [e.id, e]));
  const cited: CitedFinding[] = a.evidenceIds.map((id) => byId.get(id)).filter((e): e is Evidence => !!e).map((e) => ({
    id: e.id, kind: e.kind, type: e.type, status: e.status, url: e.url, quote: e.quote, dated: !!e.date, timing: e.timing,
  }));
  return scoreOpportunity({ cited, fitVerdict: (p.fit as any)?.verdict ?? null, plan: a.plan ?? null, weights: weightsFrom(process.env.OPPORTUNITY_WEIGHTS) });
}

export async function getProspect(user: Who, id: number, d: Partial<PipelineDeps> = {}): Promise<Result<{ brief: ProspectBrief }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = readGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  const fs = await deps.store.findings(orgId, id);
  const now = deps.now();
  const ev = fs.map((f) => evidenceOf(f, now));
  const verdicts = await feedbackFor(orgId, [p.id]);
  return {
    ok: true,
    brief: {
      prospect: { ...prospectCard(p, fs, now), feedback: verdicts?.get(p.id) ?? null },
      facts: ev.filter((e) => e.kind === "fact" && e.status === "confirmed"),
      signals: ev.filter((e) => e.kind === "signal"),
      people: ev.filter((e) => e.kind === "decision_maker").sort((a, b) => Number(!!b.senior) - Number(!!a.senior) || Number((a.meta as any)?.rank ?? 99) - Number((b.meta as any)?.rank ?? 99)),
      inferences: ev.filter((e) => e.kind === "fact" && e.status !== "confirmed"),
      opportunities: ev.filter((e) => e.kind === "opportunity"),
      outside: ev.filter((e) => e.kind === OUTSIDE_KIND),
      sources: (p.sources as ProspectBrief["sources"]) ?? [], angle: (p.angle as StoredAngle | null) ?? null, providers: { contact: !!deps.contact },
      opportunityScore: opportunityScoreOf(p, ev),
    },
  };
}

/* ── 4. on-demand intelligence ──────────────────────────────────────────── */

async function runFor(orgId: string, prospectId: number, runId: unknown, deps: PipelineDeps): Promise<ProspectRunRow | null> {
  if (typeof runId !== "string" || !runId) return null;
  const run = await deps.store.getRun(orgId, runId);
  if (!run) return null;
  const items = await deps.store.runItems(orgId, runId);
  return items.some((i) => i.prospectId === prospectId) ? run : null;
}

/** Companies being researched on demand right now, per workspace: each holds a slot until its result is stored, so several
 *  asked for at once can't all take the last one. One check at a time per workspace. */
const researching = new Map<string, Set<number>>();
const slotChecks = new Map<string, Promise<unknown>>();
async function claimResearchSlot(orgId: string, id: number, used: () => Promise<number>, max: number): Promise<(() => void) | "busy" | null> {
  const check = (slotChecks.get(orgId) ?? Promise.resolve()).catch(() => {}).then(async () => {
    const mine = researching.get(orgId) ?? new Set<number>();
    if (mine.has(id)) return "busy" as const;
    if ((await used()) + mine.size >= max) return null;
    researching.set(orgId, mine.add(id));
    return () => { mine.delete(id); if (!mine.size) researching.delete(orgId); };
  });
  slotChecks.set(orgId, check);
  try { return await check; } finally { if (slotChecks.get(orgId) === check) slotChecks.delete(orgId); }
}

/** Research a prospect again, now, ignoring the cache (the person asked). Synchronous: one page set, one model call. */
export async function researchProspect(user: Who, id: number, runId: unknown, d: Partial<PipelineDeps> = {}): Promise<Result<{ brief: ProspectBrief }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  if (p.status === "rejected") return fail(409, "rejected", `This company was set aside: ${REJECT_LABEL[(p.rejectReason ?? "failed") as RejectReason] ?? "it couldn't be checked"}.`);
  const run = await runFor(orgId, id, runId, deps);
  if (!run) return fail(404, "not_found", "Open this company from one of your searches to research it.");
  // The FIRST research of a company nobody researched yet — from a bulk list, or left over from a search — spends one
  // researched-leads slot, the same count a search is held to. Researching it again later is free.
  let release = () => {};
  if (!p.researchedAt) {
    const tier = await outboundTier(user);
    const plan = outboundAllowance(tier);
    const since = new Date(deps.now().getTime() - OUTBOUND_WINDOW_DAYS * DAY);
    const slot = await claimResearchSlot(orgId, id, () => deps.store.prospectsHeldSince(orgId, since), plan.monthlyProspects);
    if (slot === "busy") return fail(409, "researching", "This company is being researched now. Open it again in a moment.");
    if (!slot) {
      return tier === "free"
        ? fail(402, "NO_CREDITS", `You've researched the free plan's ${plan.monthlyProspects} companies for this 30-day period. Upgrade for more.`, { feature: "outbound" })
        : fail(429, "prospect_allowance", `You've researched the ${plan.monthlyProspects} companies included in your plan for this 30-day period. More free up as earlier research passes 30 days.${upgradeHint(tier)}`);
    }
    release = slot;
  }
  const icp = run.icp as Icp;
  const ctxRun = { id: run.id, organizationId: orgId, createdByUser: user.id };
  try {
    if (!(p.profile && Object.keys(p.profile as object).length)) await enrichOne(ctxRun, icp, null, deps, p);
    const fresh = (await deps.store.getProspect(orgId, id))!;
    const saved = await savedProfile(orgId);
    const r = await researchOne(ctxRun, icp, null, deps, { force: true, prospect: fresh, offer: saved?.about ?? null });
    if (!r) return fail(502, "unreachable", "The company's website didn't load. Try again later.");
  } catch (e) {
    const f = capFail(e, "signals");
    if (f) return f;
    agentLog("error", { errorType: (e as Error)?.name ?? "Error", where: "outbound_research" });
    return fail(502, "model_unavailable", "The research didn't finish. Try again in a moment.");
  } finally {
    release();
  }
  return getProspect(user, id, d);
}

/**
 * Looks OUTSIDE the company's own website: one web search for what other sites say about it (funding, hiring, a
 * launch, a partnership, an expansion, a leadership change). On demand only, one company at a time — never part of
 * a run — because it is a billed search and most companies have nothing written about them.
 *
 * No model reads the results: shared/outside-research.ts keeps a result only when it names the company and reads
 * like a business event. What is kept is stored as its own kind of finding that nothing else reads, so it cannot
 * make a prospect "Ready", change its score or reach a drafted message; it is shown apart, as unverified.
 *
 * The search is reserved against the same budgets as any Client Radar web search (the workspace's daily searches,
 * the platform's daily cap, the workspace's spend ceiling) and settled with what really happened.
 */
export async function researchOutside(user: Who, id: number, d: Partial<PipelineDeps> = {}): Promise<Result<{ brief: ProspectBrief; found: number; read: number }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  if (p.status === "rejected") return fail(409, "rejected", `This company was set aside: ${REJECT_LABEL[(p.rejectReason ?? "failed") as RejectReason] ?? "it couldn't be checked"}.`);
  const providers = await deps.searchProviders();
  // The provider that can limit a search to the last year, when there is one: old news is not a reason to get in touch.
  const provider = providers.find((x) => x.name === "tavily") ?? providers[0];
  if (!provider) return fail(503, "DISCOVERY_NOT_SETUP", "Web search isn't set up on this server yet.");
  const now = deps.now();
  if ((await deps.store.countProviderCalls({ orgId, operation: "search", since: new Date(now.getTime() - DAY) })) >= dailySearchLimit(orgId)) return fail(429, "daily_limit", "Today's web searches for this workspace are used. Try again tomorrow.");
  let reservation: number | null | "workspace" | "org";
  try {
    reservation = await deps.store.reserveSearch({
      orgId, runId: null, provider: provider.name, costMicroUsd: costMicroUsd(provider.name), limit: globalSearchLimit(), since: utcDayStart(now), now,
      // Outside lookups share the platform's daily search cap (30 for everyone), so each workspace gets a small
      // share, checked in the same transaction: one workspace must not use the day up for every other customer.
      org: { limit: dailyOutsideLimit(orgId), since: new Date(now.getTime() - DAY), nullRunOnly: true },
      workspace: { since: new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY), maxMicroUsd: await workspaceCeilingMicroUsd(orgId, process.env, now) },
    });
  } catch { return fail(503, "cap_unavailable", "The search allowance couldn't be checked just now, so nothing was searched. Try again in a moment."); }
  if (reservation === null) return fail(429, "global_limit", "Today's web searches are used up. Try again tomorrow.");
  if (reservation === "org") return fail(429, "daily_limit", `You've used today's ${dailyOutsideLimit(orgId)} outside lookups for this workspace. Try again tomorrow.`);
  if (reservation === "workspace") return fail(429, "workspace_budget", "This workspace's usage for the last 30 days has reached its limit. It frees up as earlier usage passes 30 days.");
  let results: { url: string; title: string; snippet?: string }[];
  try { results = await settledSearch(deps, reservation, provider.name, () => provider.search(outsideQuery(p.name, p.domain), { count: 10, recency: "year" })); }
  catch (e) {
    agentLog("error", { errorType: (e as Error)?.name ?? "Error", where: "outbound_outside" });
    return fail(502, "search_unavailable", "The web search didn't finish, so nothing was changed. Try again in a moment.");
  }
  const found = outsideFindings(results, { name: p.name, domain: p.domain, now });
  // Replaces the last look: what the web said then is not kept beside what it says now.
  await deps.store.saveStep({ orgId, prospectId: p.id, batch: OUTSIDE_BATCH, now, findings: found.map((f) => ({
    kind: OUTSIDE_KIND, type: f.type, value: f.value, status: "inferred", sourceUrl: f.url, sourceType: "web", quote: f.quote, observedAt: f.observedAt, confidence: "low",
    meta: { label: f.label, publisher: f.publisher, datePrecision: f.datePrecision },
  })) });
  const brief = await getProspect(user, id, d);
  return brief.ok ? { ok: true, brief: brief.brief, found: found.length, read: results.length } : brief;
}

/** Named people at the company from the connected contact provider, with the provider's own verification status. */
export async function findContacts(user: Who, id: number, runId: unknown, d: Partial<PipelineDeps> = {}, opts: { force?: boolean } = {}): Promise<Result<{ brief: ProspectBrief; found: number; lookedUpAt?: string }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  if (!deps.contact) return fail(503, "CONTACTS_NOT_SETUP", "No contact data provider is connected. People named on the company's own website are shown after research.");
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  // A paid lookup for a company that was set aside would pay to contact someone who will not be contacted.
  if (p.status === "rejected") return fail(409, "rejected", "That company was set aside, so no contact lookup was made.");
  const run = await runFor(orgId, id, runId, deps);
  const now = deps.now();
  // Looked up in the last 30 days → serve what was found then, free. A second click must not quietly
  // spend another scarce lookup and overwrite the people it already paid for (pass force for a fresh one).
  if (!opts.force) {
    const prior = (await deps.store.findings(orgId, id)).filter((f) => f.batch === "contact" && f.retrievedAt && now.getTime() - f.retrievedAt.getTime() < 30 * DAY);
    if (prior.length) {
      const b0 = await getProspect(user, id, d);
      return b0.ok ? { ok: true, brief: b0.brief, found: prior.length, lookedUpAt: prior[0].retrievedAt!.toISOString() } : b0;
    }
  }
  // One atomic reservation covers the provider's real quota (site-wide, monthly), this workspace's daily
  // share and its spend ceiling — parallel clicks can't slip past any of them. Failures free their slot (contact-lookup.ts).
  const { lookupContacts } = await import("./contact-lookup");
  const r = await lookupContacts(deps, { orgId, prospect: p, runId: run?.id ?? null, icp: run ? (run.icp as Icp) : null, now });
  if (!r.ok) {
    if (r.code === "cap_unavailable") return fail(503, "cap_unavailable", "The lookup allowance couldn't be checked just now, so nothing was spent. Try again in a moment.");
    if (r.code === "global_limit") return fail(429, "global_limit", "This month's shared contact lookups are used up across DealInSec. They free up as earlier lookups pass 30 days.");
    if (r.code === "daily_limit") return fail(429, "daily_limit", `You've used today's ${dailyContactLimit(orgId)} contact lookups. Try again tomorrow.`);
    if (r.code === "workspace_budget") return fail(429, "workspace_budget", "This workspace's usage for the last 30 days has reached its limit. It frees up as earlier usage passes 30 days.");
    if (r.code === "provider_quota") return fail(429, "provider_quota", "The contact provider's own monthly lookups are used up. They come back when its billing month resets — no lookup was charged to you.");
    if (r.code === "provider_key_refused") return fail(503, "provider_key_refused", "The contact data connection isn't working right now (the key was refused). No lookup was spent.");
    if (r.code === "not_setup") return fail(503, "CONTACTS_NOT_SETUP", "No contact data provider is connected. People named on the company's own website are shown after research.");
    return fail(502, "provider_unavailable", "The contact data service didn't answer. Nothing was spent — try again later.");
  }
  const b = await getProspect(user, id, d);
  return b.ok ? { ok: true, brief: b.brief, found: r.found } : b;
}

/** The outreach angle: from stored findings only (cited by id), checked by code before it is kept. */
export async function generateAngle(user: Who, id: number, d: Partial<PipelineDeps> = {}): Promise<Result<{ brief: ProspectBrief }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  // Site-markup observations (an old copyright year, no mobile viewport) are hints, never a need: they stay in the brief
  // but don't become the reason to write (live review, Oct 20: an angle built on a copyright line).
  const fs = (await deps.store.findings(orgId, id)).filter((f) => f.kind !== "decision_maker" && f.type !== "site_signal" && (f.kind !== "signal" || signalDating(likeOf(f), deps.now()).band !== "stale"));
  if (!fs.some((f) => f.kind === "signal" || f.kind === "opportunity" || f.type === "pain_point")) return fail(422, "no_evidence", "There's nothing yet that says why to reach out now. Research the company first.");
  const people = (await deps.store.findings(orgId, id)).filter((f) => f.kind === "decision_maker").map((f) => String((f.meta as any)?.name ?? f.value.split(",")[0]));
  const saved = await savedProfile(orgId);
  // What the salesperson sells, in their own words (the ideal client profile): the only basis for a solution or a sample.
  const offer = [saved?.about?.trim() ?? "", saved?.services?.length ? `Services: ${saved.services.join(", ")}` : ""].filter(Boolean).join("\n") || null;
  const now = deps.now();
  const list = fs.map((f) => ({ id: f.id, label: f.kind === "signal" ? `Signal (${isSignalType(f.type) ? SIGNAL_LABEL[f.type] : f.type})` : f.kind === "opportunity" ? "Opportunity" : LABEL[f.type] ?? f.type, value: f.value, inferred: f.status !== "confirmed", timing: f.kind === "signal" ? signalTiming(likeOf(f), now) : undefined }));
  let angle: Angle | null = null, why = "";
  try {
    // A second try when the angle failed, or passed without a usable plan; an angle with a plan is never replaced by one without.
    for (let attempt = 0; attempt < 2 && !angle?.plan; attempt++) {
      const reply = await deps.chat({ task: "angle", orgId, userId: user.id, promptVersion: PROMPT_VERSIONS.angle },
        [{ role: "system", content: angleSystemPrompt() }, { role: "user", content: angleUserMessage(p.name, offer, list, people) }], { maxTokens: 4000 });
      const r = normalizeAngle(parseJsonObject(reply.content), { allowedIds: list.map((x) => x.id), people, siteHost: p.domain });
      if (r.angle && (!angle || r.angle.plan)) angle = r.angle;
      why = r.reason ?? why;
    }
  } catch (e) {
    const f = capFail(e, "angle");
    if (f) return f;
    return fail(502, "model_unavailable", "The angle couldn't be written. Try again in a moment.");
  }
  if (!angle) return fail(422, "angle_rejected", "The suggested angle didn't pass the checks, so it wasn't kept. Try again.", { why });
  // With no offer stated, the model can't know what fits the salesperson: the match is unknown and no sample is kept
  // (a sample would commit them to work they never said they do).
  if (!offer && angle.plan) angle = { ...angle, plan: { ...angle.plan, serviceMatch: "unknown", demo: null } };
  await deps.store.updateProspect(orgId, id, { angle: { ...angle, promptVersion: PROMPT_VERSIONS.angle, at: deps.now().toISOString() }, updatedAt: deps.now() });
  return getProspect(user, id, d);
}

/* ── 5. into the CRM ─────────────────────────────────────────────────────── */

const CLAIM_FIELD: Record<string, string> = { HIRING: "hiring", FUNDING: "funding", NEW_SERVICE: "launch" };

/**
 * Adds a prospect to Leads through the normal lead service (its duplicate rules apply), then copies the evidence into
 * the lead's facts once. A named contact's email is set on the lead ONLY when the person chose that contact here.
 */
export async function addToLeads(user: Who, id: number, raw: { contactFindingId?: unknown } = {}, d: Partial<PipelineDeps> = {}): Promise<Result<{ leadId: number; existing: boolean }>> {
  const deps = { ...pipelineDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const orgId = user.organizationId!;
  const p = await deps.store.getProspect(orgId, id);
  if (!p) return fail(404, "not_found", "That company isn't in your workspace.");
  if (p.leadId) return { ok: true, leadId: p.leadId, existing: true };
  if (p.status === "rejected") return fail(409, "rejected", "This company was set aside, so it can't be added as a lead.");
  const fs = await deps.store.findings(orgId, id);
  const prof = (p.profile ?? {}) as Record<string, { value: string } | undefined>;
  const chosen = typeof raw.contactFindingId === "number" ? fs.find((f) => f.id === raw.contactFindingId && f.kind === "decision_maker") : undefined;
  if (raw.contactFindingId !== undefined && !chosen) return fail(400, "invalid", "That contact isn't one of this company's people.");
  // The person's chosen contact first. Without one, prefer a person whose address the provider itself verified
  // (that lookup was paid for — the one-click add must not drop it) or the company printed on its own site, then the best
  // person named on their site.
  const verifiedProvider = bestPerson(fs.filter((f) => (f.meta as any)?.email && usableEmailStatus((f.meta as any)?.emailStatus)));
  const top = chosen ?? verifiedProvider ?? bestPerson(fs.filter((f) => f.status === "confirmed"));
  const meta = (top?.meta ?? {}) as Record<string, any>;
  const score = p.score as any;
  const fields = {
    companyName: p.name, website: p.website, industry: prof.industry?.value?.slice(0, 80), location: [prof.location?.value, prof.country?.value].filter(Boolean).join(", ").slice(0, 80) || undefined,
    sizeHint: prof.team_size?.value?.slice(0, 60), fitSummary: [(p.fit as any)?.headline, prof.target_customers?.value ? `Serves ${prof.target_customers.value}` : null].filter(Boolean).join(" ").slice(0, 1000) || undefined,
    contactName: meta.name?.slice(0, 100), contactRole: meta.title?.slice(0, 100),
    // Only an address the provider itself verified or the company printed for this person, and only that person's.
    contactEmail: meta.email && usableEmailStatus(meta.emailStatus) ? String(meta.email) : undefined,
    contactSource: top ? (top.sourceType === "website" ? `Named on ${top.sourceUrl ?? "their website"}`.slice(0, 200) : `${meta.provider ?? "provider"} (${meta.emailStatus ?? "unverified"})`) : undefined,
  };
  const created = await createLead(user, fields, { source: "outbound", actor: "user" });
  if (!created.ok) {
    if (created.code === "duplicate" && typeof created.existingId === "number") { await deps.store.linkLead(orgId, id, created.existingId); return { ok: true, leadId: created.existingId, existing: true }; }
    return created;
  }
  const leadId = created.lead.id;
  if (!(await deps.store.linkLead(orgId, id, leadId))) return { ok: true, leadId, existing: false };
  for (const f of fs) {
    if (f.kind === "opportunity" && !f.value) continue;
    // A named employee who is not a senior decision-maker is copied as a contact person, which the lead score does not count as a decision-maker.
    const field = f.kind === "signal" ? CLAIM_FIELD[f.type] ?? "recent_news" : f.kind === "decision_maker" ? (senior(f) ? "decision_maker" : "contact_person") : f.kind === "opportunity" ? "opportunity" : f.type;
    const value = f.kind === "signal" ? `${isSignalType(f.type) ? SIGNAL_LABEL[f.type] : f.type}: ${f.value}` : f.value;
    // A contact form goes to the lead as confirmed only when the page reader confirmed it (R1); otherwise as a guess.
    const confirmed = f.status === "confirmed" && !!f.sourceUrl && !!f.quote && f.quote.length >= 8 && (f.type !== "contact_form" || isContactFormRoute(likeOf(f)));
    await addClaim(user, leadId, { field, value: value.slice(0, 400), status: confirmed ? "confirmed" : "inferred", ...(f.sourceUrl ? { evidenceUrl: f.sourceUrl } : {}), ...(f.quote && f.quote.length >= 8 ? { evidenceSnippet: f.quote.slice(0, 500) } : {}) }, { actor: "agent" });
  }
  await addNote(user, leadId, `Added from Client Radar${score ? ` (score ${score.total}/100)` : ""}. Evidence copied to Facts.`, { actor: "user" });
  return { ok: true, leadId, existing: false };
}
