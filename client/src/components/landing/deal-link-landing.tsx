/**
 * The homepage while the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN).
 *
 * One promise: get a signed agreement and the advance before you start work. Every claim here must stay true:
 *   - the client pays the freelancer DIRECTLY (UPI or the freelancer's own link); DealInSec never holds money;
 *   - the signature is electronic acceptance with an audit record, NOT Aadhaar eSign;
 *   - templates are general wording, not legal advice;
 *   - free today; nothing is promised about future prices beyond "we'll tell you first".
 * No invented customers, numbers or testimonials.
 */
import { DEAL_LINK_AUDIENCE, DEAL_LINK_FAQ, DEAL_LINK_LEAD, DEAL_LINK_MADE_FOR, DEAL_LINK_STEPS } from "@shared/deal-link-copy";
import { UpiAppLogo } from "@/components/deal-link/upi-app-logos";
import { ArrowRight, Briefcase, Check, CheckCircle2, FileSignature, IndianRupee, MessageCircle, PenLine, Receipt, ShieldCheck, Wallet, X } from "lucide-react";

const GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function PhoneMock() {
  return (
    <div className="relative mx-auto w-[280px] sm:w-[300px]" aria-hidden>
      <div className="rounded-[2.2rem] border-[10px] border-neutral-900 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl shadow-emerald-900/20 overflow-hidden">
        <div className="px-4 pt-4 pb-5 space-y-3 text-neutral-900 dark:text-neutral-100">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold">
            {["Quote", "Sign", "Pay advance"].map((l, i) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${i < 2 ? "bg-emerald-600 text-white" : "border-2 border-emerald-600 text-emerald-700"}`}>{i < 2 ? "✓" : "3"}</span>
                <span className={i === 2 ? "" : "text-neutral-500"}>{l}</span>
                {i < 2 && <span className="w-3 h-px bg-neutral-300" />}
              </span>
            ))}
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Quotation</p>
          <p className="text-base font-bold leading-tight">Website for Asha Clinic</p>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-2.5 text-[11px] space-y-1">
            <p className="flex gap-1.5"><Check className="w-3 h-3 text-emerald-600 mt-0.5" />Design and build, up to 5 pages</p>
            <p className="flex gap-1.5"><Check className="w-3 h-3 text-emerald-600 mt-0.5" />2 rounds of revisions</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-2.5">
            <FileSignature className="w-4 h-4 text-emerald-600" />
            <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">Signed by Asha</p>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Advance payment</p>
            <p className="text-2xl font-bold text-emerald-600 tabular-nums">₹15,000</p>
            <p className="text-[11px] text-neutral-500">Pay to Rahul Designs</p>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([["gpay", "GPay"], ["phonepe", "PhonePe"], ["paytm", "Paytm"]] as const).map(([id, l]) => (
              <div key={l} className="h-10 rounded-lg border border-neutral-200 dark:border-neutral-700 flex items-center justify-center gap-1 text-[10px] font-bold">
                <UpiAppLogo id={id} size={20} />{l}
              </div>
            ))}
          </div>
          <p className="text-[9px] text-center text-neutral-400">Money goes straight to Rahul Designs.</p>
        </div>
      </div>
    </div>
  );
}

const STEP_ICONS = [PenLine, MessageCircle, Wallet];
const STEPS = DEAL_LINK_STEPS.map((st, i) => ({ ...st, icon: STEP_ICONS[i] ?? PenLine }));

const FEATURES = [
  { icon: Receipt, title: "Ready formats", text: "Website, design, photos, video, writing, apps, ads, or any other work. Change anything." },
  { icon: ShieldCheck, title: "Everything in writing", text: "How many changes, what is not included, advance, balance, late fee. No confusion later." },
  { icon: FileSignature, title: "Sign on phone", text: "Client signs with a finger. You both get a PDF copy." },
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
  ["Free", true, true],
];

const FAQ = DEAL_LINK_FAQ;

export function DealLinkLanding({ onPrimary }: { onPrimary: (ref: string) => void }) {
  return (
    <>
      {/* ── Hero ── */}
      <section id="top" className="px-4 pt-10 pb-14 sm:pt-16 sm:pb-20">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">{DEAL_LINK_AUDIENCE}</p>
            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-balance leading-[1.05]" data-testid="landing-hero-title">
              Get the advance <span className="bg-clip-text text-transparent" style={{ backgroundImage: GRADIENT }}>before</span> you start work.
            </h1>
            <p className="mt-5 text-lg text-neutral-600 dark:text-neutral-300 max-w-xl">
              {DEAL_LINK_LEAD}
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button type="button" onClick={() => onPrimary("hero")} data-testid="button-hero-primary" className="h-12 px-6 rounded-xl text-white font-bold shadow-lg shadow-emerald-600/25 inline-flex items-center justify-center gap-2" style={{ background: GRADIENT }}>
                Start free <ArrowRight className="w-4 h-4" />
              </button>
              <a href="#how" className="h-12 px-6 rounded-xl border border-neutral-300 dark:border-neutral-700 font-semibold inline-flex items-center justify-center hover:bg-neutral-50 dark:hover:bg-neutral-900">See how it works</a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              {["Free, no card", "Money comes to you directly", "No app needed for client"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" />{t}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400 max-w-xl" data-testid="landing-made-for">
              <span className="font-semibold text-neutral-700 dark:text-neutral-300">Made for:</span> {DEAL_LINK_MADE_FOR.join(" · ")}
            </p>
          </div>
          <PhoneMock />
        </div>
      </section>

      {/* ── The problem ── */}
      <section id="why" className="px-4 py-14 bg-neutral-50 dark:bg-neutral-900/50 border-y border-neutral-200/70 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-balance">Client said "OK" on WhatsApp. Then what?</h2>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400 max-w-2xl">Most payment problems start before the work starts.</p>
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            {[
              ["Nothing in writing", "Later the client says 5 changes were included. You said 2."],
              ["Shy to ask for advance", "So you start without it. Now the link asks for you."],
              ["Chasing payment", "Work done, but money comes \"next week\". With advance, you are already paid for the start."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5">
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1.5">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="px-4 py-16">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-8 grid md:grid-cols-3 gap-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6">
                <span className="w-10 h-10 rounded-xl text-white flex items-center justify-center" style={{ background: GRADIENT }}><s.icon className="w-5 h-5" /></span>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Step {i + 1}</p>
                <p className="font-semibold text-lg mt-0.5">{s.title}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── What's inside ── */}
      <section id="features" className="px-4 py-16 bg-neutral-50 dark:bg-neutral-900/50 border-y border-neutral-200/70 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">What you get</h2>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5">
                <f.icon className="w-5 h-5 text-emerald-600" />
                <p className="font-semibold mt-3">{f.title}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── vs just sending a UPI ID ── */}
      <section id="compare" className="px-4 py-16">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-balance">Why not just send your UPI ID?</h2>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400">You can. But the link also gets you everything before the payment.</p>
          <div className="mt-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-900">
                <tr><th className="text-left font-semibold p-3"> </th><th className="p-3 font-semibold">Only UPI ID</th><th className="p-3 font-semibold text-emerald-700 dark:text-emerald-300">DealInSec link</th></tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {COMPARE.map(([label, a, b]) => (
                  <tr key={label}>
                    <td className="p-3">{label}</td>
                    <td className="p-3 text-center">{a ? <Check className="w-4 h-4 text-emerald-600 inline" aria-label="Yes" /> : <X className="w-4 h-4 text-neutral-400 inline" aria-label="No" />}</td>
                    <td className="p-3 text-center">{b ? <Check className="w-4 h-4 text-emerald-600 inline" aria-label="Yes" /> : <X className="w-4 h-4 text-neutral-400 inline" aria-label="No" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── Straight answers about money and signatures ── */}
      <section id="trust" className="px-4 py-14 bg-neutral-50 dark:bg-neutral-900/50 border-y border-neutral-200/70 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-4">
          {[
            [Wallet, "Money comes to you", "Client pays you directly. DealInSec never touches it and takes no cut."],
            [FileSignature, "Online signature", "Client signs online and we save the proof. It is not Aadhaar eSign."],
            [ShieldCheck, "Simple terms", "Ready terms you can edit. Not legal advice. For big projects, ask a lawyer."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Wallet;
            return (
              <div key={t as string} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5">
                <I className="w-5 h-5 text-emerald-600" />
                <p className="font-semibold mt-3">{t as string}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{d as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold tracking-tight">Pricing</h2>
          <div className="mt-8 rounded-3xl border-2 border-emerald-500/40 p-8 text-left shadow-xl shadow-emerald-900/5" data-testid="landing-pricing-free">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Free</p>
            <p className="text-4xl font-extrabold mt-1">₹0 <span className="text-base font-medium text-neutral-500">no card needed</span></p>
            <ul className="mt-5 grid sm:grid-cols-2 gap-2 text-sm">
              {["Quote, sign and advance in one link", "Ready formats for common work", "UPI button and QR code", "Advance and balance invoices", "PDF copy for you and client", "Send and remind on WhatsApp"].map((t) => (
                <li key={t} className="flex items-start gap-2"><Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />{t}</li>
              ))}
            </ul>
            <button type="button" onClick={() => onPrimary("pricing")} className="mt-6 w-full h-12 rounded-xl text-white font-bold inline-flex items-center justify-center gap-2" style={{ background: GRADIENT }}>
              Start free <ArrowRight className="w-4 h-4" />
            </button>
            <p className="mt-3 text-xs text-neutral-500 text-center">If we add paid plans later, we will tell you first.</p>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="px-4 py-16 bg-neutral-50 dark:bg-neutral-900/50 border-t border-neutral-200/70 dark:border-neutral-800">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">Questions</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5">
                <summary className="cursor-pointer list-none font-semibold flex items-center justify-between gap-3">{f.q}<span className="text-emerald-600 group-open:rotate-45 transition-transform text-xl leading-none">+</span></summary>
                <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final call ── */}
      <section className="px-4 py-16">
        <div className="max-w-4xl mx-auto rounded-3xl p-8 sm:p-12 text-white text-center" style={{ background: GRADIENT }}>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">Client said yes? Send the link.</h2>
          <p className="mt-3 text-emerald-50/90">Ready in 2 minutes. Free.</p>
          <button type="button" onClick={() => onPrimary("final_banner")} className="mt-6 h-12 px-7 rounded-xl bg-white text-emerald-800 font-bold inline-flex items-center gap-2">
            Start free <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </>
  );
}

