/**
 * The plan allowances and the workspace spend ceiling against a REAL Postgres: each is decided under a lock together
 * with the write it allows, so concurrent requests can't pass it together, and one workspace's usage never limits another.
 *   - the spend ceiling: model-call reservations (trace-store.ts) and web-search reservations (outbound/store.ts) share
 *     one ledger and one per-workspace lock
 *   - researched prospects: createRun trims a new run to what is left, and refuses at zero
 *   - AI drafts: message-store.ts create with an allowance
 *   - prospect feedback: one verdict per prospect per workspace
 *
 * Runs only with MAILBOX_PG_TEST_URL set to a disposable LOCAL database with the full schema, the prospect tables and
 * script/migrate-prospect-feedback.ts + script/migrate-radar-feedback.ts applied. Fresh organization ids per case; only their rows are deleted.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const URL_ = process.env.MAILBOX_PG_TEST_URL;
const loopback = (u?: string) => { try { return !!u && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(u).hostname); } catch { return false; } };

describe.skipIf(!URL_ || !loopback(URL_))("plan allowances and the spend ceiling (real Postgres)", () => {
  let pg: any, q: any;
  let traces: typeof import("../llm/trace-store");
  let outbound: typeof import("./store");
  let messages: typeof import("../sales/message-store");
  let feedback: typeof import("./prospect-feedback");
  const orgs: string[] = [];
  const org = () => { const o = `t-${randomBytes(5).toString("hex")}`; orgs.push(o); return o; };
  const DAY = 86_400_000;

  beforeAll(async () => {
    // UTC like production: these columns are zone-less and written as UTC text.
    const utc = new URL(URL_!); utc.searchParams.set("options", "-c TimeZone=UTC");
    process.env.DATABASE_URL = utc.toString();
    traces = await import("../llm/trace-store");
    outbound = await import("./store");
    messages = await import("../sales/message-store");
    feedback = await import("./prospect-feedback");
    ({ default: pg } = await import("pg"));
    q = new pg.Client({ connectionString: process.env.DATABASE_URL }); await q.connect();
  });
  afterAll(async () => {
    for (const o of orgs) for (const t of ["llm_calls", "provider_calls", "prospect_runs", "lead_messages", "prospect_feedback"]) await q.query(`DELETE FROM ${t} WHERE organization_id = $1`, [o]).catch(() => {});
    await q?.end();
  });

  const llmRow = (orgId: string, cost: number) => ({ organizationId: orgId, task: "enrich", model: "m", promptVersion: "t", tokensIn: 0, tokensOut: 0, latencyMs: 0, costMicroUsd: cost, ok: false, errorCode: "reserved" });
  const generous = { since: new Date(Date.now() - DAY), overallMicroUsd: 1e12, poolMicroUsd: 1e12, poolTasks: ["enrich"] as const };

  it("model calls and web searches racing for one workspace's ceiling never pass it together", async () => {
    const o = org();
    const workspace = { since: new Date(Date.now() - 30 * DAY), maxMicroUsd: 100_000 };
    const out = await Promise.all([
      ...Array.from({ length: 8 }, () => traces.traceStore.reserve(llmRow(o, 20_000), { ...generous, workspace })),
      ...Array.from({ length: 8 }, () => outbound.outboundStore.reserveSearch({ orgId: o, runId: null, provider: "tavily", costMicroUsd: 20_000, limit: 1e9, since: new Date(Date.now() - DAY), now: new Date(), workspace })),
    ]);
    expect(out.filter((x) => typeof x === "number")).toHaveLength(5);          // 5 × $0.02 = the $0.10 ceiling
    expect(out.filter((x) => x === "workspace")).toHaveLength(11);
    expect(await traces.traceStore.workspaceSpend(o, workspace.since)).toBe(100_000);
  });

  it("another workspace's spend, and spend older than the window, don't count", async () => {
    const [a, b] = [org(), org()];
    await q.query(`INSERT INTO llm_calls (organization_id, task, model, prompt_version, tokens_in, tokens_out, latency_ms, cost_micro_usd, ok, created_at) VALUES ($1, 'enrich', 'm', 't', 0, 0, 0, 900000, true, now() - interval '31 days'), ($2, 'enrich', 'm', 't', 0, 0, 0, 900000, true, now())`, [a, b]);
    const workspace = { since: new Date(Date.now() - 30 * DAY), maxMicroUsd: 100_000 };
    expect(typeof (await traces.traceStore.reserve(llmRow(a, 50_000), { ...generous, workspace }))).toBe("number");
    expect(await traces.traceStore.reserve(llmRow(b, 50_000), { ...generous, workspace })).toBe("workspace");
  });

  it("researched prospects: concurrent starts hold no more than the allowance, a run is trimmed to what's left, then refused", async () => {
    const o = org();
    const start = (quantity: number) => outbound.outboundStore.createRun({
      id: `pr_${randomUUID()}`, orgId: o, userId: "u", by: "user", request: "x", icp: {}, quantity, idemKey: randomUUID(), queries: [], now: new Date(),
      limits: [], prospects: { since: new Date(Date.now() - 30 * DAY), max: 10 },
    }).then((r) => r.quantity, (e) => (e instanceof outbound.RunLimitReached ? 0 : Promise.reject(e)));
    const held = await Promise.all(Array.from({ length: 6 }, () => start(3)));
    expect(held.reduce((n, x) => n + x, 0)).toBe(10);                          // 3 + 3 + 3 + 1, then refusals
    expect(held.filter((x) => x === 0).length).toBe(2);
    // A finished run frees what it didn't research.
    await q.query(`UPDATE prospect_runs SET status = 'done', counters = '{"searched": 2, "researched": 1}' WHERE organization_id = $1 AND quantity = 1`, [o]);
    expect(await outbound.outboundStore.prospectsHeldSince(o, new Date(Date.now() - 30 * DAY))).toBe(10);
    await q.query(`UPDATE prospect_runs SET status = 'done', counters = '{"searched": 2, "researched": 0}' WHERE organization_id = $1 AND quantity = 1`, [o]);
    expect(await outbound.outboundStore.prospectsHeldSince(o, new Date(Date.now() - 30 * DAY))).toBe(9);
    expect(await start(3)).toBe(1);
  });

  it("researched leads are one count: searches, companies researched one by one, and map-listing websites, each company once", async () => {
    const o = org(), since = new Date(Date.now() - 30 * DAY);
    const run = async (mode: string, counters: object, quantity = 5) => {
      const id = `pr_${randomUUID()}`;
      await q.query(`INSERT INTO prospect_runs (id, organization_id, created_by_user, request, icp, quantity, status, stage, idem_key, mode, counters, created_at, updated_at) VALUES ($1, $2, 'u', 'x', '{}', $3, 'done', 'done', $1, $4, $5, now() - interval '2 days', now())`, [id, o, quantity, mode, JSON.stringify(counters)]);
      return id;
    };
    const company = async (runId: string, code: string | null, researchedDaysAgo: number | null) => {
      const d = `${randomBytes(5).toString("hex")}.test`;
      const { rows: [p] } = await q.query(`INSERT INTO prospects (organization_id, domain, name, website, status, researched_at, created_at, updated_at) VALUES ($1, $2, $2, $2, 'verified', $3, now(), now()) RETURNING id`, [o, d, researchedDaysAgo === null ? null : new Date(Date.now() - researchedDaysAgo * DAY).toISOString()]);
      await q.query(`INSERT INTO prospect_run_items (run_id, organization_id, prospect_id, stage, error_code, updated_at) VALUES ($1, $2, $3, 'done', $4, now())`, [runId, o, p.id, code]);
      return p.id as number;
    };
    const used = () => outbound.outboundStore.prospectsHeldSince(o, since);
    const list = await run("list", { searched: 3, researched: 0 });
    await company(list, "not_researched", null);
    expect(await used()).toBe(0);                                              // found, not researched
    const listed = await company(list, "not_researched", 1);
    expect(await used()).toBe(1);                                              // researched by hand from a list
    await company(list, "not_researched", 31);
    expect(await used()).toBe(1);                                              // outside the window
    const deep = await run("deep", { searched: 3, researched: 2 });
    await company(deep, null, 1); await company(deep, null, 1);
    expect(await used()).toBe(3);                                              // two researched by the search, counted by the search
    await company(deep, "not_researched", 1);
    expect(await used()).toBe(4);                                              // left over from the search, researched by hand
    await q.query(`INSERT INTO prospect_run_items (run_id, organization_id, prospect_id, stage, updated_at) VALUES ($1, $2, $3, 'done', now())`, [deep, o, listed]);
    expect(await used()).toBe(3);                                              // the search now covers the listed one: once, not twice
    await run("deep", { searched: 0, researched: 4 });
    expect(await used()).toBe(7);                                              // map-listing websites: no web search, still researched
    const start = (quantity: number) => outbound.outboundStore.createRun({ id: `pr_${randomUUID()}`, orgId: o, userId: "u", by: "user", request: "x", icp: {}, quantity, idemKey: randomUUID(), queries: [], now: new Date(), limits: [], prospects: { since, max: 8 } });
    expect((await start(5)).quantity).toBe(1);                                 // trimmed to what is really left
    await expect(start(1)).rejects.toBeInstanceOf(outbound.RunLimitReached);
    for (const t of ["prospect_run_items", "prospects"]) await q.query(`DELETE FROM ${t} WHERE organization_id = $1`, [o]);
  });

  it("saved leads: concurrent saves and a restore can't pass the cap together; no cap means no limit", async () => {
    const o = org();
    const { leadsStore } = await import("../leads/store");
    const { LeadCapError } = await import("../leads/types");
    const lead = () => ({ ownerUserId: "u", companyName: `C ${randomBytes(4).toString("hex")}`, source: "manual", currency: "INR" }) as any;
    const out = await Promise.all(Array.from({ length: 9 }, () => leadsStore.insert(o, lead(), 4).then((l) => l.id, (e) => (e instanceof LeadCapError ? null : Promise.reject(e)))));
    const saved = out.filter((x): x is number => x !== null);
    expect(saved).toHaveLength(4);
    await leadsStore.archive(o, saved[0]);
    await leadsStore.insert(o, lead(), 4);
    await expect(leadsStore.restore(o, saved[0], 4)).rejects.toBeInstanceOf(LeadCapError);
    expect((await leadsStore.restore(o, saved[0], null))?.id).toBe(saved[0]);
    await q.query(`DELETE FROM leads WHERE organization_id = $1`, [o]);
  });

  it("AI drafts: concurrent saves can't pass the allowance; template follow-ups and other workspaces don't count", async () => {
    const [o, other] = [org(), org()];
    const allowance = { since: new Date(Date.now() - 30 * DAY), max: 2, prefix: "draft-" };
    const draft = (orgId: string, leadId: number, promptVersion = "draft-v2", withAllowance = true) => messages.messageStore.create({
      orgId, leadId, subject: "s", body: "b", bodyHash: "h", toAddress: "a@b.test", toSource: "lead", researchId: null, claimIds: [], promptVersion, by: "user", userId: "u", now: new Date(),
      ...(withAllowance ? { allowance } : {}),
    }).then(() => "saved", (e) => (e instanceof messages.DraftAllowanceReached ? "limit" : Promise.reject(e)));
    await draft(o, 1_000_001, "followup-v1", false);
    await draft(other, 1_000_002, "draft-v2", false);
    const out = await Promise.all([1, 2, 3, 4].map((i) => draft(o, 1_000_010 + i)));
    expect(out.filter((x) => x === "saved")).toHaveLength(2);
    expect(await messages.messageStore.countAiDrafts(o, allowance.since, "draft-")).toBe(2);
  });

  it("feedback: one verdict per prospect per workspace, the latest wins, null clears it, never read across workspaces", async () => {
    const [o, other] = [org(), org()];
    expect(await feedback.prospectFeedbackReady()).toBe(true);
    await feedback.feedbackStore.set({ orgId: o, prospectId: 7, value: "keep", reason: null, userId: "u", now: new Date() });
    await feedback.feedbackStore.set({ orgId: o, prospectId: 7, value: "reject", reason: "Too big", userId: "u", now: new Date() });
    await feedback.feedbackStore.set({ orgId: other, prospectId: 7, value: "maybe", reason: null, userId: "v", now: new Date() });
    expect([...(await feedback.feedbackStore.forProspects(o, [7, 8]))]).toEqual([[7, { value: "reject", reason: "Too big" }]]);
    // Reject is what a later search sets aside — in this workspace only.
    expect([...(await feedback.rejectedAmong(o, [7, 8]))]).toEqual([7]);
    expect([...(await feedback.rejectedAmong(other, [7]))]).toEqual([]);
    await feedback.feedbackStore.set({ orgId: o, prospectId: 7, value: null, reason: null, userId: "u", now: new Date() });
    expect((await feedback.feedbackStore.forProspects(o, [7])).size).toBe(0);
    expect([...(await feedback.rejectedAmong(o, [7]))]).toEqual([]);
    expect([...(await feedback.feedbackStore.forProspects(other, [7]))]).toEqual([[7, { value: "maybe", reason: null }]]);
    // A row from before 15 Nov is read in today's terms (and a legacy rejection still sets aside).
    await q.query(`INSERT INTO prospect_feedback (organization_id, prospect_id, value, user_id, updated_at) VALUES ($1, 11, 'duplicate', 'u', now())`, [o]);
    expect([...(await feedback.feedbackStore.forProspects(o, [11]))]).toEqual([[11, { value: "reject", reason: "Duplicate" }]]);
    expect([...(await feedback.rejectedAmong(o, [11]))]).toEqual([11]);
    await expect(q.query(`INSERT INTO prospect_feedback (organization_id, prospect_id, value, user_id, updated_at) VALUES ($1, 9, 'great', 'u', now())`, [o])).rejects.toThrow(); // the table refuses an unknown verdict
  });
});
