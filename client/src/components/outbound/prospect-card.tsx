/**
 * One prospect, readable in ten seconds: score, whether it's only discovered or already in your Leads, where it stands
 * (Ready / Qualified / Partial / Not enough evidence / Not a fit, with the reason), why they fit, why now, a possible
 * opportunity (marked as an inference), the person to reach, and its evidence one click away. Everything shown comes
 * from stored, checked findings.
 */
import { OUTREACH_SUITE_HIDDEN } from "@shared/flags";
import { WriteMessageButton } from "@/components/outbound/write-message-button";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { BadgeCheck, Check, CheckCircle2, CircleDashed, CircleHelp, Compass, ExternalLink, Flame, Inbox, Lightbulb, Link2, UserCheck, UserRound, X, XCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { press } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { countryName, type Evidence, type ProspectCard as Card } from "@/lib/outbound";
import { PROSPECT_FEEDBACK_LABEL } from "@shared/prospect-feedback";
import { ProspectVerdict } from "./prospect-verdict";
import { SITE_SIGNAL_NOTE } from "@shared/site-signals";
import type { ProfileMatch } from "@shared/acquisition-profile";
import { SIGNAL_LABEL } from "@shared/prospect";
import { prospectCompleteness } from "@shared/prospect-completeness";

export function ScoreBadge({ score, size = "md" }: { score: Card["score"]; size?: "md" | "lg" }) {
  const dim = size === "lg" ? "h-16 w-16" : "h-12 w-12";
  if (!score) return <div className={cn("flex shrink-0 flex-col items-center justify-center rounded-full border border-dashed text-muted-foreground", dim)}><CircleHelp className="h-4 w-4" /><span className="text-[9px]">no score</span></div>;
  // A ring out of 100: the colour says how strong, the gap how much is left (unknown points count as not earned).
  const stroke = score.total >= 70 ? "stroke-emerald-500" : score.total >= 40 ? "stroke-amber-500" : "stroke-muted-foreground/50";
  const text = score.total >= 70 ? "text-emerald-700 dark:text-emerald-300" : score.total >= 40 ? "text-amber-700 dark:text-amber-300" : "text-foreground";
  const r = 17, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(1, score.total / 100));
  return (
    <div className={cn("relative flex shrink-0 items-center justify-center", dim)} title={`${score.total} of 100 · ${score.unknownPoints} points unknown`} data-testid="prospect-score">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3.5" className="stroke-muted" />
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3.5" strokeLinecap="round" className={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <span className={cn("flex flex-col items-center leading-none", text)}>
        <span className={cn("font-extrabold tabular-nums", size === "lg" ? "text-xl" : "text-base")}>{score.total}</span>
        <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wide opacity-60">/ 100</span>
      </span>
    </div>
  );
}

const line = (e: Evidence | null) => (e ? e.value : null);
/** A readiness blocker without its long explanation in brackets: "a dated reason to get in touch". */
const short = (m: string) => m.replace(/\s*\(.*\)\s*$/, "");

type QualKey = "ready" | "qualified" | "partial" | "unresearched" | "insufficient" | "not_a_fit" | "aside";
const QUAL: Record<QualKey, { Icon: typeof Check; tone: string }> = {
  ready: { Icon: CheckCircle2, tone: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" },
  qualified: { Icon: BadgeCheck, tone: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300" },
  partial: { Icon: CircleDashed, tone: "border-sky-300 bg-background text-sky-800 dark:border-sky-800 dark:text-sky-300" },
  // Neutral on purpose: nobody has looked yet, so this is a state, not a warning.
  unresearched: { Icon: CircleDashed, tone: "border-border bg-background text-muted-foreground" },
  insufficient: { Icon: CircleHelp, tone: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300" },
  not_a_fit: { Icon: XCircle, tone: "border-border bg-muted text-muted-foreground" },
  aside: { Icon: XCircle, tone: "border-border bg-muted text-muted-foreground" },
};

/**
 * Where a prospect stands, from the server's classification (shared/prospect.ts readiness) and nothing else: a
 * qualified prospect whose fit is only partial reads "Partial". The reason is the first thing still missing.
 */
export function qualificationOf(p: Card): { key: QualKey; label: string; reason: string | null } | null {
  if (p.rejectReason) return { key: "aside", label: "Set aside", reason: p.rejectLabel };
  const blockers = p.blockers ?? p.score?.readyMissing ?? [];
  const missing = blockers.length ? `Missing ${short(blockers[0])}${blockers.length > 1 ? ` and ${blockers.length - 1} more` : ""}` : null;
  const cls = p.classification ?? (p.ready ? "ready" : undefined);
  if (cls === "ready") return { key: "ready", label: "Ready", reason: "Fits, with a reason to get in touch and a way in" };
  if (cls === "qualified") return p.fit?.verdict === "partial" ? { key: "partial", label: "Partial", reason: ["Partial fit", missing].filter(Boolean).join(" · ") } : { key: "qualified", label: "Qualified", reason: missing ?? "Fits on evidence" };
  if (cls === "not_researched") return { key: "unresearched", label: "Not researched yet", reason: "Real and reachable — research it to see whether it fits" };
  if (cls === "insufficient_evidence") return { key: "insufficient", label: "Not enough evidence", reason: missing };
  if (cls === "not_a_fit") return { key: "not_a_fit", label: "Not a fit", reason: p.fit?.headline ?? null };
  return null;
}

export function ProspectCard({ p, onOpen, onEvidence, onAdd, adding, canEdit, match, pick }: { p: Card; onOpen: () => void; /** Opens the brief at its evidence. */ onEvidence?: () => void; onAdd: () => void; adding: boolean; canEdit: boolean; /** This company against the saved profile its search started from; absent for every other search. */ match?: ProfileMatch | null; /** A bulk list's "Pick to research" tick (research-queue.tsx). */ pick?: ReactNode }) {
  const where = [p.profile.location, countryName(p.profile.country)].filter(Boolean).join(", ");
  const meta = [where, p.profile.industry, p.profile.employees].filter(Boolean);
  const fits = (p.fit?.signals ?? []).filter((s) => s.status === "match").slice(0, 3);
  const misses = (p.fit?.signals ?? []).filter((s) => s.status === "mismatch").slice(0, 1);
  const person = p.decisionMaker ?? p.contactPerson ?? null;
  const qual = qualificationOf(p);
  const Q = qual ? QUAL[qual.key] : null;
  return (
    <div className={cn("relative flex h-full min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-md motion-reduce:hover:translate-y-0", p.ready && "border-emerald-300 hover:border-emerald-400 dark:border-emerald-800 dark:hover:border-emerald-700", p.feedback?.value === "reject" && "opacity-70")} data-testid="prospect-card">
      {/* Ready: a thin brand strip along the top, so the best ones stand out in a grid at a glance. */}
      {p.ready && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />}
      <div className="flex items-start gap-3">
        <ScoreBadge score={p.score} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button onClick={onOpen} className="min-w-0 truncate text-left text-base font-semibold underline-offset-2 hover:underline" data-testid="prospect-name">{p.name}</button>
            {p.leadId ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800 dark:text-emerald-300" data-testid="prospect-lead-status" data-state="lead"><UserCheck className="h-3 w-3" aria-hidden />In your leads</span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium text-muted-foreground" title="Found by this search; not in your Leads" data-testid="prospect-lead-status" data-state="discovered"><Compass className="h-3 w-3" aria-hidden />Discovered</span>
            )}
          </div>
          <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">{p.domain}<ExternalLink className="h-3 w-3" /></a>
          {meta.length > 0 && <p className="mt-0.5 truncate text-xs text-muted-foreground">{meta.join(" · ")}</p>}
        </div>
      </div>

      {pick && <div className="-my-1 border-y border-dashed py-1 sm:py-1.5">{pick}</div>}

      {qual && Q && (
        <div className="space-y-0.5" data-testid="prospect-qualification" data-state={qual.key}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold", Q.tone)} data-testid="prospect-class"><Q.Icon className="h-3 w-3" aria-hidden />{qual.label}</span>
            {p.timing === "strong" && <span className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300" title="A concrete event from the last 90 days"><Flame className="h-3 w-3" aria-hidden />Strong timing</span>}
          </div>
          {/* Set aside / not a fit: the reason. Everything else: what is known, and the one next step. */}
          {qual.reason && (qual.key === "aside" || qual.key === "not_a_fit") && <p className="break-words text-xs text-muted-foreground" data-testid="prospect-class-reason">{qual.reason}</p>}
        </div>
      )}
      {qual && qual.key !== "aside" && qual.key !== "not_a_fit" && <Completeness p={p} />}

      {/* How it can be reached, kept apart from whether it fits; the person's own verdict; what their home page shows. */}
      <div className="flex flex-wrap items-center gap-1.5" data-testid="prospect-status-chips">
        {p.contact === "verified" && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" title="A named person's email: verified by the contact provider, or printed on the company's own website" data-testid="prospect-contact" data-state="verified"><BadgeCheck className="h-3 w-3" aria-hidden />Person's email</span>}
        {p.contact === "public" && p.inbox === "shared" && <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200" title="An address like info@ or sales@ on their own site. Anyone on their team may read it, so find the owner first if you can. Found, not verified." data-testid="prospect-contact" data-state="public" data-inbox="shared"><Inbox className="h-3 w-3" aria-hidden />Shared inbox · not the owner</span>}
        {p.contact === "public" && p.inbox !== "shared" && <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium" title="A business email or contact form found on their own site. Found, not verified." data-testid="prospect-contact" data-state="public"><Link2 className="h-3 w-3" aria-hidden />Public contact · not verified</span>}
        {p.contact === "none" && <span className="inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground" data-testid="prospect-contact" data-state="none"><CircleDashed className="h-3 w-3" aria-hidden />No contact found yet</span>}
        {(p.siteSignals?.length ?? 0) > 0 && <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground" title={`${p.siteSignals!.join(". ")}. ${SITE_SIGNAL_NOTE}`} data-testid="prospect-site-signals">Website: {p.siteSignals!.length} observation{p.siteSignals!.length === 1 ? "" : "s"}</span>}
        {match && match.total > 0 && (
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", match.meetsAll ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "text-muted-foreground")}
            title={match.requirements.map((r) => `${r.met ? "Found" : "Not found yet"}: ${r.label}`).join("\n")} data-testid="prospect-profile-match" data-state={match.meetsAll ? "all" : "some"}>
            {match.meetsAll ? <Check className="h-3 w-3" aria-hidden /> : <CircleDashed className="h-3 w-3" aria-hidden />}Your profile: {match.met} of {match.total}
          </span>
        )}
        {match && match.signalsFound.length > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300" title="A buying signal your profile asks for was found" data-testid="prospect-wanted-signal"><Flame className="h-3 w-3" aria-hidden />{match.signalsFound.map((x) => SIGNAL_LABEL[x]).join(", ")}</span>}
        {p.feedback && !canEdit && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium" data-testid="prospect-feedback">Marked: {PROSPECT_FEEDBACK_LABEL[p.feedback.value]}</span>}
      </div>

      {(fits.length > 0 || misses.length > 0) && (
        <ul className="space-y-0.5 text-sm" aria-label="Why they fit">
          {fits.map((s) => <li key={s.key} className="flex gap-1.5"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden /><span className="min-w-0 break-words">{s.detail}</span></li>)}
          {misses.map((s) => <li key={s.key} className="flex gap-1.5 text-muted-foreground"><X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" aria-label="Doesn't match" /><span className="min-w-0 break-words">{s.detail}</span></li>)}
        </ul>
      )}

      {p.whyNow && (p.timing === "strong" || !p.timing ? (
        <div className="rounded-xl bg-orange-50 px-3 py-2 text-sm dark:bg-orange-950/30" data-testid="prospect-why-now">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400"><Flame className="h-3 w-3" />Why now · {p.whyNow.label}{p.whyNow.date ? ` · ${p.whyNow.date}` : p.whyNow.freshness ? ` · ${p.whyNow.freshness}` : ""}</p>
          <p className="mt-0.5 break-words">{line(p.whyNow)}</p>
        </div>
      ) : (
        // A blog post, an older event or an undated statement: shown as background, never as a reason to write now.
        <div className="rounded-xl border px-3 py-2 text-sm" data-testid="prospect-context">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{p.timing === "undated" ? "Undated" : "Context, not urgency"} · {p.whyNow.label}{p.whyNow.date ? ` · ${p.whyNow.date}` : ""}</p>
          <p className="mt-0.5 break-words">{line(p.whyNow)}</p>
        </div>
      ))}
      {p.opportunity && (
        <div className="rounded-xl border border-dashed px-3 py-2 text-sm" data-testid="prospect-opportunity">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><Lightbulb className="h-3 w-3" />Possible opportunity · inference</p>
          <p className="mt-0.5 break-words">{line(p.opportunity)}</p>
        </div>
      )}
      {person && (
        <p className="flex items-center gap-1.5 text-sm" data-testid="prospect-person">
          <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate">{person.value}</span>
          {!p.decisionMaker && <span className="shrink-0 rounded bg-muted px-1.5 text-[10px] text-muted-foreground" title="Named on their site, but not a senior decision-maker">employee</span>}
          {person.source === "provider" && <span className="shrink-0 rounded bg-muted px-1.5 text-[10px] text-muted-foreground">{person.meta?.emailStatus === "verified" ? "email verified by provider" : "from data provider"}</span>}
        </p>
      )}
      {person && typeof person.meta?.email === "string" && (person.meta.emailStatus === "verified" || person.meta.emailStatus === "on_site") && (
        <p className="-mt-1 flex min-w-0 items-center gap-1.5 pl-[22px] text-xs" data-testid="prospect-person-email">
          <a href={`mailto:${person.meta.email}`} className="min-w-0 truncate font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400">{person.meta.email}</a>
          <span className="shrink-0 text-[10px] text-muted-foreground">{person.meta.emailStatus === "on_site" ? "on their site" : "verified"}</span>
        </p>
      )}

      {canEdit && <div className="mt-auto"><ProspectVerdict prospectId={p.id} feedback={p.feedback} /></div>}
      <div className={cn("flex flex-wrap items-center gap-2 border-t pt-3", !canEdit && "mt-auto")}>
        <motion.button type="button" {...press} onClick={onEvidence ?? onOpen} className="mr-auto inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground underline-offset-2 hover:bg-muted hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60" aria-label={`Show the evidence for ${p.name} (${p.evidenceCount})`} data-testid="prospect-evidence">
          <Link2 className="h-3.5 w-3.5" aria-hidden />Evidence ({p.evidenceCount})
        </motion.button>
        <Button size="sm" variant="outline" onClick={onOpen} data-testid="prospect-brief">AI brief</Button>
        {p.leadId ? (
          <Button size="sm" variant="outline" asChild><Link href={`/leads/${p.leadId}`}>Open lead</Link></Button>
        ) : canEdit && !p.rejectReason ? (
          <Button size="sm" variant={OUTREACH_SUITE_HIDDEN ? "outline" : "default"} onClick={onAdd} disabled={adding} data-testid="prospect-add">{OUTREACH_SUITE_HIDDEN ? "Save" : "Add to Leads"}</Button>
        ) : null}
        {/* One press from a company to its message (shared/flags.ts): saved to Leads on the way if it isn't yet. */}
        {OUTREACH_SUITE_HIDDEN && canEdit && !p.rejectReason && <WriteMessageButton prospectId={p.id} leadId={p.leadId} />}
      </div>
    </div>
  );
}

/** Five things a person needs before writing (shared/prospect-completeness.ts), as a meter, and the one next step. */
function Completeness({ p }: { p: Card }) {
  const c = prospectCompleteness({
    classification: p.classification, fitVerdict: p.fit?.verdict ?? null, timing: p.timing, contact: p.contact,
    hasDecisionMaker: !!p.decisionMaker, gaps: p.siteSignals?.length ?? 0, setAside: !!p.rejectReason,
    sharedInbox: p.contact === "public" && p.inbox === "shared",
  });
  const known = c.items.filter((x) => x.have).map((x) => x.label);
  const missing = c.items.filter((x) => !x.have).map((x) => x.label);
  return (
    <div className="space-y-1 rounded-xl bg-muted/40 px-3 py-2" data-testid="prospect-completeness" data-have={c.have}>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">Known {c.have} of {c.total}</span>
        <span className="flex flex-1 gap-0.5" aria-hidden>
          {c.items.map((x) => <span key={x.key} title={`${x.label}: ${x.have ? "known" : "not yet"}`} className={cn("h-1.5 flex-1 rounded-full", x.have ? "bg-emerald-500" : "bg-muted-foreground/20")} />)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        {known.length > 0 && <><span className="text-foreground">Known:</span> {known.join(", ").toLowerCase()}. </>}
        {missing.length > 0 && <><span className="text-foreground">Not yet:</span> {missing.join(", ").toLowerCase()}.</>}
      </p>
      {c.next && <p className="text-xs font-medium" data-testid="prospect-next-step"><span className="text-emerald-700 dark:text-emerald-400">Next:</span> {c.next}</p>}
    </div>
  );
}

/** A loading placeholder with a prospect card's shape. */
export function ProspectCardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-background p-4" aria-hidden>
      <div className="flex items-start gap-3">
        <Skeleton className="h-12 w-12 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-1.5"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /><Skeleton className="h-3 w-1/2" /></div>
      </div>
      <Skeleton className="h-5 w-24 rounded-full" />
      <div className="space-y-1.5"><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-5/6" /></div>
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="flex items-center gap-2 border-t pt-3"><Skeleton className="mr-auto h-4 w-20" /><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-24" /></div>
    </div>
  );
}
