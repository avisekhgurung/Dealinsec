/**
 * The deal's one link, from the freelancer's side: make it, send it on WhatsApp, see where the client is, and
 * confirm the advance once it's in their own account. Server: server/dealLink.ts. Rules: shared/deal-link.ts.
 */
import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, Ban, Check, Copy, ExternalLink, Link2, Loader2, MessageCircle, RotateCcw, Undo2, Wallet } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { trackEvent } from "@/lib/analytics";
import { formatMoney } from "@shared/money";
import { STAGE_LABEL, dealLinkMessage, whatsappShareUrl, balanceReminderMessage, type DealLinkStage } from "@shared/deal-link";
import { absoluteUrl, errorText, type DealLinkStatus, type PaymentDetails } from "@/lib/deal-link-api";
import { LINK_CREDITS_KEY, LinkCostLine, isNoCreditsError, useBuyCredits } from "@/components/link-credits";

const ADVANCE_CHOICES = [0, 25, 30, 50, 100] as const;

/** `amountFor`: the rupee amount beside each choice ("50% · ₹15,000"), once the price is known. */
export function AdvanceChoice({ value, onChange, idBase = "advance", amountFor }: { value: number; onChange: (n: number) => void; idBase?: string; amountFor?: (pct: number) => string }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Advance">
      {ADVANCE_CHOICES.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          id={`${idBase}-${n}`}
          onClick={() => onChange(n)}
          data-testid={`advance-choice-${n}`}
          className={`inline-flex h-9 items-center gap-1.5 px-3.5 rounded-full border text-sm font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 ${value === n ? "border-emerald-700 bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_2px_6px_-2px_rgb(5_150_105/0.5)]" : "border-slate-200 bg-white text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50"}`}
        >
          {value === n && <Check className="h-3.5 w-3.5" />}
          {n === 0 ? "No advance" : n === 100 ? "Full payment" : `${n}%`}
          {amountFor && n > 0 && <span className={`font-medium tabular-nums ${value === n ? "text-emerald-50" : "text-slate-500"}`}>· {amountFor(n)}</span>}
        </button>
      ))}
    </div>
  );
}

/** The same steps the client sees on their link, from the freelancer's side, so both screens tell one story. */
function LinkProgress({ stage, withAdvance }: { stage: DealLinkStage; withAdvance: boolean }) {
  const labels = withAdvance ? ["Sent", "Accepted", "Signed", "Advance in"] : ["Sent", "Accepted", "Signed"];
  const reached = { not_sent: 0, sent: 1, accepted: 2, signed: 3, advance_due: 3, advance_claimed: 3, advance_received: 4 }[stage];
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }} data-testid="deal-link-progress">
      {labels.map((label, i) => {
        const done = reached > i;
        const claimed = stage === "advance_claimed" && i === 3;
        return (
          <li key={label} className="min-w-0">
            <span className={`block h-1.5 rounded-full ${done ? "bg-gradient-to-r from-emerald-500 to-teal-500 dark:shadow-[0_0_12px_hsl(158_85%_50%/0.7)]" : claimed ? "bg-amber-400 animate-pulse" : "bg-slate-200"}`} />
            <span className={`mt-1.5 flex items-center gap-1 text-[11px] font-semibold truncate ${done ? "text-emerald-700 dark:text-emerald-300" : claimed ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"}`}>
              {done && <Check className="w-3 h-3 shrink-0" />}{claimed ? "Says paid" : label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function DealLinkPanel({ deal }: { deal: { id: number; brandName: string; dealTitle: string; dealAmountMinor: number; clientPhone?: string | null; advancePercent?: number | null } }) {
  const { toast } = useToast();
  const openBuy = useBuyCredits();
  const key = [`/api/deals/${deal.id}/deal-link`];
  const { data: st, isLoading } = useQuery<DealLinkStatus>({ queryKey: key });
  const { data: pay } = useQuery<PaymentDetails>({ queryKey: ["/api/payment-details"] });
  const [advance, setAdvance] = useState<number>(deal.advancePercent ?? 50);
  const [phone, setPhone] = useState<string>(deal.clientPhone ?? "");
  const [copied, setCopied] = useState(false);

  const refresh = (d: DealLinkStatus) => {
    queryClient.setQueryData(key, d);
    // The deal page's own queries (["/api/deals", id, …]), its invoices and Home's list all change with these actions.
    void queryClient.invalidateQueries({ queryKey: [`/api/deals/${deal.id}`] });
    void queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    void queryClient.invalidateQueries({ queryKey: ["/api/deal-links"] });
    void queryClient.invalidateQueries({ queryKey: ["/api/brand-invoices"] });
  };
  const make = useMutation({
    mutationFn: async (body: Record<string, unknown>) => (await apiRequest("POST", `/api/deals/${deal.id}/deal-link`, body)).json() as Promise<DealLinkStatus>,
    onSuccess: (d) => { refresh(d); void queryClient.invalidateQueries({ queryKey: LINK_CREDITS_KEY }); trackEvent("deal_link_created"); },
    onError: async (e, body) => {
      // No link credit left: offer to buy, then make the link straight away.
      if (isNoCreditsError(e)) { if (await openBuy({ empty: true })) make.mutate(body); return; }
      toast({ title: "Couldn't make the link", description: errorText(e), variant: "destructive" });
    },
  });
  const received = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${deal.id}/advance-received`)).json() as Promise<DealLinkStatus>,
    onSuccess: (d) => {
      refresh(d);
      void queryClient.invalidateQueries({ queryKey: ["/api/brand-invoices"] });
      toast({ title: "Advance saved", description: d.advancePercent >= 100 ? "Invoice marked paid. Your client sees it on their link." : "Advance invoice marked paid. Your client sees it on their link." });
      trackEvent("deal_link_advance_received");
    },
    onError: (e) => toast({ title: "Not recorded", description: errorText(e), variant: "destructive" }),
  });
  const balance = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${deal.id}/balance-invoice`)).json() as Promise<DealLinkStatus>,
    onSuccess: (d) => {
      refresh(d);
      toast({ title: "Balance invoice sent", description: `It is on your client's link, due in ${d.balanceDays} days, and emailed if they gave an email.` });
      trackEvent("deal_link_balance_invoice");
    },
    onError: (e) => toast({ title: "Balance invoice not made", description: errorText(e), variant: "destructive" }),
  });
  const cancel = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${deal.id}/deal-link/cancel`)).json() as Promise<DealLinkStatus>,
    onSuccess: (d) => {
      refresh(d);
      toast({ title: "Link cancelled", description: "It no longer opens. You can make a new link for this deal at no cost." });
      trackEvent("deal_link_cancelled");
    },
    onError: (e) => toast({ title: "Couldn't cancel the link", description: errorText(e), variant: "destructive" }),
  });
  const undo = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${deal.id}/advance-received/undo`)).json() as Promise<DealLinkStatus>,
    onSuccess: (d) => { refresh(d); void queryClient.invalidateQueries({ queryKey: ["/api/brand-invoices"] }); },
    onError: (e) => toast({ title: "Couldn't undo", description: errorText(e), variant: "destructive" }),
  });

  if (isLoading || !st) return <div className="h-24 rounded-2xl border bg-card animate-pulse" data-testid="deal-link-loading" />;

  const money = (m: number) => formatMoney(m, st.currency, st.locale);
  const noPayDetails = pay && !pay.upiId && !pay.paymentLink;
  const fullUrl = st.url ? absoluteUrl(st.url) : null;
  const msg = fullUrl ? dealLinkMessage({ clientName: deal.brandName, dealTitle: deal.dealTitle, url: fullUrl, advanceLabel: st.advanceMinor ? money(st.advanceMinor) : null }) : "";

  return (
    <section className="dis-hero rounded-3xl border bg-card p-5 sm:p-7 space-y-5" data-testid="deal-link-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"><Link2 className="w-3.5 h-3.5" /> Client link</p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">Quote, sign and advance in one link</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Client opens it, accepts, signs and pays the advance to you. No app, no login.</p>
        </div>
      </div>

      {noPayDetails && (
        <p className="text-sm rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20 p-3 flex items-start gap-2" data-testid="deal-link-no-pay">
          <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <span>Add your UPI ID so your client can pay the advance. <Link href="/settings?tab=organization#payment" className="font-semibold text-primary hover:underline">Add in Settings</Link></span>
        </p>
      )}

      {!st.url ? (
        <div className="space-y-4" data-testid="deal-link-make">
          <div className="space-y-1.5">
            <Label>Advance before you start</Label>
            <AdvanceChoice value={advance} onChange={setAdvance} />
            {advance > 0 && <p className="text-xs text-muted-foreground">{advance === 100 ? "Client pays full amount before you start." : `Client pays ${advance}% now, the rest later.`}</p>}
          </div>
          <div className="space-y-1.5 max-w-xs">
            <Label htmlFor="deal-link-phone">Client's WhatsApp number <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input id="deal-link-phone" inputMode="tel" placeholder="e.g. 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} data-testid="input-client-phone" />
          </div>
          <Button onClick={() => make.mutate({ advancePercent: advance, clientPhone: phone })} disabled={make.isPending} className="gradient-btn text-white" data-testid="button-make-deal-link">
            {make.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}Make the link
          </Button>
          <LinkCostLine />
        </div>
      ) : (
        <div className="space-y-4">
          <LinkProgress stage={st.stage} withAdvance={st.advancePercent > 0} />
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.stage === "advance_received" || st.stage === "signed" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" : st.stage === "advance_claimed" ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200" : "bg-muted text-foreground"}`} data-testid="deal-link-stage">
              {STAGE_LABEL[st.stage]}
            </span>
            {st.viewCount > 0 && <span className="text-xs text-muted-foreground">Opened {st.viewCount} {st.viewCount === 1 ? "time" : "times"}</span>}
            {st.signerName && <span className="text-xs text-muted-foreground">Signed by {st.signerName}</span>}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild className="bg-[#25D366] hover:bg-[#1fb857] text-white" data-testid="button-send-whatsapp">
              <a href={whatsappShareUrl(msg, deal.clientPhone ?? phone)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("deal_link_whatsapp")}>
                <MessageCircle className="w-4 h-4 mr-2" />Send on WhatsApp
              </a>
            </Button>
            <Button
              variant="outline"
              data-testid="button-copy-deal-link"
              onClick={async () => {
                try { await navigator.clipboard.writeText(fullUrl!); setCopied(true); setTimeout(() => setCopied(false), 1500); trackEvent("deal_link_copy"); }
                catch { toast({ title: "Copy this link", description: fullUrl! }); }
              }}
            >
              {copied ? <Check className="w-4 h-4 mr-2 text-emerald-600" /> : <Copy className="w-4 h-4 mr-2" />}{copied ? "Copied" : "Copy link"}
            </Button>
            <Button variant="ghost" asChild data-testid="button-preview-deal-link">
              <a href={st.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Preview</a>
            </Button>
            {!st.signedAt && (st.stage === "sent" || st.stage === "accepted") && (
              // Wrong person, or a change of mind: stop the link before anyone signs (server/dealLink.ts).
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="text-rose-700 hover:bg-rose-50 hover:text-rose-800" disabled={cancel.isPending} data-testid="button-cancel-deal-link">
                    {cancel.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Ban className="w-4 h-4 mr-2" />}Cancel link
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this link?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The client will not be able to open it. Anyone who tries sees "This link is no longer available" and is asked to contact you. They can't accept, sign or pay on it. You can make a new link for this deal later, at no cost.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep the link</AlertDialogCancel>
                    <AlertDialogAction className="bg-rose-600 text-white hover:bg-rose-700" onClick={() => cancel.mutate()} data-testid="button-confirm-cancel-link">Cancel link</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          {st.stale && st.stage !== "advance_received" && !st.signedAt && (
            <p className="text-sm rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20 p-3 flex items-start justify-between gap-3">
              <span>You changed the price. Your client still sees the old link.</span>
              <Button size="sm" variant="outline" onClick={() => make.mutate({ fresh: true })} disabled={make.isPending} data-testid="button-fresh-link">
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />New link
              </Button>
            </p>
          )}

          {st.advancePercent > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50/80 to-white p-4 sm:p-5 space-y-3 shadow-xs" data-testid="deal-link-advance">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm"><span className="money-glow text-lg font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">Advance {money(st.advanceMinor)}</span> <span className="text-muted-foreground">({st.advancePercent}%)</span>{st.balanceMinor > 0 && <span className="text-muted-foreground"> · balance {money(st.balanceMinor)}</span>}</p>
              </div>
              {st.advanceReceivedAt ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><Check className="w-4 h-4" /> Received {new Date(st.advanceReceivedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>
                    <p className="text-xs text-muted-foreground mt-0.5" data-testid="invoice-auto-note">Your client already has the paid invoice on their link (and by email, if they gave one).</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {fullUrl && (
                      <Button size="sm" className="bg-[#25D366] hover:bg-[#1fb857] text-white" asChild data-testid="button-send-invoice">
                        <a href={whatsappShareUrl(`Hi ${deal.brandName}, thank you, I received your ${money(st.advanceMinor)} ${st.advancePercent >= 100 ? "payment" : "advance"} for ${deal.dealTitle}. Your invoice is here:\n${fullUrl}`, deal.clientPhone ?? phone)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("deal_link_invoice_whatsapp")}>
                          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />Send invoice on WhatsApp
                        </a>
                      </Button>
                    )}
                    {st.balanceMinor > 0 && st.balanceInvoice && !st.balanceInvoice.paid && (
                      <Button size="sm" variant="outline" asChild data-testid="button-balance-reminder">
                        <a href={whatsappShareUrl(balanceReminderMessage({ clientName: deal.brandName, dealTitle: deal.dealTitle, balanceLabel: money(st.balanceMinor), url: fullUrl }), deal.clientPhone ?? phone)} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />Remind for balance
                        </a>
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => undo.mutate()} disabled={undo.isPending} data-testid="button-undo-advance"><Undo2 className="w-3.5 h-3.5 mr-1.5" />Undo</Button>
                  </div>
                  {st.balanceMinor > 0 && (
                    <div className="w-full border-t pt-3 mt-1" data-testid="deal-link-balance">
                      {st.balanceInvoice ? (
                        <p className="text-sm" data-testid="text-balance-invoice">
                          Balance invoice <span className="font-semibold">{st.balanceInvoice.number}</span> · {money(st.balanceMinor)}
                          {st.balanceInvoice.paid ? <span className="text-emerald-700 dark:text-emerald-300 font-semibold"> · paid</span>
                            : st.balanceInvoice.dueDate ? <span className="text-muted-foreground"> · due {new Date(`${st.balanceInvoice.dueDate}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span> : null}
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          <Button size="sm" onClick={() => balance.mutate()} disabled={balance.isPending} className="gradient-btn text-white" data-testid="button-work-delivered">
                            {balance.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Check className="w-3.5 h-3.5 mr-1.5" />}Work delivered: send balance invoice
                          </Button>
                          <p className="text-xs text-muted-foreground">Tap after you hand over the work. Your client gets the {money(st.balanceMinor)} balance invoice, due in {st.balanceDays} days, as the agreement says.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : st.stage === "advance_due" || st.stage === "advance_claimed" ? (
                <div className="space-y-2">
                  {st.advanceClaimedAt && (
                    <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-gradient-to-b from-amber-50 to-amber-50/40 p-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-amber-600 ring-1 ring-amber-200 shadow-xs"><Wallet className="h-4 w-4" /></span>
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Client says they paid. Check your bank or UPI app first.</p>
                        {st.advanceClaimRef && (
                          <p className="text-sm text-slate-700 dark:text-neutral-300 flex flex-wrap items-center gap-x-2 gap-y-1" data-testid="text-advance-claim-ref">
                            UPI transaction ID
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold tabular-nums text-slate-900 ring-1 ring-slate-200 break-all">
                              {st.advanceClaimRef}
                              <button
                                type="button"
                                aria-label="Copy transaction ID"
                                className="text-slate-400 hover:text-slate-700"
                                onClick={async () => { try { await navigator.clipboard.writeText(st.advanceClaimRef!); toast({ title: "Transaction ID copied" }); } catch { /* it's on screen */ } }}
                                data-testid="button-copy-claim-ref"
                              ><Copy className="h-3.5 w-3.5" /></button>
                            </span>
                            <span className="text-xs text-slate-500">Search it in your bank app.</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  <Button onClick={() => received.mutate()} disabled={received.isPending} variant={st.advanceClaimedAt ? "default" : "outline"} className={st.advanceClaimedAt ? "gradient-btn text-white" : ""} data-testid="button-advance-received">
                    {received.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wallet className="w-4 h-4 mr-2" />}Advance received
                  </Button>
                  <p className="text-xs text-muted-foreground">Tap only after the money reaches your bank.</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="text-advance-after-sign">You can confirm the advance after your client signs.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
