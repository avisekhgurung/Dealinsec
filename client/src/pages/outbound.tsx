/**
 * Client Radar: say who you want to reach; DealInSec finds real companies, checks their websites, reads what they say,
 * looks for reasons to reach out now, scores each one with the same 100-point score as a lead, and shows only what it
 * can back with evidence. Nothing is contacted. The good ones are added to Leads by you.
 */
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, Loader2, Radar, Search, Sparkles, Square, X } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { trackEvent } from "@/lib/analytics";
import { useUpgradeModal } from "@/components/upgrade-modal";
import { isUpgradeError, parseApiError } from "@/lib/api-error";
import { NotificationBell } from "@/components/notification-bell";
import { FlowSteps, flowState } from "@/components/outbound/flow-steps";
import { ProspectBrief } from "@/components/outbound/prospect-brief";
import { ProspectCard, ProspectCardSkeleton } from "@/components/outbound/prospect-card";
import { ProspectWorkspace } from "@/components/outbound/prospect-workspace";
import { OutreachQueue, outreachQueueKey, type QueueItem } from "@/components/outbound/outreach-queue";
import { OutreachOverview } from "@/components/studio/outreach-overview";
import { SegmentedTabs } from "@/components/outbound/segmented-tabs";
import { SalesFunnel } from "@/components/outbound/sales-funnel";
import { StrategyStats } from "@/components/outbound/strategy-stats";
import { SocialIntent } from "@/components/outbound/social-intent";
import { OUTBOUND_USAGE_URL, UsageNote, searchBlockedReason, useOutboundUsage } from "@/components/outbound/usage-note";
import { LocalSearch, type LocalFields } from "@/components/outbound/local-search";
import { IdealClientDialog } from "@/components/leads/ideal-client-dialog";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { IDEAL_CLIENT_URL, leadCall, leadError, type IdealClientResponse } from "@/lib/leads";
import { stagger, staggerItem, useCalmMotion } from "@/lib/motion";
import { queryClient } from "@/lib/queryClient";
import { COUNTRY_NAME, ICP_URL, OUTBOUND_RUNS_URL, RUN_ERROR, RUN_STAGE_LABEL, countryName, runUrl, prospectUrl, type ParsedIcp, type ProspectCard as Card_, type RunView } from "@/lib/outbound";
import { MAX_QUANTITY as LIST_MAX_COMPANIES, describeIcp, icpFromIdealClient, icpSchema, searchStrategies } from "@shared/icp";
import { SEGMENT_LABEL, SEGMENT_PRESETS, offerLine, type SegmentPreset } from "@shared/opportunity-queries";
import { ClientProfiles } from "@/components/outbound/client-profiles";
import { Campaigns } from "@/components/outbound/campaigns";
import { PlanUsage, ResultsOverview } from "@/components/outbound/results-overview";
import { profileMatch } from "@shared/acquisition-profile";
import { REQUIREMENT_LABEL } from "@shared/profile-keys";
import { SIGNAL_LABEL } from "@shared/prospect";
import { DISCOVERY_PRESETS, suggestDiscoveryMode, type DiscoveryMode, type DiscoveryPreset } from "@shared/local-discovery";
import { takeOutboundPrefill } from "@/lib/outbound-prefill";
import { getTargetMarket } from "@/lib/first-goal";
import { cn } from "@/lib/utils";
import { memberCan } from "@shared/permissions";

/** The accessible name of the row of tabs; also how an arriving link finds it to bring it into view. */
const VIEWS_LABEL = "Client Radar views";
const EXAMPLES = [
  "Dentists in Siliguri",
  "Cafes in Pune",
  "Digital marketing agencies in the US with 5–30 people",
  "UK accounting firms that work with restaurants",
];

/**
 * Ready-made searches (shared/local-discovery.ts), each editable before it runs. A web preset's request is what is
 * searched (concrete businesses, size and place); the service the person sells is not put into it, or the search would
 * look for companies offering it. A local preset fills the local form; the person types their city.
 */
const PRESETS = DISCOVERY_PRESETS;
const presetChip = "rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-left text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";

/** A country as it reads in a sentence: "in the United States", "in the UAE", "in India". */
const placeName = (code: string) => { const n = countryName(code); return /^(United |UAE$|Netherlands$|Philippines$)/.test(n) ? `the ${n}` : n; };

const notSetUp = (e: unknown) => !!e && /PROSPECTS_NOT_SETUP/.test(String((e as Error).message));
type RunData = { run: RunView; prospects: Card_[] };
/** Passed the checks (shown as cards) vs set aside, split the same way everywhere on this page. */
const splitProspects = (ps: Card_[]) => [ps.filter((p) => !p.rejectReason), ps.filter((p) => p.rejectReason)] as const;

/** A run's stages, in the order the pipeline moves through them (server/outbound/pipeline.ts). */
const STAGES = [
  { key: "search", label: "Search" }, { key: "verify", label: "Check sites" }, { key: "enrich", label: "Read" },
  { key: "research", label: "Research" }, { key: "finalize", label: "Score" },
] as const;

function Funnel({ run }: { run: RunView }) {
  const c = run.counters;
  const steps = [
    { n: c.discovered ?? 0, label: "discovered" }, { n: c.verified ?? 0, label: "verified" }, { n: c.icpMatch ?? 0, label: "match your client profile" },
    { n: c.signals ?? 0, label: "with a dated reason" }, { n: c.strongTiming ?? 0, label: "strong timing" }, { n: c.decisionMakers ?? 0, label: "with a decision maker" }, { n: c.ready ?? 0, label: "ready for outreach", strong: true },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7" data-testid="funnel" aria-label="What this search counted so far">
      {steps.map((s) => (
        <div key={s.label} className={cn("flex flex-col-reverse rounded-xl border px-3 py-2", s.strong && "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30")}>
          <dt className="text-[11px] leading-tight text-muted-foreground">{s.label}</dt>
          <dd className="text-xl font-bold tabular-nums leading-tight">{s.n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Each readiness blocker with the one action that clears it (the blockers themselves come from shared/prospect.ts readiness). */
const BLOCKER_ACTIONS: [RegExp, string, string][] = [
  [/dated reason/, "a dated reason to get in touch", "Open a company and research it again, or use “Look outside their website” on its brief."],
  [/way to reach/, "a way to reach someone there", "Open a company’s brief and use Find contact, or pick a person named on their site."],
  [/fit with who you want/, "a fit with who you want", "Check your ideal client in Settings, or broaden this search’s profile."],
  [/verified website/, "a verified website", "Their site couldn’t be confirmed, so little can be done with them."],
  [/permission to contact/, "permission to contact", "You marked them do-not-contact."],
];

/** When a finished search has companies but nothing Ready: the top blockers by count, each with what to do about it —
 *  so the person knows what to CHANGE, instead of reading the same gap card by card. */
function WhyNotReady({ cards }: { cards: Card_[] }) {
  const counts = new Map<string, number>();
  for (const p of cards) {
    if (p.ready || p.classification === "ready") continue;
    for (const b of p.blockers ?? p.score?.readyMissing ?? []) counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  const rows = BLOCKER_ACTIONS
    .map(([re, label, action]) => { const hit = Array.from(counts.entries()).find(([b]) => re.test(b)); return hit ? { label, action, count: hit[1] } : null; })
    .filter((x): x is { label: string; action: string; count: number } => !!x)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  if (!rows.length) return null;
  return (
    <div className="rounded-xl border bg-muted/30 px-3 py-2 text-sm" role="status" data-testid="run-why-not-ready">
      <p className="font-medium">Why nothing is Ready yet</p>
      <ul className="mt-1 space-y-1 text-muted-foreground">
        {rows.map((r) => (
          <li key={r.label}>
            <strong className="tabular-nums">{r.count}</strong> of {cards.length} lack {r.label}. <span className="text-foreground/80">{r.action}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Which stage a running search is in, from its stage field only. Unknown stages show nothing rather than a guess. */
function StageTrack({ stage }: { stage: string }) {
  const at = STAGES.findIndex((s) => s.key === stage);
  if (at < 0) return null;
  return (
    <div className="space-y-1" data-testid="run-stages">
      <ol className="flex gap-1" aria-label={`Stage ${at + 1} of ${STAGES.length}: ${RUN_STAGE_LABEL[stage] ?? stage}`}>
        {STAGES.map((s, i) => <li key={s.key} className={cn("h-1.5 flex-1 rounded-full", i < at ? "bg-emerald-600/50" : i === at ? "bg-emerald-600" : "bg-muted")} aria-hidden />)}
      </ol>
      <p className="flex justify-between text-[10px] text-muted-foreground" aria-hidden>{STAGES.map((s, i) => <span key={s.key} className={cn(i === at && "font-semibold text-foreground")}>{s.label}</span>)}</p>
    </div>
  );
}

function RunPanel({ id, canEdit, onOpen }: { id: string; canEdit: boolean; onOpen: (p: Card_, focus?: "evidence") => void }) {
  const { toast } = useToast();
  const q = useQuery<RunData>({ queryKey: [runUrl(id)], refetchInterval: (query) => (query.state.data?.run.status === "running" ? 3000 : false) });
  const [showAside, setShowAside] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  // A search started from a saved client profile: show only the companies that have everything the profile asks for.
  const [onlyMatches, setOnlyMatches] = useState(false);
  const calm = useCalmMotion();
  const cancel = useMutation({ mutationFn: () => leadCall("POST", `${runUrl(id)}/cancel`, {}), onSuccess: () => void queryClient.invalidateQueries({ queryKey: [runUrl(id)] }) });
  const add = useMutation({
    mutationFn: (pid: number) => { setAdding(pid); return leadCall("POST", prospectUrl(pid, "lead"), {}); },
    onSuccess: (r: any) => { if (!r.existing) trackEvent("lead_created", { source: "outbound" }); toast({ title: r.existing ? "Already in your leads" : "Added to Leads", description: "Its evidence is on the lead's Facts tab." }); void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && ((k.queryKey[0] as string).startsWith("/api/outbound") || (k.queryKey[0] as string).startsWith("/api/leads")) }); },
    onError: (e) => toast({ title: "Couldn't add it", description: leadError(e), variant: "destructive" }),
    onSettled: () => setAdding(null),
  });
  const data = q.data;
  const [good, aside] = useMemo(() => splitProspects(data?.prospects ?? []), [data]);
  const youRejected = data?.run.counters.rejectedBy?.you_rejected ?? 0;
  // "Prospect research completed": once, when THIS page saw the search finish (not for a search that was already done).
  const sawRunning = useRef(false);
  useEffect(() => {
    const status = data?.run.status;
    if (status === "running") sawRunning.current = true;
    else if (status === "done" && sawRunning.current) {
      sawRunning.current = false;
      const [shown] = splitProspects(data!.prospects);
      trackEvent("prospect_research_completed", { prospects: shown.length, ready: shown.filter((p) => (p.classification ? p.classification === "ready" : p.ready)).length });
    }
  }, [data?.run.status]);
  // The cards that animate in: the first ones this panel shows for this search. Later polls add cards without motion.
  const firstIds = useRef<Set<number> | null>(null);
  if (firstIds.current === null && good.length > 0) firstIds.current = new Set(good.map((p) => p.id));
  if (!data && q.isError) return <Card className="glass-card"><CardContent className="p-0"><LoadError compact what="this search" onRetry={() => void q.refetch()} retrying={q.isFetching} /></CardContent></Card>;
  if (!data) return <RunSkeleton />;
  const run = data.run;
  const running = run.status === "running";
  const stopped = run.status === "cancelled" || run.status === "failed";
  const readyN = good.filter((p) => (p.classification ? p.classification === "ready" : p.ready)).length;
  const qualifiedN = good.filter((p) => p.classification === "qualified").length;
  const errorText = run.errorCode ? RUN_ERROR[run.errorCode] : undefined;
  // What the profile this search started from asks of a company, checked against each card's stored evidence
  // (shared/acquisition-profile.ts profileMatch). A company nobody researched yet has nothing to check, so it gets no verdict.
  const wants = (run.icp.requirements?.length ?? 0) > 0 || (run.icp.signals?.length ?? 0) > 0;
  const matchOf = (p: Card_) => (wants && p.classification !== "not_researched"
    ? profileMatch(run.icp, { contact: p.contact ?? "none", hasDecisionMaker: !!p.decisionMaker, timing: p.timing ?? "none", signalTypes: p.signalTypes ?? [] }) : null);
  const hasRequirements = (run.icp.requirements?.length ?? 0) > 0;
  const matching = hasRequirements ? good.filter((p) => matchOf(p)?.meetsAll) : good;
  const shown = hasRequirements && onlyMatches ? matching : good;
  return (
    <div className="min-w-0 space-y-4" data-testid="run-panel">
      <Card className="glass-card"><CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Search
              {run.by === "agent" && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-1.5 py-0.5 normal-case tracking-normal text-emerald-800 dark:text-emerald-300" data-testid="run-by-agent"><Sparkles className="h-2.5 w-2.5" aria-hidden />Started from Agent</span>}
            </p>
            <p className="break-words text-sm font-semibold">{run.description}</p>
            <p className={cn("mt-1 flex items-center gap-1.5 text-sm", running ? "" : stopped ? "font-medium text-amber-800 dark:text-amber-300" : "text-muted-foreground")} data-testid="run-status" aria-live="polite">
              {running ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />{RUN_STAGE_LABEL[run.stage] ?? "Working"}…</>
                : run.status === "done" ? <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden />Completed · included in your plan</>
                : run.status === "cancelled" ? <><Square className="h-3.5 w-3.5" aria-hidden />Stopped</>
                : <><AlertTriangle className="h-3.5 w-3.5" aria-hidden />Couldn't complete this search</>}
            </p>
            {/* A finished search's own numbers, counted from the prospects shown below. */}
            {!running && good.length > 0 && (
              <p className="mt-1 text-sm" data-testid="run-summary">
                <span className="text-muted-foreground">{stopped ? "Found before it stopped" : "Found"}</span> <strong className="tabular-nums">{good.length}</strong>
                <span className="text-muted-foreground"> · Ready </span><strong className="tabular-nums">{readyN}</strong>
                <span className="text-muted-foreground"> · Qualified </span><strong className="tabular-nums">{qualifiedN}</strong>
                {aside.length > 0 && <span className="text-muted-foreground"> · {aside.length} set aside</span>}
              </p>
            )}
          </div>
          {running && canEdit && <Button size="sm" variant="outline" onClick={() => cancel.mutate()} disabled={cancel.isPending} data-testid="run-cancel">{cancel.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Square className="mr-1.5 h-3.5 w-3.5" />}Stop</Button>}
        </div>
        {run.status === "done" && good.length < 3 && (
          // Honest about thin results: search coverage varies by market, and nothing is padded or invented to fill the list.
          <p className="rounded-xl border bg-muted/40 px-3 py-2 text-sm text-muted-foreground" role="status" data-testid="run-thin-market">
            {good.length === 0 ? "No companies" : `Only ${good.length} compan${good.length === 1 ? "y" : "ies"}`} passed the checks{run.icp.locations[0] || run.icp.countries.length ? ` in ${run.icp.locations[0] ?? run.icp.countries.map(placeName).join(", ")}` : ""}. Coverage of some markets and niches is thin: try a broader kind of business, a nearby city, or another country.
          </p>
        )}
        {stopped ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200" role="status" data-testid="run-stopped">
            <p>{errorText ?? (run.status === "cancelled" ? "This search was stopped before it finished." : "This search stopped before it finished.")}</p>
            <p className="mt-0.5 text-xs">
              {good.length > 0 ? "What it found before stopping is below. " : "Nothing passed the checks before it stopped. "}
              {canEdit ? "To try again, describe who you want above and start a new search." : "Someone who can run searches can start it again."}
            </p>
          </div>
        ) : errorText ? (
          <p className="text-xs text-amber-700 dark:text-amber-400">{errorText}</p>
        ) : null}
        {running && <StageTrack stage={run.stage} />}
        <Funnel run={run} />
        {!running && readyN === 0 && good.length > 0 && <WhyNotReady cards={good} />}
        {youRejected > 0 && (
          // The person's own Reject at work: said out loud, so a shorter list is never a mystery.
          <p className="text-xs text-muted-foreground" data-testid="run-you-rejected">
            Skipped {youRejected} compan{youRejected === 1 ? "y" : "ies"} you rejected before. {youRejected === 1 ? "It's" : "They're"} under "set aside" below; press Undo there to see {youRejected === 1 ? "it" : "them"} in your next search.
          </p>
        )}
        {good.length > 0 && <p className="text-[11px] text-muted-foreground" data-testid="outbound-ai-disclaimer">AI results may be incomplete or inaccurate. Check important details before contacting a client.</p>}
      </CardContent></Card>

      {(run.counters.directAsks?.length ?? 0) > 0 && (
        // People publicly asking for this work, with no company site to research: the post's own words, date and
        // link, nothing more. Replying is the person's own act, on the platform, outside DealInSec.
        <Card className="glass-card"><CardContent className="space-y-2 p-4" data-testid="direct-asks">
          <p className="text-sm font-semibold">People asking for this work right now <span className="font-normal text-muted-foreground">· from community posts — open the post and reply yourself</span></p>
          <ul className="divide-y rounded-xl border text-sm">
            {run.counters.directAsks!.map((a) => (
              <li key={a.url} className="flex items-center justify-between gap-3 px-3 py-2">
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate underline-offset-2 hover:underline">{a.title}</a>
                <span className="shrink-0 text-xs text-muted-foreground">{a.source === "hn" ? "Hacker News" : a.source}{a.date ? ` · ${new Date(a.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}</span>
              </li>
            ))}
          </ul>
        </CardContent></Card>
      )}

      {good.length === 0 && running && <p className="text-sm text-muted-foreground" aria-live="polite">Companies appear here as they are checked. This usually takes a minute or two.</p>}
      {good.length === 0 && run.status === "done" && <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No company passed the checks. Try a broader description, or a different place.</p>}
      {wants && good.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border bg-muted/30 px-3 py-2 text-sm" data-testid="run-profile-match">
          <span className="min-w-0">
            {run.icp.profile ? <>From your profile <strong>{run.icp.profile.name}</strong>. </> : null}
            {hasRequirements
              ? <><strong className="tabular-nums">{matching.length}</strong> of {good.length} {good.length === 1 ? "company has" : "companies have"} everything it asks for.</>
              : <>Each card shows which of your buying signals were found.</>}
          </span>
          {hasRequirements && (
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={onlyMatches} onChange={(e) => setOnlyMatches(e.target.checked)} data-testid="run-only-matches" />Show only those
            </label>
          )}
        </div>
      )}
      {good.length > 0 && shown.length === 0 && <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground" data-testid="run-no-matches">No company has everything your profile asks for yet. Untick "Show only those" to see what was found, and research a company to look for what is missing.</p>}
      {shown.length > 0 && (
        <motion.div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" variants={stagger} initial={calm ? false : "hidden"} animate="visible" data-testid="prospect-grid">
          {shown.map((p, i) => (
            <motion.div key={p.id} className="min-w-0" variants={staggerItem(i)} initial={firstIds.current?.has(p.id) ? undefined : false}>
              <ProspectCard p={p} canEdit={canEdit} adding={adding === p.id} onOpen={() => onOpen(p)} onEvidence={() => onOpen(p, "evidence")} onAdd={() => add.mutate(p.id)} match={matchOf(p)} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {aside.length > 0 && (
        <div>
          <button onClick={() => setShowAside((v) => !v)} aria-expanded={showAside} className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline" data-testid="toggle-aside">
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showAside && "rotate-180")} aria-hidden />{showAside ? "Hide" : "Show"} {aside.length} set aside
          </button>
          {showAside && (
            <ul className="mt-2 divide-y rounded-2xl border text-sm">
              {aside.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2"><span className="min-w-0 truncate">{p.name} <span className="text-muted-foreground">· {p.domain}</span></span><span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{p.rejectLabel}{canEdit && p.feedback?.value === "reject" && <UndoReject id={p.id} />}</span></li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Takes a Reject back: the company can be offered again from the next search on (shared/prospect-feedback.ts). */
function UndoReject({ id }: { id: number }) {
  const { toast } = useToast();
  const undo = useMutation({
    mutationFn: () => leadCall("POST", prospectUrl(id, "feedback"), { value: null }),
    onSuccess: () => { toast({ title: "Reject taken back", description: "It can be offered again from your next search." }); void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && (k.queryKey[0] as string).startsWith("/api/outbound") }); },
    onError: (e) => toast({ title: "Couldn't take it back", description: leadError(e), variant: "destructive" }),
  });
  return <button type="button" onClick={() => undo.mutate()} disabled={undo.isPending} className="font-medium text-foreground underline underline-offset-2 hover:no-underline" data-testid="undo-reject">Undo</button>;
}

/** A search loading: the shape of its header and the first cards, nothing more. */
function RunSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading the search">
      <div className="space-y-3 rounded-2xl border p-4" aria-hidden>
        <Skeleton className="h-3 w-16" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-40" />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <ProspectCardSkeleton key={i} />)}</div>
    </div>
  );
}

/** No searches yet: what happens, that nothing is contacted, and examples to start from. */
function FirstSearch({ canEdit, onPick, onPreset }: { canEdit: boolean; onPick: (example: string) => void; onPreset: (p: DiscoveryPreset) => void }) {
  return (
    <div className="rounded-2xl border border-dashed px-5 py-10 text-center" data-testid="outbound-first-time">
      <Radar className="mx-auto mb-3 h-7 w-7 text-emerald-700 dark:text-emerald-400" aria-hidden />
      <p className="font-semibold">{canEdit ? "Start by describing the clients you want" : "No searches yet"}</p>
      <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">
        {canEdit ? "DealInSec searches the web (or Google Maps, for local businesses in a city), checks each company's own website and keeps only what it can back with evidence. Nothing is contacted: you choose who goes to Leads and what gets sent." : "Searches your team runs show up here, with the evidence behind each company. Nothing is contacted from here."}
      </p>
      {canEdit && (
        <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
          {PRESETS.map((x) => <button key={x.key} onClick={() => onPreset(x)} title={x.note} className={presetChip} data-testid="outbound-preset">{x.label}</button>)}
          {EXAMPLES.map((x) => <button key={x} onClick={() => onPick(x)} className="rounded-full border bg-background px-3 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" data-testid="outbound-example">{x}</button>)}
        </div>
      )}
    </div>
  );
}

export default function OutboundPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { openUpgradeModal } = useUpgradeModal();
  const canEdit = memberCan(user as any, "radar.search");
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedIcp | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  // Two sources, one search: companies found online (web research) or local businesses in a city (map listings). The
  // person chooses; a suggestion never switches it by itself. The country is where to look, never the account's own.
  const [mode, setMode] = useState<DiscoveryMode>("web");
  const [depth, setDepth] = useState<"deep" | "list">("deep");
  const [localFields, setLocalFields] = useState<LocalFields>(() => {
    const t = getTargetMarket(user?.id);
    return { category: "", city: "", country: t && t !== "WW" && t in COUNTRY_NAME ? t : "IN", website: "any", max: 10 };
  });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // "Add your ideal client" opened right here, so nobody has to find it in Settings first.
  const [icOpen, setIcOpen] = useState(false);
  // The request a local search came from (the one box sent it to the map listings), so "search online instead" can go back.
  const [routedFrom, setRoutedFrom] = useState<ParsedIcp | null>(null);
  const localReadyRef = useRef(false);
  // The drawer: a prospect, and the search it belongs to (research and contact lookups are tied to a run).
  const [open, setOpen] = useState<{ id: number; runId: string | null; focus?: "evidence" } | null>(null);
  const search = useSearch();
  const [location, navigate] = useLocation();
  const viewParam = new URLSearchParams(search).get("view");
  // ?run=<id>: open that search (the agent's "Open in Client Radar" link).
  const runParam = new URLSearchParams(search).get("run");
  useEffect(() => { if (runParam) setRunId(runParam); }, [runParam]);
  // The Inbox tab is gone; older links to ?view=inbox (reports, activity notices) land on Outreach instead.
  const view = viewParam === "inbox" ? "outreach" : viewParam === "prospects" || viewParam === "outreach" || viewParam === "campaigns" || viewParam === "results" || viewParam === "social" ? viewParam : "searches";
  const setView = (v: "prospects" | "searches" | "social" | "outreach" | "campaigns" | "results") => navigate(v === "searches" ? location : `${location}?view=${v}`, { replace: true });
  // Client Radar opened (counts only; which view, never a search or a company).
  useEffect(() => { trackEvent("outbound_opened", { view }); }, []);
  // Arriving by a link to a tab ("Review in Outreach", "Open the Inbox"): land on the tabs. On a phone they sit a long
  // way below the search form, and the link would otherwise look like it went nowhere. Once, on arrival only; a link
  // to one campaign brings that campaign into view itself (components/outbound/campaigns.tsx).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (!q.get("view") || q.get("view") === "searches" || q.get("campaign")) return;
    const go = () => document.querySelector(`[role="tablist"][aria-label="${VIEWS_LABEL}"]`)?.scrollIntoView({ block: "start", behavior: "instant" }); // an arrival jumps there; it isn't a journey to animate
    // Again as the form above finishes loading and pushes the page down; never once the person has started to scroll.
    const timers = [50, 800, 1600].map((ms) => setTimeout(go, ms));
    const stop = () => timers.forEach(clearTimeout);
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
    return () => { stop(); events.forEach((e) => window.removeEventListener(e, stop)); };
  }, []);
  const runs = useQuery<{ runs: RunView[] }>({ queryKey: [OUTBOUND_RUNS_URL], retry: false, refetchInterval: (q) => (q.state.data?.runs.some((r) => r.status === "running") ? 5000 : false) });
  // Open the most recent run on arrival, once.
  useEffect(() => { if (!runId && runs.data?.runs.length) setRunId(runs.data.runs[0].id); }, [runs.data, runId]);

  const parse = useMutation({
    mutationFn: (request?: string) => leadCall<ParsedIcp>("POST", ICP_URL, { request: request ?? text }),
    // A request that names no place starts from the market chosen at setup, as a visible, removable chip; "worldwide"
    // (or no choice) leaves it worldwide. Never the person's own account country.
    onSuccess: (r) => {
      // One search box: "dentists in Siliguri" is local businesses in a city, so it goes to the map listings, filled in.
      // Nothing is searched yet: the person still presses the button there, as they confirm a web search.
      if (localReadyRef.current && suggestDiscoveryMode(r.icp) === "local") {
        setLocalFields((f) => ({ ...f, category: r.icp.industry.slice(0, 80), city: (r.icp.locations[0] ?? "").slice(0, 60), country: r.icp.countries[0] && r.icp.countries[0] in COUNTRY_NAME ? r.icp.countries[0] : f.country }));
        setRoutedFrom(r); setParsed(null); setMode("local");
        trackEvent("outbound_routed_local");
        return;
      }
      const target = getTargetMarket(user?.id);
      if (target && target !== "WW" && !r.icp.countries.length && !r.icp.locations.length) {
        const icp = { ...r.icp, countries: [target] };
        setParsed({ ...r, icp, searches: searchStrategies(icp), fromSetup: true });
      } else setParsed(r);
    },
    onError: (e) => toast({ title: "I couldn't read that", description: leadError(e), variant: "destructive" }),
  });
  // A target typed in the landing demo before signing up: filled in and read once, so the person lands on the profile
  // to confirm (reading it is one model call against the workspace's own allowance; no search starts until they confirm).
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !canEdit) return;
    prefilled.current = true;
    const request = takeOutboundPrefill();
    if (!request) return;
    setText(request);
    trackEvent("outbound_prefill_from_demo");
    parse.mutate(request);
  }, [canEdit]);
  const start = useMutation({
    mutationFn: () => leadCall<{ run: RunView; existing: boolean }>("POST", OUTBOUND_RUNS_URL, { request: text, icp: parsed!.icp, searches: parsed!.searches, mode: depth }),
    onSuccess: (r) => {
      // Counts only: never the request, the profile or a company. first_search marks the workspace's first search in its window.
      if (!r.existing) trackEvent("outbound_search_started", { first_search: (usage.data?.usage.plan?.searches?.used ?? 0) === 0 });
      setRunId(r.run.id); setParsed(null); setText(""); if (view === "prospects") setView("searches"); if (r.existing) toast({ title: "That search is already running" }); void queryClient.invalidateQueries({ queryKey: [OUTBOUND_RUNS_URL] }); void queryClient.invalidateQueries({ queryKey: [OUTBOUND_USAGE_URL] }); },
    // A refusal (a limit reached meanwhile) refreshes the allowance shown, so the page and the server agree again.
    onError: (e) => {
      // Out of the free plan's searches: the upgrade sheet, not an error.
      if (isUpgradeError(parseApiError(e))) openUpgradeModal({ feature: "outbound" });
      else toast({ title: "Couldn't start the search", description: leadError(e), variant: "destructive" });
      void queryClient.invalidateQueries({ queryKey: [OUTBOUND_USAGE_URL] });
    },
  });
  const icp = parsed?.icp;
  const setQty = (n: number) => setParsed((p) => (p ? { ...p, icp: { ...p.icp, quantity: Math.max(1, Math.min(qtyMax, n || 1)) } } : p));
  const chip = (label: string, onRemove?: () => void) => <span key={label} className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-xs">{label}{onRemove && <button onClick={onRemove} aria-label={`Remove ${label}`}><X className="h-3 w-3" /></button>}</span>;

  const off = notSetUp(runs.error);
  const usage = useOutboundUsage(canEdit && !off);
  // The saved ideal client, read as a search profile by plain rules (shared/icp.ts): one click instead of
  // retyping who you serve, and no model call. The person still confirms the chips before anything starts.
  const ideal = useQuery<IdealClientResponse>({ queryKey: [IDEAL_CLIENT_URL], enabled: canEdit && !off, retry: false });
  const savedIcp = ideal.data?.isSet ? icpFromIdealClient(ideal.data.profile) : null;
  const useSavedProfile = () => {
    if (!savedIcp) return;
    trackEvent("outbound_saved_profile_used");
    // The same setup-market default as a parsed request: a profile naming no place starts from the market
    // chosen at setup, as a visible, removable chip.
    const target = getTargetMarket(user?.id);
    const fromSetup = !!target && target !== "WW" && !savedIcp.countries.length && !savedIcp.locations.length;
    const icpSaved = fromSetup ? { ...savedIcp, countries: [target!] } : savedIcp;
    setParsed({ icp: icpSaved, searches: searchStrategies(icpSaved), description: describeIcp(icpSaved), source: "saved", fromSetup });
  };
  const blocked = searchBlockedReason(usage.data?.usage, mode);
  const localReady = !!usage.data?.usage.localReady;
  localReadyRef.current = localReady;
  // The most companies one search may look for on this plan (the server caps it the same way).
  const maxCompanies = usage.data?.usage.plan?.maxCompanies ?? 50;
  // How far a search goes. "deep" researches each company it keeps and spends the plan's searches; "list" is a bulk
  // sweep that stops after checking each company's own website — many more companies, nothing researched, its own
  // allowance. maxCompanies caps what a search RESEARCHES, so it doesn't bind a sweep.
  const qtyMax = depth === "list" ? LIST_MAX_COMPANIES : maxCompanies;
  // Switching moves the number to that mode's natural one: a sweep goes as wide as it can, a deep search back under
  // its research cap. Done on the switch, not on render, so any number the person types afterwards is still theirs.
  const pickDepth = (d: "deep" | "list") => {
    setDepth(d);
    setParsed((p) => (p ? { ...p, icp: { ...p.icp, quantity: d === "list" ? LIST_MAX_COMPANIES : Math.min(maxCompanies, p.icp.quantity) } } : p));
  };
  // A profile can arrive asking for more companies than this mode allows — a preset asks for 20, a deep search may
  // research 10 — and the server would silently clamp it. Showing a number the search will not honour is a small lie,
  // so the field is brought to the real ceiling as soon as the profile or the mode makes it exceed one.
  useEffect(() => { if (parsed && parsed.icp.quantity > qtyMax) setQty(qtyMax); }, [parsed, qtyMax]);
  // Where to look is the person's choice (never their own account's country): editing it re-plans the searches with the
  // same rules the server uses (shared/icp.ts searchStrategies).
  const editPlaces = (patch: Partial<ParsedIcp["icp"]>) =>
    setParsed((p) => { if (!p) return p; const next = { ...p.icp, ...patch }; return { ...p, icp: next, searches: searchStrategies(next) }; });
  const [placeText, setPlaceText] = useState("");
  const addLocation = () => {
    const v = placeText.replace(/\s+/g, " ").trim().slice(0, 60);
    if (v && icp && !icp.locations.includes(v) && icp.locations.length < 5) editPlaces({ locations: [...icp.locations, v] });
    setPlaceText("");
  };
  const firstTime = !!runs.data && runs.data.runs.length === 0;
  const pickExample = (x: string) => { setMode("web"); setText(x); setParsed(null); setTimeout(() => inputRef.current?.focus(), 0); };
  // One click builds a whole search profile from a segment preset (plain rules, no model call): the kind of company,
  // its size cap, the person's saved services (so opportunity-led searches are planned) and the setup-market country.
  // The person still sees and edits every chip before anything starts.
  const applySegment = (p: SegmentPreset) => {
    trackEvent("outbound_segment_preset_used", { segment: p.segment });
    setMode("web"); setText("");
    const target = getTargetMarket(user?.id);
    const fromSetup = !!target && target !== "WW" && target in COUNTRY_NAME;
    const base = icpSchema.parse({
      industry: p.industry, keywords: p.keywords, targetMarket: p.targetMarket, employeeMax: p.employeeMax,
      segment: p.segment, services: (ideal.data?.isSet ? ideal.data.profile?.services ?? [] : []).map((x) => x.slice(0, 60).trim()).filter(Boolean).slice(0, 6),
      countries: fromSetup ? [target!] : [],
    });
    setParsed({ icp: base, searches: searchStrategies(base), description: describeIcp(base), source: "preset", fromSetup });
  };
  // A saved client profile, already turned into a search proposal by the server (plain rules, no model call). A
  // profile that names no place starts from the market chosen at setup, like every other way of starting.
  const applyProfile = (r: ParsedIcp) => {
    setMode("web"); setText("");
    const target = getTargetMarket(user?.id);
    const fromSetup = !!target && target !== "WW" && target in COUNTRY_NAME && !r.icp.countries.length && !r.icp.locations.length;
    const next = fromSetup ? { ...r.icp, countries: [target!] } : r.icp;
    setParsed({ icp: next, searches: fromSetup ? searchStrategies(next) : r.searches, description: r.description, source: "profile", fromSetup });
  };
  const applyPreset = (p: DiscoveryPreset) => {
    trackEvent("outbound_preset_used", { preset: p.key });
    if (p.mode === "local") { setMode("local"); setLocalFields((f) => ({ ...f, ...p.local })); }
    else if (p.request) pickExample(p.request);
  };
  // "Dentists in Siliguri" read as a web search: offer the local source with the same business type and place.
  const suggestLocal = !!icp && localReady && suggestDiscoveryMode(icp) === "local";
  const switchToLocal = () => {
    if (!icp) return;
    trackEvent("outbound_mode_suggested_local");
    setLocalFields((f) => ({ ...f, category: icp.industry.slice(0, 80), city: (icp.locations[0] ?? "").slice(0, 60), country: icp.countries[0] && icp.countries[0] in COUNTRY_NAME ? icp.countries[0] : f.country }));
    setMode("local"); setParsed(null);
  };

  // The flow indicator reads only what this page already holds: the selected search (kept fresh by its panel or the
  // runs list) and outreach lists the Outreach view loaded. These observers never fetch on their own.
  const runCache = useQuery<RunData>({ queryKey: [runId ? runUrl(runId) : "outbound-no-run"], enabled: false });
  const waitingCache = useQuery<{ items: QueueItem[] }>({ queryKey: outreachQueueKey("waiting"), enabled: false });
  const sentCache = useQuery<{ items: QueueItem[] }>({ queryKey: outreachQueueKey("sent"), enabled: false });
  const listed = runs.data?.runs.find((r) => r.id === runId) ?? null;
  const flowRun = view === "searches" ? runCache.data?.run ?? listed : listed ?? runCache.data?.run ?? null;
  const flow = flowState({
    view: view === "results" || view === "campaigns" ? "outreach" : view === "social" ? "searches" : view, // the inbox is the outreach step's other half; results come after it; Social Intent is another way of finding
    composing: parse.isPending ? "reading" : parsed ? "confirming" : null,
    run: flowRun ? { status: flowRun.status, stage: flowRun.stage } : null,
    results: runCache.data ? splitProspects(runCache.data.prospects)[0].length : null,
    anyInLeads: !!runCache.data?.prospects.some((p) => p.leadId),
    queue: waitingCache.data ? { waiting: waitingCache.data.items.length, sent: sentCache.data?.items.length ?? 0 } : null,
  });

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="flex items-center justify-between gap-4 px-4 py-4 lg:mx-auto lg:max-w-[1600px] lg:px-8">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight lg:text-2xl">Client Radar <span aria-hidden>🔎</span></h1>
            <p className="mt-0.5 hidden text-sm text-muted-foreground lg:block">Find potential clients for your services: companies that fit, a reason to get in touch now, and the evidence behind each one. You can also ask Nibo in AI Team to run a search; the results show here.</p>
          </div>
          <NotificationBell className="lg:hidden" />
        </div>
      </header>

      <main className="animate-fade-in space-y-5 px-4 py-5 lg:mx-auto lg:max-w-[1600px] lg:px-8 lg:py-6">
        {off ? (
          <div className="rounded-2xl border px-6 py-14 text-center"><p className="font-semibold">Client Radar isn't switched on yet</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">This workspace is still being set up for it. Try again shortly.</p></div>
        ) : (
          <>
            {view !== "social" && <FlowSteps state={flow} />}

            {/* The one setup step that changes everything downstream: searches read it, fit is judged against
                it, and drafts may describe the sender ONLY from it. So it is offered here, where it is used,
                not hidden in Settings. The card disappears by itself the moment the profile is saved. */}
            {view !== "social" && canEdit && ideal.data && !ideal.data.isSet && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-950/40" data-testid="outbound-ic-nudge">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200"><Sparkles className="mr-1.5 inline h-4 w-4" aria-hidden />Start by saying who you want as clients</p>
                  <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-300/90">Two minutes, once: searches get sharper, every company is checked against it, and messages can describe what you offer. Without it, drafts have nothing true to say about you.</p>
                </div>
                <Button size="sm" onClick={() => { trackEvent("ideal_client_nudge_opened", { from: "radar" }); setIcOpen(true); }} className="gradient-btn shrink-0 text-white" data-testid="button-ic-nudge">Add your ideal client</Button>
              </div>
            )}

            {view === "social" ? null : canEdit ? (
              <Card className="glass-card"><CardContent className="space-y-3 p-4">
                {mode === "local" ? <>
                  <div className="flex flex-wrap items-center justify-between gap-2" data-testid="local-banner">
                    <p className="text-sm"><span className="font-semibold">Local businesses in a city</span><span className="text-muted-foreground"> · from Google Maps listings{routedFrom ? `, for “${text.trim().slice(0, 60)}”` : ""}. Check the fields, then search.</span></p>
                    <div className="flex flex-wrap gap-2">
                      {routedFrom && <Button size="sm" variant="ghost" onClick={() => { const r = routedFrom; setRoutedFrom(null); setMode("web"); setParsed(r); }} data-testid="local-search-online">Search companies online instead</Button>}
                      <Button size="sm" variant="outline" onClick={() => { setRoutedFrom(null); setMode("web"); trackEvent("outbound_mode_changed", { mode: "web" }); }} data-testid="local-back">Back to the search box</Button>
                    </div>
                  </div>
                  {!localReady && usage.data && <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200" data-testid="local-not-ready">Local business search isn't switched on yet. Search for companies online meanwhile: a city in your request still narrows it.</p>}
                  <LocalSearch fields={localFields} onChange={setLocalFields} blocked={blocked} maxCompanies={maxCompanies} onOpenProspect={(id) => setOpen({ id, runId: null })}
                    onResearchStarted={(id) => { setRunId(id); if (view !== "searches") setView("searches"); setTimeout(() => document.getElementById("outbound-run")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); }} />
                  <UsageNote usage={usage.data?.usage} mode="local" />
                </> : <>
                <label htmlFor="outbound-request" className="block text-base font-semibold">Who do you want as clients?</label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start" data-testid="outbound-searchbox">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden />
                    <Textarea ref={inputRef} id="outbound-request" value={text} onChange={(e) => { setText(e.target.value); setParsed(null); }} rows={1} maxLength={500}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !parsed) { e.preventDefault(); if (text.trim().length >= 3 && !parse.isPending && !blocked) parse.mutate(undefined); } }}
                      placeholder="Dentists in Siliguri · SEO agencies in the US · cafes in Pune without a website"
                      className="min-h-[48px] resize-none py-3 pl-9 text-[15px]" disabled={parse.isPending || start.isPending} data-testid="outbound-input" />
                  </div>
                  {!parsed && (
                    <Button onClick={() => parse.mutate(undefined)} disabled={text.trim().length < 3 || parse.isPending || !!blocked} className="gradient-btn h-12 px-5 text-white" data-testid="outbound-find">
                      {parse.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}Find clients
                    </Button>
                  )}
                </div>
                {!parsed && <p className="text-xs text-muted-foreground">Type it the way you'd say it: what kind of business, and where. Local shops in a city are looked up on Google Maps; companies anywhere are found on the web. You check everything before a search starts.</p>}
                {!text && !parsed && !runs.isLoading && <div className="flex flex-wrap gap-2" data-testid="outbound-examples">
                  {EXAMPLES.map((x) => <button key={x} onClick={() => pickExample(x)} className="rounded-full border px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">{x}</button>)}
                  {!text.trim() && savedIcp && (
                    <button onClick={useSavedProfile} disabled={parse.isPending || !!blocked} className={presetChip} data-testid="outbound-use-saved"><Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden />Use my saved ideal client</button>
                  )}
                </div>}
                {!text && !parsed && !runs.isLoading && (
                  <details className="group rounded-lg border border-border/60 px-3 py-2" data-testid="outbound-more-ways">
                    <summary className="cursor-pointer text-xs font-medium text-muted-foreground">More ways to start: saved client profiles, ready-made searches</summary>
                    <div className="mt-3 space-y-3">
                      <ClientProfiles disabled={!!blocked} onUse={applyProfile} />
                      <div className="space-y-1.5" data-testid="outbound-segments">
                        <p className="text-xs font-medium text-muted-foreground">Start from who you sell to (builds a search you can edit):</p>
                        <div className="flex flex-wrap gap-2">
                          {SEGMENT_PRESETS.map((p) => <button key={p.segment} onClick={() => applySegment(p)} title={p.note} className={presetChip} data-testid="outbound-segment-preset">{p.label}</button>)}
                        </div>
                      </div>
                      <div className="space-y-1.5" data-testid="outbound-presets">
                        <p className="text-xs font-medium text-muted-foreground">Ready-made searches:</p>
                        <div className="flex flex-wrap gap-2">
                          {PRESETS.map((x) => <button key={x.key} onClick={() => applyPreset(x)} title={x.note} className={presetChip} data-testid="outbound-preset">{x.label}</button>)}
                        </div>
                      </div>
                      <button type="button" onClick={() => { setRoutedFrom(null); setMode("local"); trackEvent("outbound_mode_changed", { mode: "local" }); }} className="text-xs font-medium text-primary underline-offset-2 hover:underline" data-testid="mode-local">Search a city's local businesses on Google Maps, field by field</button>
                    </div>
                  </details>
                )}
                <UsageNote usage={usage.data?.usage} />
                {parsed && icp && (
                  <div className="space-y-3 rounded-xl border bg-muted/30 p-3" data-testid="icp-confirm">
                    <p className="text-sm font-medium">Here's what I'll look for. Change anything before I start.</p>
                    <div className="flex flex-wrap gap-1.5">
                      {chip(icp.industry)}
                      {icp.countries.map((c) => chip(countryName(c), () => editPlaces({ countries: icp.countries.filter((x) => x !== c) })))}
                      {icp.locations.map((l) => chip(l, () => editPlaces({ locations: icp.locations.filter((x) => x !== l) })))}
                      {!icp.countries.length && !icp.locations.length && chip("Anywhere (worldwide)")}
                      {(icp.employeeMin || icp.employeeMax) && chip(icp.employeeMin && icp.employeeMax ? `${icp.employeeMin}–${icp.employeeMax} people` : icp.employeeMax ? `up to ${icp.employeeMax} people` : `${icp.employeeMin}+ people`)}
                      {icp.targetMarket.map((m) => chip(`serves ${m}`))}
                      {icp.exclusions.map((x) => chip(`not ${x}`))}
                      {(icp.services ?? []).map((s) => chip(`you sell: ${s}`, () => editPlaces({ services: (icp.services ?? []).filter((x) => x !== s) })))}
                      {icp.segment && chip(SEGMENT_LABEL[icp.segment], () => editPlaces({ segment: null }))}
                    </div>
                    {(icp.services ?? []).length > 0 && (
                      <p className="text-xs text-muted-foreground" data-testid="outbound-searching-as">
                        Searching as: <span className="font-medium text-foreground">{offerLine(icp)}</span> · the plan includes searches for businesses asking for this work.
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2" data-testid="outbound-places">
                      <label className="sr-only" htmlFor="outbound-add-country">Add a country to search</label>
                      <select id="outbound-add-country" value="" disabled={icp.countries.length >= 5} onChange={(e) => { const c = e.target.value; if (c && !icp.countries.includes(c)) editPlaces({ countries: [...icp.countries, c] }); }}
                        className="h-8 rounded-md border bg-background px-2 text-xs" data-testid="outbound-add-country">
                        <option value="">+ Add a country</option>
                        {Object.entries(COUNTRY_NAME).filter(([c]) => !icp.countries.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                      </select>
                      <input value={placeText} onChange={(e) => setPlaceText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLocation(); } }} onBlur={addLocation}
                        placeholder="+ City or region (optional)" aria-label="Add a city or region" maxLength={60} disabled={icp.locations.length >= 5}
                        className="h-8 w-48 rounded-md border bg-background px-2 text-xs" data-testid="outbound-add-location" />
                      {icp.segment && (
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Size
                          <select value={icp.employeeMax === 5 ? "5" : icp.employeeMax === 20 ? "20" : ""} onChange={(e) => editPlaces({ employeeMin: null, employeeMax: e.target.value ? Number(e.target.value) : null })}
                            className="h-8 rounded-md border bg-background px-2 text-xs text-foreground" data-testid="outbound-size-cap" aria-label="Largest company size">
                            <option value="5">Up to 5 people</option><option value="20">Up to 20 people</option><option value="">Any size</option>
                          </select>
                        </label>
                      )}
                    </div>
                    {parsed.fromSetup && icp.countries.length > 0 && <p className="text-xs text-muted-foreground" data-testid="outbound-from-setup">The country comes from the market you chose at setup. Remove it to search worldwide.</p>}
                    {!icp.countries.length && !icp.locations.length && <p className="text-xs text-muted-foreground" data-testid="outbound-worldwide">Searching worldwide. Pick a country (the US, the UK, Canada, Australia, the UAE, India…) for more relevant companies.</p>}
                    <p className="text-xs text-muted-foreground">Reaching: {icp.roles.slice(0, 4).join(", ") || "decision makers"} · {parsed.searches.length} searches planned{parsed.source === "rules" ? " · read by simple rules (the AI was unavailable)" : parsed.source === "saved" ? " · from your saved ideal client" : parsed.source === "preset" ? " · a ready-made profile, change anything" : parsed.source === "profile" ? ` · from your profile “${icp.profile?.name ?? ""}”, no AI used` : ""}</p>
                    {((icp.signals?.length ?? 0) > 0 || (icp.requirements?.length ?? 0) > 0) && (
                      <p className="text-xs text-muted-foreground" data-testid="outbound-profile-wants">
                        {(icp.signals?.length ?? 0) > 0 && <>Buying signals you care about: <span className="font-medium text-foreground">{icp.signals!.map((x) => SIGNAL_LABEL[x]).join(", ")}</span>. </>}
                        {(icp.requirements?.length ?? 0) > 0 && <>Each company is checked for: <span className="font-medium text-foreground">{icp.requirements!.map((x) => REQUIREMENT_LABEL[x].toLowerCase()).join(", ")}</span>.</>}
                      </p>
                    )}
                    <div className="flex flex-col gap-2" role="radiogroup" aria-label="How far to go">
                      {([
                        ["deep", "Research each one", `Up to ${maxCompanies} companies, each read in depth: why now, who decides, evidence you can quote.`, usage.data?.usage.plan?.searches],
                        ["list", "Just build me a list", `Up to ${LIST_MAX_COMPANIES} companies, each checked that it is real and reachable. Nothing researched — research any of them later, one at a time.`, usage.data?.usage.plan?.lists],
                      ] as const).map(([value, title, detail, left]) => (
                        <button key={value} type="button" role="radio" aria-checked={depth === value} onClick={() => pickDepth(value)} data-testid={`outbound-depth-${value}`}
                          className={`rounded-lg border px-3 py-2 text-left text-sm transition ${depth === value ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                          <span className="flex flex-wrap items-center gap-2 font-medium">{title}
                            {left && usage.data?.usage.plan?.tier !== "unlimited" && <span className="rounded-full border px-2 py-0.5 text-xs font-normal text-muted-foreground">{left.remaining} of {left.limit} left</span>}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-sm">How many <input type="number" min={1} max={qtyMax} value={icp.quantity} onChange={(e) => setQty(Number(e.target.value))} className="w-16 rounded-md border bg-background px-2 py-1 text-sm" data-testid="outbound-quantity" /></label>
                      <Button onClick={() => start.mutate()} disabled={start.isPending || !!blocked} className="gradient-btn text-white" data-testid="outbound-start">{start.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-1.5 h-4 w-4" />}{depth === "list" ? "Build the list" : "Start search"}</Button>
                      <Button variant="ghost" onClick={() => setParsed(null)}>Change</Button>
                    </div>
                    {suggestLocal && <p className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/30" data-testid="outbound-suggest-local">
                      This looks like local businesses in a place. Map listings usually find more of them than web search.
                      <Button type="button" size="sm" variant="outline" className="h-8" onClick={switchToLocal}>Search local businesses instead</Button>
                    </p>}
                    <p className="text-xs text-muted-foreground">Starting a search only looks companies up. Nobody is contacted.</p>
                  </div>
                )}
                </>}
              </CardContent></Card>
            ) : (
              <p className="text-sm text-muted-foreground">You can see searches your team ran. Ask the workspace owner for permission to start one.</p>
            )}

            <SegmentedTabs label={VIEWS_LABEL} value={view} onChange={setView} scroll className="scroll-mt-28"
              tabs={[{ value: "searches", label: "Searches", testId: "view-searches" }, { value: "social", label: "Social Intent", testId: "view-social" }, { value: "prospects", label: "All prospects", testId: "view-prospects" }, { value: "outreach", label: "Outreach", testId: "view-outreach" }, { value: "campaigns", label: "Campaigns", testId: "view-campaigns" }, { value: "results", label: "Results", testId: "view-results" }]} />

            {view === "social" ? <SocialIntent canEdit={canEdit} />
              : view === "results" ? <div className="space-y-4"><PlanUsage /><ResultsOverview /><SalesFunnel /><StrategyStats /></div>
              : view === "campaigns" ? <Campaigns canEdit={canEdit} />
              : view === "outreach" ? <div className="space-y-6"><OutreachOverview /><OutreachQueue canEdit={canEdit} onShowReady={() => navigate(`${location}?view=prospects&readiness=ready`, { replace: true })} /></div>
              : view === "prospects" ? <ProspectWorkspace canExport={canEdit} onOpen={(r, focus) => setOpen({ id: r.id, runId: r.latestRunId, focus })} onPrepared={() => setView("outreach")} /> : <>
            {runs.data && runs.data.runs.length > 1 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Recent searches">
                {runs.data.runs.slice(0, 8).map((r) => (
                  <button key={r.id} role="tab" aria-selected={runId === r.id} onClick={() => setRunId(r.id)} className={cn("inline-flex max-w-[16rem] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors", runId === r.id ? "border-emerald-600 bg-emerald-600 text-white" : "border-border bg-background hover:bg-muted")}>
                    {r.status === "running" && <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-label="Running" />}
                    {r.by === "agent" && <Sparkles className="h-3 w-3 shrink-0" aria-label="Started from Agent" />}
                    <span className="truncate">{r.description}</span>
                  </button>
                ))}
              </div>
            )}

            <div id="outbound-run" className="scroll-mt-20" />
            {runId ? <RunPanel key={runId} id={runId} canEdit={canEdit} onOpen={(p, focus) => setOpen({ id: p.id, runId, focus })} />
              : runs.isLoading ? <RunSkeleton />
              : runs.isError && !runs.data ? <Card className="glass-card"><CardContent className="p-0"><LoadError what="your searches" onRetry={() => void runs.refetch()} retrying={runs.isFetching} /></CardContent></Card>
              : <FirstSearch canEdit={canEdit} onPick={pickExample} onPreset={applyPreset} />}
            </>}
          </>
        )}
      </main>
      <ProspectBrief id={open?.id ?? null} runId={open?.runId ?? null} open={!!open} onOpenChange={(o) => !o && setOpen(null)} canEdit={canEdit} focus={open?.focus ?? null} />
      <IdealClientDialog open={icOpen} onOpenChange={setIcOpen} />
      <BottomNav />
    </div>
  );
}
