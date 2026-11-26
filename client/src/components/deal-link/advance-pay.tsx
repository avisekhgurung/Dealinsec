/**
 * The client's last step on a one-link deal: pay the advance STRAIGHT to the freelancer.
 *
 * Shown only after signing. UPI first (an app button on a phone, a QR code on a computer, and the UPI ID and amount
 * to copy for anyone whose app refuses a pre-filled link), then the freelancer's own payment link for clients
 * without UPI. "I have paid" only tells the freelancer; they confirm once the money is in their account. Nothing
 * here claims a payment succeeded: DealInSec never sees it.
 */
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink, Loader2, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export interface AdvancePayInfo {
  upiId: string | null;
  payeeName: string;
  upiUri: string | null;
  paymentLink: string | null;
  paymentHost: string | null;
}

const BRAND_GRADIENT = "linear-gradient(135deg, #059669 0%, #0D9488 100%)";

function CopyRow({ label, value, testId }: { label: string; value: string; testId: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2">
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
        className="shrink-0 h-9 px-3 rounded-md border border-neutral-300 dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"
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
  issuerName: string;
  claimedAt: string | null;
  receivedAt: string | null;
  onClaimed: () => void;
}) {
  const { pay } = props;
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (pay.upiUri) QRCode.toDataURL(pay.upiUri, { margin: 1, width: 240, errorCorrectionLevel: "M" }).then((d) => { if (live) setQr(d); }).catch(() => setQr(null));
    return () => { live = false; };
  }, [pay.upiUri]);

  const claim = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/public/deals/${props.token}/paid`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Couldn't send that");
      return res.json();
    },
    onSuccess: () => { trackEvent("public_advance_claimed"); props.onClaimed(); },
  });

  if (props.receivedAt) {
    return (
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-4" data-testid="advance-received">
        <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300"><ShieldCheck className="w-4 h-4" /> Advance received</p>
        <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1">{props.issuerName} got your {props.advanceLabel} advance. Work can start.</p>
        {props.balanceLabel && <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2">Balance {props.balanceLabel}, as written in the agreement.</p>}
      </div>
    );
  }

  const hasUpi = !!(pay.upiId && pay.upiUri);
  const hasLink = !!pay.paymentLink;

  return (
    <div className="space-y-4" data-testid="advance-pay">
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Advance payment</p>
        <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">{props.advanceLabel}</p>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Pay to <span className="font-semibold text-neutral-800 dark:text-neutral-200">{pay.payeeName}</span></p>
        <p className="text-xs text-neutral-500 mt-2">This money goes straight to {pay.payeeName}. DealInSec does not take or hold it.</p>
      </div>

      {hasUpi && (
        <div className="space-y-3">
          <a
            href={pay.upiUri!}
            data-testid="button-pay-upi"
            onClick={() => trackEvent("public_advance_upi_open")}
            className="w-full h-12 rounded-md text-white text-sm font-bold shadow-md shadow-emerald-500/25 flex items-center justify-center gap-2"
            style={{ background: BRAND_GRADIENT }}
          >
            <Smartphone className="w-4 h-4" /> Pay {props.advanceLabel} by UPI
          </a>
          <p className="text-[11px] text-neutral-500 text-center">Opens GPay, PhonePe, Paytm or your bank app.</p>
          {qr && (
            <div className="flex flex-col items-center gap-1.5 pt-1">
              <img src={qr} alt={`UPI QR code to pay ${props.advanceLabel} to ${pay.payeeName}`} width={200} height={200} className="rounded-lg border border-neutral-200 bg-white p-1.5" data-testid="img-upi-qr" />
              <p className="text-[11px] text-neutral-500">On a laptop? Scan with any UPI app.</p>
            </div>
          )}
          <div className="space-y-2">
            <p className="text-[11px] text-neutral-500">Button not working? Pay using these:</p>
            <CopyRow label="UPI ID" value={pay.upiId!} testId="button-copy-upi" />
            <CopyRow label="Amount" value={props.advanceAmount} testId="button-copy-amount" />
          </div>
        </div>
      )}

      {hasLink && (
        <a
          href={pay.paymentLink!}
          target="_blank"
          rel="noopener noreferrer nofollow"
          data-testid="button-pay-link"
          onClick={() => trackEvent("public_advance_link_open")}
          className={hasUpi
            ? "w-full h-11 rounded-md border border-neutral-300 dark:border-neutral-700 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-50 dark:hover:bg-neutral-900"
            : "w-full h-12 rounded-md text-white text-sm font-bold shadow-md shadow-emerald-500/25 flex items-center justify-center gap-2"}
          style={hasUpi ? undefined : { background: BRAND_GRADIENT }}
        >
          <Wallet className="w-4 h-4" /> {hasUpi ? "Outside India? " : ""}Pay on {pay.paymentHost} <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      {!hasUpi && !hasLink && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20 p-3">
          {props.issuerName} will tell you how to pay. You can message them on WhatsApp.
        </p>
      )}

      <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
        {props.claimedAt || claim.isSuccess ? (
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4" data-testid="advance-claimed">
            <p className="flex items-center gap-1.5 text-sm font-bold"><Check className="w-4 h-4 text-emerald-600" /> Thank you. {props.issuerName} is informed.</p>
            <p className="text-xs text-neutral-500 mt-1">They will confirm here once the money reaches them.</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={claim.isPending}
              onClick={() => claim.mutate()}
              data-testid="button-i-have-paid"
              className="w-full h-11 rounded-md border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300 text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {claim.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} I have paid
            </button>
            {claim.isError && <p className="text-xs text-rose-600 mt-2">{(claim.error as Error).message}</p>}
          </>
        )}
      </div>
    </div>
  );
}
