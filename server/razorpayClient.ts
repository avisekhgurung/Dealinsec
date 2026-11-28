/**
 * Razorpay client wrapper: DealInSec's OWN checkout (what a user pays DealInSec for link credits — never a client's
 * money, which goes straight to the freelancer by UPI). One-time orders in ₹, India only.
 *
 * Required env vars:
 *   RAZORPAY_KEY_ID          (public — also sent to the browser checkout)
 *   RAZORPAY_KEY_SECRET      (private — server only)
 *   RAZORPAY_WEBHOOK_SECRET  (private — verifies webhook authenticity)
 *
 * Prices are not here: they are the credit_packs rows (server/billing/credit-orders.ts), frozen onto each order.
 */
import Razorpay from "razorpay";
import crypto from "crypto";

let _client: Razorpay | null = null;

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpayKeyId(): string {
  return process.env.RAZORPAY_KEY_ID || "";
}

function getClient(): Razorpay {
  if (_client) return _client;
  if (!isRazorpayConfigured()) {
    throw new Error(
      "Razorpay not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
    );
  }
  _client = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
  return _client;
}

export interface CreateOrderArgs {
  /** Amount in INR (rupees) — converted to paise internally */
  amountInRupees: number;
  /** ISO-4217. Only INR is accepted until international checkout is live (see
   *  the header); anything else throws before Razorpay is called. Optional so
   *  existing callers are untouched. */
  currency?: string;
  /** Our internal receipt id (we store the same on payu_orders.orderId) */
  receipt: string;
  notes?: Record<string, string>;
}

/** Create a Razorpay order. Returns the order with razorpay order_id. */
export async function createRazorpayOrder(args: CreateOrderArgs) {
  const currency = (args.currency || "INR").toUpperCase();
  // Fail closed. International checkout is not wired: no screen quotes a
  // foreign price, the grant path has never seen one, and the ×100 below is
  // wrong for a zero-decimal currency like JPY. A non-INR order would either be
  // refused by Razorpay mid-checkout or charge a figure nobody was shown.
  if (currency !== "INR") {
    throw new Error(`International checkout is not live yet, so a ${currency} order cannot be created.`);
  }
  const client = getClient();
  return client.orders.create({
    amount: Math.round(args.amountInRupees * 100), // paise
    currency,
    receipt: args.receipt,
    notes: args.notes,
  });
}

/** Razorpay's own record of a payment (status, amount in paise, currency, order). Read-only. */
export async function fetchRazorpayPayment(paymentId: string): Promise<import("./billing/purchase-rules").RazorpayPayment> {
  const p: any = await getClient().payments.fetch(paymentId);
  return { id: String(p.id), order_id: p.order_id ?? null, status: String(p.status), amount: Number(p.amount), currency: String(p.currency), created_at: Number(p.created_at) || undefined };
}

/** The payments Razorpay holds for one order, read-only, reduced to status and amounts (never card, UPI, bank or
 *  contact details). Used by the operator script to check a parked order before anyone acts on it. */
export async function fetchRazorpayOrderPayments(orderId: string): Promise<(import("./billing/purchase-rules").RazorpayPayment & { amount_refunded: number; refund_status: string | null })[]> {
  const r: any = await getClient().orders.fetchPayments(orderId);
  return (r?.items ?? []).map((p: any) => ({
    id: String(p.id), order_id: p.order_id ?? null, status: String(p.status), amount: Number(p.amount), currency: String(p.currency),
    created_at: Number(p.created_at) || undefined, amount_refunded: Number(p.amount_refunded) || 0, refund_status: p.refund_status ?? null,
  }));
}

/** Captures an authorized payment for exactly the amount it was authorized for (an account with manual capture). */
export async function captureRazorpayPayment(paymentId: string, amountPaise: number): Promise<string> {
  const p: any = await getClient().payments.capture(paymentId, amountPaise, "INR");
  return String(p.status);
}

/**
 * Verify the signature returned by Razorpay Checkout after a successful
 * payment. Returns true if the signature is valid.
 *
 * signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
 */
export function verifyPaymentSignature(args: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET || "";
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${args.orderId}|${args.paymentId}`)
    .digest("hex");
  // timing-safe compare
  const a = Buffer.from(expected);
  const b = Buffer.from(args.signature || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verify a Razorpay webhook payload using the webhook secret.
 * signature = HMAC_SHA256(rawBody, webhook_secret)
 */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
