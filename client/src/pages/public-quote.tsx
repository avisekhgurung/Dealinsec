/**
 * Public quotation page — no account, no session. Reached at /d/:token.
 *
 * Renders ONLY what /api/public/quotes/:token returns: a frozen, redacted
 * snapshot (shared/quoteShare.ts). There is no live deal data here and no way
 * to reach one — this page never calls an authenticated endpoint.
 */
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, CheckCircle2, ChevronDown, Download, Eye, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { isSampleToken } from "@shared/sample-link";
import { PublicDocFooter } from "@/components/public-doc-footer";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { trackEvent } from "@/lib/analytics";
import { audienceForDealType, brandTermRows, type BrandTerms } from "@shared/audience";
import PublicSignPage, { fetchPublicAgreement } from "@/pages/public-sign";
import { AdvancePay, type AdvancePayInfo } from "@/components/deal-link/advance-pay";
import { ClientInvoiceList, ClientInvoicePage, type ClientInvoice } from "@/components/deal-link/client-invoice";
import { OwnerPreviewBanner } from "@/components/deal-link/owner-preview-banner";

interface Snapshot {
  issuerName: string;
  clientName: string;
  dealTitle: string;
  dealType: string;
  deliverables: { label: string; quantity: number }[];
  startDate: string;
  endDate: string;
  amountLabel: string;
  terms: string[];
  quoteNumber: string;
  version: number;
  validUntil: string;
  /** Brand collaborations that state any; absent on every other snapshot. */
  brandTerms?: BrandTerms;
  /** One-link deal (server/dealLink.ts): this link goes on to signing and the advance. */
  oneLink?: true;
  currency?: string;
  advancePercent?: number;
  advanceMinor?: number;
  advanceLabel?: string;
  balanceLabel?: string;
  /** This link replaced an earlier one after the deal changed (server/services/sharing.ts). */
  updated?: true;
}

/** Present only on a one-link deal. */
interface Flow {
  agreement: { token: string | null; signed: boolean; signedAt: string | null } | null;
  pay: AdvancePayInfo | null;
  advanceClaimedAt: string | null;
  advanceClaimRef?: string | null;
  advanceReceivedAt: string | null;
  /** The client's invoices, once the freelancer confirmed the advance (server/dealLink.ts clientInvoicesFor). */
  invoices?: ClientInvoice[];
}

function Steps({ current, withPay, fullPay, hint }: { current: 1 | 2 | 3 | 4; withPay: boolean; fullPay?: boolean; hint?: string }) {
  // Short labels so all three fit on a phone; the hint line under them says what the current step is for.
  const steps = withPay ? ["Quote", "Sign", fullPay ? "Pay" : "Pay advance"] : ["Quote", "Sign"];
  return (
    <div className="mb-5">
    <ol className="flex items-center gap-2" data-testid="deal-link-steps">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = current > n;
        const on = current === n;
        return (
          <li key={label} className="flex items-center gap-2 min-w-0">
            <span className={`w-6 h-6 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center ${done ? "bg-emerald-600 dark:bg-emerald-500 text-white dark:text-emerald-950" : on ? "border-2 border-emerald-600 dark:border-emerald-400 text-emerald-700 dark:text-emerald-300 dark:shadow-[0_0_14px_-2px_hsl(158_85%_50%/0.7)]" : "border border-neutral-300 dark:border-white/15 text-neutral-400"}`}>
              {done ? <Check className="w-3.5 h-3.5" /> : n}
            </span>
            <span className={`text-xs font-semibold truncate ${on ? "text-neutral-900 dark:text-neutral-100" : "text-neutral-500"}`}>{label}</span>
            {n < steps.length && <span className={`w-5 sm:w-10 h-px ${done ? "bg-emerald-500/70" : "bg-neutral-300 dark:bg-white/15"}`} />}
          </li>
        );
      })}
    </ol>
    {hint && <p className="mt-2 text-xs text-neutral-500" data-testid="deal-link-step-hint">{hint}</p>}
    </div>
  );
}

const BRAND_GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function fmtDate(iso: string) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** The ready "Not included: …" term, shown on its own so the client sees it before the terms. */
const NOT_INCLUDED = /^Not included:\s*(.+?)\.?$/i;

function QuoteDetails({ s }: { s: Snapshot }) {
  const termRows = brandTermRows(s.brandTerms);
  const notIncluded = s.terms.map((t) => t.match(NOT_INCLUDED)?.[1]).find(Boolean);
  const terms = s.terms.filter((t) => !NOT_INCLUDED.test(t));
  return (
    <div className="space-y-3" data-testid="quote-details">
      <div className="rounded-2xl border border-neutral-200 dark:border-white/[0.08] dark:bg-white/[0.025] p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">What you get</p>
        <ul className="space-y-1.5">
          {s.deliverables.map((d) => (
            <li key={d.label} className="text-sm flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span>{d.quantity > 1 ? `${d.quantity} × ` : ""}{d.label}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-3">{fmtDate(s.startDate)} – {fmtDate(s.endDate)}</p>
        {notIncluded && (
          <div className="mt-3 border-t border-neutral-200 pt-3" data-testid="quote-not-included">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">Not included</p>
            <p className="text-sm text-neutral-700">{notIncluded.charAt(0).toUpperCase() + notIncluded.slice(1)}</p>
          </div>
        )}
      </div>
      {termRows.length > 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4" data-testid="quote-brand-terms">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Usage, exclusivity &amp; approval</p>
          <dl className="space-y-2 text-sm">
            {termRows.map((r) => (
              <div key={r.key}>
                <dt className="text-[11px] font-semibold text-neutral-500">{r.label}</dt>
                <dd className="text-neutral-700 dark:text-neutral-300">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {/* Open from the start: the client should read the terms before accepting, not find them behind a tap. */}
      {terms.length > 0 && (
        <details open className="group rounded-2xl border border-neutral-200 dark:border-white/[0.08] dark:bg-white/[0.025]" data-testid="quote-terms">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-4 py-3 flex items-center justify-between text-sm font-semibold">
            Simple terms ({terms.length})
            <ChevronDown className="w-4 h-4 text-neutral-500 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="px-4 pb-4 space-y-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            {terms.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-emerald-500" /><span>{t}</span></li>)}
          </ul>
        </details>
      )}
      <p className="text-[11px] text-neutral-500">Valid until {s.validUntil}</p>
    </div>
  );
}

/** The sample link's top banner: says plainly that nothing here is real, and how to make a real one. */
function SampleBanner() {
  return (
    <div className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-300/60" data-testid="sample-banner">
      <p className="flex items-center gap-2 text-sm font-bold text-amber-900"><Eye className="h-4 w-4" /> Sample link</p>
      <p className="mt-0.5 text-xs leading-relaxed text-amber-900/80">This is what your client sees. Try every step: nothing is saved or sent, and no money moves.</p>
    </div>
  );
}

/** Above the signature (29 Nov 2026): what signing leads to, so the payment step is never a surprise. */
function AfterSignSteps({ s, withPay, fullPay }: { s: Snapshot; withPay: boolean; fullPay: boolean }) {
  const lines = [
    "Sign below. Your signed copy is emailed to you, and you can download it right away.",
    ...(withPay ? [
      `Pay the ${s.advanceLabel} ${fullPay ? "payment" : "advance"} straight to ${s.issuerName} by UPI. DealInSec does not collect or hold it.`,
      `${s.issuerName} confirms they got it. Then your invoice is on this link and sent to your email.`,
    ] : [`${s.issuerName} can then start the work.`]),
  ];
  return (
    <div className="mb-5 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4" data-testid="after-sign-steps">
      <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">What happens after you sign</p>
      <ol className="mt-2 space-y-1.5">
        {lines.map((t, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-snug text-neutral-700">
            <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** After the sample's last step: the visitor has seen it all, so offer the real thing. */
function SampleEnd() {
  return (
    <div className="mt-5 rounded-2xl p-5 text-center text-white shadow-[0_16px_36px_-16px_rgb(5_150_105/0.7)]" style={{ background: BRAND_GRADIENT }} data-testid="sample-end">
      <p className="text-lg font-bold">That's the whole flow for your client.</p>
      <p className="mt-1 text-sm text-emerald-50/90">Make your own link in about 2 minutes. Your first 5 links are free.</p>
      <a href="/auth?mode=signup&ref=sample_link" data-testid="button-sample-signup" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-emerald-800 shadow-md">
        Make my own link <ArrowRight className="h-4 w-4" />
      </a>
    </div>
  );
}

/**
 * The one-link deal, as the client sees it: ONE card, ONE step at a time (quote → sign → pay → done). Finished
 * steps fold into a single line; the quote stays one tap away under "View quote".
 */
function OneLinkView(props: {
  token: string; s: Snapshot; flow: Flow; accepted: boolean; sample?: boolean;
  /** The freelancer's own look at their link (server/owner-preview.ts): every step works, nothing is saved. */
  preview?: boolean;
  accepting: boolean; acceptError: string | null; onAccept: () => void; onSigned: () => void; onClaimed: () => void;
}) {
  const { s, flow, accepted } = props;
  const withPay = !!s.advanceMinor;
  // Full payment up front: the whole price, so the client is never told about an "advance" or a ₹0 balance.
  const fullPay = withPay && (s.advancePercent ?? 0) >= 100;
  const payWord = fullPay ? "payment" : "advance";
  // Signed on this visit: move to payment at once instead of waiting for the reload (no blink).
  const [signedNow, setSignedNow] = useState(false);
  const signed = !!flow.agreement?.signed || signedNow;
  // Load the agreement while the client reads the quote, so "Accept" opens it instantly.
  const qc = useQueryClient();
  const agreementToken = flow.agreement?.token ?? null;
  useEffect(() => {
    if (agreementToken && !flow.agreement?.signed) void qc.prefetchQuery({ queryKey: ["/api/public/agreements", agreementToken], queryFn: () => fetchPublicAgreement(agreementToken) });
  }, [agreementToken]);
  const done = signed && (!withPay || !!flow.advanceReceivedAt);
  const step: 1 | 2 | 3 | 4 = !accepted ? 1 : !signed ? 2 : done ? 4 : 3;
  const [showQuote, setShowQuote] = useState(false);
  // The sample's "I have paid" was tapped: show what comes next for a real client, then the sign-up card.
  const [sampleClaimed, setSampleClaimed] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(step);
  useEffect(() => {
    // A step just changed on this visit: bring the new step into view (the card's top).
    if (step !== firstStep.current) { firstStep.current = step; setShowQuote(false); topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }, [step]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-transparent px-4 py-6 sm:py-12">
      <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto" ref={topRef}>
        {props.sample && <SampleBanner />}
        {props.preview && <OwnerPreviewBanner clientName={s.clientName} />}
        <div className="flex items-center justify-between mb-5">
          <DealinsecLogo size="sm" withText />
          <span className="text-[11px] font-semibold text-neutral-400">{s.quoteNumber}</span>
        </div>

        <div className="relative rounded-3xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[hsl(224_34%_7%/0.72)] dark:backdrop-blur-xl shadow-xl shadow-emerald-900/5 dark:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06),0_30px_80px_-30px_hsl(158_85%_40%/0.35)] overflow-hidden" data-testid="deal-link-card">
          <div className="h-1.5" style={{ background: BRAND_GRADIENT }} />
          <div className="p-5 sm:p-7 lg:p-10">
            <Steps current={step} withPay={withPay} fullPay={fullPay} hint={
              step === 1 ? "See exactly what you will get, and the price."
                : step === 2 ? "Read the agreement and sign online."
                : step === 3 ? `Pay ${s.advanceLabel ?? ""} straight to ${s.issuerName}. DealInSec takes no cut.`
                : undefined
            } />

            <p className="text-xs text-neutral-500">{s.issuerName} · for {s.clientName}</p>
            <h1 className="text-2xl sm:text-[1.75rem] font-bold tracking-tight text-balance mt-0.5">{s.dealTitle}</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1" data-testid="quote-advance-line">
              Total <span className="font-bold text-neutral-900 dark:text-neutral-100 tabular-nums">{s.amountLabel}</span>
              {withPay && !fullPay && <> · Advance <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{s.advanceLabel}</span></>}
            </p>

            <div key={step} className="dis-rise mt-5 pt-5 border-t border-neutral-200 dark:border-white/[0.07]">
              {step === 1 && (
                <div className="space-y-4" data-testid="deal-link-quote-step">
                  {s.updated && (
                    // The deal changed after an earlier link went out: impossible to miss before accepting again.
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4" data-testid="quote-updated">
                      <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <div>
                        <p className="text-sm font-bold text-amber-900">Quote updated</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-amber-900/80">{s.issuerName} changed this quote after sending an earlier link. Please read it again before you accept. The earlier link no longer works.</p>
                      </div>
                    </div>
                  )}
                  {withPay && (
                    // The money first, in plain words (29 Nov 2026): what to pay now and what after the work.
                    <div className="grid grid-cols-2 gap-2.5" data-testid="quote-money">
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                        <p className="text-xs font-semibold text-emerald-800">{fullPay ? "Pay before work" : "Pay now (advance)"}</p>
                        <p className="text-2xl font-extrabold tracking-tight tabular-nums text-emerald-700">{fullPay ? s.amountLabel : s.advanceLabel}</p>
                      </div>
                      <div className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
                        <p className="text-xs font-semibold text-neutral-600">Pay after work</p>
                        <p className="text-2xl font-extrabold tracking-tight tabular-nums text-neutral-900">{fullPay ? "Nothing" : s.balanceLabel}</p>
                      </div>
                    </div>
                  )}
                  <QuoteDetails s={s} />
                  <button
                    type="button"
                    disabled={props.accepting}
                    onClick={props.onAccept}
                    data-testid="button-accept-quotation"
                    className="gradient-btn w-full h-[52px] rounded-xl text-white text-[15px] font-bold disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {props.accepting ? "Saving…" : "I agree, continue"} {!props.accepting && <ArrowRight className="w-4 h-4" />}
                  </button>
                  {props.acceptError && <p className="text-xs text-rose-600">{props.acceptError}</p>}
                  <p className="text-xs text-neutral-500 text-center">Next: sign{withPay ? `, then pay ${s.advanceLabel}${fullPay ? "" : " advance"}` : ""}. All here.</p>
                  <p className="text-[11px] text-neutral-400 text-center" data-testid="quote-trust-cues">No app or account needed. Your agreement and invoice stay on this link.</p>
                </div>
              )}

              {step === 2 && (
                <div data-testid="deal-link-sign-step">
                  {flow.agreement?.token && <AfterSignSteps s={s} withPay={withPay} fullPay={fullPay} />}
                  {flow.agreement?.token ? (
                    <PublicSignPage token={flow.agreement.token} embedded preview={props.preview} onSigned={() => { setSignedNow(true); props.onSigned(); }} />
                  ) : (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">{s.issuerName} is getting the agreement ready. Please open this link again in a little while.</p>
                  )}
                </div>
              )}

              {step === 3 && flow.pay && (
                <div data-testid="deal-link-pay-step">
                  {!flow.advanceReceivedAt && (
                    // The signed copy first, before money (29 Nov 2026): the client has their agreement whatever happens next.
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3" data-testid="signed-before-pay">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800"><CheckCircle2 className="h-4 w-4" /> Agreement signed</p>
                      {flow.agreement?.token && !props.sample && !props.preview && (
                        <a href={`/s/${flow.agreement.token}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline" data-testid="link-download-signed">
                          <Download className="h-4 w-4" /> Signed copy
                        </a>
                      )}
                    </div>
                  )}
                  <AdvancePay
                    token={props.token}
                    pay={flow.pay}
                    advanceLabel={s.advanceLabel ?? ""}
                    advanceAmount={s.currency === "INR" || !s.currency ? ((s.advanceMinor ?? 0) / 100).toFixed(2) : s.advanceLabel ?? ""}
                    balanceLabel={fullPay ? undefined : s.balanceLabel}
                    full={fullPay}
                    issuerName={s.issuerName}
                    claimedAt={flow.advanceClaimedAt}
                    claimRef={flow.advanceClaimRef ?? null}
                    dealTitle={s.dealTitle}
                    receivedAt={flow.advanceReceivedAt}
                    onClaimed={() => { if (props.sample) setSampleClaimed(true); props.onClaimed(); }}
                    sample={props.sample}
                    preview={props.preview}
                  />
                  {props.sample && sampleClaimed && <SampleEnd />}
                </div>
              )}
              {step === 3 && !flow.pay && signedNow && (
                <div className="py-12 flex flex-col items-center justify-center gap-3" data-testid="pay-loading">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                  <p className="text-sm text-neutral-500">Signed. Opening payment…</p>
                </div>
              )}
              {step === 3 && !flow.pay && !signedNow && (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">{s.issuerName} will tell you how to pay the {s.advanceLabel} {payWord}.</p>
              )}

              {step === 4 && (
                <div className="text-center py-2" data-testid="deal-link-done">
                  <span className="mx-auto w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-500/15 dark:ring-1 dark:ring-emerald-400/40 dark:shadow-[0_0_40px_-6px_hsl(158_85%_50%/0.6)] flex items-center justify-center"><Check className="w-7 h-7 text-emerald-600 dark:text-emerald-300" /></span>
                  <p className="text-lg font-bold mt-3">All done</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                    {withPay ? `${s.issuerName} got your ${s.advanceLabel} ${payWord}. Work can start.` : `Agreement signed. ${s.issuerName} can start work.`}
                  </p>
                  {withPay && !fullPay && s.balanceLabel && <p className="text-xs text-neutral-500 mt-2">Balance {s.balanceLabel}, as written in the agreement.</p>}
                  <ClientInvoiceList token={props.token} invoices={flow.invoices ?? []} />
                </div>
              )}
            </div>

            {step > 1 && (
              <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-white/[0.07] flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <span className="flex basis-full sm:basis-auto items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold" data-testid="quote-accepted-badge"><ShieldCheck className="w-4 h-4" /> {signed ? "Accepted and signed" : "Quote accepted"}</span>
                <button type="button" onClick={() => setShowQuote((v) => !v)} className="font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100" data-testid="button-view-quote">
                  {showQuote ? "Hide quote" : "View quote"}
                </button>
                {signed && flow.agreement?.token && !props.sample && !props.preview && (
                  <a href={`/s/${flow.agreement.token}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100" data-testid="link-signed-agreement">Signed agreement</a>
                )}
              </div>
            )}
            {step > 1 && showQuote && <div className="mt-4"><QuoteDetails s={s} /></div>}
          </div>
        </div>

        <PublicDocFooter />
      </div>
    </div>
  );
}

/** Rendered outside any wouter <Route> (see App.tsx — this page bypasses the
 *  auth check entirely, so it has no route-match context to read a param
 *  from), so the token comes straight out of the URL path instead. */
function tokenFromPath(): string {
  return window.location.pathname.replace(/^\/d\//, "").split(/[/?#]/)[0] ?? "";
}

/** /d/<token>/invoice/<number>: the client's invoice page. Null on the link itself. */
function invoiceNumberFromPath(): string | null {
  const m = window.location.pathname.match(/^\/d\/[^/]+\/invoice\/([^/?#]+)/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return null; }
}

export default function PublicQuotePage() {
  const [token] = useState(tokenFromPath);
  const [invoiceNumber] = useState(invoiceNumberFromPath);
  const [acceptedNow, setAcceptedNow] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery<{ snapshot: Snapshot; acceptedAt: string | null; flow?: Flow; ownerPreview?: boolean }>({
    queryKey: ["/api/public/quotes", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/quotes/${token}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw Object.assign(new Error(body?.error || "Not found"), { cancelledBy: body?.cancelled ? String(body.issuerName || "") : null });
      }
      return res.json();
    },
    retry: false,
  });
  useEffect(() => {
    if (data && !isSampleToken(token) && !data.ownerPreview) trackEvent("public_document_view", { type: "quote", audience: audienceForDealType(data.snapshot?.dealType) });
  }, [!!data]);

  const accept = useMutation({
    mutationFn: async () => {
      // The freelancer's own preview moves on without saving anything (the server refuses it anyway).
      if (data?.ownerPreview) return { ok: true, preview: true };
      const res = await fetch(`/api/public/quotes/${token}/accept`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Couldn't accept");
      return res.json();
    },
    onSuccess: () => {
      setAcceptedNow(true);
      if (data?.ownerPreview) return;
      if (!isSampleToken(token)) trackEvent("public_quote_accept", { audience: audienceForDealType(data?.snapshot?.dealType) });
      if (data?.flow) refetch();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  const cancelledBy = (error as { cancelledBy?: string | null } | null)?.cancelledBy;
  if (isError && cancelledBy != null) {
    // The freelancer cancelled this link (server/dealLink.ts): say who to ask for a new one.
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-50 px-4 text-center" data-testid="deal-link-cancelled">
        <DealinsecLogo size="md" withText />
        <p className="text-lg font-semibold mt-2">This link is no longer available</p>
        <p className="text-sm text-neutral-500 max-w-sm">
          {cancelledBy ? `Please contact ${cancelledBy} for a new quote.` : "Please contact the sender for a new quote."} Nothing here was paid or signed.
        </p>
        <PublicDocFooter />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-50 dark:bg-neutral-950 px-4 text-center">
        <DealinsecLogo size="md" withText />
        <p className="text-lg font-semibold mt-2">This quotation link isn&apos;t available</p>
        <p className="text-sm text-neutral-500 max-w-sm">
          It may have been revoked, or replaced by a newer version. Ask the sender for a fresh link.
        </p>
        <PublicDocFooter />
      </div>
    );
  }

  const s = data.snapshot;
  const accepted = acceptedNow || !!data.acceptedAt;
  const isBrand = audienceForDealType(s.dealType) === "brand_collaboration";
  const termRows = brandTermRows(s.brandTerms);
  if (data.flow && invoiceNumber) {
    const inv = (data.flow.invoices ?? []).find((i) => i.number === invoiceNumber);
    if (inv) return <ClientInvoicePage token={token} invoice={inv} />;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-50 px-4 text-center">
        <DealinsecLogo size="md" withText />
        <p className="text-lg font-semibold mt-2">This invoice isn&apos;t available</p>
        <a href={`/d/${token}`} className="text-sm font-semibold text-emerald-700 hover:underline">Open the deal link</a>
      </div>
    );
  }

  if (data.flow) {
    return (
      <OneLinkView
        token={token}
        s={s}
        flow={data.flow}
        accepted={accepted}
        sample={isSampleToken(token)}
        preview={!!data.ownerPreview}
        accepting={accept.isPending}
        acceptError={accept.isError ? (accept.error as Error).message : null}
        onAccept={() => accept.mutate()}
        onSigned={() => refetch()}
        onClaimed={() => refetch()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 px-4 py-8 sm:py-14">
      <div className="max-w-2xl mx-auto">
        {data.ownerPreview && <OwnerPreviewBanner clientName={s.clientName} />}
        <div className="flex items-center justify-between mb-6">
          <DealinsecLogo size="md" withText />
          <span className="text-xs font-semibold text-neutral-500">{s.quoteNumber} · v{s.version}</span>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl shadow-emerald-900/5 overflow-hidden">
          <div className="h-1.5" style={{ background: BRAND_GRADIENT }} />
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1">Quotation</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">{s.dealTitle}</h1>
            <p className="text-sm text-neutral-500 mt-1">Prepared for {s.clientName} · by {s.issuerName}</p>
            {s.brandTerms?.campaign && (
              <p className="text-sm text-neutral-500 mt-0.5">Campaign: {s.brandTerms.campaign}</p>
            )}

            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Deliverables</p>
                <ul className="space-y-1.5">
                  {s.deliverables.map((d) => (
                    <li key={d.label} className="text-sm flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{d.quantity > 1 ? `${d.quantity} × ` : ""}{d.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Timeline</p>
                <p className="text-sm">{fmtDate(s.startDate)} – {fmtDate(s.endDate)}</p>
                <p className="text-[11px] text-neutral-500 mt-3">Valid until {s.validUntil}</p>
              </div>
            </div>

            {termRows.length > 0 && (
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 mt-4" data-testid="quote-brand-terms">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Usage, exclusivity &amp; approval</p>
                <dl className="space-y-2 text-sm">
                  {termRows.map((r) => (
                    <div key={r.key}>
                      <dt className="text-[11px] font-semibold text-neutral-500">{r.label}</dt>
                      <dd className="text-neutral-700 dark:text-neutral-300">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {s.terms.length > 0 && (
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 mt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Payment terms</p>
                <ul className="space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
                  {s.terms.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-emerald-500" /><span>{t}</span></li>)}
                </ul>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex items-end justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">{isBrand ? "Total fee" : "Total project fee"}</p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{s.amountLabel}</p>
              </div>
              {!accepted && (
                <button
                  type="button"
                  disabled={accept.isPending}
                  onClick={() => accept.mutate()}
                  data-testid="button-accept-quotation"
                  className={`h-11 px-6 rounded-md text-white text-sm font-bold shadow-md shadow-emerald-500/25 disabled:opacity-60 inline-flex items-center gap-2`}
                  style={{ background: BRAND_GRADIENT }}
                >
                  {accept.isPending ? "Accepting…" : "Accept Quotation"} {!accept.isPending && <ArrowRight className="w-4 h-4" />}
                </button>
              )}
            </div>
            {accept.isError && <p className="text-xs text-rose-600 mt-2">{(accept.error as Error).message}</p>}

            {accepted ? (
              <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-4" data-testid="quote-accepted-badge">
                <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4" /> Quotation accepted
                </p>
                <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1">
                  Your approval has been recorded and {s.issuerName} has been notified.
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mt-3">Next step</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                  {s.issuerName} can now prepare the agreement for your review and electronic signature.
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-neutral-500 mt-3 text-center sm:text-left">
                Accepting confirms your approval of this quotation. The agreement will be provided separately for review and electronic signing.
              </p>
            )}
          </div>
        </div>

        <PublicDocFooter />
      </div>
    </div>
  );
}
