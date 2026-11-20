/**
 * One letter per prospect, so a person can work the best ones first and export only those: worked out from the
 * three things the workspace already keeps apart (shared/prospect-workspace.ts), never a new judgement.
 *
 *   A  Contact now      fits your ideal client, has a recent reason to reach out, and a way to reach them
 *   B  Good lead        fits (or partly fits), with a recent reason OR a way to reach them, not both
 *   C  Research more    fits, but neither a recent reason nor a way to reach them yet
 *   X  Not a fit        doesn't fit the ideal client, or was set aside
 *
 * A needs a real fit check ("match"): with no ideal client set, nothing is checked, so the best a prospect can be is B.
 * "A recent reason" is the readiness rule's own (ready / qualified: credible, dated, not stale evidence).
 * "A way to reach them" is a published email, phone, contact form, or a person's email: never a guess.
 */
import type { IcpFit, ReadinessState } from "./prospect-workspace";

export const GRADES = ["A", "B", "C", "X"] as const;
export type Grade = (typeof GRADES)[number];
export const GRADE_LABEL: Record<Grade, string> = { A: "A · Contact now", B: "B · Good lead", C: "C · Research more", X: "Not a fit" };

export interface GradeInput { icpFit: IcpFit; readiness: ReadinessState; reachable: boolean }

export function gradeOf(r: GradeInput): { grade: Grade; reason: string } {
  if (r.readiness === "not_a_fit" || r.readiness === "rejected" || r.icpFit === "not_qualified") {
    return { grade: "X", reason: r.readiness === "rejected" ? "Set aside during research" : "Doesn't fit your ideal client" };
  }
  const reason = r.readiness === "ready" || r.readiness === "qualified";
  const missing = [!reason && "a recent reason to reach out", !r.reachable && "a way to contact them"].filter(Boolean) as string[];
  if (r.icpFit === "match" && reason && r.reachable) return { grade: "A", reason: "Fits, has a recent reason, and can be contacted" };
  if (reason || r.reachable) {
    const fitNote = r.icpFit === "partial" ? "Fits only partly" : r.icpFit === "unknown" ? "Fit not checked (set your ideal client)" : null;
    return { grade: "B", reason: [fitNote, missing.length ? `Missing ${missing.join(" and ")}` : null].filter(Boolean).join(" · ") };
  }
  return { grade: "C", reason: `Missing ${missing.join(" and ")}` };
}

/** Whether a prospect can be reached through something it published, or a person's own email. */
export function isReachable(r: { emailStatus: string; phoneStatus: string; contactForm: boolean }): boolean {
  return r.emailStatus !== "none" || r.phoneStatus !== "none" || r.contactForm;
}
