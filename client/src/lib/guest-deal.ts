/**
 * A first deal made BEFORE sign-up (1 Dec 2026). A visitor fills the quick "New deal" screen at /deals/new without
 * an account; "Make my link" keeps what they typed here and sends them to sign up. Once signed in (email, Google, and
 * after onboarding), /deals/new opens on "Check and send" with it filled in, and one tap makes the link.
 *
 * localStorage, not sessionStorage: a sign-up can leave the tab (Google, an email link). Kept for a day, read on
 * the deal screen, cleared once the link is made. Nothing here is sent anywhere until the person is signed in.
 * Kept tiny on purpose: the homepage and App.tsx import it.
 */
import type { TermEdits } from "@shared/deal-templates";

const KEY = "dis_guest_deal";
const TTL_MS = 24 * 60 * 60 * 1000;

export type GuestDeal = {
  v: 1;
  at: number;
  /** The button on the homepage that started it ("hero", "pricing"…), for the sign-up address. */
  ref: string | null;
  tplId: string | null;
  client: string;
  title: string;
  phone: string;
  rows: string[];
  days: number;
  revisions: number;
  notIncluded: string;
  price: string;
  advance: number;
  balanceDays: number;
  upi: string;
  termEdits: TermEdits;
};

export function saveGuestDeal(d: Omit<GuestDeal, "v" | "at">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, v: 1, at: Date.now() }));
  } catch {
    // Private mode or storage off: they sign up and start again; nothing else breaks.
  }
}

export function readGuestDeal(): GuestDeal | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<GuestDeal>;
    const ok = d && d.v === 1 && typeof d.at === "number" && Date.now() - d.at < TTL_MS
      && typeof d.client === "string" && typeof d.price === "string" && Array.isArray(d.rows)
      && d.rows.every((r) => typeof r === "string") && typeof d.advance === "number"
      && d.termEdits && Array.isArray(d.termEdits.removed) && Array.isArray(d.termEdits.added) && typeof d.termEdits.edited === "object";
    if (!ok) { localStorage.removeItem(KEY); return null; }
    return d as GuestDeal;
  } catch {
    return null;
  }
}

export function hasGuestDeal(): boolean {
  return readGuestDeal() !== null;
}

export function clearGuestDeal(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
