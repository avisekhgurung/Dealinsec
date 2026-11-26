/**
 * A search's results as a lead list: one row per company, best way in first (a named person's email, then the
 * company's most personal address, then a phone, then nothing). Tick rows, then "Email in bulk" (a Bulk email
 * campaign, POST /api/campaigns/from-prospects) or "Download CSV" (the ordinary export, for the ticked rows or all).
 * No AI brief: the founder's call, 24 Nov 2026 ("no one will use it"). The company name opens their website.
 */
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Check, CircleHelp, Download, ExternalLink, Loader2, Mails, Phone, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WriteMessageButton } from "@/components/outbound/write-message-button";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { leadCall, leadError } from "@/lib/leads";
import { EXPORT_URL, countryName, type ProspectCard } from "@/lib/outbound";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

type Kind = NonNullable<NonNullable<ProspectCard["reach"]>["emailKind"]>;
const RANK: Record<Kind, number> = { person: 0, owner: 1, named: 1, unnamed: 2, free: 3, shared: 4 };
const KIND_LABEL: Record<Kind, string> = { person: "Person's own", owner: "Owner's inbox", named: "Person's own", unnamed: "Personal-looking", free: "Main inbox", shared: "Shared inbox" };
const KIND_TONE: Record<Kind, string> = {
  person: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  owner: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  named: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  unnamed: "text-muted-foreground", free: "text-muted-foreground",
  shared: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
};

/** 0 = a named person's email … 5 = a phone only, 6 = no way in. */
export function reachRank(p: ProspectCard): number {
  const r = p.reach;
  if (r?.email && r.emailKind) return RANK[r.emailKind];
  return r?.phone ? 5 : 6;
}
const hasEmail = (p: ProspectCard) => !!p.reach?.email && !p.rejectReason;

function Fit({ p }: { p: ProspectCard }) {
  const v = p.fit?.verdict;
  const good = v === "strong" || v === "partial";
  // One short line: a website gap is something to write about; otherwise just the verdict.
  const note = p.siteSignals?.[0] ?? (v === "strong" ? "Good fit" : v === "partial" ? "Partly fits" : v === "not_a_fit" || v === "weak" ? "Doesn't fit your ideal client" : null);
  return (
    <span className="flex min-w-0 items-start gap-1.5 text-xs">
      {good ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Fits" /> : v === "not_a_fit" || v === "weak" ? <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" aria-label="Doesn't fit" /> : <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="Fit not known" />}
      <span className="line-clamp-2 min-w-0 break-words text-muted-foreground" title={note ?? undefined}>{note ?? (good ? "Fits" : "Fit not known yet")}</span>
    </span>
  );
}

export function ProspectList({ prospects, canEdit }: { prospects: ProspectCard[]; canEdit: boolean }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const rows = useMemo(() => [...prospects].sort((a, b) => reachRank(a) - reachRank(b) || (b.score?.total ?? 0) - (a.score?.total ?? 0)), [prospects]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const withEmail = rows.filter(hasEmail);
  const owners = withEmail.filter((p) => reachRank(p) <= 1).length;
  const ticked = rows.filter((p) => picked.has(p.id));
  const tickedEmail = ticked.filter(hasEmail);
  const toggle = (id: number) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const bulk = useMutation({
    mutationFn: () => leadCall<{ campaign: { id: number }; added: number }>("POST", "/api/campaigns/from-prospects", { prospectIds: tickedEmail.map((p) => p.id) }),
    onSuccess: (r) => {
      trackEvent("bulk_email_started", { companies: r.added, from: "list" });
      void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && ((k.queryKey[0] as string).startsWith("/api/campaigns") || (k.queryKey[0] as string).startsWith("/api/outbound") || (k.queryKey[0] as string).startsWith("/api/leads")) });
      toast({ title: `Mika is writing ${r.added} ${r.added === 1 ? "email" : "emails"}`, description: "Look them over, then press Approve all and start sending." });
      navigate(`/outbound?view=campaigns&campaign=${r.campaign.id}`);
    },
    onError: (e) => toast({ title: "Couldn't start the bulk email", description: leadError(e), variant: "destructive" }),
  });
  const csv = useMutation({
    mutationFn: async () => {
      const ids = (ticked.length ? ticked : rows).map((p) => p.id).sort((a, b) => a - b);
      const res = await apiRequest("POST", EXPORT_URL, { format: "csv", preset: "full", scope: { mode: "ids", ids }, confirmed: true });
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "leads.csv";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return ids.length;
    },
    onSuccess: (n) => { trackEvent("leads_csv_downloaded", { rows: n }); toast({ title: `Downloading ${n} ${n === 1 ? "lead" : "leads"}` }); },
    onError: (e) => toast({ title: "Couldn't download the list", description: leadError(e), variant: "destructive" }),
  });

  if (!rows.length) return null;
  return (
    <section className="space-y-3" data-testid="prospect-list">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card px-4 py-3 shadow-sm">
        <p className="min-w-0 flex-1 basis-60 text-sm">
          <span className="font-semibold">{rows.length} {rows.length === 1 ? "company" : "companies"}</span>
          <span className="text-muted-foreground"> · {withEmail.length} with an email{owners ? `, ${owners} of them a person's own` : ""}</span>
          {ticked.length > 0 && <span className="text-muted-foreground"> · {ticked.length} ticked</span>}
        </p>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => setPicked(new Set(withEmail.map((p) => p.id)))} disabled={!withEmail.length} data-testid="list-tick-email">Tick all with an email</Button>
            {ticked.length > 0 && <Button size="sm" variant="ghost" className="min-h-11 sm:min-h-8" onClick={() => setPicked(new Set())}>Clear</Button>}
            <Button size="sm" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => csv.mutate()} disabled={csv.isPending} data-testid="list-csv">
              {csv.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Download className="mr-1.5 h-4 w-4" />}Download CSV{ticked.length ? ` (${ticked.length})` : ""}
            </Button>
            <Button size="sm" className="min-h-11 bg-gradient-to-r from-sky-600 to-indigo-600 text-white hover:from-sky-700 hover:to-indigo-700 sm:min-h-8" disabled={!tickedEmail.length || bulk.isPending}
              onClick={() => { const n = tickedEmail.length; if (window.confirm(`Mika writes an email to each of these ${n} ${n === 1 ? "company" : "companies"}. Nothing is sent until you approve them. Start?`)) bulk.mutate(); }}
              title={ticked.length && !tickedEmail.length ? "None of the ticked companies has an email address" : undefined} data-testid="list-bulk">
              {bulk.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Mails className="mr-1.5 h-4 w-4" />}Email {tickedEmail.length || ""} in bulk
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="hidden grid-cols-[2rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1.3fr)_auto] gap-3 border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground lg:grid" aria-hidden>
          <span /><span>Company</span><span>Person</span><span>Email</span><span>Phone</span><span>Fit</span><span />
        </div>
        <ul className="divide-y">
          {rows.map((p) => {
            const r = p.reach;
            const where = [p.profile.location, countryName(p.profile.country)].filter(Boolean).join(", ");
            return (
              <li key={p.id} className={cn("grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-3 py-3 lg:grid-cols-[2rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1.3fr)_auto] lg:items-center", picked.has(p.id) && "bg-sky-500/[0.05]")} data-testid="list-row" data-rank={reachRank(p)}>
                <span className="row-span-5 flex pt-0.5 lg:row-span-1 lg:pt-0">
                  {canEdit && <input type="checkbox" className="h-4 w-4 accent-sky-600" checked={picked.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Tick ${p.name}`} data-testid="list-tick" />}
                </span>
                <span className="min-w-0">
                  <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 text-sm font-semibold underline-offset-2 hover:underline"><span className="truncate">{p.name}</span><ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden /></a>
                  <span className="block truncate text-xs text-muted-foreground">{[where, p.profile.industry].filter(Boolean).join(" · ") || p.domain}</span>
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-sm">
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground lg:hidden" aria-hidden />
                  {r?.person ? <span className="min-w-0"><span className="block truncate">{r.person.name}</span>{r.person.title && <span className="block truncate text-xs text-muted-foreground">{r.person.title}</span>}</span> : <span className="text-muted-foreground">No name found</span>}
                </span>
                <span className="min-w-0 text-sm">
                  {r?.email ? (
                    <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <a href={`mailto:${r.email}`} className="min-w-0 truncate font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-400">{r.email}</a>
                      {r.emailKind && <span className={cn("shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium", KIND_TONE[r.emailKind])} data-testid="list-email-kind">{KIND_LABEL[r.emailKind]}</span>}
                    </span>
                  ) : <span className="text-muted-foreground">No email found</span>}
                </span>
                <span className="min-w-0 text-sm">
                  {r?.phone ? <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline"><Phone className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden /><span className="truncate">{r.phone}</span></a> : <span className="text-muted-foreground lg:text-xs">—</span>}
                </span>
                <Fit p={p} />
                <span className="col-start-2 lg:col-start-auto">{canEdit && !p.rejectReason && <WriteMessageButton prospectId={p.id} leadId={p.leadId} testId="list-message" />}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">Emails and phone numbers are the ones printed on each company's own website (or verified by the contact service). Shared inboxes like info@ are read by whoever is at the front desk.</p>
    </section>
  );
}
