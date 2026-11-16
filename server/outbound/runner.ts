/**
 * The process-wide driver for prospect runs (server/workflow/runner.ts over prospect_runs). Kicked at boot, when a
 * run starts, and whenever someone looks at a run; it stops by itself when no run is left to work.
 *
 * Ownership: a claim returns the run with a fence (its claim number). Every write to the run is fenced, the lease is
 * renewed while a step works (so a long slice isn't taken over), and a worker that finds it lost the run stops.
 * When everything left is waiting for a retry, the run is parked (its lease held until then): no polling.
 */
import { createRunner, type StepResult, type Workflow } from "../workflow/runner";
import { LeaseLost, checkpoint, pipelineDeps, stepRun, type PipelineDeps } from "./pipeline";
import { outboundStore, prospectsTablesReady, type ClaimedRun, type OutboundStore } from "./store";

export const LEASE_MS = 90_000;
const RENEW_MS = LEASE_MS / 3;
/** A run claimed this many times without finishing is stuck (a bug or a hostile input): it is failed, not retried forever. Parking and slicing count as claims. */
export const MAX_CLAIMS = 500;
/** Three thrown steps in a row (no successful slice between them) end the run with a readable result — the same
 *  rule coworker tasks follow — instead of the UI showing a spinner while the claim counter crawls toward 500. */
export const MAX_CONSECUTIVE_ERRORS = 3;
/** No search needs hours: a run older than this is ended whatever it is doing, so a wedged one can't look
 *  "running" all day. Overridable for an unusual server (OUTBOUND_MAX_RUN_MINUTES, minimum 10). */
export const maxRunAgeMs = (env: NodeJS.ProcessEnv = process.env) => {
  const n = Number(env.OUTBOUND_MAX_RUN_MINUTES);
  return (Number.isFinite(n) && n >= 10 ? n : 120) * 60_000;
};

export interface WorkflowOptions { store?: OutboundStore; leaseMs?: number; renewMs?: number; maxClaims?: number; maxAgeMs?: number; ready?: () => Promise<boolean>; log?: (kind: string, fields: Record<string, unknown>) => void }

export function outboundWorkflow(deps: () => PipelineDeps, o: WorkflowOptions = {}): Workflow<ClaimedRun> {
  const store = o.store ?? outboundStore;
  const leaseMs = o.leaseMs ?? LEASE_MS, renewMs = o.renewMs ?? (o.leaseMs ? o.leaseMs / 3 : RENEW_MS), maxClaims = o.maxClaims ?? MAX_CLAIMS, maxAgeMs = o.maxAgeMs ?? maxRunAgeMs();
  const ready = o.ready ?? prospectsTablesReady;
  const log = o.log ?? ((kind, fields) => console.log(JSON.stringify({ kind, ...fields })));
  return {
    name: "prospect_runs",
    async claim(now) {
      if (!(await ready().catch(() => false))) return null;
      const run = await store.claimRun(now, leaseMs);
      if (run && run.attempts > maxClaims) {
        await store.setRunStatus(run.organizationId, run.id, "running", "failed", now, "stuck");
        return null;
      }
      // Never an aged-out run whose stage is already "done": that is the heal path (a crash between the two old
      // final writes), which finishes instantly with the run's own true outcome — ending it "too_long" would lie.
      if (run && run.stage !== "done" && now.getTime() - new Date(run.createdAt).getTime() > maxAgeMs) {
        await store.setRunStatus(run.organizationId, run.id, "running", "failed", now, "too_long");
        log("run_too_long", { runId: run.id, ageMs: now.getTime() - new Date(run.createdAt).getTime() });
        return null;
      }
      return run;
    },
    async step(run, deadline): Promise<StepResult> {
      // Keep the lease while this step works. A renewal that finds the run taken over stops the work; one that merely
      // errors does not (the next one tries again).
      let lost = false;
      const timer = setInterval(() => {
        store.setLease(run.id, run.fence, new Date(Date.now() + leaseMs)).then((ok) => { if (!ok) lost = true; }).catch(() => {});
      }, renewMs);
      timer.unref?.();
      try {
        const d: PipelineDeps = { ...deps(), leaseHeld: () => !lost };
        const fresh = await store.getRun(run.organizationId, run.id);
        if (!fresh || fresh.status !== "running") return "done"; // cancelled by the person
        Object.assign(run, fresh); // the fence is not a column, so a refreshed row keeps this worker's claim number
        const state = await stepRun(run, deadline, d);
        // A successful slice breaks the error streak. On "more" the checkpoint's recomputed counters drop the key;
        // a parked run keeps its counters, so clear it explicitly there (a finished run's counters are final anyway).
        if ((run.counters as Record<string, unknown>)?.consecutiveErrors) {
          delete (run.counters as Record<string, unknown>).consecutiveErrors;
          if (typeof state === "object") await store.updateRun(run.id, run.fence, { counters: run.counters, updatedAt: new Date() }).catch(() => {});
        }
        if (state === "more") await checkpoint(run, d);
        return state;
      } catch (e) {
        if (e instanceof LeaseLost) { log("lease_lost", { workflow: "prospect_runs", runId: run.id }); return "done"; }
        throw e;
      } finally {
        clearInterval(timer);
      }
    },
    park: async (run, until) => { await store.setLease(run.id, run.fence, until); },
    release: async (run) => { await store.setLease(run.id, run.fence, null); },
    nextWake: (now) => store.nextLeaseExpiry(now),
    async failed(run, err) {
      // A step threw unexpectedly. Count the streak on the row and, at MAX_CONSECUTIVE_ERRORS, end the run with a
      // readable result; below it, the lease expires and the run is retried (the old behaviour, now bounded).
      try {
        const n = (Number((run.counters as Record<string, unknown>)?.consecutiveErrors) || 0) + 1;
        log("run_step_failed", { runId: run.id, consecutive: n, errorType: (err as Error)?.name ?? "Error" });
        if (n >= MAX_CONSECUTIVE_ERRORS) await store.setRunStatus(run.organizationId, run.id, "running", "failed", new Date(), "error");
        else await store.updateRun(run.id, run.fence, { counters: { ...(run.counters as Record<string, unknown>), consecutiveErrors: n }, updatedAt: new Date() });
      } catch { /* the claim counter still gives up at MAX_CLAIMS */ }
    },
  };
}

export const outboundRunner = createRunner<ClaimedRun>(outboundWorkflow(pipelineDeps));
