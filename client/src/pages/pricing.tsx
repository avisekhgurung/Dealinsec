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
import { hasActivePro, hasActiveStarter, hasActiveDealBoost, hasActiveTrial, getTrialDaysLeft, getSubscriptionType } from "@shared/schema-values";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { memberCan } from "@shared/permissions";
import { BottomNav } from "@/components/bottom-nav";
import { queryClient } from "@/lib/queryClient";
import { PaymentResult } from "@/components/payment-result";
import { useRazorpayCheckout, type CheckoutPlan, type PaymentErrorKind } from "@/hooks/use-razorpay-checkout";
import { PLAN_PRICE_DEFAULTS, formatRupees, usePlanCheckoutAvailable } from "@/hooks/use-plan-prices";
import { OUTBOUND_ALLOWANCE_DEFAULTS, OUTBOUND_WINDOW_DAYS, STARTER_SAVED_LEADS } from "@shared/outbound-plans";
import { TopUpPacks } from "@/components/credits/top-up";
import { CreditSpendExplainer, PlanAllowanceTable } from "@/components/pricing/allowance-table";
import { Zap } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";
import { trackEvent } from "@/lib/analytics";
import { perLeadRupees } from "@shared/first-run";

const REDIRECT_KEY = "postPaymentRedirect";

/** Stands where a buy control would be when checkout isn't open for this
 *  account. Deliberately not a <Button>: a disabled button still reads as
 *  "something to buy, just not right now"; this reads as a statement. */
function CheckoutComingSoon({ testId, askOwner }: { testId: string; askOwner?: boolean }) {
  return (
    <div
      className="w-full h-12 rounded-xl bg-muted/60 flex items-center justify-center gap-2 px-3 text-sm font-semibold text-muted-foreground text-center"
      data-testid={testId}
    >
      {askOwner ? <>Your workspace owner manages the plan</> : <><Globe className="h-4 w-4 flex-shrink-0" />Paid plans aren't available in your country yet</>}
    </div>
  );
}

/** "Your plan" marker on the card this account is on. */
function YourPlanBadge() {
  return (
    <span className="absolute right-4 top-4 z-10 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300" data-testid="plan-yours">
      Your plan
    </span>
  );
}

function PlanHead({ name, price, per, note, perLead, accent }: { name: string; price: string; per: string; note: string; perLead?: string | null; accent?: boolean }) {
  return (
    <div className="mb-5">
      <p className={`mb-2 text-[11px] font-bold uppercase tracking-[0.1em] ${accent ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>{name}</p>
      <div className="flex items-baseline gap-1">
        <span className="text-4xl font-black leading-none tracking-tight text-foreground lg:text-5xl">{price}</span>
        <span className="text-sm font-medium text-muted-foreground">{per}</span>
      </div>
      {perLead && <p className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">{perLead}</p>}
      <p className="mt-3 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="mb-6 flex-1 space-y-2.5">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-sm">
          <span className="mt-px flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/15">
            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
          </span>
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PricingPage() {
  useEffect(() => {
    trackEvent("pricing_viewed");
  }, []);
  const { user: account } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { checkout, isLoading, activePlan } = useRazorpayCheckout();
  const [paymentStatus, setPaymentStatus] = useState<"success" | "error" | null>(null);
  const [paymentErrorReason, setPaymentErrorReason] = useState<string>("");
  const [paymentErrorKind, setPaymentErrorKind] = useState<PaymentErrorKind>("declined");
  const [redirectAfter, setRedirectAfter] = useState<string | null>(null);
  const [purchasedPlan, setPurchasedPlan] = useState<CheckoutPlan>("pro_monthly");

  // Live pricing — driven by server env vars (PRO_MONTHLY_PRICE etc.)
  // Defaults (₹999 Pro, ₹99 per extra seat) are shared with the other surfaces.
  const [proMonthlyPrice, setProMonthlyPrice] = useState<number>(PLAN_PRICE_DEFAULTS.proMonthlyPrice);
  const [starterMonthlyPrice, setStarterMonthlyPrice] = useState<number>(PLAN_PRICE_DEFAULTS.starterMonthlyPrice);
  const [agencyMonthlyPrice, setAgencyMonthlyPrice] = useState<number>(PLAN_PRICE_DEFAULTS.agencyMonthlyPrice);
  const [extraSeatPrice, setExtraSeatPrice] = useState<number>(PLAN_PRICE_DEFAULTS.extraSeatPrice);
  const [seatQty, setSeatQty] = useState<number>(1);
  useEffect(() => {
    fetch("/api/payments/config", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg?.proMonthlyPrice) setProMonthlyPrice(cfg.proMonthlyPrice);
        if (cfg?.starterMonthlyPrice) setStarterMonthlyPrice(cfg.starterMonthlyPrice);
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
  // Only the owner buys (billing.manage): a teammate sees the workspace's plan and who to ask, never a button the server refuses.
  const canBuy = !account || memberCan(account as any, "billing.manage");
  const org = useQuery<{ ownerPlan?: string | null; ownerPlanExpiresAt?: string | null; ownerTrialEndsAt?: string | null }>({ queryKey: ["/api/org"], enabled: !canBuy });
  const user = account && !canBuy
    ? { ...account, plan: org.data?.ownerPlan ?? null, planTerm: "monthly", planExpiresAt: (org.data?.ownerPlanExpiresAt ?? null) as any, trialEndsAt: (org.data?.ownerTrialEndsAt ?? null) as any }
    : account;
  const checkoutAvailable = usePlanCheckoutAvailable() && canBuy;

  const proActive = hasActivePro(user);
  const starterActive = hasActiveStarter(user);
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
              : plan === "starter_monthly"
              ? `DealInSec Starter is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyProspects} researched client leads for 1 month.`
              : plan === "agency_monthly"
              ? `DealInSec Agency is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyProspects} researched client leads for 1 month.`
              : `DealInSec Pro is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} researched client leads for 1 month.`,
          variant: "success" as any,
        });
        const savedRedirect = localStorage.getItem(REDIRECT_KEY);
        if (savedRedirect) {
          setRedirectAfter(savedRedirect);
          localStorage.removeItem(REDIRECT_KEY);
        }
      },
      onPendingVerification: () => {
        toast({ title: "Payment received", description: "We're confirming it with Razorpay. What you bought appears automatically within a few minutes; please don't pay again." });
        // The webhook grants it; look again a few times rather than asking the person to refresh.
        for (const ms of [4000, 12000, 30000]) setTimeout(() => void queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] }), ms);
      },
      onError: (message, kind) => {
        setPaymentErrorReason(message);
        setPaymentErrorKind(kind);
        setPaymentStatus("error");
      },
    }, plan === "extra_seat" ? { qty: seatQty } : {});
  };

  // Sold in RESEARCHED LEADS (20 Nov 2026): the buyer should know how many client leads a month
  // buys, not how many "searches". The deal suite stays free on every plan, said once.
  const STARTER_FEATURES = [
    `Up to ${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyDrafts} personalised outreach drafts`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlySearches} client searches`,
    `Up to ${STARTER_SAVED_LEADS} saved leads, with full CSV export`,
    "For one person",
  ];
  const PRO_FEATURES = [
    `Up to ${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days — the reason to contact, sources and dates, a named decision maker where one is published`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyDrafts} personalised outreach drafts, for email, WhatsApp, LinkedIn, Instagram, X and Messenger — you approve and send`,
    "Unlimited saved leads and CSV export",
    "More helper tasks for Nibo and Mika",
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
      : purchasedPlan === "starter_monthly"
      ? `DealInSec Starter is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyProspects} researched leads and ${OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyDrafts} drafts for 1 month.`
      : purchasedPlan === "agency_monthly"
      ? `DealInSec Agency is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyProspects} researched leads, ${OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyDrafts} drafts and 10 seats for 1 month.`
      : purchasedPlan === "pro_monthly"
      ? `DealInSec Pro is active: up to ${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} researched leads, ${OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyDrafts} drafts and 3 seats for 1 month.`
      : "DealInSec Pro is active for 1 year.";

  // Which card is the one this account is on (display only).
  const currentPlan: "starter" | "pro" | "agency" | null = subType === "AGENCY_MONTHLY" ? "agency" : proActive ? "pro" : starterActive && !trialActive ? "starter" : null;
  const paidActive = proActive || currentPlan === "starter";
  const starterPerLead = perLeadRupees(starterMonthlyPrice, OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyProspects);
  const proPerLead = perLeadRupees(proMonthlyPrice, OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects);
  const agencyPerLead = perLeadRupees(agencyMonthlyPrice, OUTBOUND_ALLOWANCE_DEFAULTS.agency.monthlyProspects);
  const freeFeatures = [
    `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlySearches} client search every ${OUTBOUND_WINDOW_DAYS} days, up to ${OUTBOUND_ALLOWANCE_DEFAULTS.free.maxCompanies} companies found`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyProspects} researched prospects — with the evidence and sources shown`,
    `${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyDrafts} personalised outreach drafts, which you approve and send yourself`,
    "Local businesses in your city, from Google Maps",
    "Deal to invoice free with no monthly cap: quotations, e-signed agreements, invoices",
  ];

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-50 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="flex items-center gap-3 px-4 py-3 lg:mx-auto lg:max-w-6xl lg:px-8 lg:py-5">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="lg:hidden" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25 sm:flex" aria-hidden><Crown className="h-5 w-5 text-amber-200" /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight lg:text-2xl">Plan &amp; billing</h1>
            <p className="hidden text-sm text-muted-foreground lg:block">Plans are sold in researched client leads. Deal to invoice is free on every plan.</p>
          </div>
          {/* Plan pill: paid plans wear the brand pairing, emerald and a gold crown */}
          {paidActive ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-amber-950 shadow-sm shadow-amber-500/30">
              <Crown className="h-3.5 w-3.5" />
              <span className="text-sm font-bold">{currentPlan === "agency" ? "Agency" : currentPlan === "starter" ? "Starter" : "Pro"}</span>
            </div>
          ) : trialActive ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 dark:border-emerald-800 dark:bg-emerald-950/40">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Pro trial</span>
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-sm font-bold text-muted-foreground">Free plan</span>
            </div>
          )}
        </div>
      </header>

      {/* Animated full-screen payment result overlay (success / failure) */}
      <PaymentResult
        state={paymentStatus}
        credits={1}
        successMessage={successMessage}
        chipLabel={
          purchasedPlan === "extra_seat" ? "Extra seats · 1 month"
          : purchasedPlan === "starter_monthly" ? "Starter · 1 month"
          : purchasedPlan === "agency_monthly" ? "Agency · 1 month"
          : "Pro · 1 month"
        }
        errorReason={paymentErrorReason}
        errorKind={paymentErrorKind}
        continueLabel={redirectAfter ? "Continue where you left off" : undefined}
        onContinue={redirectAfter ? () => setLocation(redirectAfter) : undefined}
        onRetry={() => {
          setPaymentStatus(null);
          handlePurchase(purchasedPlan);
        }}
        onClose={() => setPaymentStatus(null)}
      />

      <main className="mx-auto max-w-lg space-y-5 p-4 animate-fade-in lg:max-w-6xl lg:space-y-8 lg:px-8 lg:py-8">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden rounded-3xl border bg-card px-5 py-6 text-center shadow-sm sm:px-8 lg:py-8" data-testid="pricing-hero">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.14),transparent_60%)]" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />Researched client leads, every month
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Pay for clients to talk to, not for software</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              Every lead comes with the reason to contact them now, the sources and dates behind it, and a message drafted for you to approve.
              Quotations, agreements and invoices are free on every plan.
            </p>
            {checkoutAvailable && (
              <ul className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-muted-foreground" data-testid="pricing-trust">
                <li className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1"><Shield className="h-3.5 w-3.5 text-emerald-500" aria-hidden />7-day refund</li>
                <li className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1"><Lock className="h-3.5 w-3.5 text-emerald-500" aria-hidden />One-time payment · no auto-debit</li>
                <li className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1"><Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden />UPI · Cards · NetBanking via Razorpay</li>
              </ul>
            )}
          </div>
        </section>

        {/* ── Current plan strip ── */}
        {paidActive ? (
          <div className="relative flex items-center gap-3.5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 px-5 py-4 text-white shadow-lg shadow-emerald-700/20">
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10" />
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <Crown className="h-5 w-5 text-amber-300" />
            </div>
            <div className="relative flex-1">
              <p className="text-sm font-bold">
                {currentPlan === "agency" ? "DealInSec Agency · Monthly" : currentPlan === "starter" ? "DealInSec Starter · Monthly" : `DealInSec Pro · ${subType === "PRO_MONTHLY" ? "Monthly" : "Annual"}`}
              </p>
              {proExpiryLabel && (
                <p className="text-xs text-emerald-50/85">
                  {checkoutAvailable
                    ? <>Valid until {proExpiryLabel} · renewing extends your term{currentPlan !== "agency" ? "; if you move up, the time left carries over at its value" : ""}</>
                    : <>Valid until {proExpiryLabel}</>}
                </p>
              )}
            </div>
          </div>
        ) : trialActive ? (
          <div className="flex items-center gap-3.5 rounded-3xl border border-emerald-200/60 bg-emerald-50/50 px-5 py-4 dark:border-emerald-800/40 dark:bg-emerald-950/20">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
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
          <div className="flex items-center justify-between gap-3 rounded-3xl border bg-card px-5 py-4 shadow-sm" data-testid="pricing-free-strip">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold">You're on the Free plan</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyProspects} researched leads to try DealInSec · Starter gives you up to {OUTBOUND_ALLOWANCE_DEFAULTS.starter.monthlyProspects} and Pro {OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} every {OUTBOUND_WINDOW_DAYS} days
                </p>
              </div>
            </div>
            {boostActive && boostExpiryLabel && (
              <span className="flex flex-shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <Rocket className="h-3 w-3" /> Boost until {boostExpiryLabel}
              </span>
            )}
          </div>
        )}

        {/* ── Outside India: say plainly why there is nothing to buy ── */}
        {!checkoutAvailable && (
          <div
            className="flex items-start gap-3 rounded-3xl border border-primary/20 bg-primary/5 px-5 py-4"
            data-testid="notice-international-checkout"
          >
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">Paid plans aren't available in your country yet</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Plans can only be bought from India for now, so the prices below are in rupees and are
                what customers in India pay. Checkout for your country isn't open yet, so there is
                nothing to pay here.
                {/* Same precedence as the plan strip above. */}
                {paidActive
                  ? ""
                  : trialActive
                  ? " Your Pro trial keeps everything unlocked until it ends."
                  : " The Free plan keeps working in the meantime."}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Based in India and seeing this?{" "}
                <a href="mailto:support@dealinsec.com" className="font-semibold text-primary hover:underline">
                  Email support@dealinsec.com
                </a>
              </p>
            </div>
          </div>
        )}

        {/* ── The plans: Free (a true sample), Starter, Pro, Agency — sold in researched leads ── */}
        <div className="mx-auto grid w-full max-w-6xl items-stretch gap-4 pt-3 md:grid-cols-2 md:gap-y-8 xl:grid-cols-4" data-testid="pricing-plans">

          {/* Free */}
          <Card className="relative flex flex-col rounded-3xl border bg-card p-6 shadow-sm lg:p-7" data-testid="plan-free">
            <PlanHead name="Free" price={fmt(0)} per="/ forever" note="Try DealInSec. See the quality." />
            <FeatureList items={freeFeatures} />
            {!paidActive && !trialActive && (
              <div className="rounded-xl bg-muted/60 py-3 text-center text-sm font-semibold text-muted-foreground">
                Your current plan
              </div>
            )}
          </Card>

          {/* Starter: one person, the smallest paid step. Not sold to a workspace already on Pro or Agency. */}
          <Card className="relative flex flex-col rounded-3xl border bg-card p-6 shadow-sm lg:p-7" data-testid="plan-starter">
            {currentPlan === "starter" && <YourPlanBadge />}
            <PlanHead
              name="DealInSec Starter"
              price={fmt(starterMonthlyPrice)}
              per="/ month"
              perLead={starterPerLead ? `about ${fmt(starterPerLead)} per researched lead` : null}
              note="For one person starting out. Paid monthly, never auto-renewed."
            />
            <FeatureList items={STARTER_FEATURES} />
            {proActive ? (
              <div className="rounded-xl bg-muted/60 py-3 text-center text-sm font-semibold text-muted-foreground">Included in your plan</div>
            ) : checkoutAvailable ? (
              <Button
                variant="outline"
                className="h-12 w-full rounded-xl border-emerald-400/60 text-base font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                onClick={() => handlePurchase("starter_monthly")}
                disabled={isLoading}
                data-testid="button-buy-starter-monthly"
              >
                {isLoading && activePlan === "starter_monthly" ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Opening checkout…
                  </>
                ) : (
                  <>{currentPlan === "starter" ? `Extend 1 month — ${fmt(starterMonthlyPrice)}` : `Get Starter — ${fmt(starterMonthlyPrice)}/month`}</>
                )}
              </Button>
            ) : (
              <CheckoutComingSoon testId="coming-soon-starter-monthly" askOwner={!canBuy} />
            )}
          </Card>

          {/* Pro Monthly — recommended, and first on a phone so it is seen without scrolling past Free. Emerald + gold, the logo's own pairing */}
          <Card className="relative order-first flex flex-col rounded-3xl border-2 border-emerald-500/70 bg-card shadow-2xl shadow-emerald-600/15 md:order-none xl:-my-3" data-testid="plan-pro">
            <span className="absolute -top-3.5 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md shadow-emerald-600/30">
              <Sparkles className="h-3 w-3 text-amber-300" /> Recommended
            </span>
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-500/[0.09] via-transparent to-teal-500/[0.06]" />
            <div className="relative flex flex-1 flex-col p-6 pt-8 lg:p-7 lg:pt-9">
              {currentPlan === "pro" && <YourPlanBadge />}
              <PlanHead
                name="DealInSec Pro"
                accent
                price={fmt(proMonthlyPrice)}
                per="/ month"
                perLead={proPerLead ? `about ${fmt(proPerLead)} per researched lead` : null}
                note="Keep a steady flow of client leads. No tax added on top; paid monthly, never auto-renewed."
              />
              <FeatureList items={PRO_FEATURES} />
              {currentPlan === "agency" ? (
                <div className="rounded-xl bg-muted/60 py-3 text-center text-sm font-semibold text-muted-foreground">Included in your plan</div>
              ) : checkoutAvailable ? (
                <Button
                  className="gradient-btn dis-cta-shine relative h-12 w-full overflow-hidden rounded-xl text-base font-bold text-white shadow-lg shadow-emerald-500/30"
                  onClick={() => handlePurchase("pro_monthly")}
                  disabled={isLoading}
                  data-testid="button-buy-pro-monthly"
                >
                  {isLoading && activePlan === "pro_monthly" ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Opening checkout…
                    </>
                  ) : (
                    <>
                      <Crown className="mr-2 h-5 w-5 text-amber-300" />
                      {proActive ? `Extend 1 month — ${fmt(proMonthlyPrice)}` : `Go Pro — ${fmt(proMonthlyPrice)}/month`}
                    </>
                  )}
                </Button>
              ) : (
                <CheckoutComingSoon testId="coming-soon-pro-monthly" askOwner={!canBuy} />
              )}
            </div>
          </Card>

          {/* Agency — for teams that need more client opportunities */}
          <Card className="relative flex flex-col rounded-3xl border bg-card p-6 shadow-sm lg:p-7" data-testid="plan-agency">
            {currentPlan === "agency" && <YourPlanBadge />}
            <PlanHead
              name="DealInSec Agency"
              price={fmt(agencyMonthlyPrice)}
              per="/ month"
              perLead={agencyPerLead ? `about ${fmt(agencyPerLead)} per researched lead` : null}
              note="For agencies that need more client opportunities. Paid monthly, never auto-renewed."
            />
            <FeatureList items={AGENCY_FEATURES} />
            {checkoutAvailable ? (
              <Button
                variant="outline"
                className="h-12 w-full rounded-xl border-emerald-400/60 text-base font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                onClick={() => handlePurchase("agency_monthly")}
                disabled={isLoading}
                data-testid="button-buy-agency-monthly"
              >
                {isLoading && activePlan === "agency_monthly" ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Opening checkout…
                  </>
                ) : (
                  <>{subType === "AGENCY_MONTHLY" ? `Extend 1 month — ${fmt(agencyMonthlyPrice)}` : `Go Agency — ${fmt(agencyMonthlyPrice)}/month`}</>
                )}
              </Button>
            ) : (
              <CheckoutComingSoon testId="coming-soon-agency-monthly" askOwner={!canBuy} />
            )}
          </Card>

        </div>

        {/* ── Extra seats (Deal Boost is retired — no card for it) ── */}
        <Card id="seats" className="relative scroll-mt-24 overflow-hidden rounded-3xl border bg-card shadow-sm">
          <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center lg:p-6">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold lg:text-base">
                Extra seats — {fmt(extraSeatPrice)}
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-primary">per seat / month</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground lg:text-sm">
                Only if someone else needs their own login — say your CA or a collaborator. Extra seats are for Pro (3 included) and Agency (10 included), and share one end date: adding seats while a pack runs spreads all the days you paid for over every seat.
              </p>
            </div>
            {!proActive && !trialActive ? (
              <p className="flex-shrink-0 rounded-xl bg-muted/60 px-4 py-3 text-center text-sm font-semibold text-muted-foreground" data-testid="seats-need-pro">Available on Pro and Agency</p>
            ) : checkoutAvailable ? (
              <div className="flex flex-shrink-0 items-center gap-2">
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
                  className="h-11 rounded-xl border-primary/40 font-semibold text-primary"
                  onClick={() => handlePurchase("extra_seat")}
                  disabled={isLoading}
                  data-testid="button-buy-seats"
                >
                  {isLoading && activePlan === "extra_seat" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Buy — {fmt(extraSeatPrice * seatQty)}
                </Button>
              </div>
            ) : (
              <div className="flex-shrink-0 sm:w-64">
                <CheckoutComingSoon testId="coming-soon-seats" askOwner={!canBuy} />
              </div>
            )}
          </div>
        </Card>

        {/* ── Top-up packs: when a month runs short, add searches or drafts without changing the plan ── */}
        <Card id="boosters" className="relative scroll-mt-24 overflow-hidden rounded-3xl border border-amber-300/50 bg-card shadow-sm dark:border-amber-700/40">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-400/[0.07] via-transparent to-transparent" />
          <div className="relative space-y-4 p-5 lg:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-sm shadow-amber-500/30">
                <Zap className="h-5 w-5 text-amber-950" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold lg:text-base">Top-up packs: ran out before the month did?</p>
                <p className="mt-0.5 text-xs text-muted-foreground lg:text-sm">
                  One-time packs of extra Client Radar searches or AI outreach drafts, on any plan. They are spent only after your plan&apos;s own allowance, never renew, and stay yours if the plan ends. Only searching or drafting ever pauses: leads, replies and the whole deal-to-invoice flow keep working.
                </p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-2xl border border-border/60 bg-background/60 p-4">
                <p className="text-sm font-semibold">Extra Client Radar searches</p>
                <TopUpPacks kind="search" />
              </div>
              <div className="space-y-2 rounded-2xl border border-border/60 bg-background/60 p-4">
                <p className="text-sm font-semibold">Extra AI outreach drafts</p>
                <TopUpPacks kind="draft" />
              </div>
            </div>
          </div>
        </Card>

        {/* ── The full allowance table and what-spends-what, matching the numbers the server enforces ── */}
        <PlanAllowanceTable />
        <CreditSpendExplainer />

        {/* ── How it works ── */}
        <section className="space-y-4 rounded-3xl border bg-card p-5 shadow-sm lg:p-7" aria-labelledby="pricing-how">
          <h3 id="pricing-how" className="text-base font-bold tracking-tight">How it works</h3>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "1", title: "Describe who you want", desc: "The clients you're after, and where — any country or your own city" },
              { step: "2", title: "AI researches with evidence", desc: "Each company's own website, dated reasons to reach out, a score" },
              { step: "3", title: "Approve and send outreach", desc: "Drafted from the facts; you approve the exact text and send it" },
              { step: "4", title: "Track replies and follow-ups", desc: "Leads, next steps and follow-up tasks on one record" },
            ].map(({ step, title, desc }) => (
              <li key={step} className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4 lg:flex-col">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-bold text-white shadow-sm shadow-emerald-600/25">
                  {step}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-xs text-muted-foreground">{desc}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
            Every new account starts on the free plan, no card. Deals, quotations, agreements, invoices and payment tracking are free on every plan. Upgrade when you need more researched leads and drafts, or add a top-up pack for one month that runs short.
          </p>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
