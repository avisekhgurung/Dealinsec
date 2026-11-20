/**
 * The first run (/start), where a new workspace lands after onboarding: the first real result before anything else
 * is asked of the person. Redesigned 21 Nov 2026 to feel like the product is worth paying for:
 *
 *   1 Your first search   service, who, where — and, as soon as those are filled, three ready-made searches right
 *                         below (one is picked, editable). One button saves the ideal client and starts the search.
 *   2 Watch it work       a live screen from the run's own counters: companies found, websites read, fits, researched,
 *                         the websites being read right now, and each lead appearing the moment it is researched.
 *   3 Your first leads    graded cards with the reason to reach out and its source, Write message first; then, on the
 *                         free plan, what Pro would research every month (counted from the plan, never invented).
 *
 * Nothing is sent from here. The message is written and sent (or copied) on the lead's own page, as everywhere else.
 * Rules and copy that are worth testing live in shared/first-run.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { ArrowRight, Check, Circle, Clock, Crown, ExternalLink, Globe2, Loader2, Mail, MapPin, Pencil, Search, ShieldCheck, Sparkles, Target, UserRound, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { WriteMessageButton } from "@/components/outbound/write-message-button";
import { EmailSendingCard } from "@/components/settings/email-sending-card";
import { OUTBOUND_USAGE_URL, type OutboundUsage } from "@/components/outbound/usage-note";
import { useToast } from "@/hooks/use-toast";
import { usePlanPrices } from "@/hooks/use-plan-prices";
import { trackEvent } from "@/lib/analytics";
import { useGmailStatus } from "@/lib/gmail";
import { IDEAL_CLIENT_URL, leadCall, leadError, refreshProfile, type IdealClientResponse } from "@/lib/leads";
import { ICP_URL, OUTBOUND_RUNS_URL, runUrl, RUN_ERROR, type ParsedIcp, type ProspectCard, type RunView } from "@/lib/outbound";
import { cn } from "@/lib/utils";
import { FIRST_RUN_EXAMPLES, FIRST_RUN_PROGRESS, answersComplete, bestFirst, cardGrade, firstSearches, idealClientFrom, liveStats, perLeadRupees, progressState, readingNow, type FirstRunAnswers } from "@shared/first-run";
import { GRADE_LABEL, type Grade } from "@shared/prospect-grade";
import { OUTBOUND_ALLOWANCE_DEFAULTS } from "@shared/outbound-plans";

type Step = "offer" | "results";
const RUN_KEY = "dis_first_run";

const GRADE_RING: Record<Grade, string> = {
  A: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-600/30",
  B: "bg-sky-50 text-sky-700 ring-1 ring-sky-300 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-800",
  C: "bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800",
  X: "bg-muted text-muted-foreground",
};

function StepDots({ step }: { step: Step }) {
  const all: { key: Step; label: string }[] = [{ key: "offer", label: "Your first search" }, { key: "results", label: "Your first leads" }];
  const at = all.findIndex((s) => s.key === step);
  return (
    <ol className="mb-7 flex items-center justify-center gap-2 text-xs" aria-label="Steps">
      {all.map((s, i) => (
        <li key={s.key} className={cn("flex items-center gap-1.5", i === at ? "font-semibold text-foreground" : "text-muted-foreground")} aria-current={i === at ? "step" : undefined}>
          <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", i < at ? "bg-emerald-500 text-white" : i === at ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/30" : "border bg-background")}>{i < at ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
          <span>{s.label}</span>
          {i < all.length - 1 && <span className={cn("mx-1.5 h-px w-10", i < at ? "bg-emerald-500" : "bg-border")} aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

/** A number that counts up to its new value (a quarter of a second), so the live screen visibly moves. */
function CountUp({ value }: { value: number }) {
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

/** Minutes and seconds since the search started, ticking once a second while it runs. */
function useElapsed(since: string | undefined, running: boolean): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!running) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [running]);
  if (!since) return "0:00";
  const s = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Score out of what could be known, as a small ring (a score is never shown as more certain than it is). */
function ScoreRing({ score }: { score: ProspectCard["score"] }) {
  if (!score || !score.knownMax) return null;
  const pct = Math.max(0, Math.min(1, score.total / score.knownMax));
  const r = 16, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center" title={`Score ${score.total} of ${score.knownMax} that could be checked`}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3.5" className="stroke-muted" />
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3.5" strokeLinecap="round" className="stroke-emerald-500" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <span className="text-[11px] font-bold tabular-nums">{score.total}</span>
    </span>
  );
}

function LeadCard({ c, first }: { c: ProspectCard; first: boolean }) {
  const g = cardGrade(c);
  const person = c.decisionMaker ?? c.contactPerson ?? null;
  const where = [c.profile.location, c.profile.industry].filter(Boolean).join(" · ");
  return (
    <li className={cn("dis-rise group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md", first && "border-emerald-500/50 shadow-emerald-600/10 ring-1 ring-emerald-500/30")} data-testid={`start-lead-${c.id}`}>
      {first && <span className="absolute right-4 top-4 hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 sm:inline">Best match</span>}
      <div className="flex items-start gap-3 sm:pr-20">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold shadow-sm", GRADE_RING[g.grade])} title={`${GRADE_LABEL[g.grade]}: ${g.reason}`}>{g.grade}</span>
        <div className="min-w-0 flex-1">
          {first && <span className="mb-1 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 sm:hidden">Best match</span>}
          <p className="line-clamp-2 text-base font-semibold sm:truncate">{c.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-foreground hover:underline"><Globe2 className="h-3 w-3" />{c.domain}</a>
            {where && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{where}</span>}
          </p>
        </div>
        <ScoreRing score={c.score} />
      </div>
      {c.fit?.headline && <p className="mt-3 flex gap-2 text-sm"><Target className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /><span><span className="font-medium">Why they fit: </span>{c.fit.headline}</span></p>}
      {c.whyNow && (
        <div className="mt-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-sm">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"><Sparkles className="h-3 w-3" />Reason to reach out{c.whyNow.date ? ` · ${c.whyNow.date}` : ""}</p>
          <p className="mt-1">{c.whyNow.value}{c.whyNow.url && <a href={c.whyNow.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-300">source<ExternalLink className="h-3 w-3" /></a>}</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound className="h-3.5 w-3.5" />{person ? person.value : c.contact && c.contact !== "none" ? "A public way to contact them was found" : "No contact found yet"}
        </p>
        <WriteMessageButton prospectId={c.id} leadId={c.leadId} testId={`start-write-${c.id}`} />
      </div>
    </li>
  );
}

/** The live screen while the search works: the radar, the run's own numbers, and what it is reading right now. */
function LiveSearch({ r, cards, elapsed }: { r: RunView | undefined; cards: ProspectCard[]; elapsed: string }) {
  const stats = liveStats(r?.counters);
  const states: ("done" | "current" | "todo")[] = r ? progressState(r.stage, r.status) : FIRST_RUN_PROGRESS.map((_, i) => (i === 0 ? "current" : "todo"));
  const reading = readingNow(cards);
  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm" data-testid="start-live">
      <div className="grid gap-6 p-6 sm:grid-cols-[180px_1fr] sm:p-7">
        <div className="mx-auto flex flex-col items-center gap-3">
          <div className="dis-radar h-40 w-40" aria-hidden>
            <span className="dis-blip left-[28%] top-[30%]" style={{ animationDelay: "0.3s" }} />
            <span className="dis-blip left-[66%] top-[42%]" style={{ animationDelay: "1.1s" }} />
            <span className="dis-blip left-[44%] top-[72%]" style={{ animationDelay: "1.9s" }} />
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="h-3.5 w-3.5" />{elapsed} · usually 2–4 min</p>
        </div>
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>Live
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Nibo is finding your first clients</h1>
          {r && <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="start-live-stats">
            {stats.map((s) => (
              <div key={s.key} className="rounded-xl border bg-background/60 px-3 py-2">
                <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
                <dd className="text-2xl font-extrabold tabular-nums"><CountUp value={s.value} /></dd>
              </div>
            ))}
          </dl>
          {reading.length > 0 && (
            <p className="mt-3 truncate text-xs text-muted-foreground" data-testid="start-reading">Reading now: <span className="font-medium text-foreground">{reading.join(" · ")}</span></p>
          )}
        </div>
      </div>
      <ol className="grid gap-px border-t bg-border sm:grid-cols-5" data-testid="start-progress">
        {FIRST_RUN_PROGRESS.map((p, i) => (
          <li key={p.stage} className={cn("flex items-center gap-2 bg-card px-4 py-3 text-xs", states[i] === "todo" && "text-muted-foreground", states[i] === "current" && "font-semibold")}>
            {states[i] === "done" ? <Check className="h-4 w-4 shrink-0 text-emerald-600" /> : states[i] === "current" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" /> : <Circle className="h-4 w-4 shrink-0" />}
            {p.label}
          </li>
        ))}
      </ol>
      <p className="border-t bg-muted/30 px-6 py-2.5 text-[11px] text-muted-foreground">Every company's own website is read, not guessed. You can leave this page; the search keeps running and your leads wait in Client Radar.</p>
    </div>
  );
}

/** After the free leads: what Pro would research every month, from the plan's own numbers. Free plan only. */
function UpgradeMoment({ found, shown }: { found: number; shown: number }) {
  const [, navigate] = useLocation();
  const { proMonthlyPrice } = usePlanPrices();
  const pro = OUTBOUND_ALLOWANCE_DEFAULTS.pro, free = OUTBOUND_ALLOWANCE_DEFAULTS.free;
  const each = perLeadRupees(proMonthlyPrice, pro.monthlyProspects);
  return (
    <div className="dis-rise relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-6 text-white shadow-xl shadow-emerald-900/20 sm:p-7" data-testid="start-upgrade">
      <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <p className="relative inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"><Crown className="h-3.5 w-3.5" />DealInSec Pro</p>
      <h2 className="relative mt-3 text-balance text-2xl font-bold">
        {found > shown ? `Client Radar found ${found} companies. Your free plan researched ${shown}.` : `That's your ${free.monthlyProspects} free researched leads.`}
      </h2>
      <p className="relative mt-2 max-w-xl text-sm text-emerald-50">
        Pro researches up to {pro.monthlyProspects} companies a month like these, each with the reason to reach out and its source, writes {pro.monthlyDrafts} first messages for you to approve, and adds {pro.monthlySearches} searches.
        {each ? ` That's about ₹${each} a lead.` : ""} Paid monthly, no auto-renewal: nothing is charged again unless you choose to.
      </p>
      <div className="relative mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => { trackEvent("first_run_upgrade_click"); navigate("/pricing"); }} className="h-11 bg-white px-5 font-bold text-emerald-700 hover:bg-emerald-50" data-testid="start-upgrade-cta">
          Get Pro for ₹{proMonthlyPrice}/month<ArrowRight className="ml-1.5 h-4 w-4" />
        </Button>
        <span className="text-xs text-emerald-100">Or keep going free: write to the leads above first.</span>
      </div>
    </div>
  );
}

export default function StartPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const saved = useQuery<IdealClientResponse>({ queryKey: [IDEAL_CLIENT_URL], retry: false });
  const usage = useQuery<{ usage: OutboundUsage }>({ queryKey: [OUTBOUND_USAGE_URL], retry: false });
  const [step, setStep] = useState<Step>(() => {
    try { return localStorage.getItem(RUN_KEY) ? "results" : "offer"; } catch { return "offer"; }
  });
  const [runId, setRunId] = useState<string | null>(() => { try { return localStorage.getItem(RUN_KEY); } catch { return null; } });
  const [a, setA] = useState<FirstRunAnswers>({ service: "", clients: "", where: "" });
  const [picked, setPicked] = useState(0);
  const [request, setRequest] = useState("");
  const [editing, setEditing] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [skippedEmail, setSkippedEmail] = useState(false);

  // Start from what is already saved, so a returning person doesn't type it again.
  useEffect(() => {
    const p = saved.data?.profile;
    if (!p) return;
    setA((cur) => ({
      service: cur.service || p.services?.[0] || "",
      clients: cur.clients || p.targetIndustries?.[0] || "",
      where: cur.where || p.targetLocations?.[0] || "",
    }));
  }, [saved.data]);

  const ready = answersComplete(a);
  const searches = useMemo(() => firstSearches(a), [a]);
  useEffect(() => { setRequest(searches[picked]?.request ?? ""); }, [searches, picked]);

  // One press: save what they sell as the ideal client (it gates drafting and fit), read the search, start it.
  const start = useMutation({
    mutationFn: async () => {
      try { await leadCall("PUT", IDEAL_CLIENT_URL, idealClientFrom(a, saved.data?.isSet ? saved.data.profile : null)); }
      catch (e) { if (!leadError(e, "").includes("already how")) throw e; } // saving what is already saved isn't a failure
      refreshProfile();
      trackEvent("first_run_offer_saved");
      const parsed = await leadCall<ParsedIcp>("POST", ICP_URL, { request: request.trim() });
      return leadCall<{ run: RunView }>("POST", OUTBOUND_RUNS_URL, { request: request.trim(), icp: parsed.icp, searches: parsed.searches });
    },
    onSuccess: (r) => {
      setRunId(r.run.id);
      try { localStorage.setItem(RUN_KEY, r.run.id); } catch { /* the run still shows in Client Radar */ }
      trackEvent("first_run_search_started", { option: searches[picked]?.key ?? "custom", edited: editing });
      setStep("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (e) => toast({ title: "The search didn't start", description: leadError(e), variant: "destructive" }),
  });

  const run = useQuery<{ run: RunView; prospects: ProspectCard[] }>({
    queryKey: [runId ? runUrl(runId) : "none"], enabled: step === "results" && !!runId, retry: 1,
    refetchInterval: (q) => (q.state.data?.run.status === "running" ? 2500 : false),
  });
  const r = run.data?.run;
  const running = !r || r.status === "running";
  const cards = run.data?.prospects ?? [];
  // While it runs, a lead shows as soon as it is researched; afterwards, the best ones in order.
  const best = useMemo(() => bestFirst(cards.filter((c) => !running || c.researched)), [cards, running]);
  const top = best.slice(0, 5);
  const elapsed = useElapsed(r?.createdAt, running);
  const email = useGmailStatus();
  const emailConnected = email.data?.connection?.provider === "smtp" && email.data.connection.status === "active";
  const free = usage.data?.usage?.plan?.tier === "free";
  useEffect(() => { if (r && r.status !== "running") trackEvent("first_run_search_finished", { found: best.length }); }, [r?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { try { localStorage.removeItem(RUN_KEY); } catch { /* fine */ } setRunId(null); setStep("offer"); };
  const finish = () => { try { localStorage.removeItem(RUN_KEY); } catch { /* fine */ } navigate("/outbound?view=prospects"); };
  const aCount = top.filter((c) => cardGrade(c).grade === "A").length;

  const field = (id: string, label: string, Icon: typeof Wrench, value: string, set: (v: string) => void, placeholder: string) => (
    <label htmlFor={id} className="group block rounded-2xl border bg-background px-4 py-3 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground group-focus-within:text-emerald-700 dark:group-focus-within:text-emerald-300"><Icon className="h-3.5 w-3.5" />{label}</span>
      <Input id={id} value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} maxLength={80}
        className="mt-1 h-8 border-0 bg-transparent p-0 text-base font-medium shadow-none focus-visible:ring-0" data-testid={id} />
    </label>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_500px_at_50%_-120px,rgb(16_185_129/0.12),transparent)] bg-background">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <DealinsecLogo size="md" withText />
          <Link href="/outbound" className="text-xs text-muted-foreground hover:text-foreground" data-testid="start-skip">Skip to Client Radar</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <StepDots step={step} />

        {step === "offer" && (
          <section className="dis-rise rounded-3xl border bg-card p-6 shadow-sm sm:p-8" data-testid="start-offer">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"><Sparkles className="h-3.5 w-3.5" />About 2 minutes to your first leads</p>
            <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight">Let's find your first clients</h1>
            <p className="mt-1.5 text-muted-foreground">Three answers. DealInSec reads real companies' own websites and shows you who fits, why now, and how to reach them.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {field("start-service", "You sell", Wrench, a.service, (v) => setA({ ...a, service: v }), "Websites, SEO…")}
              {field("start-clients", "To", Users, a.clients, (v) => setA({ ...a, clients: v }), "Dental clinics…")}
              {field("start-where", "In", MapPin, a.where, (v) => setA({ ...a, where: v }), "Pune, India…")}
            </div>
            {!ready && (
              <div className="mt-4">
                <p className="mb-2 text-xs text-muted-foreground">Or start from an example:</p>
                <div className="flex flex-wrap gap-2">
                  {FIRST_RUN_EXAMPLES.map((x) => (
                    <button key={x.service} type="button" onClick={() => setA(x)} className="rounded-full border bg-background px-3 py-1.5 text-xs transition hover:border-emerald-500 hover:bg-emerald-500/5" data-testid="start-example">
                      <b className="font-semibold">{x.service}</b> for {x.clients.toLowerCase()} in {x.where}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {ready && (
              <div className="dis-rise mt-7" data-testid="start-pick">
                <p className="text-sm font-semibold">Your first search</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="First search">
                  {searches.map((s, i) => (
                    <button key={s.key} type="button" role="radio" aria-checked={picked === i} onClick={() => { setPicked(i); setEditing(false); }}
                      className={cn("relative rounded-2xl border p-3.5 text-left text-sm transition", picked === i ? "border-emerald-500 bg-emerald-500/[0.06] ring-1 ring-emerald-500/50" : "hover:border-emerald-500/40")} data-testid={`start-search-${s.key}`}>
                      {picked === i && <Check className="absolute right-3 top-3 h-4 w-4 text-emerald-600" />}
                      <span className="block pr-5 font-semibold">{s.title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{s.request}</span>
                    </button>
                  ))}
                </div>
                {editing ? (
                  <Textarea rows={3} value={request} onChange={(e) => setRequest(e.target.value)} maxLength={300} className="mt-3" aria-label="Your search" data-testid="start-request" autoFocus />
                ) : (
                  <button type="button" onClick={() => setEditing(true)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground" data-testid="start-edit">
                    <Pencil className="h-3 w-3" />Change the wording
                  </button>
                )}
              </div>
            )}

            <Button className="gradient-btn mt-7 h-12 w-full text-base font-bold text-white shadow-lg shadow-emerald-600/20" disabled={!ready || request.trim().length < 8 || start.isPending} onClick={() => start.mutate()} data-testid="start-run">
              {start.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}{start.isPending ? "Starting your search…" : "Find my first leads"}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Nothing is sent to anyone. You read every message and send it yourself.</p>
          </section>
        )}

        {step === "results" && (
          <section className="space-y-4" data-testid="start-results">
            {running ? (
              <LiveSearch r={r} cards={cards} elapsed={elapsed} />
            ) : (
              <div className="dis-rise rounded-3xl border bg-card p-6 shadow-sm sm:p-7" data-testid="start-done">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"><Check className="h-3.5 w-3.5" />Search finished in {elapsed}</p>
                <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                  {best.length ? `Your first ${best.length === 1 ? "lead is" : `${best.length} leads are`} ready${aCount ? `, ${aCount} graded A` : ""}` : "No leads this time"}
                </h1>
                {r && <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {liveStats(r?.counters).map((s) => (
                    <div key={s.key} className="rounded-xl border bg-background/60 px-3 py-2"><dt className="text-[11px] text-muted-foreground">{s.label}</dt><dd className="text-xl font-extrabold tabular-nums">{s.value}</dd></div>
                  ))}
                </dl>
                {r?.errorCode && RUN_ERROR[r.errorCode] && <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">{RUN_ERROR[r.errorCode]}</p>}
                {!best.length && <p className="mt-3 text-sm text-muted-foreground">Try a wider place, or a different kind of client. Nothing was used for companies that didn't fit.</p>}
              </div>
            )}
            {run.isError && <p className="text-sm text-destructive">This search couldn't be loaded. <button className="underline" onClick={again}>Start another</button></p>}

            {top.length > 0 && (
              <ul className="space-y-3" data-testid="start-leads">
                {top.map((c, i) => <LeadCard key={c.id} c={c} first={i === 0 && !running} />)}
              </ul>
            )}

            {!running && top.length > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-sm" data-testid="start-next">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"><Sparkles className="h-4 w-4" /></span>
                <p><b>Your next step:</b> press <b>Write message</b> on your best lead. Mika writes it from what was found; you read it, then {emailConnected ? "send it from your email" : "copy it or open it in Gmail or WhatsApp"}.</p>
              </div>
            )}

            {!running && top.length > 0 && free && <UpgradeMoment found={Number(r?.counters?.discovered ?? 0)} shown={top.length} />}

            {!running && top.length > 0 && !emailConnected && !skippedEmail && (
              <div className="rounded-2xl border p-5" data-testid="start-email-offer">
                <p className="flex items-center gap-2 font-semibold"><Mail className="h-4 w-4 text-emerald-600" />Want to send from DealInSec?</p>
                <p className="mt-1 text-sm text-muted-foreground">Connect your own Gmail, Zoho or business email with an app password (about 2 minutes). DealInSec sends only the message you approve, one at a time, and never reads your inbox. Or skip it: you can always copy the message or open it in Gmail or WhatsApp.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Button onClick={() => setEmailOpen(true)} data-testid="start-email-connect"><Mail className="mr-1.5 h-4 w-4" />Connect my email</Button>
                  <Button variant="outline" onClick={() => setSkippedEmail(true)} data-testid="start-email-skip">Skip for now</Button>
                </div>
              </div>
            )}

            {!running && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button variant="ghost" onClick={again} data-testid="start-again">New search</Button>
                <Button variant="outline" onClick={finish} data-testid="start-finish">See all in Client Radar<ArrowRight className="ml-1.5 h-4 w-4" /></Button>
              </div>
            )}
          </section>
        )}
      </main>

      <Dialog open={emailOpen} onOpenChange={setEmailOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Connect your email</DialogTitle>
            <DialogDescription>Optional. Messages you approve go out from your own address; your inbox is never read.</DialogDescription>
          </DialogHeader>
          <EmailSendingCard />
        </DialogContent>
      </Dialog>
    </div>
  );
}
