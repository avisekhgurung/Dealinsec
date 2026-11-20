/**
 * The pipeline at a glance: one segment per stage with its count, from the
 * server's per-stage counts for the whole pipeline (archived leads left out).
 * A segment filters the list to that stage; pressing it again shows all.
 * The bar is only a picture of the same numbers, so it is hidden from screen readers.
 */
import { cn } from "@/lib/utils";
import { pipelineSummary } from "@shared/lead-view";
import type { LeadStatus } from "@shared/leads";

/** One colour per stage, shared with the lead rows' monograms (pages/leads.tsx). */
export const BAR: Record<LeadStatus, string> = {
  new: "bg-slate-400 dark:bg-slate-500",
  researching: "bg-sky-500",
  qualified: "bg-indigo-500",
  contacted: "bg-violet-500",
  replied: "bg-amber-500",
  meeting: "bg-orange-500",
  proposal: "bg-fuchsia-500",
  won: "bg-emerald-500",
  lost: "bg-neutral-300 dark:bg-neutral-600",
};

export function PipelineSummary({
  counts, status, onStatus, loading, searching,
}: {
  counts: Record<string, number> | undefined;
  /** The stage filter in force; "" is all. */
  status: string;
  onStatus: (status: string) => void;
  loading?: boolean;
  /** A search is on: the counts still describe the whole pipeline, and say so. */
  searching?: boolean;
}) {
  const p = pipelineSummary(counts);
  const chip = (key: string, label: string, n: number | null, i: number) => {
    const on = status === key;
    return (
      <button
        key={key || "all"} type="button" aria-pressed={on}
        onClick={() => onStatus(on && key ? "" : key)}
        className={cn(
          "flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60",
          on ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/25" : "border-border bg-background text-foreground hover:border-emerald-500/50 hover:bg-emerald-500/5",
          i === 8 && "lg:ml-2", // a small gap before the two ends
        )}
        data-testid={`chip-${key || "all"}`}
      >
        {key && <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", on ? "bg-white/80" : BAR[key as LeadStatus])} />}
        {label}
        <span className={cn("tabular-nums text-xs", on ? "text-white/80" : "text-muted-foreground")}>{n === null ? "…" : n}</span>
      </button>
    );
  };

  // Win rate over decided leads only (won + lost): never a percentage of leads still in play.
  const decided = p.won + p.lost;
  const winRate = decided > 0 ? Math.round((p.won / decided) * 100) : null;
  const stat = (label: string, value: string | number, tone: string, testId: string) => (
    <div className="min-w-0 rounded-2xl border bg-background/70 px-3.5 py-2.5" data-testid={testId}>
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className={cn("text-2xl font-extrabold tabular-nums leading-tight", tone)}>{loading ? "…" : value}</p>
    </div>
  );
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-sm ring-1 ring-emerald-500/10 lg:p-5" aria-label="Pipeline by stage" data-testid="pipeline-summary">
      <div aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h2 className="text-base font-bold tracking-tight">Pipeline</h2>
        <p className="text-xs text-muted-foreground" data-testid="pipeline-totals">
          {loading ? "Counting…" : <>{p.open} open · {p.won} won · {p.lost} lost{searching ? " · whole pipeline, not just this search" : ""}</>}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:max-w-md">
        {stat("Open", p.open, "text-foreground", "pipeline-stat-open")}
        {stat("Won", p.won, "text-emerald-600 dark:text-emerald-400", "pipeline-stat-won")}
        {stat("Win rate", winRate === null ? "—" : `${winRate}%`, "text-foreground", "pipeline-stat-winrate")}
      </div>
      <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        {p.segments.filter((s) => s.count > 0).map((s) => (
          <span key={s.status} className={cn("h-full first:rounded-l-full last:rounded-r-full transition-opacity", BAR[s.status], status && status !== s.status && "opacity-30")} style={{ width: `${s.share * 100}%` }} />
        ))}
      </div>
      {/* Scrolls sideways inside itself on a phone, never the page. */}
      <div className="relative -mx-4 mt-3 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:overflow-visible lg:px-0" role="group" aria-label="Filter by stage">
        <div className="flex w-max gap-1.5 lg:w-auto lg:flex-wrap">
          {chip("", "All", loading ? null : p.total, -1)}
          {p.segments.map((s, i) => chip(s.status, s.label, loading ? null : s.count, i + 1))}
        </div>
      </div>
    </section>
  );
}
