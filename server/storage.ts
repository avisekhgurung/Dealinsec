import { randomBytes } from "crypto";
import { db } from "./db";
import { eq, asc, desc, sql, and, gte, inArray, isNull } from "drizzle-orm";
import { LIST_PRICES, PAID_TIERS, dayValue, isPaidTier, planAfterRefund, pooledSeats, seatsAfterRefund, tierRank, type PaidTier, type PlanPrices } from "./billing/plan-terms";
import { assertNoProtectedContractFields, assertNewAgreementRow, assertRevisableOnly } from "@shared/agreement-lifecycle";
import { canonicalEmail } from "@shared/email";
import { DEFAULT_ROLE_SEEDS } from "@shared/permissions";
import {
  users, deals, contracts, invoices, brandInvoices, invoiceAttachments, creditTransactions, payuOrders, quotes, referrals,
  organizations, invitations, activityLogs, orgRoles, invoiceCounters,
  type OrgCustomRole,
  type User, type UpsertUser,
  type Deal, type InsertDeal,
  type Contract, type InsertContract,
  type Invoice, type InsertInvoice,
  type BrandInvoice, type InsertBrandInvoice,
  type InvoiceAttachment, type InsertInvoiceAttachment,
  type CreditTransaction, type InsertCreditTransaction,
  type PayuOrder, type InsertPayuOrder,
  type Quote, type InsertQuote,
  type Referral, type InsertReferral,
  type Organization, type Invitation, type InsertInvitation,
  type ActivityLog, type InsertActivityLog
} from "@shared/schema";
import { formatInvoiceNumber, invoiceSeriesPeriod, resolveInvoiceSeries } from "@shared/invoice-numbering";

/** Advisory lock key for agreement creation, per deal: pg_advisory_xact_lock(AGREEMENT_CREATE_LOCK, dealId). */
export const AGREEMENT_CREATE_LOCK = 7_310_010;

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getBrandUsers(): Promise<User[]>;

  getDeals(userId: string): Promise<Deal[]>;
  getDeal(id: number): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: number, updates: Partial<Deal>): Promise<Deal | undefined>;
  getDealsForBrand(brandUserId: string): Promise<Deal[]>;

  getContracts(userId: string): Promise<Contract[]>;
  getContract(id: number): Promise<Contract | undefined>;
  getContractByDealId(dealId: number): Promise<Contract | undefined>;
  getContractByShareToken(token: string): Promise<Contract | undefined>;
  createContract(contract: InsertContract): Promise<Contract>;
  /**
   * The one way the app creates an agreement: under a per-deal lock, inside a transaction, it re-checks for an
   * existing agreement and inserts only if there is none. Concurrent requests for one deal can't both insert.
   */
  createContractOnce(contract: InsertContract): Promise<{ created: true; contract: Contract } | { created: false; existing: Contract }>;
  /** General edits only: throws on any PROTECTED_CONTRACT_FIELDS key (status, signature, link, proof, identity). */
  updateContract(id: number, updates: Partial<Contract>): Promise<Contract | undefined>;
  /** The client's signature, once, and only through the link that is live now. undefined = refused (409). */
  claimContractSignatureOnce(id: number, token: string, updates: Partial<Contract>): Promise<Contract | undefined>;
  /** A new signing link, only while nobody has signed; Draft becomes Pending. undefined = refused (409). */
  shareContract(id: number, token: string, snapshot: unknown): Promise<Contract | undefined>;
  /** Revoke the link; an unsigned Pending agreement goes back to Draft. */
  /** `onlyUnsigned`: refuse (undefined) if the client has signed, decided in the same UPDATE (no race). */
  revokeContractShare(id: number, opts?: { onlyUnsigned?: boolean }): Promise<Contract | undefined>;
  /** The owner-attested signed copy: Signed, unless the client signed online. undefined = refused (409). */
  recordContractProof(id: number, proof: { proofFileName: string; proofFilePath: string }): Promise<Contract | undefined>;
  /** Record or clear the e-stamp reference while the client hasn't signed. undefined = refused (409). */
  setContractEstamp(id: number, estamp: Pick<Contract, "estampCertificateNo" | "estampDate" | "estampAmountMinor" | "estampAuthority">): Promise<Contract | undefined>;
  /** Revise the terms of an agreement nobody has signed (optionally revoking its link). undefined = refused (409). */
  reviseUnsignedContract(id: number, updates: Partial<Contract>, opts: { revokeLink: boolean }): Promise<Contract | undefined>;
  getContractsForBrand(brandUserId: string): Promise<Contract[]>;
  /**
   * Whether a local upload name (already validated against UPLOAD_FILE_NAME) is referenced by a record the SERVER
   * wrote for this owner: an agreement's proof or an invoice document. Profile image fields are client-written and
   * never count. Used only for older, untagged names.
   */
  hasOwnerUploadReference(owner: { organizationId?: string | null; userId: string }, name: string): Promise<boolean>;

  getInvoices(userId: string): Promise<Invoice[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: number, updates: Partial<Invoice>): Promise<Invoice | undefined>;
  
  getBrandInvoices(userId: string): Promise<BrandInvoice[]>;
  getBrandInvoice(id: number): Promise<BrandInvoice | undefined>;
  createBrandInvoice(invoice: InsertBrandInvoice): Promise<BrandInvoice>;
  updateBrandInvoice(id: number, updates: Partial<BrandInvoice>): Promise<BrandInvoice | undefined>;
  deleteBrandInvoice(id: number): Promise<void>;

  getInvoiceAttachments(brandInvoiceId: number): Promise<InvoiceAttachment[]>;
  getInvoiceAttachment(id: number): Promise<InvoiceAttachment | undefined>;
  createInvoiceAttachment(data: InsertInvoiceAttachment): Promise<InvoiceAttachment>;
  deleteInvoiceAttachment(id: number): Promise<void>;
  
  generateInvoiceNumber(): Promise<string>;
  generateBrandInvoiceNumber(): Promise<string>;
  
  getCreditTransactions(userId: string): Promise<CreditTransaction[]>;
  createCreditTransaction(transaction: InsertCreditTransaction): Promise<CreditTransaction>;
  ensureMonthlyCredits(userId: string): Promise<User | undefined>;
  spendDealCredit(userId: string): Promise<{ ok: boolean; user?: User }>;
  regrantDealCredit(userId: string): Promise<void>;
  addPurchasedCredits(userId: string, amount: number, type: string, paymentAmount?: number): Promise<User | undefined>;
  activateProPlan(userId: string, days: number, term: "monthly" | "yearly", plan?: PaidTier, prices?: PlanPrices): Promise<User | undefined>;
  revokePlanOrder(order: PayuOrder, terms: Readonly<Record<string, { tier: PaidTier; days: number }>>, prices: PlanPrices): Promise<"revoked" | "lapsed">;
  recentPendingOrder(o: { userId: string; purpose: string; amount: number; credits: number; since: Date }): Promise<PayuOrder | undefined>;
  activateDealBoost(userId: string, days: number): Promise<User | undefined>;
  revokeDealBoost(userId: string, days: number): Promise<User | undefined>;

  createPayuOrder(order: InsertPayuOrder): Promise<PayuOrder>;
  getPayuOrder(orderId: string): Promise<PayuOrder | undefined>;
  getPayuOrderByPaymentId(paymentId: string): Promise<PayuOrder | undefined>;
  updatePayuOrder(orderId: string, updates: Partial<PayuOrder>): Promise<PayuOrder | undefined>;
  completePayuOrderOnce(orderId: string, updates: Partial<PayuOrder>): Promise<PayuOrder | undefined>;
  markPayuOrderFailedIfPending(orderId: string): Promise<void>;
  markPayuOrderReviewIfOpen(orderId: string, paymentId: string): Promise<boolean>;
  markPayuOrderRefundedOnce(orderId: string): Promise<PayuOrder | undefined>;
  reopenPayuOrderAfterFailedGrant(orderId: string, paymentId: string): Promise<boolean>;
  reopenPayuOrderAfterFailedRefund(orderId: string): Promise<boolean>;
  closeUnfulfilledPayuOrderAsRefunded(orderId: string, paymentId: string): Promise<PayuOrder | undefined>;
  completeReviewedPayuOrderOnce(orderId: string, paymentId: string): Promise<PayuOrder | undefined>;
  returnPayuOrderToReview(orderId: string, paymentId: string): Promise<boolean>;

  createQuote(data: InsertQuote): Promise<Quote>;
  getQuoteByDealId(dealId: number): Promise<Quote | undefined>;
  getQuoteByShareToken(token: string): Promise<Quote | undefined>;
  getQuotesByDealId(dealId: number): Promise<Quote[]>;
  updateQuote(id: number, updates: Partial<Quote>): Promise<Quote | undefined>;

  getBrandInvoicesByDealId(dealId: number): Promise<BrandInvoice[]>;
  getBrandInvoicesByDealIdForOrg(dealId: number, orgId: string, userId?: string): Promise<BrandInvoice[]>;

  getUserByReferralCode(code: string): Promise<User | undefined>;
  createReferral(data: InsertReferral): Promise<Referral>;
  getReferralsByUser(userId: string): Promise<Referral[]>;

  // ── Organizations, team, invitations, activity ──
  createOrganization(name: string, slug: string): Promise<Organization>;
  getOrganization(id: string): Promise<Organization | undefined>;
  updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization | undefined>;
  getOrgMembers(orgId: string): Promise<User[]>;
  getOrgOwner(orgId: string): Promise<User | undefined>;
  anonymizeUser(userId: string): Promise<void>;
  countActiveMembers(orgId: string): Promise<number>;
  getDealsByOrg(orgId: string, userId?: string): Promise<Deal[]>;
  getContractsByOrg(orgId: string, userId?: string): Promise<Contract[]>;
  getInvoicesByOrg(orgId: string, userId?: string): Promise<Invoice[]>;
  getBrandInvoicesByOrg(orgId: string, userId?: string): Promise<BrandInvoice[]>;
  getQuotesByOrg(orgId: string, userId?: string): Promise<(Quote & { deal: Deal | null })[]>;
  createInvitation(data: InsertInvitation): Promise<Invitation>;
  getInvitationByToken(token: string): Promise<Invitation | undefined>;
  getPendingInvitations(orgId: string): Promise<Invitation[]>;
  updateInvitation(id: number, updates: Partial<Invitation>): Promise<Invitation | undefined>;
  logActivity(entry: InsertActivityLog): Promise<void>;
  getActivityLogs(orgId: string, limit?: number): Promise<ActivityLog[]>;
  activateExtraSeats(orgId: string, qty: number, days: number): Promise<Organization | undefined>;
  revokeExtraSeats(orgId: string, qty: number, days: number): Promise<Organization | undefined>;
}

export class DatabaseStorage implements IStorage {
  private invoiceCounter = 1000;

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    // Case-insensitive: "Name@Gmail.com" at signup and "name@gmail.com" at password reset are the same mailbox.
    // An exact-case row wins if the table (pre-migration) still holds two rows differing only in case.
    const rows = await db.select().from(users).where(sql`lower(${users.email}) = lower(${email.trim()})`);
    return rows.find((u) => u.email === email) ?? rows[0];
  }

  async createUser(userData: UpsertUser): Promise<User> {
    // email_canonical is derived here — the single choke point across all
    // signup paths (email, Google, invite-accept) — so the trial's
    // one-per-mailbox dedupe can never be skipped by a forgotten call site.
    const values = {
      ...userData,
      emailCanonical: userData.emailCanonical ?? canonicalEmail(userData.email),
    };
    const [user] = await db.insert(users).values(values).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set({ ...updates, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getBrandUsers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, "brand"));
  }

  /** Brand users already linked to this organization's deals — the only ones its members may see or pick.
   *  (The platform-wide list leaked every brand account's name/email to any signed-in user.) */
  async getBrandUsersForOrg(orgId: string): Promise<User[]> {
    return db.select().from(users).where(
      sql`${users.role} = 'brand' AND ${users.id} IN (SELECT ${deals.brandUserId} FROM ${deals} WHERE ${deals.organizationId} = ${orgId} AND ${deals.brandUserId} IS NOT NULL)`,
    );
  }

  async getDeals(userId: string): Promise<Deal[]> {
    return db.select().from(deals).where(eq(deals.userId, userId));
  }

  async getDeal(id: number): Promise<Deal | undefined> {
    const [deal] = await db.select().from(deals).where(eq(deals.id, id));
    return deal;
  }

  async createDeal(deal: InsertDeal): Promise<Deal> {
    const [created] = await db.insert(deals).values(deal as any).returning();
    return created;
  }

  async updateDeal(id: number, updates: Partial<Deal>): Promise<Deal | undefined> {
    const [updated] = await db.update(deals).set(updates).where(eq(deals.id, id)).returning();
    return updated;
  }

  async getDealsForBrand(brandUserId: string): Promise<Deal[]> {
    return db.select().from(deals).where(eq(deals.brandUserId, brandUserId));
  }

  async getContracts(userId: string): Promise<Contract[]> {
    return db.select().from(contracts).where(eq(contracts.userId, userId));
  }

  async getContract(id: number): Promise<Contract | undefined> {
    const [contract] = await db.select().from(contracts).where(eq(contracts.id, id));
    return contract;
  }

  async getContractByDealId(dealId: number): Promise<Contract | undefined> {
    // Deterministic even where an older race left two agreements on one deal:
    // the signed one first, then the oldest.
    const [contract] = await db.select().from(contracts).where(eq(contracts.dealId, dealId))
      .orderBy(desc(contracts.signedByBrand), asc(contracts.id)).limit(1);
    return contract;
  }

  /** The ONLY lookup the public sign page is allowed: by the opaque token. */
  async getContractByShareToken(token: string): Promise<Contract | undefined> {
    const [contract] = await db.select().from(contracts).where(eq(contracts.clientShareToken, token)).limit(1);
    return contract;
  }

  async createContract(contract: InsertContract): Promise<Contract> {
    // Every new agreement starts Draft, unsigned, with no link and no proof — whoever the caller is.
    assertNewAgreementRow(contract as Record<string, unknown>);
    const [created] = await db.insert(contracts).values(contract as any).returning();
    return created;
  }

  async createContractOnce(contract: InsertContract): Promise<{ created: true; contract: Contract } | { created: false; existing: Contract }> {
    assertNewAgreementRow(contract as Record<string, unknown>);
    return db.transaction(async (tx) => {
      // Two-int advisory lock (its own key space, apart from the bigint budget locks), released at commit.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${AGREEMENT_CREATE_LOCK}::int, ${contract.dealId}::int)`);
      const [existing] = await tx.select().from(contracts).where(eq(contracts.dealId, contract.dealId))
        .orderBy(desc(contracts.signedByBrand), asc(contracts.id)).limit(1);
      if (existing) return { created: false as const, existing };
      const [created] = await tx.insert(contracts).values(contract as any).returning();
      return { created: true as const, contract: created };
    });
  }

  async updateContract(id: number, updates: Partial<Contract>): Promise<Contract | undefined> {
    assertNoProtectedContractFields(updates);
    const [updated] = await db.update(contracts).set(updates).where(eq(contracts.id, id)).returning();
    return updated;
  }

  // The dedicated writers below carry their rule in the WHERE clause, so it is
  // decided by the row as it is when the UPDATE runs, not by an earlier read
  // (under READ COMMITTED a concurrent UPDATE re-checks the WHERE against the
  // row it waited for). Each mirrors a predicate in shared/agreement-lifecycle.ts.

  async shareContract(id: number, token: string, snapshot: unknown): Promise<Contract | undefined> {
    const [updated] = await db.update(contracts)
      .set({
        clientShareToken: token,
        clientSignShareSnapshot: snapshot as any,
        clientSharedAt: new Date(),
        clientShareRevokedAt: null,
        status: sql`CASE WHEN ${contracts.status} = 'Draft' THEN 'Pending' ELSE ${contracts.status} END`,
      })
      .where(and(eq(contracts.id, id), eq(contracts.signedByBrand, false), isNull(contracts.clientSignedAt)))
      .returning();
    return updated;
  }

  async revokeContractShare(id: number, opts: { onlyUnsigned?: boolean } = {}): Promise<Contract | undefined> {
    const [updated] = await db.update(contracts)
      .set({
        clientShareRevokedAt: new Date(),
        status: sql`CASE WHEN ${contracts.status} = 'Pending' AND ${contracts.signedByBrand} = false AND ${contracts.clientSignedAt} IS NULL THEN 'Draft' ELSE ${contracts.status} END`,
      })
      .where(opts.onlyUnsigned
        ? and(eq(contracts.id, id), eq(contracts.signedByBrand, false), isNull(contracts.clientSignedAt))
        : eq(contracts.id, id))
      .returning();
    return updated;
  }

  async recordContractProof(id: number, proof: { proofFileName: string; proofFilePath: string }): Promise<Contract | undefined> {
    const [updated] = await db.update(contracts)
      .set({ proofFileName: proof.proofFileName, proofFilePath: proof.proofFilePath, status: "Signed", signedByBrand: true, signedDate: new Date().toISOString() })
      .where(and(eq(contracts.id, id), isNull(contracts.clientSignedAt)))
      .returning();
    return updated;
  }

  async setContractEstamp(id: number, estamp: Pick<Contract, "estampCertificateNo" | "estampDate" | "estampAmountMinor" | "estampAuthority">): Promise<Contract | undefined> {
    const [updated] = await db.update(contracts)
      .set({
        estampCertificateNo: estamp.estampCertificateNo,
        estampDate: estamp.estampDate,
        estampAmountMinor: estamp.estampAmountMinor,
        estampAuthority: estamp.estampAuthority,
      })
      .where(and(eq(contracts.id, id), eq(contracts.signedByBrand, false), isNull(contracts.clientSignedAt)))
      .returning();
    return updated;
  }

  async reviseUnsignedContract(id: number, updates: Partial<Contract>, opts: { revokeLink: boolean }): Promise<Contract | undefined> {
    assertRevisableOnly(updates);
    const now = new Date();
    const [updated] = await db.update(contracts)
      .set({
        ...updates,
        // The issuer's own signature stays; it is re-dated to the moment they confirmed the revised terms.
        signedByInfluencerDate: now.toISOString(),
        ...(opts.revokeLink
          ? { clientShareRevokedAt: now, status: sql`CASE WHEN ${contracts.status} = 'Pending' THEN 'Draft' ELSE ${contracts.status} END` }
          : {}),
      })
      .where(and(eq(contracts.id, id), eq(contracts.signedByBrand, false), isNull(contracts.clientSignedAt)))
      .returning();
    return updated;
  }

  async claimContractSignatureOnce(id: number, token: string, updates: Partial<Contract>): Promise<Contract | undefined> {
    // Atomic claim, same pattern as completePayuOrderOnce: the "not already
    // signed" guard lives in the WHERE clause, not in a read-then-write in
    // the route. Of two concurrent sign requests for the same contract,
    // exactly one row is returned; the loser gets undefined and the route
    // reports 409, never a stomped or duplicated signature.
    const [updated] = await db.update(contracts)
      .set({ ...updates, signedByBrand: true })
      // Also: still unsigned online, and signed through the link that is live NOW. A link
      // re-made (new token, new snapshot) or revoked after the signer loaded the page can't
      // be signed: the hash the route computed covers the snapshot that signer saw.
      .where(and(
        eq(contracts.id, id),
        eq(contracts.signedByBrand, false),
        isNull(contracts.clientSignedAt),
        eq(contracts.clientShareToken, token),
        isNull(contracts.clientShareRevokedAt),
      ))
      .returning();
    return updated;
  }

  async hasOwnerUploadReference(owner: { organizationId?: string | null; userId: string }, name: string): Promise<boolean> {
    const contractOwner = owner.organizationId
      ? sql`${contracts.organizationId} = ${owner.organizationId}`
      : sql`(${contracts.organizationId} IS NULL AND ${contracts.userId} = ${owner.userId})`;
    const invoiceOwner = owner.organizationId
      ? sql`${brandInvoices.organizationId} = ${owner.organizationId}`
      : sql`(${brandInvoices.organizationId} IS NULL AND ${brandInvoices.userId} = ${owner.userId})`;
    const proof = await db.select({ id: contracts.id }).from(contracts)
      .where(sql`${contractOwner} AND (${contracts.proofFilePath} = ${"/uploads/" + name} OR ${contracts.proofFilePath} LIKE ${"%/" + name})`)
      .limit(1);
    if (proof.length) return true;
    const doc = await db.select({ id: invoiceAttachments.id }).from(invoiceAttachments)
      .innerJoin(brandInvoices, eq(invoiceAttachments.brandInvoiceId, brandInvoices.id))
      .where(sql`${invoiceOwner} AND ${invoiceAttachments.fileUrl} = ${"/uploads/" + name}`)
      .limit(1);
    return doc.length > 0;
  }

  async getContractsForBrand(brandUserId: string): Promise<Contract[]> {
    const brandDeals = await this.getDealsForBrand(brandUserId);
    const dealIds = brandDeals.map(d => d.id);
    if (dealIds.length === 0) return [];
    const result = await db.select().from(contracts);
    return result.filter(c => dealIds.includes(c.dealId));
  }

  async getInvoices(userId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.userId, userId));
  }

  async getInvoice(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [created] = await db.insert(invoices).values(invoice as any).returning();
    return created;
  }

  async updateInvoice(id: number, updates: Partial<Invoice>): Promise<Invoice | undefined> {
    const [updated] = await db.update(invoices).set(updates).where(eq(invoices.id, id)).returning();
    return updated;
  }

  async generateInvoiceNumber(): Promise<string> {
    this.invoiceCounter++;
    return `INV-${Date.now()}-${this.invoiceCounter}`;
  }

  async getBrandInvoices(userId: string): Promise<BrandInvoice[]> {
    return db.select().from(brandInvoices).where(eq(brandInvoices.userId, userId));
  }

  async getBrandInvoice(id: number): Promise<BrandInvoice | undefined> {
    const [invoice] = await db.select().from(brandInvoices).where(eq(brandInvoices.id, id));
    return invoice;
  }

  async createBrandInvoice(invoice: InsertBrandInvoice): Promise<BrandInvoice> {
    const [created] = await db.insert(brandInvoices).values(invoice as any).returning();
    return created;
  }

  async updateBrandInvoice(id: number, updates: Partial<BrandInvoice>): Promise<BrandInvoice | undefined> {
    const [updated] = await db.update(brandInvoices).set(updates).where(eq(brandInvoices.id, id)).returning();
    return updated;
  }

  async deleteBrandInvoice(id: number): Promise<void> {
    await db.delete(brandInvoices).where(eq(brandInvoices.id, id));
  }

  /** Per-org sequential number in the org's invoice series — INV-2627-0001 for
   *  every existing organization, INV-2026-0001 for a new one outside India. The
   *  shape and the period are decided in shared/invoice-numbering.ts; this
   *  method owns only the atomic upsert, so two simultaneous invoices can
   *  never take the same number. Falls back to the legacy generator only if
   *  the org id is missing.
   *
   *  The org's existing counter rows are read first because they ARE the pin:
   *  an organization keeps numbering in the series it has already issued in,
   *  whatever its country says today. */
  async generateOrgInvoiceNumber(orgId: string | null | undefined): Promise<string> {
    if (!orgId) return this.generateBrandInvoiceNumber();
    const [org, counters] = await Promise.all([
      this.getOrganization(orgId),
      db.select({ key: invoiceCounters.fy }).from(invoiceCounters).where(eq(invoiceCounters.organizationId, orgId)),
    ]);
    const series = resolveInvoiceSeries(org, counters.map((c) => c.key));
    const period = invoiceSeriesPeriod(series, new Date());
    const [row] = await db
      .insert(invoiceCounters)
      .values({ organizationId: orgId, fy: period.counterKey, lastNo: 1 })
      .onConflictDoUpdate({
        target: [invoiceCounters.organizationId, invoiceCounters.fy],
        set: { lastNo: sql`${invoiceCounters.lastNo} + 1` },
      })
      .returning();
    return formatInvoiceNumber(series, period, row.lastNo);
  }

  /**
   * A quotation number of the workspace's own, like its invoices: QUO-2627-0001 (28 Nov 2026 audit: the number was
   * the database id, so a new account's first quote read "QUO-0035" and showed how many quotes exist site-wide).
   * Same series and period as the invoices; its counter row lives in invoice_counters under a "Q"-prefixed key, which
   * resolveInvoiceSeries ignores (seriesModeOfCounterKey → null), so invoice numbering is untouched. The legacy
   * QUO-0035 shape has one segment fewer, so the two can never coincide.
   */
  async generateOrgQuoteNumber(orgId: string | null | undefined): Promise<string | null> {
    if (!orgId) return null;
    const [org, counters] = await Promise.all([
      this.getOrganization(orgId),
      db.select({ key: invoiceCounters.fy }).from(invoiceCounters).where(eq(invoiceCounters.organizationId, orgId)),
    ]);
    const series = resolveInvoiceSeries(org, counters.map((c) => c.key));
    const period = invoiceSeriesPeriod(series, new Date());
    const [row] = await db
      .insert(invoiceCounters)
      .values({ organizationId: orgId, fy: `Q${period.counterKey}`, lastNo: 1 })
      .onConflictDoUpdate({
        target: [invoiceCounters.organizationId, invoiceCounters.fy],
        set: { lastNo: sql`${invoiceCounters.lastNo} + 1` },
      })
      .returning();
    return formatInvoiceNumber({ ...series, prefix: "QUO" }, period, row.lastNo);
  }

  async generateBrandInvoiceNumber(): Promise<string> {
    this.invoiceCounter++;
    return `BINV-${Date.now()}-${this.invoiceCounter}`;
  }

  async getInvoiceAttachments(brandInvoiceId: number): Promise<InvoiceAttachment[]> {
    return db.select().from(invoiceAttachments)
      .where(eq(invoiceAttachments.brandInvoiceId, brandInvoiceId))
      .orderBy(desc(invoiceAttachments.createdAt));
  }

  async getInvoiceAttachment(id: number): Promise<InvoiceAttachment | undefined> {
    const [attachment] = await db.select().from(invoiceAttachments).where(eq(invoiceAttachments.id, id));
    return attachment;
  }

  async createInvoiceAttachment(data: InsertInvoiceAttachment): Promise<InvoiceAttachment> {
    const [created] = await db.insert(invoiceAttachments).values(data as any).returning();
    return created;
  }

  async deleteInvoiceAttachment(id: number): Promise<void> {
    await db.delete(invoiceAttachments).where(eq(invoiceAttachments.id, id));
  }

  async getCreditTransactions(userId: string): Promise<CreditTransaction[]> {
    return db.select().from(creditTransactions)
      .where(eq(creditTransactions.userId, userId))
      .orderBy(desc(creditTransactions.createdAt));
  }

  async createCreditTransaction(transaction: InsertCreditTransaction): Promise<CreditTransaction> {
    const [created] = await db.insert(creditTransactions).values(transaction as any).returning();
    return created;
  }

  async ensureMonthlyCredits(userId: string): Promise<User | undefined> {
    // Lazy monthly reset: no cron exists (and the free-tier host sleeps), so
    // the reset happens on access. Atomic: of N concurrent callers the WHERE
    // guard lets exactly one row-update through. SET to 4 (not += 4) — unused
    // monthly credits do not roll over. Next reset is a month from NOW, so an
    // inactive user doesn't accrue several resets.
    const [updated] = await db.update(users)
      .set({
        monthlyDealCredits: 4,
        monthlyCreditsResetAt: sql`now() + interval '1 month'`,
        updatedAt: new Date(),
      })
      .where(sql`${users.id} = ${userId} AND ${users.monthlyCreditsResetAt} <= now()`)
      .returning();
    return updated; // undefined = no reset was due
  }

  async spendDealCredit(userId: string): Promise<{ ok: boolean; user?: User }> {
    // One atomic statement, monthly bucket first then legacy purchased. Both
    // CASE expressions read the pre-update row, so exactly one bucket loses 1;
    // the WHERE guard stops the spend at 0/0 (same pattern as the old
    // deductCreditIfSufficient). The ledger row records the post-spend
    // balances (RETURNING can't expose pre-update values, so which bucket was
    // hit is derivable from consecutive ledger entries rather than stored).
    const [row] = await db.update(users)
      .set({
        monthlyDealCredits: sql`CASE WHEN ${users.monthlyDealCredits} > 0 THEN ${users.monthlyDealCredits} - 1 ELSE ${users.monthlyDealCredits} END`,
        purchasedDealCredits: sql`CASE WHEN ${users.monthlyDealCredits} > 0 THEN ${users.purchasedDealCredits} ELSE ${users.purchasedDealCredits} - 1 END`,
        updatedAt: new Date(),
      })
      .where(sql`${users.id} = ${userId} AND (${users.monthlyDealCredits} > 0 OR ${users.purchasedDealCredits} > 0)`)
      .returning();
    if (!row) return { ok: false };
    await this.createCreditTransaction({
      userId,
      delta: -1,
      type: "usage",
      metadata: {
        action: "deal_creation",
        monthlyAfter: row.monthlyDealCredits,
        purchasedAfter: row.purchasedDealCredits,
      },
    });
    return { ok: true, user: row };
  }

  async regrantDealCredit(userId: string): Promise<void> {
    // Compensation for the rare path where the credit was spent but the deal
    // insert then failed. We can't tell which bucket spendDealCredit hit
    // (RETURNING only exposes post-update values), so refund into the
    // never-expiring purchased bucket: refunding into monthly would let the
    // next lazy reset (SET monthly = 4, no rollover) silently destroy a paid
    // legacy credit. Worst case a monthly-bucket spend becomes a permanent
    // credit — the error favors the user, and the ledger records it.
    await db.update(users)
      .set({
        purchasedDealCredits: sql`${users.purchasedDealCredits} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
    await this.createCreditTransaction({
      userId,
      delta: 1,
      type: "refund",
      metadata: { action: "deal_creation_failed" },
    });
  }

  async addPurchasedCredits(userId: string, amount: number, type: string, paymentAmount?: number): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set({
        purchasedDealCredits: sql`${users.purchasedDealCredits} + ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();

    if (updated) {
      await this.createCreditTransaction({
        userId,
        delta: amount,
        type,
        amount: paymentAmount,
        metadata: { credits: amount }
      });
    }
    return updated;
  }

  async activateProPlan(userId: string, days: number, term: "monthly" | "yearly", plan: PaidTier = "pro", prices: PlanPrices = LIST_PRICES): Promise<User | undefined> {
    // Atomic in SQL: renewals extend from the current expiry when the plan is
    // still active, else from now. Computing this in the UPDATE itself (not
    // read-modify-write in JS) means two concurrent grants both extend — no
    // lost paid term under the verify/webhook race or double-renewal.
    //
    // TRIAL INVARIANT: this must NOT add remaining trial days to the paid
    // term (a refund takes back only the paid month, so it would leave
    // free Pro days behind). Buying mid-trial: planExpiresAt is NULL, so
    // GREATEST gives NOW()+days; the unexpired trial changes no entitlement
    // (hasProAccess = pro || trial) and trialEndsAt stays untouched.
    //
    // CHANGING PLAN (server/billing/plan-terms.ts has the rules): time left carries UP at its value by price, never day
    // for day, or cheap months stacked before one Agency month would all become Agency. A payment for a lower plan that
    // lands after the workspace moved up (an order opened earlier) never downgrades it: its days are added at their value.
    const active = sql`${users.planExpiresAt} > NOW()`;
    const bought = sql`make_interval(days => ${days})`;
    const others = PAID_TIERS.filter((t) => t !== plan);
    const expiry = others.map((t) => tierRank(t) < tierRank(plan)
      ? sql`WHEN ${users.plan} = ${t} AND ${active} THEN NOW() + (${users.planExpiresAt} - NOW()) * ${dayValue(t, plan, prices)}::float8 + ${bought}`
      : sql`WHEN ${users.plan} = ${t} AND ${active} THEN ${users.planExpiresAt} + ${bought} * ${dayValue(plan, t, prices)}::float8`);
    const higher = others.filter((t) => tierRank(t) > tierRank(plan));
    const keeps = higher.length ? sql`${users.plan} IN (${sql.join(higher.map((t) => sql`${t}`), sql`, `)}) AND ${active}` : sql`FALSE`;
    const [updated] = await db.update(users)
      .set({
        plan: sql`CASE WHEN ${keeps} THEN ${users.plan} ELSE ${plan} END`,
        planTerm: sql`CASE WHEN ${keeps} THEN ${users.planTerm} ELSE ${term} END`,
        planExpiresAt: sql`CASE ${sql.join(expiry, sql` `)} ELSE GREATEST(COALESCE(${users.planExpiresAt}, NOW()), NOW()) + ${bought} END`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async activateDealBoost(userId: string, days: number): Promise<User | undefined> {
    // ₹99 Deal Boost: unlimited deals + quotations for `days`. Same atomic
    // GREATEST-extend as Pro, so buying again stacks the expiry.
    const [updated] = await db.update(users)
      .set({
        dealBoostExpiresAt: sql`GREATEST(COALESCE(${users.dealBoostExpiresAt}, NOW()), NOW()) + make_interval(days => ${days})`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async revokeDealBoost(userId: string, days: number): Promise<User | undefined> {
    // Refund clawback for a boost purchase.
    // TRIAL INVARIANT: never touches trial columns — a refund must not
    // destroy a legitimate remaining trial.
    const [updated] = await db.update(users)
      .set({
        dealBoostExpiresAt: sql`COALESCE(${users.dealBoostExpiresAt}, NOW()) - make_interval(days => ${days})`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async revokePlanOrder(order: PayuOrder, terms: Readonly<Record<string, { tier: PaidTier; days: number }>>, prices: PlanPrices): Promise<"revoked" | "lapsed"> {
    // Refund clawback for an order that bought plan time: what is left of that
    // month comes off, worked out from the buyer's completed orders (plan-terms.ts
    // planAfterRefund). The user row is locked so a purchase landing at the same
    // moment waits and extends what this leaves.
    // TRIAL INVARIANT: must never learn about trial columns — a day-5 refund
    // of a day-3 purchase falls back onto trial days 5-7 (accepted, bounded:
    // trialEndsAt is immutable after grant, so it can't be farmed).
    return db.transaction(async (tx) => {
      const [user] = await tx.select({ plan: users.plan, planExpiresAt: users.planExpiresAt }).from(users).where(eq(users.id, order.userId)).for("update");
      if (!user || !isPaidTier(user.plan) || !user.planExpiresAt) return "lapsed";
      const paid = await tx.select().from(payuOrders).where(and(eq(payuOrders.userId, order.userId), inArray(payuOrders.purpose, Object.keys(terms)),
        sql`(${payuOrders.status} = 'completed' OR ${payuOrders.orderId} = ${order.orderId})`));
      const after = planAfterRefund({
        orders: paid.flatMap((o) => (o.completedAt ? [{ orderId: o.orderId, ...terms[o.purpose], at: new Date(o.completedAt).getTime() }] : [])),
        refunded: order.orderId, plan: user.plan, expiresAt: new Date(user.planExpiresAt).getTime(), now: Date.now(), prices,
      });
      if (!after) return "lapsed";
      await tx.update(users).set({ plan: after.plan, planExpiresAt: new Date(after.expiresAt), updatedAt: new Date() }).where(eq(users.id, order.userId));
      return "revoked";
    });
  }

  async recentPendingOrder(o: { userId: string; purpose: string; amount: number; credits: number; since: Date }): Promise<PayuOrder | undefined> {
    const [row] = await db.select().from(payuOrders).where(and(eq(payuOrders.userId, o.userId), eq(payuOrders.purpose, o.purpose), eq(payuOrders.status, "pending"),
      eq(payuOrders.amount, o.amount), eq(payuOrders.credits, o.credits), gte(payuOrders.createdAt, o.since))).orderBy(desc(payuOrders.createdAt)).limit(1);
    return row;
  }

  async createPayuOrder(order: InsertPayuOrder): Promise<PayuOrder> {
    // The order's time is written here, like every other time in this table, so its age never depends on the database's own clock zone.
    const [created] = await db.insert(payuOrders).values({ createdAt: new Date(), ...(order as any) }).returning();
    return created;
  }

  async getPayuOrder(orderId: string): Promise<PayuOrder | undefined> {
    const [order] = await db.select().from(payuOrders).where(eq(payuOrders.orderId, orderId));
    return order;
  }

  async updatePayuOrder(orderId: string, updates: Partial<PayuOrder>): Promise<PayuOrder | undefined> {
    const [updated] = await db.update(payuOrders).set(updates).where(eq(payuOrders.orderId, orderId)).returning();
    return updated;
  }

  async completePayuOrderOnce(orderId: string, updates: Partial<PayuOrder>): Promise<PayuOrder | undefined> {
    // Atomic claim: the status guard lives in the WHERE clause, so of N
    // concurrent callers (browser verify + Razorpay webhook) exactly one gets
    // the row back and performs the grant. Returns undefined when someone else
    // already completed it. Only 'pending' and 'failed' are claimable —
    // 'failed' so a legitimate retry after a transient signature error still
    // delivers, but 'refunded' is TERMINAL: without that, a buyer could replay
    // the (forever-valid) verify signature after a refund and re-grant the
    // entitlement they were just refunded for.
    const [updated] = await db.update(payuOrders)
      .set({ ...updates, status: "completed" })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} IN ('pending', 'failed')`)
      .returning();
    return updated;
  }

  async markPayuOrderFailedIfPending(orderId: string): Promise<void> {
    // Only a pending order may be marked failed. An unguarded write here could
    // race the webhook (read pending → webhook completes+grants → we stomp
    // 'failed' over 'completed'), making the order re-claimable for a second
    // grant and invisible to the refund clawback.
    await db.update(payuOrders)
      .set({ status: "failed" })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'pending'`);
  }

  async markPayuOrderReviewIfOpen(orderId: string, paymentId: string): Promise<boolean> {
    // A payment arrived that must not grant automatically (too late for its order, or not matching it): money may
    // have moved, so it is parked for a person to refund or apply. Only a pending/failed order moves; a completed or
    // refunded one is never touched. 'needs_review' is not claimable by completePayuOrderOnce.
    const rows = await db.update(payuOrders)
      .set({ status: "needs_review", payuTxnId: paymentId })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} IN ('pending', 'failed')`)
      .returning({ id: payuOrders.id });
    return rows.length > 0;
  }

  async markPayuOrderRefundedOnce(orderId: string): Promise<PayuOrder | undefined> {
    // Atomic completed→refunded claim — same pattern as completePayuOrderOnce,
    // so a re-delivered refund webhook can't claw back twice.
    const [updated] = await db.update(payuOrders)
      .set({ status: "refunded" })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'completed'`)
      .returning();
    return updated;
  }

  async reopenPayuOrderAfterFailedRefund(orderId: string): Promise<boolean> {
    // The refund marked the order refunded but taking its plan back threw: put it back to completed so Razorpay's retry
    // does it. Left refunded, every retry would see "already refunded" and the plan would be kept with the money returned.
    const rows = await db.update(payuOrders).set({ status: "completed" })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'refunded'`).returning({ id: payuOrders.id });
    return rows.length > 0;
  }

  async reopenPayuOrderAfterFailedGrant(orderId: string, paymentId: string): Promise<boolean> {
    // The claim marked the order completed but delivering it threw: reopen it so a retry or the webhook can deliver.
    // Guarded on completed-by-this-payment, so it can never turn a refund that landed in between back into a
    // claimable order (an unguarded write here would let a refunded payment be granted again).
    const rows = await db.update(payuOrders)
      .set({ status: "pending", completedAt: null })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'completed' AND ${payuOrders.payuTxnId} = ${paymentId}`)
      .returning({ id: payuOrders.id });
    return rows.length > 0;
  }

  async closeUnfulfilledPayuOrderAsRefunded(orderId: string, paymentId: string): Promise<PayuOrder | undefined> {
    // A full refund for an order that never granted anything (its capture webhook hasn't arrived yet, or it was parked
    // for review): close it as refunded, which is terminal, so a capture that arrives later can't grant a plan for
    // money already returned. Nothing was granted, so there is nothing to claw back. A completed order is left to
    // markPayuOrderRefundedOnce; an order already paid by a different payment is never touched.
    const [updated] = await db.update(payuOrders)
      .set({ status: "refunded", payuTxnId: paymentId })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} IN ('pending', 'failed', 'needs_review')
        AND (${payuOrders.payuTxnId} IS NULL OR ${payuOrders.payuTxnId} = ${paymentId})`)
      .returning();
    return updated;
  }

  async completeReviewedPayuOrderOnce(orderId: string, paymentId: string): Promise<PayuOrder | undefined> {
    // A person decided to honour a parked payment (script/payment-orders.ts grant-reviewed): the same once-only claim
    // as completePayuOrderOnce, but only from needs_review and only for the payment it was parked with.
    const [updated] = await db.update(payuOrders)
      .set({ status: "completed", completedAt: new Date() })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'needs_review' AND ${payuOrders.payuTxnId} = ${paymentId}`)
      .returning();
    return updated;
  }

  async returnPayuOrderToReview(orderId: string, paymentId: string): Promise<boolean> {
    // Undo completeReviewedPayuOrderOnce when delivering failed, guarded like reopenPayuOrderAfterFailedGrant.
    const rows = await db.update(payuOrders)
      .set({ status: "needs_review", completedAt: null })
      .where(sql`${payuOrders.orderId} = ${orderId} AND ${payuOrders.status} = 'completed' AND ${payuOrders.payuTxnId} = ${paymentId}`)
      .returning({ id: payuOrders.id });
    return rows.length > 0;
  }

  async getPayuOrderByPaymentId(paymentId: string): Promise<PayuOrder | undefined> {
    const [order] = await db.select().from(payuOrders).where(eq(payuOrders.payuTxnId, paymentId));
    return order;
  }

  async createQuote(data: InsertQuote): Promise<Quote> {
    const [created] = await db.insert(quotes).values(data as any).returning();
    return created;
  }

  async getQuoteByDealId(dealId: number): Promise<Quote | undefined> {
    const [quote] = await db.select().from(quotes).where(eq(quotes.dealId, dealId)).orderBy(desc(quotes.createdAt)).limit(1);
    return quote;
  }

  /** The ONLY lookup the public quotation page is allowed: by the opaque
   *  token, never by a guessable id. Exact match only — 192 bits of
   *  randomness makes a LIKE/prefix search unnecessary and risky. */
  async getQuoteByShareToken(token: string): Promise<Quote | undefined> {
    const [quote] = await db.select().from(quotes).where(eq(quotes.shareToken, token)).limit(1);
    return quote;
  }

  async getQuotesByDealId(dealId: number): Promise<Quote[]> {
    return db.select().from(quotes).where(eq(quotes.dealId, dealId)).orderBy(desc(quotes.createdAt));
  }

  async updateQuote(id: number, updates: Partial<Quote>): Promise<Quote | undefined> {
    const [updated] = await db.update(quotes).set(updates).where(eq(quotes.id, id)).returning();
    return updated;
  }

  async getBrandInvoicesByDealIdForOrg(dealId: number, orgId: string, userId?: string): Promise<BrandInvoice[]> {
    // Deal-scoped read, still fenced by organization so a row planted with
    // another org's dealId can never surface in this org's deal view.
    return db.select().from(brandInvoices).where(
      sql`${brandInvoices.dealId} = ${dealId} AND (${brandInvoices.organizationId} = ${orgId} OR (${brandInvoices.organizationId} IS NULL AND ${brandInvoices.userId} = ${userId ?? null}))`,
    );
  }

  async getBrandInvoicesByDealId(dealId: number): Promise<BrandInvoice[]> {
    return db.select().from(brandInvoices).where(eq(brandInvoices.dealId, dealId));
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.referralCode, code));
    return user;
  }

  async createReferral(data: InsertReferral): Promise<Referral> {
    const [created] = await db.insert(referrals).values(data as any).returning();
    return created;
  }

  async getReferralsByUser(userId: string): Promise<Referral[]> {
    return db.select().from(referrals).where(eq(referrals.referrerId, userId)).orderBy(desc(referrals.createdAt));
  }

  // ── Organizations, team, invitations, activity ──

  async createOrganization(name: string, slug: string): Promise<Organization> {
    const [org] = await db.insert(organizations).values({ name, slug }).returning();
    // Default roles are ordinary editable rows from day one (single choke
    // point — every org-creation path passes through here).
    // Roles are not seeded (13 Nov 2026): the owner creates each one with the permissions it needs.
    return org;
  }

  /** Seed Admin/Sales/Accounts as editable org_roles rows and latch the
   *  flag. Idempotent via the latch — callers check rolesSeeded first (or
   *  rely on createOrganization). */
  async seedDefaultRoles(orgId: string): Promise<void> {
    for (const seed of DEFAULT_ROLE_SEEDS) {
      await db.insert(orgRoles)
        .values({ organizationId: orgId, name: seed.name, permissions: seed.permissions })
        .onConflictDoNothing();
    }
    await db.update(organizations)
      .set({ rolesSeeded: true, updatedAt: new Date() })
      .where(eq(organizations.id, orgId));
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }

  async updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization | undefined> {
    const [org] = await db.update(organizations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return org;
  }

  async getOrgMembers(orgId: string): Promise<User[]> {
    return db.select().from(users)
      .where(sql`${users.organizationId} = ${orgId} AND ${users.memberStatus} = 'active'`)
      .orderBy(users.joinedAt);
  }

  // ── Custom roles (owner-minted permission sets) ──

  async getOrgRole(id: string): Promise<OrgCustomRole | undefined> {
    const [role] = await db.select().from(orgRoles).where(eq(orgRoles.id, id));
    return role;
  }

  async getOrgRoles(orgId: string): Promise<OrgCustomRole[]> {
    return db.select().from(orgRoles)
      .where(eq(orgRoles.organizationId, orgId))
      .orderBy(orgRoles.createdAt);
  }

  async createOrgRole(orgId: string, name: string, permissions: string[]): Promise<OrgCustomRole> {
    const [role] = await db.insert(orgRoles)
      .values({ organizationId: orgId, name, permissions })
      .returning();
    return role;
  }

  async updateOrgRole(id: string, updates: { name?: string; permissions?: string[] }): Promise<OrgCustomRole | undefined> {
    const [role] = await db.update(orgRoles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(orgRoles.id, id))
      .returning();
    return role;
  }

  async deleteOrgRole(id: string): Promise<void> {
    await db.delete(orgRoles).where(eq(orgRoles.id, id));
  }

  /** Members + pending invites still pointing at a role — deletion is
   *  blocked while this is non-zero. */
  async countCustomRoleUsage(roleId: string): Promise<{ members: number; invites: number }> {
    const [m] = await db.select({ n: sql<number>`count(*)::int` }).from(users)
      .where(sql`${users.customRoleId} = ${roleId} AND ${users.memberStatus} = 'active'`);
    const [i] = await db.select({ n: sql<number>`count(*)::int` }).from(invitations)
      .where(sql`${invitations.customRoleId} = ${roleId} AND ${invitations.status} = 'pending'`);
    return { members: m?.n ?? 0, invites: i?.n ?? 0 };
  }

  /** Erasure under the DPDP Act. The row is kept because deals, agreements and
   *  invoices reference it and financial records carry a statutory retention
   *  period — but every piece of personal data on it is destroyed and the
   *  login is disabled, so the person is no longer identifiable. */
  async anonymizeUser(userId: string): Promise<void> {
    await db.update(users).set({
      email: `deleted-${userId}@deleted.invalid`,
      emailCanonical: `deleted-${userId}@deleted.invalid`,
      password: randomBytes(32).toString("hex"),
      firstName: "Deleted",
      lastName: "User",
      phone: null,
      panNumber: null,
      gstNumber: null,
      billingAddress: null,
      digitalSignature: null,
      profileImageUrl: null,
      coverImageUrl: null,
      accountHolderName: null,
      accountNumber: null,
      ifscCode: null,
      bankName: null,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      memberStatus: "removed",
    } as any).where(eq(users.id, userId));
  }

  async getOrgOwner(orgId: string): Promise<User | undefined> {
    const [owner] = await db.select().from(users)
      .where(sql`${users.organizationId} = ${orgId} AND ${users.orgRole} = 'OWNER' AND ${users.memberStatus} = 'active'`)
      .limit(1);
    return owner;
  }

  async countActiveMembers(orgId: string): Promise<number> {
    const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(users)
      .where(sql`${users.organizationId} = ${orgId} AND ${users.memberStatus} = 'active'`);
    return row?.n ?? 0;
  }

  // Org lists mirror the routes' inOrg() rule exactly: rows belonging to the
  // organization, PLUS the caller's own rows that predate the org migration
  // (organization_id IS NULL) — otherwise a legacy row stays reachable by its
  // detail route but silently vanishes from every list.
  async getDealsByOrg(orgId: string, userId?: string): Promise<Deal[]> {
    return db.select().from(deals).where(
      sql`${deals.organizationId} = ${orgId} OR (${deals.organizationId} IS NULL AND ${deals.userId} = ${userId ?? null})`,
    );
  }

  async getContractsByOrg(orgId: string, userId?: string): Promise<Contract[]> {
    return db.select().from(contracts).where(
      sql`${contracts.organizationId} = ${orgId} OR (${contracts.organizationId} IS NULL AND ${contracts.userId} = ${userId ?? null})`,
    );
  }

  async getInvoicesByOrg(orgId: string, userId?: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(
      sql`${invoices.organizationId} = ${orgId} OR (${invoices.organizationId} IS NULL AND ${invoices.userId} = ${userId ?? null})`,
    );
  }

  async getBrandInvoicesByOrg(orgId: string, userId?: string): Promise<BrandInvoice[]> {
    return db.select().from(brandInvoices).where(
      sql`${brandInvoices.organizationId} = ${orgId} OR (${brandInvoices.organizationId} IS NULL AND ${brandInvoices.userId} = ${userId ?? null})`,
    ).orderBy(desc(brandInvoices.id));
  }

  async getQuotesByOrg(orgId: string, userId?: string): Promise<(Quote & { deal: Deal | null })[]> {
    // Quotation register: every quote in the org with its parent deal, newest
    // first. Same org-or-legacy-own rule as the other list queries.
    const rows = await db.select({ quote: quotes, deal: deals })
      .from(quotes)
      .leftJoin(deals, eq(quotes.dealId, deals.id))
      .where(sql`${quotes.organizationId} = ${orgId} OR (${quotes.organizationId} IS NULL AND ${quotes.userId} = ${userId ?? null})`)
      .orderBy(desc(quotes.createdAt));
    return rows.map((r) => ({ ...r.quote, deal: r.deal ?? null }));
  }

  async createInvitation(data: InsertInvitation): Promise<Invitation> {
    const [inv] = await db.insert(invitations).values(data as any).returning();
    return inv;
  }

  async getInvitationByToken(token: string): Promise<Invitation | undefined> {
    const [inv] = await db.select().from(invitations).where(eq(invitations.token, token));
    return inv;
  }

  async getPendingInvitations(orgId: string): Promise<Invitation[]> {
    // Only LIVE invitations: an expired one can no longer be accepted, so it
    // must not keep occupying a seat in the limit check (nor clutter the UI).
    return db.select().from(invitations)
      .where(sql`${invitations.organizationId} = ${orgId} AND ${invitations.status} = 'pending' AND ${invitations.expiresAt} > now()`)
      .orderBy(desc(invitations.createdAt));
  }

  async updateInvitation(id: number, updates: Partial<Invitation>): Promise<Invitation | undefined> {
    const [inv] = await db.update(invitations).set(updates).where(eq(invitations.id, id)).returning();
    return inv;
  }

  async logActivity(entry: InsertActivityLog): Promise<void> {
    // Best-effort audit trail — never let a logging failure break the action.
    try {
      await db.insert(activityLogs).values(entry as any);
    } catch (err) {
      console.error("activity log failed:", err);
    }
  }

  async getActivityLogs(orgId: string, limit = 50): Promise<ActivityLog[]> {
    return db.select().from(activityLogs)
      .where(eq(activityLogs.organizationId, orgId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);
  }

  async activateExtraSeats(orgId: string, qty: number, days: number): Promise<Organization | undefined> {
    // Seats share one end date. A lapsed pack is REPLACED; adding to a running one pools the seat-days paid for
    // (plan-terms.ts pooledSeats), so seats bought on the pack's last day are not worth just that day.
    return this.changeSeats(orgId, (seats, endsAt) => pooledSeats(Date.now(), seats, endsAt, qty, days));
  }

  async revokeExtraSeats(orgId: string, qty: number, days: number): Promise<Organization | undefined> {
    // Refund clawback — never below zero.
    return this.changeSeats(orgId, (seats, endsAt) => seatsAfterRefund(Date.now(), seats, endsAt, qty, days));
  }

  /** Row-locked, so two seat payments landing together both count. */
  private async changeSeats(orgId: string, next: (seats: number, endsAt: number | null) => { seats: number; endsAt: number | null }): Promise<Organization | undefined> {
    return db.transaction(async (tx) => {
      const [org] = await tx.select().from(organizations).where(eq(organizations.id, orgId)).for("update");
      if (!org) return undefined;
      const n = next(org.extraSeats ?? 0, org.extraSeatsExpiresAt ? new Date(org.extraSeatsExpiresAt).getTime() : null);
      const [updated] = await tx.update(organizations).set({ extraSeats: n.seats, extraSeatsExpiresAt: n.endsAt === null ? null : new Date(n.endsAt), updatedAt: new Date() })
        .where(eq(organizations.id, orgId)).returning();
      return updated;
    });
  }
}

export const storage = new DatabaseStorage();
