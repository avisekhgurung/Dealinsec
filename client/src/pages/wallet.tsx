/**
 * Credits & usage: what the plan includes and how much of it is used, the credits you bought, what happened to them,
 * and how to buy more. Everything shown is the server's own count (GET /api/credits/wallet); nothing is computed from
 * a number the browser holds.
 *
 * The plan's allowance is a ROLLING window, not a calendar month: each search or draft frees up on its own, a window
 * after it was used. So there is no single "reset date": each allowance says when its earliest counted use passes the
 * window, which is the honest "next one frees up".
 */
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Crown, History, Info, PenLine, Radar, ReceiptIndianRupee as Receipt, Sparkles, Wallet as WalletIcon, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/load-error";
import { TopUpPacks } from "@/components/credits/top-up";
import { USAGE_URL, WALLET_URL } from "@/lib/credit-keys";
import { creditNoun, dayLabel, expiryNote, featureStatus, LEDGER_LABEL, type Allowance, type CreditKind, type CreditsView, type WarnView } from "@/lib/credits";
import { formatRupees } from "@/hooks/use-plan-prices";
import { cn } from "@/lib/utils";

interface Wallet {
  asOf: string;
  windowDays: number;
  plan: { tier: string; label: string; searches: Allowance | null; drafts: Allowance | null; windowDays: number } | null;
  credits: CreditsView;
  lots: { id: number; kind: CreditKind; units: number; remaining: number; source: string; expiresAt: string | null; createdAt: string; expired: boolean }[];
  ledger: { id: number; kind: CreditKind; delta: number; reason: string; note: string | null; createdAt: string }[];
  purchases: { orderId: string; kind: CreditKind; units: number; priceRupees: number; status: string; createdAt: string | null; completedAt: string | null }[];
  warn: WarnView;
}

const STATUS_LABEL: Record<string, string> = { completed: "Paid", pending: "Not completed", failed: "Failed", refunded: "Refunded", needs_review: "Under review" };
const SOURCE_LABEL: Record<string, string> = { purchase: "Bought", admin_grant: "Added by DealInSec" };

/** Researched leads left in the rolling window, the number a plan is sold by (the server's own count, GET /api/outbound/usage). */
function LeadsHero({ a, label, windowDays }: { a: Allowance; label: string; windowDays: number }) {
  const r = 30, c = 2 * Math.PI * r;
  const left = a.limit > 0 ? Math.max(0, Math.min(1, a.remaining / a.limit)) : 0;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-700 to-teal-800 p-5 text-white shadow-lg shadow-emerald-900/20 sm:p-6" data-testid="wallet-leads">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex flex-wrap items-center gap-5">
        <span className="relative flex h-20 w-20 shrink-0 items-center justify-center" aria-hidden>
          <svg viewBox="0 0 72 72" className="h-20 w-20 -rotate-90">
            <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" className="stroke-white/15" />
            <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left)} className={a.remaining === 0 ? "stroke-amber-300" : "stroke-white"} />
          </svg>
          <span className="absolute text-2xl font-extrabold tabular-nums">{a.remaining}</span>
        </span>
        <div className="min-w-0 flex-1 basis-52">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">{label !== "Free plan" && <Crown className="h-3 w-3 text-amber-300" aria-hidden />}{label}</p>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight">{a.remaining === 1 ? "Researched lead left" : "Researched leads left"} <span className="text-base font-semibold text-emerald-100/80">· {a.remaining} of {a.limit} in your plan</span></p>
          <p className="mt-0.5 text-sm text-emerald-50/80">
            {a.nextFreesAt ? <>The next one frees up on {dayLabel(a.nextFreesAt)}, {windowDays} days after your earliest counted one.</> : a.used > 0 ? <>Each frees up {windowDays} days after it was used.</> : <>None used yet: each company a search researches in depth counts as one.</>}
          </p>
        </div>
        <Link href={a.remaining > 0 ? "/outbound" : "/pricing"} className="w-full sm:w-auto">
          <Button className="w-full shrink-0 bg-white font-bold text-emerald-800 hover:bg-emerald-50 sm:w-auto" data-testid="wallet-leads-cta">
            {a.remaining > 0 ? <><Radar className="mr-1.5 h-4 w-4" />Find clients</> : <><Sparkles className="mr-1.5 h-4 w-4" />Get more leads</>}
          </Button>
        </Link>
      </div>
    </section>
  );
}

function AllowanceCard({ kind, label, a, credits, warn, windowDays }: { kind: CreditKind; label: string; a: Allowance | null | undefined; credits: CreditsView; warn: WarnView; windowDays: number }) {
  const status = featureStatus(a, credits[kind], warn);
  const unavailable = !a || !status;
  return (
    <Card className="rounded-3xl border bg-card shadow-sm" data-testid={`wallet-allowance-${kind}`}>
      <CardContent className="space-y-2.5 p-5">
        <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight">{kind === "search" ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><Radar className="h-4 w-4" /></span> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><PenLine className="h-4 w-4" /></span>}{label} included in your plan</p>
        {unavailable ? <p className="text-sm text-muted-foreground">Couldn&apos;t be counted just now.</p> : (
          <>
            <p className="text-3xl font-extrabold tabular-nums leading-tight tracking-tight">{a!.remaining}<span className="text-sm font-normal text-muted-foreground"> of {a!.limit} left</span></p>
            <span className="block h-2 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", status!.state === "warn" ? "bg-amber-500" : status!.state === "ok" ? "bg-gradient-to-r from-emerald-500 to-teal-500" : status!.state === "credits" ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${status!.percent}%` }} /></span>
            <p className="text-xs text-muted-foreground" data-testid={`wallet-reset-${kind}`}>
              {a!.nextFreesAt
                ? <>The next one frees up on {dayLabel(a!.nextFreesAt)}, {windowDays} days after your earliest counted use.</>
                : a!.used > 0 ? <>Each use frees up {windowDays} days after it was used.</> : <>Nothing used yet.</>}
            </p>
            {status!.state === "warn" && <p className="text-xs font-medium text-amber-700 dark:text-amber-400" role="status">You&apos;ve used {status!.percent}% of this allowance.</p>}
            {status!.state === "credits" && <p className="text-xs font-medium text-muted-foreground" role="status">Used up: purchased credits pay for the next one.</p>}
            {status!.state === "out" && <p className="text-xs font-medium text-amber-700 dark:text-amber-400" role="status">Used up. Only this is paused: buy extra below, or wait for the next one to free up.</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function WalletPage() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery<{ wallet: Wallet }>({ queryKey: [WALLET_URL], retry: false, staleTime: 15_000 });
  const w = data?.wallet;
  const unlimited = w?.plan?.tier === "unlimited";
  // The researched-leads allowance lives on the usage count (the wallet counts searches and drafts, what credits buy).
  const usage = useQuery<{ usage: { plan: { label: string; prospects: Allowance | null } | null } }>({ queryKey: [USAGE_URL], retry: false, staleTime: 15_000 });
  const leads = usage.data?.usage?.plan?.prospects ?? null;

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="flex items-center gap-3 px-4 py-3 lg:mx-auto lg:max-w-[1100px] lg:px-8 lg:py-5">
          <Link href="/settings?tab=subscription"><Button variant="ghost" size="icon" data-testid="button-back"><ArrowLeft className="h-5 w-5" /></Button></Link>
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25 sm:flex" aria-hidden><WalletIcon className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-tight tracking-tight lg:text-2xl">Credits &amp; usage</h1>
            <p className="text-xs text-muted-foreground lg:text-sm">{w?.plan ? w.plan.label : "Your workspace"} · what your plan includes, what you've used, and top-ups</p>
          </div>
        </div>
      </header>

      <main className="space-y-5 p-4 lg:mx-auto lg:max-w-[1100px] lg:px-8 lg:py-6">
        {isLoading && <div className="space-y-3" data-testid="wallet-loading"><Skeleton className="h-32 w-full rounded-3xl" /><Skeleton className="h-32 w-full rounded-3xl" /></div>}
        {isError && <Card className="rounded-3xl border bg-card shadow-sm"><LoadError what="your credits" onRetry={() => void refetch()} retrying={isFetching} /></Card>}

        {w && (
          <>
            {!unlimited && leads && <LeadsHero a={leads} label={usage.data?.usage?.plan?.label ?? w.plan?.label ?? "Your plan"} windowDays={w.windowDays} />}

            <section className="rounded-3xl border border-sky-200/70 bg-sky-50/50 px-5 py-4 dark:border-sky-900/50 dark:bg-sky-950/20" aria-label="How credits work">
              <p className="flex items-start gap-3 text-sm text-muted-foreground" data-testid="wallet-explainer">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300" aria-hidden><Info className="h-4 w-4" /></span>
                <span>
                  One completed Client Radar search uses 1 search credit; one AI draft that was written and saved uses 1 draft credit. Your plan&apos;s own allowance is used first, then credits you bought.
                  Editing, copying, viewing and sending drafts, and everything saved in your workspace, are free. A search that stops before searching, or a draft that fails, uses nothing.
                  Your plan&apos;s allowance is counted over a rolling {w.windowDays} days, so each use frees up on its own date instead of on the 1st.
                </span>
              </p>
            </section>

            {unlimited ? (
              <Card className="rounded-3xl border bg-card shadow-sm"><CardContent className="p-5 text-sm" data-testid="wallet-unlimited">This workspace has no monthly limits on searches or AI drafts, so it never spends credits. The top-up packs below are what every other workspace sees; buying one here only tests the checkout.</CardContent></Card>
            ) : (
                <section className="grid gap-3 md:grid-cols-2" aria-label="Plan allowance">
                  <AllowanceCard kind="search" label="Client Radar searches" a={w.plan?.searches} credits={w.credits} warn={w.warn} windowDays={w.windowDays} />
                  <AllowanceCard kind="draft" label="AI drafts" a={w.plan?.drafts} credits={w.credits} warn={w.warn} windowDays={w.windowDays} />
                </section>
            )}
              <>
                <section id="boosters" className="scroll-mt-24 space-y-3" aria-label="Top-up packs and purchased credits">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-amber-950 shadow-sm shadow-amber-500/30" aria-hidden><Zap className="h-5 w-5" /></span>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight">Top-up packs</h2>
                      <p className="text-xs text-muted-foreground">Ran out before the month did? Add searches or drafts without changing your plan. Credits you bought show here too.</p>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {(["search", "draft"] as CreditKind[]).map((k) => (
                      <Card key={k} className="relative overflow-hidden rounded-3xl border border-amber-300/50 bg-card shadow-sm dark:border-amber-700/40" data-testid={`wallet-credits-${k}`}>
                        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-400/[0.07] via-transparent to-transparent" />
                        <CardContent className="relative space-y-3 p-5">
                          <div>
                            <p className="flex items-center gap-2.5 text-sm font-bold tracking-tight">{k === "search" ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><Radar className="h-4 w-4" /></span> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><PenLine className="h-4 w-4" /></span>}{k === "search" ? "Search credits" : "AI draft credits"}</p>
                            <p className="mt-2 text-3xl font-extrabold tabular-nums leading-tight tracking-tight" data-testid={`wallet-balance-${k}`}>{w.credits[k].balance}<span className="text-sm font-normal text-muted-foreground"> {creditNoun(k, w.credits[k].balance)} left</span></p>
                            <p className="text-xs text-muted-foreground">
                              {w.credits[k].balance === 0 ? "None right now." : <>Used after your plan&apos;s {k === "search" ? "searches" : "drafts"}; each use costs {w.credits[k].cost}.{expiryNote(w.credits[k].nextExpiry)}</>}
                            </p>
                          </div>
                          <TopUpPacks kind={k} />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>

                {w.lots.length > 0 && (
                  <section className="space-y-3 rounded-3xl border bg-card shadow-sm p-5" aria-label="Credit lots">
                    <h2 className="flex items-center gap-2.5 text-base font-bold tracking-tight"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><History className="h-4 w-4" /></span>Where your credits came from</h2>
                    <div className="-mx-5 overflow-x-auto px-5">
                      <table className="w-full min-w-[34rem] text-sm" data-testid="wallet-lots">
                        <thead><tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground"><th className="py-1.5 pr-3 font-medium">Credits</th><th className="px-2 py-1.5 font-medium">Source</th><th className="px-2 py-1.5 text-right font-medium">Left</th><th className="px-2 py-1.5 font-medium">Added</th><th className="px-2 py-1.5 font-medium">Expires</th></tr></thead>
                        <tbody>
                          {w.lots.map((l) => (
                            <tr key={l.id} className="border-b last:border-0">
                              <td className="py-1.5 pr-3">{l.units} {creditNoun(l.kind, l.units)}</td>
                              <td className="px-2 py-1.5">{SOURCE_LABEL[l.source] ?? l.source}</td>
                              <td className="px-2 py-1.5 text-right tabular-nums">{l.expired ? 0 : l.remaining}</td>
                              <td className="px-2 py-1.5">{dayLabel(l.createdAt)}</td>
                              <td className="px-2 py-1.5">{l.expiresAt ? (l.expired ? <span className="text-amber-700 dark:text-amber-400">Expired {dayLabel(l.expiresAt)}</span> : dayLabel(l.expiresAt)) : "Never"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {w.purchases.length > 0 && (
                  <section className="space-y-3 rounded-3xl border bg-card shadow-sm p-5" aria-label="Purchase history">
                    <h2 className="flex items-center gap-2.5 text-base font-bold tracking-tight"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><Receipt className="h-4 w-4" /></span>Purchases</h2>
                    <div className="-mx-5 overflow-x-auto px-5">
                      <table className="w-full min-w-[30rem] text-sm" data-testid="wallet-purchases">
                        <thead><tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground"><th className="py-1.5 pr-3 font-medium">Date</th><th className="px-2 py-1.5 font-medium">Pack</th><th className="px-2 py-1.5 text-right font-medium">Amount</th><th className="px-2 py-1.5 font-medium">Status</th></tr></thead>
                        <tbody>
                          {w.purchases.map((p) => (
                            <tr key={p.orderId} className="border-b last:border-0">
                              <td className="py-1.5 pr-3">{p.createdAt ? dayLabel(p.createdAt) : "–"}</td>
                              <td className="px-2 py-1.5">{p.units} {creditNoun(p.kind, p.units)}</td>
                              <td className="px-2 py-1.5 text-right tabular-nums">{formatRupees(p.priceRupees)}</td>
                              <td className="px-2 py-1.5">{STATUS_LABEL[p.status] ?? p.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                <section className="space-y-3 rounded-3xl border bg-card shadow-sm p-5" aria-label="Credit history">
                  <h2 className="flex items-center gap-2.5 text-base font-bold tracking-tight"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden><History className="h-4 w-4" /></span>Credit history</h2>
                  {w.ledger.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="wallet-ledger-empty">No credits bought or used yet.</p> : (
                    <div className="-mx-5 overflow-x-auto px-5">
                      <table className="w-full min-w-[30rem] text-sm" data-testid="wallet-ledger">
                        <thead><tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground"><th className="py-1.5 pr-3 font-medium">Date</th><th className="px-2 py-1.5 font-medium">What happened</th><th className="px-2 py-1.5 font-medium">Credits</th><th className="px-2 py-1.5 text-right font-medium">Change</th></tr></thead>
                        <tbody>
                          {w.ledger.map((r) => (
                            <tr key={r.id} className="border-b last:border-0">
                              <td className="py-1.5 pr-3">{dayLabel(r.createdAt)}</td>
                              <td className="px-2 py-1.5">{LEDGER_LABEL[r.reason] ?? r.reason}{r.note ? <span className="text-muted-foreground"> · {r.note}</span> : null}</td>
                              <td className="px-2 py-1.5">{r.kind === "search" ? "Search" : "AI draft"}</td>
                              <td className={cn("px-2 py-1.5 text-right tabular-nums font-medium", r.delta < 0 ? "text-muted-foreground" : "text-emerald-700 dark:text-emerald-400")}>{r.delta > 0 ? `+${r.delta}` : r.delta}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
          </>
        )}
      </main>
    </div>
  );
}
