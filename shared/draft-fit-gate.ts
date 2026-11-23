/**
 * What the ideal-client verdict means for WRITING to a lead. Pure: no database, no network, no model.
 *
 * The verdict itself is shared/fit.ts: plain rules over what the person typed and what the company states about
 * itself, where a missing fact is always "unknown" and never a mismatch. This module only decides what to DO with it,
 * so that one table governs every draft — a single message, three versions, a campaign, or an AI coworker's task.
 *
 *   excluded   write anyway  the person's own exclusion list covers this company: Mika still writes, carefully, and says so
 *   weak       write anyway  nothing matched and something mismatched: the same
 *   partial    cautious      some of it matched: write, but claim nothing the evidence doesn't carry
 *   strong     write         everything that could be checked, matched
 *   unclear    write         the profile has nothing comparable, or the lead has nothing to compare: not a reason to refuse
 *   no_profile write         no ideal client saved at all: a blank profile may not invent a restriction
 *
 * Nothing refuses a PERSON any more (founder's call, 24 Nov 2026: "Mika should write no matter what"). A lead that
 * doesn't match is written to like a partial one — ask, never assume they need what the sender sells — and the
 * warning is shown beside the message instead of in front of the button. Only an AI coworker working on its own
 * (`by: "agent"`) still skips an excluded or non-matching lead (`agentSkips`), because no person saw the warning.
 *
 * The two "write" rows at the bottom are deliberate. Silence in a profile is not a preference, so a workspace that
 * has set nothing gets exactly the behaviour it had before any of this existed.
 */
import { VERDICT_LABEL, type FitResult, type FitSignal, type FitVerdict } from "./fit";

/** What the caller should do: write it, write it carefully, or write it carefully and show why it doesn't match. */
export type FitAction = "write" | "write_cautiously" | "write_anyway";

const ACTION_OF: Record<FitVerdict, FitAction> = {
  excluded: "write_anyway",
  weak: "write_anyway",
  partial: "write_cautiously",
  strong: "write",
  unclear: "write",
  no_profile: "write",
};

export interface FitGate {
  action: FitAction;
  verdict: FitVerdict;
  /** "Strong fit", "Excluded", … — the same words the lead page shows. */
  label: string;
  /** One line on why, from the verdict itself. */
  headline: string;
  /** Each thing that was compared and how it came out: the evidence behind the verdict. */
  signals: FitSignal[];
  /** The exclusions the lead's own words hit. */
  excludedBy: string[];
  /** What the lead would need for more of the profile to be comparable. */
  missing: string[];
  /** Exclusions written as whole sentences, which the check can't compare (shared/fit.ts exclusionHits). */
  exclusionsNotCompared: string[];
  /** What to do next, in the person's terms. */
  next: string;
  /** Why it doesn't match, for the warning beside the message. Empty for the actions that just write. */
  message: string;
  /** An AI coworker working on its own skips this lead (excluded or not matching): no person saw the warning. */
  agentSkips: boolean;
}

const mismatches = (signals: FitSignal[]) => signals.filter((s) => s.status === "mismatch").map((s) => s.detail);

export function draftFitGate(fit: FitResult): FitGate {
  const action = ACTION_OF[fit.verdict];
  const base = {
    action, verdict: fit.verdict, label: VERDICT_LABEL[fit.verdict], headline: fit.headline,
    signals: fit.signals, excludedBy: fit.excludedBy, missing: fit.missing,
    exclusionsNotCompared: fit.exclusionsNotCompared ?? [],
  };
  if (fit.verdict === "excluded") {
    return {
      ...base, agentSkips: true,
      next: "If this kind of client really isn't for you, archive the lead. Otherwise change that exclusion in Settings.",
      message: `This matches a kind of client you excluded: ${fit.excludedBy.join(", ")}. Mika still writes, carefully: she won't call them a good fit or assume they need what you offer.`,
    };
  }
  if (fit.verdict === "weak") {
    const why = mismatches(fit.signals);
    return {
      ...base, agentSkips: true,
      next: "Read the message against what you know about them before you send it.",
      message: `This lead doesn't match your ideal client${why.length ? `: ${why.join(" ")}` : "."} Mika still writes, carefully: she asks rather than assumes they need what you offer.`,
    };
  }
  if (action === "write_cautiously") {
    return {
      ...base, agentSkips: false,
      next: fit.missing.length ? `Research ${fit.missing.join(" and ")} to be sure of the rest.` : "Read the draft against what you actually know about them.",
      message: "",
    };
  }
  return {
    ...base, agentSkips: false,
    next: fit.verdict === "no_profile"
      ? "Set your ideal client in Settings so drafts can be checked against it."
      : fit.missing.length ? `Research ${fit.missing.join(" and ")} so more of your profile can be compared.` : "Read and approve the draft.",
    message: "",
  };
}

/** The caution a cautious draft puts in front of the model: a limit on what it may claim, never a new fact. */
export function fitCaution(gate: FitGate): string | null {
  if (gate.action === "write") return null;
  const why = mismatches(gate.signals);
  return [
    gate.action === "write_anyway" ? "This company does not match what the sender is usually looking for." : "This company matches only part of what the sender is looking for.",
    why.length ? `What doesn't match: ${why.join(" ")}` : null,
    "So do not assume they have the problem the sender solves, do not call them a good fit, and ask rather than assert.",
  ].filter(Boolean).join(" ");
}
