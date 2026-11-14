import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowLeft, ArrowRight, Briefcase, Check, Globe, Loader2, Mail, Rocket, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { AudiencePicker, DESCRIBES_YOU } from "@/components/audience-picker";
import { FirstGoalPicker } from "@/components/first-goal-picker";
import { DEAL_SUITE_HIDDEN } from "@shared/flags";
import type { Audience } from "@shared/audience";
import { cn } from "@/lib/utils";
import { readAudienceIntent } from "@/lib/audience-intent";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { parseApiError } from "@/lib/api-error";
import { RegionFields, browserRegion } from "@/components/region-fields";
import { countryName, dialCodeForCountry } from "@shared/region";
import { getLocaleSettings, type LocaleFields, type LocaleSettings } from "@shared/schema";
import { sameRegion } from "@shared/region";
import { useLocation } from "wouter";
import { postAuthDestination, hasPendingDealPrefill } from "@/lib/deal-prefill";
import { hasPendingOutboundPrefill } from "@/lib/outbound-prefill";
import { trackEvent } from "@/lib/analytics";
import { setFirstGoal, setTargetMarket, TARGET_MARKETS, type TargetMarket } from "@/lib/first-goal";
import { destinationFor, type FirstGoal } from "@shared/getting-started";
import { ConnectEmailStep } from "@/components/onboarding/connect-email-step";
import { OnboardingStepper, type StepperStep } from "@/components/onboarding/stepper";
import { beginOnboardingFinish, endOnboardingFinish } from "@/lib/onboarding-finish";
import { stepCounter } from "@/lib/onboarding-steps";

/**
 * What the chosen country changes on this screen. Data, not a branch: a country
 * without a row gets the international rules, and giving a country its own is
 * adding a row.
 */
interface CountryFormRules {
  /** Tested against the number after `normalizePhone`. */
  phonePattern: RegExp;
  phoneMaxLength: number;
  phonePlaceholder: string;
  phoneInvalid: string;
  /** `dial` is the country's calling code, e.g. "+44" ("" when unknown). */
  normalizePhone: (raw: string, dial: string) => string;
  addressPlaceholder: string;
  /** What the profile's tax registration is called in the copy. A label only:
   *  which registrations a country requires is not decided here. */
  taxIdLabel: string;
}

const INTERNATIONAL_FORM_RULES: CountryFormRules = {
  // E.164 caps a number at 15 digits. The floor of 6 catches a half-typed
  // number without pretending to know every country's numbering plan.
  phonePattern: /^\+?\d{6,15}$/,
  phoneMaxLength: 20,
  phonePlaceholder: "7700 900123",
  phoneInvalid: "Enter your phone number",
  // Spaces and punctuation go. The field shows the country's calling code as a
  // prefix, so a number typed without one is completed here rather than being
  // stored as a national number nobody outside that country can dial.
  normalizePhone: (raw, dial) => {
    const cleaned = raw.trim().replace(/[\s().-]/g, "");
    if (!cleaned) return cleaned;
    if (cleaned.startsWith("+")) return cleaned;
    return dial ? `${dial}${cleaned.replace(/^0+/, "")}` : cleaned;
  },
  addressPlaceholder: "Street, city, postcode (you can add this later)",
  taxIdLabel: "tax ID",
};

const FORM_RULES_BY_COUNTRY: Record<string, CountryFormRules> = {
  IN: {
    phonePattern: /^[6-9]\d{9}$/,
    phoneMaxLength: 10,
    phonePlaceholder: "9876543210",
    phoneInvalid: "Enter a valid 10-digit Indian mobile number",
    // India stores the bare 10 digits, exactly as it always has.
    normalizePhone: (raw) => raw.replace(/\D/g, ""),
    addressPlaceholder: "Street, city, state, PIN (you can add this later)",
    taxIdLabel: "PAN",
  },
};

const STEPS: readonly StepperStep[] = [
  { key: "role", label: "Your work", short: "Work", Icon: Briefcase },
  { key: "personal", label: "About you", short: "You", Icon: User },
  { key: "regional", label: "Country & billing", short: "Country", Icon: Globe },
  // The last step, after the workspace is already saved: connecting an email is useful, never required, and
  // "Skip for now" is a first-class button rather than a link nobody can find.
  { key: "email", label: "Your email", short: "Email", Icon: Mail },
];
/** The first step that comes after the save. From here the form behind it is closed (lib/onboarding-steps.ts). */
const SAVED_AT = 3;

/** Step content: slides in from the side it was navigated from and fades. The
 *  children share the parent's variant names, so `item` staggers each field in. */
const stepVariants: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 32 }),
  center: { opacity: 1, x: 0, transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
  exit: (d: number) => ({ opacity: 0, x: d * -32, transition: { duration: 0.16 } }),
};
const itemVariants: Variants = {
  enter: { opacity: 0, y: 10 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
};

type FieldErrors = { audience?: string; name?: string; phone?: string };

export default function OnboardingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [isLoading, setIsLoading] = useState(false);

  const [step, setStep] = useState(0);
  /** Where the person goes once the last step is done; set when the workspace is saved. */
  const [afterOnboarding, setAfterOnboarding] = useState<string>("/");
  // +1 moving forward, -1 back: which side the next step slides in from.
  const [dir, setDir] = useState(1);
  const [errors, setErrors] = useState<FieldErrors>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Nothing is preselected by default: the work type shapes the wording of the
  // whole app, so it is an answer, not a default. The one exception is a choice
  // the person already made on the way in (a homepage card, the demo's selector
  // or the Deal Risk Checker), which they can still change here.
  const [audience, setAudience] = useState<Audience | null>(readAudienceIntent);
  const [describes, setDescribes] = useState<string | null>(null);
  // Shapes where they land and the dashboard's "Get started" order. Finding clients is the product's promise, so it
  // starts selected; anyone here for the paperwork side picks their own.
  const [goal, setGoal] = useState<FirstGoal | null>("find_clients");
  const [market, setMarket] = useState<TargetMarket | "">("");
  // Signup already asked for the name: start from it rather than asking twice.
  const [fullName, setFullName] = useState(() => [user?.firstName, user?.lastName].filter(Boolean).join(" "));
  const [businessName, setBusinessName] = useState("");
  useEffect(() => {
    if (!user) return;
    setFullName((cur) => cur || [user.firstName, user.lastName].filter(Boolean).join(" "));
  }, [user]);
  const [phone, setPhone] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  // Pre-filled from the browser, so an Indian signup is already on India / INR
  // and presses Continue exactly as before. Nothing is stored until submit.
  const [region, setRegion] = useState<LocaleSettings>(browserRegion);

  const rules = FORM_RULES_BY_COUNTRY[region.country] ?? INTERNATIONAL_FORM_RULES;
  const dialCode = dialCodeForCountry(region.country);

  // A new step starts at the top with its heading focused, so a screen reader
  // announces where the person is and the keyboard continues from there.
  useEffect(() => {
    if (firstRender.current) {
      // Arriving from the sign-up screen must not keep its scroll position.
      firstRender.current = false;
      window.scrollTo({ top: 0 });
      return;
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step, reduceMotion]);

  // The "last screen is still open" fact never outlives this page.
  useEffect(() => endOnboardingFinish, []);
  const finish = () => {
    // The destination first, then the release: the app renders once, already at the right page.
    setLocation(afterOnboarding);
    endOnboardingFinish();
  };

  const validate = (which: number): FieldErrors => {
    const e: FieldErrors = {};
    if (which >= 0 && !audience) e.audience = "Choose the kind of work you do";
    if (which >= 1) {
      if (!fullName.trim()) e.name = "Enter your name";
      // Optional, but a number that IS typed must be one the country can dial.
      if (phone.trim() && !rules.phonePattern.test(rules.normalizePhone(phone, dialCode))) e.phone = rules.phoneInvalid;
    }
    return e;
  };

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setErrors({});
    setStep(to);
  };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    // Only what this step asks for; the earlier steps were checked when left.
    const found = step === 0 ? { audience: validate(0).audience } : { name: validate(1).name, phone: validate(1).phone };
    const clean = Object.fromEntries(Object.entries(found).filter(([, v]) => v)) as FieldErrors;
    if (Object.keys(clean).length) {
      setErrors(clean);
      // Keyboard and screen-reader users land on the first field to fix.
      const first = clean.name ? "fullName" : clean.phone ? "phone" : null;
      if (first) requestAnimationFrame(() => document.getElementById(first)?.focus());
      return;
    }
    trackEvent("onboarding_step_completed", { step: step + 1 });
    go(step + 1);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    // The phone rules follow the country chosen on THIS step, so the number is
    // checked again against the final country and the person sent back to fix it.
    const all = validate(1);
    if (all.name) { setErrors({ name: all.name }); go(1); return; }
    if (all.phone) {
      setErrors({ phone: all.phone });
      toast({ title: "Check your phone number", description: `It doesn't look right for ${countryName(region.country)}.`, variant: "destructive" });
      go(1);
      return;
    }
    if (!audience) { setErrors({ audience: "Choose the kind of work you do" }); go(0); return; }
    // Billing address is OPTIONAL during onboarding — collected later when
    // the user generates an invoice or contract (progressive profile pattern).

    setIsLoading(true);
    try {
      // Documents print in the ORGANIZATION's region, not the member's (see
      // resolveLocaleSettings), so the workspace has to carry the choice too,
      // or a freelancer in Berlin issues their first invoice in rupees. This is
      // the one moment it is safe to set: onboarding is reached only by the
      // owner of a brand-new workspace (invitees are marked onboarded when they
      // accept), and a new workspace holds no amounts a currency change could
      // relabel. Skipped when nothing differs, so an Indian signup never writes
      // to its workspace at all.
      //
      // Deliberately BEFORE the profile write. That write finishes onboarding
      // and starts the trial; were the workspace write to fail after it, the
      // person would be let in with every document in the wrong currency, and
      // once their first deal exists the region is locked.
      if (user?.organizationId && user.orgRole === "OWNER") {
        const org = await queryClient
          .ensureQueryData<LocaleFields>({ queryKey: ["/api/org"] })
          .catch(() => undefined);
        // One write for everything the workspace records at signup. The region
        // is included only when it differs (an Indian signup sends none), but the
        // work type is always saved: it is what the person just chose.
        const orgUpdates: Record<string, unknown> = { audience };
        if (describes) orgUpdates.industry = describes;
        if (businessName.trim()) orgUpdates.name = businessName.trim();
        if (!sameRegion(getLocaleSettings(org), region)) Object.assign(orgUpdates, region);
        try {
          await apiRequest("PATCH", "/api/org", orgUpdates);
        } catch (error) {
          toast({
            title: "Couldn't save your details",
            description: parseApiError(error).error || "Please try again.",
            variant: "destructive",
          });
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["/api/org"] });
        trackEvent("audience_selected", { audience });
      }

      const nameParts = fullName.trim().split(" ");
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(" ") || null;

      const profileRes = await apiRequest("PATCH", "/api/profile", {
        firstName,
        lastName,
        // Left out when blank, so nothing is written for a skipped field.
        phone: rules.normalizePhone(phone, dialCode) || undefined,
        billingAddress: billingAddress.trim() || undefined,
        // The person's own row drives their personal screens (dates in their
        // activity feed) and is the issuer profile, so it records the same
        // choice the workspace does.
        country: region.country,
        currency: region.currency,
        locale: region.locale,
        timezone: region.timezone,
        onboardingComplete: true,
      });
      // Onboarding was the trial's one-shot grant point (server/trial.ts); new trials are off (PRO_TRIAL_ENABLED),
      // so this only fires if they are ever switched back on.
      if (!user?.trialStartedAt) {
        const updated = await profileRes.json().catch(() => null);
        if (updated?.trialStartedAt) trackEvent("pro_trial_started");
      }
      trackEvent("onboarding_step_completed", { step: 3 });
      trackEvent("onboarding_completed", { goal: goal ?? "none" });
      setFirstGoal(user?.id, goal);
      setTargetMarket(user?.id, market || null);
      if (market) trackEvent("onboarding_target_market", { market });
      trackEvent("onboarding_goal_selected", { goal: goal ?? "none" });

      // Said BEFORE the signed-in user is refetched: that refetch reports onboarding complete, and without this the app
      // would swap this page for the workspace before the last step is ever shown (lib/onboarding-finish.ts).
      beginOnboardingFinish();
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      const restoring = hasPendingDealPrefill() || hasPendingOutboundPrefill();
      // The workspace is saved and onboarding is complete at this point. The email step that follows can be left at
      // any time, including by closing the tab, and nothing is lost.
      setAfterOnboarding(restoring ? postAuthDestination() : destinationFor(goal));
      toast({
        title: `You're all set, ${firstName}`,
        description: restoring
          ? "Picking up right where you left off."
          : `Your workspace is ready. We'll ask for your ${rules.taxIdLabel}, bank details and signature only when you need them.`,
      });
      // A demo deal waiting to be finished wins over the goal: it is work the person already started. The person goes
      // there from the email step, whether they connect one or skip it.
      trackEvent("onboarding_step_completed", { step: 4 });
      go(3);
    } catch (error: any) {
      endOnboardingFinish();
      toast({
        title: "Couldn't save your details",
        description: parseApiError(error).error || "Check your internet connection and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const spring = reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 26 };

  const errorText = (id: string, msg?: string) =>
    msg ? (
      <motion.p
        id={id}
        role="alert"
        initial={reduceMotion ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xs font-medium text-destructive"
      >
        {msg}
      </motion.p>
    ) : null;


  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background to-muted">
      {/* Two soft lights behind the card. Decoration only: fixed, behind everything, still for reduced motion. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl sm:h-96 sm:w-96"
          animate={reduceMotion ? undefined : { x: [0, 28, 0], y: [0, 18, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl sm:h-[26rem] sm:w-[26rem]"
          animate={reduceMotion ? undefined : { x: [0, -24, 0], y: [0, -20, 0] }}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Header: brand and where you are. */}
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <DealinsecLogo size="md" withText />

          <motion.span
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300"
            data-testid="onboarding-step-counter"
          >
            {stepCounter(step, STEPS.length)}
          </motion.span>
        </div>
        {/* One thin line under the header, on every screen: the whole setup at a glance. */}
        <div className="h-0.5 bg-border/60" aria-hidden>
          <motion.div
            className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300"
            initial={false}
            animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 26 }}
          />
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:py-12">
        <div className="w-full max-w-[520px]">
          <OnboardingStepper steps={STEPS} current={step} savedAt={SAVED_AT} onGo={go} busy={isLoading} reduceMotion={reduceMotion} />

          <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-6 shadow-2xl shadow-emerald-950/20 ring-1 ring-emerald-500/10 backdrop-blur sm:p-8">
            {/* A hairline of light along the top edge of the card. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              {step === 0 && (
                <motion.form
                  key="role"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={next}
                  noValidate
                  className="space-y-6"
                >
                  <motion.div variants={itemVariants} className="text-center">
                    <h1 id="first-goal-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
                      {DEAL_SUITE_HIDDEN ? "Let's find your first clients" : "What would you like to do first?"}
                    </h1>
                    <p id="first-goal-hint" className="mt-1.5 text-sm text-muted-foreground">
                      {DEAL_SUITE_HIDDEN ? "Tell DealInSec where to look and what kind of work you do." : "Optional. This helps DealInSec show you the right tools from day one. You can change it later."}
                    </p>
                  </motion.div>

                  {/* One product, one goal while the deal suite is hidden (shared/flags.ts). */}
                  {!DEAL_SUITE_HIDDEN && (
                    <motion.div variants={itemVariants}>
                      <FirstGoalPicker value={goal} onChange={setGoal} labelledBy="first-goal-heading" describedBy="first-goal-hint" idPrefix="onboarding-goal" />
                    </motion.div>
                  )}

                  <motion.div variants={itemVariants} className="space-y-1.5">
                    <label htmlFor="onboarding-target-market" className="text-base font-semibold tracking-tight">Where do you want to find clients?</label>
                    <p className="text-xs text-muted-foreground">Optional. Client Radar can search any of these, wherever your own business is; you can change it on every search.</p>
                    <select id="onboarding-target-market" value={market} onChange={(e) => setMarket(e.target.value as TargetMarket | "")}
                      className="h-10 w-full rounded-md border bg-background px-3 text-sm" data-testid="onboarding-target-market">
                      <option value="">Decide later</option>
                      {TARGET_MARKETS.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                    </select>
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight">What kind of work do you do?</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {DEAL_SUITE_HIDDEN
                          ? "This sets the wording across the app. You can change it any time in Settings."
                          : "This sets the wording across the app and which kind of deal is offered first. You can change it any time in Settings."}
                      </p>
                    </div>
                    <AudiencePicker value={audience} onChange={(a) => { setAudience(a); setErrors({}); }} idPrefix="onboarding-audience" />
                    {errorText("audience-error", errors.audience)}
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <Label>What best describes you?</Label>
                      <span className="text-[11px] font-medium text-muted-foreground">Optional</span>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="What best describes you?">
                      {DESCRIBES_YOU.map((label) => {
                        const on = describes === label;
                        return (
                          <motion.button
                            key={label}
                            type="button"
                            aria-pressed={on}
                            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                            onClick={() => setDescribes(on ? null : label)}
                            className={cn(
                              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                              on
                                ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                                : "border-border bg-background text-muted-foreground hover:border-emerald-300",
                            )}
                          >
                            {label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <Button type="submit" className="gradient-btn h-11 w-full text-white" data-testid="button-onboarding-next">
                      Continue <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                    </Button>
                  </motion.div>
                </motion.form>
              )}

              {step === 1 && (
                <motion.form
                  key="personal"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={next}
                  noValidate
                  className="space-y-5"
                >
                  <motion.div variants={itemVariants} className="text-center">
                    <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
                      Let&apos;s set up your workspace
                    </h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">These details appear on your quotations, agreements and invoices.</p>
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <Label htmlFor="fullName">Your name *</Label>
                    <Input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => { setFullName(e.target.value); if (errors.name) setErrors((x) => ({ ...x, name: undefined })); }}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? "name-error" : undefined}
                      className="h-11"
                      data-testid="input-fullname"
                      autoFocus
                    />
                    {errorText("name-error", errors.name)}
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <Label htmlFor="phone">Phone number</Label>
                      <span className="text-[11px] font-medium text-muted-foreground">Optional</span>
                    </div>
                    <div className="relative">
                      {dialCode && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium tabular-nums text-muted-foreground"
                        >
                          {dialCode}
                        </span>
                      )}
                      <Input
                        id="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        placeholder={rules.phonePlaceholder}
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value); if (errors.phone) setErrors((x) => ({ ...x, phone: undefined })); }}
                        maxLength={rules.phoneMaxLength}
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
                        className="h-11"
                        data-testid="input-phone"
                        style={dialCode ? { paddingLeft: `${2.1 + dialCode.length * 0.52}rem` } : undefined}
                      />
                    </div>
                    {errorText("phone-error", errors.phone)}
                    {!errors.phone && (
                      <p id="phone-hint" className="text-xs text-muted-foreground">
                        Using the {countryName(region.country)} number format. You choose your country on the next step.
                      </p>
                    )}
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <Label htmlFor="businessName">Business name</Label>
                      <span className="text-[11px] font-medium text-muted-foreground">Optional</span>
                    </div>
                    <Input
                      id="businessName"
                      type="text"
                      autoComplete="organization"
                      maxLength={80}
                      placeholder="e.g. Northwind Digital or Doe Consulting"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="h-11"
                      data-testid="input-business-name"
                    />
                    <p className="text-xs text-muted-foreground">Names your workspace. Leave it blank to use your own name.</p>
                  </motion.div>

                  <motion.div variants={itemVariants} className="rounded-xl border border-primary/15 bg-primary/5 p-3.5 text-xs leading-relaxed text-muted-foreground">
                    If you add a phone number, it appears on the quotations, agreements and invoices you send. You can add or change it any time in your profile.
                  </motion.div>

                  <motion.div variants={itemVariants} className="flex items-center justify-between gap-3">
                    <Button type="button" variant="outline" className="h-11" onClick={() => go(0)} data-testid="button-onboarding-back">
                      <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back
                    </Button>
                    <Button type="submit" className="gradient-btn h-11 px-6 text-white" data-testid="button-onboarding-next">
                      Continue <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                    </Button>
                  </motion.div>
                </motion.form>
              )}

              {step === 2 && (
                <motion.form
                  key="regional"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={submit}
                  noValidate
                  className="space-y-5"
                >
                  <motion.div variants={itemVariants} className="text-center">
                    <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
                      Country, currency and billing
                    </h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Set your country and currency. Your documents follow its money, dates and tax.
                    </p>
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <RegionFields value={region} onChange={setRegion} idPrefix="onboarding-region" />
                  </motion.div>

                  <motion.div variants={itemVariants} className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <Label htmlFor="billingAddress">Billing address</Label>
                      <span className="text-[11px] font-medium text-muted-foreground">Optional · for invoices</span>
                    </div>
                    <Textarea
                      id="billingAddress"
                      placeholder={rules.addressPlaceholder}
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      rows={3}
                      data-testid="input-billing-address"
                    />
                  </motion.div>

                  <motion.div variants={itemVariants} className="flex gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3.5">
                    <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">Billing address, {rules.taxIdLabel} &amp; signature</span> are collected right before your first agreement.{" "}
                      <span className="font-semibold text-foreground">Bank details</span> are collected right before your first invoice. No mid-flow surprises.
                    </p>
                  </motion.div>

                  {/* Phone: the long primary button gets the full width, Back sits under it. */}
                  <motion.div variants={itemVariants} className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                    <Button type="button" variant="outline" className="h-11 w-full sm:w-auto" disabled={isLoading} onClick={() => go(1)} data-testid="button-onboarding-back">
                      <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back
                    </Button>
                    <Button type="submit" className="gradient-btn h-11 w-full text-white sm:flex-1" disabled={isLoading} data-testid="button-complete-profile">
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-label="Saving" />
                      ) : (
                        <>Complete setup <Rocket className="ml-2 h-4 w-4" aria-hidden /></>
                      )}
                    </Button>
                  </motion.div>
                </motion.form>
              )}

              {step === 3 && (
                <motion.div
                  key="step-email"
                  custom={dir}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="space-y-6"
                  data-testid="onboarding-step-email"
                >
                  {/* The workspace is already saved when this shows. Say so, once, before asking for anything more. */}
                  <motion.div variants={itemVariants} className="flex justify-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300" data-testid="onboarding-workspace-ready">
                      <motion.span
                        className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white"
                        initial={reduceMotion ? false : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 16, delay: 0.25 }}
                      >
                        <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden />
                      </motion.span>
                      Your workspace is ready. One last, optional step.
                    </span>
                  </motion.div>
                  <ConnectEmailStep onDone={finish} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        Questions? <a href="mailto:support@dealinsec.com" className="font-medium text-foreground hover:underline">support@dealinsec.com</a>
      </footer>
    </div>
  );
}
