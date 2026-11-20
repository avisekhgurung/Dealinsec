import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ArrowLeft,
  Check,
  Loader2,
  Shield,
  Lock,
  Sparkles,
  Crown,
  Rocket,
  Users,
  Globe,
} from "lucide-react";
import {
  hasActivePro,
  hasActiveDealBoost,
  hasActiveTrial,
  getTrialDaysLeft,
  getSubscriptionType,
} from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { BottomNav } from "@/components/bottom-nav";
import { queryClient } from "@/lib/queryClient";
import { PaymentResult } from "@/components/payment-result";
import { useRazorpayCheckout, type CheckoutPlan } from "@/hooks/use-razorpay-checkout";
import { PLAN_PRICE_DEFAULTS, formatRupees, usePlanCheckoutAvailable } from "@/hooks/use-plan-prices";
import { OUTBOUND_ALLOWANCE_DEFAULTS, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { TopUpPacks } from "@/components/credits/top-up";
import { CreditSpendExplainer, PlanAllowanceTable } from "@/components/pricing/allowance-table";
import { Zap } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";
import { trackEvent } from "@/lib/analytics";

const REDIRECT_KEY = "postPaymentRedirect";

/** Stands where a buy control would be when checkout isn't open for this
 *  account. Deliberately not a <Button>: a disabled button still reads as
 *  "something to buy, just not right now"; this reads as a statement. */
function CheckoutComingSoon({ testId }: { testId: string }) {
  return (
    <div
      className="w-full h-12 rounded-xl bg-muted/60 flex items-center justify-center gap-2 px-3 text-sm font-semibold text-muted-foreground text-center"
      data-testid={testId}
    >
      <Globe className="h-4 w-4 flex-shrink-0" />
      Paid plans aren't available in your country yet
    </div>
  );
}

export default function PricingPage() {
  useEffect(() => {
    trackEvent("pricing_viewed");
  }, []);
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { checkout, isLoading, activePlan } = useRazorpayCheckout();
  const [paymentStatus, setPaymentStatus] = useState<"success" | "error" | null>(null);
  const [paymentErrorReason, setPaymentErrorReason] = useState<string>("");
  const [redirectAfter, setRedirectAfter] = useState<string | null>(null);
  const [purchasedPlan, setPurchasedPlan] = useState<CheckoutPlan>("pro_monthly");

  // Live pricing — driven by server env vars (PRO_MONTHLY_PRICE etc.)
  // Defaults (₹999 Pro, ₹99 per extra seat) are shared with the other surfaces.
  const [proMonthlyPrice, setProMonthlyPrice] = useState<number>(PLAN_PRICE_DEFAULTS.proMonthlyPrice);
  const [agencyMonthlyPrice, setAgencyMonthlyPrice] = useState<number>(PLAN_PRICE_DEFAULTS.agencyMonthlyPrice);
  const [extraSeatPrice, setExtraSeatPrice] = useState<number>(PLAN_PRICE_DEFAULTS.extraSeatPrice);
  const [seatQty, setSeatQty] = useState<number>(1);
  useEffect(() => {
    fetch("/api/payments/config", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg?.proMonthlyPrice) setProMonthlyPrice(cfg.proMonthlyPrice);
        if (cfg?.agencyMonthlyPrice) setAgencyMonthlyPrice(cfg.agencyMonthlyPrice);
        if (cfg?.extraSeatPrice) setExtraSeatPrice(cfg.extraSeatPrice);
      })
      .catch(() => {});
  }, []);
  // Every plan order is created in rupees, so the price is quoted in rupees —
  // see formatRupees. The user's own deals follow their own currency; our
  // price is our price.
  const fmt = formatRupees;
  const { locale } = useLocale();
  // Paid checkout is India-only. Outside India the plans still show, with a
  // plain "not available yet" note where every buy control would be — never a
  // button that fails at Razorpay or quietly charges rupees. Always true for an
  // Indian account, so every `checkoutAvailable ? … : …` below renders exactly
  // what India saw before.
  const checkoutAvailable = usePlanCheckoutAvailable();

  const proActive = hasActivePro(user);
  const boostActive = hasActiveDealBoost(user);
  // Display only — a trialist still sees every buy button (that's the point
  // of the trial); what changes is the "current plan" framing. Deal Boost is
  // no longer sold; boostActive only labels a boost someone already bought.
  const trialActive = hasActiveTrial(user);
  const trialDaysLeft = getTrialDaysLeft(user);
  const subType = getSubscriptionType(user);
  const proExpiryLabel = user?.planExpiresAt
    ? new Date(user.planExpiresAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })
    : null;
  const boostExpiryLabel = user?.dealBoostExpiresAt
    ? new Date(user.dealBoostExpiresAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })
    : null;

  // On mount: persist ?redirect= param (used to hop back into the workflow
  // after an upgrade, e.g. /deals/12/contract)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get("redirect");
    if (redirectParam) {
      localStorage.setItem(REDIRECT_KEY, redirectParam);
    }
  }, []);

  const handlePurchase = (plan: CheckoutPlan) => {
    // No buy control renders when checkout is unavailable; this catches the
    // one path that doesn't go through a button (PaymentResult's retry).
    if (!checkoutAvailable) return;
    setPurchasedPlan(plan);
    checkout(plan, {
      onSuccess: () => {
        setPaymentStatus("success");
        toast({
          title: "Payment successful!",
          description:
            plan === "extra_seat"
              ? `${seatQty} extra seat${seatQty > 1 ? "s" : ""} added for 1 month.`
              : "DealInSec Pro is active — more searches, drafts and coworker tasks for 1 month.",
          variant: "success" as any,
        });
        const savedRedirect = localStorage.getItem(REDIRECT_KEY);
        if (savedRedirect) {
          setRedirectAfter(savedRedirect);
          localStorage.removeItem(REDIRECT_KEY);
        }
      },
      onPendingVerification: () => {
        toast({
          title: "Verification pending",
          description: "We've received your payment and are confirming it with Razorpay. Your plan will activate shortly; refresh in a moment.",
          variant: "destructive",
        });
      },
      onError: (message) => {
        setPaymentErrorReason(message);
        setPaymentStatus("error");
      },
    }, plan === "extra_seat" ? { qty: seatQty } : {});
  };

  // Sold in RESEARCHED LEADS (20 Nov 2026): the buyer should know how many client leads a month
  // buys, not how many "searches". The deal suite stays free on every plan, said once.
  const PRO_FEATURES = [
    `Up to ${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days — the reason to contact, sources and dates, a named decision maker where one is published`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyDrafts} personalised outreach drafts, for email, WhatsApp, LinkedIn, Instagram, X and Messenger — you approve and send`,
    "Unlimited saved leads and CSV export",
    "More coworker tasks for Nibo, Mika and Zee",
    "Up to 3 team members",
    "Deal to invoice stays free, on every plan",
  ];
  const AGENCY_FEATURES = [
    `Up to ${OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyDrafts} personalised outreach drafts`,
    "Up to 10 team members, with roles and permissions",
    "Separate ideal-client profiles per niche you serve",
    "Bulk lists and CSV export at agency volume",
  ];

  const successMessage =
    purchasedPlan === "extra_seat"
      ? "Extra seats added — invite people from Settings."
      : purchasedPlan === "agency_monthly"
      ? "DealInSec Agency is active: up to 200 researched leads, 200 drafts and 10 seats for 1 month."
      : purchasedPlan === "pro_monthly"
      ? "DealInSec Pro is active: up to 50 researched leads, 50 drafts and 3 seats for 1 month."
      : "DealInSec Pro is active for 1 year.";

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-50 px-4 py-3 flex items-center gap-3 lg:max-w-5xl lg:mx-auto lg:px-8 lg:py-5">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-xl lg:text-2xl font-semibold flex-1">Plan &amp; billing</h1>
        {/* Plan pill — Pro wears the brand pairing: emerald + gold crown */}
        {proActive ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
            <Crown className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{subType === "AGENCY_MONTHLY" ? "Agency" : "Pro"}</span>
          </div>
        ) : trialActive ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Pro trial</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-sm font-bold text-primary">Free plan</span>
          </div>
        )}
      </header>

      {/* Animated full-screen payment result overlay (success / failure) */}
      <PaymentResult
        state={paymentStatus}
        credits={1}
        successMessage={successMessage}
        chipLabel={
          purchasedPlan === "extra_seat" ? "Extra seats · 1 month"
          : purchasedPlan === "agency_monthly" ? "Agency · 1 month"
          : "Pro · 1 month"
        }
        errorReason={paymentErrorReason}
        continueLabel={redirectAfter ? "Continue where you left off" : undefined}
        onContinue={redirectAfter ? () => setLocation(redirectAfter) : undefined}
        onRetry={() => {
          setPaymentStatus(null);
          handlePurchase(purchasedPlan);
        }}
        onClose={() => setPaymentStatus(null)}
      />

      <main className="p-4 max-w-lg mx-auto space-y-4 animate-fade-in lg:max-w-5xl lg:px-8 lg:py-6 lg:space-y-6">

        {/* ── Current plan strip ── */}
        {proActive ? (
          <div className="rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 px-5 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                {subType === "AGENCY_MONTHLY" ? "DealInSec Agency · Monthly" : `DealInSec Pro · ${subType === "PRO_MONTHLY" ? "Monthly" : "Annual"}`}
              </p>
              {proExpiryLabel && (
                <p className="text-xs text-emerald-700/70 dark:text-emerald-400/70">
                  {checkoutAvailable
                    ? <>Valid until {proExpiryLabel} · renewing extends your term</>
                    : <>Valid until {proExpiryLabel}</>}
                </p>
              )}
            </div>
          </div>
        ) : trialActive ? (
          <div className="rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 px-5 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                Pro trial · {trialDaysLeft === 1 ? "last day" : `${trialDaysLeft} days left`}
              </p>
              <p className="text-xs text-emerald-700/70 dark:text-emerald-400/70">
                {checkoutAvailable
                  ? "Everything is unlocked. Upgrade below to keep the full workflow when your trial ends."
                  : "Everything is unlocked until your trial ends."}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/60 bg-card/50 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">
                  You're on the Free plan
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlySearches} AI client searches every {OUTBOUND_WINDOW_DAYS} days · Pro has more searches, drafts and coworker tasks
                </p>
              </div>
              {boostActive && boostExpiryLabel && (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                  <Rocket className="w-3 h-3" /> Boost until {boostExpiryLabel}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Outside India: say plainly why there is nothing to buy ── */}
        {!checkoutAvailable && (
          <div
            className="rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4 flex items-start gap-3"
            data-testid="notice-international-checkout"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Globe className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm">Paid plans aren't available in your country yet</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Plans can only be bought from India for now, so the prices below are in rupees and are
                what customers in India pay. Checkout for your country isn't open yet, so there is
                nothing to pay here.
                {/* Same precedence as the plan strip above. */}
                {proActive
                  ? ""
                  : trialActive
                  ? " Your Pro trial keeps everything unlocked until it ends."
                  : " The Free plan keeps working in the meantime."}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Based in India and seeing this?{" "}
                <a href="mailto:support@dealinsec.com" className="font-semibold text-primary hover:underline">
                  Email support@dealinsec.com
                </a>
              </p>
            </div>
          </div>
        )}

        {/* ── The plans: Free (a true sample), Pro, Agency — sold in researched leads ── */}
        <div className="grid md:grid-cols-3 gap-4 lg:gap-5 items-stretch max-w-5xl mx-auto w-full">

          {/* Free */}
          <Card className="glass-card relative overflow-hidden flex flex-col p-5 lg:p-6">
            <p className="text-[11px] uppercase tracking-[0.1em] font-bold text-muted-foreground mb-1">Free</p>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="text-4xl font-black text-foreground leading-none">{fmt(0)}</span>
              <span className="text-sm text-muted-foreground font-medium">/ forever</span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Try DealInSec. See the quality.</p>
            <ul className="space-y-2.5 mb-6 flex-1">
              {[
                `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlySearches} client search every ${OUTBOUND_WINDOW_DAYS} days, up to ${OUTBOUND_ALLOWANCE_DEFAULTS.free.maxCompanies} companies found`,
                `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyProspects} researched prospects — with the evidence and sources shown`,
                `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyDrafts} personalised outreach drafts, which you approve and send yourself`,
                "Local businesses in your city, from Google Maps",
                "Deal to invoice free with no monthly cap: quotations, e-signed agreements, invoices",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center mt-px">
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                  </div>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {!proActive && !trialActive && (
              <div className="rounded-lg bg-muted/60 text-center py-2.5 text-sm font-semibold text-muted-foreground">
                Your current plan
              </div>
            )}
          </Card>

          {/* Pro Monthly — recommended. Emerald + gold, the logo's own pairing */}
          <Card className="glass-card border-emerald-400/40 dark:border-emerald-500/30 relative overflow-hidden flex flex-col shadow-xl shadow-emerald-500/[0.1]">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[0.08] via-transparent to-teal-500/[0.06] pointer-events-none" />
            <div className="relative bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-1.5 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" /> Recommended
              </span>
            </div>
            <div className="relative p-5 lg:p-6 flex flex-col flex-1">
              <p className="text-[11px] uppercase tracking-[0.1em] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                DealInSec Pro
              </p>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-black text-foreground leading-none">{fmt(proMonthlyPrice)}</span>
                <span className="text-sm text-muted-foreground font-medium">/ month</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Keep a steady flow of client leads. No tax added on top; paid monthly, never auto-renewed.
              </p>
              <ul className="space-y-2.5 mb-6 flex-1">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center mt-px">
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                    </div>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {checkoutAvailable ? (
                <Button
                  className="w-full text-white h-12 text-base font-bold rounded-xl shadow-lg shadow-emerald-500/30 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                  onClick={() => handlePurchase("pro_monthly")}
                  disabled={isLoading}
                  data-testid="button-buy-pro-monthly"
                >
                  {isLoading && activePlan === "pro_monthly" ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      Opening checkout…
                    </>
                  ) : (
                    <>
                      <Crown className="h-5 w-5 mr-2 text-amber-300" />
                      {proActive ? `Extend 1 month — ${fmt(proMonthlyPrice)}` : `Go Pro — ${fmt(proMonthlyPrice)}/month`}
                    </>
                  )}
                </Button>
              ) : (
                <CheckoutComingSoon testId="coming-soon-pro-monthly" />
              )}
            </div>
          </Card>

          {/* Agency — for teams that need more client opportunities */}
          <Card className="glass-card relative overflow-hidden flex flex-col p-5 lg:p-6">
            <p className="text-[11px] uppercase tracking-[0.1em] font-bold text-muted-foreground mb-1">DealInSec Agency</p>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="text-4xl font-black text-foreground leading-none">{fmt(agencyMonthlyPrice)}</span>
              <span className="text-sm text-muted-foreground font-medium">/ month</span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">For agencies that need more client opportunities. Paid monthly, never auto-renewed.</p>
            <ul className="space-y-2.5 mb-6 flex-1">
              {AGENCY_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center mt-px">
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                  </div>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {checkoutAvailable ? (
              <Button
                variant="outline"
                className="w-full h-12 text-base font-bold rounded-xl border-emerald-400/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                onClick={() => handlePurchase("agency_monthly")}
                disabled={isLoading}
                data-testid="button-buy-agency-monthly"
              >
                {isLoading && activePlan === "agency_monthly" ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Opening checkout…
                  </>
                ) : (
                  <>{subType === "AGENCY_MONTHLY" ? `Extend 1 month — ${fmt(agencyMonthlyPrice)}` : `Go Agency — ${fmt(agencyMonthlyPrice)}/month`}</>
                )}
              </Button>
            ) : (
              <CheckoutComingSoon testId="coming-soon-agency-monthly" />
            )}
          </Card>

        </div>

        {/* ── Extra seats (Deal Boost is retired — no card for it) ── */}
        <Card id="seats" className="glass-card border-primary/20 relative overflow-hidden scroll-mt-24">
          <div className="relative p-4 lg:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm lg:text-base">
                Extra seats — {fmt(extraSeatPrice)}
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-primary">per seat / month</span>
              </p>
              <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
                Only if someone else needs their own login — say your CA or a collaborator. Pro includes 3 and Agency 10; extra seats renew together as one pack.
              </p>
            </div>
            {checkoutAvailable ? (
              <div className="flex items-center gap-2 flex-shrink-0">
                <select
                  value={seatQty}
                  onChange={(e) => setSeatQty(parseInt(e.target.value, 10))}
                  className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-semibold"
                  data-testid="select-seat-qty"
                >
                  {[1, 2, 3, 4, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>{n} seat{n > 1 ? "s" : ""}</option>
                  ))}
                </select>
                <Button
                  variant="outline"
                  className="h-11 rounded-xl font-semibold border-primary/40 text-primary"
                  onClick={() => handlePurchase("extra_seat")}
                  disabled={isLoading}
                  data-testid="button-buy-seats"
                >
                  {isLoading && activePlan === "extra_seat" ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Buy — {fmt(extraSeatPrice * seatQty)}
                </Button>
              </div>
            ) : (
              <div className="flex-shrink-0 sm:w-64">
                <CheckoutComingSoon testId="coming-soon-seats" />
              </div>
            )}
          </div>
        </Card>

        {/* ── top-up packs: when a month runs short, add searches or drafts without changing the plan ── */}
        <Card id="boosters" className="glass-card border-amber-300/50 dark:border-amber-700/40 relative overflow-hidden scroll-mt-24">
          <div className="relative p-4 lg:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm lg:text-base">top-up packs: ran out before the month did?</p>
                <p className="text-xs lg:text-sm text-muted-foreground mt-0.5">
                  One-time packs of extra Client Radar searches or AI outreach drafts, on Free or Pro. They are spent only after your plan&apos;s own allowance, never renew, and stay yours if the plan ends. Only searching or drafting ever pauses: leads, replies and the whole deal-to-invoice flow keep working.
                </p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/60 p-3.5 space-y-2">
                <p className="text-sm font-semibold">Extra Client Radar searches</p>
                <TopUpPacks kind="search" />
              </div>
              <div className="rounded-xl border border-border/60 p-3.5 space-y-2">
                <p className="text-sm font-semibold">Extra AI outreach drafts</p>
                <TopUpPacks kind="draft" />
              </div>
            </div>
          </div>
        </Card>

        {/* ── The full allowance table and what-spends-what, matching the numbers the server enforces ── */}
        <PlanAllowanceTable />
        <CreditSpendExplainer />

        {/* ── How the free plan works ── */}
        <div className="glass-card rounded-2xl border-0 p-5 space-y-3">
          <h3 className="text-sm font-semibold">How it works</h3>
          <div className="space-y-3">
            {[
              { step: "1", title: "Describe who you want", desc: "The clients you're after, and where — any country or your own city" },
              { step: "2", title: "AI researches with evidence", desc: "Each company's own website, dated reasons to reach out, a score" },
              { step: "3", title: "Approve and send outreach", desc: "Drafted from the facts; you approve the exact text and send it" },
              {
                step: "4",
                title: "Track replies and follow-ups",
                desc: "Leads, next steps and follow-up tasks on one record",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                  {step}
                </div>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/50">
            Every new account starts on the free plan, no card. Deals, quotations, agreements, invoices and payment tracking are free on every plan. Upgrade to Pro when you need more searches, drafts and coworker tasks, or add a top-up pack for one month that runs short.
          </p>
        </div>

        {/* Trust signals row — every item describes paying, which isn't open
            outside India yet, so it only shows where checkout is. */}
        {checkoutAvailable && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3 h-3 text-emerald-500" /> 7-day refund
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-500" /> One-time payment · no auto-debit
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="w-3 h-3 text-emerald-500" /> UPI · Cards · NetBanking via Razorpay
            </span>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
