import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check, Globe, Loader2, Radar, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { FirstGoalPicker } from "@/components/first-goal-picker";
import { DEAL_SUITE_HIDDEN, CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { OUTBOUND_ALLOWANCE_DEFAULTS } from "@shared/outbound-plans";
import type { Audience } from "@shared/audience";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { parseApiError } from "@/lib/api-error";
import { RegionFields, browserRegion } from "@/components/region-fields";
import { countryName } from "@shared/region";
import { getLocaleSettings } from "@shared/schema-values";
import type { LocaleFields, LocaleSettings } from "@shared/schema";
import { sameRegion } from "@shared/region";
import { useLocation } from "wouter";
import { postAuthDestination, hasPendingDealPrefill } from "@/lib/deal-prefill";
import { hasPendingOutboundPrefill } from "@/lib/outbound-prefill";
import { trackEvent } from "@/lib/analytics";
import { clearSignupIntent, setFirstGoal, signupIntent } from "@/lib/first-goal";
import { destinationFor, type FirstGoal } from "@shared/getting-started";
import { beginOnboardingFinish, endOnboardingFinish } from "@/lib/onboarding-finish";
import { Mascot } from "@/components/ai-league/mascot";
import { SHOWN_BOTS } from "@shared/ai-league";

/**
 * Onboarding: ONE screen (21 Nov 2026, founder's call), so a new person reaches their first search in seconds.
 *
 * Before, three steps and nine questions came before any value, several of them asked again later or needed only on
 * documents. What is left is what the first minutes need:
 *   - their name (Google already gave it: pre-filled) and, optionally, the business name the workspace carries
 *   - what they want to do first (where they land; a payments page's intent=get_paid pre-selects it)
 *   - optionally, what describes them
 *   - their country and currency, detected from the browser and shown as one line with "Change"
 *
 * Moved out, not lost: where to find clients is asked by /start ("In"); phone, billing address, tax ID, bank details
 * and signature are asked right before the first document that prints them (the progressive profile already in place).
 *
 * The work type is client work. DealInSec is for freelancers and agencies selling services to clients; the
 * clients-or-brands question is gone and the workspace is saved as audience "client_work" (Settings still has the switch).
 */

/** Every new workspace does client work (typed, so a wrong value can't compile: the server accepts only AUDIENCES). */
const CLIENT_WORK: Audience = "client_work";

/** What the tax registration is called in the closing note. A label only. */
const TAX_ID_LABEL: Record<string, string> = { IN: "PAN" };

/** Who uses DealInSec: people selling services to clients (no creator or brand-deal roles). */
const DESCRIBES_YOU = ["Freelancer", "Agency", "Consultant", "Developer", "Designer", "Marketer", "Other"] as const;

/** The primary button names where they are going next. */
const GO_LABEL: Record<FirstGoal, string> = {
  find_clients: "Find my first clients",
  manage_deals: "Open my pipeline",
  get_paid: "Set up my first deal",
};

const listVariants: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
const itemVariants: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } } };

export default function OnboardingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [isLoading, setIsLoading] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Signup (Google) already gave the name: start from it rather than asking twice.
  const [fullName, setFullName] = useState(() => [user?.firstName, user?.lastName].filter(Boolean).join(" "));
  useEffect(() => {
    if (!user) return;
    setFullName((cur) => cur || [user.firstName, user.lastName].filter(Boolean).join(" "));
  }, [user]);
  const [businessName, setBusinessName] = useState("");
  // Finding clients is the product's promise, so it starts selected; someone who signed up from a payments page
  // (intent=get_paid, lib/first-goal.ts) starts on that goal instead. One product, one goal while the deal suite is hidden.
  // While the one link is the product (CLIENT_FINDER_HIDDEN) there is nothing to choose: getting paid is the only goal.
  const [goal, setGoal] = useState<FirstGoal | null>(() => CLIENT_FINDER_HIDDEN ? "get_paid" : (DEAL_SUITE_HIDDEN ? null : signupIntent()) ?? "find_clients");
  const [describes, setDescribes] = useState<string | null>(null);
  // Pre-filled from the browser, so an Indian signup is already on India / INR. Nothing is stored until submit.
  const [region, setRegion] = useState<LocaleSettings>(browserRegion);
  const [regionOpen, setRegionOpen] = useState(false);

  const firstName = (fullName.trim().split(/\s+/)[0] || user?.firstName || "").trim();
  const destination = goal ?? "find_clients";

  // Arriving from the sign-up screen must not keep its scroll position.
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  // The "finishing" fact never outlives this page.
  useEffect(() => endOnboardingFinish, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setNameError("Enter your name");
      requestAnimationFrame(() => document.getElementById("fullName")?.focus());
      return;
    }
    setIsLoading(true);
    try {
      // Documents print in the ORGANIZATION's region, not the member's (see resolveLocaleSettings), so the workspace
      // carries the choice too. Safe only now: onboarding is reached only by the owner of a brand-new workspace, which
      // holds no amounts a currency change could relabel. Deliberately BEFORE the profile write, which finishes
      // onboarding: were this to fail after it, every document would be in the wrong currency once a deal exists.
      if (user?.organizationId && user.orgRole === "OWNER") {
        const org = await queryClient.ensureQueryData<LocaleFields>({ queryKey: ["/api/org"] }).catch(() => undefined);
        const orgUpdates: Record<string, unknown> = { audience: CLIENT_WORK };
        if (describes) orgUpdates.industry = describes;
        if (businessName.trim()) orgUpdates.name = businessName.trim();
        if (!sameRegion(getLocaleSettings(org), region)) Object.assign(orgUpdates, region);
        try {
          await apiRequest("PATCH", "/api/org", orgUpdates);
        } catch (error) {
          toast({ title: "Couldn't save your details", description: parseApiError(error).error || "Please try again.", variant: "destructive" });
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      }

      const nameParts = fullName.trim().split(/\s+/);
      await apiRequest("PATCH", "/api/profile", {
        firstName: nameParts[0],
        lastName: nameParts.slice(1).join(" ") || null,
        // The person's own row drives their personal screens and is the issuer profile: the same region choice.
        country: region.country,
        currency: region.currency,
        locale: region.locale,
        timezone: region.timezone,
        onboardingComplete: true,
      });
      trackEvent("onboarding_completed", { goal: goal ?? "none", screens: 1 });
      trackEvent("onboarding_goal_selected", { goal: goal ?? "none" });
      if (describes) trackEvent("onboarding_describes", { describes });
      setFirstGoal(user?.id, goal);
      clearSignupIntent();

      // Said BEFORE the signed-in user is refetched: that refetch reports onboarding complete, and without this the app
      // would swap this page for the workspace mid-handler (lib/onboarding-finish.ts).
      beginOnboardingFinish();
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      const restoring = hasPendingDealPrefill() || hasPendingOutboundPrefill();
      toast({
        title: `Welcome aboard, ${nameParts[0]}`,
        description: restoring
          ? "Picking up right where you left off."
          : `Your workspace is ready. We'll ask for your ${TAX_ID_LABEL[region.country] ?? "tax ID"}, bank details and signature only when a document needs them.`,
      });
      // A demo deal waiting to be finished wins over the goal: it is work the person already started.
      setLocation(restoring ? postAuthDestination() : destinationFor(goal));
      endOnboardingFinish();
    } catch (error: any) {
      endOnboardingFinish();
      toast({ title: "Couldn't save your details", description: parseApiError(error).error || "Check your internet connection and try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const motionProps = reduceMotion ? {} : { variants: itemVariants };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Soft brand light behind the card: decoration only, still for reduced motion. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-x-0 -top-40 h-[520px] bg-[radial-gradient(800px_380px_at_50%_0%,rgb(16_185_129/0.16),transparent)]" />
        <motion.div
          className="absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl sm:h-[28rem] sm:w-[28rem]"
          animate={reduceMotion ? undefined : { x: [0, -24, 0], y: [0, -20, 0] }}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <DealinsecLogo size="md" withText />
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300" data-testid="onboarding-step-counter">
            About 20 seconds
          </span>
        </div>
      </header>

      <main className="relative flex flex-1 items-start justify-center px-4 py-8 sm:py-12">
        <div className={CLIENT_FINDER_HIDDEN ? "w-full max-w-[560px]" : "w-full max-w-[560px] lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:items-start lg:gap-10"}>
        <motion.form
          onSubmit={submit}
          noValidate
          initial={reduceMotion ? false : "hidden"}
          animate="show"
          variants={listVariants}
          className="w-full max-w-[560px]"
          data-testid="onboarding-form"
        >
          <motion.div {...motionProps} className="text-center">
            {/* Phones: the two helpers greet them (the laptop shows them in the panel beside the form instead). */}
            {!CLIENT_FINDER_HIDDEN && <span className="mx-auto flex w-fit -space-x-3 lg:hidden" aria-hidden>{SHOWN_BOTS.map((b) => <Mascot key={b} bot={b} size={60} className="rounded-full ring-4 ring-background" eager />)}</span>}
            <span className="mx-auto hidden h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-extrabold text-white shadow-lg shadow-emerald-600/30 lg:flex" aria-hidden>
              {firstName ? firstName[0]!.toUpperCase() : <Sparkles className="h-6 w-6" />}
            </span>
            <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-balance text-3xl font-bold tracking-tight outline-none">
              {firstName ? `Welcome, ${firstName}` : "Welcome to DealInSec"}
            </h1>
            <p className="mt-2 text-muted-foreground">{CLIENT_FINDER_HIDDEN ? "One quick step. Then send your first quote link." : "One quick screen, then DealInSec gets to work for you."}</p>
          </motion.div>

          <div className="relative mt-7 overflow-hidden rounded-3xl border border-border/70 bg-card/95 p-6 shadow-2xl shadow-emerald-950/10 ring-1 ring-emerald-500/10 backdrop-blur sm:p-7">
            <div aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
            <div className="space-y-6">
              <motion.div {...motionProps} className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName" className="flex h-5 items-center">Your name</Label>
                  <Input id="fullName" type="text" autoComplete="name" placeholder="Your full name" value={fullName}
                    onChange={(e) => { setFullName(e.target.value); if (nameError) setNameError(null); }}
                    aria-invalid={!!nameError} aria-describedby={nameError ? "name-error" : undefined} className="h-11" data-testid="input-fullname" />
                  {nameError && <p id="name-error" role="alert" className="text-xs font-medium text-destructive">{nameError}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="businessName" className="flex h-5 items-center justify-between">Business name <span className="text-[11px] font-medium text-muted-foreground">Optional</span></Label>
                  <Input id="businessName" type="text" autoComplete="organization" maxLength={80} placeholder="e.g. Northwind Digital" value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)} className="h-11" data-testid="input-business-name" />
                </div>
              </motion.div>

              {!DEAL_SUITE_HIDDEN && !CLIENT_FINDER_HIDDEN && (
                <motion.div {...motionProps} className="space-y-2">
                  <h2 id="first-goal-heading" className="text-base font-semibold tracking-tight">What would you like to do first?</h2>
                  <p id="first-goal-hint" className="sr-only">This decides where you start. You can do all three later.</p>
                  <FirstGoalPicker value={goal} onChange={setGoal} labelledBy="first-goal-heading" describedBy="first-goal-hint" idPrefix="onboarding-goal" />
                </motion.div>
              )}

              {/* "I'm a…" fed client finding only; with the one link as the product it changes nothing, so it isn't asked. */}
              {!CLIENT_FINDER_HIDDEN && <motion.div {...motionProps} className="space-y-2">
                <p className="flex items-baseline justify-between text-sm font-semibold">I'm a… <span className="text-[11px] font-medium text-muted-foreground">Optional</span></p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="What describes you">
                  {DESCRIBES_YOU.map((label) => {
                    const on = describes === label;
                    return (
                      <motion.button key={label} type="button" aria-pressed={on} whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                        onClick={() => setDescribes(on ? null : label)}
                        className={cn("inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                          on ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : "border-border bg-background text-muted-foreground hover:border-emerald-300 hover:text-foreground")}
                        data-testid={`onboarding-describes-${label.toLowerCase()}`}>
                        {on && <Check className="h-3.5 w-3.5" aria-hidden />}{label}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>}

              <motion.div {...motionProps} className="rounded-2xl border bg-muted/30 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 text-sm">
                    <Globe className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                    <span className="truncate"><span className="font-semibold">{countryName(region.country)}</span> · {region.currency}</span>
                    <span className="hidden text-xs text-muted-foreground sm:inline">for your quotes and invoices</span>
                  </p>
                  <button type="button" onClick={() => setRegionOpen((v) => !v)} className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-300" aria-expanded={regionOpen} data-testid="onboarding-region-change">
                    {regionOpen ? "Done" : "Change"}
                  </button>
                </div>
                {regionOpen && <div className="mt-3"><RegionFields value={region} onChange={setRegion} idPrefix="onboarding-region" /></div>}
              </motion.div>

              <motion.div {...motionProps}>
                <Button type="submit" disabled={isLoading} className="gradient-btn dis-cta-shine relative h-12 w-full overflow-hidden text-base font-bold text-white shadow-lg shadow-emerald-600/25" data-testid="button-complete-profile">
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Saving" /> : CLIENT_FINDER_HIDDEN ? <>Make my first link<ArrowRight className="ml-2 h-4 w-4" aria-hidden /></> : <>{destination === "find_clients" && <Radar className="mr-2 h-5 w-5" aria-hidden />}{GO_LABEL[destination]}<ArrowRight className="ml-2 h-4 w-4" aria-hidden /></>}
                </Button>
              </motion.div>
            </div>
          </div>

          <motion.ul {...motionProps} className="mt-5 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
            {(CLIENT_FINDER_HIDDEN ? [
              [ShieldCheck, "Money comes straight to you"],
              [Sparkles, "Free, no card needed"],
              [Check, "Phone, tax ID and bank only when a document needs them"],
            ] : [
              [ShieldCheck, "Nothing is ever sent without you"],
              [Sparkles, `Your first ${OUTBOUND_ALLOWANCE_DEFAULTS.free.monthlyProspects} researched leads are free`],
              [Check, "Phone, tax ID and bank only when a document needs them"],
            ]).map(([Icon, text]) => {
              const I = Icon as typeof Check;
              return <li key={text as string} className="flex items-start gap-1.5"><I className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />{text as string}</li>;
            })}
          </motion.ul>
        </motion.form>
        {!CLIENT_FINDER_HIDDEN && <WhatYouGet />}
        </div>
      </main>

      <footer className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        Questions? <a href="mailto:support@dealinsec.com" className="font-medium text-foreground hover:underline">support@dealinsec.com</a>
      </footer>
    </div>
  );
}

/** A score ring for the example card (the same reading as Client Radar's ScoreBadge: points out of 100). */
function ExampleRing({ value }: { value: number }) {
  const r = 20, c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center" aria-hidden>
      <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4.5" className="stroke-neutral-200 dark:stroke-neutral-700" />
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="stroke-emerald-500" />
      </svg>
      <span className="absolute text-sm font-extrabold tabular-nums">{value}</span>
    </span>
  );
}

/**
 * Beside the form on a laptop: what the next minutes give them, so the one screen reads as a promise, not a form.
 * The lead card is a labelled EXAMPLE (never presented as theirs); phones skip the panel to keep onboarding short.
 */
function WhatYouGet() {
  return (
    <aside aria-label="What DealInSec does for you" className="hidden lg:sticky lg:top-24 lg:block" data-testid="onboarding-preview">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-700 to-teal-800 p-6 text-white shadow-2xl shadow-emerald-900/25">
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex shrink-0 -space-x-3" aria-hidden>{SHOWN_BOTS.map((b) => <Mascot key={b} bot={b} size={48} className="rounded-full ring-2 ring-white/30" />)}</span>
          <div className="min-w-0">
            <p className="text-sm font-bold">Nibo and Mika are ready</p>
            <p className="text-xs text-emerald-50/80">This is the kind of lead you'll get</p>
          </div>
        </div>

        <div className="relative mt-5 rounded-2xl bg-white p-4 text-neutral-900 shadow-xl dark:bg-neutral-900 dark:text-neutral-50">
          <span className="absolute right-3 top-3 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">Example</span>
          <div className="flex items-center gap-3 pr-16">
            <ExampleRing value={82} />
            <div className="min-w-0">
              <p className="truncate font-bold">Smile Dental Studio</p>
              <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">Pune · Dental clinic · 5–20 people</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800"><Check className="h-3 w-3" aria-hidden />Ready</span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800">Strong timing</span>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">Owner named</span>
          </div>
          <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
            <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">Why now · new branch</p>
            <p className="mt-0.5 text-sm">Opening a second clinic in Baner, says their own website</p>
          </div>
          <div className="mt-2.5 rounded-xl bg-rose-50/70 px-3 py-2 dark:bg-rose-950/30">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-rose-700 dark:text-rose-300"><Mascot bot="mika" size={18} />Mika's first line</p>
            <p className="mt-0.5 text-sm italic text-neutral-700 dark:text-neutral-300">"Congratulations on the new Baner clinic. New patients will look it up online before their first visit…"</p>
          </div>
        </div>

        <ol className="relative mt-5 space-y-3 text-sm">
          {[
            "Say who you want as clients, in your own words",
            "Nibo researches each company and keeps only what it can back with evidence",
            "Mika drafts the first message. You read it and send it yourself",
          ].map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-800">{i + 1}</span>
              <span className="text-emerald-50/90">{t}</span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
