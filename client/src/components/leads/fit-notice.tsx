/**
 * Why this lead doesn't match the saved ideal client, shown beside the write buttons (shared/draft-fit-gate.ts
 * "write_anyway"). It never stops anything: Mika still writes, carefully, and the person decides whether to send.
 * Excluded (their own exclusion list) reads stronger than weak (nothing matched). It states only what the check
 * compared; a missing fact is said to be missing, never counted as a mismatch.
 */
import { Check, CircleHelp, TriangleAlert, X } from "lucide-react";
import type { FitGate } from "@shared/draft-fit-gate";

const ICON = { match: Check, mismatch: X, unknown: CircleHelp } as const;
const ICON_STYLE = { match: "text-emerald-600", mismatch: "text-rose-600", unknown: "text-muted-foreground" } as const;

export function FitNotice({ fit }: { fit: FitGate }) {
  const refused = fit.verdict === "excluded";
  return (
    <div
      className="mt-1.5 space-y-2 rounded-lg border border-amber-300 bg-amber-50/60 p-2.5 dark:border-amber-900 dark:bg-amber-950/30"
      data-testid={`outreach-fit-${refused ? "excluded" : "weak"}`}
    >
      <p className="flex items-start gap-2 text-sm font-medium">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
        <span className="min-w-0 break-words">{fit.label}: {fit.headline}</span>
      </p>
      {fit.signals.length > 0 && (
        <ul className="space-y-1">
          {fit.signals.map((s) => {
            const Icon = ICON[s.status];
            return (
              <li key={s.key} className="flex items-start gap-2 text-xs text-muted-foreground">
                <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${ICON_STYLE[s.status]}`} aria-hidden />
                <span className="min-w-0 break-words">{s.detail}</span>
              </li>
            );
          })}
        </ul>
      )}
      {fit.missing.length > 0 && <p className="text-xs text-muted-foreground">Not known yet: {fit.missing.join(", ")}. Missing facts are never counted against a company.</p>}
      {fit.exclusionsNotCompared.length > 0 && (
        <p className="text-xs text-muted-foreground" data-testid="outreach-fit-wordy-exclusions">
          Written as whole sentences, so they can't be compared automatically: {fit.exclusionsNotCompared.join("; ")}. Shorten them, or use the industry and size criteria.
        </p>
      )}
      <p className="text-xs font-medium" data-testid="outreach-fit-still-writes">Mika still writes it, carefully: she won't call them a good fit or assume they need what you offer.</p>
      <p className="text-xs text-muted-foreground">{fit.next}</p>
    </div>
  );
}
