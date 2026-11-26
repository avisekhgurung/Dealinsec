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

const GROUPS: { key: string; title: string; hint: string; stages: DealLinkStage[]; icon: typeof Clock; tone: string }[] = [
  { key: "action", title: "Check your bank", hint: "Client says they paid. Check, then confirm.", stages: ["advance_claimed"], icon: Wallet, tone: "text-amber-600" },
  { key: "waiting", title: "Waiting for client", hint: "Sent. Client still has to accept, sign or pay.", stages: ["sent", "accepted", "advance_due"], icon: Clock, tone: "text-sky-600" },
  { key: "done", title: "Ready to start work", hint: "Signed and advance received.", stages: ["advance_received", "signed"], icon: CheckCircle2, tone: "text-emerald-600" },
  { key: "notsent", title: "Not sent yet", hint: "Open one to make its link and send on WhatsApp.", stages: ["not_sent"], icon: Link2, tone: "text-muted-foreground" },
];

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

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <main className="px-4 py-6 lg:py-10 max-w-4xl mx-auto space-y-6">
        <section className="rounded-3xl border bg-gradient-to-br from-emerald-500/10 via-card to-card p-6 sm:p-8" data-testid="deal-home-hero">
          <p className="text-sm text-muted-foreground">{first ? `Hi ${first}` : "Welcome"}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 text-balance">Client said yes? Send one link.</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">Client accepts, signs and pays the advance to you. Then you start work, safely.</p>
          {canCreate && (
            <Button asChild size="lg" className="gradient-btn text-white mt-5 h-12 px-6" data-testid="button-home-new-deal">
              <Link href="/deals/new"><Plus className="w-5 h-5 mr-2" />New link</Link>
            </Button>
          )}
          {pay && !pay.upiId && !pay.paymentLink && (
            <p className="text-sm mt-4"><Link href="/settings?tab=organization#payment" className="font-semibold text-primary hover:underline">Add your UPI ID</Link> <span className="text-muted-foreground">so clients can pay the advance.</span></p>
          )}
        </section>

        {deals.length > 0 && (
          <section className="grid grid-cols-2 gap-3" aria-label="This month">
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5" />Advance received this month</p>
              <p className="text-xl font-bold tabular-nums mt-1" data-testid="home-advances-month">{money(advancesThisMonth)}</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Advance pending</p>
              <p className="text-xl font-bold tabular-nums mt-1">{money(waitingAmount)}</p>
            </div>
          </section>
        )}

        {isLoading ? (
          <div className="h-40 rounded-2xl border bg-card animate-pulse" />
        ) : deals.length === 0 ? (
          <section className="rounded-2xl border border-dashed p-6 text-center" data-testid="deal-home-empty">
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
                  <h2 className="font-semibold flex items-center gap-2"><g.icon className={`w-4 h-4 ${g.tone}`} />{g.title} <span className="text-muted-foreground font-normal">({all.length})</span></h2>
                  <p className="text-xs text-muted-foreground">{g.hint}</p>
                </div>
                <ul className="rounded-2xl border bg-card divide-y">
                  {rows.map((d) => (
                    <li key={d.id}>
                      <Link href={`/deals/${d.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{d.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{d.client} · {STAGE_LABEL[d.stage]}{d.viewCount > 0 && d.stage === "sent" ? ` · opened ${d.viewCount}×` : ""}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold tabular-nums">{money(d.amountMinor)}</span>
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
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
