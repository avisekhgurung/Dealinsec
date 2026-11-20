/**
 * The live pieces of a running Client Radar search, shared by the first run (/start) and Client Radar itself, so the
 * two never drift: a radar, the run's OWN counters counting up, how long it has been running, and the websites being
 * read right now. Nothing here is decoration standing in for data: every number is the run's (shared/first-run.ts).
 */
import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { liveStats, readingNow } from "@shared/first-run";

/** A number that counts up to its new value (a quarter of a second), so a live screen visibly moves. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current, diff = value - start;
    if (!diff) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 260);
      setShown(Math.round(start + diff * k));
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown}</>;
}

/** Minutes and seconds since `since`, ticking once a second while `running`. */
export function useElapsed(since: string | undefined, running: boolean): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!running) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [running]);
  if (!since) return "0:00";
  const s = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The radar sweep with three blips (styles in index.css; still for reduced motion). */
export function RadarDisplay({ className }: { className?: string }) {
  return (
    <div className={cn("dis-radar", className)} aria-hidden>
      <span className="dis-blip left-[28%] top-[30%]" style={{ animationDelay: "0.3s" }} />
      <span className="dis-blip left-[66%] top-[42%]" style={{ animationDelay: "1.1s" }} />
      <span className="dis-blip left-[44%] top-[72%]" style={{ animationDelay: "1.9s" }} />
    </div>
  );
}

/** The four numbers that matter while a search works, from the run's counters. */
export function LiveStatsGrid({ counters, live = true, className }: { counters: Parameters<typeof liveStats>[0]; live?: boolean; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-2 sm:grid-cols-4", className)} data-testid="live-stats">
      {liveStats(counters).map((s) => (
        <div key={s.key} className="rounded-xl border bg-background/60 px-3 py-2">
          <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
          <dd className="text-2xl font-extrabold tabular-nums">{live ? <CountUp value={s.value} /> : s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Reading now: a.in · b.com" from the run's own companies, or nothing. */
export function ReadingNow({ cards, className }: { cards: { domain: string; status: string; researched?: boolean }[]; className?: string }) {
  const reading = readingNow(cards);
  if (!reading.length) return null;
  return <p className={cn("truncate text-xs text-muted-foreground", className)} data-testid="reading-now">Reading now: <span className="font-medium text-foreground">{reading.join(" · ")}</span></p>;
}

/** The "Live" pill and the elapsed time. */
export function LivePill() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>Live
    </span>
  );
}

export function Elapsed({ value, hint = "usually 2–4 min" }: { value: string; hint?: string }) {
  return <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="h-3.5 w-3.5" aria-hidden />{value}{hint ? ` · ${hint}` : ""}</p>;
}
