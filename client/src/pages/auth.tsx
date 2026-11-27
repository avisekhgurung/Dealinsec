/**
 * Dedicated authentication page — replaces the landing-page popup.
 *
 * Split-screen on desktop: an elevated form card on the left, the emerald
 * brand panel on the right (the real 4-step workflow, matching the splash
 * screen). On mobile the brand panel becomes a compact gradient hero above the
 * card, so signing in on a phone still feels like the product rather than a
 * bare form. Mode comes from ?mode=signin|signup and is toggleable in place.
 *
 * Premium pass (28 Nov 2026): deep emerald panel with a grid texture and a glass "link" preview (a labelled example,
 * like the homepage's phone), a segmented Create account / Log in switch, softer inputs and tinted trust keys.
 *
 * Copy rule: every claim on this page has to be true. No certification we do
 * not hold, no customer count we have not reached, and nothing about
 * signatures that contradicts the execution record on the agreement itself
 * (see ESIGN_RECOMMENDATION.md).
 */
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, Radar, Handshake, Wallet, Check, ArrowLeft, Eye, EyeOff,
  Mail, Lock, ShieldCheck, KeyRound, Trash2, Sparkles, ArrowRight, FileSignature, CheckCircle2,
} from "lucide-react";
import { UpiAppLogo } from "@/components/deal-link/upi-app-logos";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { trackEvent } from "@/lib/analytics";
import { postAuthDestination } from "@/lib/deal-prefill";
import { authErrorMessage } from "@/lib/auth-copy";
import { rememberSignupIntent } from "@/lib/first-goal";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

/** The three things the product does, the same three the homepage hero shows, in the order they happen. */
const JOURNEY = CLIENT_FINDER_HIDDEN ? [
  { icon: Handshake, label: "Send quote", text: "Make your quote in 2 minutes and send one link on WhatsApp" },
  { icon: Check, label: "Client signs", text: "Client accepts and signs on their phone. No app needed" },
  { icon: Wallet, label: "Get advance", text: "Client pays the advance to your UPI. Then you start work" },
] : [
  { icon: Radar, label: "Find clients", text: "AI research with evidence and a reason to reach out now" },
  { icon: Handshake, label: "Win deals", text: "A first message written for you to send; follow-ups written too" },
  { icon: Wallet, label: "Get paid", text: "Quotation, signed agreement, invoice and payment tracking, free" },
];

const PROOF_POINTS = CLIENT_FINDER_HIDDEN ? [
  "Made for freelancers in India",
  "Everything in writing: work, price, changes, advance",
  "Money comes straight to you. DealInSec never touches it",
  "Free, no card needed",
] : [
  "Built for freelancers and service providers in India",
  "AI finds clients with evidence and writes the first message; you send it, nothing goes out on its own",
  "Deal to invoice free on every plan: quotation, agreement, invoice, payment tracking",
  "Free plan, no credit card required. Pro when you need more",
];

/** Security facts, each one verifiable in the code — see the PRIVACY policy. */
const TRUST_STRIP = [
  { icon: Lock, title: "Encrypted in transit", sub: "Every request over HTTPS" },
  { icon: KeyRound, title: "Passwords hashed", sub: "bcrypt — never stored plain" },
  { icon: Trash2, title: "Delete anytime", sub: "Settings → Your data" },
];

/** A faint white grid fading out from the top-left: the brand panel's texture. */
const GRID_DARK = { backgroundImage: "linear-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.06) 1px, transparent 1px)", backgroundSize: "40px 40px", WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 30% 20%, #000 20%, transparent 75%)", maskImage: "radial-gradient(ellipse 80% 70% at 30% 20%, #000 20%, transparent 75%)" } as const;

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">(() => {
    // What they came for (a payments page's button adds intent=get_paid): kept so onboarding can pre-select it.
    rememberSignupIntent(window.location.search);
    try {
      return new URLSearchParams(window.location.search).get("mode") === "signin"
        ? "signin"
        : "signup";
    } catch {
      return "signup";
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  useEffect(() => {
    if (isAuthenticated) setLocation(postAuthDestination());
  }, [isAuthenticated, setLocation]);

  // The signup form was shown (once per visit to it, not per keystroke).
  useEffect(() => {
    if (mode === "signup") trackEvent("signup_started");
  }, [mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (mode === "signup") {
        await apiRequest("POST", "/api/auth/signup", { email, password, firstName, lastName });
        trackEvent("sign_up", { method: "email" });
        trackEvent("signup_completed", { method: "email" });
      } else {
        await apiRequest("POST", "/api/auth/login", { email, password });
      }
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation(postAuthDestination());
    } catch (error: any) {
      toast({
        title: mode === "signup" ? "Couldn't create your account" : "Couldn't log you in",
        description: authErrorMessage(error, mode === "signup" ? "signup" : "login"),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const PANEL_BG = "radial-gradient(120% 80% at 10% 0%, #0f7a5a 0%, #065f46 38%, #053d33 72%, #04261f 100%)";
  const label = "text-[13px] font-semibold text-slate-700";
  const field = "h-12 rounded-xl border-slate-200 bg-slate-50/70 shadow-[inset_0_1px_2px_rgb(15_23_42/0.04)] transition-colors hover:border-slate-300 focus-visible:bg-white";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_1.05fr] bg-white">

      {/* ══ Mobile brand hero — the desktop panel, compressed ══ */}
      <div className="lg:hidden relative isolate overflow-hidden px-5 pt-6 pb-20 text-white" style={{ background: PANEL_BG }}>
        <div className="pointer-events-none absolute inset-0 -z-10" style={GRID_DARK} aria-hidden="true" />
        <div className="pointer-events-none absolute -top-20 -right-16 -z-10 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center justify-between">
          <DealinsecLogo size="sm" tone="inverse" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50 ring-1 ring-inset ring-white/15 hover:bg-white/15 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to site
          </Link>
        </div>

        <div className="relative mt-7">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200 ring-1 ring-inset ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {CLIENT_FINDER_HIDDEN ? "For freelancers in India" : "For freelancers and service providers in India"}
          </p>
          <h2 className="mt-3 text-[1.7rem] leading-[1.15] font-extrabold tracking-[-0.02em]">
            {CLIENT_FINDER_HIDDEN ? <>Get the advance<br /><span className="bg-gradient-to-r from-emerald-200 to-teal-200 bg-clip-text text-transparent">before you start work.</span></> : <>Find clients.<br />
            <span className="text-emerald-300">Win deals. Get paid.</span></>}
          </h2>

          <ol className="grid grid-cols-3 gap-2 mt-5">
            {JOURNEY.map(({ icon: Icon, label }, i) => (
              <li key={label} className="rounded-2xl bg-white/[0.08] ring-1 ring-inset ring-white/15 px-2 py-3 flex flex-col items-center gap-1.5 min-w-0 text-center backdrop-blur-sm">
                <span className="relative">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-b from-white/20 to-white/5 ring-1 ring-inset ring-white/20 flex items-center justify-center shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
                    <Icon className="w-4 h-4 text-emerald-100" strokeWidth={2} />
                  </span>
                  <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-emerald-300 text-[9px] font-bold text-emerald-950 flex items-center justify-center shadow">{i + 1}</span>
                </span>
                <span className="text-[10.5px] font-semibold leading-tight text-emerald-50">{label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* ══ Form side ══ */}
      <div className="relative isolate flex flex-col lg:px-10 xl:px-16 lg:py-8 bg-gradient-to-b from-slate-50 to-white">
        {/* Faint grid and a soft green light behind the card (desktop only) */}
        <div
          className="hidden lg:block absolute inset-0 -z-10 pointer-events-none"
          aria-hidden="true"
          style={{
            backgroundImage: "linear-gradient(rgb(15 23 42 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(15 23 42 / 0.045) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            maskImage: "radial-gradient(60% 55% at 50% 45%, black, transparent)",
            WebkitMaskImage: "radial-gradient(60% 55% at 50% 45%, black, transparent)",
          }}
        />
        <div className="hidden lg:block absolute left-1/2 top-1/3 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none" aria-hidden="true" />

        <div className="relative flex-1 flex items-center justify-center px-4 pb-8 -mt-12 lg:mt-0 lg:px-0 lg:py-6">
          <div className="w-full max-w-[460px] dis-rise">
            <div className="rounded-3xl bg-white ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_24px_56px_-24px_rgb(15_23_42/0.22)] p-6 sm:p-8">

              {/* Card header — desktop keeps logo + back link here */}
              <div className="hidden lg:flex items-center justify-between mb-7">
                <Link href="/" className="inline-flex" aria-label="Back to home">
                  <DealinsecLogo size="sm" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to site
                </Link>
              </div>

              {/* Create account / Log in, as one switch */}
              <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 shadow-[inset_0_1px_2px_rgb(15_23_42/0.06)]" role="tablist" aria-label="Create account or log in">
                {(["signup", "signin"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    data-testid={`tab-${m}`}
                    className={`h-9 rounded-lg text-sm font-semibold transition-all ${mode === m ? "bg-white text-slate-900 shadow-[0_1px_2px_rgb(15_23_42/0.08),0_1px_1px_rgb(15_23_42/0.04)]" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    {m === "signup" ? "Create account" : "Log in"}
                  </button>
                ))}
              </div>

              <h1 className="text-[1.6rem] font-extrabold tracking-[-0.02em] text-slate-900" data-testid="auth-heading">
                {mode === "signup" ? "Create your free account" : "Welcome back"}
              </h1>
              <p className="text-sm text-slate-500 mt-1.5 mb-6">
                {mode === "signup"
                  ? (CLIENT_FINDER_HIDDEN ? "Send your quote as one link. Client signs and pays the advance. Free, no card needed." : "Find clients with evidence, and run every won deal from quotation to invoice, free. No credit card required.")
                  : "Log in and pick up where you left off."}
              </p>

              <button
                type="button"
                className="w-full h-12 rounded-xl bg-white font-semibold text-slate-800 ring-1 ring-slate-200 shadow-[0_1px_2px_rgb(15_23_42/0.06)] inline-flex items-center justify-center transition hover:bg-slate-50 hover:ring-slate-300 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-emerald-500/30"
                onClick={() => { window.location.href = "/api/auth/google"; }}
                data-testid="button-google"
              >
                <GoogleIcon />
                <span className="ml-2.5">Continue with Google</span>
              </button>

              <div className="flex items-center gap-3 my-5" aria-hidden="true">
                <span className="flex-1 h-px bg-gradient-to-r from-transparent to-slate-200" />
                <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400 font-semibold">or with email</span>
                <span className="flex-1 h-px bg-gradient-to-l from-transparent to-slate-200" />
              </div>

              <form onSubmit={submit} className="space-y-4">
                {mode === "signup" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="auth-first" className={label}>First name</Label>
                      <Input
                        id="auth-first"
                        className={field}
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Alex"
                        data-testid="input-first-name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="auth-last" className={label}>Last name</Label>
                      <Input
                        id="auth-last"
                        className={field}
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Morgan"
                        data-testid="input-last-name"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="auth-email" className={label}>Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
                    <Input
                      id="auth-email"
                      type="email"
                      required
                      className={`${field} !pl-10`}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      data-testid="input-email"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="auth-password" className={label}>{mode === "signup" ? "Create password" : "Password"}</Label>
                    {mode === "signin" && (
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                        data-testid="link-forgot-password"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
                    <Input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      className={`${field} !pl-10 !pr-11`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                      aria-describedby={mode === "signup" ? "auth-password-hint" : undefined}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      data-testid="input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      data-testid="toggle-password"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {mode === "signup" && <p id="auth-password-hint" className="text-xs text-slate-500">Use at least 6 characters.</p>}
                </div>

                <Button
                  type="submit"
                  className="group w-full h-12 rounded-xl gradient-btn text-white text-[15px] font-bold"
                  disabled={isLoading}
                  data-testid="button-submit"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : mode === "signup" ? (
                    <Sparkles className="w-4 h-4 mr-2" />
                  ) : (
                    <Lock className="w-4 h-4 mr-2" />
                  )}
                  {mode === "signup" ? "Create account" : "Log in"}
                  {!isLoading && <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-0.5" />}
                </Button>
              </form>

              <p className="text-sm text-slate-500 mt-5 text-center">
                {mode === "signup" ? (
                  <>Already have an account?{" "}
                    <button type="button" className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline" onClick={() => setMode("signin")} data-testid="switch-signin">
                      Log in
                    </button>
                  </>
                ) : (
                  <>New to DealInSec?{" "}
                    <button type="button" className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline" onClick={() => setMode("signup")} data-testid="switch-signup">
                      Create a free account
                    </button>
                  </>
                )}
              </p>

              {/* Trust strip — facts, not badges */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-2">
                {TRUST_STRIP.map(({ icon: Icon, title, sub }) => (
                  <div key={title} className="text-center px-1">
                    <span className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-600/15">
                      <Icon className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <p className="text-[11px] font-semibold leading-tight text-slate-800">{title}</p>
                    <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{sub}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center mt-5">
              {mode === "signup" ? "By creating an account, you agree to our" : "By continuing, you agree to our"}{" "}
              <Link href="/terms" className="underline hover:text-slate-900">Terms of Service</Link> and{" "}
              <Link href="/privacy" className="underline hover:text-slate-900">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </div>

      {/* ══ Desktop brand panel ══ */}
      <div className="hidden lg:flex relative isolate overflow-hidden flex-col justify-center px-14 xl:px-20 order-first lg:order-none" style={{ background: PANEL_BG }}>
        <div className="pointer-events-none absolute inset-0 -z-10" style={GRID_DARK} aria-hidden="true" />
        <div className="pointer-events-none absolute -top-32 -right-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-emerald-300/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 -z-10 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" aria-hidden="true" />

        <div className="relative w-full min-w-0 max-w-lg py-10">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-emerald-200 ring-1 ring-inset ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgb(110_231_183/0.25)]" />
            {CLIENT_FINDER_HIDDEN ? "For freelancers in India" : "For freelancers and service providers in India"}
          </p>
          <h2 className="mt-5 text-[clamp(2rem,3.3vw,3.3rem)] font-extrabold text-white leading-[1.06] tracking-[-0.035em]">
            {CLIENT_FINDER_HIDDEN ? <>Get the advance<br /><span className="bg-gradient-to-r from-emerald-200 via-emerald-300 to-teal-200 bg-clip-text text-transparent">before you start work.</span></> : <>Find clients.<br />
            <span className="text-emerald-300">Win deals. Get paid.</span></>}
          </h2>
          <p className="text-emerald-50/75 mt-4 text-[15px] leading-relaxed">
            {CLIENT_FINDER_HIDDEN ? "Send your client one link. They accept your quote, sign, and pay the advance by UPI. All from their phone." : "DealInSec finds potential clients with evidence, grades each one, and writes the first message for you to send. Deal to invoice is free on every plan."}
          </p>

          {CLIENT_FINDER_HIDDEN && (
            /* What the client sees: a labelled example, the same one as the homepage's phone. */
            <div className="mt-8 rounded-2xl bg-white/[0.08] p-4 ring-1 ring-inset ring-white/15 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.5)] backdrop-blur-md" aria-hidden="true">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/80">What your client sees</p>
                <p className="text-[10px] text-emerald-100/50">Example</p>
              </div>
              <div className="mt-3 rounded-xl bg-white p-3.5 text-slate-900 shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-600">Quotation</p>
                    <p className="mt-0.5 text-[15px] font-bold leading-tight">Website for Asha Clinic</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><CheckCircle2 className="h-3 w-3 text-emerald-600" />Up to 5 pages · 2 rounds of changes</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/15"><FileSignature className="h-3 w-3" />Signed</span>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg px-3 py-2.5 text-white" style={{ background: "linear-gradient(135deg, #059669 0%, #0D9488 100%)" }}>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-50/80">Advance</p>
                    <p className="text-xl font-extrabold leading-tight tabular-nums">₹15,000</p>
                  </div>
                  <div className="flex gap-1">
                    {(["gpay", "phonepe", "paytm"] as const).map((id) => (
                      <span key={id} className="flex h-7 w-7 items-center justify-center rounded-md bg-white"><UpiAppLogo id={id} size={18} /></span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <ol className="mt-6 grid grid-cols-3 gap-2.5">
            {JOURNEY.map(({ icon: Icon, label, text }, i) => (
              <li key={label} className="rounded-xl bg-white/[0.06] px-3 py-3 ring-1 ring-inset ring-white/10" title={text}>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-white/20 to-white/5 ring-1 ring-inset ring-white/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
                    <Icon className="h-4 w-4 text-emerald-100" strokeWidth={2} />
                  </span>
                  <span className="text-[10px] font-bold text-emerald-300/80">0{i + 1}</span>
                </div>
                <p className="mt-2 text-sm font-bold text-white">{label}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-emerald-100/65">{text}</p>
              </li>
            ))}
          </ol>

          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/10 pt-6">
            {PROOF_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2 text-[13px] leading-snug text-emerald-50/90">
                <span className="mt-0.5 w-[18px] h-[18px] rounded-full bg-emerald-300/20 ring-1 ring-inset ring-emerald-300/30 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-emerald-200" strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>

          {!CLIENT_FINDER_HIDDEN && (
            <div className="mt-9 rounded-2xl border border-emerald-400/20 bg-white/5 px-5 py-4 flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-emerald-400/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-[18px] h-[18px] text-emerald-300" strokeWidth={2} />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Made for your country and currency</p>
                <p className="text-xs text-emerald-100/70 leading-relaxed mt-0.5">
                  Search for potential clients in your own city or worldwide, with evidence and sources behind every name, and amounts shown in your own currency.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
