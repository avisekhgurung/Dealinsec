/**
 * Dashboard link into the pipeline. Quietly absent where leads aren't available (no access, or not set up yet).
 *
 *   strip  one line: "Leads · 12 open". Used above the Deal Suite's numbers, across the full width.
 *   tile   the same link as a tall card beside the Client Search funnel: the open total, then every open stage
 *          with its count, then won and lost. The card is stretched to the funnel's height, so one line in it read
 *          as a broken, empty box (20 Nov 2026); the stages are what belongs in that space.
 *
 * Both read the same list query the Leads page reads, so nothing is fetched twice and the numbers always agree.
 */
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ChevronRight, Target } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { canSeeModule } from "@shared/permissions";
import { listUrl, stageLabel, type LeadList } from "@/lib/leads";
import { cn } from "@/lib/utils";

/** The stages a lead is in while it can still be won, in pipeline order. */
export const OPEN_STAGES = ["new", "researching", "qualified", "contacted", "replied", "meeting", "proposal"] as const;

/** What the tile shows, from the list's stage counts alone. */
export function leadsTileModel(counts: Record<string, number>, total: number) {
  const n = (s: string) => Math.max(0, Number(counts[s] ?? 0) || 0);
  const stages = OPEN_STAGES.map((s) => ({ stage: s, label: stageLabel(s), count: n(s) }));
  const open = stages.reduce((sum, s) => sum + s.count, 0);
  const most = Math.max(1, ...stages.map((s) => s.count));
  return { empty: total === 0, open, won: n("won"), lost: n("lost"), stages: stages.map((s) => ({ ...s, share: s.count / most })) };
}

export function LeadsStrip({ variant = "strip" }: { variant?: "strip" | "tile" }) {
  const { user } = useAuth();
  const allowed = canSeeModule(user as any, "finding");
  const { data } = useQuery<LeadList>({ queryKey: [listUrl({})], enabled: allowed });
  if (!allowed || !data) return null;
  const m = leadsTileModel(data.counts, data.total);
  const summary = m.empty ? "Start your pipeline: add the companies you want to win." : `${m.open} open${m.won ? ` · ${m.won} won` : ""}${m.lost ? ` · ${m.lost} lost` : ""}`;
  const head = (
    <span className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300"><Target className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Leads</span>
        <span className="block truncate text-xs text-muted-foreground">{summary}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </span>
  );
  if (variant === "strip" || m.empty) {
    return <Link href="/leads" className={cn("rounded-3xl border border-border bg-card px-4 py-3 shadow-sm transition-colors hover:bg-muted/40", variant === "tile" ? "flex flex-col justify-center" : "block")} data-testid="dashboard-leads">{head}</Link>;
  }
  return (
    <Link href="/leads" className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:bg-muted/40" data-testid="dashboard-leads" data-variant="tile" aria-label={`Leads: ${summary}. Open the pipeline.`}>
      {head}
      <span className="block">
        <span className="block text-4xl font-extrabold tabular-nums leading-none tracking-tight">{m.open}</span>
        <span className="mt-1 block text-xs text-muted-foreground">open {m.open === 1 ? "lead" : "leads"} in your pipeline</span>
      </span>
      <ul className="flex flex-1 flex-col justify-center gap-2" data-testid="dashboard-leads-stages">
        {m.stages.map((s) => (
          <li key={s.stage} className="grid grid-cols-[6.5rem_minmax(0,1fr)_1.75rem] items-center gap-2 text-xs" data-stage={s.stage}>
            <span className={cn("truncate", s.count ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-emerald-500/80" style={{ width: s.count ? `${Math.max(6, Math.round(s.share * 100))}%` : "0%" }} />
            </span>
            <span className={cn("text-right tabular-nums", s.count ? "font-semibold" : "text-muted-foreground")}>{s.count}</span>
          </li>
        ))}
      </ul>
      <span className="flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
        <span><b className="font-semibold text-foreground tabular-nums">{m.won}</b> won · <b className="font-semibold text-foreground tabular-nums">{m.lost}</b> lost</span>
        <span className="font-medium text-emerald-700 dark:text-emerald-400">Open leads</span>
      </span>
    </Link>
  );
}
