/**
 * The research queue for a bulk list: the person ticks the companies worth a closer look (or "the first 5 / 10"),
 * and DealInSec researches only those, one after another, in the order shown. Each one is the same Research the
 * AI brief offers (POST /api/outbound/prospects/:id/research), so the server's own checks apply to every company:
 * a bulk-list company uses one researched lead the first time, and the queue stops, saying why, the moment the
 * plan's allowance runs out. Nothing is researched that wasn't picked.
 *
 * It runs in this page: leaving the page stops it after the company it is on (those already done stay done).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, ListChecks, Loader2, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUpgradeModal } from "@/components/upgrade-modal";
import { OUTBOUND_USAGE_URL, useOutboundUsage } from "@/components/outbound/usage-note";
import { isUpgradeError, parseApiError } from "@/lib/api-error";
import { leadCall, leadError } from "@/lib/leads";
import { prospectUrl, runUrl, type ProspectCard } from "@/lib/outbound";
import { queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

/** The most one queue takes: enough to work through a list, small enough to finish while the page is open. */
export const QUEUE_MAX = 20;

export type PickState = "queued" | "researching" | "done" | "failed";

interface Progress { total: number; done: number; failed: number; current: number | null; stoppedWhy: string | null; finished: boolean }

export function useResearchQueue(runId: string) {
  const [picked, setPicked] = useState<number[]>([]);
  const [states, setStates] = useState<Record<number, PickState>>({});
  const [progress, setProgress] = useState<Progress | null>(null);
  const stop = useRef(false);
  const alive = useRef(true);
  const { openUpgradeModal } = useUpgradeModal();
  // Set on every mount (React's dev double-mount runs the cleanup once in between); leaving the page stops the queue.
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current = true; }; }, []);
  const running = !!progress && !progress.finished;

  const toggle = useCallback((id: number, on: boolean) => setPicked((xs) => (on ? (xs.includes(id) || xs.length >= QUEUE_MAX ? xs : [...xs, id]) : xs.filter((x) => x !== id))), []);
  const set = useCallback((ids: number[]) => setPicked(ids.slice(0, QUEUE_MAX)), []);

  const start = useCallback(async (order: number[]) => {
    const ids = order.filter((id) => picked.includes(id));
    if (!ids.length) return;
    stop.current = false;
    setStates(Object.fromEntries(ids.map((id) => [id, "queued" as PickState])));
    let done = 0, failed = 0, why: string | null = null;
    setProgress({ total: ids.length, done, failed, current: null, stoppedWhy: null, finished: false });
    for (const id of ids) {
      if (stop.current) { why = why ?? "Stopped. The companies already researched stay researched."; break; }
      setStates((s) => ({ ...s, [id]: "researching" }));
      setProgress((p) => p && { ...p, current: id });
      try {
        await leadCall("POST", prospectUrl(id, "research"), { runId });
        done++;
        setStates((s) => ({ ...s, [id]: "done" }));
        setPicked((xs) => xs.filter((x) => x !== id));
      } catch (e) {
        const parsed = parseApiError(e);
        setStates((s) => ({ ...s, [id]: "failed" }));
        failed++;
        // Out of researched leads: nothing after this one could be researched either, so the queue stops here.
        if (isUpgradeError(parsed) || parsed.status === 429 || parsed.status === 402) {
          why = parsed.error ?? leadError(e);
          if (isUpgradeError(parsed) && alive.current) openUpgradeModal({ feature: "outbound" });
          stop.current = true;
        }
      }
      if (alive.current) setProgress((p) => p && { ...p, done, failed });
      await queryClient.invalidateQueries({ queryKey: [runUrl(runId)] });
    }
    void queryClient.invalidateQueries({ queryKey: [OUTBOUND_USAGE_URL] });
    void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && (k.queryKey[0] as string).startsWith("/api/outbound/prospects") });
    if (alive.current) setProgress((p) => p && { ...p, done, failed, current: null, stoppedWhy: why, finished: true });
  }, [picked, runId, openUpgradeModal]);

  return { picked, states, progress, running, toggle, set, start, stop: () => { stop.current = true; }, dismiss: () => setProgress(null) };
}

export type ResearchQueue = ReturnType<typeof useResearchQueue>;

/** The bar above a list's cards: pick the first few, see how many researched leads it will use, start, watch, stop. */
export function ResearchQueueBar({ queue, candidates, canEdit }: { queue: ResearchQueue; candidates: ProspectCard[]; canEdit: boolean }) {
  const usage = useOutboundUsage(canEdit);
  const plan = usage.data?.usage.plan;
  // Unlimited workspaces have no allowance to show; otherwise the queue never offers more than is left.
  const left = plan && plan.tier !== "unlimited" ? plan.prospects?.remaining ?? null : null;
  const room = Math.min(QUEUE_MAX, candidates.length, left ?? QUEUE_MAX);
  const ids = candidates.map((p) => p.id);
  const { picked, progress, running } = queue;
  const n = picked.length;
  const over = left !== null && n > left;
  const name = (id: number | null) => candidates.find((p) => p.id === id)?.name ?? null;

  if (!canEdit || (!candidates.length && !progress)) return null;
  return (
    <div className="space-y-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 shadow-sm" data-testid="research-queue">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm" aria-hidden><ListChecks className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Pick the best ones to research</p>
          <p className="text-xs text-muted-foreground">
            {candidates.length} {candidates.length === 1 ? "company is" : "companies are"} not researched yet. Tick the ones worth a closer look and DealInSec researches only those, one by one: fit, a reason to write now, who decides.
            {left !== null && <> Each uses 1 researched lead · <span className="font-medium text-foreground">{left} left</span>.</>}
          </p>
        </div>
      </div>

      {!running && (
        <div className="flex flex-wrap items-center gap-2">
          {room > 0 && Array.from(new Set([5, 10, 20].map((k) => Math.min(k, room)))).map((take) => (
            <Button key={take} size="sm" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => queue.set(ids.slice(0, take))} data-testid={`queue-pick-${take}`}>Pick the first {take}</Button>
          ))}
          {n > 0 && <Button size="sm" variant="ghost" className="min-h-11 sm:min-h-8" onClick={() => queue.set([])} data-testid="queue-clear">Clear</Button>}
          <Button size="sm" className="ml-auto min-h-11 bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 sm:min-h-8" disabled={n === 0 || over} onClick={() => void queue.start(ids)} data-testid="queue-start">
            {n ? `Research ${n} ${n === 1 ? "company" : "companies"}` : "Tick companies to research"}
          </Button>
        </div>
      )}
      {!running && over && <p className="text-xs font-medium text-amber-800 dark:text-amber-300" data-testid="queue-over">You have {left} researched {left === 1 ? "lead" : "leads"} left. Untick {n - left!} or <Link href="/pricing" className="underline underline-offset-2">get more</Link>.</p>}
      {!running && left === 0 && <p className="text-xs font-medium text-amber-800 dark:text-amber-300">No researched leads left this month. <Link href="/pricing" className="underline underline-offset-2">Get more</Link>.</p>}

      {progress && (
        <div className="space-y-1.5" aria-live="polite" data-testid="queue-progress" data-finished={progress.finished ? "yes" : "no"}>
          <div className="flex items-center gap-2 text-sm">
            {running ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" aria-hidden /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />}
            <span className="min-w-0 flex-1">
              {/* The company on its own line, cut to one line: a long clinic name must not push the Stop button around. */}
              {running
                ? <>Researching {Math.min(progress.done + progress.failed + 1, progress.total)} of {progress.total}…{name(progress.current) ? <span className="block truncate font-medium" data-testid="queue-current">{name(progress.current)}</span> : null}</>
                : <>Researched {progress.done} of {progress.total}{progress.failed ? ` · ${progress.failed} couldn't be researched` : ""}.</>}
            </span>
            {running
              ? <Button size="sm" variant="outline" className="min-h-11 sm:min-h-8" onClick={queue.stop} data-testid="queue-stop"><Square className="mr-1.5 h-3.5 w-3.5" />Stop</Button>
              : <Button size="sm" variant="ghost" className="min-h-11 sm:min-h-8" onClick={queue.dismiss}>Done</Button>}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className={cn("h-full rounded-full bg-emerald-500 transition-all")} style={{ width: `${((progress.done + progress.failed) / Math.max(1, progress.total)) * 100}%` }} />
          </div>
          {running && <p className="text-[11px] text-muted-foreground">Keep this page open. Each company takes about half a minute; its card updates when it's done.</p>}
          {progress.stoppedWhy && <p className="text-xs font-medium text-amber-800 dark:text-amber-300" data-testid="queue-stopped">{progress.stoppedWhy}</p>}
        </div>
      )}
    </div>
  );
}

/** The tick on a not-yet-researched card; its state while the queue works on it. */
export function PickBox({ id, name, queue }: { id: number; name: string; queue: ResearchQueue }) {
  const st = queue.states[id];
  const on = queue.picked.includes(id);
  if (st === "researching") return <p className="flex min-h-11 items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 sm:min-h-0" data-testid="pick-state" data-state="researching"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Researching…</p>;
  if (st === "failed") return <p className="flex min-h-11 items-center text-xs font-medium text-amber-800 dark:text-amber-300 sm:min-h-0" data-testid="pick-state" data-state="failed">Couldn't research this one</p>;
  const full = !on && queue.picked.length >= QUEUE_MAX;
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium sm:min-h-0", queue.running && "pointer-events-none opacity-60")} title={full ? `A queue takes up to ${QUEUE_MAX} companies` : undefined}>
      <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={on} disabled={queue.running || full} onChange={(e) => queue.toggle(id, e.target.checked)} aria-label={`Pick ${name} to research`} data-testid="pick-research" />
      {st === "queued" ? "In the queue" : on ? "Picked to research" : "Pick to research"}
    </label>
  );
}
