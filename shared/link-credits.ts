/**
 * Link credits (Nov 2026): the ONE thing DealInSec charges for.
 *
 *   - Every new workspace gets LINK_FREE_CREDITS free credits.
 *   - 1 credit = 1 new client deal link. It is spent once per deal, the first time any client link for that deal is
 *     made (the one link, a quote share link or an agreement signing link). Editing the deal, making a fresh link for
 *     it, re-sending it, the client opening, accepting, signing or paying, invoices and reminders: all free.
 *   - More credits are one-time packs (no monthly plan, no expiry). Prices live in the credit_packs table so the
 *     founder can change them without a deploy; LINK_PACK_DEFAULTS is only what the migration seeds and what public
 *     pages show.
 *   - DealInSec never takes a cut of what a client pays: credits are paid to DealInSec, the client's money goes
 *     straight to the freelancer.
 *   - Checkout is India-only (Razorpay, ₹). A workspace outside India is not charged at all (it has no way to buy).
 *
 * Shared by the server (server/billing/link-credits.ts) and the client (balance chip, buy dialog, pricing copy).
 */

export const LINK_FREE_CREDITS = 5;

/** What the migration seeds and the public pages quote. The live price list is the credit_packs rows. */
export const LINK_PACK_DEFAULTS = [
  { units: 1, priceRupees: 19 },
  { units: 5, priceRupees: 79 },
] as const;

export const LINK_CREDIT_PRICE_INR = LINK_PACK_DEFAULTS[0].priceRupees;
export const LINK_FIVE_PACK = LINK_PACK_DEFAULTS[1];

/** The error code the link routes answer with (HTTP 402) when a workspace has no credit left. */
export const NO_LINK_CREDITS = "NO_LINK_CREDITS";

/** What one credit is charged against: the deal (or, for an agreement made without a deal, the agreement). */
export function linkChargeRef(o: { dealId?: number | null; contractId?: number | null }): string | null {
  if (o.dealId != null && Number.isInteger(o.dealId) && o.dealId > 0) return `deal:${o.dealId}`;
  if (o.contractId != null && Number.isInteger(o.contractId) && o.contractId > 0) return `contract:${o.contractId}`;
  return null;
}

/** GET /api/link-credits */
export interface LinkCreditState {
  /** false: this workspace is never charged (an unlimited founder workspace, or outside India). */
  metered: boolean;
  /** Credits left (0 when not metered: nothing to show). */
  balance: number;
  /** Packs on sale, cheapest first. */
  packs: { id: number; units: number; priceRupees: number }[];
  /** This person may buy (billing.manage) and checkout is switched on. */
  canBuy: boolean;
}

/** Simple words, one place: the homepage, the buy dialog and the pricing lines all read these. */
export const LINK_CREDIT_COPY = {
  rule: "1 credit = 1 new deal link.",
  free: `${LINK_FREE_CREDITS} free links when you sign up. No card needed.`,
  price: `Then ₹${LINK_CREDIT_PRICE_INR} a link, or ₹${LINK_FIVE_PACK.priceRupees} for ${LINK_FIVE_PACK.units}.`,
  noCut: "Your client pays you directly. DealInSec takes no cut.",
  noMonthly: "No monthly plan. Credits never expire.",
  freeParts: "Editing, re-sending, signing, payment, invoices and reminders are free.",
} as const;

/** "3 links left" / "1 link left" / "No links left". */
export function linksLeftLabel(n: number): string {
  if (n <= 0) return "No links left";
  return `${n} link${n === 1 ? "" : "s"} left`;
}

/** "1 link" / "5 links". */
export const packLabel = (units: number) => `${units} link${units === 1 ? "" : "s"}`;
