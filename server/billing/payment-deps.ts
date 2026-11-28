/**
 * The real store and effects behind razorpay-events.ts: the payment-order claims in server/storage.ts, delivering and
 * taking back what an order bought, and the workspace audit line.
 *
 * Since 28 Nov 2026 the only thing sold is link credits (purpose "credits_link"). Older search/draft credit orders
 * are still recognised so a late refund for one is applied correctly; nothing else is delivered — an unknown purpose
 * throws, which reopens the order so the money is never kept without delivering (a person sees it in the log).
 */
import type { PayuOrder } from "@shared/schema";
import { packLabel } from "@shared/link-credits";
import { storage } from "../storage";
import type { PaymentAudit, PaymentEffects, PaymentOrderStore } from "./razorpay-events";
import { creditPurchaseOf, grantCreditPackOrder, revokeCreditPackOrder } from "./credits";
import { kindOfCreditPurpose } from "./credit-orders";

export type GrantResult = { kind: "credit_pack"; creditKind: "search" | "draft" | "link"; units: number; expiresAt: Date | null };

export async function grantPurchase(order: Pick<PayuOrder, "purpose" | "userId" | "orderId" | "credits" | "amount">): Promise<GrantResult> {
  const creditKind = kindOfCreditPurpose(order.purpose);
  if (!creditKind) throw new Error(`grant: nothing is sold under purpose ${order.purpose} any more`);
  let purchase = await creditPurchaseOf(order.orderId);
  if (!purchase) {
    const buyer = await storage.getUser(order.userId);
    if (!buyer?.organizationId) throw new Error(`credit grant: user ${order.userId} has no organization`);
    // Terms row missing (should not happen: it is written with the order): deliver what was paid for, by the order itself.
    console.error("credit grant: purchase terms missing, delivering from the order", { orderId: order.orderId });
    purchase = {
      orderId: order.orderId, organizationId: buyer.organizationId, userId: order.userId, packId: 0, kind: creditKind, units: order.credits,
      priceRupees: order.amount, expiryMonths: null, createdAt: new Date(),
    };
  }
  const g = await grantCreditPackOrder(purchase);
  return { kind: "credit_pack", creditKind: g.kind, units: g.units, expiresAt: g.expiresAt };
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

/** What the order bought, in words, for the activity log and the receipt. */
export function purchaseLabel(order: Pick<PayuOrder, "purpose" | "credits">): string {
  if (order.purpose === "credits_link") return `Link credits, ${packLabel(order.credits)}`;
  if (order.purpose === "credits_search") return "Client Radar search credits";
  if (order.purpose === "credits_draft") return "AI draft credits";
  return order.purpose;
}

/** The activity log's short action word (the bell gives any action containing "payment" the money icon). */
const AUDIT_ACTION: Record<PaymentAudit["action"], string> = {
  payment_granted: "payment applied",
  payment_needs_review: "payment held",
  payment_grant_failed: "payment pending",
  payment_refunded: "payment refunded",
  payment_refund_closed_unfulfilled: "payment refunded",
  payment_refund_partial: "payment partly refunded",
};

/** One activity-log line per payment event: what was bought, the amount and the order id, never card, UPI, bank or
 *  contact details. */
export function paymentAuditLine(order: PayuOrder, entry: PaymentAudit): string {
  const what = `${purchaseLabel(order)}, ₹${order.amount}`;
  switch (entry.action) {
    case "payment_granted": return entry.source === "operator" ? `Payment applied after review: ${what}` : `Payment applied: ${what}`;
    case "payment_needs_review": return `Payment held for review (${entry.reason.replace(/_/g, " ")}): ${what}`;
    case "payment_grant_failed": return `Payment received but not yet applied, will retry: ${what}`;
    case "payment_refunded": return entry.clawback === "revoked" ? `Refunded, unused credits removed: ${what}` : `Refunded after the credits were used: ${what}`;
    case "payment_refund_closed_unfulfilled": return `Refunded before it was applied: ${what}`;
    case "payment_refund_partial": return `Partial refund recorded, credits kept for review: ${what}`;
  }
}

/** Take back what a fully refunded order still holds (credits already spent on sent links are not taken back). */
async function clawbackPurchase(order: PayuOrder): Promise<"revoked" | "lapsed"> {
  if (kindOfCreditPurpose(order.purpose)) return revokeCreditPackOrder(order.orderId);
  return "lapsed"; // an old plan order: those plans no longer exist, so there is nothing left to take back
}

export const paymentEffects: PaymentEffects<GrantResult> = {
  grant: (order) => grantPurchase(order),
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
