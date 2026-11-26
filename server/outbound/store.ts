/**
 * Database store for Client Radar. Tests replace this module (eval/world-mocks.ts). Every query that a person's
 * request can reach is scoped by organization. The runner's claim is deliberately global (it serves every
 * workspace) and returns the run, whose organization then scopes everything else.
 */
import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "../db";
import {
  llmCalls, prospectFindings, prospectRunItems, prospectRuns, prospects, providerCalls,
  type ProspectFindingRow, type ProspectRow, type ProspectRunItemRow, type ProspectRunRow,
} from "@shared/schema";
import type { Provenance } from "@shared/prospect";
import type { RunMode } from "@shared/outbound-plans";
import { tablesReadyCheck } from "../leads/ready";
import { clipCodeOrNull } from "@shared/error-code";
import { WORKSPACE_SPEND_LOCK, workspaceSpendTx, type WorkspaceCeiling } from "../llm/trace-store";
import { consumeCreditTx, creditBalances, undoCreditConsume } from "../billing/credits";
import { runCountsTowardLimit } from "@shared/outbound-usage";

/** The feature needs its own five tables and the model trace (allowances are counted from it). */
export const prospectsTablesReady = tablesReadyCheck(["prospect_runs", "prospects", "prospect_run_items", "prospect_findings", "provider_calls", "llm_calls"]);

/** A run as its worker claimed it. `fence` is the claim number: every fenced write must still match it, so a worker whose lease was taken over can no longer change the run. It is kept apart from `attempts` on purpose (a refreshed row would otherwise adopt the new holder's value). */
export type ClaimedRun = ProspectRunRow & { fence: number };


export class RunActive extends Error { constructor(public runId: string) { super("a run with this ICP is already in progress"); } }
/** createRun refused: the workspace already has `max` counting runs since `since` (the limit at index `index`). */
export class RunLimitReached extends Error { constructor(public index: number) { super("run limit reached"); } }

export interface NewRun {
  id: string; orgId: string; userId: string; by: "user" | "agent"; request: string; icp: unknown; quantity: number;
  idemKey: string; queries: unknown[]; now: Date;
  /** "deep" (the full pipeline) or "list" (a bulk sweep that stops after verification). Omitted means deep. */
  mode?: RunMode;
  /**
   * Checked under a per-workspace lock together with the insert, so concurrent starts can't both fit under a limit.
   * `mode` counts only runs of that kind, which is what keeps the deep-search and list-sweep allowances separate; a
   * limit without one (the daily cap) counts every run.
   */
  limits?: { since: Date; max: number; mode?: RunMode; /** The plan's own monthly search window: counted WITHOUT credit-funded runs, and when it is full a purchased credit of this cost pays for the run (funded_by = 'credit'). */ credit?: { cost: number } }[];
  /**
   * The researched-prospects allowance, under the same lock: a running search holds its requested number, a finished one
   * counts what it really researched (never more than it asked for). The new run is trimmed to what's left; at zero
   * createRun throws RunLimitReached with index = limits.length. List sweeps research nothing, so they hold none of it
   * and never pass this.
   */
  prospects?: { since: Date; max: number };
  /** Inserted already finished (a local search: its results are shown, never stored), with these counters. */
  finished?: { counters: Record<string, unknown> };
  /** Held from the runner until then (a run whose companies are added right after it is created); release with setLease(id, 0, null). */
  holdUntil?: Date;
}
export interface NewFinding {
  kind: string; type: string; value: string; status: string; sourceUrl: string | null; sourceType: string; quote: string | null;
  contentHash?: string | null; observedAt?: Date | null; confidence?: string; meta?: Record<string, unknown>;
  /** Supporting findings: ids already stored, or positions of earlier entries in the same list. */
  supports?: { findingId?: number; local?: number }[];
}
export type ItemWithProspect = ProspectRunItemRow & { prospect: ProspectRow };

export interface OutboundStore {
  createRun(r: NewRun): Promise<ProspectRunRow>; // throws RunActive (the same ICP is already running) or RunLimitReached
  getRun(orgId: string, id: string): Promise<ProspectRunRow | null>;
  listRuns(orgId: string, limit: number): Promise<ProspectRunRow[]>;
  /** Runs started since `since`, newest first, at most `limit` (the usage view's rolling window). */
  listRunsSince(orgId: string, since: Date, limit: number): Promise<ProspectRunRow[]>;
  /** Runs counting toward a limit since `since`; with `mode`, only that kind (the two allowances are counted apart). */
  countRunsSince(orgId: string, since: Date, mode?: RunMode, planOnly?: boolean): Promise<number>;
  /** Usable purchased search credits (optional: a store without credits behaves as "none"). */
  creditBalance?(orgId: string, now: Date): Promise<number>;
  /** Researched prospects this workspace's runs hold or used since `since` (see NewRun.prospects). */
  prospectsHeldSince(orgId: string, since: Date): Promise<number>;
  /** A finished run's counters replaced (a local search that failed is set to searched: 0, so it isn't charged). */
  settleFinishedRun(orgId: string, id: string, counters: Record<string, unknown>, errorCode: string | null): Promise<void>;
  /** This workspace's prospects with these domains, or whose provenance carries these place IDs. */
  prospectsByDomains(orgId: string, domains: string[]): Promise<{ id: number; domain: string; leadId: number | null }[]>;
  prospectsByPlaceIds(orgId: string, placeIds: string[]): Promise<{ id: number; placeId: string; leadId: number | null }[]>;
  /** One atomic claim of a running run whose lease is free (or expired). */
  claimRun(now: Date, leaseMs: number): Promise<ClaimedRun | null>;
  /** Changes a run only while this worker still holds it (claim number unchanged, run still running). False = not held any more. */
  updateRun(id: string, fence: number, set: Partial<ProspectRunRow>): Promise<boolean>;
  /** Renews (a later time), parks (a time up to a minute ahead) or releases (null) the lease; fenced like updateRun. */
  setLease(id: string, fence: number, until: Date | null): Promise<boolean>;
  /** Ends a run in ONE statement (stage, status, counters, cost, finish time, lease), fenced and only while it is running. */
  finishRun(orgId: string, id: string, fence: number, o: { status: "done" | "failed"; counters: unknown; costMicroUsd: number; errorCode: string | null; now: Date }): Promise<boolean>;
  /** The earliest time a running run's lease ends after `now` (a parked run to wake for), or null. */
  nextLeaseExpiry(now: Date): Promise<Date | null>;
  setRunStatus(orgId: string, id: string, from: string, to: string, now: Date, errorCode?: string | null): Promise<boolean>;

  /** Inserts the prospect, or merges new sources into the existing one for this organization and domain. */
  upsertProspect(orgId: string, p: { domain: string; name: string; website: string; sources: Provenance[] }, now: Date): Promise<ProspectRow>;
  getProspect(orgId: string, id: number): Promise<ProspectRow | null>;
  updateProspect(orgId: string, id: number, set: Partial<ProspectRow>): Promise<ProspectRow | null>;
  /** Sets lead_id only if it is still empty: the claim that stops two leads for one prospect. */
  linkLead(orgId: string, id: number, leadId: number): Promise<boolean>;
  prospectByLead(orgId: string, leadId: number): Promise<ProspectRow | null>;
  /** A prospect of this organization with this domain, or (no domain) this exact name, ignoring case. */
  prospectMatching(orgId: string, m: { domain: string | null; name: string }): Promise<ProspectRow | null>;
  /** Prospects whose name or domain contains the text (case-insensitive), newest first. */
  prospectsLike(orgId: string, text: string, limit: number): Promise<ProspectRow[]>;
  /** The organization's prospects for the workspace table, newest first (at most `limit`), each with the run that last touched it. */
  listProspects(orgId: string, limit: number): Promise<(ProspectRow & { latestRunId: string | null })[]>;

  addRunItem(i: { runId: string; orgId: string; prospectId: number; stage: string; now: Date }): Promise<void>;
  /** Items of a run in a stage, due now, best rank first. */
  itemsAt(runId: string, stage: string, limit: number, now: Date): Promise<ItemWithProspect[]>;
  runItems(orgId: string, runId: string): Promise<ItemWithProspect[]>;
  setItem(id: number, set: Partial<ProspectRunItemRow>): Promise<void>;

  findings(orgId: string, prospectId: number): Promise<ProspectFindingRow[]>;
  findingsFor(orgId: string, prospectIds: number[]): Promise<ProspectFindingRow[]>;
  /**
   * One transaction: replaces the findings a step wrote before (same batch), inserts the new ones (resolving
   * supports), updates the prospect and the run item. A crash leaves either all of it or none of it.
   */
  saveStep(o: { orgId: string; prospectId: number; batch: string; findings: NewFinding[]; prospect?: Partial<ProspectRow>; itemId?: number; item?: Partial<ProspectRunItemRow>; now: Date }): Promise<ProspectFindingRow[]>;

  recordProviderCall(r: { orgId: string; runId: string | null; provider: string; operation: string; ok: boolean; errorCode: string | null; latencyMs: number; costMicroUsd: number; now: Date }): Promise<void>;
  countProviderCalls(o: { orgId?: string; operation: string; since: Date }): Promise<number>;
  /**
   * The platform-wide search budget, atomically: if every workspace's searches since `since` (made, failed or in flight)
   * are fewer than `limit`, a provider_calls row is inserted as this search's reservation and its id returned; otherwise
   * null. Throws when the searches can't be counted (the caller refuses). The row is completed by settleProviderCall.
   */
  /** null = the platform-wide daily searches are used up; "workspace" = the workspace's spend ceiling would be passed. */
  reserveSearch(r: {
    orgId: string; runId: string | null; provider: string; costMicroUsd: number; limit: number; since: Date; now: Date; workspace?: WorkspaceCeiling;
    /** Default "search" (web search); "local_search" for Places, "contact" for people lookups — each counted on its own. */ operation?: string;
    /** A per-workspace cap on the same operation, checked in the same transaction (no parallel-request overshoot).
     *  nullRunOnly counts only calls outside a run (today: the on-demand "look outside" searches). */
    org?: { limit: number; since: Date; nullRunOnly?: boolean };
    /** false: failed calls don't consume the cap (a contact lookup that errors is not a Hunter search). Default true. */
    countFailures?: boolean;
  }): Promise<number | null | "workspace" | "org">;
  settleProviderCall(id: number, r: { ok: boolean; errorCode: string | null; latencyMs: number; costMicroUsd: number }): Promise<void>;
  runCostMicroUsd(runId: string): Promise<number>;
}

const due = (now: Date) => or(isNull(prospectRunItems.nextAttemptAt), lte(prospectRunItems.nextAttemptAt, now));

async function withProspects(rows: ProspectRunItemRow[], orgId?: string): Promise<ItemWithProspect[]> {
  if (!rows.length) return [];
  const ps = await db.select().from(prospects).where(and(inArray(prospects.id, rows.map((r) => r.prospectId)), orgId ? eq(prospects.organizationId, orgId) : undefined));
  const by = new Map(ps.map((p) => [p.id, p]));
  return rows.filter((r) => by.has(r.prospectId)).map((r) => ({ ...r, prospect: by.get(r.prospectId)! }));
}

/** Advisory-lock key for the platform-wide search budget (server/llm/trace-store.ts holds the model budget's). */
export const GLOBAL_SEARCH_BUDGET_LOCK = 7_310_002;
/** Advisory-lock namespace for starting a run; the second key is the workspace (hashtext of its id). */
export const RUN_START_LOCK = 7_310_003;
/** runCountsTowardLimit (shared/outbound-usage.ts), in SQL: a finished run that made no web search doesn't count. */
/** What one run holds of the researched-prospects allowance (shared/outbound-plans.ts), as SQL; prospectsHeld below is the same rule. */
const PROSPECTS_HELD = sql`CASE WHEN ${prospectRuns.mode} = 'list' THEN 0 WHEN ${prospectRuns.status} = 'running' THEN ${prospectRuns.quantity} ELSE LEAST(${prospectRuns.quantity}, COALESCE((${prospectRuns.counters}->>'researched')::int, 0)) END`;
const COUNTS_TOWARD_LIMIT = sql`(${prospectRuns.status} = 'running' OR COALESCE((${prospectRuns.counters}->>'searched')::int, 0) > 0)`;
/** Runs a purchased credit paid for are not part of the plan's rolling-window counts: the plan allowance and the credits stay separate. */
const PLAN_FUNDED = sql`${prospectRuns.fundedBy} IS DISTINCT FROM 'credit'`;

/** Closed without being researched in its own run: the marker finalize leaves, or the reason the run stopped early. */
const UNRESEARCHED_CODES = ["not_researched", "daily_limit", "global_limit", "workspace_budget", "cap_unavailable", "cancelled", "search_unavailable", "failed", "budget"];

/**
 * Researched leads used in the window, the one count every check and the usage view share:
 *   - what each search holds (a running one its requested number, a finished one what it researched). Counted whether or
 *     not it made a web search: the websites of picked map listings are researched without one.
 *   - companies a person researched one at a time that no search of the window researched: from a bulk list, or left
 *     over from a search. Once per company, and not again for the search that researched it.
 */
async function researchedLeadsUsed(q: Pick<typeof db, "select">, orgId: string, since: Date): Promise<number> {
  const [held] = await q.select({ n: sql<number>`COALESCE(sum(${PROSPECTS_HELD}), 0)::int` }).from(prospectRuns)
    .where(and(eq(prospectRuns.organizationId, orgId), gte(prospectRuns.createdAt, since), PLAN_FUNDED));
  const [one] = await q.select({ n: sql<number>`count(*)::int` }).from(prospects).where(and(
    eq(prospects.organizationId, orgId), gte(prospects.researchedAt, since),
    sql`NOT EXISTS (SELECT 1 FROM ${prospectRunItems} i JOIN ${prospectRuns} r ON r.id = i.run_id
      WHERE i.organization_id = ${prospects.organizationId} AND i.prospect_id = ${prospects.id} AND r.mode <> 'list' AND i.stage = 'done'
        AND (i.error_code IS NULL OR i.error_code NOT IN (${sql.join(UNRESEARCHED_CODES.map((c) => sql`${c}`), sql`, `)})))`));
  return Number(held?.n ?? 0) + Number(one?.n ?? 0);
}

/**
 * A search a purchased credit paid for is charged only if it really searched (the same rule the plan window applies,
 * runCountsTowardLimit): once it has ended without a single web search, its credit goes back. Idempotent (the ledger's
 * unique line per consume), a no-op for plan-funded runs, and never throws into the run's own settle path — a failure
 * here is logged and the next settle of the same run retries it.
 */
async function returnCreditIfUnused(orgId: string, runId: string): Promise<void> {
  try {
    const [run] = await db.select({ fundedBy: prospectRuns.fundedBy, status: prospectRuns.status, counters: prospectRuns.counters })
      .from(prospectRuns).where(and(eq(prospectRuns.organizationId, orgId), eq(prospectRuns.id, runId))).limit(1);
    if (!run || run.fundedBy !== "credit" || runCountsTowardLimit(run)) return;
    await undoCreditConsume({ orgId, sourceRef: `run:${runId}`, now: new Date() });
  } catch (e) {
    console.error("credit return failed", { runId, errorType: (e as Error)?.name ?? "Error" });
  }
}

export const outboundStore: OutboundStore = {
  async createRun(r) {
    try {
      return await db.transaction(async (tx) => {
        // Count-then-insert under a lock per workspace (held for this short transaction only): two searches started at
        // the same moment would otherwise both see room under the monthly or daily limit and both start.
        let quantity = r.quantity;
        let fundedBy: "credit" | null = null;
        // A purchased credit pays when the plan's window is full. Taken inside this transaction, under the same
        // per-workspace lock as the counts, so two searches can't both spend the last credit (the lot row is locked FOR UPDATE).
        const spendCredit = async (cost: number) => (await consumeCreditTx(tx, { orgId: r.orgId, kind: "search", sourceRef: `run:${r.id}`, now: r.now, cost })) !== null;
        if (r.limits?.length || r.prospects) {
          await tx.execute(sql`SELECT pg_advisory_xact_lock(${RUN_START_LOCK}, hashtext(${r.orgId}))`);
          const limits = r.limits ?? [];
          for (let i = 0; i < limits.length; i++) {
            const l = limits[i];
            const [c] = await tx.select({ n: sql<number>`count(*)::int` }).from(prospectRuns).where(and(
              eq(prospectRuns.organizationId, r.orgId), gte(prospectRuns.createdAt, l.since), COUNTS_TOWARD_LIMIT,
              ...(l.mode ? [eq(prospectRuns.mode, l.mode)] : []), ...(l.credit ? [PLAN_FUNDED] : [])));
            if ((c?.n ?? 0) >= l.max) {
              if (l.credit && !fundedBy && (await spendCredit(l.credit.cost))) { fundedBy = "credit"; continue; }
              throw new RunLimitReached(i);
            }
          }
          if (r.prospects) {
            const creditCost = limits.find((l) => l.credit)?.credit?.cost;
            const left = r.prospects.max - (await researchedLeadsUsed(tx, r.orgId, r.prospects.since));
            // A credit-funded search is entitled to the companies it asked for; the plan's researched-prospects allowance
            // is for plan searches. A plan search with no prospects left may be paid for by a credit instead.
            if (!fundedBy) {
              if (left <= 0) {
                if (creditCost && (await spendCredit(creditCost))) fundedBy = "credit";
                else throw new RunLimitReached(r.limits?.length ?? 0);
              } else quantity = Math.min(quantity, left);
            }
          }
        }
        const [row] = await tx.insert(prospectRuns).values({
          id: r.id, organizationId: r.orgId, createdByUser: r.userId, createdBy: r.by, request: r.request, icp: r.icp, quantity, mode: r.mode ?? "deep",
          status: r.finished ? "done" : "running", stage: r.finished ? "done" : "search", counters: r.finished?.counters ?? {}, queries: r.queries, idemKey: r.idemKey,
          fundedBy, createdAt: r.now, updatedAt: r.now, ...(r.finished ? { finishedAt: r.now } : {}), ...(r.holdUntil ? { leaseUntil: r.holdUntil } : {}),
        }).returning();
        return row;
      });
    } catch (e) {
      if ((e as { code?: string })?.code === "23505") {
        const [active] = await db.select({ id: prospectRuns.id }).from(prospectRuns).where(and(eq(prospectRuns.organizationId, r.orgId), eq(prospectRuns.idemKey, r.idemKey), eq(prospectRuns.status, "running"))).limit(1);
        throw new RunActive(active?.id ?? "");
      }
      throw e;
    }
  },
  async getRun(orgId, id) {
    const [r] = await db.select().from(prospectRuns).where(and(eq(prospectRuns.organizationId, orgId), eq(prospectRuns.id, id))).limit(1);
    return r ?? null;
  },
  async listRuns(orgId, limit) {
    return db.select().from(prospectRuns).where(eq(prospectRuns.organizationId, orgId)).orderBy(desc(prospectRuns.createdAt)).limit(limit);
  },
  async listRunsSince(orgId, since, limit) {
    return db.select().from(prospectRuns).where(and(eq(prospectRuns.organizationId, orgId), gte(prospectRuns.createdAt, since))).orderBy(desc(prospectRuns.createdAt)).limit(limit);
  },
  async settleFinishedRun(orgId, id, counters, errorCode) {
    await db.update(prospectRuns).set({ counters, errorCode, updatedAt: new Date() })
      .where(and(eq(prospectRuns.organizationId, orgId), eq(prospectRuns.id, id), eq(prospectRuns.status, "done")));
    await returnCreditIfUnused(orgId, id);
  },
  async prospectsByDomains(orgId, domains) {
    if (!domains.length) return [];
    return db.select({ id: prospects.id, domain: prospects.domain, leadId: prospects.leadId }).from(prospects)
      .where(and(eq(prospects.organizationId, orgId), inArray(prospects.domain, domains)));
  },
  async prospectsByPlaceIds(orgId, placeIds) {
    if (!placeIds.length) return [];
    const r = await db.execute(sql`SELECT p.id, s->>'placeId' AS place_id, p.lead_id FROM ${prospects} p, jsonb_array_elements(p.sources) s
      WHERE p.organization_id = ${orgId} AND s->>'placeId' IN (${sql.join(placeIds.map((x) => sql`${x}`), sql`, `)})`);
    return (r.rows as { id: number; place_id: string; lead_id: number | null }[]).map((x) => ({ id: Number(x.id), placeId: x.place_id, leadId: x.lead_id == null ? null : Number(x.lead_id) }));
  },
  async prospectsHeldSince(orgId, since) {
    return researchedLeadsUsed(db, orgId, since);
  },
  async countRunsSince(orgId, since, mode, planOnly) {
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(prospectRuns).where(and(
      eq(prospectRuns.organizationId, orgId), gte(prospectRuns.createdAt, since), COUNTS_TOWARD_LIMIT,
      ...(mode ? [eq(prospectRuns.mode, mode)] : []), ...(planOnly ? [PLAN_FUNDED] : [])));
    return r?.n ?? 0;
  },
  async creditBalance(orgId, now) { return (await creditBalances(orgId, now)).search; },
  async claimRun(now, leaseMs) {
    // Times go to SQL as UTC text, like the query builder writes them: a Date handed to the driver is written in the
    // process's local time, which these zone-less columns would then read back as UTC.
    const at = now.toISOString(), until = new Date(now.getTime() + leaseMs).toISOString();
    const r = await db.execute(sql`
      UPDATE prospect_runs SET lease_until = ${until}::timestamp, attempts = attempts + 1, updated_at = ${at}::timestamp
      WHERE id = (SELECT id FROM prospect_runs WHERE status = 'running' AND (lease_until IS NULL OR lease_until < ${at}::timestamp) ORDER BY updated_at ASC LIMIT 1 FOR UPDATE SKIP LOCKED)
      RETURNING id, organization_id, attempts`);
    const row = (r as unknown as { rows: { id: string; organization_id: string; attempts: number }[] }).rows[0];
    const run = row ? await this.getRun(row.organization_id, row.id) : null;
    return run && row ? { ...run, fence: Number(row.attempts) } : null;
  },
  async updateRun(id, fence, set) {
    const r = await db.update(prospectRuns).set(set).where(and(eq(prospectRuns.id, id), eq(prospectRuns.attempts, fence), eq(prospectRuns.status, "running"))).returning({ id: prospectRuns.id });
    return r.length > 0;
  },
  async setLease(id, fence, until) {
    const r = await db.update(prospectRuns).set({ leaseUntil: until }).where(and(eq(prospectRuns.id, id), eq(prospectRuns.attempts, fence), eq(prospectRuns.status, "running"))).returning({ id: prospectRuns.id });
    return r.length > 0;
  },
  async finishRun(orgId, id, fence, o) {
    const r = await db.update(prospectRuns).set({ stage: "done", status: o.status, counters: o.counters, costMicroUsd: o.costMicroUsd, errorCode: clipCodeOrNull(o.errorCode), finishedAt: o.now, updatedAt: o.now, leaseUntil: null })
      .where(and(eq(prospectRuns.organizationId, orgId), eq(prospectRuns.id, id), eq(prospectRuns.attempts, fence), eq(prospectRuns.status, "running"))).returning({ id: prospectRuns.id });
    if (r.length > 0) await returnCreditIfUnused(orgId, id);
    return r.length > 0;
  },
  async nextLeaseExpiry(now) {
    const r = await db.execute(sql`SELECT to_char(min(lease_until), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at FROM prospect_runs WHERE status = 'running' AND lease_until > ${now.toISOString()}::timestamp`);
    const at = (r as unknown as { rows: { at: string | null }[] }).rows[0]?.at;
    return at ? new Date(at) : null;
  },
  async setRunStatus(orgId, id, from, to, now, errorCode = null) {
    const r = await db.update(prospectRuns).set({ status: to, updatedAt: now, finishedAt: to === "running" ? null : now, errorCode: clipCodeOrNull(errorCode), leaseUntil: null })
      .where(and(eq(prospectRuns.organizationId, orgId), eq(prospectRuns.id, id), eq(prospectRuns.status, from))).returning({ id: prospectRuns.id });
    if (r.length > 0 && to !== "running") await returnCreditIfUnused(orgId, id);
    return r.length > 0;
  },

  async upsertProspect(orgId, p, now) {
    const [row] = await db.insert(prospects).values({
      organizationId: orgId, domain: p.domain, name: p.name.slice(0, 120), website: p.website, status: "candidate", sources: p.sources, createdAt: now, updatedAt: now,
    }).onConflictDoUpdate({
      target: [prospects.organizationId, prospects.domain],
      // Sources are appended (provenance is kept from every run), capped; nothing else is overwritten by a new search.
      set: { sources: sql`(SELECT COALESCE(jsonb_agg(x), '[]'::jsonb) FROM (SELECT x FROM jsonb_array_elements(${prospects.sources} || ${JSON.stringify(p.sources)}::jsonb) x LIMIT 20) s)`, updatedAt: now },
    }).returning();
    return row;
  },
  async getProspect(orgId, id) {
    const [r] = await db.select().from(prospects).where(and(eq(prospects.organizationId, orgId), eq(prospects.id, id))).limit(1);
    return r ?? null;
  },
  async updateProspect(orgId, id, set) {
    const [r] = await db.update(prospects).set(set).where(and(eq(prospects.organizationId, orgId), eq(prospects.id, id))).returning();
    return r ?? null;
  },
  async linkLead(orgId, id, leadId) {
    const r = await db.update(prospects).set({ leadId, updatedAt: new Date() }).where(and(eq(prospects.organizationId, orgId), eq(prospects.id, id), isNull(prospects.leadId))).returning({ id: prospects.id });
    return r.length > 0;
  },

  async prospectByLead(orgId, leadId) {
    const [r] = await db.select().from(prospects).where(and(eq(prospects.organizationId, orgId), eq(prospects.leadId, leadId))).limit(1);
    return r ?? null;
  },

  async prospectMatching(orgId, m) {
    const cond = m.domain ? eq(prospects.domain, m.domain) : sql`lower(${prospects.name}) = ${m.name.toLowerCase()}`;
    const [r] = await db.select().from(prospects).where(and(eq(prospects.organizationId, orgId), cond)).limit(1);
    return r ?? null;
  },

  async prospectsLike(orgId, text, limit) {
    const t = `%${text.toLowerCase().replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    return db.select().from(prospects).where(and(eq(prospects.organizationId, orgId), sql`(lower(${prospects.name}) LIKE ${t} OR ${prospects.domain} LIKE ${t})`)).orderBy(desc(prospects.id)).limit(limit);
  },

  async listProspects(orgId, limit) {
    const ps = await db.select().from(prospects).where(eq(prospects.organizationId, orgId)).orderBy(desc(prospects.id)).limit(limit);
    if (!ps.length) return [];
    // One row per prospect (DISTINCT ON), so a prospect found by several runs is never listed twice.
    const latest = await db.selectDistinctOn([prospectRunItems.prospectId], { prospectId: prospectRunItems.prospectId, runId: prospectRunItems.runId })
      .from(prospectRunItems).where(and(eq(prospectRunItems.organizationId, orgId), inArray(prospectRunItems.prospectId, ps.map((p) => p.id))))
      .orderBy(prospectRunItems.prospectId, desc(prospectRunItems.updatedAt), desc(prospectRunItems.id));
    const run = new Map(latest.map((r) => [r.prospectId, r.runId]));
    return ps.map((p) => ({ ...p, latestRunId: run.get(p.id) ?? null }));
  },

  async addRunItem(i) {
    await db.insert(prospectRunItems).values({ runId: i.runId, organizationId: i.orgId, prospectId: i.prospectId, stage: i.stage, updatedAt: i.now }).onConflictDoNothing();
  },
  async itemsAt(runId, stage, limit, now) {
    const rows = await db.select().from(prospectRunItems).where(and(eq(prospectRunItems.runId, runId), eq(prospectRunItems.stage, stage), due(now))).orderBy(desc(prospectRunItems.rank), asc(prospectRunItems.id)).limit(limit);
    return withProspects(rows);
  },
  async runItems(orgId, runId) {
    const rows = await db.select().from(prospectRunItems).where(and(eq(prospectRunItems.organizationId, orgId), eq(prospectRunItems.runId, runId))).orderBy(desc(prospectRunItems.rank), asc(prospectRunItems.id)).limit(500);
    return withProspects(rows, orgId);
  },
  async setItem(id, set) {
    await db.update(prospectRunItems).set("errorCode" in set ? { ...set, errorCode: clipCodeOrNull(set.errorCode) } : set).where(eq(prospectRunItems.id, id));
  },

  async findings(orgId, prospectId) {
    return db.select().from(prospectFindings).where(and(eq(prospectFindings.organizationId, orgId), eq(prospectFindings.prospectId, prospectId))).orderBy(asc(prospectFindings.id));
  },
  async findingsFor(orgId, ids) {
    if (!ids.length) return [];
    return db.select().from(prospectFindings).where(and(eq(prospectFindings.organizationId, orgId), inArray(prospectFindings.prospectId, ids))).orderBy(asc(prospectFindings.id));
  },
  async saveStep(o) {
    return db.transaction(async (tx) => {
      await tx.delete(prospectFindings).where(and(eq(prospectFindings.organizationId, o.orgId), eq(prospectFindings.prospectId, o.prospectId), eq(prospectFindings.batch, o.batch)));
      const saved: ProspectFindingRow[] = [];
      for (const f of o.findings) {
        const supportingIds = (f.supports ?? []).map((s) => s.findingId ?? saved[s.local ?? -1]?.id).filter((x): x is number => typeof x === "number");
        const [row] = await tx.insert(prospectFindings).values({
          organizationId: o.orgId, prospectId: o.prospectId, kind: f.kind, type: f.type.slice(0, 40), value: f.value.slice(0, 400), status: f.status,
          sourceUrl: f.sourceUrl?.slice(0, 500) ?? null, sourceType: f.sourceType, quote: f.quote?.slice(0, 500) ?? null, contentHash: f.contentHash ?? null,
          observedAt: f.observedAt ?? null, confidence: f.confidence ?? "medium", supportingIds, meta: f.meta ?? {}, batch: o.batch, retrievedAt: o.now,
        }).returning();
        saved.push(row);
      }
      if (o.prospect) await tx.update(prospects).set({ ...o.prospect, updatedAt: o.now }).where(and(eq(prospects.organizationId, o.orgId), eq(prospects.id, o.prospectId)));
      if (o.itemId && o.item) await tx.update(prospectRunItems).set({ ...o.item, updatedAt: o.now }).where(and(eq(prospectRunItems.id, o.itemId), eq(prospectRunItems.organizationId, o.orgId)));
      return saved;
    });
  },

  async recordProviderCall(r) {
    await db.insert(providerCalls).values({ organizationId: r.orgId, runId: r.runId, provider: r.provider, operation: r.operation, ok: r.ok, errorCode: clipCodeOrNull(r.errorCode), latencyMs: r.latencyMs, costMicroUsd: r.costMicroUsd, createdAt: r.now });
  },
  async countProviderCalls({ orgId, operation, since }) {
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(providerCalls).where(and(orgId ? eq(providerCalls.organizationId, orgId) : undefined, eq(providerCalls.operation, operation), gte(providerCalls.createdAt, since)));
    return r?.n ?? 0;
  },
  async reserveSearch(r) {
    const op = r.operation ?? "search";
    // ok=true (really made) plus errorCode='reserved' (in flight); failures free their slot back.
    const consumed = or(eq(providerCalls.ok, true), eq(providerCalls.errorCode, "reserved"));
    return db.transaction(async (tx) => {
      // The workspace's lock first, then the platform's (the same order as the model-call reservation: no deadlock).
      if (r.workspace) await tx.execute(sql`SELECT pg_advisory_xact_lock(${WORKSPACE_SPEND_LOCK}, hashtext(${r.orgId}))`);
      // Serialises check-then-reserve across every process; held for the count and the insert only, never across the search.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${GLOBAL_SEARCH_BUDGET_LOCK})`);
      const [c] = await tx.select({ n: sql<number>`count(*)::int` }).from(providerCalls)
        .where(and(eq(providerCalls.operation, op), gte(providerCalls.createdAt, r.since), r.countFailures === false ? consumed : undefined));
      if ((c?.n ?? 0) >= r.limit) return null;
      if (r.org) {
        const [oc] = await tx.select({ n: sql<number>`count(*)::int` }).from(providerCalls).where(and(
          eq(providerCalls.organizationId, r.orgId), eq(providerCalls.operation, op), gte(providerCalls.createdAt, r.org.since),
          r.org.nullRunOnly ? isNull(providerCalls.runId) : undefined,
          r.countFailures === false ? consumed : undefined,
        ));
        if ((oc?.n ?? 0) >= r.org.limit) return "org";
      }
      if (r.workspace && (await workspaceSpendTx(tx, r.orgId, r.workspace.since)) + r.costMicroUsd > r.workspace.maxMicroUsd) return "workspace";
      const [ins] = await tx.insert(providerCalls).values({ organizationId: r.orgId, runId: r.runId, provider: r.provider, operation: op, ok: false, errorCode: "reserved", latencyMs: 0, costMicroUsd: r.costMicroUsd, createdAt: r.now }).returning({ id: providerCalls.id });
      return ins.id;
    });
  },
  async settleProviderCall(id, r) {
    await db.update(providerCalls).set({ ok: r.ok, errorCode: clipCodeOrNull(r.errorCode), latencyMs: r.latencyMs, costMicroUsd: r.costMicroUsd }).where(eq(providerCalls.id, id));
  },
  async runCostMicroUsd(runId) {
    const [a] = await db.select({ n: sql<number>`COALESCE(sum(${llmCalls.costMicroUsd}), 0)::int` }).from(llmCalls).where(eq(llmCalls.runId, runId));
    const [b] = await db.select({ n: sql<number>`COALESCE(sum(${providerCalls.costMicroUsd}), 0)::int` }).from(providerCalls).where(eq(providerCalls.runId, runId));
    return (a?.n ?? 0) + (b?.n ?? 0);
  },
};
