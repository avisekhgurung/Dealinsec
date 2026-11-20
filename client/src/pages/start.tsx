/**
 * The first run (/start), where a new workspace lands after onboarding: the first real result before anything else
 * is asked of the person.
 *
 *   1 What you sell   service, who you want, where — saved as the ideal client (it gates drafting and fit)
 *   2 First search    three ready-made searches from those answers, editable in one box; run at once
 *   3 First leads     live progress in plain steps, then the best leads with grade, reason and a Write message button
 *   4 Send it         optional: connect your own email (app password), with "Skip" just as visible
 *
 * Nothing is sent from here. The message is written and sent (or copied) on the lead's own page, as everywhere else.
 * Rules and copy that are worth testing live in shared/first-run.ts.
 */
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { ArrowRight, Check, Circle, ExternalLink, Loader2, Mail, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { WriteMessageButton } from "@/components/outbound/write-message-button";
import { EmailSendingCard } from "@/components/settings/email-sending-card";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { useGmailStatus } from "@/lib/gmail";
import { IDEAL_CLIENT_URL, leadCall, leadError, refreshProfile, type IdealClientResponse } from "@/lib/leads";
import { ICP_URL, OUTBOUND_RUNS_URL, runUrl, RUN_ERROR, type ParsedIcp, type ProspectCard, type RunView } from "@/lib/outbound";
import { cn } from "@/lib/utils";
import { FIRST_RUN_EXAMPLES, FIRST_RUN_PROGRESS, answersComplete, bestFirst, cardGrade, firstSearches, idealClientFrom, progressState, type FirstRunAnswers } from "@shared/first-run";
import { GRADE_LABEL, type Grade } from "@shared/prospect-grade";

type Step = "offer" | "pick" | "results";
const RUN_KEY = "dis_first_run";

const GRADE_TONE: Record<Grade, string> = {
  A: "bg-emerald-600 text-white border-emerald-600",
  B: "border-sky-400 text-sky-700 dark:text-sky-300",
  C: "border-amber-400 text-amber-700 dark:text-amber-300",
  X: "border-border text-muted-foreground",
};

function StepDots({ step }: { step: Step }) {
  const all: { key: Step; label: string }[] = [{ key: "offer", label: "What you sell" }, { key: "pick", label: "First search" }, { key: "results", label: "Your first leads" }];
  const at = all.findIndex((s) => s.key === step);
  return (
    <ol className="mb-6 flex items-center justify-center gap-2 text-xs" aria-label="Steps">
      {all.map((s, i) => (
        <li key={s.key} className={cn("flex items-center gap-1.5", i === at ? "font-semibold text-foreground" : "text-muted-foreground")} aria-current={i === at ? "step" : undefined}>
          <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border text-[10px]", i < at ? "border-emerald-500 bg-emerald-500 text-white" : i === at ? "border-emerald-500 text-emerald-600" : "")}>{i < at ? <Check className="h-3 w-3" /> : i + 1}</span>
          <span className="hidden sm:inline">{s.label}</span>
          {i < all.length - 1 && <span className="mx-1 h-px w-6 bg-border" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

export default function StartPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const saved = useQuery<IdealClientResponse>({ queryKey: [IDEAL_CLIENT_URL], retry: false });
  const [step, setStep] = useState<Step>(() => {
    try { return localStorage.getItem(RUN_KEY) ? "results" : "offer"; } catch { return "offer"; }
  });
  const [runId, setRunId] = useState<string | null>(() => { try { return localStorage.getItem(RUN_KEY); } catch { return null; } });
  const [a, setA] = useState<FirstRunAnswers>({ service: "", clients: "", where: "" });
  const [picked, setPicked] = useState(0);
  const [request, setRequest] = useState("");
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

  const searches = useMemo(() => firstSearches(a), [a]);
  useEffect(() => { setRequest(searches[picked]?.request ?? ""); }, [searches, picked]);

  const saveOffer = useMutation({
    mutationFn: () => leadCall("PUT", IDEAL_CLIENT_URL, idealClientFrom(a, saved.data?.isSet ? saved.data.profile : null)),
    onSuccess: () => { refreshProfile(); trackEvent("first_run_offer_saved"); setStep("pick"); },
    onError: (e) => {
      // Saving exactly what is already saved isn't a failure.
      if (leadError(e, "").includes("already how")) { setStep("pick"); return; }
      toast({ title: "Couldn't save that", description: leadError(e), variant: "destructive" });
    },
  });

  const start = useMutation({
    mutationFn: async () => {
      const parsed = await leadCall<ParsedIcp>("POST", ICP_URL, { request: request.trim() });
      return leadCall<{ run: RunView }>("POST", OUTBOUND_RUNS_URL, { request: request.trim(), icp: parsed.icp, searches: parsed.searches });
    },
    onSuccess: (r) => {
      setRunId(r.run.id);
      try { localStorage.setItem(RUN_KEY, r.run.id); } catch { /* the run still shows in Client Radar */ }
      trackEvent("first_run_search_started");
      setStep("results");
    },
    onError: (e) => toast({ title: "The search didn't start", description: leadError(e), variant: "destructive" }),
  });

  const run = useQuery<{ run: RunView; prospects: ProspectCard[] }>({
    queryKey: [runId ? runUrl(runId) : "none"], enabled: step === "results" && !!runId, retry: 1,
    refetchInterval: (q) => (q.state.data?.run.status === "running" ? 3000 : false),
  });
  const r = run.data?.run;
  const running = !r || r.status === "running";
  const best = useMemo(() => bestFirst(run.data?.prospects ?? []), [run.data]);
  const top = best.slice(0, 5);
  const states: ("done" | "current" | "todo")[] = r ? progressState(r.stage, r.status) : FIRST_RUN_PROGRESS.map((_, i) => (i === 0 ? "current" : "todo"));
  const email = useGmailStatus();
  const emailConnected = email.data?.connection?.provider === "smtp" && email.data.connection.status === "active";
  useEffect(() => { if (r && r.status !== "running") trackEvent("first_run_search_finished", { found: best.length }); }, [r?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { try { localStorage.removeItem(RUN_KEY); } catch { /* fine */ } setRunId(null); setStep("pick"); };
  const finish = () => { try { localStorage.removeItem(RUN_KEY); } catch { /* fine */ } navigate("/outbound?view=prospects"); };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <DealinsecLogo size="md" withText />
          <Link href="/outbound" className="text-xs text-muted-foreground hover:text-foreground" data-testid="start-skip">Skip to Client Radar</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <StepDots step={step} />

        {step === "offer" && (
          <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8" data-testid="start-offer">
            <h1 className="text-2xl font-bold tracking-tight">Let's find your first clients</h1>
            <p className="mt-1 text-sm text-muted-foreground">Three short answers. DealInSec uses them to search, and to check that every company it finds fits.</p>
            <div className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="start-service">What do you sell?</Label>
                <Input id="start-service" value={a.service} onChange={(e) => setA({ ...a, service: e.target.value })} placeholder="e.g. Websites, SEO, social media, bookkeeping" maxLength={80} className="h-11" data-testid="start-service" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="start-clients">Who do you want as clients?</Label>
                <Input id="start-clients" value={a.clients} onChange={(e) => setA({ ...a, clients: e.target.value })} placeholder="e.g. Dental clinics, restaurants, D2C brands" maxLength={80} className="h-11" data-testid="start-clients" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="start-where">Where?</Label>
                <Input id="start-where" value={a.where} onChange={(e) => setA({ ...a, where: e.target.value })} placeholder="A city or a country, e.g. Pune, India, the US" maxLength={80} className="h-11" data-testid="start-where" />
              </div>
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">Or start from an example:</p>
                <div className="flex flex-wrap gap-2">
                  {FIRST_RUN_EXAMPLES.map((x) => (
                    <button key={x.service} type="button" onClick={() => setA(x)} className="rounded-full border px-3 py-1 text-xs hover:border-emerald-500 hover:bg-emerald-500/5">
                      {x.service} for {x.clients.toLowerCase()} in {x.where}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <Button className="gradient-btn mt-6 h-11 w-full text-white" disabled={!answersComplete(a) || saveOffer.isPending} onClick={() => saveOffer.mutate()} data-testid="start-offer-next">
              {saveOffer.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Next: pick your first search<ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </section>
        )}

        {step === "pick" && (
          <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8" data-testid="start-pick">
            <h1 className="text-2xl font-bold tracking-tight">Pick your first search</h1>
            <p className="mt-1 text-sm text-muted-foreground">Change any word you like. DealInSec searches the web, reads each company's own website and keeps the ones that fit.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="First search">
              {searches.map((s, i) => (
                <button key={s.key} type="button" role="radio" aria-checked={picked === i} onClick={() => setPicked(i)}
                  className={cn("rounded-xl border p-3 text-left text-sm transition-colors", picked === i ? "border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500/60" : "hover:border-emerald-500/40")} data-testid={`start-search-${s.key}`}>
                  <span className="block font-semibold">{s.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{s.request}</span>
                </button>
              ))}
            </div>
            <Label htmlFor="start-request" className="mt-5 block">Your search</Label>
            <Textarea id="start-request" rows={3} value={request} onChange={(e) => setRequest(e.target.value)} maxLength={300} className="mt-1.5" data-testid="start-request" />
            <p className="mt-2 text-xs text-muted-foreground">It takes a few minutes: each company's website is read, not guessed. You can leave this page; the search keeps running.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => setStep("offer")} disabled={start.isPending}>Back</Button>
              <Button className="gradient-btn h-11 flex-1 text-white" disabled={request.trim().length < 8 || start.isPending} onClick={() => start.mutate()} data-testid="start-run">
                {start.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}Find my first leads
              </Button>
            </div>
          </section>
        )}

        {step === "results" && (
          <section className="space-y-4" data-testid="start-results">
            <div className="rounded-2xl border bg-card p-6 shadow-sm">
              <h1 className="text-2xl font-bold tracking-tight">{running ? "Finding your first leads…" : best.length ? `${best.length} ${best.length === 1 ? "lead" : "leads"} found` : "No leads this time"}</h1>
              {r && <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>}
              <ol className="mt-4 space-y-2" data-testid="start-progress">
                {FIRST_RUN_PROGRESS.map((p, i) => (
                  <li key={p.stage} className={cn("flex items-center gap-2 text-sm", states[i] === "todo" && "text-muted-foreground")}>
                    {states[i] === "done" ? <Check className="h-4 w-4 text-emerald-600" /> : states[i] === "current" ? <Loader2 className="h-4 w-4 animate-spin text-emerald-600" /> : <Circle className="h-4 w-4" />}
                    {p.label}
                  </li>
                ))}
              </ol>
              {r?.errorCode && RUN_ERROR[r.errorCode] && <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">{RUN_ERROR[r.errorCode]}</p>}
              {run.isError && <p className="mt-3 text-sm text-destructive">This search couldn't be loaded. <button className="underline" onClick={again}>Start another</button></p>}
            </div>

            {top.length > 0 && (
              <ul className="space-y-3" data-testid="start-leads">
                {top.map((c, i) => {
                  const g = cardGrade(c);
                  const person = c.decisionMaker ?? c.contactPerson ?? null;
                  return (
                    <li key={c.id} className={cn("rounded-2xl border bg-card p-4 shadow-sm", i === 0 && "ring-1 ring-emerald-500/50")} data-testid={`start-lead-${c.id}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-semibold">
                            <span className={cn("rounded-md border px-1.5 text-[11px] font-bold", GRADE_TONE[g.grade])} title={`${GRADE_LABEL[g.grade]} — ${g.reason}`}>{g.grade}</span>
                            <span className="truncate">{c.name}</span>
                          </p>
                          <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:underline">{c.domain}<ExternalLink className="h-3 w-3" /></a>
                        </div>
                        <WriteMessageButton prospectId={c.id} leadId={c.leadId} testId={`start-write-${c.id}`} />
                      </div>
                      {c.fit?.headline && <p className="mt-2 text-sm"><span className="font-medium">Why they fit: </span>{c.fit.headline}</p>}
                      {c.whyNow && <p className="mt-1 text-sm"><span className="font-medium">Reason to reach out: </span>{c.whyNow.value}{c.whyNow.url && <a href={c.whyNow.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-1 text-xs text-emerald-700 underline dark:text-emerald-300">source</a>}</p>}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {person ? `Contact: ${person.value}` : c.contact && c.contact !== "none" ? "A way to contact them was found" : "No contact found yet"} · {g.reason}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}

            {!running && top.length > 0 && !emailConnected && !skippedEmail && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5" data-testid="start-email-offer">
                <p className="flex items-center gap-2 font-semibold"><Mail className="h-4 w-4 text-emerald-600" />Want to send your message from DealInSec?</p>
                <p className="mt-1 text-sm text-muted-foreground">Connect your own Gmail, Zoho or business email with an app password (about 2 minutes). DealInSec sends only the message you approve, one at a time, and never reads your inbox. Or skip it: you can always copy the message or open it in Gmail or WhatsApp.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Button onClick={() => setEmailOpen(true)} data-testid="start-email-connect"><Mail className="mr-1.5 h-4 w-4" />Connect my email</Button>
                  <Button variant="outline" onClick={() => setSkippedEmail(true)} data-testid="start-email-skip">Skip for now</Button>
                </div>
              </div>
            )}

            {!running && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-4">
                <p className="text-sm">
                  {top.length ? <><Sparkles className="mr-1 inline h-4 w-4 text-emerald-600" />Next: press <b>Write message</b> on your best lead, read it, then {emailConnected ? "send it from your email" : "copy it or open it in Gmail or WhatsApp"}.</> : "Try a wider place or a different kind of client."}
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={again} data-testid="start-again">New search</Button>
                  <Button variant="outline" onClick={finish} data-testid="start-finish">See all in Client Radar</Button>
                </div>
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
