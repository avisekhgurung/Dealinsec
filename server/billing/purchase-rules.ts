/**
 * The rules for paying DealInSec itself (Razorpay, one-time orders, India only), kept pure so they can be tested:
 * whether a paid order may grant what it bought, and whether a refund takes it back. Since 28 Nov 2026 the only thing
 * on sale is link credits (shared/link-credits.ts, server/billing/credit-orders.ts).
 *
 * A grant needs Razorpay's own record of the payment to agree with the order we created: the same order, INR, exactly
 * the amount we asked for, captured (or authorized and then captured by us), and paid within ORDER_MAX_AGE_MS of the
 * order. An order is priced when it is created, so without the age limit an order created before a price change could
 * be paid at the old price weeks later.
 */

/** How long after creation an order may still be paid and granted. Checkout completes in minutes. */
export const ORDER_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Razorpay's record of a payment, as the payments API and webhooks return it (amount in paise, created_at in seconds). */
export interface RazorpayPayment {
  id: string;
  order_id?: string | null;
  status: string; // created | authorized | captured | refunded | failed
  amount: number;
  currency: string;
  created_at?: number;
}

/** Our order row (amount in whole rupees; createdAt when we created the Razorpay order). */
export interface OrderRecord { orderId: string; amount: number; createdAt: Date | string | null }

export type PaymentDecision =
  | { grant: true; capture: boolean }
  | { grant: false; reason: "order_expired" | "wrong_order" | "wrong_currency" | "amount_mismatch" | "not_paid" };

/**
 * May this payment grant this order's plan? `paidAt` is when the payment happened (the payment's own created_at when
 * known, else now). `capture: true` means the payment is only authorized and must be captured before granting.
 */
export function paymentDecision(order: OrderRecord, payment: RazorpayPayment, paidAt: Date): PaymentDecision {
  if (payment.order_id && payment.order_id !== order.orderId) return { grant: false, reason: "wrong_order" };
  if (String(payment.currency).toUpperCase() !== "INR") return { grant: false, reason: "wrong_currency" };
  if (payment.amount !== Math.round(order.amount * 100)) return { grant: false, reason: "amount_mismatch" };
  const created = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
  if (!Number.isFinite(created) || paidAt.getTime() - created > ORDER_MAX_AGE_MS) return { grant: false, reason: "order_expired" };
  if (payment.status === "captured") return { grant: true, capture: false };
  if (payment.status === "authorized") return { grant: true, capture: true };
  return { grant: false, reason: "not_paid" };
}

/** When the payment happened, from Razorpay's record (seconds), falling back to `now`. */
export const paidAtOf = (payment: Pick<RazorpayPayment, "created_at">, now: Date): Date =>
  typeof payment.created_at === "number" && payment.created_at > 0 ? new Date(payment.created_at * 1000) : now;

/** A refund takes the plan back only when it returns the whole payment; a partial refund is for a person to review. */
export function refundIsFull(refundAmountPaise: unknown, paymentAmountPaise: unknown): boolean {
  const r = Number(refundAmountPaise), p = Number(paymentAmountPaise);
  if (!Number.isFinite(r) || !Number.isFinite(p) || p <= 0) return true; // unknown amounts: the old behaviour (full)
  return r >= p;
}
