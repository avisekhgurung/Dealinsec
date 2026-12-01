/**
 * The client's last step on a one-link deal: pay the advance STRAIGHT to the freelancer.
 *
 * Shown only after signing. UPI first (an app button on a phone, a QR code on a computer, and the UPI ID and amount
 * to copy for anyone whose app refuses a pre-filled link), then the freelancer's own payment link for clients
 * without UPI. "I have paid" only tells the freelancer; they confirm once the money is in their account. Nothing
 * here claims a payment succeeded: DealInSec never sees it.
 *
 * Trust first (29 Nov 2026): who is paid, their UPI ID and "DealInSec does not collect, hold or take any part" sit in
 * one box above the buttons, and the UPI transaction ID is asked for as step 2 (still never required, never checked).
 */
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Check, ChevronDown, Copy, ExternalLink, Eye, Loader2, MessageCircle, ShieldCheck, Wallet } from "lucide-react";
import { SAMPLE_LINK_PATH } from "@shared/sample-link";
import { normalizePaymentRef, paidWhatsappMessage, upiAppLinks, upiPlatform, whatsappShareUrl, type UpiPlatform } from "@shared/deal-link";
import { UpiAppLogo } from "./upi-app-logos";
import { trackEvent } from "@/lib/analytics";

export interface AdvancePayInfo {
  upiId: string | null;
  payeeName: string;
  upiUri: string | null;
  paymentLink: string | null;
  paymentHost: string | null;
}

const BRAND_GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function detectPlatform(): UpiPlatform {
  if (typeof navigator === "undefined") return "computer";
  return upiPlatform(navigator.userAgent, navigator.maxTouchPoints || 0);
}

function CopyRow({ label, value, testId }: { label: string; value: string; testId: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-white/[0.08] dark:bg-white/[0.03] px-3 py-2">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">{label}</p>
        <p className="text-sm font-semibold truncate tabular-nums">{value}</p>
      </div>
      <button
        type="button"
        data-testid={testId}
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* the value is on screen to copy by hand */ }
        }}
        className="shrink-0 h-9 px-3 rounded-lg border border-neutral-300 dark:border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function AdvancePay(props: {
  token: string;
  pay: AdvancePayInfo;
  advanceLabel: string;
  advanceAmount: string;
  balanceLabel?: string;
  /** Full payment up front: say "payment", not "advance". */
  full?: boolean;
  issuerName: string;
  claimedAt: string | null;
  /** The transaction ID already sent with "I have paid", if any. */
  claimRef?: string | null;
  dealTitle?: string;
  receivedAt: string | null;
  onClaimed: () => void;
  /** The homepage's sample link: the pay buttons and QR open no UPI app, and nothing is tracked. */
  sample?: boolean;
  /** The freelancer's own preview (server/owner-preview.ts): "I have paid" tells nobody and is not tracked. */
  preview?: boolean;
}) {
  const { pay } = props;
  const track: typeof trackEvent = (...a) => { if (!props.sample && !props.preview) trackEvent(...a); };
  // Sample only: which pay button was tapped, to say what a real link would do instead.
  const [sampleTap, setSampleTap] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [platform] = useState<UpiPlatform>(detectPlatform);
  useEffect(() => {
    let live = true;
    const qrText = props.sample ? `${window.location.origin}${SAMPLE_LINK_PATH}` : pay.upiUri;
    if (qrText) QRCode.toDataURL(qrText, { margin: 1, width: 240, errorCorrectionLevel: "M" }).then((d) => { if (live) setQr(d); }).catch(() => setQr(null));
    return () => { live = false; };
  }, [pay.upiUri, props.sample]);

  // Optional UPI transaction ID (UTR): sent with "I have paid", or added afterwards. Passed on, never checked.
  const [refInput, setRefInput] = useState("");
  const [sentRef, setSentRef] = useState<string | null>(props.claimRef ?? null);
  const refValue = normalizePaymentRef(refInput);
  const refBad = refInput.trim() !== "" && refValue === undefined;
  const claim = useMutation({
    mutationFn: async () => {
      if (props.preview) return { advanceClaimRef: refValue ?? null };
      const res = await fetch(`/api/public/deals/${props.token}/paid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: refValue ?? null }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Couldn't send that");
      return res.json() as Promise<{ advanceClaimRef?: string | null }>;
    },
    onSuccess: (r) => {
      track("public_advance_claimed", { with_ref: !!r?.advanceClaimRef });
      if (r?.advanceClaimRef) setSentRef(r.advanceClaimRef);
      setRefInput("");
      props.onClaimed();
    },
  });
  const claimed = !!props.claimedAt || claim.isSuccess;
  // Back from the UPI app: bring the client straight to "I have paid" (the page never left; this only scrolls).
  const confirmRef = useRef<HTMLDivElement>(null);
  const wentToApp = useRef(false);
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState !== "visible" || !wentToApp.current || claimed) return;
      wentToApp.current = false;
      confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    document.addEventListener("visibilitychange", onBack);
    return () => document.removeEventListener("visibilitychange", onBack);
  }, [claimed]);
  const hasUpi = !!(pay.upiId && pay.upiUri);
  const refName = hasUpi ? "UPI transaction ID" : "payment reference";
  const refField = (
    <div>
      <input
        value={refInput}
        onChange={(e) => setRefInput(e.target.value.slice(0, 40))}
        inputMode="text"
        autoComplete="off"
        placeholder={hasUpi ? "UPI transaction ID, e.g. 412345678901" : "Payment reference or transaction ID"}
        aria-label={hasUpi ? "UPI transaction ID" : "Payment reference"}
        data-testid="input-payment-ref"
        className="w-full h-11 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
      />
      <p className={`text-[11px] mt-1 ${refBad ? "text-rose-600" : "text-neutral-500"}`}>
        {refBad ? "Check the number: letters and digits only, at least 6." : hasUpi
          ? `Find it in your UPI app's payment history: the 12-digit "UPI transaction ID" or "UTR". It helps ${props.issuerName} find your payment and confirm it fast.`
          : `It helps ${props.issuerName} find your payment and confirm it fast.`}
      </p>
    </div>
  );
  const whatsappHref = whatsappShareUrl(paidWhatsappMessage({ advanceLabel: props.advanceLabel, dealTitle: props.dealTitle || "the work", ref: sentRef }));

  if (props.receivedAt) {
    return (
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-4" data-testid="advance-received">
        <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300"><ShieldCheck className="w-4 h-4" /> {props.full ? "Payment received" : "Advance received"}</p>
        <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1">{props.issuerName} got your {props.advanceLabel} {props.full ? "payment" : "advance"}. Work can start.</p>
        {props.balanceLabel && <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2">Balance {props.balanceLabel}, as written in the agreement.</p>}
      </div>
    );
  }

  const hasLink = !!pay.paymentLink;
  const apps = hasUpi ? upiAppLinks(pay.upiUri!, platform) : [];
  const onPhone = apps.length > 0;
  // There is a way to pay here, so there is a reference to ask for afterwards.
  const askRef = hasUpi || hasLink;

  return (
    <div className="space-y-5" data-testid="advance-pay">
      <div className="text-center">
        <p className="text-sm text-neutral-500">{props.full ? "Pay" : "Pay the advance to"} <span className="font-semibold text-neutral-800 dark:text-neutral-200">{pay.payeeName}</span></p>
        <p className="money-glow text-5xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-300 tabular-nums mt-1.5" data-testid="text-pay-amount">{props.advanceLabel}</p>
      </div>

      {/* Who is paid, in one place, before any button (29 Nov 2026): the client's "is this a scam?" answered first. */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4" data-testid="pay-trust">
        <p className="flex items-start gap-2 text-sm font-bold text-emerald-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>This money goes straight to {pay.payeeName}{hasUpi ? ", into their own UPI account" : ""}.</span>
        </p>
        <p className="mt-1 pl-6 text-xs leading-relaxed text-emerald-900/80">DealInSec does not collect, hold or take any part of this payment.</p>
        <dl className="mt-3 space-y-1.5 border-t border-emerald-200/70 pt-3 pl-6 text-xs">
          <div className="flex flex-wrap gap-x-2"><dt className="text-neutral-500">Paid to</dt><dd className="font-semibold text-neutral-900" data-testid="text-payee-name">{pay.payeeName}</dd></div>
          {hasUpi && (
            // The UPI ID in plain sight, so the client can check who is paid before paying (founder, 27 Nov 2026).
            <div className="flex flex-wrap gap-x-2"><dt className="text-neutral-500">UPI ID</dt><dd className="font-semibold text-neutral-900 break-all" data-testid="text-payee-upi">{pay.upiId}</dd></div>
          )}
          {pay.payeeName.trim().toLowerCase() !== props.issuerName.trim().toLowerCase() && (
            <div className="flex flex-wrap gap-x-2"><dt className="text-neutral-500">Quote from</dt><dd className="font-semibold text-neutral-900">{props.issuerName}</dd></div>
          )}
        </dl>
        {hasUpi && <p className="mt-3 pl-6 text-xs leading-relaxed text-neutral-600">Before you pay, check that your UPI app shows the name <span className="font-semibold text-neutral-800">{pay.payeeName}</span>.</p>}
      </div>

      {(hasUpi || hasLink) && <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500" data-testid="pay-step-1">Step 1 · Pay {props.advanceLabel}</p>}

      {hasUpi && onPhone && (
        <div className="grid grid-cols-1 gap-2.5" data-testid="upi-app-buttons">
          {apps.map((a) => (
            <a
              key={a.id}
              href={props.sample ? undefined : a.href}
              role={props.sample ? "button" : undefined}
              data-testid={`button-pay-${a.id}`}
              onClick={() => { if (props.sample) { setSampleTap(a.label); return; } wentToApp.current = true; track("public_advance_upi_open", { app: a.id }); }}
              className="h-14 rounded-2xl border border-neutral-300 dark:border-white/10 bg-white dark:bg-white/[0.04] dark:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)] flex items-center gap-2.5 px-3 text-sm font-bold active:scale-[0.97] transition hover:border-emerald-500 dark:hover:border-emerald-400/60 dark:hover:bg-white/[0.07]"
            >
              <UpiAppLogo id={a.id} />
              <span className="truncate">{a.id === "any" ? "Other UPI app" : `Pay with ${a.label}`}</span>
            </a>
          ))}
        </div>
      )}

      {props.sample && sampleTap && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-300/60" data-testid="sample-pay-note">
          <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          On a real link, this opens {sampleTap} with {props.advanceLabel} and {pay.payeeName} filled in. This is a sample, so nothing opens. Tap "I have paid" below to see the next step.
        </p>
      )}

      {hasUpi && !onPhone && qr && (
        <div className="flex flex-col items-center gap-2" data-testid="upi-qr">
          <img src={qr} alt={`UPI QR code to pay ${props.advanceLabel} to ${pay.payeeName}`} width={220} height={220} className="rounded-2xl border border-neutral-200 bg-white p-2.5 dark:shadow-[0_0_60px_-12px_hsl(158_85%_50%/0.5)]" data-testid="img-upi-qr" />
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{props.sample ? "On a real link, your client scans this with any UPI app. This sample QR only opens this page." : "Scan with GPay, PhonePe, Paytm or any UPI app"}</p>
        </div>
      )}

      {!hasUpi && hasLink && (
        <a
          href={pay.paymentLink!}
          target="_blank"
          rel="noopener noreferrer nofollow"
          data-testid="button-pay-link"
          onClick={() => track("public_advance_link_open")}
          className="w-full h-12 rounded-xl text-white text-sm font-bold shadow-md shadow-emerald-500/25 flex items-center justify-center gap-2"
          style={{ background: BRAND_GRADIENT }}
        >
          <Wallet className="w-4 h-4" /> Pay on {pay.paymentHost} <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      {!hasUpi && !hasLink && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20 p-3">
          {props.issuerName} will tell you how to pay. You can message them on WhatsApp.
        </p>
      )}

      {hasUpi && (
        <details className="group rounded-2xl border border-neutral-200 dark:border-white/[0.08] dark:bg-white/[0.02]" data-testid="pay-trouble">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-3 py-2.5 text-sm font-semibold text-neutral-600 dark:text-neutral-400 flex items-center justify-between">
            Payment not going through?
            <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3 space-y-2">
            <p className="text-xs text-neutral-500">Open your UPI app, choose "Pay to UPI ID", and use these:</p>
            <CopyRow label="UPI ID" value={pay.upiId!} testId="button-copy-upi" />
            <CopyRow label="Amount" value={props.advanceAmount} testId="button-copy-amount" />
            {onPhone && qr && (
              // Works on every phone: scan from a second phone, or screenshot it and pick it in the UPI app's scanner.
              <div className="flex items-center gap-3 pt-1" data-testid="upi-qr-phone">
                <img src={qr} alt={`UPI QR code to pay ${props.advanceLabel} to ${pay.payeeName}`} width={112} height={112} className="shrink-0 rounded-xl border border-neutral-200 bg-white p-1.5" />
                <p className="text-xs leading-relaxed text-neutral-500">{props.sample ? "On a real link, this QR pays the advance. This sample QR only opens this page." : "Or scan this QR from another phone. You can also take a screenshot and open it from your UPI app's QR scanner."}</p>
              </div>
            )}
            {hasLink && (
              <a href={pay.paymentLink!} target="_blank" rel="noopener noreferrer nofollow" data-testid="button-pay-link" onClick={() => track("public_advance_link_open")} className="flex items-center gap-1.5 pt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Outside India? Pay on {pay.paymentHost} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </details>
      )}

      <div ref={confirmRef}>
        {claimed ? (
          <div className="rounded-2xl bg-neutral-50 dark:bg-emerald-400/[0.06] border border-neutral-200 dark:border-emerald-400/25 p-4 space-y-3" data-testid="advance-claimed">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold"><Check className="w-4 h-4 text-emerald-600" /> {props.issuerName} has been told you paid.</p>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 mt-2" data-testid="text-waiting-confirm"><Loader2 className="w-3.5 h-3.5" /> Waiting for {props.issuerName} to confirm they received it.</p>
              <p className="text-xs text-neutral-500 mt-1">They confirm once the money reaches their {hasUpi ? "UPI account" : "account"}. DealInSec does not check bank payments. Then your invoice is on this page and sent to your email.</p>
              {sentRef && <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1" data-testid="text-sent-ref">Transaction ID sent: <span className="font-semibold tabular-nums">{sentRef}</span></p>}
            </div>
            {!sentRef && (
              <div className="space-y-2" data-testid="add-payment-ref">
                {refField}
                <button
                  type="button"
                  disabled={claim.isPending || !refValue}
                  onClick={() => claim.mutate()}
                  data-testid="button-add-payment-ref"
                  className="h-10 px-4 rounded-xl border border-neutral-300 dark:border-white/15 text-sm font-semibold disabled:opacity-50"
                >
                  {claim.isPending ? "Sending…" : "Send transaction ID"}
                </button>
                {claim.isError && <p className="text-xs text-rose-600">{(claim.error as Error).message}</p>}
              </div>
            )}
            {!props.sample && <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("public_advance_whatsapp")}
              data-testid="button-tell-whatsapp"
              className="w-full h-11 rounded-xl bg-[#25D366] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" /> Tell {props.issuerName} on WhatsApp
            </a>}
          </div>
        ) : (
          <>
            {askRef && <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500" data-testid="pay-step-2">Step 2 · After paying, paste the {refName}</p>}
            {askRef && refField}
            <button
              type="button"
              disabled={claim.isPending || refBad || (askRef && !refValue && !props.sample)}
              onClick={() => claim.mutate()}
              data-testid="button-i-have-paid"
              className="mt-3 w-full h-12 rounded-xl border-2 border-emerald-600 dark:border-emerald-400/70 dark:bg-emerald-400/[0.06] text-emerald-700 dark:text-emerald-300 text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {claim.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} I have paid
            </button>
            <p className="text-xs text-neutral-500 text-center mt-1.5">This only tells {props.issuerName} that you have paid. It does not confirm the payment.</p>
            {askRef && !refValue && !props.sample && (
              // Asked for, never required: a client who can't find the ID can still tell the freelancer.
              <button type="button" disabled={claim.isPending} onClick={() => claim.mutate()} data-testid="button-paid-without-ref" className="mt-2 block w-full text-center text-xs font-semibold text-neutral-500 underline underline-offset-2 hover:text-neutral-800 disabled:opacity-60">
                Can't find the {refName}? Send without it
              </button>
            )}
            {claim.isError && <p className="text-xs text-rose-600 mt-2">{(claim.error as Error).message}</p>}
          </>
        )}
      </div>
    </div>
  );
}
