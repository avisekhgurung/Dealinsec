/**
 * The person's own verdict on a prospect: Keep, Maybe or Reject, with an optional reason in their own words. One per
 * prospect per workspace (the latest wins), cleared by sending null.
 *
 * What it changes, and nothing more:
 *   - Reject sets the company aside in every LATER search of this workspace (shared/prospect.ts rankCandidates,
 *     reason "you_rejected"): it is never offered again until the person takes the Reject back. The run that found
 *     it keeps showing it, marked, so nothing silently disappears from a list being read.
 *   - Keep and Maybe change no score, readiness or allowance: they are the person's sorting, shown back to them.
 * No model reads it and nothing is "learned" from it.
 *
 * Before 15 Nov 2026 the four values were relevant / not_relevant / duplicate / already_contacted. None were ever
 * stored on production, but the database still accepts them, so `normalizeFeedback` reads them as their new meaning.
 */
export const PROSPECT_FEEDBACK = ["keep", "maybe", "reject"] as const;
export type ProspectFeedback = (typeof PROSPECT_FEEDBACK)[number];
export const isProspectFeedback = (x: unknown): x is ProspectFeedback => typeof x === "string" && (PROSPECT_FEEDBACK as readonly string[]).includes(x);
export const PROSPECT_FEEDBACK_LABEL: Record<ProspectFeedback, string> = { keep: "Keep", maybe: "Maybe", reject: "Reject" };

/** One-tap reasons offered on Reject; the person can also type their own. Stored as the words shown. */
export const REJECT_REASON_CHOICES = ["Not a fit", "Too big", "Too small", "Duplicate", "Already contacted", "Wrong country"] as const;
export const FEEDBACK_REASON_MAX = 200;

/** A stored verdict as it is read back: the value in today's terms and the reason, if any. */
export interface FeedbackRecord { value: ProspectFeedback; reason: string | null }

const LEGACY: Record<string, FeedbackRecord> = {
  relevant: { value: "keep", reason: null },
  not_relevant: { value: "reject", reason: "Not a fit" },
  duplicate: { value: "reject", reason: "Duplicate" },
  already_contacted: { value: "reject", reason: "Already contacted" },
};

/** A stored row in today's terms, or null for anything unrecognised (never a reason to fail a page). */
export function normalizeFeedback(value: unknown, reason: unknown = null): FeedbackRecord | null {
  const r = cleanReason(reason);
  if (isProspectFeedback(value)) return { value, reason: value === "reject" || r ? r : null };
  const old = typeof value === "string" ? LEGACY[value] : undefined;
  return old ? { value: old.value, reason: r ?? old.reason } : null;
}

/** The reason as it is stored: one line, trimmed, at most FEEDBACK_REASON_MAX characters; empty is none. */
export function cleanReason(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.replace(/\s+/g, " ").trim().slice(0, FEEDBACK_REASON_MAX).trim();
  return s ? s : null;
}

/** Whether this verdict keeps the company out of the workspace's later searches. */
export const setsAside = (f: FeedbackRecord | null | undefined): boolean => f?.value === "reject";
