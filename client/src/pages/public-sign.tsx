/**
 * Public agreement signing page — no account, no session. Reached at /s/:token.
 *
 * Renders ONLY /api/public/agreements/:token's frozen, redacted snapshot.
 * Signing posts a name, an optional email, a drawn signature and an explicit
 * consent checkbox; the server sets contracts.status="Signed" the same way
 * the existing manual proof-upload path already does.
 */
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Check, CheckCircle2, ChevronDown, Download, FileSignature, Loader2, RotateCw, ShieldCheck } from "lucide-react";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { trackEvent } from "@/lib/analytics";
import { isSampleToken } from "@shared/sample-link";
import { SignatureInput } from "@/components/signature-input";
import { PublicDocFooter } from "@/components/public-doc-footer";
import { PublicAgreementDoc, type PublicAgreementSnapshot } from "@/components/document/public-agreement-doc";
import { notADscPhrase } from "@shared/agreementClauses";
import { audienceForDealType } from "@shared/audience";
import { httpErrorStatus } from "@shared/http-error-kind";
import { OwnerPreviewBanner } from "@/components/deal-link/owner-preview-banner";

/** Everything the compact summary cards read, plus everything
 *  PublicAgreementDoc needs to render the full official document — one
 *  response, one type, so the two views can never see different data. */
interface Snapshot extends PublicAgreementSnapshot {
  amountLabel: string;
}

const BRAND_GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function fmtDate(iso: string) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function tokenFromPath(): string {
  return window.location.pathname.replace(/^\/s\//, "").split(/[/?#]/)[0] ?? "";
}

/** Also rendered INSIDE the one-link deal page (public-quote.tsx) as its signing step: `embedded` drops the page
 *  chrome (full-height background, logo, footer) and `onSigned` lets that page move on to the advance. */
/** One fetch for an agreement link, shared with the one-link page so it can load the agreement ahead of time. */
export async function fetchPublicAgreement(token: string) {
  const res = await fetch(`/api/public/agreements/${token}`);
  // "STATUS: body", like the app's own queries, so the screen can tell a
  // dead link (404) from a rate limit (429) from a failure to load.
  if (!res.ok) throw new Error(`${res.status}: ${await res.text().catch(() => "")}`);
  return res.json();
}

export default function PublicSignPage(props: { token?: string; embedded?: boolean; onSigned?: () => void; preview?: boolean } = {}) {
  const [token] = useState(() => props.token ?? tokenFromPath());
  const embedded = !!props.embedded;
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [justSigned, setJustSigned] = useState(false);
  // The whole agreement, as it will print, before signing (the signed copy shows it after).
  const [showFull, setShowFull] = useState(false);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<{
    snapshot: Snapshot;
    signed: boolean;
    signedAt: string | null;
    signerName: string | null;
    signerEmail: string | null;
    /** Only ever present once this agreement is signed — the client's own
     *  signature, returned so their document still renders correctly after a
     *  page reload, when the locally-drawn `signatureDataUrl` state is gone. */
    signatureDataUrl: string | null;
    documentIntegrity: "verified" | "unavailable" | "mismatch" | null;
    /** The freelancer signed in to the workspace that owns this link (server/owner-preview.ts). */
    ownerPreview?: boolean;
  }>({
    queryKey: ["/api/public/agreements", token],
    queryFn: () => fetchPublicAgreement(token),
    retry: false,
  });
  useEffect(() => {
    if (data && !isSampleToken(token) && !data.ownerPreview && !props.preview) trackEvent("public_agreement_view", { audience: audienceForDealType((data as any)?.snapshot?.dealType) });
  }, [!!data]);

  const preview = !!props.preview || !!data?.ownerPreview;
  const sign = useMutation({
    mutationFn: async () => {
      // The freelancer's own preview moves on without signing anything (the server refuses it anyway).
      if (preview) return { ok: true, preview: true };
      const res = await fetch(`/api/public/agreements/${token}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signerName, signerEmail, signatureDataUrl, agree }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Couldn't sign");
      return res.json();
    },
    onSuccess: () => {
      setJustSigned(true);
      // The homepage's sample link and the freelancer's own preview sign nothing real, so they never count.
      if (!isSampleToken(token) && !preview) {
        trackEvent("public_agreement_sign", { audience: audienceForDealType((data as any)?.snapshot?.dealType) });
        trackEvent("agreement_signed", { audience: audienceForDealType((data as any)?.snapshot?.dealType) });
      }
      refetch();
      props.onSigned?.();
    },
  });

  if (isLoading) {
    return (
      <div className={embedded ? "py-12 flex flex-col items-center justify-center gap-3" : "min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950"} data-testid="agreement-loading">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
        {embedded && <p className="text-sm text-neutral-500">Getting the agreement ready…</p>}
      </div>
    );
  }

  if (isError || !data) {
    // Three different situations, three different next steps. Only a 404 means
    // the link itself is gone; a rate limit or an outage says nothing about it.
    const status = isError ? httpErrorStatus(error) : 404;
    const copy =
      status === 404
        ? {
            title: "This signing link isn't available",
            body: "It may have been revoked, or the agreement may already be signed another way. Ask the sender for a new link.",
            retry: false,
          }
        : status === 429
        ? {
            title: "Too many attempts",
            body: "Wait a minute, then reload this page. Nothing was signed.",
            retry: true,
          }
        : {
            title: "Couldn't load this agreement right now",
            body: "Nothing was signed. Check your connection, then try again.",
            retry: true,
          };
    return (
      <div className={embedded ? "flex flex-col items-center justify-center gap-3 py-8 px-4 text-center" : "min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-50 dark:bg-neutral-950 px-4 text-center"}>
        {!embedded && <DealinsecLogo size="md" withText />}
        <div role="alert" className="space-y-1 mt-2" data-testid={`public-sign-error-${status === 404 ? "unavailable" : status === 429 ? "rate-limited" : "failed"}`}>
          <p className="text-lg font-semibold">{copy.title}</p>
          <p className="text-sm text-neutral-500 max-w-sm">{copy.body}</p>
        </div>
        {copy.retry && (
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="button-public-sign-retry"
            className="mt-1 h-10 px-4 rounded-md border border-neutral-300 dark:border-neutral-700 text-sm font-semibold inline-flex items-center gap-2 hover:bg-white dark:hover:bg-neutral-900 transition-colors disabled:opacity-50"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
            {status === 429 ? "Reload" : "Try again"}
          </button>
        )}
        {!embedded && <PublicDocFooter />}
      </div>
    );
  }

  const s = data.snapshot;
  const signed = justSigned || data.signed;
  // An email is required: the signed copy is sent there, and it is part of the signing record.
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signerEmail.trim());
  const canSubmit = signerName.trim().length >= 2 && emailOk && !!signatureDataUrl && agree;
  // Prefer the signature just drawn this session (freshest, and covers the
  // instant after signing before a refetch lands); fall back to the server's
  // copy for a reload of an already-signed link.
  const effectiveSignatureDataUrl = signatureDataUrl || data.signatureDataUrl;
  const effectiveSignerName = data.signerName || signerName;
  const effectiveSignerEmail = data.signerEmail || signerEmail || null;
  const effectiveSignedAt = data.signedAt || new Date().toISOString();

  return (
    <div className={embedded ? "" : "min-h-screen bg-neutral-50 dark:bg-neutral-950 px-4 py-8 sm:py-14"}>
      {/* Narrow for the compact review/signing card; widened to fit the full
          official document once one exists to show. */}
      <div className={embedded ? "" : signed ? "max-w-4xl mx-auto" : "max-w-2xl mx-auto"}>
        {!embedded && (
          <div className="flex items-center justify-between mb-6 print:hidden">
            <DealinsecLogo size="md" withText />
          </div>
        )}
        {!embedded && preview && <div className="max-w-2xl mx-auto print:hidden"><OwnerPreviewBanner clientName={s.clientName} /></div>}

        <div className={embedded ? "print:hidden" : "max-w-2xl mx-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl shadow-emerald-900/5 overflow-hidden print:hidden"}>
          {!embedded && <div className="h-1.5" style={{ background: BRAND_GRADIENT }} />}
          <div className={embedded ? "" : "p-6 sm:p-8"}>
            {embedded ? (
              <>
                <p className="text-base font-bold">Sign the agreement</p>
                <p className="text-sm text-neutral-500 mt-0.5">{s.contractName}, between {s.issuerName} and {s.clientName}</p>
                {s.terms.length > 0 && (
                  <ul className="mt-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2 text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200" data-testid="agreement-terms">
                    {s.terms.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-emerald-500" /><span>{t}</span></li>)}
                  </ul>
                )}
              </>
            ) : (<>
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Agreement</p>
              <span className="text-[11px] font-semibold text-neutral-400">Version 1</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">{s.contractName}</h1>
            <p className="text-sm text-neutral-500 mt-1">Between <span className="font-semibold text-neutral-700 dark:text-neutral-300">{s.issuerName}</span> and <span className="font-semibold text-neutral-700 dark:text-neutral-300">{s.clientName}</span></p>

            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">Project value</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{s.amountLabel}</p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">Period</p>
                <p className="text-sm">{fmtDate(s.startDate)} – {fmtDate(s.endDate)}</p>
              </div>
            </div>

            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mt-6 mb-2">Review agreement</p>

            {s.terms.length > 0 && (
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 mt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Terms</p>
                <ul className="space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
                  {s.terms.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 aria-hidden className="mt-[3px] h-4 w-4 shrink-0 text-emerald-500" /><span>{t}</span></li>)}
                </ul>
              </div>
            )}
            </>)}

            <div className={embedded ? "mt-4" : "mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800"}>
              {signed && embedded ? (
                <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300" data-testid="agreement-signed-badge"><ShieldCheck className="w-4 h-4" /> Agreement signed</p>
              ) : signed ? (
                <div className="space-y-4" data-testid="agreement-signed-badge">
                  <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 p-4">
                    <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Agreement signed</p>
                      <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80">Your electronic signature has been recorded.</p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Signed by</dt>
                      <dd className="font-semibold">{data.signerName || signerName}</dd>
                    </div>
                    {(data.signerEmail || signerEmail) && (
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Email</dt>
                        <dd className="font-semibold truncate">{data.signerEmail || signerEmail}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Signed</dt>
                      <dd className="font-semibold">
                        {data.signedAt
                          ? new Date(data.signedAt).toLocaleString(undefined, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" })
                          : "Just now"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Status</dt>
                      <dd className="font-bold text-emerald-600 dark:text-emerald-400">SIGNED</dd>
                    </div>
                    {data.documentIntegrity === "verified" && (
                      <div className="col-span-2 pt-1">
                        <dt className="sr-only">Document integrity</dt>
                        <dd className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-3.5 h-3.5" /> Document integrity — recorded and matches the signed record
                        </dd>
                      </div>
                    )}
                  </dl>

                  <p className="text-xs text-neutral-500">
                    Electronic acceptance with an audit record — this is not {notADscPhrase(s.country)}.
                  </p>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    data-testid="button-download-signed-agreement"
                    className="w-full h-11 rounded-md border border-neutral-300 dark:border-neutral-700 text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                  >
                    <Download className="w-4 h-4" /> Download Signed Agreement
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <button type="button" onClick={() => setShowFull((v) => !v)} aria-expanded={showFull} data-testid="button-view-full-agreement"
                    className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-neutral-50 dark:hover:bg-neutral-800">
                    {showFull ? "Hide full agreement" : "View full agreement"} <ChevronDown className={`w-4 h-4 transition-transform ${showFull ? "rotate-180" : ""}`} />
                  </button>
                  {showFull && (
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto bg-neutral-50 p-2" data-testid="full-agreement-preview">
                      <PublicAgreementDoc snapshot={s} signerName={signerName.trim()} signerEmail={emailOk ? signerEmail.trim() : null} signatureDataUrl={null} signedAt={null} />
                    </div>
                  )}
                  {!embedded && (
                    <p className="flex items-center gap-1.5 text-sm font-semibold pt-2">
                      <FileSignature className="w-4 h-4 text-emerald-600" /> Sign this agreement
                    </p>
                  )}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Your full name"
                      data-testid="input-signer-name"
                      className="h-10 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                    />
                    <input
                      value={signerEmail}
                      onChange={(e) => setSignerEmail(e.target.value)}
                      placeholder={isSampleToken(token) ? "Any email (sample: nothing is sent)" : "Your email (signed copy goes here)"}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      aria-invalid={signerEmail.trim() !== "" && !emailOk}
                      data-testid="input-signer-email"
                      className="h-10 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                    />
                  </div>
                  <SignatureInput signerName={signerName} onChange={setSignatureDataUrl} />
                  {signerEmail.trim() !== "" && !emailOk && <p className="text-xs text-rose-600">This email doesn't look right. It looks like name@example.com.</p>}
                  <label className="flex items-start gap-2.5 text-sm text-neutral-800 dark:text-neutral-200 cursor-pointer">
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="m-0 mt-0.5 h-5 w-5 shrink-0 accent-emerald-600" data-testid="checkbox-agree" />
                    <span>I have read this agreement. I agree to sign it online and to use electronic records for it.</span>
                  </label>
                  <p className="text-[11px] text-neutral-500">
                    We save your name, email, signature, time and IP address as the signing record. This is an online signature, not {notADscPhrase(s.country)}.
                  </p>
                  <button
                    type="button"
                    disabled={!canSubmit || sign.isPending}
                    onClick={() => sign.mutate()}
                    data-testid="button-sign-agreement"
                    className="w-full h-11 rounded-md text-white text-sm font-bold shadow-md shadow-emerald-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
                    style={{ background: BRAND_GRADIENT }}
                  >
                    {sign.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    {sign.isPending ? "Signing…" : embedded ? "Sign and continue" : "Sign agreement"}
                  </button>
                  {sign.isError && <p className="text-xs text-rose-600">{(sign.error as Error).message}</p>}
                </div>
              )}
            </div>
          </div>
        </div>

        {signed && !embedded && (
          <div className="max-w-4xl mx-auto mt-8 print:mt-0">
            <p className="text-xs font-semibold text-neutral-500 mb-3 print:hidden">Your copy of the signed agreement</p>
            <PublicAgreementDoc
              snapshot={s}
              signerName={effectiveSignerName}
              signerEmail={effectiveSignerEmail}
              signatureDataUrl={effectiveSignatureDataUrl}
              signedAt={effectiveSignedAt}
            />
          </div>
        )}

        {!embedded && <PublicDocFooter />}
      </div>
    </div>
  );
}
