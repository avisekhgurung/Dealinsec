/**
 * Client-facing quotation sharing — the redacted, frozen content a public
 * link may show, with NO authentication and NO server import (pure, so it is
 * unit-testable and cannot accidentally reach for a private field).
 *
 * WHAT NEVER GOES IN HERE: PAN, GSTIN or any tax id, bank account/IFSC/routing
 * details, phone number, billing address, signature image, company seal,
 * internal database ids (userId, organizationId, deal id) or any other
 * client's data. This is a quotation, not the invoice — the invoice is where
 * bank and tax fields belong, and it is never public.
 */
import { STANDARD_TERMS } from "./schema-values";
import type { Deal, Deliverable, LocaleSettings } from "./schema";
import { formatMoney, formatDate } from "./money";
import { brandTermsForDeal, type BrandTerms } from "./audience";
import { advanceFor } from "./deal-link";

export interface QuoteShareSnapshot {
  v: 1;
  issuerName: string;
  clientName: string;
  dealTitle: string;
  dealType: string;
  deliverables: { label: string; quantity: number }[];
  startDate: string;
  endDate: string;
  amountMinor: number;
  currency: string;
  amountLabel: string;
  terms: string[];
  quoteNumber: string;
  version: number;
  /** The date printed as "valid until" — computed once, at share time, so it
   *  never silently moves as real time passes on an old link. */
  validUntil: string;
  /** The same instant as a timestamp, so Accept can actually refuse after it
   *  (the printed date alone was display text the server never checked).
   *  Absent on snapshots shared before this field existed: those never expire. */
  validUntilIso?: string;
  /** Brand collaborations only, and only when the deal states any. ABSENT
   *  otherwise, so an existing quotation's snapshot is unchanged. */
  brandTerms?: BrandTerms;
  /** Present only on a ONE-LINK deal (server/dealLink.ts): this same link then carries the client on to signing
   *  and the advance. ABSENT on every plain quotation link, which keeps behaving exactly as before. */
  oneLink?: true;
  /** The advance asked, frozen at share time like the price. Absent when no advance is asked. */
  advancePercent?: number;
  advanceMinor?: number;
  advanceLabel?: string;
  balanceLabel?: string;
  /** One-link only: this link replaced one the client already had (the deal changed), so the page says
   *  "Quote updated" before they accept. Absent on a deal's first link. */
  updated?: true;
}

const deliverableLabel = (d: Deliverable) => `${d.contentType || d.platform}${d.notes ? ` — ${d.notes}` : ""}`;

/** Deterministic, side-effect-free. `issuerName` is already resolved by the
 *  caller (firstName+lastName, or business name once that field exists) so
 *  this module never needs a User row. */
export function buildQuoteShareSnapshot(args: {
  issuerName: string;
  deal: Pick<Deal, "brandName" | "dealTitle" | "dealType" | "deliverables" | "startDate" | "endDate" | "dealAmountMinor" | "standardTermIds" | "customTerms"> & { brandTerms?: unknown; advancePercent?: number | null };
  quoteId: number;
  version: number;
  settings: LocaleSettings;
  now?: Date;
  /** Set by the one-link flow only. */
  oneLink?: boolean;
  /** The workspace's own number (storage.generateOrgQuoteNumber); the old id-based number when absent. */
  quoteNumber?: string;
}): QuoteShareSnapshot {
  const { issuerName, deal, quoteId, version, settings } = args;
  const now = args.now ?? new Date();
  const validUntil = new Date(now.getTime() + 30 * 86_400_000);

  const standardLabels = STANDARD_TERMS.filter((t) => (deal.standardTermIds as string[] | null)?.includes(t.id) && t.phases.includes("quotation")).map((t) => t.label);
  const customLines = (deal.customTerms ?? "").split("\n").map((t) => t.trim()).filter(Boolean);
  const brandTerms = deal.dealType === "Brand Collaboration" ? brandTermsForDeal(deal.dealType, deal.brandTerms) : null;
  const advance = args.oneLink ? advanceFor(deal.dealAmountMinor, deal.advancePercent, settings.currency) : null;

  return {
    v: 1,
    issuerName,
    clientName: deal.brandName,
    dealTitle: deal.dealTitle,
    dealType: deal.dealType,
    deliverables: ((deal.deliverables as Deliverable[] | null) ?? []).map((d) => ({ label: deliverableLabel(d), quantity: d.quantity ?? 1 })),
    startDate: deal.startDate,
    endDate: deal.endDate,
    amountMinor: deal.dealAmountMinor,
    currency: settings.currency,
    amountLabel: formatMoney(deal.dealAmountMinor, settings.currency, settings.locale),
    terms: [...standardLabels, ...customLines],
    quoteNumber: args.quoteNumber || `QUO-${String(quoteId).padStart(4, "0")}`,
    version,
    validUntil: formatDate(validUntil, settings.locale, { day: "numeric", month: "long", year: "numeric" }),
    validUntilIso: validUntil.toISOString(),
    ...(brandTerms ? { brandTerms } : {}),
    ...(args.oneLink ? { oneLink: true as const } : {}),
    ...(advance
      ? {
          advancePercent: advance.percent,
          advanceMinor: advance.advanceMinor,
          advanceLabel: formatMoney(advance.advanceMinor, settings.currency, settings.locale),
          // No balance line on a Full payment deal ("Balance ₹0" told the client about a balance that doesn't exist).
          ...(advance.balanceMinor > 0 ? { balanceLabel: formatMoney(advance.balanceMinor, settings.currency, settings.locale) } : {}),
        }
      : {}),
  };
}
