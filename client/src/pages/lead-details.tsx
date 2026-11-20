/**
 * One lead: who it is and where it came from, the stage it is in (a lifecycle
 * picture plus the moves the server allows from here), the next best action,
 * the next-step tickets, the evidence behind what we believe about the company,
 * and the timeline. "Create deal" is the closing step: it creates the deal
 * through the same service as the Deals page and marks the lead Won.
 */
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { AlertTriangle, ArrowLeft, ArrowRight, RotateCcw, Trash2, Check, CircleHelp, ExternalLink, Handshake, Lightbulb, Pencil, Sparkles, Building2, ShieldOff, ListPlus, CalendarClock, FilePlus2, StickyNote } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { DetailSkeleton, DetailUnavailable } from "@/components/document/detail-states";
import { FitCard } from "@/components/leads/fit-card";
import { SalesCard } from "@/components/leads/sales-card";
import { LeadFormDialog } from "@/components/leads/lead-form-dialog";
import { SourceChip } from "@/components/leads/source-chip";
import { LeadSocialCard } from "@/components/leads/social-contact-paths";
import { StageBadge } from "@/components/leads/stage-badge";
import { StageProgress } from "@/components/leads/stage-progress";
import { BAR as STAGE_TINT } from "@/components/leads/pipeline-summary";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/confirm-dialog";
import { useAuth } from "@/hooks/useAuth";
import { useMoney } from "@/hooks/use-locale";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { formatMoney } from "@/lib/format";
import { useCalmMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { dateLabel, detailUrl, isOverdue, leadCall, leadError, nextActionUrl, refreshLeads, stageLabel, type LeadDetailView, type LeadStatus } from "@/lib/leads";
import { httpErrorKind } from "@shared/http-error-kind";
import { CLAIM_STATUS_HINT, CLAIM_STATUS_LABEL, claimProvenance, leadSource, lostFromEvents } from "@shared/lead-view";
import type { ActionKey, NextAction } from "@shared/next-action";
import { memberCan } from "@shared/permissions";
import { CLAIM_STATUSES, TICKET_KINDS } from "@shared/leads";
import { DEAL_SUITE_HIDDEN, OUTREACH_SUITE_HIDDEN } from "@shared/flags";
import { ACTIVITY_LABEL as EVENT_LABEL, activityActor, activityDetail, activityThreadId, conversationHref } from "@shared/activity-text";

const CLAIM_STYLE: Record<string, string> = {
  confirmed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  inferred: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  conflicting: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  unknown: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
const CLAIM_ICON: Record<string, typeof Check> = { confirmed: Check, inferred: Sparkles, conflicting: AlertTriangle, unknown: CircleHelp };
const safeHref = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : undefined);

/**
 * Where the next best action is done on this page, so the top card can take the person there. Only a pointer:
 * the action itself is still the existing control (the outreach panel, research, the edit form, the deal dialog).
 */
const ACTION_TARGET: Partial<Record<ActionKey, { label: string; to: "outreach" | "research" | "edit" }>> = {
  send_message: { label: "Open the message", to: "outreach" },
  review_draft: { label: "Review the draft", to: "outreach" },
  draft_outreach: { label: "Write the message", to: "outreach" },
  research: { label: "Go to research", to: "research" },
  find_contact: { label: "Add a contact", to: "edit" },
};

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-muted/40 px-3.5 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="break-words text-sm font-medium">{children}</p>
    </div>
  );
}

export default function LeadDetailsPage() {
  const [, params] = useRoute("/leads/:id");
  const id = params?.id ?? "";
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { locale, input } = useMoney();
  const { toast } = useToast();
  const confirm = useConfirm();
  const calm = useCalmMotion();
  const canEdit = memberCan(user as any, "leads.manage");

  const { data, isLoading, error, isError, refetch, isFetching } = useQuery<LeadDetailView>({ queryKey: [detailUrl(id)], enabled: !!id });
  const lead = data?.lead;
  const open = !!lead && !lead.archivedAt && lead.status !== "won" && lead.status !== "lost";
  // The same next best action the sales card reads (same query, fetched once); absent where the sales agent isn't set up.
  const next = useQuery<{ next: NextAction }>({ queryKey: [nextActionUrl(id)], retry: false, enabled: !!lead });
  const [tab, setTab] = useState("overview");

  const [editOpen, setEditOpen] = useState(false);
  const [lostFor, setLostFor] = useState(false);
  const [lostReason, setLostReason] = useState("");
  const [dealOpen, setDealOpen] = useState(false);
  const [dealAmount, setDealAmount] = useState("");
  const [dealTitle, setDealTitle] = useState("");
  const [dealError, setDealError] = useState<string | null>(null);
  // "Review and create deal" from the inbox lands here with ?createDeal=1: the same form, opened for review (never created for you).
  const search = useSearch();
  const askedForDeal = new URLSearchParams(search).get("createDeal") === "1";
  const [dealAsked, setDealAsked] = useState(false);
  useEffect(() => {
    if (askedForDeal && !dealAsked && data?.canConvert) { setDealAsked(true); setDealError(null); setDealOpen(true); }
  }, [askedForDeal, dealAsked, data?.canConvert]);
  const [note, setNote] = useState("");
  const [ticket, setTicket] = useState({ title: "", kind: "other", dueAt: "" });
  const [claim, setClaim] = useState({ field: "", value: "", status: "inferred", evidenceUrl: "", evidenceSnippet: "" });
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => { setDealAmount(lead?.estValueMinor ? input(lead.estValueMinor) : ""); }, [lead?.id, lead?.estValueMinor]);

  const done = (title: string) => { refreshLeads(); toast({ title }); };
  const fail = (e: unknown) => toast({ title: "Couldn't save that change", description: leadError(e), variant: "destructive" });

  const move = useMutation({
    mutationFn: (v: { status: LeadStatus; lostReason?: string }) => leadCall("POST", `/api/leads/${id}/move`, v),
    onSuccess: (_r, v) => { trackEvent("lead_stage_changed", { to_stage: v.status }); setLostFor(false); setLostReason(""); done(`Lead moved to ${stageLabel(v.status)}`); },
    onError: fail,
  });
  const addNote = useMutation({ mutationFn: () => leadCall("POST", `/api/leads/${id}/notes`, { text: note }), onSuccess: () => { setNote(""); done("Note added"); }, onError: fail });
  const addTicket = useMutation({
    mutationFn: () => leadCall("POST", `/api/leads/${id}/tickets`, { title: ticket.title, kind: ticket.kind, ...(ticket.dueAt ? { dueAt: ticket.dueAt } : {}) }),
    onSuccess: () => { setTicket({ title: "", kind: "other", dueAt: "" }); done("Next step added"); }, onError: fail,
  });
  const closeTicket = useMutation({
    mutationFn: (v: { tid: number; status: "done" | "cancelled" }) => leadCall("PATCH", `/api/leads/${id}/tickets/${v.tid}`, { status: v.status }),
    onSuccess: (_r, v) => { if (v.status === "done") trackEvent("lead_ticket_done"); done(v.status === "done" ? "Step marked done" : "Step cancelled"); }, onError: fail,
  });
  const addClaim = useMutation({
    mutationFn: () => leadCall("POST", `/api/leads/${id}/claims`, {
      field: claim.field, value: claim.value, status: claim.status,
      ...(claim.evidenceUrl.trim() ? { evidenceUrl: claim.evidenceUrl.trim() } : {}), ...(claim.evidenceSnippet.trim() ? { evidenceSnippet: claim.evidenceSnippet.trim() } : {}),
    }),
    onSuccess: () => { setClaim({ field: "", value: "", status: "inferred", evidenceUrl: "", evidenceSnippet: "" }); setClaimError(null); done("Fact recorded"); },
    onError: (e) => setClaimError(leadError(e, "Couldn't record that fact.")),
  });
  // Do not contact: the server discards every unsent message to this lead when it is switched on (their approvals can't be used again).
  const contactPermission = useMutation({
    mutationFn: (on: boolean) => leadCall<{ discarded?: number }>("PATCH", `/api/leads/${id}`, { doNotContact: on }),
    onSuccess: (r, on) => {
      refreshLeads();
      toast(on
        ? { title: "Marked do not contact", description: r?.discarded ? `${r.discarded} unsent message${r.discarded === 1 ? " was" : "s were"} discarded. Nothing can be approved, opened or recorded as sent to this lead.` : "Nothing can be drafted, approved, opened or recorded as sent to this lead." }
        : { title: "Contact allowed again", description: "Messages discarded earlier stay discarded. Write and approve a new one if you need to." });
    },
    onError: (e) => { refreshLeads(); fail(e); },
  });
  // "Delete" is the archive: the row and its history stay, and the Deleted view can restore it.
  const archive = useMutation({ mutationFn: () => leadCall("POST", `/api/leads/${id}/archive`), onSuccess: () => { refreshLeads(); toast({ title: "Lead deleted", description: "It's out of your pipeline. Find it under Deleted in Leads to restore it." }); setLocation("/leads"); }, onError: fail });
  const restore = useMutation({ mutationFn: () => leadCall("POST", `/api/leads/${id}/restore`), onSuccess: () => { refreshLeads(); toast({ title: "Lead restored" }); }, onError: fail });
  const convert = useMutation({
    mutationFn: () => {
      const amount = Number(dealAmount.replace(/,/g, ""));
      return leadCall<{ dealId: number; route: string }>("POST", `/api/leads/${id}/convert`, { ...(amount > 0 ? { dealAmount: amount } : {}), ...(dealTitle.trim() ? { dealTitle: dealTitle.trim() } : {}) });
    },
    // With the deal suite hidden (shared/flags.ts), the win is still recorded through the same service
    // (the funnel's "won" and revenue read from deals), but the person never lands in the hidden suite.
    onSuccess: (r) => {
      trackEvent("lead_converted"); refreshLeads(); setDealOpen(false);
      if (DEAL_SUITE_HIDDEN) { toast({ title: "Marked as won", description: "The win and its value now count in your results." }); return; }
      // Edit-deal first, not the deal page: the converted deal is a skeleton (today/+30 days, one generic
      // deliverable), and a quotation made from it unreviewed shows the client placeholder dates.
      toast({ title: "Deal created", description: "Check its dates and deliverables — they started as placeholders — then prepare the quotation." }); setLocation(`/deals/${r.dealId}/edit`);
    },
    onError: (e) => setDealError(leadError(e, DEAL_SUITE_HIDDEN ? "Couldn't mark this as won. Please try again." : "Couldn't create the deal. Please try again.")),
  });

  const backBar = (
    <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
      <div className="px-4 py-3 lg:mx-auto lg:max-w-4xl lg:px-8 lg:py-4">
        <Link href="/leads" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Leads</Link>
      </div>
    </header>
  );
  if (isLoading || (!!id && !data && !isError)) {
    return (
      <div className="min-h-screen bg-background pb-24 lg:pb-12">
        {backBar}
        <main className="px-4 py-5 lg:mx-auto lg:max-w-4xl lg:px-8 lg:py-6">
          <DetailSkeleton what="lead" railBlocks={0} mainBlocks={2} />
        </main>
        <BottomNav />
      </div>
    );
  }
  if (!data || !lead) {
    return (
      <div className="min-h-screen bg-background pb-24 lg:pb-12">
        {backBar}
        <main className="px-4 py-5 lg:mx-auto lg:max-w-3xl lg:px-8 lg:py-6">
          <DetailUnavailable
            // No error and no row is the server saying "nothing here"; a lead in another workspace answers 404 too.
            kind={isError ? httpErrorKind(error) : "not_found"}
            what="lead"
            backHref="/leads"
            backLabel="Back to leads"
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        </main>
        <BottomNav />
      </div>
    );
  }

  const openTickets = data.tickets.filter((t) => t.status === "open");
  // The open step due soonest (one with no date comes after every dated one): what the key-facts strip shows.
  const nextStep = [...openTickets].sort((a, b) => (a.dueAt ? new Date(a.dueAt as any).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt as any).getTime() : Infinity))[0] ?? null;
  const closedTickets = data.tickets.filter((t) => t.status !== "open");
  const value = lead.estValueMinor && lead.currency ? formatMoney(lead.estValueMinor, lead.currency, locale) : null;
  const mine = !!user && lead.ownerUserId === (user as any).id;
  const source = leadSource(lead.source, { mine });
  const nextAction = next.data?.next ?? null;
  const target = nextAction && canEdit && !lead.archivedAt ? ACTION_TARGET[nextAction.action] : undefined;
  /** Take the person to where the next best action is done; the controls there do the work. */
  const goTo = (to: "outreach" | "research" | "edit") => {
    if (to === "edit") { setEditOpen(true); return; }
    // Messages are written in the Outreach Studio (the "Write outreach" button), not on this page.
    if (to === "outreach") { setLocation(`/leads/${id}/outreach`); return; }
    setTab("overview");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-testid="${to}-panel"]`)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    }));
  };

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="px-4 py-3 lg:mx-auto lg:max-w-4xl lg:px-8 lg:py-4">
          <Link href="/leads" className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Leads</Link>
          {/* On a phone the actions go under the name, so a long company name keeps the full width. */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              {/* The company's initial in its stage's colour, as on the Leads list. */}
              <span aria-hidden className={cn("mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-md", lead.status === "lost" ? "bg-neutral-400 dark:bg-neutral-600" : STAGE_TINT[lead.status as LeadStatus] ?? "bg-slate-400")}>{(lead.companyName.trim()[0] ?? "?").toUpperCase()}</span>
              <div className="min-w-0">
              <h1 className="break-words text-xl font-bold tracking-tight lg:text-2xl" data-testid="lead-title">{lead.companyName}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <StageBadge status={lead.status} />
                <SourceChip source={lead.source} mine={mine} />
                {lead.archivedAt && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground" data-testid="lead-deleted">Deleted</span>}
                {lead.doNotContact && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">Do not contact</span>}
              </div>
              {/* The lead's own source and the day it was added: nothing here is inferred. */}
              <p className="mt-1 text-xs text-muted-foreground" data-testid="lead-origin">{source.origin} on {dateLabel(lead.createdAt, locale)}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
              {!lead.archivedAt && !lead.doNotContact && (
                <Button size="sm" asChild className="gradient-btn dis-cta-shine relative overflow-hidden text-white shadow-md shadow-emerald-600/20" data-testid="button-write-outreach"><Link href={`/leads/${lead.id}/outreach`}><Sparkles className="mr-1.5 h-3.5 w-3.5" />{OUTREACH_SUITE_HIDDEN ? "Write message" : "Write outreach"}</Link></Button>
              )}
              {canEdit && !lead.archivedAt && (
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} data-testid="button-edit-lead"><Pencil className="mr-1.5 h-3.5 w-3.5" />Edit</Button>
              )}
              {canEdit && lead.archivedAt && (
                <Button variant="outline" size="sm" onClick={() => restore.mutate()} disabled={restore.isPending} data-testid="button-restore-lead"><RotateCcw className="mr-1.5 h-3.5 w-3.5" />Restore</Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="animate-fade-in space-y-4 px-4 py-5 lg:mx-auto lg:max-w-4xl lg:px-8 lg:py-6">
        {/* The four things to know at a glance, all from the lead's own record. */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="lead-kpis">
          {([
            ["Estimated value", value ?? "Not set", value ? "text-primary" : "text-muted-foreground"],
            ["Stage", stageLabel(lead.status), "text-foreground"],
            ["Next step", nextStep ? nextStep.title : "None yet", nextStep && isOverdue(nextStep.dueAt as any) ? "text-rose-600 dark:text-rose-400" : nextStep ? "text-foreground" : "text-muted-foreground",
              nextStep?.dueAt ? `${isOverdue(nextStep.dueAt as any) ? "Overdue · " : "Due "}${dateLabel(nextStep.dueAt as any, locale)}` : null],
            ["Contact", lead.contactName || "Not found yet", lead.contactName ? "text-foreground" : "text-muted-foreground", lead.contactRole || null],
          ] as [string, string, string, string | null | undefined][]).map(([label, text, tone, sub]) => (
            <div key={label} className="min-w-0 rounded-2xl border bg-card px-3.5 py-2.5 shadow-sm">
              <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
              <p className={cn("truncate text-sm font-bold", tone)} title={text}>{text}</p>
              {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
            </div>
          ))}
        </div>

        {lead.convertedDealId && (
          <Card className="border-emerald-300/60 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/20">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-sm font-medium">{DEAL_SUITE_HIDDEN ? "This lead was won." : "This lead was won and turned into a deal."}</p>
              {!DEAL_SUITE_HIDDEN && <Button asChild size="sm" variant="outline"><Link href={`/deals/${lead.convertedDealId}`}>Open the deal</Link></Button>}
            </CardContent>
          </Card>
        )}

        {/* Where it is and what to do next. The stage only changes through the moves below, which the server allows. */}
        <Card className="overflow-hidden rounded-3xl border bg-card shadow-sm" data-testid="lead-summary">
          <CardContent className="space-y-4 p-4">
            {nextAction && (
              <div className="flex flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-emerald-500/[0.03] to-transparent p-3.5 sm:flex-row sm:items-start" data-testid="next-action">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/30" aria-hidden><Lightbulb className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Next best action</p>
                    <p className="text-sm font-semibold" data-testid="next-action-label">{nextAction.label}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground" data-testid="next-action-reason">{nextAction.reason}</p>
                  </div>
                </div>
                {target && (
                  <Button size="sm" className="gradient-btn self-start text-white shadow-sm sm:shrink-0" onClick={() => goTo(target.to)} data-testid="next-action-go">
                    {target.label}<ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden />
                  </Button>
                )}
              </div>
            )}
            <div className={cn(nextAction && "border-t border-border/60 pt-4")}>
              <StageProgress status={lead.status} lostFrom={lead.status === "lost" ? lostFromEvents(data.events) : null} />
            </div>
            {canEdit && open && (
              <div className="space-y-3 border-t border-border/60 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Move to</span>
                  {data.moves.filter((m) => m !== "lost").map((m) => (
                    <Button key={m} size="sm" variant="outline" disabled={move.isPending} onClick={() => move.mutate({ status: m })} data-testid={`move-${m}`}>{stageLabel(m)}</Button>
                  ))}
                  {data.moves.includes("lost") && <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => setLostFor(true)} data-testid="move-lost">Mark lost</Button>}
                </div>
                {data.canConvert && (
                  <Button className="gradient-btn w-full text-white sm:w-auto" onClick={() => { setDealError(null); setDealOpen(true); }} data-testid="button-create-deal">
                    <Handshake className="mr-1.5 h-4 w-4" />{DEAL_SUITE_HIDDEN ? "Mark won" : "Mark won and create deal"}
                  </Button>
                )}
              </div>
            )}
            {canEdit && lead.status === "lost" && !lead.archivedAt && data.moves.includes("new") && (
              <div className="border-t border-border/60 pt-4">
                <Button variant="outline" size="sm" onClick={() => move.mutate({ status: "new" })} data-testid="move-reopen">Reopen this lead</Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid h-11 w-full grid-cols-4 rounded-2xl bg-muted/70 p-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="tickets" data-testid="tab-tickets">Steps{openTickets.length ? ` (${openTickets.length})` : ""}</TabsTrigger>
            <TabsTrigger value="evidence" data-testid="tab-evidence">Facts{data.claims.length ? ` (${data.claims.length})` : ""}</TabsTrigger>
            <TabsTrigger value="timeline" data-testid="tab-timeline">Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4 space-y-3">
            <SalesCard leadId={lead.id} hasWebsite={!!lead.website} showNextAction={false} />
            <FitCard leadId={lead.id} />
            <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="grid gap-2.5 p-5 sm:grid-cols-2">
              <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight sm:col-span-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><Building2 className="h-4 w-4" /></span>Company details</p>
              <Fact label="Website">{lead.website ? <a className="inline-flex items-center gap-1 text-primary hover:underline" href={safeHref(lead.website) ?? `https://${lead.website}`} target="_blank" rel="noopener noreferrer">{lead.website}<ExternalLink className="h-3 w-3" /></a> : "—"}</Fact>
              <Fact label="Estimated value">{value ?? "—"}</Fact>
              <Fact label="Industry">{lead.industry || "—"}</Fact>
              <Fact label="Location">{lead.location || "—"}</Fact>
              <Fact label="Size">{lead.sizeHint || "—"}</Fact>
              <Fact label="Source">{source.label}</Fact>
              <Fact label="Contact">{[lead.contactName, lead.contactRole].filter(Boolean).join(", ") || "—"}</Fact>
              {/* No one-click email link to a lead marked do-not-contact. */}
              <Fact label="Contact email">{lead.contactEmail ? (lead.doNotContact ? <span>{lead.contactEmail} <span className="text-xs text-muted-foreground">(do not contact)</span></span> : <a className="text-primary hover:underline" href={`mailto:${lead.contactEmail}`}>{lead.contactEmail}</a>) : "—"}</Fact>
              {lead.fitSummary && <div className="sm:col-span-2"><Fact label="Why they may need you">{lead.fitSummary}</Fact></div>}
              {lead.lostReason && <div className="sm:col-span-2"><Fact label="Lost because">{lead.lostReason}</Fact></div>}
            </CardContent></Card>
            {/* Where to look for the owner: their own profiles, or public searches the person opens (shared/social-paths.ts). */}
            {!lead.doNotContact && !lead.archivedAt && <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="p-5"><LeadSocialCard leadId={lead.id} company={lead.companyName} location={lead.location} lead={lead} canWrite={memberCan(user as any, "outreach.send")} /></CardContent></Card>}
            <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="flex items-start justify-between gap-4 p-5" data-testid="contact-permission">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300" aria-hidden><ShieldOff className="h-4 w-4" /></span>
                <div className="min-w-0">
                <Label htmlFor="lead-do-not-contact" className="text-sm font-bold tracking-tight">Do not contact</Label>
                <p id="lead-do-not-contact-help" className="mt-0.5 text-xs text-muted-foreground">
                  {lead.doNotContact ? "On: nothing can be drafted, approved, opened or recorded as sent to this lead." : "Off. Switch on when the company or contact asks not to be contacted: unsent messages to it are discarded."}
                </p>
                </div>
              </div>
              {canEdit && !lead.archivedAt ? (
                <Switch id="lead-do-not-contact" aria-describedby="lead-do-not-contact-help" checked={!!lead.doNotContact} disabled={contactPermission.isPending} data-testid="switch-do-not-contact"
                  onCheckedChange={async (on) => {
                    if (on && !(await confirm({ title: "Mark this lead do not contact?", description: "Any draft or approved message to it is discarded, and its approval can't be used again. You can switch this off later, but a new message would need a new approval.", confirmText: "Mark do not contact" }))) return;
                    contactPermission.mutate(on);
                  }} />
              ) : (
                <span className="shrink-0 text-sm font-medium" data-testid="do-not-contact-state">{lead.doNotContact ? "On" : "Off"}</span>
              )}
            </CardContent></Card>
            {canEdit && !lead.archivedAt && (
              <Button variant="ghost" size="sm" className="mt-3 text-muted-foreground hover:text-rose-600" data-testid="button-archive-lead"
                onClick={async () => { if (await confirm({ title: "Delete this lead?", description: "It leaves your pipeline and lists. Its facts, messages and history are kept, and you can restore it from Deleted in Leads.", confirmText: "Delete", destructive: true })) archive.mutate(); }}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />Delete lead
              </Button>
            )}
          </TabsContent>

          <TabsContent value="tickets" className="mt-4 space-y-3">
            {canEdit && open && (
              <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="space-y-3 p-5">
                <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><ListPlus className="h-4 w-4" /></span>Add a next step</p>
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (ticket.title.trim()) addTicket.mutate(); }}>
                  <div className="space-y-1.5"><Label htmlFor="ticket-title" className="text-xs">Next step</Label>
                    <Input id="ticket-title" placeholder="Send intro email" value={ticket.title} maxLength={200} onChange={(e) => setTicket({ ...ticket, title: e.target.value })} data-testid="input-ticket-title" /></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label className="text-xs">Type</Label>
                      <Select value={ticket.kind} onValueChange={(v) => setTicket({ ...ticket, kind: v })}><SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{TICKET_KINDS.map((k) => <SelectItem key={k} value={k}>{k.replace("_", " ")}</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-1.5"><Label htmlFor="ticket-due" className="text-xs">Due</Label>
                      <Input id="ticket-due" type="date" value={ticket.dueAt} onChange={(e) => setTicket({ ...ticket, dueAt: e.target.value })} data-testid="input-ticket-due" /></div>
                  </div>
                  <Button type="submit" size="sm" className="gradient-btn text-white" disabled={!ticket.title.trim() || addTicket.isPending} data-testid="button-add-ticket">Add step</Button>
                </form>
              </CardContent></Card>
            )}
            {openTickets.length === 0 && <p className="rounded-3xl border border-dashed bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">No open steps.{open ? " Add the next thing you plan to do for this lead." : ""}</p>}
            <ul className="space-y-2">
              {openTickets.map((t) => (
                <li key={t.id} className={cn("flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm", isOverdue(t.dueAt) && "border-rose-300/70 dark:border-rose-900/60")} data-testid={`ticket-${t.id}`}>
                  <div className="flex min-w-0 items-start gap-3">
                  <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", isOverdue(t.dueAt) ? "bg-rose-500/10 text-rose-600 dark:text-rose-400" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300")} aria-hidden><CalendarClock className="h-3.5 w-3.5" /></span>
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{t.title}</p>
                    <p className={cn("text-xs", isOverdue(t.dueAt) ? "font-semibold text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>
                      {t.kind.replace("_", " ")}{t.dueAt ? ` · ${isOverdue(t.dueAt) ? "overdue, was due" : "due"} ${dateLabel(t.dueAt, locale)}` : ""}
                    </p>
                  </div>
                  </div>
                  {canEdit && <Button size="sm" variant="outline" onClick={() => closeTicket.mutate({ tid: t.id, status: "done" })} disabled={closeTicket.isPending} data-testid={`done-ticket-${t.id}`}><Check className="mr-1 h-3.5 w-3.5" />Done</Button>}
                </li>
              ))}
            </ul>
            {closedTickets.length > 0 && (
              <div className="rounded-2xl bg-muted/30 px-4 py-3"><p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Closed</p>
                <ul className="space-y-1">{closedTickets.map((t) => <li key={t.id} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden /><span className="line-through decoration-muted-foreground/50">{t.title}</span></li>)}</ul></div>
            )}
          </TabsContent>

          <TabsContent value="evidence" className="mt-4 space-y-3">
            <p className="rounded-2xl border border-sky-200/70 bg-sky-50/50 px-4 py-3 text-xs text-muted-foreground dark:border-sky-900/50 dark:bg-sky-950/20">What we believe about this company, and how we know. A fact is only <b>confirmed</b> with the page it came from and the words on it; anything else is labelled as a reading or unknown.</p>
            {data.claims.length === 0 && <p className="rounded-3xl border border-dashed bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">Nothing recorded yet.{lead.website ? " Research the company from the Overview tab, or record a fact below." : ""}</p>}
            <ul className="space-y-2">
              {data.claims.map((c) => {
                const prov = claimProvenance(c);
                const Icon = CLAIM_ICON[c.status] ?? CircleHelp;
                return (
                  <li key={c.id} className="rounded-2xl border bg-card p-4 shadow-sm" data-testid={`claim-${c.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{c.field.replace(/_/g, " ")}</p><p className="break-words text-sm font-medium">{c.value}</p></div>
                      <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", CLAIM_STYLE[c.status])} title={CLAIM_STATUS_HINT[c.status]} data-testid={`claim-status-${c.status}`}>
                        <Icon className="h-3 w-3" aria-hidden />{CLAIM_STATUS_LABEL[c.status] ?? c.status}
                      </span>
                    </div>
                    {c.evidenceSnippet && (
                      <blockquote className="mt-1.5 break-words border-l-2 border-border pl-2 text-xs italic text-muted-foreground">
                        <span className="sr-only">Words on the page: </span>“{c.evidenceSnippet}”
                      </blockquote>
                    )}
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground" data-testid={`claim-provenance-${c.id}`}>
                      <span>Source:</span>
                      {prov.href
                        ? <a href={prov.href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-w-0 max-w-full items-center gap-1 font-medium text-primary hover:underline"><span className="truncate">{prov.site}</span><ExternalLink className="h-3 w-3 shrink-0" aria-hidden /><span className="sr-only">(opens in a new tab)</span></a>
                        : <span className="font-medium text-foreground/80">no web page</span>}
                      <span aria-hidden>·</span>
                      <span>{prov.by} on {dateLabel(c.createdAt, locale)}</span>
                    </p>
                  </li>
                );
              })}
            </ul>
            {canEdit && !lead.archivedAt && (
              <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="space-y-3 p-5">
                <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><FilePlus2 className="h-4 w-4" /></span>Record a fact</p>
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setClaimError(null); addClaim.mutate(); }}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5"><Label htmlFor="claim-field" className="text-xs">About</Label><Input id="claim-field" placeholder="headcount, hiring…" value={claim.field} maxLength={60} onChange={(e) => setClaim({ ...claim, field: e.target.value })} data-testid="input-claim-field" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">How sure</Label>
                      <Select value={claim.status} onValueChange={(v) => setClaim({ ...claim, status: v })}><SelectTrigger data-testid="select-claim-status"><SelectValue /></SelectTrigger>
                        <SelectContent>{CLAIM_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div className="space-y-1.5"><Label htmlFor="claim-value" className="text-xs">The fact</Label><Input id="claim-value" value={claim.value} maxLength={400} onChange={(e) => setClaim({ ...claim, value: e.target.value })} data-testid="input-claim-value" /></div>
                  {claim.status === "confirmed" && (
                    <div className="space-y-3">
                      <div className="space-y-1.5"><Label htmlFor="claim-url" className="text-xs">Page it was seen on</Label><Input id="claim-url" inputMode="url" placeholder="https://…" value={claim.evidenceUrl} onChange={(e) => setClaim({ ...claim, evidenceUrl: e.target.value })} data-testid="input-claim-url" /></div>
                      <div className="space-y-1.5"><Label htmlFor="claim-snippet" className="text-xs">The words on that page</Label><Textarea id="claim-snippet" rows={2} value={claim.evidenceSnippet} maxLength={500} onChange={(e) => setClaim({ ...claim, evidenceSnippet: e.target.value })} data-testid="input-claim-snippet" /></div>
                    </div>
                  )}
                  {claimError && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400" data-testid="claim-error">{claimError}</p>}
                  <Button type="submit" size="sm" className="gradient-btn text-white" disabled={!claim.field.trim() || !claim.value.trim() || addClaim.isPending} data-testid="button-add-claim">Record fact</Button>
                </form>
              </CardContent></Card>
            )}
          </TabsContent>

          <TabsContent value="timeline" className="mt-4 space-y-3">
            {canEdit && !lead.archivedAt && (
              <form className="space-y-3 rounded-3xl border bg-card shadow-sm p-5" onSubmit={(e) => { e.preventDefault(); if (note.trim()) addNote.mutate(); }}>
                <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><StickyNote className="h-4 w-4" /></span>Add a note</p>
                <Textarea placeholder="Add a note: what was said, decided or learned" rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} data-testid="input-note" />
                <Button type="submit" size="sm" className="gradient-btn text-white" disabled={!note.trim() || addNote.isPending} data-testid="button-add-note">Add note</Button>
              </form>
            )}
            <div className="rounded-3xl border bg-card p-5 shadow-sm">
            <ol className="ml-1.5 space-y-4 border-l-2 border-emerald-500/20 pl-5">
              {data.events.map((e) => {
                const d = (e.data ?? {}) as Record<string, any>;
                const detail = activityDetail(e.kind, d, (s) => stageLabel(s as LeadStatus));
                const thread = activityThreadId(d);
                return (
                  <li key={e.id} className="relative" data-testid={`event-${e.kind}`}>
                    <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 ring-4 ring-emerald-500/15" />
                    <p className="text-sm font-medium">{EVENT_LABEL[e.kind] ?? e.kind.replace(/_/g, " ")}</p>
                    {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
                    {e.kind === "note" && <p className="mt-1 whitespace-pre-wrap break-words rounded-2xl bg-muted/40 px-3 py-2 text-sm text-muted-foreground">{String(d.text ?? "")}</p>}
                    <p className="text-[11px] text-muted-foreground">
                      {activityActor(e)} · {dateLabel(e.createdAt, locale)}
                      {thread && <> · <Link href={conversationHref(thread)} className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400">View conversation</Link></>}
                      {!DEAL_SUITE_HIDDEN && e.kind === "converted" && typeof d.dealId === "number" && <> · <Link href={`/deals/${d.dealId}`} className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400">Open the deal</Link></>}
                    </p>
                  </li>
                );
              })}
            </ol>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} valueMajor={lead.estValueMinor ? input(lead.estValueMinor) : ""} />

      <Dialog open={lostFor} onOpenChange={setLostFor}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Mark {lead.companyName} as lost?</DialogTitle><DialogDescription>You can reopen this lead later. A short reason helps you remember what happened.</DialogDescription></DialogHeader>
          <Input placeholder="Reason (optional)" value={lostReason} maxLength={300} onChange={(e) => setLostReason(e.target.value)} data-testid="input-lost-reason" />
          <DialogFooter><Button variant="outline" onClick={() => setLostFor(false)}>Cancel</Button>
            <Button disabled={move.isPending} onClick={() => move.mutate({ status: "lost", ...(lostReason.trim() ? { lostReason: lostReason.trim() } : {}) })} data-testid="button-confirm-lost">Mark lost</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dealOpen} onOpenChange={setDealOpen}>
        <DialogContent className="sm:max-w-md">
          {DEAL_SUITE_HIDDEN
            ? <DialogHeader><DialogTitle>Mark {lead.companyName} as won?</DialogTitle><DialogDescription>This records the win and its value in your results. Nothing is sent to the client.</DialogDescription></DialogHeader>
            : <DialogHeader><DialogTitle>Create deal from this lead</DialogTitle><DialogDescription>This creates a pending deal for {lead.companyName} and marks the lead as won. Nothing is sent to the client.</DialogDescription></DialogHeader>}
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setDealError(null); convert.mutate(); }}>
            <div className="space-y-1.5"><Label htmlFor="deal-amount" className="text-xs">{DEAL_SUITE_HIDDEN ? "Value won *" : "Deal amount *"}</Label>
              <Input id="deal-amount" inputMode="decimal" value={dealAmount} onChange={(e) => setDealAmount(e.target.value)} placeholder="50000" data-testid="input-deal-amount" /></div>
            <div className="space-y-1.5"><Label htmlFor="deal-title" className="text-xs">Project name</Label>
              <Input id="deal-title" value={dealTitle} maxLength={200} onChange={(e) => setDealTitle(e.target.value)} placeholder={`Work for ${lead.companyName}`} data-testid="input-deal-title" /></div>
            {dealError && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400" data-testid="deal-error">{dealError}</p>}
            <DialogFooter><Button type="button" variant="outline" onClick={() => setDealOpen(false)}>Cancel</Button>
              <Button type="submit" className="gradient-btn text-white" disabled={convert.isPending || !(Number(dealAmount.replace(/,/g, "")) > 0)} data-testid="button-confirm-deal">{convert.isPending ? (DEAL_SUITE_HIDDEN ? "Saving…" : "Creating…") : (DEAL_SUITE_HIDDEN ? "Mark won" : "Create deal")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <BottomNav />
    </div>
  );
}
