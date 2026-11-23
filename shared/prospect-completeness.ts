/**
 * How complete a prospect is, in five plain things a person needs before writing to a company:
 *   fit · a reason to write now · a way to reach them · who decides · a gap on their website
 * and the ONE next step that fills the most important missing one.
 *
 * Read from what the prospect card already carries (stored, checked findings): nothing here is guessed, and it
 * never changes the prospect's classification (Ready / Qualified / …) or its grade — it only says what is known.
 * Pure: no network, no model.
 */

export type CompletenessKey = "fit" | "reason" | "contact" | "decider" | "gap";

export interface CompletenessItem { key: CompletenessKey; label: string; have: boolean }

export interface CompletenessInput {
  classification?: "ready" | "qualified" | "not_researched" | "insufficient_evidence" | "not_a_fit";
  /** The fit check's verdict ("strong" | "partial" | "unclear" …), or null when no fit was judged. */
  fitVerdict?: string | null;
  timing?: "strong" | "context" | "stale" | "undated" | "none";
  contact?: "verified" | "public" | "none";
  hasDecisionMaker: boolean;
  /** How many website gaps their home page shows (shared/site-signals.ts). */
  gaps: number;
  /** Set aside by a check or by the person. */
  setAside: boolean;
  /** The only address known is a shared inbox such as info@ (shared/site-emails.ts mailboxKind). */
  sharedInbox?: boolean;
}

export interface Completeness {
  items: CompletenessItem[];
  have: number;
  total: number;
  /** One short, plain next step, or null when there is nothing to do (set aside / not a fit). */
  next: string | null;
}

export const COMPLETENESS_LABEL: Record<CompletenessKey, string> = {
  fit: "Fit", reason: "Reason to write now", contact: "Way to reach them", decider: "Who decides", gap: "Website gap",
};

export function prospectCompleteness(i: CompletenessInput): Completeness {
  const fit = i.fitVerdict === "strong" || i.fitVerdict === "partial";
  const has: Record<CompletenessKey, boolean> = {
    fit,
    reason: i.timing === "strong",
    contact: i.contact === "verified" || i.contact === "public",
    decider: i.hasDecisionMaker,
    gap: i.gaps > 0,
  };
  const items = (Object.keys(COMPLETENESS_LABEL) as CompletenessKey[]).map((key) => ({ key, label: COMPLETENESS_LABEL[key], have: has[key] }));
  const have = items.filter((x) => x.have).length;
  return { items, have, total: items.length, next: nextStep(i, has) };
}

function nextStep(i: CompletenessInput, has: Record<CompletenessKey, boolean>): string | null {
  if (i.setAside || i.classification === "not_a_fit") return null;
  if (i.classification === "not_researched") return "Research it to check the fit, a reason to write now and who decides.";
  if (!has.fit) return "Research it again to check whether they fit who you serve.";
  if (!has.contact) return "Find a way to reach them: open the AI brief, or save it and use “Find contact on social”.";
  if (i.classification === "ready" || has.reason) {
    if (i.sharedInbox) {
      return has.decider
        ? "Write the first message. The only address is a shared inbox, so try their LinkedIn first (“Find contact on social” on its lead page)."
        : "Find the owner first: the only address is a shared inbox (use “Find contact on social” on its lead page). Then write the first message.";
    }
    return has.decider ? "Write the first message." : "Write the first message. If you can, find the owner first (save it, then “Find contact on social”).";
  }
  return "Look for a reason to write now: research it again, or use “Look outside their website” in the AI brief.";
}
