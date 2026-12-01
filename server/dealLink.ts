/**
 * The one-link deal flow — the freelancer sends ONE link, and on it the client goes quote → Accept → Sign → pay
 * the advance, on their phone, with no account. Pure rules live in shared/deal-link.ts.
 *
 * Built on what already exists, not beside it:
 *   - the link IS the quotation link (/d/:token, server/quoteShare.ts), shared with `oneLink` in its snapshot;
 *   - Accept is the quotation's own accept endpoint;
 *   - signing is the agreement's own sign endpoint (server/agreementSign.ts), reached with the agreement's token,
 *     which the one-link view hands to whoever holds the deal link (they are the person meant to sign);
 *   - "Advance received" (only after the client signed) creates the advance invoice, or the full invoice on a 100%
 *     deal, with the same split rule as POST /api/deals/:id/split-invoices, and records the payment through
 *     setInvoicePaymentStatus. The BALANCE invoice is made later, when the freelancer taps "Work delivered", due
 *     the days the signed terms give after that (balanceDaysFromTerms: "within 7 days of getting the work").
 *
 * MONEY: the advance goes from the client straight to the freelancer's own UPI ID or payment link. DealInSec never
 * collects, holds, processes or verifies it. "I have paid" is the client's claim (it only emails the freelancer);
 * "Advance received" is the freelancer's own confirmation.
 */
import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./auth";
import { memberCan } from "@shared/permissions";
import { splitMinor } from "@shared/money";
import { toClientInvoice, type ClientInvoice } from "./client-invoice";
import { normalizeUpiId, normalizePayeeName, normalizePaymentLink, paymentLinkHost, upiPayUri, parseAdvancePercent, normalizeClientPhone, linkStageOf, advanceFor, normalizePaymentRef, addDaysIsoDate } from "@shared/deal-link";
import type { QuoteShareSnapshot } from "@shared/quoteShare";
import type { BrandInvoice, Deal, Organization, User } from "@shared/schema";
import { createQuoteShareLink, createAgreementSignLink } from "./services/sharing";
import { chargeForFirstLink } from "./billing/link-credits";
import { executeCreateAgreement } from "./copilot/tools";
import { setInvoicePaymentStatus } from "./services/payments";
import { invoiceAgreementFor } from "./services/agreement-files";
import { issuingContext, issuedCurrency, documentLocaleFor } from "./routes";
import { logOrgActivity } from "./entitlements";
import { sendEmail, advanceClaimedEmail, clientInvoiceEmail, appUrl } from "./emails";
import { isoDateInZone } from "@shared/invoice-numbering";
import { balanceDaysFromTerms, refreshMoneyTerms } from "@shared/deal-templates";
import { upiPayeeName } from "@shared/issuer-name";
import { clientIp } from "./client-ip";
import { OWNER_PREVIEW_ERROR, ownerIsViewing } from "./owner-preview";

const inOrg = (r: { organizationId?: string | null; userId?: string | null } | null | undefined, user: { id: string; organizationId?: string | null }) =>
  !!r && (r.organizationId ? r.organizationId === user.organizationId : r.userId === user.id);

// Same per-IP daily allowance as the other public document routes.
const PER_IP_PER_DAY = 60;
const ipHits = new Map<string, { day: string; n: number }>();
function takeQuota(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const hit = ipHits.get(ip);
  if (!hit || hit.day !== day) {
    if (ipHits.size > 5000) ipHits.clear();
    ipHits.set(ip, { day, n: 1 });
    return true;
  }
  if (hit.n >= PER_IP_PER_DAY) return false;
  hit.n++;
  return true;
}

export interface PaymentDetails { upiId: string | null; payeeName: string | null; paymentLink: string | null }
export const paymentDetailsOf = (org: Partial<Organization> | null | undefined): PaymentDetails => ({
  upiId: org?.upiId ?? null,
  payeeName: org?.payeeName ?? null,
  paymentLink: org?.paymentLink ?? null,
});

/** What the client's link shows past the quotation: the agreement to sign and, once signed, where to pay. */
export async function oneLinkFlow(quote: { dealId: number; acceptedAt: Date | null; shareSnapshot: unknown }, opts: { ownerPreview?: boolean } = {}) {
  const snap = quote.shareSnapshot as QuoteShareSnapshot | null;
  if (!snap?.oneLink) return null;
  const deal = await storage.getDeal(quote.dealId);
  if (!deal) return null;
  const contract = await storage.getContractByDealId(deal.id);
  const signed = !!contract?.signedByBrand;
  const agreementToken = contract && !contract.clientShareRevokedAt && contract.clientShareToken ? contract.clientShareToken : null;
  let pay: null | { upiId: string | null; payeeName: string; upiUri: string | null; paymentLink: string | null; paymentHost: string | null } = null;
  // The freelancer's own preview sees their pay step before any signature: these are their own pay details.
  if ((signed || opts.ownerPreview) && snap.advanceMinor) {
    const org = deal.organizationId ? await storage.getOrganization(deal.organizationId) : undefined;
    const d = paymentDetailsOf(org);
    // Never an email address as the UPI payee (28 Nov 2026 audit); upiPayUri then names the UPI ID itself.
    const payeeName = upiPayeeName(d.payeeName, snap.issuerName);
    pay = {
      upiId: snap.currency === "INR" ? d.upiId : null,
      payeeName: payeeName ?? d.upiId ?? snap.issuerName,
      upiUri: upiPayUri({ upiId: d.upiId, payeeName, amountMinor: snap.advanceMinor, currency: snap.currency, note: `Advance ${snap.quoteNumber}` }),
      paymentLink: d.paymentLink,
      paymentHost: d.paymentLink ? paymentLinkHost(d.paymentLink) : null,
    };
  }
  return {
    agreement: agreementToken || signed ? { token: agreementToken, signed, signedAt: contract?.clientSignedAt ?? null } : null,
    pay,
    advanceClaimedAt: deal.advanceClaimedAt ?? null,
    advanceClaimRef: deal.advanceClaimRef ?? null,
    advanceReceivedAt: deal.advanceReceivedAt ?? null,
    invoices: await clientInvoicesFor(deal),
  };
}

/**
 * The invoices the client sees on their link: none until the freelancer confirms the advance reached them, then the
 * advance invoice (paid) and the balance invoice (with its own status). Same deal, same workspace only.
 */
export async function clientInvoicesFor(deal: Deal): Promise<ClientInvoice[]> {
  if (!deal.advanceReceivedAt) return [];
  const rows = (await storage.getBrandInvoicesByDealId(deal.id))
    .filter((i) => i.organizationId ? i.organizationId === deal.organizationId : i.userId === deal.userId)
    // "full" = a Full payment deal's one invoice (27 Nov 2026 audit: it was left out, so those clients got none).
    .filter((i) => i.invoiceType === "advance" || i.invoiceType === "final" || i.invoiceType === "full")
    .sort((a, b) => (a.invoiceType === "final" ? 1 : 0) - (b.invoiceType === "final" ? 1 : 0));
  if (!rows.length) return [];
  const owner = await storage.getUser(deal.userId);
  const org = deal.organizationId ? await storage.getOrganization(deal.organizationId) : undefined;
  return rows.map((r) => toClientInvoice(r, deal, owner, org?.name));
}

/** Email the client a link to one of their invoices (the paid advance or full invoice, or the balance invoice), when
 *  they gave an email while signing. Never throws. */
async function emailClientInvoice(dealId: number, kind: "paid" | "balance" = "paid") {
  try {
    const deal = await storage.getDeal(dealId);
    const quote = deal ? await storage.getQuoteByDealId(deal.id) : undefined;
    const contract = deal ? await storage.getContractByDealId(deal.id) : undefined;
    const to = contract?.clientSignerEmail?.trim();
    const snap = (quote?.shareSnapshot ?? null) as QuoteShareSnapshot | null;
    if (!deal || !to || !quote?.shareToken || quote.shareRevokedAt || !snap?.oneLink) return;
    const inv = (await clientInvoicesFor(deal)).find((i) => (kind === "balance" ? i.kind === "final" : i.kind === "advance" || i.kind === "full"));
    if (!inv) return;
    const { subject, html } = clientInvoiceEmail({
      clientName: contract?.clientSignerName || deal.brandName,
      issuerName: inv.from.name,
      dealTitle: deal.dealTitle,
      invoiceNumber: inv.number,
      amountLabel: inv.totalLabel,
      url: `${appUrl()}/d/${quote.shareToken}/invoice/${encodeURIComponent(inv.number)}`,
      kind: inv.kind,
      dueDate: inv.dueDate,
    });
    await sendEmail({ to, subject, html });
  } catch {
    console.error("[deal-link] client invoice email failed");
  }
}

/** The owner's view of a deal's link: where the client is, and what's next. */
async function linkStatus(deal: Deal) {
  const quote = await storage.getQuoteByDealId(deal.id);
  const contract = await storage.getContractByDealId(deal.id);
  const snap = (quote?.shareSnapshot ?? null) as QuoteShareSnapshot | null;
  const { live, stage } = linkStageOf(deal, quote, contract);
  const settings = await documentLocaleForDeal(deal);
  const adv = advanceFor(deal.dealAmountMinor, deal.advancePercent, settings.currency);
  const balance = (await storage.getBrandInvoicesByDealId(deal.id)).find((i) => inOrg(i, { id: deal.userId, organizationId: deal.organizationId }) && i.invoiceType === "final");
  return {
    url: live ? `/d/${quote!.shareToken}` : null,
    stage,
    viewCount: quote?.shareViewCount ?? 0,
    acceptedAt: quote?.acceptedAt ?? null,
    signedAt: contract?.clientSignedAt ?? null,
    signerName: contract?.clientSignerName ?? null,
    contractId: contract?.id ?? null,
    advancePercent: deal.advancePercent ?? 0,
    advanceMinor: adv?.advanceMinor ?? 0,
    balanceMinor: adv?.balanceMinor ?? deal.dealAmountMinor,
    advanceClaimedAt: deal.advanceClaimedAt ?? null,
    advanceClaimRef: deal.advanceClaimRef ?? null,
    advanceReceivedAt: deal.advanceReceivedAt ?? null,
    // The balance invoice, once "Work delivered" made it (older deals made it with the advance).
    balanceInvoice: balance ? { number: balance.invoiceNumber, dueDate: balance.dueDate ?? null, paid: balance.status === "Paid" } : null,
    // Stale when the deal changed after the link was made (price, advance): the owner may send a fresh one.
    stale: live && !!snap && (snap.amountMinor !== deal.dealAmountMinor || (snap.advancePercent ?? 0) !== (adv?.percent ?? 0)),
    // Days the client has to pay the balance after getting the work, as the terms say.
    balanceDays: balanceDaysFromTerms(deal.customTerms),
    currency: settings.currency,
    locale: settings.locale,
  };
}

async function documentLocaleForDeal(deal: Deal) {
  const owner = await storage.getUser(deal.userId);
  return documentLocaleFor(owner as User);
}

/** The paid invoice for a signed deal's advance (or the full invoice on a 100% deal), the same split as
 *  POST /api/deals/:id/split-invoices. Reuses an existing one instead of minting a second. The balance invoice is
 *  NOT made here: see ensureBalanceInvoice. */
async function ensureAdvanceInvoices(user: User, deal: Deal): Promise<{ invoice: BrandInvoice; created: boolean } | null> {
  const pct = deal.advancePercent ?? 0;
  if (pct <= 0) return null;
  const existing = (await storage.getBrandInvoicesByDealId(deal.id)).filter((i) => inOrg(i, user));
  const already = existing.find((i) => i.invoiceType === (pct >= 100 ? "full" : "advance"));
  if (already) return { invoice: already, created: false };
  if (!memberCan(user, "invoices.create")) return null;
  const eligible = await invoiceAgreementFor(user, deal.id, undefined);
  if (!eligible.ok) return null;
  const contract = eligible.contract;
  const { owner: issuer, settings, issued } = await issuingContext(user);
  const agreementCurrency = issuedCurrency(contract);
  if (agreementCurrency && agreementCurrency !== settings.currency) return null;
  const influencerName = [issuer.firstName, issuer.lastName].filter(Boolean).join(" ") || issuer.email || "Freelancer";
  const base = {
    ...issued,
    userId: user.id,
    organizationId: user.organizationId,
    invoiceDate: isoDateInZone(settings.timezone),
    dealId: deal.id,
    contractId: contract?.id || null,
    brandName: deal.brandName,
    influencerName,
    influencerEmail: issuer.email || null,
    status: "Unpaid" as const,
  };
  if (pct >= 100) {
    const full = await storage.createBrandInvoice({ ...base, invoiceNumber: await storage.generateOrgInvoiceNumber(user.organizationId), dealAmountMinor: deal.dealAmountMinor, invoiceType: "full" } as any);
    logOrgActivity(user, "created", "invoice", full.id, `Invoice for: ${deal.brandName} (paid in advance)`);
    return { invoice: full, created: true };
  }
  const { advanceMinor } = splitMinor(deal.dealAmountMinor, pct, settings.currency);
  const advance = await storage.createBrandInvoice({ ...base, invoiceNumber: await storage.generateOrgInvoiceNumber(user.organizationId), dealAmountMinor: advanceMinor, invoiceType: "advance", splitPercentage: pct } as any);
  logOrgActivity(user, "created", "invoice", advance.id, `Advance invoice for: ${deal.brandName}`);
  return { invoice: advance, created: true };
}

/**
 * One at a time per deal: two quick taps (or two devices) on "Advance received" or "Work delivered" each read "no
 * invoice yet" and both made one (28 Nov 2026 audit). Every invoice-making step of this flow runs through here.
 * In-process, which holds because production runs ONE Node process (script/deploy.sh, systemd); a second process
 * would need a database lock instead.
 */
const dealLocks = new Map<number, Promise<unknown>>();
async function oneAtATime<T>(dealId: number, fn: () => Promise<T>): Promise<T> {
  const prev = dealLocks.get(dealId) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(fn);
  const tail = run.catch(() => undefined);
  dealLocks.set(dealId, tail);
  try {
    return await run;
  } finally {
    if (dealLocks.get(dealId) === tail) dealLocks.delete(dealId);
  }
}

/**
 * The balance invoice, made when the freelancer says the work is delivered, due as many days later as the signed
 * terms say ("within 7 days of getting the work", or 3, 15, 30: balanceDaysFromTerms). Before 27 Nov 2026 it was made with the advance, dated that
 * day and "due on receipt", so the client saw a balance demand before any work. Reuses an existing one.
 */
async function ensureBalanceInvoice(user: User, deal: Deal): Promise<{ ok: true; invoice: BrandInvoice; created: boolean } | { ok: false; status: number; error: string }> {
  const pct = deal.advancePercent ?? 0;
  if (pct <= 0 || pct >= 100) return { ok: false, status: 400, error: "This deal has no balance to invoice." };
  if (!deal.advanceReceivedAt) return { ok: false, status: 409, error: "Confirm the advance first." };
  const existing = (await storage.getBrandInvoicesByDealId(deal.id)).filter((i) => inOrg(i, user));
  const already = existing.find((i) => i.invoiceType === "final");
  if (already) return { ok: true, invoice: already, created: false };
  const advanceInv = existing.find((i) => i.invoiceType === "advance");
  if (!advanceInv) return { ok: false, status: 409, error: "The advance invoice is missing. Undo and confirm the advance again." };
  if (!memberCan(user, "invoices.create")) return { ok: false, status: 403, error: "Your role doesn't allow creating invoices." };
  const { owner: issuer, settings, issued } = await issuingContext(user);
  const today = isoDateInZone(settings.timezone);
  const { finalMinor } = splitMinor(deal.dealAmountMinor, pct, settings.currency);
  const invoice = await storage.createBrandInvoice({
    ...issued,
    userId: user.id,
    organizationId: user.organizationId,
    invoiceDate: today,
    dueDate: addDaysIsoDate(today, balanceDaysFromTerms(deal.customTerms)),
    dealId: deal.id,
    contractId: advanceInv.contractId ?? null,
    brandName: deal.brandName,
    influencerName: [issuer.firstName, issuer.lastName].filter(Boolean).join(" ") || issuer.email || "Freelancer",
    influencerEmail: issuer.email || null,
    status: "Unpaid",
    invoiceNumber: await storage.generateOrgInvoiceNumber(user.organizationId),
    dealAmountMinor: finalMinor,
    invoiceType: "final",
    splitPercentage: 100 - pct,
  } as any);
  logOrgActivity(user, "created", "invoice", invoice.id, `Balance invoice for: ${deal.brandName}`);
  return { ok: true, invoice, created: true };
}

export function registerDealLinkRoutes(app: Express) {
  // ── Payment details: where the client pays the advance (the org's own UPI ID / link) ──
  app.get("/api/payment-details", isAuthenticated, async (req: any, res) => {
    const org = req.user.organizationId ? await storage.getOrganization(req.user.organizationId) : undefined;
    res.json(paymentDetailsOf(org));
  });

  app.put("/api/payment-details", isAuthenticated, async (req: any, res) => {
    try {
      if (!memberCan(req.user, "org.settings")) return res.status(403).json({ error: "Only the owner or an admin can change where clients pay." });
      if (!req.user.organizationId) return res.status(400).json({ error: "No workspace found for your account." });
      const allowed = new Set(["upiId", "payeeName", "paymentLink"]);
      const extra = Object.keys(req.body ?? {}).filter((k) => !allowed.has(k));
      if (extra.length) return res.status(400).json({ error: "That request has fields payment details can't hold." });
      const upiId = normalizeUpiId(req.body?.upiId);
      if (upiId === undefined) return res.status(400).json({ field: "upiId", error: "That UPI ID doesn't look right. It looks like name@bank, for example rahul@okaxis." });
      const payeeName = normalizePayeeName(req.body?.payeeName);
      if (payeeName === undefined) return res.status(400).json({ field: "payeeName", error: "Use your name or business name, 2 to 120 characters." });
      const paymentLink = normalizePaymentLink(req.body?.paymentLink);
      if (paymentLink === undefined) return res.status(400).json({ field: "paymentLink", error: "Use a full https:// link to your own payment page (PayPal, Wise, Stripe, Razorpay…)." });
      const org = await storage.updateOrganization(req.user.organizationId, { upiId, payeeName, paymentLink });
      logOrgActivity(req.user, "updated", "payment details", 0, "Where clients pay the advance");
      res.json(paymentDetailsOf(org));
    } catch (err) {
      console.error("[deal-link] payment details error:", err);
      res.status(500).json({ error: "Couldn't save your payment details. Please try again." });
    }
  });

  // ── Home: every deal with where its link stands (three reads for the whole org, not one per deal) ──
  app.get("/api/deal-links", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!memberCan(user, "deals.create") && !memberCan(user, "deals.edit") && !memberCan(user, "quotations.create")) return res.json({ deals: [] });
      const [deals, quotes, contracts] = await Promise.all([
        storage.getDealsByOrg(user.organizationId as string, user.id),
        storage.getQuotesByOrg(user.organizationId as string, user.id),
        storage.getContractsByOrg(user.organizationId as string, user.id),
      ]);
      const quoteOf = new Map<number, (typeof quotes)[number]>();
      for (const q of quotes) { const cur = quoteOf.get(q.dealId); if (!cur || (q.version ?? 0) >= (cur.version ?? 0)) quoteOf.set(q.dealId, q); }
      const contractOf = new Map(contracts.map((c) => [c.dealId, c] as const));
      const settings = await documentLocaleFor(user);
      const rows = deals
        .filter((d) => d.status !== "Completed")
        .map((d) => {
          const q = quoteOf.get(d.id);
          const c = contractOf.get(d.id);
          const { live, stage } = linkStageOf(d, q, c);
          const adv = advanceFor(d.dealAmountMinor, d.advancePercent, settings.currency);
          return {
            id: d.id,
            title: d.dealTitle,
            client: d.brandName,
            amountMinor: d.dealAmountMinor,
            advanceMinor: adv?.advanceMinor ?? 0,
            url: live ? `/d/${q!.shareToken}` : null,
            stage,
            viewCount: q?.shareViewCount ?? 0,
            advanceReceivedAt: d.advanceReceivedAt ?? null,
          };
        })
        .sort((a, b) => b.id - a.id)
        .slice(0, 100);
      res.json({ deals: rows, currency: settings.currency, locale: settings.locale });
    } catch (err) {
      console.error("[deal-link] list error:", err);
      res.status(500).json({ error: "Couldn't load your deals." });
    }
  });

  // ── The deal's one link ──
  app.get("/api/deals/:id/deal-link", isAuthenticated, async (req: any, res) => {
    try {
      const deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, req.user)) return res.status(404).json({ error: "Deal not found" });
      res.json(await linkStatus(deal));
    } catch (err) {
      console.error("[deal-link] status error:", err);
      res.status(500).json({ error: "Couldn't load this deal's link." });
    }
  });

  /**
   * Make (or return) the deal's one link. Creates whatever is missing — the quotation, the agreement, its signing
   * snapshot — and shares the quotation with `oneLink`. An existing live link is RETURNED, not replaced (a link the
   * freelancer already sent must keep working); `{ fresh: true }` makes a new one after the deal changed.
   * Optional `advancePercent` / `clientPhone` are saved first.
   */
  app.post("/api/deals/:id/deal-link", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!memberCan(user, "quotations.create") || !memberCan(user, "agreements.create")) {
        return res.status(403).json({ error: "Your role doesn't allow sending quotes and agreements." });
      }
      let deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, user)) return res.status(404).json({ error: "Deal not found" });

      // 1 link credit for a deal's FIRST client link; nothing for a link it already has (server/billing/link-credits.ts).
      const charge = await chargeForFirstLink(user, { dealId: deal.id });
      if (!charge.ok) return res.status(charge.status).json({ code: charge.code, error: charge.error });

      const updates: Partial<Deal> = {};
      if (req.body?.advancePercent !== undefined) {
        const pct = parseAdvancePercent(req.body.advancePercent);
        if (pct === undefined) return res.status(400).json({ error: "The advance must be a whole number from 0 to 100." });
        updates.advancePercent = pct;
      }
      if (req.body?.clientPhone !== undefined) {
        const phone = normalizeClientPhone(req.body.clientPhone);
        if (phone === undefined) return res.status(400).json({ error: "That WhatsApp number doesn't look right." });
        updates.clientPhone = phone;
      }
      const fresh = req.body?.fresh === true;
      if (updates.advancePercent !== undefined && updates.advancePercent !== (deal.advancePercent ?? 0)) {
        // The ready payment lines name the advance: rewrite them for the new one (shared/deal-templates.ts).
        const loc = await documentLocaleFor(user);
        const terms = refreshMoneyTerms(deal.customTerms, { totalMinor: deal.dealAmountMinor, advancePercent: deal.advancePercent ?? 0 }, { totalMinor: deal.dealAmountMinor, advancePercent: updates.advancePercent ?? 0 }, loc);
        if (terms !== deal.customTerms) updates.customTerms = terms ?? null;
      }
      if (Object.keys(updates).length) deal = (await storage.updateDeal(deal.id, updates)) ?? deal;

      // 1. The quotation record.
      let quote = await storage.getQuoteByDealId(deal.id);
      if (!quote) {
        quote = await storage.createQuote({ userId: user.id, organizationId: user.organizationId, dealId: deal.id, status: "draft", version: 1 });
        logOrgActivity(user, "generated", "quotation", quote.id, `Quotation for: ${deal.dealTitle || deal.brandName}`);
      }

      // 2. The agreement, made from the deal (the same builder the assistant uses: one rule for both).
      let contract = await storage.getContractByDealId(deal.id);
      if (!contract) {
        const made = await executeCreateAgreement({ dealId: deal.id }, user, { viaLink: true });
        if (!made.ok) return res.status(409).json({ error: made.message });
        contract = await storage.getContractByDealId(deal.id);
        if (!contract) return res.status(500).json({ error: "Couldn't create the agreement." });
      }

      // 3. Its signing snapshot — made when missing, or refreshed with the link. A signed one is never touched.
      if (!contract.signedByBrand && (fresh || !contract.clientShareToken || contract.clientShareRevokedAt)) {
        const signLink = await createAgreementSignLink(user, contract.id);
        if (!signLink.ok) return res.status(signLink.status).json({ error: signLink.error });
      }

      // 4. The one link itself. Kept when it's live, so a link already on WhatsApp keeps working.
      const snap = (quote.shareSnapshot ?? null) as QuoteShareSnapshot | null;
      const live = quote.shareToken && !quote.shareRevokedAt && snap?.oneLink;
      if (!live || (fresh && !contract.signedByBrand)) {
        const shared = await createQuoteShareLink(user, deal.id, { oneLink: true });
        if (!shared.ok) return res.status(shared.status).json({ error: shared.error });
        if (fresh) await storage.updateDeal(deal.id, { advanceClaimedAt: null, advanceClaimRef: null } as Partial<Deal>);
        logOrgActivity(user, "shared", "deal link", deal.id, `One link for: ${deal.dealTitle || deal.brandName}`);
      }
      res.json(await linkStatus((await storage.getDeal(deal.id)) ?? deal));
    } catch (err) {
      console.error("[deal-link] create error:", err);
      res.status(500).json({ error: "Couldn't make the link. Please try again." });
    }
  });

  /**
   * Cancel the client link (29 Nov 2026): sent to the wrong person, or the freelancer changed their mind. The link
   * and its signing page stop working at once; the client sees "no longer available, contact <name>". Only BEFORE
   * the client signs: a signed agreement is a record both sides keep, so it is never withdrawn from the client.
   * Making a link again later is free (the deal already paid its link credit).
   */
  app.post("/api/deals/:id/deal-link/cancel", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!memberCan(user, "quotations.create")) return res.status(403).json({ error: "Your role doesn't allow cancelling links." });
      const deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, user)) return res.status(404).json({ error: "Deal not found" });
      const quote = await storage.getQuoteByDealId(deal.id);
      const contract = await storage.getContractByDealId(deal.id);
      const snap = (quote?.shareSnapshot ?? null) as QuoteShareSnapshot | null;
      if (!quote?.shareToken || quote.shareRevokedAt || !snap?.oneLink) return res.status(409).json({ error: "This deal has no live link to cancel." });
      if (contract?.signedByBrand) return res.status(409).json({ error: "Your client already signed, so the link stays: it holds their signed copy." });
      // The signing page first, refused in the same UPDATE if the client signed this instant; only then the link.
      if (contract?.clientShareToken && !contract.clientShareRevokedAt) {
        const revoked = await storage.revokeContractShare(contract.id, { onlyUnsigned: true });
        if (!revoked) return res.status(409).json({ error: "Your client signed just now, so the link stays: it holds their signed copy." });
      }
      await storage.updateQuote(quote.id, { shareRevokedAt: new Date() });
      logOrgActivity(user, "cancelled", "deal link", deal.id, `Link for: ${deal.dealTitle || deal.brandName}`);
      res.json(await linkStatus((await storage.getDeal(deal.id)) ?? deal));
    } catch (err) {
      console.error("[deal-link] cancel error:", err);
      res.status(500).json({ error: "Couldn't cancel the link. Please try again." });
    }
  });

  /** The freelancer confirms the advance reached their own account. Marks the advance invoice paid (making the
   *  advance (or full) invoice if it doesn't exist yet). Idempotent. */
  app.post("/api/deals/:id/advance-received", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!memberCan(user, "payments.manage")) return res.status(403).json({ error: "Your role doesn't allow recording payments." });
      const deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, user)) return res.status(404).json({ error: "Deal not found" });
      if (!deal.advancePercent) return res.status(400).json({ error: "This deal doesn't ask for an advance." });
      // Only after the client signed (27 Nov 2026 audit: a tap before signing saved "received" with no invoice, and
      // the invoice and its email then never came). The invoice is made first; "received" is saved only once it exists.
      const contract = await storage.getContractByDealId(deal.id);
      if (!contract?.signedByBrand) return res.status(409).json({ error: "Your client hasn't signed yet. Confirm the advance after they sign." });
      const made = await oneAtATime(deal.id, async () => {
        const fresh = (await storage.getDeal(deal.id)) ?? deal;
        const got = await ensureAdvanceInvoices(user, fresh);
        if (!got) return null;
        if (!fresh.advanceReceivedAt) await storage.updateDeal(deal.id, { advanceReceivedAt: new Date() } as Partial<Deal>);
        if (got.invoice.status !== "Paid") await setInvoicePaymentStatus(user, got.invoice.id, "Paid");
        if (fresh.status === "Pending") await storage.updateDeal(deal.id, { status: "Active" });
        return got;
      });
      if (!made) return res.status(409).json({ error: "The invoice couldn't be made, so nothing was saved. Check that your role can create invoices, and that the agreement's currency matches yours." });
      logOrgActivity(user, "recorded", "advance", deal.id, `Advance received for: ${deal.dealTitle || deal.brandName}`);
      // The client gets their invoice without anyone sending it: it is on their link from now on, and it is emailed
      // to them when they gave an email while signing. Once only: when the invoice is first made, so a second tap or
      // an undo and redo sends nothing new (the invoice is kept by undo).
      if (made.created) void emailClientInvoice(deal.id);
      res.json({ ...(await linkStatus((await storage.getDeal(deal.id)) ?? deal)), invoiceId: made.invoice.id });
    } catch (err) {
      console.error("[deal-link] advance received error:", err);
      res.status(500).json({ error: "Couldn't record the advance. Please try again." });
    }
  });

  /** Undo a mistaken "Advance received": the advance invoice goes back to Unpaid. Invoices are kept. */
  app.post("/api/deals/:id/advance-received/undo", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!memberCan(user, "payments.manage")) return res.status(403).json({ error: "Your role doesn't allow recording payments." });
      const deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, user)) return res.status(404).json({ error: "Deal not found" });
      await storage.updateDeal(deal.id, { advanceReceivedAt: null } as Partial<Deal>);
      const kind = (deal.advancePercent ?? 0) >= 100 ? "full" : "advance";
      const invoice = (await storage.getBrandInvoicesByDealId(deal.id)).find((i) => inOrg(i, user) && i.invoiceType === kind && i.status === "Paid");
      if (invoice) await setInvoicePaymentStatus(user, invoice.id, "Unpaid");
      res.json(await linkStatus((await storage.getDeal(deal.id)) ?? deal));
    } catch (err) {
      console.error("[deal-link] advance undo error:", err);
      res.status(500).json({ error: "Couldn't undo. Please try again." });
    }
  });

  /** "Work delivered": make the balance invoice, due when the terms say, show it on the client's link and
   *  email it to them (once, when it is first made). */
  app.post("/api/deals/:id/balance-invoice", isAuthenticated, async (req: any, res) => {
    try {
      const user: User = req.user;
      const deal = await storage.getDeal(parseInt(req.params.id));
      if (!deal || !inOrg(deal, user)) return res.status(404).json({ error: "Deal not found" });
      const made = await oneAtATime(deal.id, async () => ensureBalanceInvoice(user, (await storage.getDeal(deal.id)) ?? deal));
      if (!made.ok) return res.status(made.status).json({ error: made.error });
      if (made.created) void emailClientInvoice(deal.id, "balance");
      res.json(await linkStatus(deal));
    } catch (err) {
      console.error("[deal-link] balance invoice error:", err);
      res.status(500).json({ error: "Couldn't make the balance invoice. Please try again." });
    }
  });

  // ── Public: the client says they've paid (a claim; it only tells the freelancer) ──
  app.post("/api/public/deals/:token/paid", async (req: any, res) => {
    try {
      if (!takeQuota(clientIp(req))) return res.status(429).json({ error: "Too many requests. Try again shortly." });
      const token = String(req.params.token || "");
      if (token.length < 30 || token.length > 40) return res.status(404).json({ error: "This link is no longer available." });
      const quote = await storage.getQuoteByShareToken(token);
      const snap = (quote?.shareSnapshot ?? null) as QuoteShareSnapshot | null;
      if (!quote || quote.shareRevokedAt || !snap?.oneLink || !snap.advanceMinor) return res.status(404).json({ error: "This link is no longer available." });
      const deal = await storage.getDeal(quote.dealId);
      const contract = deal ? await storage.getContractByDealId(deal.id) : undefined;
      // The freelancer's own preview never tells them "the client paid" (server/owner-preview.ts).
      if (await ownerIsViewing(req, quote, (id) => storage.getUser(id))) return res.status(403).json({ error: OWNER_PREVIEW_ERROR, ownerPreview: true });
      if (!deal || !contract?.signedByBrand) return res.status(409).json({ error: "Please sign the agreement first." });
      // Optional: the UPI transaction ID (UTR). Passed on to the freelancer, never checked; refused if it is not
      // shaped like a reference, so nothing odd reaches their email.
      const ref = normalizePaymentRef(req.body?.ref);
      if (ref === undefined) return res.status(400).json({ error: "That doesn't look like a transaction ID. Check the number, or leave it empty." });
      if (deal.advanceReceivedAt) return res.json({ ok: true, advanceClaimedAt: deal.advanceClaimedAt ?? deal.advanceReceivedAt, advanceClaimRef: deal.advanceClaimRef ?? null });
      // Already said "paid": the only thing to add is a reference given later, once (never overwritten).
      if (deal.advanceClaimedAt && (!ref || deal.advanceClaimRef)) {
        return res.json({ ok: true, advanceClaimedAt: deal.advanceClaimedAt, advanceClaimRef: deal.advanceClaimRef ?? null });
      }
      const addingRef = !!deal.advanceClaimedAt;
      const at = deal.advanceClaimedAt ?? new Date();
      await storage.updateDeal(deal.id, { advanceClaimedAt: at, advanceClaimRef: ref } as Partial<Deal>);
      const owner = await storage.getUser(deal.userId);
      if (owner?.email) {
        const { subject, html } = advanceClaimedEmail({
          firstName: owner.firstName || undefined,
          clientName: contract.clientSignerName || deal.brandName,
          dealTitle: deal.dealTitle,
          advanceLabel: snap.advanceLabel ?? "",
          dealId: deal.id,
          ref,
          addingRef,
        });
        void sendEmail({ to: owner.email, subject, html });
      }
      if (owner) logOrgActivity(owner, "was told by the client about", "advance", deal.id,
        `${addingRef ? "Client added the transaction ID" : "Client says the advance is paid"}: ${deal.dealTitle || deal.brandName}${ref ? ` (UTR ${ref})` : ""}`);
      res.json({ ok: true, advanceClaimedAt: at, advanceClaimRef: ref });
    } catch (err) {
      console.error("[deal-link] paid claim error:", err);
      res.status(500).json({ error: "Couldn't send that. Please try again." });
    }
  });
}
