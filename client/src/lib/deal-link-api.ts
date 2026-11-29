/** Small client helpers for the one-link deal flow (shared rules live in shared/deal-link.ts). */
import type { DealLinkStage } from "@shared/deal-link";

/** apiRequest throws "STATUS: body"; show the server's own sentence when there is one. */
export function errorText(e: unknown, fallback = "Something went wrong. Please try again."): string {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  const body = msg.replace(/^\d{3}:\s*/, "");
  try {
    const j = JSON.parse(body);
    if (typeof j?.error === "string") return j.error;
  } catch { /* not JSON */ }
  return body && body.length < 200 && !body.startsWith("<") ? body : fallback;
}

export interface PaymentDetails { upiId: string | null; payeeName: string | null; paymentLink: string | null }

export interface DealLinkStatus {
  url: string | null;
  stage: DealLinkStage;
  viewCount: number;
  acceptedAt: string | null;
  signedAt: string | null;
  signerName: string | null;
  contractId: number | null;
  advancePercent: number;
  advanceMinor: number;
  balanceMinor: number;
  advanceClaimedAt: string | null;
  /** The UPI transaction ID the client typed with "I have paid": theirs to look up, never checked. */
  advanceClaimRef?: string | null;
  advanceReceivedAt: string | null;
  /** The balance invoice, made at "Work delivered" (due 7 days later). */
  balanceInvoice?: { number: string; dueDate: string | null; paid: boolean } | null;
  stale: boolean;
  /** Days the client has to pay the balance after getting the work (the deal's terms). */
  balanceDays: number;
  currency: string;
  locale: string;
}

/** The absolute link to paste into WhatsApp. */
export const absoluteUrl = (path: string) => (typeof window !== "undefined" ? `${window.location.origin}${path}` : path);
