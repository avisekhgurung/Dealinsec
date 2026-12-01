import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check, Globe, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import type { Audience } from "@shared/audience";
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
import { hasGuestDeal } from "@/lib/guest-deal";
import { hasPendingOutboundPrefill } from "@/lib/outbound-prefill";
import { trackEvent } from "@/lib/analytics";
import { clearSignupIntent, setFirstGoal } from "@/lib/first-goal";
import { destinationFor, type FirstGoal } from "@shared/getting-started";
import { beginOnboardingFinish, endOnboardingFinish } from "@/lib/onboarding-finish";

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
  const [goal, setGoal] = useState<FirstGoal | null>(() => "get_paid");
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
      const restoring = hasPendingDealPrefill() || hasPendingOutboundPrefill() || hasGuestDeal();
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
        <div className={"w-full max-w-[560px]"}>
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
            
            <span className="mx-auto hidden h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-extrabold text-white shadow-lg shadow-emerald-600/30 lg:flex" aria-hidden>
              {firstName ? firstName[0]!.toUpperCase() : <Sparkles className="h-6 w-6" />}
            </span>
            <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-balance text-3xl font-bold tracking-tight outline-none">
              {firstName ? `Welcome, ${firstName}` : "Welcome to DealInSec"}
            </h1>
            <p className="mt-2 text-muted-foreground">{"One quick step. Then send your first quote link."}</p>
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

              

              {/* "I'm a…" fed client finding only; with the one link as the product it changes nothing, so it isn't asked. */}
              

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
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Saving" /> : <>Make my first link<ArrowRight className="ml-2 h-4 w-4" aria-hidden /></>}
                </Button>
              </motion.div>
            </div>
          </div>

          <motion.ul {...motionProps} className="mt-5 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
            {([
              [ShieldCheck, "Money comes straight to you"],
              [Sparkles, "First 5 links free, no card needed"],
              [Check, "Phone, tax ID and bank only when a document needs them"],
            ]).map(([Icon, text]) => {
              const I = Icon as typeof Check;
              return <li key={text as string} className="flex items-start gap-1.5"><I className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />{text as string}</li>;
            })}
          </motion.ul>
        </motion.form>
        
        </div>
      </main>

      <footer className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        Questions? <a href="mailto:support@dealinsec.com" className="font-medium text-foreground hover:underline">support@dealinsec.com</a>
      </footer>
    </div>
  );
}
