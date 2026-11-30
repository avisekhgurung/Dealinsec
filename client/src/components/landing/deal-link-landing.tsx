/**
 * The homepage while the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN).
 *
 * One promise: get a signed agreement and the advance before you start work. Every claim here must stay true:
 *   - the client pays the freelancer DIRECTLY (UPI or the freelancer's own link); DealInSec never holds money;
 *   - the signature is electronic acceptance with an audit record, NOT Aadhaar eSign;
 *   - templates are general wording, not legal advice;
 *   - the price is link credits (shared/link-credits.ts): 5 free links, then ₹19 a link or ₹79 for 5; no monthly plan,
 *     no cut of the client's money.
 * No invented customers, numbers or testimonials. The phone picture is a labelled example (Asha Clinic, Rahul Designs).
 *
 * Premium pass (27 Nov 2026): light-only, CSS animation only (no framer variants: they once froze rows), every
 * animation off under prefers-reduced-motion (index.css).
 */
import { LINK_CREDIT_COPY, LINK_FREE_CREDITS, LINK_PACK_DEFAULTS, packLabel } from "@shared/link-credits";
import { DEAL_LINK_AUDIENCE, DEAL_LINK_FAQ, DEAL_LINK_LEAD, DEAL_LINK_MADE_FOR, DEAL_LINK_STEPS } from "@shared/deal-link-copy";
import { UpiAppLogo } from "@/components/deal-link/upi-app-logos";
import { trackEvent } from "@/lib/analytics";
import { SAMPLE_LINK_PATH } from "@shared/sample-link";
import {
  ArrowRight, BellRing, Eye, Briefcase, Camera, Check, CheckCircle2, Clock3, FileSignature, Globe, GraduationCap,
  HandCoins, IndianRupee, MessageCircle, PartyPopper, PenLine, PenTool, Plus, Quote, Receipt, ShieldCheck, Sofa, Sparkles,
  Users, Wallet, X,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";

type Icon = ComponentType<{ className?: string }>;

const GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

/* ── Small building blocks ─────────────────────────────────────────────────── */

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
      {children}
    </p>
  );
}

function SectionHead({ eyebrow, title, text, center }: { eyebrow: string; title: ReactNode; text?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 text-balance">{title}</h2>
      {text && <p className="mt-3 text-base sm:text-lg text-slate-600 text-pretty">{text}</p>}
    </div>
  );
}

/** An icon on a soft tinted key, the same shape everywhere on the page. */
function IconKey({ icon: I, tone = "emerald", className = "" }: { icon: Icon; tone?: "emerald" | "rose" | "amber" | "sky"; className?: string }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-600/15",
    rose: "bg-rose-50 text-rose-600 ring-rose-600/15",
    amber: "bg-amber-50 text-amber-600 ring-amber-600/20",
    sky: "bg-sky-50 text-sky-600 ring-sky-600/15",
  } as const;
  return (
    <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] ${tones[tone]} ${className}`}>
      <I className="h-5 w-5" />
    </span>
  );
}

function PrimaryCta({ onClick, testId, children, className = "" }: { onClick: () => void; testId?: string; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} data-testid={testId}
      className={`gradient-btn group inline-flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-emerald-500/40 ${className}`}>
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

const YesMark = () => (
  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_2px_6px_-1px_rgb(5_150_105/0.5)]" role="img" aria-label="Yes">
    <Check className="h-3.5 w-3.5" strokeWidth={3} />
  </span>
);
const NoMark = () => (
  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-1 ring-inset ring-slate-200" role="img" aria-label="No">
    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
  </span>
);

/* ── The phone picture in the hero ─────────────────────────────────────────── */

function PhoneMock() {
  return (
    <div className="relative mx-auto w-[288px] sm:w-[310px]" aria-hidden>
      {/* Glow behind the phone */}
      <div className="absolute -inset-10 -z-10 rounded-full opacity-80 blur-3xl" style={{ background: "radial-gradient(closest-side, rgba(16,185,129,0.30), rgba(13,148,136,0.12) 60%, transparent)" }} />

      <div className="rounded-[2.75rem] bg-slate-900 p-[9px] shadow-[0_50px_100px_-30px_rgb(4_120_87/0.45),0_30px_60px_-30px_rgb(15_23_42/0.5),inset_0_0_0_1.5px_rgb(255_255_255/0.08)]">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-white to-slate-50">
          {/* Status bar + island */}
          <div className="flex items-center justify-between px-6 pt-3 text-[10px] font-semibold text-slate-900">
            <span>9:41</span>
            <span className="h-[18px] w-[76px] rounded-full bg-slate-900" />
            <span className="flex items-end gap-[2px]">{[3, 5, 7, 9].map((h) => <span key={h} className="w-[3px] rounded-sm bg-slate-900" style={{ height: h }} />)}</span>
          </div>

          <div className="space-y-3 px-4 pb-5 pt-4 text-slate-900">
            {/* Who sent it */}
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm" style={{ background: GRADIENT }}>RD</span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight">Rahul Designs</p>
                <p className="text-[9.5px] text-slate-500">sent you a quote</p>
              </div>
            </div>

            {/* Steps */}
            <div className="flex items-center gap-1">
              {["Quote", "Sign", "Pay"].map((l, i) => (
                <div key={l} className="flex-1">
                  <div className={`h-1 rounded-full ${i < 2 ? "" : "bg-emerald-100"}`} style={i < 2 ? { background: GRADIENT } : undefined} />
                  <p className={`mt-1 text-[9px] font-semibold ${i < 2 ? "text-emerald-700" : "text-slate-500"}`}>{i < 2 ? "✓ " : ""}{l}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgb(15_23_42/0.06),0_4px_12px_-4px_rgb(15_23_42/0.08)] ring-1 ring-slate-200/70">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-700">Quotation</p>
              <p className="mt-0.5 text-[15px] font-bold leading-tight">Website for Asha Clinic</p>
              <div className="mt-2 space-y-1 text-[10.5px] text-slate-600">
                <p className="flex items-start gap-1.5"><CheckCircle2 className="mt-px h-3 w-3 shrink-0 text-emerald-600" />Design and build, up to 5 pages</p>
                <p className="flex items-start gap-1.5"><CheckCircle2 className="mt-px h-3 w-3 shrink-0 text-emerald-600" />2 rounds of changes</p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 ring-1 ring-inset ring-emerald-600/15">
              <FileSignature className="h-4 w-4 text-emerald-600" />
              <p className="text-[10.5px] font-semibold text-emerald-800">Signed by Asha</p>
              <span className="ml-auto font-[cursive] text-[13px] italic text-emerald-700">Asha</span>
            </div>

            <div className="rounded-2xl p-3 text-white shadow-[0_10px_24px_-10px_rgb(5_150_105/0.7)]" style={{ background: GRADIENT }}>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-50/80">Advance to pay</p>
              <p className="text-[26px] font-extrabold leading-tight tabular-nums">₹15,000</p>
              <p className="text-[10px] text-emerald-50/90">Goes straight to Rahul Designs</p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {([["gpay", "GPay"], ["phonepe", "PhonePe"], ["paytm", "Paytm"]] as const).map(([id, l]) => (
                <div key={l} className="flex h-10 items-center justify-center gap-1 rounded-xl bg-white text-[10px] font-bold shadow-[0_1px_2px_rgb(15_23_42/0.06)] ring-1 ring-slate-200/80">
                  <UpiAppLogo id={id} size={18} />{l}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating notes around the phone (bigger screens only, so nothing spills off a phone screen) */}
      <div className="dis-float absolute -left-16 top-[14.5rem] hidden items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-[0_12px_32px_-10px_rgb(15_23_42/0.25)] ring-1 ring-slate-200/80 backdrop-blur sm:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-600/15"><PenLine className="h-4 w-4" /></span>
        <div>
          <p className="text-xs font-bold text-slate-900">Asha signed</p>
          <p className="text-[11px] text-slate-500">10:42 am</p>
        </div>
      </div>
      <div className="dis-float absolute -right-12 -bottom-6 hidden items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-[0_12px_32px_-10px_rgb(15_23_42/0.25)] ring-1 ring-slate-200/80 backdrop-blur sm:flex" style={{ animationDelay: "-3s" }}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-600/20"><BellRing className="h-4 w-4" /></span>
        <div>
          <p className="text-xs font-bold text-slate-900">Asha tapped "I have paid"</p>
          <p className="text-[11px] text-slate-500">Check your UPI app</p>
        </div>
      </div>
    </div>
  );
}

/* ── Page data ─────────────────────────────────────────────────────────────── */

const STEP_ICONS: Icon[] = [PenLine, MessageCircle, Wallet];
const STEPS = DEAL_LINK_STEPS.map((st, i) => ({ ...st, icon: STEP_ICONS[i] ?? PenLine }));

const MADE_FOR_ICONS: Icon[] = [Camera, PenTool, Globe, Sofa, PartyPopper, GraduationCap, Users];

const PROBLEMS: [Icon, string, string][] = [
  [Quote, "Nothing in writing", "Later the client says 5 changes were included. You said 2."],
  [HandCoins, "Shy to ask for advance", "So you start without it. Now the link asks for you."],
  [Clock3, "Chasing payment", "Work done, but money comes \"next week\". With advance, you are already paid for the start."],
];

const FEATURES: { icon: Icon; title: string; text: string }[] = [
  { icon: Receipt, title: "Ready formats", text: "Website, design, photos, video, writing, apps, ads, or any other work. Change anything." },
  { icon: ShieldCheck, title: "Everything in writing", text: "How many changes, what is not included, advance, balance, late payment. No confusion later." },
  { icon: FileSignature, title: "Sign on phone", text: "Client types their name to sign, or draws it. You both get a PDF copy." },
  { icon: IndianRupee, title: "Advance on UPI", text: "Pay button for GPay, PhonePe, Paytm. QR code for laptop. Money comes to you." },
  { icon: Briefcase, title: "Any kind of work", text: "Photos, interiors, events, tuition, repairs. If you quote a price and want an advance, it fits." },
  { icon: MessageCircle, title: "Balance reminder", text: "Work done? One tap sends a polite WhatsApp reminder." },
];

const COMPARE: [string, boolean, boolean][] = [
  ["Work and price in writing", false, true],
  ["Client's signature", false, true],
  ["You don't have to ask for advance", false, true],
  ["Looks professional", false, true],
  ["Invoice made for you", false, true],
  ["Money comes to your UPI", true, true],
  ["No monthly fee", true, true],
];

const TRUST: [Icon, string, string][] = [
  [Wallet, "Money comes to you", "Client pays you directly. DealInSec never touches it and takes no cut."],
  [FileSignature, "Online signature", "Client signs online and we save the proof. It is not Aadhaar eSign."],
  [ShieldCheck, "Simple terms", "Ready terms you can edit. Not legal advice. For big projects, ask a lawyer."],
];

const PRICING_ITEMS = [
  "1 credit = 1 new deal link: quote, sign and advance",
  "Editing, re-sending, signing and payment: free",
  "Advance and balance invoices: free",
  "Balance reminders on WhatsApp: free",
  "UPI button, QR code and PDF copies",
  "Your client pays you directly. DealInSec takes no cut.",
];

const FAQ = DEAL_LINK_FAQ;

/** A faint grid that fades out from the centre: the hero's and the closing banner's texture. */
const GRID_STYLE = {
  backgroundImage: "linear-gradient(rgb(15 23 42 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(15 23 42 / 0.045) 1px, transparent 1px)",
  backgroundSize: "44px 44px",
  WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
  maskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
} as const;

/* ── The page ──────────────────────────────────────────────────────────────── */

export function DealLinkLanding({ onPrimary }: { onPrimary: (ref: string) => void }) {
  return (
    <>
      {/* ── Hero ── */}
      <section id="top" className="relative isolate px-4 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="pointer-events-none absolute inset-0 -z-10" style={GRID_STYLE} aria-hidden />
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.1fr_0.9fr] gap-14 lg:gap-16 items-center">
          <div className="dis-hero-in">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.06)] ring-1 ring-slate-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {DEAL_LINK_AUDIENCE}
            </p>
            <h1 className="mt-5 text-[2.6rem] sm:text-6xl lg:text-[4.1rem] font-extrabold tracking-[-0.035em] text-slate-900 text-balance leading-[1.03]" data-testid="landing-hero-title">
              Get the advance{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span className="bg-clip-text text-transparent" style={{ backgroundImage: GRADIENT }}>before</span>
                <svg className="absolute -bottom-1.5 left-0 h-3 w-full text-emerald-400/70" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
                  <path d="M2 9C50 3 150 1 198 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>{" "}
              you start work.
            </h1>
            <p className="mt-6 text-lg sm:text-xl leading-relaxed text-slate-600 max-w-xl text-pretty">
              {DEAL_LINK_LEAD}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <PrimaryCta onClick={() => onPrimary("hero")} testId="button-hero-primary" className="h-[52px]">Start free</PrimaryCta>
              {/* The real client screens with example details (shared/sample-link.ts): nothing saved, no money moves. */}
              <a href={SAMPLE_LINK_PATH} onClick={() => trackEvent("sample_link_open", { location: "hero" })} data-testid="button-hero-sample"
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-slate-800 shadow-[0_1px_2px_rgb(15_23_42/0.06)] ring-1 ring-slate-200 transition hover:-translate-y-px hover:shadow-md hover:ring-slate-300">
                <Eye className="h-4 w-4 text-emerald-600" /> See what your client sees
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-sm font-medium text-slate-600">
              {/* The promise in one honest line (29 Nov 2026): 5 free links, then ₹19 a link, so never just "Free". */}
              {[`First ${LINK_FREE_CREDITS} links free`, "No app for your client", "No commission"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-600" />{t}</li>
              ))}
            </ul>
            <div className="mt-8" data-testid="landing-made-for">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Made for</p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {DEAL_LINK_MADE_FOR.map((who, i) => {
                  const I = MADE_FOR_ICONS[i] ?? Sparkles;
                  return (
                    <li key={who} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.05)] ring-1 ring-slate-200/90">
                      <I className="h-3.5 w-3.5 text-emerald-600" />{who}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <div className="dis-hero-in" style={{ animationDelay: "120ms" }}>
            <PhoneMock />
          </div>
        </div>
      </section>

      {/* ── The problem ── */}
      <section id="why" className="relative px-4 py-20 bg-gradient-to-b from-slate-50 to-white border-y border-slate-200/70">
        <div className="max-w-6xl mx-auto">
          <SectionHead eyebrow="The problem" title={<>Client said "OK" on WhatsApp. Then what?</>} text="Most payment problems start before the work starts." />
          <div className="mt-10 grid sm:grid-cols-3 gap-5">
            {PROBLEMS.map(([I, t, d]) => (
              <div key={t} className="rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgb(15_23_42/0.05),0_8px_24px_-12px_rgb(15_23_42/0.12)] ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(15_23_42/0.05),0_16px_32px_-14px_rgb(15_23_42/0.18)]">
                <IconKey icon={I} tone="rose" />
                <p className="mt-4 text-lg font-bold text-slate-900">{t}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="px-4 py-20 sm:py-24">
        <div className="max-w-6xl mx-auto">
          <SectionHead center eyebrow="How it works" title="Three steps. About two minutes." />
          <ol className="relative mt-12 grid md:grid-cols-3 gap-6">
            {/* The line joining the steps (desktop) */}
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-[2.75rem] hidden h-px md:block" style={{ backgroundImage: "linear-gradient(90deg, rgb(16 185 129 / 0.5) 50%, transparent 50%)", backgroundSize: "10px 1px" }} aria-hidden />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative overflow-hidden rounded-3xl bg-white p-7 text-center shadow-[0_1px_2px_rgb(15_23_42/0.05),0_12px_32px_-16px_rgb(15_23_42/0.16)] ring-1 ring-slate-200/80">
                {/* The big faint step number is decoration (the step is also written out): drawn by CSS from data-n, so it
                    is not text that screen readers or contrast checks treat as content. */}
                <span
                  data-n={String(i + 1).padStart(2, "0")}
                  className="pointer-events-none absolute right-4 top-2 select-none text-7xl font-extrabold tracking-tighter text-slate-100 before:content-[attr(data-n)]"
                  aria-hidden
                />
                <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_24px_-8px_rgb(5_150_105/0.65)]" style={{ background: GRADIENT }}>
                  <s.icon className="h-6 w-6" />
                </span>
                <p className="relative mt-5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Step {i + 1}</p>
                <p className="relative mt-1 text-xl font-bold text-slate-900">{s.title}</p>
                <p className="relative mt-2 text-[15px] leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <a href={SAMPLE_LINK_PATH} onClick={() => trackEvent("sample_link_open", { location: "how" })} data-testid="button-how-sample"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 transition hover:bg-emerald-100">
              <Eye className="h-4 w-4" /> Try it: open a sample link <ArrowRight className="h-4 w-4" />
            </a>
            <p className="mt-2 text-xs text-slate-500">Tap through quote, sign and pay, like your client would. Nothing is saved.</p>
          </div>
        </div>
      </section>

      {/* ── What's inside ── */}
      <section id="features" className="px-4 py-20 sm:py-24 bg-gradient-to-b from-slate-50 to-white border-y border-slate-200/70">
        <div className="max-w-6xl mx-auto">
          <SectionHead eyebrow="What you get" title="Everything a deal needs, in one link." />
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="group rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgb(15_23_42/0.05)] ring-1 ring-slate-200/80 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgb(5_150_105/0.3)] hover:ring-emerald-300/70">
                <IconKey icon={f.icon} className="transition-colors group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600" />
                <p className="mt-4 text-lg font-bold text-slate-900">{f.title}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── vs just sending a UPI ID ── */}
      <section id="compare" className="px-4 py-20 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <SectionHead center eyebrow="Compare" title="Why not just send your UPI ID?" text="You can. But the link also gets you everything before the payment." />
          <div className="mt-10 overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgb(15_23_42/0.05),0_20px_48px_-24px_rgb(15_23_42/0.22)] ring-1 ring-slate-200/80">
            <table className="w-full text-[15px]">
              <thead>
                <tr className="border-b border-slate-200/80">
                  <th className="p-3 sm:p-4 text-left font-semibold text-slate-500"><span className="sr-only">What you get</span></th>
                  <th className="w-[4.5rem] sm:w-36 p-3 sm:p-4 text-xs sm:text-sm font-semibold text-slate-500">Only UPI ID</th>
                  <th className="w-[6.25rem] sm:w-40 bg-emerald-50/70 p-3 sm:p-4">
                    <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 sm:px-3 py-1 text-xs font-bold text-white shadow-sm" style={{ background: GRADIENT }}>DealInSec<span className="hidden sm:inline">&nbsp;link</span></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARE.map(([label, a, b]) => (
                  <tr key={label} className="transition-colors hover:bg-slate-50/60">
                    <td className="p-3 sm:p-4 font-medium text-slate-800">{label}</td>
                    <td className="p-3 sm:p-4 text-center">{a ? <YesMark /> : <NoMark />}</td>
                    <td className="bg-emerald-50/70 p-3 sm:p-4 text-center">{b ? <YesMark /> : <NoMark />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── Straight answers about money and signatures ── */}
      <section id="trust" className="px-4 pb-20 sm:pb-24">
        <div className="max-w-6xl mx-auto overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-50 via-white to-teal-50 ring-1 ring-emerald-600/10 shadow-[0_20px_48px_-28px_rgb(5_150_105/0.35)]">
          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-emerald-900/[0.07]">
            {TRUST.map(([I, t, d]) => (
              <div key={t} className="p-7 sm:p-8">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-[0_1px_2px_rgb(15_23_42/0.06),0_6px_14px_-6px_rgb(5_150_105/0.35)] ring-1 ring-emerald-600/10"><I className="h-5 w-5" /></span>
                <p className="mt-4 text-lg font-bold text-slate-900">{t}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="px-4 py-20 sm:py-24 bg-gradient-to-b from-slate-50 to-white border-y border-slate-200/70">
        <div className="max-w-4xl mx-auto">
          <SectionHead center eyebrow="Pricing" title="Pay only when you send a link." text={`${LINK_CREDIT_COPY.rule} No monthly plan.`} />
          <div className="relative mt-10 overflow-hidden rounded-[2rem] bg-white p-7 sm:p-10 shadow-[0_2px_4px_rgb(15_23_42/0.04),0_32px_64px_-28px_rgb(5_150_105/0.4)] ring-1 ring-emerald-600/20" data-testid="landing-pricing-free">
            <div className="absolute inset-x-0 top-0 h-1" style={{ background: GRADIENT }} aria-hidden />
            <div className="grid gap-8 sm:grid-cols-[0.85fr_1.15fr] sm:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/15"><Sparkles className="h-3.5 w-3.5" />Start free</p>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="text-6xl font-extrabold tracking-tight text-slate-900">{LINK_FREE_CREDITS}</span>
                  <span className="text-base font-medium text-slate-500">free links, no card</span>
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2.5" data-testid="landing-pricing-packs">
                  {LINK_PACK_DEFAULTS.map((p) => (
                    <div key={p.units} className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200/80">
                      <p className="text-xs font-semibold text-slate-500">Then {packLabel(p.units)}</p>
                      <p className="text-xl font-extrabold tracking-tight text-slate-900">₹{p.priceRupees}</p>
                    </div>
                  ))}
                </div>
                <PrimaryCta onClick={() => onPrimary("pricing")} className="mt-6 w-full">Start free</PrimaryCta>
                <p className="mt-3 text-xs text-slate-500">{LINK_CREDIT_COPY.noMonthly}</p>
              </div>
              <ul className="grid gap-3 text-[15px] sm:border-l sm:border-slate-100 sm:pl-8">
                {PRICING_ITEMS.map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-slate-700">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-3 w-3" strokeWidth={3} /></span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="px-4 py-20 sm:py-24">
        <div className="max-w-6xl mx-auto grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <SectionHead eyebrow="Questions" title="Straight answers." text="About money, signatures and your client." />
          </div>
          <div className="space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)] ring-1 ring-slate-200/80 transition open:shadow-[0_12px_28px_-16px_rgb(15_23_42/0.2)] open:ring-emerald-300/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45 group-open:bg-emerald-600 group-open:text-white">
                    <Plus className="h-4 w-4" />
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-[15px] leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final call ── */}
      <section className="px-4 pb-20 sm:pb-24">
        <div className="relative isolate mx-auto max-w-5xl overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white shadow-[0_32px_64px_-28px_rgb(4_120_87/0.7)] sm:px-12 sm:py-16" style={{ background: "linear-gradient(135deg, #047857 0%, #059669 45%, #0D9488 100%)" }}>
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-60" style={{ backgroundImage: "linear-gradient(rgb(255 255 255 / 0.08) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.08) 1px, transparent 1px)", backgroundSize: "36px 36px", WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 70%)", maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 70%)" }} aria-hidden />
          <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-white/20 blur-3xl" aria-hidden />
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-balance">Client said yes? Send the link.</h2>
          <p className="mt-4 text-lg text-emerald-50/90">Ready in 2 minutes. Your first {LINK_FREE_CREDITS} links are free.</p>
          <button type="button" onClick={() => onPrimary("final_banner")}
            className="group mt-8 inline-flex h-[52px] items-center gap-2 rounded-xl bg-white px-8 text-[15px] font-bold text-emerald-800 shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_12px_28px_-10px_rgb(2_44_34/0.6)] transition hover:-translate-y-px hover:shadow-[0_16px_36px_-10px_rgb(2_44_34/0.7)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/60">
            Start free <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-emerald-50/90">
            {[`First ${LINK_FREE_CREDITS} links free`, "No app for your client", "No commission"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-200" />{t}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
