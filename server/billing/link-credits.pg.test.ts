/**
 * Link credits against a REAL Postgres: the free credits are given once, one credit per deal however many times or
 * however concurrently its link is made, no credit means no link, a paid order adds credits once through the real
 * payment pipeline, a full refund takes back only the unused ones, and unlimited or non-India workspaces are never
 * charged. Fixture payment events only: this proves the database guards, not a real Razorpay transaction.
 *
 * Runs only with MAILBOX_PG_TEST_URL set to a disposable LOCAL database with the full schema,
 * script/migrate-credits.ts and script/migrate-link-credits.ts applied. Fresh ids per case; only their rows are deleted.
 */
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { User } from "@shared/schema";

const URL_ = process.env.MAILBOX_PG_TEST_URL;
const loopback = (u?: string) => { try { return !!u && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(u).hostname); } catch { return false; } };

describe.skipIf(!URL_ || !loopback(URL_))("link credits (real Postgres)", () => {
  let pg: any, q: any;
  let lc: typeof import("./link-credits");
  let orders: typeof import("./credit-orders");
  let events: typeof import("./razorpay-events");
  let deps: typeof import("./payment-deps");
  const orgs: string[] = [], users: string[] = [];

  beforeAll(async () => {
    const utc = new URL(URL_!); utc.searchParams.set("options", "-c TimeZone=UTC");
    process.env.DATABASE_URL = utc.toString();
    lc = await import("./link-credits");
    orders = await import("./credit-orders");
    events = await import("./razorpay-events");
    deps = await import("./payment-deps");
    ({ default: pg } = await import("pg"));
    q = new pg.Client({ connectionString: process.env.DATABASE_URL }); await q.connect();
  });
  afterAll(async () => {
    for (const o of orgs) {
      await q.query(`DELETE FROM credit_ledger WHERE organization_id = $1`, [o]).catch(() => {});
      await q.query(`DELETE FROM credit_lots WHERE organization_id = $1`, [o]).catch(() => {});
      await q.query(`DELETE FROM credit_purchases WHERE organization_id = $1`, [o]).catch(() => {});
    }
    for (const u of users) await q.query(`DELETE FROM payu_orders WHERE user_id = $1`, [u]).catch(() => {});
    for (const o of orgs) {
      await q.query(`DELETE FROM activity_logs WHERE organization_id = $1`, [o]).catch(() => {});
      await q.query(`DELETE FROM users WHERE organization_id = $1`, [o]).catch(() => {});
      await q.query(`DELETE FROM organizations WHERE id = $1`, [o]).catch(() => {});
    }
    await q?.end();
  });

  /** A fresh workspace with its owner, in `country` (India by default). */
  async function workspace(country = "IN", currency = country === "IN" ? "INR" : "USD"): Promise<User> {
    const o = `o-${randomBytes(5).toString("hex")}`, u = `u-${randomBytes(5).toString("hex")}`;
    orgs.push(o); users.push(u);
    await q.query(`INSERT INTO organizations (id, name, country, currency) VALUES ($1, 'Test studio', $2, $3)`, [o, country, currency]);
    await q.query(`INSERT INTO users (id, email, first_name, organization_id, org_role, member_status, country, currency) VALUES ($1, $2, 'Ana', $3, 'OWNER', 'active', $4, $5)`, [u, `${u}@example.test`, o, country, currency]);
    const { storage } = await import("../storage");
    return (await storage.getUser(u))!;
  }
  const balance = (u: User) => lc.linkCreditBalance(u.organizationId!);
  const ledger = async (org: string) => (await q.query(`SELECT reason, delta, source_ref FROM credit_ledger WHERE organization_id = $1 AND kind = 'link' ORDER BY id`, [org])).rows;

  it("a workspace gets its 5 free credits once, however often (and however concurrently) the balance is read", async () => {
    const u = await workspace();
    const reads = await Promise.all(Array.from({ length: 8 }, () => balance(u)));
    expect(new Set(reads)).toEqual(new Set([5]));
    expect(await balance(u)).toBe(5);
    expect((await ledger(u.organizationId!)).filter((l: any) => l.reason === "free")).toHaveLength(1);
  });

  it("one credit per deal: ten concurrent charges for the same deal spend one, a second deal spends another", async () => {
    const u = await workspace();
    const out = await Promise.all(Array.from({ length: 10 }, () => lc.chargeLinkCredit(u, "deal:900001")));
    expect(out.every((r) => r.ok)).toBe(true);
    expect(out.filter((r) => r.ok && r.charged)).toHaveLength(1);
    expect(await balance(u)).toBe(4);
    expect((await lc.chargeLinkCredit(u, "deal:900001")).ok).toBe(true); // a re-send / fresh link: free
    expect(await balance(u)).toBe(4);
    await lc.chargeLinkCredit(u, "deal:900002");
    expect(await balance(u)).toBe(3);
  });

  it("with no credit left there is no charge and the answer is NO_LINK_CREDITS; deals already paid for stay free", async () => {
    const u = await workspace();
    for (let i = 1; i <= 5; i++) expect(await lc.chargeLinkCredit(u, `deal:91000${i}`)).toMatchObject({ ok: true, charged: true });
    const refused = await lc.chargeLinkCredit(u, "deal:910006");
    expect(refused).toMatchObject({ ok: false, status: 402, code: "NO_LINK_CREDITS" });
    expect(await balance(u)).toBe(0);
    expect(await lc.chargeLinkCredit(u, "deal:910003")).toMatchObject({ ok: true, charged: false });
    const consumes = (await ledger(u.organizationId!)).filter((l: any) => l.reason === "consume");
    expect(consumes).toHaveLength(5);
    const { rows } = await q.query(`SELECT min(remaining)::int AS lo FROM credit_lots WHERE organization_id = $1`, [u.organizationId]);
    expect(rows[0].lo).toBe(0); // never negative
  });

  it("five concurrent charges for six different deals on a 5-credit workspace: exactly five succeed", async () => {
    const u = await workspace();
    const out = await Promise.all(Array.from({ length: 6 }, (_, i) => lc.chargeLinkCredit(u, `deal:92000${i}`)));
    expect(out.filter((r) => r.ok && r.charged)).toHaveLength(5);
    expect(out.filter((r) => !r.ok)).toHaveLength(1);
    expect(await balance(u)).toBe(0);
  });

  it("an unlimited workspace and a workspace outside India are never charged", async () => {
    const abroad = await workspace("US");
    expect(await lc.isMeteredWorkspace(abroad)).toBe(false);
    expect(await lc.chargeLinkCredit(abroad, "deal:930001")).toEqual({ ok: true, charged: false, balance: null });
    expect(await ledger(abroad.organizationId!)).toHaveLength(0);
    // Switching only the country in Settings doesn't make links free: a workspace billing in rupees is still charged.
    expect(await lc.isMeteredWorkspace(await workspace("US", "INR"))).toBe(true);

    const founder = await workspace();
    const before = process.env.UNLIMITED_ORG_IDS;
    process.env.UNLIMITED_ORG_IDS = founder.organizationId!;
    try {
      expect(await lc.isMeteredWorkspace(founder)).toBe(false);
      for (let i = 0; i < 7; i++) expect((await lc.chargeLinkCredit(founder, `deal:94000${i}`)).ok).toBe(true);
      expect(await ledger(founder.organizationId!)).toHaveLength(0);
    } finally {
      if (before === undefined) delete process.env.UNLIMITED_ORG_IDS; else process.env.UNLIMITED_ORG_IDS = before;
    }
  });

  it("buying the 5-link pack: the order freezes ₹79 / 5, the paid webhook adds 5 credits once, a full refund takes back only the unused", async () => {
    const u = await workspace();
    const { rows: [pack] } = await q.query(`SELECT id, units, price_rupees FROM credit_packs WHERE kind = 'link' AND units = 5 AND active`);
    expect(pack).toBeTruthy();
    let n = 0;
    const made = await orders.createCreditPackOrder(u, pack.id, async (a) => ({ id: `order_t${randomBytes(5).toString("hex")}${n++}`, amount: a.amountInRupees * 100, currency: "INR" }));
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    expect(made.priceRupees).toBe(pack.price_rupees);
    // A double click a moment later continues the same order instead of opening a second payment.
    const again = await orders.createCreditPackOrder(u, pack.id, async () => { throw new Error("must not create a second order"); });
    expect(again).toMatchObject({ ok: true, reused: true });

    for (let i = 0; i < 5; i++) await lc.chargeLinkCredit(u, `deal:95000${i}`); // the free 5, all spent
    expect(await balance(u)).toBe(0);

    const entity = { id: `pay_t${randomBytes(5).toString("hex")}`, order_id: made.order.id, status: "captured", amount: pack.price_rupees * 100, currency: "INR", created_at: Math.floor(Date.now() / 1000) };
    const deliveries = await Promise.all(Array.from({ length: 4 }, () => events.handleWebhookEvent({ event: "payment.captured", payload: { payment: { entity } } }, deps.paymentOrderStore, deps.paymentEffects)));
    expect(deliveries.filter((d) => d.kind === "granted")).toHaveLength(1);
    expect(await balance(u)).toBe(5);

    await lc.chargeLinkCredit(u, "deal:950010");
    await lc.chargeLinkCredit(u, "deal:950011");
    expect(await balance(u)).toBe(3);
    const refund = await events.handleWebhookEvent({ event: "payment.refunded", payload: { payment: { entity: { ...entity, status: "refunded", amount_refunded: entity.amount } } } }, deps.paymentOrderStore, deps.paymentEffects);
    expect(refund).toMatchObject({ kind: "refunded", clawback: "revoked" });
    expect(await balance(u)).toBe(0);
    // The two links made with bought credits stay made; the refund is recorded once.
    const again2 = await events.handleWebhookEvent({ event: "payment.refunded", payload: { payment: { entity: { ...entity, status: "refunded", amount_refunded: entity.amount } } } }, deps.paymentOrderStore, deps.paymentEffects);
    expect(again2.kind).not.toBe("refunded");
    expect((await ledger(u.organizationId!)).filter((l: any) => l.reason === "refund")).toHaveLength(1);
  });

  it("a pack that is not a link pack, or not on sale, cannot be bought", async () => {
    const u = await workspace();
    expect(await orders.createCreditPackOrder(u, 99_999_999, async () => { throw new Error("no"); })).toMatchObject({ ok: false, code: "PACK_UNAVAILABLE" });
    expect(await orders.createCreditPackOrder(u, "abc", async () => { throw new Error("no"); })).toMatchObject({ ok: false, code: "INVALID_PACK" });
  });
});
