/**
 * The one-link deal flow: the client opens ONE link and goes quote → Accept → Sign → pay the advance, all on their
 * phone, with no account. Pure helpers only (no server import) so the server, the client and the tests share them.
 *
 * Money rule, stated once: the advance is paid by the client STRAIGHT to the freelancer, by UPI or by the
 * freelancer's own payment link. DealInSec never collects, holds, processes or verifies that money. "I have paid"
 * is the client's claim; "Advance received" is the freelancer's own confirmation. Nothing here reads a bank.
 */
import { splitMinor, formatMoney } from "./money";

/** Whole number 0–100, or null to clear. `undefined` = not a valid value. */
export function parseAdvancePercent(v: unknown): number | null | undefined {
  if (v === null || v === "") return null;
  const n = typeof v === "string" ? Number(v.trim()) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 100) return undefined;
  return n;
}

/**
 * A client's WhatsApp number as digits with the country code, or null to clear. `undefined` = not a number.
 * A bare 10-digit Indian mobile (starts 6–9) gets 91 in front; a leading 0 before it is dropped. Anything else
 * must already carry its country code (8–15 digits, E.164's limit).
 */
export function normalizeClientPhone(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") return undefined;
  const raw = v.trim();
  if (!raw) return null;
  if (!/^\+?[0-9 ()-]+$/.test(raw)) return undefined;
  let d = raw.replace(/\D/g, "");
  if (/^0[6-9]\d{9}$/.test(d)) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return `91${d}`;
  if (d.length < 8 || d.length > 15 || d.startsWith("0")) return undefined;
  return d;
}

/** NPCI's VPA shape: handle@provider. Lower-cased, trimmed. `undefined` = invalid, null = cleared. */
export function normalizeUpiId(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") return undefined;
  const s = v.trim().toLowerCase();
  if (!s) return null;
  return /^[a-z0-9][a-z0-9._-]{1,99}@[a-z][a-z0-9]{1,63}$/.test(s) && s.length <= 100 ? s : undefined;
}

/** The name printed next to the UPI ID ("Payable to …"). 2–120 characters, no control characters. */
export function normalizePayeeName(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\s+/g, " ").trim();
  if (!s) return null;
  // eslint-disable-next-line no-control-regex
  if (s.length < 2 || s.length > 120 || /[\u0000-\u001f<>]/.test(s)) return undefined;
  return s;
}

/**
 * The freelancer's own payment page (PayPal.me, Wise, Stripe, Razorpay, Payoneer…). https only, a real host, no
 * credentials in the URL. Returned as the normalised href. `undefined` = invalid, null = cleared.
 */
export function normalizePaymentLink(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  if (!s) return null;
  if (s.length > 500) return undefined;
  let u: URL;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`); } catch { return undefined; }
  if (u.protocol !== "https:" || u.username || u.password) return undefined;
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return undefined;
  return u.href;
}

/** "paypal.me" from a payment link, so the client sees where the button goes before they tap it. */
export function paymentLinkHost(href: string): string {
  try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; }
}

/** The advance in minor units, by the same split the advance invoice uses, so the two can never differ. */
export function advanceFor(totalMinor: number, percent: number | null | undefined, currency: string): { percent: number; advanceMinor: number; balanceMinor: number } | null {
  if (!percent || percent <= 0) return null;
  const { advanceMinor, finalMinor } = splitMinor(totalMinor, Math.min(100, percent), currency);
  return { percent: Math.min(100, percent), advanceMinor, balanceMinor: finalMinor };
}

/**
 * A UPI deep link (opens GPay / PhonePe / Paytm with everything filled in) for an INR amount, or null when UPI
 * doesn't apply (no UPI ID, or not rupees). `am` is rupees with two decimals, as the UPI linking spec requires.
 */
export function upiPayUri(p: { upiId: string | null | undefined; payeeName: string | null | undefined; amountMinor: number; currency: string; note: string }): string | null {
  const vpa = normalizeUpiId(p.upiId);
  if (!vpa || p.currency !== "INR" || !(p.amountMinor > 0)) return null;
  // `pa` goes in as written: some UPI apps refuse a payee address whose "@" is percent-encoded, and the validated
  // VPA can only hold [a-z0-9._-@]. The free-text fields are encoded.
  const enc = encodeURIComponent;
  return `upi://pay?pa=${vpa}&pn=${enc((p.payeeName || vpa).slice(0, 50))}&am=${(p.amountMinor / 100).toFixed(2)}&cu=INR&tn=${enc(p.note.slice(0, 60))}`;
}

export type UpiPlatform = "android" | "ios" | "computer";

/** Which phone the client is on, from the browser's user agent. iPads that report as a Mac have touch points. */
export function upiPlatform(userAgent: string, maxTouchPoints = 0): UpiPlatform {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) return "ios";
  return "computer";
}

/** The three apps most Indian clients pay with. Android opens them by package, iPhone by each app's own scheme. */
const UPI_APPS = [
  { id: "gpay", label: "GPay", android: "com.google.android.apps.nbu.paisa.user", ios: "gpay://upi/pay?" },
  { id: "phonepe", label: "PhonePe", android: "com.phonepe.app", ios: "phonepe://pay?" },
  { id: "paytm", label: "Paytm", android: "net.one97.paytm", ios: "paytmmp://upi/pay?" },
] as const;

export interface UpiAppLink { id: "gpay" | "phonepe" | "paytm" | "any"; label: string; href: string }

/**
 * One button per UPI app, all carrying the same payment as `upiUri` (from upiPayUri). Android: an intent that opens
 * that app (or its Play Store page when it isn't installed), plus "Other app" for the system chooser. iPhone:
 * each app's scheme only, because a plain upi:// link on an iPhone can open WhatsApp instead. A computer gets none:
 * it shows the QR code.
 */
export function upiAppLinks(upiUri: string, platform: UpiPlatform): UpiAppLink[] {
  const at = upiUri.indexOf("?");
  if (!upiUri.startsWith("upi://pay?") || at < 0 || platform === "computer") return [];
  const query = upiUri.slice(at + 1);
  if (platform === "ios") return UPI_APPS.map((a) => ({ id: a.id, label: a.label, href: a.ios + query }));
  return [
    ...UPI_APPS.map((a) => ({ id: a.id, label: a.label, href: `intent://pay?${query}#Intent;scheme=upi;package=${a.android};end` })),
    { id: "any" as const, label: "Other app", href: upiUri },
  ];
}

/** The message WhatsApp opens with. Written as the freelancer, plain, one link. */
export function dealLinkMessage(p: { clientName: string; dealTitle: string; url: string; advanceLabel?: string | null }): string {
  const hi = p.clientName.trim() ? `Hi ${p.clientName.trim()},` : "Hi,";
  const steps = p.advanceLabel
    ? `Please check, accept, sign and pay the ${p.advanceLabel} advance on this link:`
    : "Please check, accept and sign on this link:";
  return `${hi} here is the quote for ${p.dealTitle}. ${steps}\n${p.url}\n\nI will start work after that. Thank you!`;
}

/**
 * The payment reference a client types with "I have paid": a UPI transaction ID (UTR, 12 digits) or another bank or
 * payment reference. Spaces dropped, letters upper-cased; 6 to 35 letters, digits or hyphens. Empty → null (it is
 * optional); anything else → undefined (refused, so nothing odd lands in the freelancer's email). Never verified:
 * DealInSec passes it on for the freelancer to look up in their own bank app.
 */
export function normalizePaymentRef(v: unknown): string | null | undefined {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\s+/g, "").toUpperCase();
  if (!s) return null;
  return /^[A-Z0-9-]{6,35}$/.test(s) ? s : undefined;
}

/** What the client sends the freelancer on WhatsApp after paying (they pick the chat; DealInSec sends nothing). */
export function paidWhatsappMessage(p: { advanceLabel: string; dealTitle: string; ref?: string | null }): string {
  return `Hi, I have paid the ${p.advanceLabel} advance for ${p.dealTitle}.${p.ref ? ` UPI transaction ID: ${p.ref}.` : ""} Please check and confirm. Thank you!`;
}

/** wa.me link: to the client's number when we have one, otherwise WhatsApp's own contact picker. */
export function whatsappShareUrl(message: string, phone?: string | null): string {
  const to = normalizeClientPhone(phone ?? null);
  return `https://wa.me/${to ?? ""}?text=${encodeURIComponent(message)}`;
}

export function balanceReminderMessage(p: { clientName: string; dealTitle: string; balanceLabel: string; url?: string | null }): string {
  const hi = p.clientName.trim() ? `Hi ${p.clientName.trim()},` : "Hi,";
  return `${hi} a small reminder: the balance of ${p.balanceLabel} for ${p.dealTitle} is now due.${p.url ? ` Details: ${p.url}` : ""}\n\nThank you!`;
}

export type DealLinkStage =
  | "not_sent"         // no link yet
  | "sent"             // link made, client hasn't accepted
  | "accepted"         // quote accepted, agreement not signed
  | "signed"           // signed, no advance asked (advance 0)
  | "advance_due"      // signed, advance asked, client hasn't said they paid
  | "advance_claimed"  // client tapped "I have paid"; the freelancer should check their bank
  | "advance_received";// the freelancer confirmed it

export function dealLinkStage(s: { shared: boolean; acceptedAt?: unknown; signedAt?: unknown; advancePercent?: number | null; advanceClaimedAt?: unknown; advanceReceivedAt?: unknown }): DealLinkStage {
  if (s.advanceReceivedAt) return "advance_received";
  if (!s.shared) return "not_sent";
  if (s.signedAt) {
    if (!s.advancePercent) return "signed";
    return s.advanceClaimedAt ? "advance_claimed" : "advance_due";
  }
  return s.acceptedAt ? "accepted" : "sent";
}

/**
 * Where a deal's one link stands, from the deal, its newest quotation and its agreement. One place, so the deal
 * page, Home and the suggested next step can never disagree. `live` = a one-link share that hasn't been withdrawn.
 */
export function linkStageOf(
  deal: { advancePercent?: number | null; advanceClaimedAt?: unknown; advanceReceivedAt?: unknown },
  quote: { shareToken?: string | null; shareRevokedAt?: unknown; shareSnapshot?: unknown; acceptedAt?: unknown } | null | undefined,
  contract: { signedByBrand?: boolean | null; clientSignedAt?: unknown; signedDate?: unknown } | null | undefined,
): { live: boolean; stage: DealLinkStage } {
  const snap = (quote?.shareSnapshot ?? null) as { oneLink?: boolean } | null;
  const live = !!(quote?.shareToken && !quote.shareRevokedAt && snap?.oneLink);
  const stage = dealLinkStage({
    shared: live,
    acceptedAt: quote?.acceptedAt,
    signedAt: contract?.signedByBrand ? contract.clientSignedAt ?? contract.signedDate ?? true : null,
    advancePercent: deal.advancePercent,
    advanceClaimedAt: deal.advanceClaimedAt,
    advanceReceivedAt: deal.advanceReceivedAt,
  });
  return { live, stage };
}

export const STAGE_LABEL: Record<DealLinkStage, string> = {
  not_sent: "Not sent",
  sent: "Sent, waiting for client",
  accepted: "Client accepted the quote",
  signed: "Agreement signed",
  advance_due: "Signed. Waiting for advance",
  advance_claimed: "Client says paid. Check your UPI",
  advance_received: "Advance received",
};

export const fmtAdvance = (minor: number, currency: string, locale: string) => formatMoney(minor, currency, locale);

/** YYYY-MM-DD plus whole days, for an invoice's due date (dates only, so no time zone can shift the day). */
export function addDaysIsoDate(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Whether a deal can still be changed: until the client signs (online, or a signed copy was uploaded), and before any
 * invoice exists or the advance is confirmed. Before 28 Nov 2026 only a Pending deal could be edited, and making the
 * link set the deal to Active, so "You can change anything later" in the wizard was not true. After an edit the
 * agreement takes the new details and the link the client already has shows them (server/services/sharing.ts).
 */
export function dealEditable(
  deal: { status?: string | null; advanceReceivedAt?: unknown },
  contract?: { signedByBrand?: boolean | null; clientSignedAt?: unknown } | null,
  hasInvoices = false,
): boolean {
  if (deal.status !== "Pending" && deal.status !== "Active") return false;
  if (deal.advanceReceivedAt || hasInvoices) return false;
  return !(contract && (contract.signedByBrand || contract.clientSignedAt));
}

/** Why a deal can't be changed, in the words the edit screens show. */
export function dealLockedReason(
  deal: { status?: string | null; advanceReceivedAt?: unknown },
  contract?: { signedByBrand?: boolean | null; clientSignedAt?: unknown } | null,
  hasInvoices = false,
): string {
  if (contract && (contract.signedByBrand || contract.clientSignedAt)) return "Your client has already signed this deal, so it can't be changed. Make a new deal for new work.";
  if (deal.advanceReceivedAt || hasInvoices) return "This deal already has an invoice, so it can't be changed.";
  return "This deal is finished, so it can't be changed.";
}

/**
 * A price as people type it: "30000", "30,000", "₹30,000", "Rs 30000", "30k", "1.5 lakh", "1.2L". NaN when it isn't a
 * price (28 Nov 2026 audit: "30k" or "₹30000" silently kept Review switched off).
 */
export function parsePriceInput(raw: string): number {
  let s = raw.trim().toLowerCase().replace(/^(₹|rs\.?|inr|\$|usd|€|£)\s*/, "").replace(/[,\s]/g, "").replace(/\/-$/, "");
  let mult = 1;
  const m = s.match(/^(\d*\.?\d+)(k|thousand|l|lac|lakh|lakhs|cr|crore)$/);
  if (m) {
    s = m[1];
    mult = m[2] === "k" || m[2] === "thousand" ? 1_000 : m[2] === "cr" || m[2] === "crore" ? 10_000_000 : 100_000;
  }
  if (!/^\d*\.?\d+$/.test(s)) return NaN;
  return Math.round(Number(s) * mult * 100) / 100;
}

/** The agreement's name: "Acme - Logo", or just the title when it already names the client ("Logo for Acme"), so
 *  the client never reads "Acme - Logo for Acme". */
export function agreementNameFor(brandName: string, dealTitle: string): string {
  const b = (brandName ?? "").trim(), t = (dealTitle ?? "").trim();
  if (!t) return b;
  if (!b || t.toLowerCase().includes(b.toLowerCase())) return t;
  return `${b} - ${t}`;
}
