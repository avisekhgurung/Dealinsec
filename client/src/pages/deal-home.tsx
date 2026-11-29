/**
 * Home while the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN): one button to send a new deal
 * link, then every open deal grouped by what it needs. Server: GET /api/deal-links (server/dealLink.ts).
 */
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Clock, IndianRupee, Link2, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/bottom-nav";
import { useAuth } from "@/hooks/useAuth";
import { formatMoney } from "@shared/money";
import { memberCan } from "@shared/permissions";
import { STAGE_LABEL, type DealLinkStage } from "@shared/deal-link";
import type { PaymentDetails } from "@/lib/deal-link-api";

interface Row {
  id: number; title: string; client: string; amountMinor: number; advanceMinor: number; url: string | null;
  stage: DealLinkStage; viewCount: number; advanceReceivedAt: string | null;
}

// tone = icon colour; chip = the group's icon tile; pill = the stage pill and the client's initials on each row.
const GROUPS: { key: string; title: string; hint: string; stages: DealLinkStage[]; icon: typeof Clock; tone: string; chip: string; pill: string }[] = [
  { key: "action", title: "Check your bank", hint: "Client says they paid. Check, then confirm.", stages: ["advance_claimed"], icon: Wallet, tone: "text-amber-600", chip: "bg-amber-50 ring-amber-200/70", pill: "bg-amber-50 text-amber-800 ring-amber-200/80" },
  { key: "waiting", title: "Waiting for client", hint: "Sent. Client still has to accept, sign or pay.", stages: ["sent", "accepted", "advance_due"], icon: Clock, tone: "text-sky-600", chip: "bg-sky-50 ring-sky-200/70", pill: "bg-sky-50 text-sky-800 ring-sky-200/80" },
  { key: "done", title: "Ready to start work", hint: "Signed and advance received.", stages: ["advance_received", "signed"], icon: CheckCircle2, tone: "text-emerald-600", chip: "bg-emerald-50 ring-emerald-200/70", pill: "bg-emerald-50 text-emerald-800 ring-emerald-200/80" },
  { key: "notsent", title: "Not sent yet", hint: "Open one to make its link and send on WhatsApp.", stages: ["not_sent"], icon: Link2, tone: "text-slate-500", chip: "bg-slate-100 ring-slate-200/70", pill: "bg-slate-100 text-slate-700 ring-slate-200/80" },
];

/** Two letters for the client's round badge: "Asha Clinic" → "AC". */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "•";
}

export default function DealHomePage() {
  const { user } = useAuth();
  const canCreate = memberCan(user as any, "deals.create");
  const { data, isLoading } = useQuery<{ deals: Row[]; currency: string; locale: string }>({ queryKey: ["/api/deal-links"] });
  const { data: pay } = useQuery<PaymentDetails>({ queryKey: ["/api/payment-details"] });
  const money = (m: number) => (data ? formatMoney(m, data.currency, data.locale) : "");
  const deals = data?.deals ?? [];
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const advancesThisMonth = deals.filter((d) => d.advanceReceivedAt && new Date(d.advanceReceivedAt) >= monthStart).reduce((s, d) => s + d.advanceMinor, 0);
  const waitingAmount = deals.filter((d) => ["sent", "accepted", "advance_due", "advance_claimed"].includes(d.stage)).reduce((s, d) => s + d.advanceMinor, 0);
  const first = (user as any)?.firstName as string | undefined;
  // One plain line of what needs the person, in real-life words (29 Nov 2026).
  const count = (stages: DealLinkStage[]) => deals.filter((d) => stages.includes(d.stage)).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const summary = [
    count(["advance_claimed"]) && `${plural(count(["advance_claimed"]), "client says", "clients say")} paid. Check your UPI`,
    count(["advance_due"]) && `${plural(count(["advance_due"]), "deal", "deals")} waiting for advance`,
    count(["sent", "accepted"]) && `${plural(count(["sent", "accepted"]), "deal", "deals")} waiting for client`,
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <main className="px-4 py-6 lg:py-10 max-w-4xl mx-auto space-y-6">
        <section className="dis-hero rounded-3xl border bg-gradient-to-br from-emerald-500/10 via-card to-card p-6 sm:p-8" data-testid="deal-home-hero">
          <p className="text-sm text-muted-foreground">{first ? `Hi ${first}` : "Welcome"}</p>
          <h1 className="text-[1.7rem] leading-tight sm:text-4xl font-extrabold tracking-tight mt-1 text-balance">Client said yes? Send one link.</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">Client accepts, signs and pays the advance to you. Then you start work, safely.</p>
          {canCreate && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gradient-btn text-white h-12 px-6" data-testid="button-home-new-deal">
                <Link href="/deals/new"><Plus className="w-5 h-5 mr-2" />New deal</Link>
              </Button>
            </div>
          )}
          {summary.length > 0 && (
            <p className="mt-4 text-sm font-semibold text-slate-700" data-testid="home-summary">{summary.join(" · ")}</p>
          )}
          {pay && !pay.upiId && !pay.paymentLink && (
            <p className="text-sm mt-4"><Link href="/settings?tab=organization#payment" className="font-semibold text-primary hover:underline">Add your UPI ID</Link> <span className="text-muted-foreground">so clients can pay the advance.</span></p>
          )}
        </section>

        {deals.length > 0 && (
          <section className="grid grid-cols-2 gap-3" aria-label="This month">
            <div className="dis-stat rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-emerald-50/40 p-4 sm:p-5 shadow-sm">
              <span className="dis-stat-icon text-emerald-600 dark:text-emerald-300 bg-emerald-50 ring-1 ring-emerald-200/70"><IndianRupee className="w-4 h-4" /></span>
              <p className="text-xs text-muted-foreground mt-3">Advance received this month</p>
              <p className="money-glow text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-300" data-testid="home-advances-month">{money(advancesThisMonth)}</p>
            </div>
            <div className="dis-stat rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-sky-50/40 p-4 sm:p-5 shadow-sm">
              <span className="dis-stat-icon text-sky-600 dark:text-sky-300 bg-sky-50 ring-1 ring-sky-200/70"><Clock className="w-4 h-4" /></span>
              <p className="text-xs text-muted-foreground mt-3">Advance pending</p>
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-0.5">{money(waitingAmount)}</p>
            </div>
          </section>
        )}

        {isLoading ? (
          <div className="h-40 rounded-2xl border bg-card animate-pulse" />
        ) : deals.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center" data-testid="deal-home-empty">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70"><Link2 className="h-5 w-5" /></span>
            <p className="font-semibold">No deals yet</p>
            <p className="text-sm text-muted-foreground mt-1">Your first one takes 2 minutes.</p>
          </section>
        ) : (
          GROUPS.map((g) => {
            const all = deals.filter((d) => g.stages.includes(d.stage));
            if (!all.length) return null;
            const SHOW = 8;
            const rows = all.slice(0, SHOW);
            return (
              <section key={g.key} className="space-y-2" data-testid={`deal-home-${g.key}`}>
                <div>
                  <h2 className="font-bold flex items-center gap-2.5 tracking-[-0.01em]">
                    <span className={`grid w-7 h-7 place-items-center rounded-lg ring-1 ${g.chip}`}><g.icon className={`w-4 h-4 ${g.tone}`} /></span>
                    {g.title}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">{all.length}</span>
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 ml-[38px]">{g.hint}</p>
                </div>
                <ul className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-sm divide-y divide-slate-100">
                  {rows.map((d) => (
                    <li key={d.id}>
                      <Link href={`/deals/${d.id}`} className="group flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors">
                        <div className="flex min-w-0 items-center gap-3">
                          <span aria-hidden className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold ring-1 ${g.pill}`}>{initials(d.client)}</span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{d.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{d.client}<span className="sm:hidden"> · {STAGE_LABEL[d.stage]}</span>{d.viewCount > 0 && d.stage === "sent" ? ` · opened ${d.viewCount}×` : ""}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className={`hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${g.pill}`}>{STAGE_LABEL[d.stage]}</span>
                          <span className="text-sm font-bold tabular-nums">{money(d.amountMinor)}</span>
                          <span className="grid h-7 w-7 place-items-center rounded-full text-slate-400 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700">
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                {all.length > SHOW && <Link href="/deals" className="text-sm font-semibold text-primary hover:underline">See all {all.length} in Deals</Link>}
              </section>
            );
          })
        )}
      </main>
      <BottomNav />
    </div>
  );
}
