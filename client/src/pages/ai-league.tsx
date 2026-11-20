/**
 * The Nest (route /ai-league): My AI Team, Nibo, Mika and Zee, three AI coworkers inside DealInSec.
 *
 *   /ai-league           the team: each coworker's real state, what's waiting for you, recent activity; and the
 *                        Activity, Waiting, Schedules and Memory views
 *   /ai-league/:bot      a coworker's chat (the agent's own chat, narrowed to that coworker) with its tasks beside it
 *   ?run=<id>            opens one task's report (from a notification or a link)
 *
 * Everything on screen is read from the server: statuses from runs and approvals, progress from stored milestones,
 * reports from stored results. Nothing is sample data.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { ArrowLeft, AudioLines, CheckCircle2, ChevronRight, Hourglass, ListChecks, MessagesSquare, Play, Sparkles, UsersRound, Volume2, VolumeX } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { NotificationBell } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SegmentedTabs } from "@/components/outbound/segmented-tabs";
import { Thread } from "@/components/agent/thread";
import { Composer } from "@/components/agent/composer";
import { useAgent } from "@/hooks/use-agent";
import { cn } from "@/lib/utils";
import { BOTS, BOT_IDENTITY, BOT_STATUS_LABEL, SHOWN_BOTS, isBot, isShownBot, isTerminal, type Bot } from "@shared/ai-league";
import { AI_TEAM_TRIMMED } from "@shared/flags";
import { leagueCall, leagueEndpoints, refreshLeague, runUrl, useApprovals, useLeagueStatus, useRoster, useRuns, when, type BotCard, type RunView } from "@/lib/ai-league";
import { playChirp, useNestSound } from "@/lib/chirp-player";
import { VoiceCall } from "@/components/agent/voice-call";
import { voiceCallSupported } from "@/hooks/use-voice-call";
import { useMoney } from "@/hooks/use-locale";
import { useAgentModeEnabled } from "@/hooks/use-agent-mode";
import { Mascot, MascotEmpty, mascotState } from "@/components/ai-league/mascot";
import { RunDetail, StatusPill, runStatusLabel } from "@/components/ai-league/run-report";
import { TaskDialog } from "@/components/ai-league/task-dialog";
import { ApprovalsPanel, MemoryPanel, SchedulesPanel } from "@/components/ai-league/panels";

type View = "team" | "activity" | "waiting" | "schedules" | "memory";
/** Mika never sends: said wherever her drafts are offered. */
const MIKA_SEND_NOTE = "Mika can prepare the draft. Copy it and send it through your email or messaging app.";
const CHAT_PLACEHOLDER: Record<Bot, string> = {
  nibo: "Describe the type of client you're looking for…",
  mika: "Ask Mika to draft a first message…",
  zee: "Ask Zee what needs attention today…",
};
const VIEWS: View[] = ["team", "activity", "waiting", "schedules", "memory"];

export default function AiLeaguePage() {
  const [match, params] = useRoute("/ai-league/:bot");
  // A helper that isn't shown (shared/flags.ts AI_TEAM_TRIMMED hides Zee) has no chat to open: its address shows the page.
  const bot = match && isBot(params?.bot) && isShownBot(params?.bot) ? params!.bot : null;
  return bot ? <CoworkerChat key={bot} bot={bot} /> : <LeagueHome />;
}

/* ── the run sheet, shared ───────────────────────────────────────────────── */

function useRunParam(): [string | null, (id: string | null) => void] {
  const search = useSearch();
  const [location, navigate] = useLocation();
  const id = new URLSearchParams(search).get("run");
  const set = (next: string | null) => {
    const q = new URLSearchParams(search);
    if (next) q.set("run", next); else q.delete("run");
    navigate(`${location}${q.toString() ? `?${q}` : ""}`, { replace: true });
  };
  return [id && /^lr_[a-f0-9]{8,32}$/.test(id) ? id : null, set];
}

function RunSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  useEffect(() => { if (id) void leagueCall("POST", `${runUrl(id)}/read`).then(() => refreshLeague()).catch(() => {}); }, [id]);
  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="sr-only"><SheetTitle>Task report</SheetTitle></SheetHeader>
        {id && <div className="pt-6"><RunDetail id={id} /></div>}
      </SheetContent>
    </Sheet>
  );
}

/* ── the team ────────────────────────────────────────────────────────────── */

function LeagueHome() {
  const search = useSearch();
  const [location, navigate] = useLocation();
  const viewParam = new URLSearchParams(search).get("view") as View | null;
  // Trimmed: only the helpers and what is waiting for approval. Activity, Schedules and Memory & usage don't open.
  const view: View = viewParam && VIEWS.includes(viewParam) && (!AI_TEAM_TRIMMED || viewParam === "waiting") ? viewParam : "team";
  const setView = (v: View) => navigate(v === "team" ? "/ai-league" : `/ai-league?view=${v}`, { replace: true });
  const [runId, setRunId] = useRunParam();
  const status = useLeagueStatus();
  const roster = useRoster();
  const approvals = useApprovals();
  const [dialog, setDialog] = useState<Bot | null>(null);
  const [huddle, setHuddle] = useState(false);
  const waiting = approvals.data?.items.length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="flex items-center justify-between gap-4 px-4 py-4 lg:mx-auto lg:max-w-[1400px] lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25 sm:flex" aria-hidden><UsersRound className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight lg:text-2xl">{AI_TEAM_TRIMMED ? "AI Helpers" : "AI Team"}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">{AI_TEAM_TRIMMED ? "Nibo finds and researches clients. Mika writes the first message." : "My AI Team · Find clients. Win deals. Get paid."}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">{!AI_TEAM_TRIMMED && <SoundSwitch />}<NotificationBell className="lg:hidden" /></div>
        </div>
      </header>

      <main className="space-y-5 px-4 py-5 lg:mx-auto lg:max-w-[1400px] lg:px-8 lg:py-6">
        {status.data && !status.data.ready ? (
          <div className="rounded-2xl border px-6 py-12 text-center" data-testid="league-not-setup"><p className="font-semibold">{AI_TEAM_TRIMMED ? "The AI helpers aren't" : "AI Team isn't"} switched on yet</p><p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">It hasn't been set up on this server yet. Everything else in DealInSec works as usual.</p></div>
        ) : (
          <>
            {/* Two helpers (shared/flags.ts AI_TEAM_TRIMMED): no tab bar. Approvals still open from the box below. */}
            {!AI_TEAM_TRIMMED && <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            <SegmentedTabs label="AI Team views" value={view} onChange={setView} className="w-max min-w-full max-w-none sm:min-w-0 [&>button]:flex-auto [&>button]:shrink-0"
              tabs={[
                { value: "team", label: <span className="whitespace-nowrap">Team</span>, testId: "league-view-team" },
                { value: "activity", label: <span className="whitespace-nowrap">Activity</span>, testId: "league-view-activity" },
                { value: "waiting", label: <span className="inline-flex items-center gap-1.5 whitespace-nowrap">Approvals{waiting > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-semibold text-white tabular-nums">{waiting}</span>}</span>, testId: "league-view-waiting" },
                { value: "schedules", label: <span className="whitespace-nowrap">Schedules</span>, testId: "league-view-schedules" },
                { value: "memory", label: <span className="whitespace-nowrap"><span className="sm:hidden">Memory</span><span className="hidden sm:inline">Memory &amp; usage</span></span>, testId: "league-view-memory" },
              ]} />
            </div>}
            {AI_TEAM_TRIMMED && view !== "team" && <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setView("team")} data-testid="league-back-to-helpers"><ArrowLeft className="mr-1 h-3.5 w-3.5" />Back to Nibo and Mika</Button>}

            {view === "team" && (
              <>
                <NestWelcome />
                <section className={cn("grid gap-4", AI_TEAM_TRIMMED ? "md:grid-cols-2" : "md:grid-cols-3")} aria-label={AI_TEAM_TRIMMED ? "Your AI helpers" : "Your coworkers"} data-testid="league-roster">
                  {roster.isLoading
                    ? SHOWN_BOTS.map((b) => <div key={b} className="h-72 animate-pulse rounded-3xl border bg-muted/40" />)
                    : (roster.data?.bots ?? SHOWN_BOTS.map((b) => ({ bot: b, status: "available", activeRun: null, lastRun: null, unread: 0, nextSchedule: null, waiting: 0 }) as BotCard)).filter((c) => isShownBot(c.bot)).map((c) => (
                      <CoworkerCard key={c.bot} card={c} onTask={() => setDialog(c.bot)} onOpenRun={setRunId} />
                    ))}
                </section>
                {!AI_TEAM_TRIMMED && <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center" aria-labelledby="huddle-h" data-testid="league-huddle">
                  <span className="flex shrink-0 items-center -space-x-2" aria-hidden>{BOTS.map((b) => <Mascot key={b} bot={b} size={40} className="ring-2 ring-card" />)}</span>
                  <div className="min-w-0 flex-1">
                    <h2 id="huddle-h" className="text-sm font-semibold">Team huddle</h2>
                    <p className="text-sm text-muted-foreground">Give the team a question. Nibo, Mika and Zee talk it over using your workspace records and come back with suggested next steps. Nothing is changed or sent. They also ask each other for help in their chats.</p>
                  </div>
                  <Button variant="outline" className="h-10 shrink-0" onClick={() => setHuddle(true)} data-testid="start-huddle"><MessagesSquare className="mr-1.5 h-4 w-4" />Start a huddle</Button>
                </section>}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  <section className="rounded-3xl border bg-card p-5 shadow-sm" aria-labelledby="recent-h">
                    <div className="mb-3 flex items-center justify-between"><h2 id="recent-h" className="flex items-center gap-2.5 text-base font-bold tracking-tight"><SectionIcon icon={ListChecks} />{AI_TEAM_TRIMMED ? "What they've done" : "Recent activity"}</h2>{!AI_TEAM_TRIMMED && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setView("activity")}>See all<ChevronRight className="ml-0.5 h-3.5 w-3.5" /></Button>}</div>
                    <RunList limit={6} onOpen={setRunId} empty={AI_TEAM_TRIMMED ? "Nothing yet. Ask Nibo to find clients, or ask Mika for a first message." : "Nothing yet. Start a task with any coworker above, or open a chat and ask in your own words."} />
                  </section>
                  <section className="rounded-3xl border bg-card p-5 shadow-sm" aria-labelledby="waiting-h">
                    <div className="mb-3 flex items-center justify-between"><h2 id="waiting-h" className="flex items-center gap-2.5 text-base font-bold tracking-tight"><SectionIcon icon={Hourglass} />Waiting for your approval</h2>{waiting > 0 && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setView("waiting")}>Review<ChevronRight className="ml-0.5 h-3.5 w-3.5" /></Button>}</div>
                    {approvals.isLoading ? <div className="h-14 animate-pulse rounded bg-muted" /> : waiting === 0
                      ? <p className="flex items-center gap-2 rounded-2xl bg-muted/40 px-3 py-3 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />Nothing is waiting for your approval.</p>
                      : <ul className="space-y-2">{approvals.data!.items.slice(0, 4).map((a) => <li key={`${a.kind}${a.id}`} className="flex items-center gap-2.5 text-sm"><Mascot bot={a.bot} size={24} /><span className="min-w-0 flex-1 truncate">{a.title}</span></li>)}</ul>}
                  </section>
                </div>
              </>
            )}
            {view === "activity" && <ActivityView onOpen={setRunId} />}
            {view === "waiting" && <ApprovalsPanel />}
            {view === "schedules" && <SchedulesPanel />}
            {view === "memory" && <MemoryPanel />}
          </>
        )}
      </main>
      {dialog && <TaskDialog bot={dialog} open={!!dialog} onOpenChange={(o) => !o && setDialog(null)} onStarted={(r) => setRunId(r.id)} />}
      {huddle && <TaskDialog bot="zee" huddle open={huddle} onOpenChange={setHuddle} onStarted={(r) => setRunId(r.id)} />}
      <RunSheet id={runId} onClose={() => setRunId(null)} />
      <BottomNav />
    </div>
  );
}

/** How each coworker answers a voice call. */
const CALL_GREETING: Record<Bot, string> = {
  nibo: "Hi, Nibo here! Who shall we find today?",
  mika: "Hi, it's Mika. Which lead shall we write to?",
  zee: "Hello, Zee here. Shall I tell you what needs you today?",
};

/** The Nest's chirps switch (replies are read aloud only when you press a reply's speaker). Off until turned on. */
function SoundSwitch({ compact = false }: { compact?: boolean }) {
  const [on, setOn] = useNestSound();
  const label = on ? "Chirps on" : "Chirps off";
  return (
    <Button type="button" size="sm" variant="ghost" className={cn("h-9", compact ? "w-9 px-0" : "px-2.5")} aria-pressed={on} aria-label={label} title={label}
      onClick={() => { setOn(!on); if (!on) playChirp("mika", "hello"); }} data-testid="nest-sound">
      {on ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
      {!compact && <span className="ml-1.5 hidden text-xs sm:inline">{on ? "Chirps on" : "Chirps off"}</span>}
    </Button>
  );
}

/** The team picture and what each coworker is for: the first thing on the Team view. */
const WELCOME_KEY = "dis_nest_welcome_hidden";
function NestWelcome() {
  const agentOn = useAgentModeEnabled();
  // Remembered per browser; storage can be unavailable (private windows), which just shows the card again.
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(WELCOME_KEY) === "1"; } catch { return false; } });
  const hide = () => { setHidden(true); try { localStorage.setItem(WELCOME_KEY, "1"); } catch { /* not stored */ } };
  if (hidden) return null;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-700 to-teal-800 text-white shadow-lg shadow-emerald-900/20" aria-labelledby="nest-welcome-h" data-testid="nest-welcome">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
      <button type="button" onClick={hide} className="absolute right-3 top-3 z-10 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur transition hover:bg-white/25" data-testid="nest-welcome-hide">Hide</button>
      <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
        <span className="flex shrink-0 items-center -space-x-4 self-center sm:self-auto" aria-hidden>
          {SHOWN_BOTS.map((b) => <Mascot key={b} bot={b} size={84} className="rounded-full ring-4 ring-white/20" />)}
        </span>
        <div className="min-w-0 space-y-3">
          <div className="pr-14">
            <h2 id="nest-welcome-h" className="text-xl font-extrabold tracking-tight sm:text-2xl">{AI_TEAM_TRIMMED ? "Two helpers, one job: getting you clients" : "Welcome to AI Team"}</h2>
            <p className="mt-1 text-sm text-emerald-50/85">{AI_TEAM_TRIMMED ? "Ask in your own words. They ask you before using one of your searches, and nothing is ever sent for you." : "Your AI team works in the background and asks before anything that matters."}{agentOn === true && <> Need a quick answer instead? <Link href="/agent" className="font-semibold text-white underline underline-offset-2" data-testid="league-ask-agent">Ask DealInSec</Link>.</>}</p>
          </div>
          <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold" aria-label="How they work together">
            {SHOWN_BOTS.map((b) => (
              <li key={b} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 ring-1 ring-white/15">{BOT_IDENTITY[b].name} <span aria-hidden>{BOT_IDENTITY[b].emoji}</span><span className="font-normal text-emerald-50/80">· {NEST_STEP[b]}</span></span>
                <ChevronRight className="h-3.5 w-3.5 text-emerald-100/70" aria-hidden />
              </li>
            ))}
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-emerald-800">You send it</li>
          </ol>
          <ul className="sr-only">
            {SHOWN_BOTS.map((b) => <li key={b}>{BOT_IDENTITY[b].name} · {BOT_IDENTITY[b].role}: {NEST_LINE[b]}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** One verb each, for the welcome card's flow. */
const NEST_STEP: Record<Bot, string> = { nibo: "finds clients", mika: "writes the message", zee: "briefs you" };

/** The small tinted icon square beside a section heading. */
function SectionIcon({ icon: Icon }: { icon: typeof ListChecks }) {
  return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><Icon className="h-4 w-4" /></span>;
}

/** One line each, for the welcome card. */
const NEST_LINE: Record<Bot, string> = {
  nibo: "Finds potential clients and researches businesses.",
  mika: AI_TEAM_TRIMMED ? "Writes one personalised first message for you to copy and send." : "Drafts personalised outreach and follow-ups for you to send.",
  zee: "Helps you organise tasks, payments and business updates.",
};

function CoworkerCard({ card, onTask, onOpenRun }: { card: BotCard; onTask: () => void; onOpenRun: (id: string) => void }) {
  const id = BOT_IDENTITY[card.bot];
  const state = card.lastRun && !card.activeRun && card.status === "available" && card.unread > 0 && card.lastRun.status === "completed" ? "done" : mascotState(card.status);
  // A chirp on a real change only (never for how things already were when the page opened).
  const prev = useRef(state);
  useEffect(() => {
    if (prev.current !== state) {
      if (state === "done") playChirp(card.bot, "done");
      else if (state === "waiting") playChirp(card.bot, "needsYou");
    }
    prev.current = state;
  }, [state, card.bot]);
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-within:ring-2 motion-reduce:hover:translate-y-0", id.accent.ring)} data-testid={`coworker-${card.bot}`}>
      {/* A tinted banner in the helper's own colour, the mascot standing on it. */}
      <div className={cn("relative flex items-end gap-4 px-5 pb-4 pt-5", id.accent.soft)}>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/0 to-white/40 dark:to-black/10" />
        <span className="relative rounded-full bg-card p-1 shadow-md ring-1 ring-black/5"><Mascot bot={card.bot} state={state} size={84} label={`${id.name}, ${id.role}`} eager /></span>
        <div className="relative min-w-0 flex-1 pb-1">
          <h2 className="text-xl font-extrabold tracking-tight">{id.name} <span aria-hidden>{id.emoji}</span></h2>
          <p className={cn("text-sm font-semibold", id.accent.fg)}>{id.role}</p>
        </div>
        <span className={cn("relative mb-1 inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold shadow-sm ring-1 ring-black/5", card.status === "attention" ? "text-red-700 dark:text-red-400" : card.status === "needs_you" ? "text-amber-700 dark:text-amber-400" : card.status === "working" ? id.accent.fg : "text-emerald-700 dark:text-emerald-400")} data-testid="coworker-status">
          <span className={cn("h-1.5 w-1.5 rounded-full", card.status === "attention" ? "bg-red-500" : card.status === "needs_you" ? "bg-amber-500" : card.status === "working" ? `${id.accent.bg} motion-safe:animate-pulse` : "bg-emerald-500")} aria-hidden />
          {BOT_STATUS_LABEL[card.status]}{card.waiting > 0 ? ` · ${card.waiting}` : ""}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 pt-4">
      <p className="text-sm text-muted-foreground">{id.pitch}</p>
      {/* Trimmed, Mika's own line above already says it is copied and sent by the person. */}
      {card.bot === "mika" && !AI_TEAM_TRIMMED && <p className="text-xs text-muted-foreground" data-testid="mika-send-yourself">{MIKA_SEND_NOTE}</p>}
      <div className="min-h-[2.5rem] text-xs">
        {card.activeRun ? (
          <button type="button" onClick={() => onOpenRun(card.activeRun!.id)} className="flex w-full items-center gap-2 rounded-xl bg-muted/60 px-3 py-2.5 text-left hover:bg-muted" data-testid="coworker-active">
            <StatusPill run={card.activeRun} /><span className="min-w-0 flex-1 truncate">{card.activeRun.taskLabel}</span><ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        ) : card.lastRun ? (
          <button type="button" onClick={() => onOpenRun(card.lastRun!.id)} className="flex w-full items-start gap-2 rounded-xl bg-muted/40 px-3 py-2.5 text-left hover:bg-muted/60">
            {card.unread > 0 && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-500" aria-label="New report" />}
            <span className="min-w-0 flex-1"><span className="line-clamp-2">{card.lastRun.report?.headline ?? runStatusLabel(card.lastRun)}</span><span className="text-muted-foreground"> · {when(card.lastRun.finishedAt ?? card.lastRun.createdAt)}</span></span>
          </button>
        ) : <p className="rounded-xl bg-muted/40 px-3 py-2.5 text-muted-foreground">No tasks yet. {card.bot === "mika" ? "Ask for a first message to a lead." : card.bot === "nibo" ? "Ask for clients in your own words." : "Ask what needs you today."}</p>}
        {card.nextSchedule && <p className="px-2.5 text-muted-foreground">Next scheduled: {when(card.nextSchedule)}</p>}
      </div>
      <div className="mt-auto flex gap-2">
        <Button asChild className={cn("h-11 flex-1 rounded-xl border-transparent font-semibold text-white shadow-md hover:opacity-90", id.accent.bg)}><Link href={`/ai-league/${card.bot}`} data-testid={`open-chat-${card.bot}`}><MessagesSquare className="mr-1.5 h-4 w-4" />Open chat</Link></Button>
        <Button variant="outline" className="h-11 rounded-xl" onClick={onTask} data-testid={`quick-task-${card.bot}`}><Play className="mr-1.5 h-3.5 w-3.5" />{card.bot === "zee" ? "Brief me" : "Start a task"}</Button>
      </div>
      </div>
    </article>
  );
}

function RunList({ bot, limit = 50, onOpen, empty, filter = {} }: { bot?: Bot; limit?: number; onOpen: (id: string) => void; empty: string; filter?: { status?: string; days?: number } }) {
  const q = useRuns({ bot, ...filter });
  if (q.isLoading) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted/60" />)}</div>;
  const runs = (q.data?.runs ?? []).slice(0, limit);
  if (!runs.length) return Object.keys(filter).some((k) => (filter as Record<string, unknown>)[k]) ? <p className="py-4 text-sm text-muted-foreground">{empty}</p> : <MascotEmpty bots={bot ? [bot] : undefined} bordered={false}>{empty}</MascotEmpty>;
  return (
    <ul className="divide-y" data-testid="run-list">
      {runs.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onOpen(r.id)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-muted/40 focus-visible:bg-muted/40" data-testid="run-row">
            <Mascot bot={r.bot} size={28} state={!isTerminal(r.status) ? "working" : "idle"} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">{r.unread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" aria-label="New" />}<span className="truncate text-sm font-medium">{r.report?.headline ?? r.taskLabel}</span></span>
              <span className="block truncate text-xs text-muted-foreground">{BOT_IDENTITY[r.bot].name} · {r.taskLabel}{r.request ? ` · “${r.request}”` : ""} · {when(r.createdAt)}</span>
            </span>
            <StatusPill run={r} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function ActivityView({ onOpen }: { onOpen: (id: string) => void }) {
  const [bot, setBot] = useState<Bot | "">("");
  const [status, setStatus] = useState("");
  const [days, setDays] = useState(30);
  const field = "h-9 rounded-md border bg-background px-2 text-sm";
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4" data-testid="league-activity">
      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="f-bot">Coworker</label>
        <select id="f-bot" className={field} value={bot} onChange={(e) => setBot(e.target.value as Bot | "")}><option value="">All coworkers</option>{BOTS.map((b) => <option key={b} value={b}>{BOT_IDENTITY[b].name}</option>)}</select>
        <label className="sr-only" htmlFor="f-status">Status</label>
        <select id="f-status" className={field} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option><option value="queued,running,waiting">Queued or in progress</option><option value="completed">Completed</option><option value="partial">Completed with limitations</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option>
        </select>
        <label className="sr-only" htmlFor="f-days">Period</label>
        <select id="f-days" className={field} value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select>
      </div>
      <RunList bot={bot || undefined} filter={{ status: status || undefined, days }} onOpen={onOpen} empty="No tasks match these filters." />
    </section>
  );
}

/* ── a coworker's chat ───────────────────────────────────────────────────── */

function CoworkerChat({ bot }: { bot: Bot }) {
  const id = BOT_IDENTITY[bot];
  const endpoints = useMemo(() => leagueEndpoints(bot), [bot]);
  const agent = useAgent({ sessionId: bot, endpoints });
  const [reading, setReading] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const { locale } = useMoney();
  // Voice calls are not part of the two-helper product (shared/flags.ts AI_TEAM_TRIMMED).
  const canCall = !AI_TEAM_TRIMMED && voiceCallSupported();
  const regenerate = () => { const last = [...agent.messages].reverse().find((m) => m.role === "user"); if (last) void agent.send(last.content); };
  useEffect(() => { playChirp(bot, "hello"); }, [bot]);
  const roster = useRoster();
  const runs = useRuns({ bot });
  const [runId, setRunId] = useRunParam();
  const [dialog, setDialog] = useState(false);
  const [huddle, setHuddle] = useState(false);
  const [seed, setSeed] = useState({ text: "", n: 0 });
  const assistant = useMemo(() => ({ name: id.name, avatar: <Mascot bot={bot} size={28} /> }), [bot, id.name]);
  const [tasksOpen, setTasksOpen] = useState(false);
  const card = roster.data?.bots.find((b) => b.bot === bot);
  // A reply may have started a task: show it in the task panel.
  useEffect(() => { if (!agent.running) void refreshLeague(); }, [agent.running, agent.messages.length]);
  // An approval decided in the chat changes what's waiting (the roster, the Waiting view).
  const approvalKey = Object.entries(agent.approvals).map(([k, v]) => `${k}:${v.status}`).join(",");
  useEffect(() => { void refreshLeague(); }, [approvalKey]);
  const active = runs.data?.runs.find((r) => !isTerminal(r.status)) ?? null;
  const empty = !agent.loading && agent.messages.length === 0;

  const tasksPanel = (
    <div className="space-y-4">
      {active && <div className="rounded-xl border p-3"><RunDetail id={active.id} /></div>}
      <div>
        <div className="mb-1 flex items-center justify-between"><h2 className="text-sm font-semibold">{id.name}'s tasks</h2><Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setDialog(true)}><Play className="mr-1 h-3 w-3" />New task</Button></div>
        <RunList bot={bot} limit={8} onOpen={setRunId} empty="No tasks yet. Ask in the chat, or start a new task." />
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-background lg:h-[calc(100dvh-var(--dis-topnav-h))]" data-testid={`league-chat-${bot}`}>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_22rem]">
        {/* Roster: a compact column on desktop */}
        <nav className="hidden border-r p-3 lg:block" aria-label="Coworkers">
          <Link href="/ai-league" className="mb-3 flex items-center gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />{AI_TEAM_TRIMMED ? "AI Helpers" : "AI Team"}</Link>
          <ul className="space-y-1">
            {SHOWN_BOTS.map((b) => {
              const c = roster.data?.bots.find((x) => x.bot === b);
              const on = b === bot;
              return (
                <li key={b}>
                  <Link href={`/ai-league/${b}`} aria-current={on ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm transition-colors", on ? cn(BOT_IDENTITY[b].accent.soft, "shadow-sm ring-1 ring-black/5") : "hover:bg-muted/60")}>
                    <Mascot bot={b} size={36} state={b === bot && agent.running ? "thinking" : mascotState(c?.status)} eager />
                    <span className="min-w-0"><span className="block font-medium">{BOT_IDENTITY[b].name}</span><span className="block truncate text-[11px] text-muted-foreground">{c ? BOT_STATUS_LABEL[c.status] : BOT_IDENTITY[b].role}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* The conversation */}
        <section className="flex min-h-0 min-w-0 flex-col" aria-label={`Chat with ${id.name}`}>
          <header className={cn("relative flex items-center gap-3 border-b px-4 py-3", id.accent.soft)}>
            <Link href="/ai-league" className="lg:hidden" aria-label={AI_TEAM_TRIMMED ? "Back to AI Helpers" : "Back to AI Team"}><ArrowLeft className="h-5 w-5" /></Link>
            <span className="rounded-full bg-card p-0.5 shadow-sm ring-1 ring-black/5"><Mascot bot={bot} size={44} state={agent.running ? "thinking" : mascotState(card?.status)} speaking={(agent.running && !!agent.live) || reading} eager /></span>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-extrabold leading-tight tracking-tight">{id.name} <span aria-hidden>{id.emoji}</span></h1>
              <p className={cn("truncate text-xs", id.accent.fg)}>{id.role}{card && card.status !== "available" ? ` · ${BOT_STATUS_LABEL[card.status]}` : ""}</p>
            </div>
            <Button size="sm" variant="outline" className="h-9 rounded-xl bg-card xl:hidden" onClick={() => setTasksOpen(true)} data-testid="open-tasks"><ListChecks className="mr-1.5 h-4 w-4" />Tasks{active ? " ·1" : ""}</Button>
            {canCall && (
              <Button size="sm" className={cn("h-9 border-transparent text-white", id.accent.bg)} onClick={() => setCallOpen(true)} aria-label={`Talk to ${id.name}: a voice call`} title={`Talk to ${id.name} in ${id.name}'s voice`} data-testid="chat-call">
                <AudioLines className="h-4 w-4 sm:mr-1.5" /><span className="hidden sm:inline">Talk</span>
              </Button>
            )}
            {!AI_TEAM_TRIMMED && <SoundSwitch compact />}
            {!AI_TEAM_TRIMMED && <Button size="sm" variant="outline" className="hidden h-9 sm:inline-flex" onClick={() => setHuddle(true)} data-testid="chat-start-huddle"><MessagesSquare className="mr-1.5 h-4 w-4" />Huddle</Button>}
            <Button size="sm" className={cn("hidden h-9 rounded-xl border-transparent text-white shadow-sm sm:inline-flex", id.accent.bg)} onClick={() => setDialog(true)} data-testid="chat-start-task"><Play className="mr-1.5 h-3.5 w-3.5" />{bot === "zee" ? "Brief me" : "Start a task"}</Button>
          </header>
          <div className="relative flex min-h-0 flex-1 flex-col">
            {empty ? (
              <div className="flex flex-1 flex-col items-center justify-start gap-5 overflow-y-auto px-5 py-10 text-center sm:justify-center sm:px-6" data-testid="chat-empty">
                {/* A soft halo in the helper's colour behind the mascot. */}
                <span className="relative flex items-center justify-center">
                  <span aria-hidden className={cn("absolute h-44 w-44 rounded-full opacity-80 blur-2xl", id.accent.soft)} />
                  <span aria-hidden className={cn("absolute h-36 w-36 rounded-full ring-1 ring-black/5", id.accent.soft)} />
                  <span className="relative"><Mascot bot={bot} size={120} label={`${id.name}, ${id.role}`} eager /></span>
                </span>
                <div className="max-w-md space-y-1.5">
                  <p className="text-xl font-extrabold tracking-tight">Hi, I'm {id.name} {id.emoji}</p>
                  <p className={cn("text-sm font-semibold", id.accent.fg)}>Your {id.role.toLowerCase()}</p>
                  <p className="text-sm text-muted-foreground">{id.pitch}</p>
                  {bot === "mika" && <p className="text-xs text-muted-foreground">{MIKA_SEND_NOTE}</p>}
                </div>
                <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-3">
                  {id.suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => void agent.send(s)} className="group flex items-center gap-3 rounded-2xl border bg-card p-3.5 text-left text-sm shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 sm:flex-col sm:items-start sm:gap-2" data-testid="chat-suggestion">
                      <Sparkles className={cn("h-4 w-4 shrink-0", id.accent.fg)} aria-hidden />
                      <span className="flex-1 leading-snug">{s}</span>
                      <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-semibold", id.accent.fg)}><span className="hidden sm:inline">Ask {id.name}</span><ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <Thread messages={agent.messages} approvals={agent.approvals} running={agent.running} steps={agent.steps} live={agent.live} assistant={assistant}
                onEditLast={(t) => setSeed((x) => ({ text: t, n: x.n + 1 }))}
                onStop={agent.stop} onRetry={agent.retry} onApprove={(a, t) => void agent.approve(a, t)} onDecline={(a, t) => void agent.reject(a, t)}
                voice={bot} onRegenerate={regenerate} onSpeakingChange={setReading} />
            )}
          </div>
          <div className="border-t px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 sm:px-4">
            {/* A background task keeps going after the chat answers: its real status, where the side panel isn't shown. */}
            {active && (
              <button type="button" onClick={() => setRunId(active.id)} className="mb-2 flex w-full items-center gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-left text-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 xl:hidden" data-testid="chat-active-task">
                <StatusPill run={active} />
                <span className="min-w-0 flex-1 truncate"><span className="font-medium">{active.taskLabel}</span>{active.request ? <span className="text-muted-foreground"> · {active.request}</span> : null}</span>
                <span className="shrink-0 font-semibold text-foreground/80">View</span>
              </button>
            )}
            <Composer onSend={(t, accepted) => agent.send(t, accepted)} onStop={agent.stop} running={agent.running} placeholder={CHAT_PLACEHOLDER[bot]} label={`Message ${id.name}`} draftFor={`league-${bot}`} seed={seed} voiceLang={locale}
              onVoiceMode={canCall ? () => setCallOpen(true) : undefined} voiceModeLabel={`Talk to ${id.name}`} />
          </div>
        </section>

        {/* Tasks beside the chat on wide screens */}
        <aside className="hidden min-h-0 overflow-y-auto border-l p-4 xl:block" aria-label={`${id.name}'s tasks`}>{tasksPanel}</aside>
      </div>

      <Sheet open={tasksOpen} onOpenChange={setTasksOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-2xl">
          <SheetHeader><SheetTitle>{id.name}'s tasks</SheetTitle></SheetHeader>
          <div className="pt-3">{tasksPanel}</div>
        </SheetContent>
      </Sheet>
      {callOpen && <VoiceCall agent={agent} lang={locale} onClose={() => setCallOpen(false)} who={{ bot, name: id.name, greeting: CALL_GREETING[bot] }} />}
      {dialog && <TaskDialog bot={bot} open={dialog} onOpenChange={setDialog} onStarted={(r: RunView) => setRunId(r.id)} />}
      {huddle && <TaskDialog bot={bot} huddle open={huddle} onOpenChange={setHuddle} onStarted={(r: RunView) => setRunId(r.id)} />}
      <RunSheet id={runId} onClose={() => setRunId(null)} />
    </div>
  );
}
