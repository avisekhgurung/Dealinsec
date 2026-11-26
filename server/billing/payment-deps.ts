/**
 * The real store and effects behind razorpay-events.ts: the payment-order claims in server/storage.ts, delivering and
 * clawing back what an order bought, and the workspace audit line. Shared by the checkout/webhook routes and the
 * operator script (script/payment-orders.ts), so a manual resolution applies a plan exactly as a payment would.
 */
import type { PayuOrder, User } from "@shared/schema";
import { storage } from "../storage";
import { AGENCY_MONTHLY_DAYS, DEAL_BOOST_DAYS, EXTRA_SEAT_DAYS, PRO_MONTHLY_DAYS, PRO_YEARLY_DAYS, STARTER_MONTHLY_DAYS, planPrices } from "../razorpayClient";
import type { PaidTier } from "./plan-terms";
import type { PaymentAudit, PaymentEffects, PaymentOrderStore } from "./razorpay-events";
import { creditPurchaseOf, grantCreditPackOrder, revokeCreditPackOrder } from "./credits";
import { kindOfCreditPurpose } from "./credit-orders";
import { billingConfig } from "./config-cache";

// Deliver what a completed payment order bought. Shared by the browser verify
// path and the webhook (whichever atomically claims the order first calls
// this exactly once). Legacy purposes from orders created before the
// subscription-first model ("pro_plan", "credits") are still honored.
export type GrantResult =
  | { kind: "pro"; term: "monthly" | "yearly"; user?: User }
  | { kind: "starter"; term: "monthly"; user?: User }
  | { kind: "agency"; term: "monthly"; user?: User }
  | { kind: "boost"; user?: User }
  | { kind: "seats"; qty: number }
  | { kind: "credit_pack"; creditKind: "search" | "draft"; units: number; expiresAt: Date | null }
  | { kind: "credits" };

export async function grantPurchase(
  purpose: string,
  userId: string,
  legacyOrder?: { credits: number; amount: number; orderId?: string },
): Promise<GrantResult> {
  const creditKind = kindOfCreditPurpose(purpose);
  if (creditKind) {
    // A search or AI-draft credit pack: deliver the terms frozen at ORDER time (credit_purchases), as one lot for the
    // buyer's workspace. Idempotent by the order id. Throwing (no workspace) makes the caller reopen the claim so the
    // webhook retries — the money is never kept without delivering.
    if (!legacyOrder?.orderId) throw new Error("credit grant: order id missing");
    const buyer = await storage.getUser(userId);
    let purchase = await creditPurchaseOf(legacyOrder.orderId);
    if (!purchase) {
      if (!buyer?.organizationId) throw new Error(`credit grant: user ${userId} has no organization`);
      // Terms row missing (should not happen: it is written with the order): deliver what was paid for, by the order itself.
      console.error("credit grant: purchase terms missing, delivering from the order", { orderId: legacyOrder.orderId });
      purchase = {
        orderId: legacyOrder.orderId, organizationId: buyer.organizationId, userId, packId: 0, kind: creditKind, units: legacyOrder.credits,
        priceRupees: legacyOrder.amount, expiryMonths: billingConfig().defaultExpiryMonths, createdAt: new Date(),
      };
    }
    const g = await grantCreditPackOrder(purchase);
    return { kind: "credit_pack", creditKind: g.kind, units: g.units, expiresAt: g.expiresAt };
  }
  switch (purpose) {
    case "starter_monthly": {
      const user = await storage.activateProPlan(userId, STARTER_MONTHLY_DAYS, "monthly", "starter", planPrices());
      return { kind: "starter", term: "monthly", user };
    }
    case "pro_monthly": {
      const user = await storage.activateProPlan(userId, PRO_MONTHLY_DAYS, "monthly", "pro", planPrices());
      return { kind: "pro", term: "monthly", user };
    }
    case "agency_monthly": {
      const user = await storage.activateProPlan(userId, AGENCY_MONTHLY_DAYS, "monthly", "agency", planPrices());
      return { kind: "agency", term: "monthly", user };
    }
    case "pro_yearly":
    case "pro_plan": { // legacy annual orders
      const user = await storage.activateProPlan(userId, PRO_YEARLY_DAYS, "yearly", "pro", planPrices());
      return { kind: "pro", term: "yearly", user };
    }
    case "deal_boost": {
      const user = await storage.activateDealBoost(userId, DEAL_BOOST_DAYS);
      return { kind: "boost", user };
    }
    case "extra_seat": {
      const buyer = await storage.getUser(userId);
      const qty = Math.max(1, legacyOrder?.credits ?? 1);
      if (!buyer?.organizationId) {
        // Paid-but-undeliverable: throw so the caller reopens the order claim
        // and a retry (or the webhook) can deliver once the org exists —
        // never silently pocket the money.
        throw new Error(`extra_seat grant: user ${userId} has no organization`);
      }
      await storage.activateExtraSeats(buyer.organizationId, qty, EXTRA_SEAT_DAYS);
      return { kind: "seats", qty };
    }
    default: { // legacy "credits" orders in flight at deploy time
      if (legacyOrder && legacyOrder.credits > 0) {
        await storage.addPurchasedCredits(userId, legacyOrder.credits, "purchase", legacyOrder.amount);
      }
      return { kind: "credits" };
    }
  }
}

export const paymentOrderStore: PaymentOrderStore = {
  getOrder: (id) => storage.getPayuOrder(id),
  getOrderByPaymentId: (id) => storage.getPayuOrderByPaymentId(id),
  completeOnce: (id, updates) => storage.completePayuOrderOnce(id, updates),
  reopenAfterFailedGrant: (id, paymentId) => storage.reopenPayuOrderAfterFailedGrant(id, paymentId),
  markFailedIfPending: (id) => storage.markPayuOrderFailedIfPending(id),
  markReviewIfOpen: (id, paymentId) => storage.markPayuOrderReviewIfOpen(id, paymentId),
  markRefundedOnce: (id) => storage.markPayuOrderRefundedOnce(id),
  reopenAfterFailedRefund: (id) => storage.reopenPayuOrderAfterFailedRefund(id),
  closeUnfulfilledAsRefunded: (id, paymentId) => storage.closeUnfulfilledPayuOrderAsRefunded(id, paymentId),
};

const PURCHASE_LABEL: Record<string, string> = {
  starter_monthly: "DealInSec Starter — 1 month",
  pro_monthly: "DealInSec Pro — 1 month",
  agency_monthly: "DealInSec Agency — 1 month",
  pro_yearly: "DealInSec Pro — 1 year",
  pro_plan: "DealInSec Pro — 1 year",
  deal_boost: "Deal Boost — 1 month",
  extra_seat: "Extra team seats — 1 month",
  credits_search: "Client Radar search credits",
  credits_draft: "AI draft credits",
};

/** The activity log's short action word (the settings table and the notification bell show it as is; the bell gives
 *  any action containing "payment" the money icon). */
const AUDIT_ACTION: Record<PaymentAudit["action"], string> = {
  payment_granted: "payment applied",
  payment_needs_review: "payment held",
  payment_grant_failed: "payment pending",
  payment_refunded: "payment refunded",
  payment_refund_closed_unfulfilled: "payment refunded",
  payment_refund_partial: "payment partly refunded",
};

/** One activity-log line per payment event in the buyer's workspace: what was bought, the amount and the order id,
 *  never card, UPI, bank or contact details. Best-effort (logActivity never throws). */
export function paymentAuditLine(order: PayuOrder, entry: PaymentAudit): string {
  const what = `${PURCHASE_LABEL[order.purpose] ?? order.purpose}, ₹${order.amount}`;
  switch (entry.action) {
    case "payment_granted": return entry.source === "operator" ? `Payment applied after review: ${what}` : `Payment applied: ${what}`;
    case "payment_needs_review": return `Payment held for review (${entry.reason.replace(/_/g, " ")}): ${what}`;
    case "payment_grant_failed": return `Payment received but not yet applied, will retry: ${what}`;
    case "payment_refunded": return entry.clawback === "revoked" ? `Refunded, access removed: ${what}` : `Refunded after the paid term had ended: ${what}`;
    case "payment_refund_closed_unfulfilled": return `Refunded before it was applied: ${what}`;
    case "payment_refund_partial": return `Partial refund recorded, plan kept for review: ${what}`;
  }
}

/** The orders that buy plan time: which plan, and for how long (the last two are no longer sold; old orders keep their refunds). */
export const PLAN_TERMS: Readonly<Record<string, { tier: PaidTier; days: number }>> = {
  starter_monthly: { tier: "starter", days: STARTER_MONTHLY_DAYS },
  pro_monthly: { tier: "pro", days: PRO_MONTHLY_DAYS },
  agency_monthly: { tier: "agency", days: AGENCY_MONTHLY_DAYS },
  pro_yearly: { tier: "pro", days: PRO_YEARLY_DAYS },
  pro_plan: { tier: "pro", days: PRO_YEARLY_DAYS },
};

/** Take back what a fully refunded order granted: for a plan, what is left of THAT month (a month already over has
 *  nothing to take, and other paid months are never touched, plan-terms.ts planAfterRefund). */
async function clawbackPurchase(order: PayuOrder): Promise<"revoked" | "lapsed"> {
  // Credit packs: take back what the refunded order's lot still holds (spent credits are not clawed back); no term to lapse.
  if (kindOfCreditPurpose(order.purpose)) return revokeCreditPackOrder(order.orderId);
  if (PLAN_TERMS[order.purpose]) return storage.revokePlanOrder(order, PLAN_TERMS, planPrices());
  const over = (days: number) => order.completedAt != null && Date.now() - new Date(order.completedAt).getTime() > days * 86_400_000;
  switch (order.purpose) {
    case "deal_boost":
      if (over(DEAL_BOOST_DAYS)) return "lapsed";
      await storage.revokeDealBoost(order.userId, DEAL_BOOST_DAYS);
      break;
    case "extra_seat": {
      const buyer = await storage.getUser(order.userId);
      const org = buyer?.organizationId ? await storage.getOrganization(buyer.organizationId) : null;
      if (!org || over(EXTRA_SEAT_DAYS) || !org.extraSeatsExpiresAt || new Date(org.extraSeatsExpiresAt).getTime() <= Date.now()) return "lapsed";
      if (order.credits > 0) await storage.revokeExtraSeats(org.id, order.credits, EXTRA_SEAT_DAYS);
      break;
    }
    default: // legacy "credits" orders
      if (order.credits > 0) await storage.addPurchasedCredits(order.userId, -order.credits, "refund", order.amount);
  }
  return "revoked";
}

export const paymentEffects: PaymentEffects<GrantResult> = {
  grant: (order) => grantPurchase(order.purpose, order.userId, order),
  clawback: clawbackPurchase,
  async audit(order, entry) {
    const buyer = await storage.getUser(order.userId);
    if (!buyer?.organizationId) return;
    await storage.logActivity({
      organizationId: buyer.organizationId,
      userId: buyer.id,
      userName: [buyer.firstName, buyer.lastName].filter(Boolean).join(" ") || null,
      action: AUDIT_ACTION[entry.action],
      entityType: "payment",
      entityId: order.orderId,
      detail: paymentAuditLine(order, entry),
    });
  },
  log: (message, fields) => console.error(message, fields),
};
