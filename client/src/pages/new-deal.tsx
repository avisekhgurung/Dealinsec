/**
 * Quick "New deal": four short steps, then ONE link the freelancer sends on WhatsApp. The client opens it, accepts
 * the quote, signs the agreement and pays the advance straight to the freelancer (server/dealLink.ts).
 *
 * The full form (client/src/pages/create-deal.tsx) is still there behind "More options", and it takes over by
 * itself whenever this page is opened with something to prefill (a ?type= / ?next= link, or a deal started before
 * sign-up), so none of those entry points change.
 */
import { lazy, Suspense, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Camera, Check, Clapperboard, Code2, Copy, ExternalLink, FileText, Globe, Loader2, MessageCircle, Megaphone, PenTool, Plus, Sparkles, Target, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BottomNav } from "@/components/bottom-nav";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useMoney } from "@/hooks/use-locale";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { trackEvent } from "@/lib/analytics";
import { hasPendingDealPrefill } from "@/lib/deal-prefill";
import { memberCan } from "@shared/permissions";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { DEAL_TEMPLATES, buildDealTerms, addDaysIso, type DealTemplate } from "@shared/deal-templates";
import { advanceFor, dealLinkMessage, whatsappShareUrl, normalizeClientPhone, normalizeUpiId } from "@shared/deal-link";
import { AdvanceChoice } from "@/components/deal-link/deal-link-panel";

const TEMPLATE_ICON: Record<string, LucideIcon> = { website: Globe, logo: PenTool, video: Clapperboard, social: Megaphone, photography: Camera, writing: FileText, app: Code2, ads: Target, custom: Sparkles };
import { absoluteUrl, errorText, type DealLinkStatus, type PaymentDetails } from "@/lib/deal-link-api";

const CreateDealPage = lazy(() => import("@/pages/create-deal"));

type Row = { id: string; platform: string; contentType: string; quantity: number; frequency: string };
const rowId = () => Math.random().toString(36).slice(2, 10);
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function StepDots({ step }: { step: number }) {
  const labels = ["Work", "Client", "Price", "Send"];
  return (
    <ol className="flex items-center gap-2 mb-6" aria-label="Steps">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2 min-w-0">
          <span className={`w-6 h-6 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center ${step > i + 1 ? "bg-emerald-600 text-white" : step === i + 1 ? "border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300" : "border border-border text-muted-foreground"}`}>
            {step > i + 1 ? <Check className="w-3.5 h-3.5" /> : i + 1}
          </span>
          <span className={`hidden sm:inline text-xs font-semibold ${step === i + 1 ? "" : "text-muted-foreground"}`}>{l}</span>
          {i < labels.length - 1 && <span className="w-4 sm:w-8 h-px bg-border" />}
        </li>
      ))}
    </ol>
  );
}

function QuickNewDeal() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const fmt = useMoney();
  const canCreate = memberCan(user as any, "deals.create");
  const canEditOrg = memberCan(user as any, "org.settings");
  const { data: pay } = useQuery<PaymentDetails>({ queryKey: ["/api/payment-details"] });

  const [step, setStepRaw] = useState(1);
  const setStep = (n: number) => { setStepRaw(n); window.scrollTo({ top: 0 }); };
  const [tpl, setTpl] = useState<DealTemplate | null>(null);
  const [client, setClient] = useState("");
  const [title, setTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [days, setDays] = useState(14);
  const [revisions, setRevisions] = useState(2);
  const [notIncluded, setNotIncluded] = useState("");
  const [price, setPrice] = useState("");
  const [advance, setAdvance] = useState(50);
  const [upi, setUpi] = useState("");
  const [result, setResult] = useState<{ dealId: number; link: DealLinkStatus } | null>(null);
  const [copied, setCopied] = useState(false);

  const pick = (t: DealTemplate) => {
    setTpl(t);
    setRows(t.deliverables.map((d) => ({ ...d, id: rowId() })));
    setDays(t.days);
    setRevisions(t.revisions);
    setNotIncluded(t.notIncluded);
    setAdvance(t.advancePercent);
    setStep(2);
  };

  const priceNum = Number(price.replace(/[, ]/g, ""));
  const priceOk = Number.isFinite(priceNum) && priceNum > 0;
  const priceMinor = useMemo(() => { try { return priceOk && fmt.ready ? fmt.minor(priceNum) : 0; } catch { return 0; } }, [priceOk, priceNum, fmt]);
  const adv = priceMinor ? advanceFor(priceMinor, advance, fmt.currency) : null;
  const phoneBad = phone.trim() !== "" && normalizeClientPhone(phone) === undefined;
  const needsUpi = !!pay && !pay.upiId && !pay.paymentLink && advance > 0 && fmt.currency === "INR";
  const upiBad = upi.trim() !== "" && normalizeUpiId(upi) === undefined;
  const rowsOk = rows.length > 0 && rows.every((r) => r.contentType.trim() && r.quantity >= 1);

  const create = useMutation({
    mutationFn: async () => {
      if (needsUpi && upi.trim() && canEditOrg) {
        const saved = await (await apiRequest("PUT", "/api/payment-details", { upiId: upi, payeeName: null, paymentLink: null })).json();
        queryClient.setQueryData(["/api/payment-details"], saved);
      }
      const start = todayIso();
      const terms = buildDealTerms({ advancePercent: advance, revisions, notIncluded });
      const deal = await (await apiRequest("POST", "/api/deals", {
        brandName: client.trim(),
        dealTitle: title.trim() || tpl?.titleHint || "Project",
        dealType: tpl?.dealType ?? "Custom",
        ...(tpl?.serviceCategory ? { serviceCategory: tpl.serviceCategory } : {}),
        dealAmountMinor: fmt.minor(priceNum),
        currency: fmt.currency,
        startDate: start,
        endDate: addDaysIso(start, Math.max(1, days)),
        deliverables: rows.map((r) => ({ id: r.id, platform: r.platform || "Service", contentType: r.contentType.trim(), quantity: r.quantity, frequency: r.frequency || "One-time" })),
        deliverableMode: "all",
        standardTermIds: terms.standardTermIds,
        customTerms: terms.customTerms,
        advancePercent: advance,
        clientPhone: phone.trim() || null,
      })).json();
      const link = await (await apiRequest("POST", `/api/deals/${deal.id}/deal-link`, {})).json() as DealLinkStatus;
      return { dealId: deal.id as number, link };
    },
    onSuccess: (r) => {
      setResult(r);
      window.scrollTo({ top: 0 });
      void queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      trackEvent("quick_deal_created", { template: tpl?.id ?? "none", advance });
    },
    onError: (e) => toast({ title: "Not created", description: errorText(e), variant: "destructive" }),
  });

  if (!canCreate) {
    return <p className="text-sm text-muted-foreground">You can't create deals. Ask your account owner.</p>;
  }

  if (result) {
    const url = result.link.url ? absoluteUrl(result.link.url) : "";
    const msg = dealLinkMessage({ clientName: client, dealTitle: title || tpl?.titleHint || "the project", url, advanceLabel: adv ? fmt.money(adv.advanceMinor) : null });
    return (
      <div className="space-y-5" data-testid="quick-deal-done">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-5">
          <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5"><Check className="w-4 h-4" /> Your link is ready</p>
          <p className="text-sm text-emerald-900/80 dark:text-emerald-100/80 mt-1">Send it to {client}. They can accept, sign{adv ? ` and pay ${fmt.money(adv.advanceMinor)} advance` : ""} from their phone.</p>
          <p className="mt-3 text-xs font-mono break-all bg-background/70 rounded-lg px-3 py-2 border" data-testid="text-deal-link">{url}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button asChild size="lg" className="bg-[#25D366] hover:bg-[#1fb857] text-white" data-testid="button-quick-whatsapp">
            <a href={whatsappShareUrl(msg, phone)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("deal_link_whatsapp")}><MessageCircle className="w-4 h-4 mr-2" />Send on WhatsApp</a>
          </Button>
          <Button size="lg" variant="outline" data-testid="button-quick-copy" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { toast({ title: "Copy this link", description: url }); }
          }}>
            {copied ? <Check className="w-4 h-4 mr-2 text-emerald-600" /> : <Copy className="w-4 h-4 mr-2" />}{copied ? "Copied" : "Copy link"}
          </Button>
          <Button size="lg" variant="ghost" asChild><a href={result.link.url ?? "#"} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Preview</a></Button>
        </div>
        <Button variant="ghost" className="px-0 text-primary" onClick={() => setLocation(`/deals/${result.dealId}`)} data-testid="button-open-deal">Track this deal →</Button>
      </div>
    );
  }

  return (
    <div>
      <StepDots step={step} />

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">What's the work?</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Pick one. You can change anything later.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {DEAL_TEMPLATES.map((t) => (
              <button key={t.id} type="button" onClick={() => pick(t)} data-testid={`template-${t.id}`}
                className={`${t.id === "custom" ? "sm:col-span-2 " : ""}group text-left rounded-2xl border bg-card p-4 flex items-center gap-3.5 hover:border-emerald-500 dark:hover:border-emerald-400/50 hover:bg-emerald-50/40 dark:hover:bg-emerald-400/[0.05] hover:-translate-y-0.5 dark:hover:shadow-[0_12px_32px_-14px_hsl(158_85%_45%/0.55)] transition-all min-h-[76px]`}>
                {(() => { const Icon = TEMPLATE_ICON[t.id] ?? Sparkles; return (
                  <span className="dis-stat-icon !w-11 !h-11 !rounded-xl shrink-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 transition-colors group-hover:bg-emerald-500/20"><Icon className="w-5 h-5" /></span>
                ); })()}
                <span className="min-w-0">
                  <span className="block font-bold">{t.label}</span>
                  <span className="block text-sm text-muted-foreground mt-0.5">{t.blurb}</span>
                </span>
              </button>
            ))}
          </div>
          {/* The long form (11 billing types) is hidden while the one link is the product: the cards above cover one
              price plus an advance, monthly work included. It stays at /deals/new/full and for prefilled deals. */}
          {!CLIENT_FINDER_HIDDEN && (
            <p className="text-xs text-muted-foreground">Monthly or hourly work? <Link href="/deals/new/full" className="font-semibold text-primary hover:underline">Use the full form</Link></p>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 max-w-md">
          <h2 className="text-xl font-bold">Who is it for?</h2>
          <div className="space-y-1.5">
            <Label htmlFor="qd-client">Client or business name</Label>
            <Input id="qd-client" value={client} onChange={(e) => setClient(e.target.value)} placeholder="e.g. Asha Clinic" autoFocus data-testid="input-quick-client" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qd-title">Project name</Label>
            <Input id="qd-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tpl?.titleHint} data-testid="input-quick-title" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qd-phone">Client's WhatsApp number <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input id="qd-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98765 43210" data-testid="input-quick-phone" />
            {phoneBad ? <p className="text-xs text-rose-600">Use numbers only. Add country code if outside India.</p> : <p className="text-xs text-muted-foreground">To open their WhatsApp chat directly.</p>}
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="w-4 h-4 mr-1.5" />Back</Button>
            <Button className="gradient-btn text-white" disabled={client.trim().length < 2 || phoneBad} onClick={() => setStep(3)} data-testid="button-quick-next-2">Next<ArrowRight className="w-4 h-4 ml-1.5" /></Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">Work and price</h2>
          <div className="space-y-2">
            <Label>What you will deliver</Label>
            {rows.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2">
                <Input aria-label="Quantity" type="number" min={1} className="w-20" value={r.quantity} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, quantity: Math.max(1, parseInt(e.target.value) || 1) } : x))} />
                <Input aria-label="Deliverable" value={r.contentType} placeholder="e.g. Landing page design" onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, contentType: e.target.value } : x))} data-testid={`input-deliverable-${i}`} />
                {rows.length > 1 && <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></Button>}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setRows([...rows, { id: rowId(), platform: rows[0]?.platform || "Service", contentType: "", quantity: 1, frequency: "One-time" }])}><Plus className="w-4 h-4 mr-1" />Add another</Button>
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="qd-days">Delivery in (days)</Label>
              <Input id="qd-days" type="number" min={1} max={365} value={days} onChange={(e) => setDays(Math.max(1, Math.min(365, parseInt(e.target.value) || 1)))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qd-rev">Changes included</Label>
              <Input id="qd-rev" type="number" min={0} max={10} value={revisions} onChange={(e) => setRevisions(Math.max(0, Math.min(10, parseInt(e.target.value) || 0)))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qd-ni">Not included <span className="text-muted-foreground font-normal">(saves you from free extra work)</span></Label>
            <Textarea id="qd-ni" rows={2} value={notIncluded} onChange={(e) => setNotIncluded(e.target.value)} placeholder="e.g. hosting fees, writing the content" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <Label htmlFor="qd-price">Total price ({fmt.currency})</Label>
            <Input id="qd-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 30000" data-testid="input-quick-price" />
          </div>
          <div className="space-y-1.5">
            <Label>Advance before you start</Label>
            <AdvanceChoice value={advance} onChange={setAdvance} idBase="qd-adv" />
            {adv && <p className="text-sm text-muted-foreground">Advance <span className="font-semibold text-foreground">{fmt.money(adv.advanceMinor)}</span>{adv.balanceMinor > 0 ? <> · balance {fmt.money(adv.balanceMinor)} after work</> : null}</p>}
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="w-4 h-4 mr-1.5" />Back</Button>
            <Button className="gradient-btn text-white" disabled={!priceOk || !rowsOk || !fmt.ready} onClick={() => setStep(4)} data-testid="button-quick-next-3">Review<ArrowRight className="w-4 h-4 ml-1.5" /></Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-5 max-w-xl">
          <h2 className="text-xl font-bold">Check and send</h2>
          <div className="rounded-2xl border bg-card p-4 space-y-2 text-sm">
            <p><span className="text-muted-foreground">Client:</span> <span className="font-semibold">{client}</span></p>
            <p><span className="text-muted-foreground">Project:</span> <span className="font-semibold">{title || tpl?.titleHint}</span></p>
            <p><span className="text-muted-foreground">Price:</span> <span className="font-semibold">{priceMinor ? fmt.money(priceMinor) : "-"}</span>{adv && <> · advance <span className="font-semibold">{fmt.money(adv.advanceMinor)}</span></>}</p>
            <ul className="text-muted-foreground list-disc pl-5">
              {buildDealTerms({ advancePercent: advance, revisions, notIncluded }).customTerms.split("\n").map((l) => <li key={l}>{l}</li>)}
            </ul>
          </div>
          {needsUpi && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-2">
              <Label htmlFor="qd-upi">Your UPI ID (client pays advance here)</Label>
              {canEditOrg ? (
                <>
                  <Input id="qd-upi" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="e.g. rahul@okaxis" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-testid="input-quick-upi" />
                  {upiBad ? <p className="text-xs text-rose-600">This is not a UPI ID. It looks like name@bank.</p> : <p className="text-xs text-muted-foreground">Asked only once. Money comes straight to you. You can also add it later in Settings.</p>}
                </>
              ) : (
                <p className="text-xs text-muted-foreground">Ask your account owner to add a UPI ID in Settings.</p>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground">These are simple ready terms, not legal advice. For big projects, ask a lawyer. Your client signs online (not Aadhaar eSign).</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(3)}><ArrowLeft className="w-4 h-4 mr-1.5" />Back</Button>
            <Button className="gradient-btn text-white" size="lg" disabled={create.isPending || upiBad} onClick={() => create.mutate()} data-testid="button-quick-create">
              {create.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}Make my link
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewDealPage() {
  const [, setLocation] = useLocation();
  // Anything to prefill belongs to the full form, which knows how to read it.
  const [full] = useState(() => typeof window !== "undefined" && (window.location.pathname.endsWith("/full") || !!window.location.search || hasPendingDealPrefill()));
  if (full) {
    return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-emerald-600" /></div>}><CreateDealPage /></Suspense>;
  }
  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <header className="glass-header sticky top-0 z-40">
        <div className="px-4 py-4 flex items-center gap-3 max-w-3xl mx-auto">
          <Button variant="ghost" size="icon" aria-label="Back" onClick={() => setLocation("/deals")}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold">New deal</h1>
            <p className="text-xs text-muted-foreground">Quote, sign and advance in one link</p>
          </div>
        </div>
      </header>
      <main className="px-4 py-6 max-w-3xl mx-auto">
        <QuickNewDeal />
      </main>
      <BottomNav />
    </div>
  );
}
