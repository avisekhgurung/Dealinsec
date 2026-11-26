/**
 * Shared Razorpay Checkout flow: load script → create order → open Checkout →
 * verify on our server → invalidate user/credit queries.
 *
 * Used by the pricing page and the UpgradeModal. One-time payments only
 * (starter_monthly, pro_monthly, agency_monthly, extra_seat, credit_pack — non-auto-renewing terms).
 */
import { useState, useCallback } from "react";
import { queryClient } from "@/lib/queryClient";
import { trackEvent } from "@/lib/analytics";
import { fromMinor } from "@shared/schema-values";
import { refreshCreditViews } from "@/lib/credit-keys";

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

// Lazily inject the Razorpay Checkout script once.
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

/** What can be bought: Starter, Pro and Agency (monthly), extra seats for Pro and Agency, and search / AI-draft credit packs (extra body: { packId }). Annual and Deal Boost are no longer sold. */
export type CheckoutPlan = "starter_monthly" | "pro_monthly" | "agency_monthly" | "extra_seat" | "credit_pack";

export type PaymentErrorKind = "start" | "declined" | "review";

export interface CheckoutCallbacks {
  onSuccess?: () => void;
  /**
   * Message is user-presentable. `kind` says what happened to the money:
   *   start   checkout never opened, nothing was charged
   *   declined  the gateway refused it
   *   review  the payment was received but couldn't be applied: never offer paying again
   */
  onError?: (message: string, kind: PaymentErrorKind) => void;
  /** Payment captured but our verify call failed — grant lands via webhook. */
  onPendingVerification?: () => void;
  /** User closed the Razorpay modal without paying. */
  onDismiss?: () => void;
}

export function useRazorpayCheckout() {
  const [isLoading, setIsLoading] = useState(false);
  const [activePlan, setActivePlan] = useState<CheckoutPlan | null>(null);

  const checkout = useCallback(async (plan: CheckoutPlan, cbs: CheckoutCallbacks = {}, extraBody: Record<string, unknown> = {}) => {
    setActivePlan(plan);
    setIsLoading(true);
    try {
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        throw new Error("Could not load payment gateway. Check your connection and retry.");
      }

      const res = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, ...extraBody }),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || error.error || "Failed to initiate payment");
      }
      const order = await res.json();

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
            // The server grants only after Razorpay's own record matches the order. 409: it couldn't apply this
            // payment automatically (a person will sort it out); 202 / success:false: still being confirmed (the
            // webhook will grant it). Neither is a purchase yet.
            if (verifyRes.status === 409) {
              trackEvent("payment_failed", { plan, stage: "review" });
              cbs.onError?.(verified.error || "We couldn't apply this payment automatically. Email support@dealinsec.com and we'll sort it out.", "review");
              return;
            }
            if (!verifyRes.ok || verified.success !== true) throw new Error("Verification pending");

            // GA4 ecommerce purchase — key conversion event. The order states
            // its own currency and amount in its minor units; reading both from
            // it (rather than assuming INR and /100) keeps the event right if
            // the order currency ever changes. Today it is always INR.
            const orderCurrency = order.currency || "INR";
            trackEvent("subscription_started", { plan });
            trackEvent("purchase", {
              currency: orderCurrency,
              value: fromMinor(order.amount, orderCurrency),
              item: plan,
            });

            await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
            await queryClient.invalidateQueries({ queryKey: ["/api/credits/balance"] });
            await refreshCreditViews();
            cbs.onSuccess?.();
          } catch {
            cbs.onPendingVerification?.();
          } finally {
            setIsLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsLoading(false);
            cbs.onDismiss?.();
          },
        },
      });

      rzp.on("payment.failed", (resp: any) => {
        setIsLoading(false);
        trackEvent("payment_failed", { plan, stage: "gateway" });
        cbs.onError?.(
          resp?.error?.description ||
            "Your payment couldn't be processed. No money was deducted — please try again.",
          "declined",
        );
      });

      trackEvent("checkout_started", { plan });
      rzp.open();
    } catch (error: any) {
      setIsLoading(false);
      // Failed before the gateway ever opened (order creation, script load) —
      // distinct stage from a gateway-reported decline above.
      trackEvent("payment_failed", { plan, stage: "init" });
      cbs.onError?.(error.message || "Could not start the payment. Please try again.", "start");
    }
  }, []);

  return { checkout, isLoading, activePlan };
}
