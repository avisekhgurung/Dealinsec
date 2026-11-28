/**
 * Razorpay Checkout for link credits: load the script → create the order on our server → open Checkout → verify on our
 * server. The server grants credits only after Razorpay's own record of the payment matches the order
 * (server/billing/link-routes.ts); if our verify call can't confirm it yet, the webhook adds them a moment later.
 */
import { useCallback, useState } from "react";
import { trackEvent } from "@/lib/analytics";

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export type PaymentErrorKind = "start" | "declined" | "review";

export interface CheckoutCallbacks {
  onSuccess?: () => void;
  /** `kind`: start = checkout never opened, nothing charged; declined = the bank or app refused it; review = money
   *  received but not applied automatically (never offer paying again). */
  onError?: (message: string, kind: PaymentErrorKind) => void;
  /** Paid, but our verify call couldn't confirm it yet: the webhook adds the credits within minutes. */
  onPending?: () => void;
  onDismiss?: () => void;
}

export function useLinkCreditCheckout() {
  const [busyPack, setBusyPack] = useState<number | null>(null);

  const buy = useCallback(async (pack: { id: number; units: number; priceRupees: number }, cbs: CheckoutCallbacks = {}) => {
    setBusyPack(pack.id);
    try {
      if (!(await loadRazorpayScript()) || !window.Razorpay) throw new Error("Couldn't load the payment page. Check your internet and try again.");
      const res = await fetch("/api/link-credits/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ packId: pack.id }),
      });
      const order = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(order.error || "The payment couldn't start. Please try again.");

      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description,
        image: "/icon-192.png",
        prefill: order.prefill,
        theme: { color: "#0E8C5A" },
        handler: async (response: any) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verified = await verifyRes.json().catch(() => ({}));
            if (verifyRes.status === 409) {
              trackEvent("payment_failed", { item: "link_credits", stage: "review" });
              cbs.onError?.(verified.error || "We couldn't add these credits automatically. Email support@dealinsec.com and we'll sort it out.", "review");
              return;
            }
            if (!verifyRes.ok || verified.success !== true) {
              cbs.onPending?.();
              return;
            }
            trackEvent("purchase", { currency: "INR", value: pack.priceRupees, item: "link_credits", units: pack.units });
            cbs.onSuccess?.();
          } catch {
            cbs.onPending?.();
          } finally {
            setBusyPack(null);
          }
        },
        modal: {
          ondismiss: () => {
            setBusyPack(null);
            cbs.onDismiss?.();
          },
        },
      });
      rzp.on("payment.failed", (resp: any) => {
        setBusyPack(null);
        trackEvent("payment_failed", { item: "link_credits", stage: "gateway" });
        cbs.onError?.(resp?.error?.description || "The payment didn't go through. No money was taken.", "declined");
      });
      trackEvent("begin_checkout", { currency: "INR", value: pack.priceRupees, item: "link_credits", units: pack.units });
      rzp.open();
    } catch (e) {
      setBusyPack(null);
      cbs.onError?.((e as Error)?.message || "The payment couldn't start. Please try again.", "start");
    }
  }, []);

  return { buy, busyPack };
}
