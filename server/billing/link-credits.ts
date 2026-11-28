/**
 * Link credits, the money-path store (rules and words: shared/link-credits.ts).
 *
 * The invariants:
 *  - One credit per deal, ever. A charge writes a consume ledger line keyed `deal:<id>` (or `contract:<id>`) under the
 *    (reason, source_ref) unique index, and the check "already charged?" runs under a per-workspace advisory lock in
 *    the same transaction, so two clicks at once spend one credit, and a fresh link, a re-send or an edit spends none.
 *  - The free credits are granted once per workspace (ledger line `free:<orgId>`, same unique index), lazily: the
 *    first time the balance is read or a credit is spent. Existing workspaces get them too, the same way.
 *  - No overspend: consumeCreditTx locks the open lots FOR UPDATE and the CHECK keeps remaining in [0, units].
 *  - The charge comes BEFORE the link is made. If making the link then fails, the deal is already paid for, so trying
 *    again costs nothing: a failure can never take a second credit, and a link can never be made without one.
 *  - Never charged: an unlimited workspace (UNLIMITED_ORG_IDS) and a workspace outside India (there is no way for it
 *    to buy credits, so it is not metered at all).
 */
import { and, eq, sql } from "drizzle-orm";
import { creditLedger, creditLots, type User } from "@shared/schema";
import { documentLocaleSettings } from "@shared/money";
import { LINK_FREE_CREDITS, NO_LINK_CREDITS, linkChargeRef } from "@shared/link-credits";
import { db } from "../db";
import { storage } from "../storage";
import { isUnlimitedOrg } from "../unlimited";
import { consumeCreditTx } from "./credits";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** pg_advisory_xact_lock class for link-credit charges (other money locks use 7310001…7310003). */
const LINK_CHARGE_LOCK = 7310021;

const at = (d: Date) => d.toISOString();

/**
 * Is this workspace charged for links? Yes when it is in India OR bills in rupees: country and currency are both
 * editable in Settings, so switching only the country must not make links free (a rupee workspace is exactly who can
 * pay by Razorpay and whose clients pay by UPI). Not charged: unlimited workspaces, and workspaces outside India that
 * bill in another currency (there is no way for them to buy).
 */
export async function isMeteredWorkspace(user: Pick<User, "organizationId"> & Partial<User>): Promise<boolean> {
  const orgId = user.organizationId;
  if (!orgId || isUnlimitedOrg(orgId)) return false;
  const org = await storage.getOrganization(orgId);
  const loc = documentLocaleSettings(org, user as User);
  return loc.country === "IN" || loc.currency === "INR";
}

/** Give the workspace its free credits, once (idempotent by the `free:<orgId>` ledger line). Inside the caller's tx. */
async function ensureFreeCreditsTx(tx: Tx, orgId: string, now: Date): Promise<void> {
  const marked = await tx.insert(creditLedger).values({
    organizationId: orgId, kind: "link", delta: LINK_FREE_CREDITS, reason: "free", sourceRef: `free:${orgId}`,
    note: "Free link credits for a new workspace", createdAt: now,
  }).onConflictDoNothing().returning({ id: creditLedger.id });
  if (!marked.length) return; // already given
  const [lot] = await tx.insert(creditLots).values({
    organizationId: orgId, kind: "link", units: LINK_FREE_CREDITS, remaining: LINK_FREE_CREDITS, source: "free", createdAt: now,
  }).returning({ id: creditLots.id });
  await tx.update(creditLedger).set({ lotId: lot.id }).where(eq(creditLedger.id, marked[0].id));
}

async function linkBalanceTx(tx: Tx, orgId: string, now: Date): Promise<number> {
  const r = await tx.execute(sql`
    SELECT COALESCE(sum(remaining), 0)::int AS n FROM credit_lots
    WHERE organization_id = ${orgId} AND kind = 'link' AND remaining > 0
      AND (expires_at IS NULL OR expires_at > ${at(now)}::timestamp)`);
  return Number((r.rows[0] as { n?: number } | undefined)?.n ?? 0);
}

/** Link credits left (granting the free ones first, if this workspace never had them). */
export async function linkCreditBalance(orgId: string, now: Date = new Date()): Promise<number> {
  return db.transaction(async (tx) => {
    await ensureFreeCreditsTx(tx, orgId, now);
    return linkBalanceTx(tx, orgId, now);
  });
}

/** Has this deal (or agreement) already been paid for? A consume line exists for it. */
async function alreadyChargedTx(tx: Tx, ref: string): Promise<boolean> {
  const [row] = await tx.select({ id: creditLedger.id }).from(creditLedger)
    .where(and(eq(creditLedger.reason, "consume"), eq(creditLedger.kind, "link"), eq(creditLedger.sourceRef, ref))).limit(1);
  return !!row;
}

export type LinkCharge =
  | { ok: true; charged: boolean; balance: number | null }
  | { ok: false; status: 402; code: typeof NO_LINK_CREDITS; error: string };

export const NO_CREDITS_MESSAGE = "You have used all your link credits. Buy more to send this link (₹19 a link).";

/**
 * Spend one credit for a new deal link, or nothing when this deal was already paid for (or the workspace isn't
 * metered). `ref` is linkChargeRef(...) from shared/link-credits.ts.
 */
export async function chargeLinkCredit(user: User, ref: string, now: Date = new Date()): Promise<LinkCharge> {
  if (!(await isMeteredWorkspace(user))) return { ok: true, charged: false, balance: null };
  const orgId = user.organizationId!;
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${LINK_CHARGE_LOCK}, hashtext(${orgId}))`);
    await ensureFreeCreditsTx(tx, orgId, now);
    if (await alreadyChargedTx(tx, ref)) return { ok: true as const, charged: false, balance: await linkBalanceTx(tx, orgId, now) };
    const lots = await consumeCreditTx(tx, { orgId, kind: "link", sourceRef: ref, now });
    if (!lots) return { ok: false as const, status: 402 as const, code: NO_LINK_CREDITS, error: NO_CREDITS_MESSAGE };
    return { ok: true as const, charged: true, balance: await linkBalanceTx(tx, orgId, now) };
  });
}

/** Is a link for this ref already paid for (or free here)? For the deal page's "this uses 1 credit" line. */
export async function linkAlreadyPaid(user: User, ref: string): Promise<boolean> {
  if (!(await isMeteredWorkspace(user))) return true;
  const [row] = await db.select({ id: creditLedger.id }).from(creditLedger)
    .where(and(eq(creditLedger.reason, "consume"), eq(creditLedger.kind, "link"), eq(creditLedger.sourceRef, ref))).limit(1);
  return !!row;
}

/**
 * The charge for making a client link, called by every route that makes one (the one link, a quote share link, an
 * agreement signing link) BEFORE it makes anything. Free when this deal (or agreement) already has, or ever had, a
 * client link — a link made before credits existed, a fresh link after an edit, a re-send — so only a deal's FIRST
 * link costs a credit. Otherwise one credit, once per deal (chargeLinkCredit).
 */
export async function chargeForFirstLink(user: User, o: { dealId?: number | null; contractId?: number | null }): Promise<LinkCharge> {
  const contract = o.contractId ? await storage.getContract(o.contractId) : undefined;
  const dealId = o.dealId ?? contract?.dealId ?? null;
  const ref = linkChargeRef({ dealId, contractId: o.contractId });
  if (!ref) return { ok: true, charged: false, balance: null };
  if (dealId) {
    const [quote, dealContract] = await Promise.all([storage.getQuoteByDealId(dealId), storage.getContractByDealId(dealId)]);
    if (quote?.shareToken || dealContract?.clientShareToken) return { ok: true, charged: false, balance: null };
  } else if (contract?.clientShareToken) {
    return { ok: true, charged: false, balance: null };
  }
  return chargeLinkCredit(user, ref);
}
