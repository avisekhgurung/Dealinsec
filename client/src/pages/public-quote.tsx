/**
 * Public quotation page — no account, no session. Reached at /d/:token.
 *
 * Renders ONLY what /api/public/quotes/:token returns: a frozen, redacted
 * snapshot (shared/quoteShare.ts). There is no live deal data here and no way
 * to reach one — this page never calls an authenticated endpoint.
 */
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { PublicDocFooter } from "@/components/public-doc-footer";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { trackEvent } from "@/lib/analytics";
import { audienceForDealType, brandTermRows, type BrandTerms } from "@shared/audience";
import PublicSignPage from "@/pages/public-sign";
import { AdvancePay, type AdvancePayInfo } from "@/components/deal-link/advance-pay";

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
}

/** Present only on a one-link deal. */
interface Flow {
  agreement: { token: string | null; signed: boolean; signedAt: string | null } | null;
  pay: AdvancePayInfo | null;
  advanceClaimedAt: string | null;
  advanceReceivedAt: string | null;
}

function Steps({ current, withPay }: { current: 1 | 2 | 3 | 4; withPay: boolean }) {
  const steps = withPay ? ["Quote", "Sign", "Pay advance"] : ["Quote", "Sign"];
  return (
    <ol className="flex items-center gap-2 mb-5" data-testid="deal-link-steps">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = current > n;
        const on = current === n;
        return (
          <li key={label} className="flex items-center gap-2 min-w-0">
            <span className={`w-6 h-6 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center ${done ? "bg-emerald-600 text-white" : on ? "border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300" : "border border-neutral-300 dark:border-neutral-700 text-neutral-400"}`}>
              {done ? <Check className="w-3.5 h-3.5" /> : n}
            </span>
            <span className={`text-xs font-semibold truncate ${on ? "text-neutral-900 dark:text-neutral-100" : "text-neutral-500"}`}>{label}</span>
            {n < steps.length && <span className="w-5 sm:w-10 h-px bg-neutral-300 dark:bg-neutral-700" />}
          </li>
        );
      })}
    </ol>
  );
}

const BRAND_GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function fmtDate(iso: string) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** Rendered outside any wouter <Route> (see App.tsx — this page bypasses the
 *  auth check entirely, so it has no route-match context to read a param
 *  from), so the token comes straight out of the URL path instead. */
function tokenFromPath(): string {
  return window.location.pathname.replace(/^\/d\//, "").split(/[/?#]/)[0] ?? "";
}

export default function PublicQuotePage() {
  const [token] = useState(tokenFromPath);
  const [acceptedNow, setAcceptedNow] = useState(false);
  const payRef = useRef<HTMLDivElement>(null);
  const [justSigned, setJustSigned] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery<{ snapshot: Snapshot; acceptedAt: string | null; flow?: Flow }>({
    queryKey: ["/api/public/quotes", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/quotes/${token}`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Not found");
      return res.json();
    },
    retry: false,
  });
  useEffect(() => {
    if (data) trackEvent("public_document_view", { type: "quote", audience: audienceForDealType(data.snapshot?.dealType) });
  }, [!!data]);

  const accept = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/public/quotes/${token}/accept`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Couldn't accept");
      return res.json();
    },
    onSuccess: () => {
      setAcceptedNow(true);
      trackEvent("public_quote_accept", { audience: audienceForDealType(data?.snapshot?.dealType) });
      if (data?.flow) refetch();
    },
  });

  // Right after signing, take the client to the payment step.
  useEffect(() => {
    if (justSigned && data?.flow?.agreement?.signed && payRef.current) payRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [justSigned, data?.flow?.agreement?.signed]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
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
  const flow = data.flow ?? null;
  const withPay = !!(flow && s.advanceMinor);
  const signed = !!flow?.agreement?.signed;
  const step: 1 | 2 | 3 | 4 = !flow ? 1 : !accepted ? 1 : !signed ? 2 : withPay && !flow.advanceReceivedAt ? 3 : 4;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 px-4 py-8 sm:py-14">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <DealinsecLogo size="md" withText />
          <span className="text-xs font-semibold text-neutral-500">{s.quoteNumber} · v{s.version}</span>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl shadow-emerald-900/5 overflow-hidden">
          <div className="h-1.5" style={{ background: BRAND_GRADIENT }} />
          <div className="p-6 sm:p-8">
            {flow && <Steps current={step} withPay={withPay} />}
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">{flow ? "Terms" : "Payment terms"}</p>
                <ul className="space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
                  {s.terms.map((t) => <li key={t}>• {t}</li>)}
                </ul>
              </div>
            )}

            <div className={`mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800 ${flow ? "flex flex-col gap-4" : "flex items-end justify-between"}`}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">{isBrand ? "Total fee" : "Total project fee"}</p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{s.amountLabel}</p>
                {withPay && (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1" data-testid="quote-advance-line">
                    Advance: <span className="font-semibold text-neutral-800 dark:text-neutral-200">{s.advanceLabel}</span> ({s.advancePercent}%) · Balance {s.balanceLabel}
                  </p>
                )}
              </div>
              {!accepted && (
                <button
                  type="button"
                  disabled={accept.isPending}
                  onClick={() => accept.mutate()}
                  data-testid="button-accept-quotation"
                  className={`${flow ? "w-full h-12 justify-center" : "h-11"} px-6 rounded-md text-white text-sm font-bold shadow-md shadow-emerald-500/25 disabled:opacity-60 inline-flex items-center gap-2`}
                  style={{ background: BRAND_GRADIENT }}
                >
                  {accept.isPending ? "Accepting…" : flow ? "Accept & sign" : "Accept Quotation"} {!accept.isPending && <ArrowRight className="w-4 h-4" />}
                </button>
              )}
            </div>
            {accept.isError && <p className="text-xs text-rose-600 mt-2">{(accept.error as Error).message}</p>}

            {flow ? (
              !accepted ? (
                <p className="text-[11px] text-neutral-500 mt-3 text-center sm:text-left">
                  Next: sign the agreement{withPay ? `, then pay ${s.advanceLabel} advance` : ""}. All on this page.
                </p>
              ) : (
                <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300" data-testid="quote-accepted-badge">
                  <ShieldCheck className="w-4 h-4" /> Quote accepted
                </p>
              )
            ) : accepted ? (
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

        {/* Once signed, paying is the next thing to do: it sits right under the quote, above the signed copy. */}
        {flow && signed && withPay && flow.pay && (
          <div id="pay" ref={payRef} className="mt-6 max-w-2xl mx-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl shadow-emerald-900/5 overflow-hidden" data-testid="deal-link-pay-step">
            <div className="h-1.5" style={{ background: BRAND_GRADIENT }} />
            <div className="p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-3">Step 3 · Pay the advance</p>
              <AdvancePay
                token={token}
                pay={flow.pay}
                advanceLabel={s.advanceLabel ?? ""}
                advanceAmount={s.currency === "INR" || !s.currency ? ((s.advanceMinor ?? 0) / 100).toFixed(2) : s.advanceLabel ?? ""}
                balanceLabel={s.balanceLabel}
                issuerName={s.issuerName}
                claimedAt={flow.advanceClaimedAt}
                receivedAt={flow.advanceReceivedAt}
                onClaimed={() => refetch()}
              />
            </div>
          </div>
        )}
        {flow && accepted && (
          <div className="mt-6" data-testid="deal-link-sign-step">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-3">{signed ? "Your signed agreement" : "Step 2 · Sign the agreement"}</p>
            {flow.agreement?.token ? (
              <PublicSignPage token={flow.agreement.token} embedded onSigned={() => { setJustSigned(true); refetch(); }} />
            ) : signed ? (
              <p className="text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Agreement signed</p>
            ) : (
              <p className="text-sm text-neutral-500">{s.issuerName} is getting the agreement ready. Please open this link again in a little while.</p>
            )}
          </div>
        )}


<PublicDocFooter />
      </div>
    </div>
  );
}
