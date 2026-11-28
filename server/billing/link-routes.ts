/**
 * Link credits over HTTP (rules: shared/link-credits.ts; store: ./link-credits.ts; payments: ./razorpay-events.ts):
 *   GET  /api/link-credits                 this workspace's balance, the packs on sale, whether this person can buy
 *   GET  /api/link-credits/packs           the price list (public: the homepage quotes it)
 *   POST /api/link-credits/order           { packId } → a Razorpay order for the browser checkout (billing.manage, India)
 *   POST /api/payments/razorpay/verify     the browser's checkout confirmation (fast path)
 *   POST /api/payments/razorpay/webhook    Razorpay's server-to-server confirmation and refunds (backup path)
 * Nothing here accepts a balance or a price from the browser: prices are the credit_packs rows, credits are granted
 * only after Razorpay's own record of the payment matches the order.
 */
import type { Express } from "express";
import type { PayuOrder, User } from "@shared/schema";
import { memberCan } from "@shared/permissions";
import type { LinkCreditState } from "@shared/link-credits";
import { packLabel } from "@shared/link-credits";
import { isAuthenticated } from "../auth";
import { requireOrgPermission } from "../entitlements";
import { storage } from "../storage";
import { sendEmail, paymentReceiptEmail } from "../emails";
import {
  captureRazorpayPayment, createRazorpayOrder, fetchRazorpayPayment, getRazorpayKeyId, isRazorpayConfigured,
  verifyPaymentSignature, verifyWebhookSignature,
} from "../razorpayClient";
import { confirmCheckout, handleWebhookEvent, parseWebhook } from "./razorpay-events";
import { paymentEffects, paymentOrderStore, type GrantResult } from "./payment-deps";
import { createCreditPackOrder, describePack, linkPacksForSale } from "./credit-orders";
import { isMeteredWorkspace, linkCreditBalance } from "./link-credits";

/** Receipt email, best-effort. `order.amount` is WHOLE RUPEES (payu_orders was left out of the minor-units move). */
async function sendPurchaseReceipt(order: PayuOrder, paymentId: string, granted: GrantResult): Promise<void> {
  const buyer = await storage.getUser(order.userId);
  if (!buyer?.email) return;
  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const { subject, html } = paymentReceiptEmail({
    firstName: buyer.firstName || undefined,
    product: `DealInSec link credits: ${packLabel(granted.units)} (they never expire)`,
    amountRupees: order.amount,
    paymentId,
    date,
  });
  void sendEmail({ to: buyer.email, subject, html });
}

export async function linkCreditStateFor(user: User): Promise<LinkCreditState> {
  const metered = await isMeteredWorkspace(user);
  const packs = metered ? await linkPacksForSale() : [];
  return {
    metered,
    balance: metered && user.organizationId ? await linkCreditBalance(user.organizationId) : 0,
    packs,
    canBuy: metered && isRazorpayConfigured() && packs.length > 0 && memberCan(user, "billing.manage"),
  };
}

export function registerLinkCreditRoutes(app: Express) {
  app.get("/api/link-credits", isAuthenticated, async (req: any, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      res.json(await linkCreditStateFor(req.user));
    } catch (err) {
      console.error("[link-credits] state error:", (err as Error)?.message ?? err);
      res.status(500).json({ error: "Couldn't load your link credits just now." });
    }
  });

  app.get("/api/link-credits/packs", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ packs: await linkPacksForSale() });
  });

  app.post("/api/link-credits/order", isAuthenticated, requireOrgPermission("billing.manage"), async (req: any, res) => {
    try {
      const user: User = req.user;
      if (!isRazorpayConfigured()) {
        console.error("Razorpay credentials not set (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
        return res.status(503).json({ error: "Payments aren't switched on yet. Please try again later." });
      }
      // India only (₹ on the domestic Razorpay account). A workspace outside India isn't charged for links at all.
      if (!(await isMeteredWorkspace(user))) {
        return res.status(409).json({ code: "NOT_METERED", error: "Your workspace doesn't need link credits." });
      }
      const made = await createCreditPackOrder(user, req.body?.packId, (a) => createRazorpayOrder(a) as any);
      if (!made.ok) return res.status(made.status).json({ code: made.code, error: made.error });
      res.json({
        keyId: getRazorpayKeyId(),
        orderId: made.order.id,
        amount: made.order.amount, // paise
        currency: made.order.currency,
        name: "DealInSec",
        description: `${describePack(made.pack)}. One-time, no renewal.`,
        prefill: {
          name: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
          email: user.email || undefined,
          contact: user.phone || undefined,
        },
      });
    } catch (error: any) {
      // The provider's own description goes to the log only: it can name keys, modes and amounts.
      const why = error?.error?.description || error?.description || error?.message || "Unknown error";
      console.error("Razorpay order creation error:", why);
      res.status(500).json({ error: "The payment couldn't start. Try again in a moment, or email support@dealinsec.com." });
    }
  });

  // The fast path; the webhook grants the same payment if this can't (both claim an order once).
  app.post("/api/payments/razorpay/verify", isAuthenticated, async (req: any, res) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: "Missing payment verification fields" });
      }
      const outcome = await confirmCheckout(
        { userId: req.user.id, orderId: String(razorpay_order_id), paymentId: String(razorpay_payment_id), signature: String(razorpay_signature) },
        { store: paymentOrderStore, fx: paymentEffects, verifySignature: verifyPaymentSignature, fetchPayment: fetchRazorpayPayment, capturePayment: captureRazorpayPayment },
      );
      const pending = { success: false, pending: true, message: "Your payment is being confirmed. Your credits are added automatically within a few minutes." };
      switch (outcome.kind) {
        case "not_found": return res.status(404).json({ error: "Order not found" });
        case "forbidden": return res.status(403).json({ error: "Order does not belong to you" });
        case "already_processed": return res.json({ success: true, alreadyProcessed: true });
        case "refunded": return res.status(409).json({ error: "This payment was refunded" });
        case "bad_signature": return res.status(400).json({ error: "Signature verification failed" });
        case "pending": return res.status(202).json(pending);
        case "needs_review": return res.status(409).json({
          code: "PAYMENT_NEEDS_REVIEW",
          error: `We couldn't add these credits automatically (${outcome.reason.replace(/_/g, " ")}). Nothing more will be charged; email support@dealinsec.com and we'll sort it out or refund it.`,
        });
        case "granted":
          sendPurchaseReceipt(outcome.order, String(razorpay_payment_id), outcome.result).catch((e) => console.error("receipt email failed:", e));
          return res.json({ success: true });
      }
    } catch (error) {
      console.error("Razorpay verify error:", (error as Error)?.message ?? error);
      res.status(500).json({ error: "Failed to verify payment" });
    }
  });

  // The HMAC is over the exact bytes Razorpay sent (req.rawBody, kept by express.json's verify in server/index.ts).
  // Subscribe to: payment.captured (or order.paid), payment.failed, refund.processed and payment.refunded.
  app.post("/api/payments/razorpay/webhook", async (req: any, res) => {
    const parsed = parseWebhook(req.rawBody, req.headers["x-razorpay-signature"], verifyWebhookSignature);
    if (!parsed.ok) return res.status(parsed.status).json({ error: parsed.error });
    try {
      const outcome = await handleWebhookEvent(parsed.event, paymentOrderStore, paymentEffects);
      if (outcome.kind !== "ignored") console.log("Razorpay webhook:", parsed.event.event, outcome.kind);
      if (outcome.kind === "granted") sendPurchaseReceipt(outcome.order, outcome.paymentId, outcome.result).catch((e) => console.error("receipt email failed:", e));
      res.json({ received: true });
    } catch (error) {
      // 500 so Razorpay retries (a grant that couldn't deliver was reopened).
      console.error("Razorpay webhook error:", parsed.event.event, (error as Error)?.message ?? error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });
}
