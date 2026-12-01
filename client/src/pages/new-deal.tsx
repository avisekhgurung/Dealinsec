/**
 * Quick "New deal": four short steps, then ONE link the freelancer sends on WhatsApp. The client opens it, accepts
 * the quote, signs the agreement and pays the advance straight to the freelancer (server/dealLink.ts).
 *
 * The full form (client/src/pages/create-deal.tsx) is still there behind "More options", and it takes over by
 * itself whenever this page is opened with something to prefill (a ?type= / ?next= link, or a deal started before
 * sign-up), so none of those entry points change.
 */
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AirVent, Flame, ArrowLeft, ArrowRight, Briefcase, Calculator, Droplets, Film, GraduationCap, Hammer, HardHat, Heart, PaintRoller, PartyPopper, Printer, UtensilsCrossed, Video, Zap, Brush, Building2, CalendarDays, Camera, Check, CheckCircle2, ChevronRight, Clapperboard, Code2, Copy, ExternalLink, FileText, Globe, IndianRupee, Link2, Loader2, MessageCircle, Megaphone, Pencil, PenTool, Phone, Plus, RotateCcw, Sofa, Sparkles, Target, Trash2, Wallet, X, type LucideIcon } from "lucide-react";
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
import { clearGuestDeal, readGuestDeal, saveGuestDeal } from "@/lib/guest-deal";
import { toMinor } from "@shared/schema-values";
import { memberCan } from "@shared/permissions";
import { DEAL_TEMPLATES, TEMPLATE_GROUPS, templateById, MONEY_TERM_KEYS, BALANCE_DAY_CHOICES, BALANCE_DUE_DAYS, defaultDealTitle, NO_TERM_EDITS, applyTermEdits, buildDealTerms, defaultDealTerms, addDaysIso, type DealTemplate, type TermEdits } from "@shared/deal-templates";
import { advanceFor, dealLinkMessage, whatsappShareUrl, normalizeClientPhone, normalizeUpiId, parsePriceInput } from "@shared/deal-link";
import { AdvanceChoice } from "@/components/deal-link/deal-link-panel";

const TEMPLATE_ICON: Record<string, LucideIcon> = {
  website: Globe, logo: PenTool, video: Clapperboard, social: Megaphone, photography: Camera, interior: Sofa, writing: FileText, app: Code2, ads: Target, custom: Sparkles,
  reels: Film, shoot: Video, wedding: Heart, makeup: Brush, decor: PartyPopper, catering: UtensilsCrossed,
  plumbing: Droplets, electrical: Zap, painting: PaintRoller, carpentry: Hammer, welding: Flame, ac: AirVent, renovation: HardHat,
  tax: Calculator, tuition: GraduationCap, printing: Printer,
};
import { absoluteUrl, errorText, type DealLinkStatus, type PaymentDetails } from "@/lib/deal-link-api";
import { LINK_CREDITS_KEY, LinkCostLine, LinkCreditsChip, isNoCreditsError, useBuyCredits } from "@/components/link-credits";

const CreateDealPage = lazy(() => import("@/pages/create-deal"));

type Row = { id: string; platform: string; contentType: string; quantity: number; frequency: string };
const rowId = () => Math.random().toString(36).slice(2, 10);
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** A field with a quiet icon inside on the left; the input inside gets !pl-9 (index.css pads typed inputs on phones). */
function IconField({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      {children}
    </div>
  );
}

function StepDots({ step }: { step: number }) {
  const labels = ["Work", "Client", "Price", "Send"];
  return (
    <ol className="flex items-center gap-2 mb-6" aria-label="Steps">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2 min-w-0">
          <span className={`w-6 h-6 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center transition-all ${step > i + 1 ? "bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[0_1px_2px_rgb(4_120_87/0.3)]" : step === i + 1 ? "bg-white border-2 border-emerald-600 text-emerald-700 ring-4 ring-emerald-500/15 dark:text-emerald-300" : "bg-white border border-slate-300 text-slate-400"}`}>
            {step > i + 1 ? <Check className="w-3.5 h-3.5" /> : i + 1}
          </span>
          <span className={`hidden sm:inline text-xs font-semibold ${step === i + 1 ? "" : "text-muted-foreground"}`}>{l}</span>
          {i < labels.length - 1 && <span className={`w-4 sm:w-8 h-[2px] rounded-full ${step > i + 1 ? "bg-emerald-500" : "bg-slate-200"}`} />}
        </li>
      ))}
    </ol>
  );
}

/**
 * `guest`: a visitor with no account (1 Dec 2026). They fill the same four steps; "Make my link" keeps the deal in
 * this browser (lib/guest-deal.ts) and opens sign-up. Signed in, the same screen opens on step 4 with it filled in.
 */
function QuickNewDeal({ dirtyRef, guest = false }: { dirtyRef: MutableRefObject<boolean>; guest?: boolean }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const openBuy = useBuyCredits();
  const { user } = useAuth();
  const money = useMoney();
  // A visitor has no workspace yet, so no currency is "stored" for them: amounts are shown and kept as typed, in the
  // default (India, rupees). Nothing is written until they sign up, and then the workspace's own currency is used.
  const fmt = useMemo(() => (guest ? { ...money, ready: true, minor: (major: number) => toMinor(major, money.currency) } : money), [guest, money]);
  // A link needs all three (28 Nov 2026 audit: with deals only, the link step failed with 403 after the deal was
  // made, and each retry made another deal).
  const canCreate = guest || (memberCan(user as any, "deals.create") && memberCan(user as any, "quotations.create") && memberCan(user as any, "agreements.create"));
  const canEditOrg = guest || memberCan(user as any, "org.settings");
  const { data: pay } = useQuery<PaymentDetails>({ queryKey: ["/api/payment-details"], enabled: !guest });
  // First deal ever: one welcome line above the work types instead of a tour (29 Nov 2026).
  const { data: existing } = useQuery<{ deals: unknown[] }>({ queryKey: ["/api/deal-links"], enabled: !guest });
  const firstDeal = guest || (!!existing && existing.deals.length === 0);

  // A deal typed before sign-up (or before leaving for the sign-up page and coming back): read once, on first render.
  const [saved] = useState(() => readGuestDeal());
  const savedTpl = saved ? templateById(saved.tplId) : null;
  const [step, setStepRaw] = useState(saved ? 4 : 1);
  const setStep = (n: number) => { setStepRaw(n); window.scrollTo({ top: 0 }); };
  const [tpl, setTpl] = useState<DealTemplate | null>(savedTpl);
  const [client, setClient] = useState(saved?.client ?? "");
  const [title, setTitle] = useState(saved?.title ?? "");
  const [phone, setPhone] = useState(saved?.phone ?? "");
  const [rows, setRows] = useState<Row[]>(() => (saved?.rows ?? []).map((contentType) => ({ id: rowId(), platform: savedTpl?.deliverables[0]?.platform || "Service", contentType, quantity: 1, frequency: "One-time" })));
  const [days, setDays] = useState(saved?.days ?? 14);
  const [revisions, setRevisions] = useState(saved?.revisions ?? 2);
  const [notIncluded, setNotIncluded] = useState(saved?.notIncluded ?? "");
  const [price, setPrice] = useState(saved?.price ?? "");
  const [advance, setAdvance] = useState(saved?.advance ?? 50);
  // Days the client has to pay the rest after getting the work: printed in the terms, and the balance invoice's due date.
  const [balanceDays, setBalanceDays] = useState<number>(saved?.balanceDays ?? BALANCE_DUE_DAYS);
  const [upi, setUpi] = useState(saved?.upi ?? "");
  // The person's changes to the ready terms, made on the "Check and send" step.
  const [termEdits, setTermEdits] = useState<TermEdits>(saved?.termEdits ?? NO_TERM_EDITS);
  const [editingTerm, setEditingTerm] = useState<string | null>(null);
  const [termDraft, setTermDraft] = useState("");
  const [addingTerm, setAddingTerm] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [newTerm, setNewTerm] = useState("");
  const [result, setResult] = useState<{ dealId: number; link: DealLinkStatus } | null>(null);
  const [copied, setCopied] = useState(false);

  const pick = (t: DealTemplate) => {
    setTpl(t);
    // One plain line per item: a template's count goes into the text ("3 × Logo concepts"), the way the quote shows it.
    setRows(t.deliverables.map((d) => ({ ...d, contentType: d.quantity > 1 ? `${d.quantity} × ${d.contentType}` : d.contentType, quantity: 1, id: rowId() })));
    setDays(t.days);
    setRevisions(t.revisions);
    setNotIncluded(t.notIncluded);
    setAdvance(t.advancePercent);
    setTermEdits(NO_TERM_EDITS);
    setStep(2);
  };

  const priceNum = parsePriceInput(price);
  const priceOk = Number.isFinite(priceNum) && priceNum > 0;
  const priceBad = price.trim() !== "" && !priceOk;
  const priceMinor = useMemo(() => { try { return priceOk && fmt.ready ? fmt.minor(priceNum) : 0; } catch { return 0; } }, [priceOk, priceNum, fmt]);

  // A changed price or advance rewrites the payment lines, so a hand edit to them would now say the wrong amount: drop it.
  // Only when they really change: a restored deal's edits were made against the figures it was saved with.
  const moneyKey = useRef(saved ? `${saved.advance}|${saved.price}|${saved.balanceDays}` : "");
  useEffect(() => {
    const k = `${advance}|${price}|${balanceDays}`;
    if (k === moneyKey.current) return;
    moneyKey.current = k;
    setTermEdits((e) => {
      if (!MONEY_TERM_KEYS.some((k) => k in e.edited)) return e;
      const edited = { ...e.edited };
      for (const k of MONEY_TERM_KEYS) delete edited[k];
      return { ...e, edited };
    });
  }, [advance, price, balanceDays]);

  const termInputs = { advancePercent: advance, revisions: Number.isNaN(revisions) ? 0 : revisions, notIncluded, totalMinor: priceMinor, currency: fmt.currency, locale: fmt.locale, balanceDays };
  const terms = applyTermEdits(defaultDealTerms(termInputs), termEdits);
  const startEditTerm = (key: string, text: string) => { setEditingTerm(key); setTermDraft(text); setAddingTerm(false); };
  const removeTerm = (key: string) => setTermEdits((e) => key.startsWith("added-")
    ? { ...e, added: e.added.filter((a) => a.key !== key) }
    : { ...e, removed: [...e.removed, key] });
  const saveTerm = () => {
    const key = editingTerm;
    if (!key) return;
    const text = termDraft.trim();
    if (!text) removeTerm(key);
    else setTermEdits((e) => key.startsWith("added-")
      ? { ...e, added: e.added.map((a) => (a.key === key ? { ...a, text } : a)) }
      : { ...e, edited: { ...e.edited, [key]: text } });
    setEditingTerm(null);
  };
  const addTerm = () => {
    const text = newTerm.trim();
    if (text) setTermEdits((e) => ({ ...e, added: [...e.added, { key: `added-${Date.now()}`, text }] }));
    setNewTerm("");
    setAddingTerm(false);
  };

  const adv = priceMinor ? advanceFor(priceMinor, advance, fmt.currency) : null;
  const phoneBad = phone.trim() !== "" && normalizeClientPhone(phone) === undefined;
  const needsUpi = (guest || (!!pay && !pay.upiId && !pay.paymentLink)) && advance > 0 && fmt.currency === "INR";
  const upiBad = upi.trim() !== "" && normalizeUpiId(upi) === undefined;
  const rowsOk = rows.length > 0 && rows.every((r) => r.contentType.trim() && r.quantity >= 1);

  // The deal made by a first try whose link step then failed: a retry fixes that deal instead of making another.
  const madeDealId = useRef<number | null>(null);
  useEffect(() => { dirtyRef.current = step > 1 && !result; }, [step, result, dirtyRef]);

  const create = useMutation({
    mutationFn: async () => {
      if (needsUpi && upi.trim() && canEditOrg) {
        const saved = await (await apiRequest("PUT", "/api/payment-details", { upiId: upi, payeeName: null, paymentLink: null })).json();
        queryClient.setQueryData(["/api/payment-details"], saved);
      }
      const start = todayIso();
      const terms = buildDealTerms(termInputs, termEdits);
      const body = {
        brandName: client.trim(),
        dealTitle: title.trim() || defaultDealTitle(tpl, client),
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
      };
      let dealId = madeDealId.current;
      if (dealId) await apiRequest("PATCH", `/api/deals/${dealId}`, body);
      else {
        const deal = await (await apiRequest("POST", "/api/deals", body)).json();
        dealId = deal.id as number;
        madeDealId.current = dealId;
      }
      const link = await (await apiRequest("POST", `/api/deals/${dealId}/deal-link`, {})).json() as DealLinkStatus;
      return { dealId, link };
    },
    onSuccess: (r) => {
      clearGuestDeal();
      setResult(r);
      window.scrollTo({ top: 0 });
      void queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      void queryClient.invalidateQueries({ queryKey: LINK_CREDITS_KEY });
      trackEvent("quick_deal_created", { template: tpl?.id ?? "none", advance });
    },
    onError: async (e) => {
      // No link credit left (the deal itself is saved): offer to buy, then make the link straight away.
      if (isNoCreditsError(e)) { if (await openBuy({ empty: true })) create.mutate(); return; }
      toast({ title: "Not created", description: errorText(e), variant: "destructive" });
    },
  });

  // A visitor: keep the deal in this browser and open sign-up. It is made, for real, once they are signed in.
  const continueToSignUp = () => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    saveGuestDeal({
      ref, tplId: tpl?.id ?? null, client, title, phone, rows: rows.map((r) => r.contentType), days, revisions, notIncluded,
      price, advance, balanceDays, upi, termEdits,
    });
    trackEvent("guest_deal_saved", { template: tpl?.id ?? "none", advance });
    dirtyRef.current = false;
    setLocation(`/auth?mode=signup&ref=${encodeURIComponent(`deal_${(ref || "direct").replace(/[^a-z0-9_]/gi, "").slice(0, 30)}`)}`);
  };

  if (!canCreate) {
    return <p className="text-sm text-muted-foreground">Your role can't make client links (it needs deals, quotations and agreements). Ask your account owner.</p>;
  }

  if (result) {
    const url = result.link.url ? absoluteUrl(result.link.url) : "";
    const msg = dealLinkMessage({ clientName: client, dealTitle: title.trim() || defaultDealTitle(tpl, client), url, advanceLabel: adv ? fmt.money(adv.advanceMinor) : null });
    return (
      <div className="space-y-5" data-testid="quick-deal-done">
        <div className="dis-rise relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 p-6 sm:p-7 shadow-lg shadow-emerald-900/5">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl" />
          <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_20px_-6px_rgb(5_150_105/0.6)]">
            <Check className="h-6 w-6" strokeWidth={2.75} />
          </span>
          <h2 className="relative mt-4 text-2xl font-extrabold tracking-[-0.02em] text-slate-900">Your deal is ready</h2>
          <p className="relative text-sm text-slate-600 mt-1">Send it to <span className="font-semibold text-slate-900">{client}</span>. They can accept, sign{adv ? <> and pay <span className="font-semibold text-emerald-700">{fmt.money(adv.advanceMinor)}</span> advance</> : ""} from their phone.</p>
          <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 py-1.5 pl-3 pr-1.5 shadow-xs">
            <Link2 aria-hidden className="h-4 w-4 shrink-0 text-emerald-600" />
            <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-700" data-testid="text-deal-link">{url}</p>
          </div>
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
        <p className="text-sm text-muted-foreground" data-testid="text-after-send">You get an email when {client} accepts, signs, or says they have paid.</p>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="flex flex-wrap gap-x-1">
            <Button variant="ghost" className="-ml-3 text-primary hover:text-emerald-800" onClick={() => setLocation(`/deals/${result.dealId}`)} data-testid="button-open-deal">Track this deal<ArrowRight className="w-4 h-4" /></Button>
            <Button variant="ghost" className="text-muted-foreground" onClick={() => { window.location.href = "/deals/new"; }} data-testid="button-another-deal"><Plus className="w-4 h-4 mr-1" />Send another deal</Button>
            <Button variant="ghost" className="text-muted-foreground" onClick={() => setLocation("/")} data-testid="button-go-home">Go to Home</Button>
          </div>
          <LinkCreditsChip />
        </div>
      </div>
    );
  }

  return (
    <div>
      <StepDots step={step} />

      {step === 1 && (
        <div className="space-y-4">
          {firstDeal && (
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5" data-testid="first-deal-intro">
              <p className="text-lg font-extrabold tracking-tight text-slate-900">Get your advance before you start work</p>
              <p className="mt-1 text-sm text-slate-600">Make one link. Your client checks the quote, signs, and pays the advance by UPI, straight to you. Start by picking the work below.</p>
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold">What's the work?</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Pick one. You can change anything until your client signs.</p>
          </div>
          {TEMPLATE_GROUPS.map((g) => (
            <section key={g.id} className="space-y-2.5" data-testid={`template-group-${g.id}`}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pt-1">{g.label}</h3>
              {/* Two small cards a row on a phone (icon and name), the full card with its one-line hint from sm up. */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {DEAL_TEMPLATES.filter((t) => t.group === g.id).map((t) => {
                  const Icon = TEMPLATE_ICON[t.id] ?? Sparkles;
                  return (
                    <button key={t.id} type="button" onClick={() => pick(t)} data-testid={`template-${t.id}`}
                      className="group relative text-left rounded-2xl border border-slate-200/80 bg-card p-3 sm:p-4 sm:pr-10 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3.5 shadow-xs hover:border-emerald-400/70 hover:bg-gradient-to-br hover:from-emerald-50/70 hover:to-white hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 transition-all duration-200 sm:min-h-[76px]">
                      <span className="dis-stat-icon !w-9 !h-9 sm:!w-11 sm:!h-11 !rounded-xl shrink-0 bg-gradient-to-br from-emerald-50 to-emerald-100/60 text-emerald-600 ring-1 ring-emerald-200/70 shadow-xs transition-all group-hover:from-emerald-500 group-hover:to-emerald-600 group-hover:text-white group-hover:ring-emerald-600"><Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" /></span>
                      <span className="min-w-0">
                        <span className="block font-bold text-sm leading-snug sm:text-base">{t.label}</span>
                        <span className="hidden sm:block text-sm text-muted-foreground mt-0.5">{t.blurb}</span>
                      </span>
                      <ChevronRight aria-hidden className="hidden sm:block absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {/* The long form (11 billing types) is hidden while the one link is the product: the cards above cover one
              price plus an advance, monthly work included. It stays at /deals/new/full and for prefilled deals. */}
          
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 max-w-md">
          <h2 className="text-xl font-bold">Who is it for?</h2>
          <div className="space-y-1.5">
            <Label htmlFor="qd-client">Client or business name</Label>
            <IconField icon={Building2}><Input id="qd-client" className="!pl-9" value={client} onChange={(e) => setClient(e.target.value)} placeholder="e.g. Asha Clinic" autoFocus data-testid="input-quick-client" /></IconField>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qd-title">Project name</Label>
            <IconField icon={Briefcase}><Input id="qd-title" className="!pl-9" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={client.trim() ? defaultDealTitle(tpl, client) : tpl?.titleHint} data-testid="input-quick-title" /></IconField>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qd-phone">Client's WhatsApp number <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <IconField icon={Phone}><Input id="qd-phone" className="!pl-9" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98765 43210" data-testid="input-quick-phone" /></IconField>
            {phoneBad ? <p className="text-xs text-rose-600">Use numbers only. Add country code if outside India.</p> : <p className="text-xs text-muted-foreground">Add it to send the link in one tap.</p>}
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
                {/* Wraps on a phone instead of cutting long text off. */}
                <Textarea aria-label="What you will deliver" rows={1} className="min-h-10 resize-none py-2 leading-snug [field-sizing:content]" value={r.contentType} placeholder="e.g. Landing page design" onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, contentType: e.target.value.replace(/\n/g, " ") } : x))} data-testid={`input-deliverable-${i}`} />
                {rows.length > 1 && <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></Button>}
              </div>
            ))}
            <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setRows([...rows, { id: rowId(), platform: rows[0]?.platform || "Service", contentType: "", quantity: 1, frequency: "One-time" }])}><Plus className="w-4 h-4 mr-1" />Add another</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:max-w-lg">
            <div className="space-y-1.5">
              <Label htmlFor="qd-price">Total price{fmt.currency === "INR" ? "" : ` (${fmt.currency})`}</Label>
              <IconField icon={fmt.currency === "INR" ? IndianRupee : Wallet}><Input id="qd-price" className="!h-11 !pl-9 text-[15px] font-semibold tabular-nums" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 30000" aria-invalid={priceBad || undefined} data-testid="input-quick-price" /></IconField>
              {priceBad && <p className="text-xs text-rose-600" data-testid="text-price-bad">Type the price in numbers, like 30000 or 30k.</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qd-days">Delivery in (days)</Label>
              <IconField icon={CalendarDays}><Input id="qd-days" className="!h-11 !pl-9" type="number" min={1} max={365} value={days || ""} onChange={(e) => setDays(e.target.value === "" ? 0 : Math.max(1, Math.min(365, parseInt(e.target.value) || 1)))} onBlur={() => { if (!days) setDays(1); }} /></IconField>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Advance before you start</Label>
            <AdvanceChoice value={advance} onChange={setAdvance} idBase="qd-adv" amountFor={priceMinor ? (n) => fmt.money(advanceFor(priceMinor, n, fmt.currency)?.advanceMinor ?? 0) : undefined} />
            {priceMinor > 0 && (
              // The money in rupees, big, so nobody has to work out what "50%" means (29 Nov 2026).
              <div className="grid grid-cols-2 gap-2.5 pt-1" data-testid="advance-summary">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                  <p className="text-xs font-semibold text-emerald-800">{advance >= 100 ? "Pay before work" : "Advance now"}</p>
                  <p className="text-2xl font-extrabold tracking-tight tabular-nums text-emerald-700">{fmt.money(advance >= 100 ? priceMinor : adv?.advanceMinor ?? 0)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <p className="text-xs font-semibold text-slate-600">After work</p>
                  <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">{fmt.money(advance >= 100 ? 0 : advance <= 0 ? priceMinor : adv?.balanceMinor ?? 0)}</p>
                </div>
              </div>
            )}
          </div>
          {advance < 100 && (
            <div className="space-y-1.5" data-testid="balance-days">
              <Label>{advance > 0 ? "Client pays the rest within" : "Client pays within"}</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Days to pay after getting the work">
                {BALANCE_DAY_CHOICES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={balanceDays === n}
                    onClick={() => setBalanceDays(n)}
                    data-testid={`balance-days-${n}`}
                    className={`inline-flex h-9 items-center gap-1.5 px-3.5 rounded-full border text-sm font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 ${balanceDays === n ? "border-emerald-700 bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_2px_6px_-2px_rgb(5_150_105/0.5)]" : "border-slate-200 bg-white text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50"}`}
                  >
                    {balanceDays === n && <Check className="h-3.5 w-3.5" />}{n} days
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Counted from the day they get the work. The terms and the balance invoice both use it.</p>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="w-4 h-4 mr-1.5" />Back</Button>
            <Button className="gradient-btn text-white" disabled={!priceOk || !rowsOk || !fmt.ready || !days} onClick={() => setStep(4)} data-testid="button-quick-next-3">Review<ArrowRight className="w-4 h-4 ml-1.5" /></Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-5 max-w-xl">
          {saved && !guest && (
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white p-4" data-testid="guest-deal-restored">
              <p className="font-bold text-slate-900">Your deal is saved</p>
              <p className="mt-0.5 text-sm text-slate-600">Check it once, then tap <span className="font-semibold">Make my link</span> to send it to {client}.</p>
            </div>
          )}
          <h2 className="text-xl font-bold">Check and send</h2>
          <div className="rounded-2xl border border-slate-200/80 bg-card shadow-sm divide-y divide-slate-100 text-sm overflow-hidden">
            {([
              [Building2, "Client", <span className="font-semibold">{client}</span>],
              [Briefcase, "Project", <span className="font-semibold">{title.trim() || defaultDealTitle(tpl, client)}</span>],
              [fmt.currency === "INR" ? IndianRupee : Wallet, "Price", <><span className="font-semibold tabular-nums">{priceMinor ? fmt.money(priceMinor) : "-"}</span>{adv && <span className="text-muted-foreground"> · advance <span className="font-semibold text-emerald-700 tabular-nums">{fmt.money(adv.advanceMinor)}</span></span>}</>],
            ] as [LucideIcon, string, React.ReactNode][]).map(([Icon, label, value]) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200/80"><Icon className="h-4 w-4" /></span>
                <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
                <span className="min-w-0 truncate">{value}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2" data-testid="quick-terms">
            {/* Closed by default (29 Nov 2026): nobody has to read terms to send. Simple ready terms are already in. */}
            <button type="button" onClick={() => setTermsOpen((v) => !v)} aria-expanded={termsOpen} data-testid="button-terms-toggle"
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-card px-4 py-3 text-left shadow-xs hover:bg-slate-50">
              <span>
                <span className="block font-semibold">What the client will agree to</span>
                <span className="block text-xs text-muted-foreground">{terms.length} simple terms. Already filled in for you.</span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-primary">{termsOpen ? "Close" : "Change"}</span>
            </button>
            {termsOpen && (<>
            <ul className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-sm divide-y divide-slate-100">
              {terms.map((t) => (
                <li key={t.key} className="group/term px-3 py-2.5 transition-colors hover:bg-slate-50/70" data-testid={`term-${t.key}`}>
                  {editingTerm === t.key ? (
                    <div className="space-y-2">
                      <Textarea autoFocus rows={2} value={termDraft} onChange={(e) => setTermDraft(e.target.value)} aria-label="Term wording" data-testid="input-term-edit" />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={saveTerm} data-testid="button-term-save">Save</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingTerm(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <CheckCircle2 aria-hidden className="mt-1.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="flex-1 text-sm pt-1 leading-relaxed">{t.text}</span>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" aria-label="Edit this term" onClick={() => startEditTerm(t.key, t.text)} data-testid={`button-term-edit-${t.key}`}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-rose-600" aria-label="Remove this term" onClick={() => removeTerm(t.key)} data-testid={`button-term-remove-${t.key}`}><X className="w-4 h-4" /></Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {addingTerm ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-3 space-y-2 shadow-xs">
                <Textarea autoFocus rows={2} value={newTerm} onChange={(e) => setNewTerm(e.target.value)} placeholder="e.g. Work is done in Hindi and English." aria-label="New term" data-testid="input-term-new" />
                <div className="flex gap-2">
                  <Button size="sm" onClick={addTerm} disabled={!newTerm.trim()} data-testid="button-term-add-save">Add</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setAddingTerm(false); setNewTerm(""); }}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Button variant="ghost" size="sm" className="-ml-2" onClick={() => { setAddingTerm(true); setEditingTerm(null); }} data-testid="button-term-add"><Plus className="w-4 h-4 mr-1" />Add a term</Button>
                {termEdits.removed.length > 0 && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setTermEdits((e) => ({ ...e, removed: [] }))} data-testid="button-term-restore">
                    <RotateCcw className="w-3.5 h-3.5 mr-1" />Bring back removed ({termEdits.removed.length})
                  </Button>
                )}
              </div>
            )}
            </>)}
          </div>
          {needsUpi && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-2">
              <Label htmlFor="qd-upi">Your UPI ID (client pays advance here)</Label>
              {canEditOrg ? (
                <>
                  <Input id="qd-upi" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="e.g. rahul@okaxis" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-testid="input-quick-upi" />
                  {upiBad ? <p className="text-xs text-rose-600">This is not a UPI ID. It looks like name@bank.</p> : <p className="text-xs text-muted-foreground">Asked only once. Money comes straight to you. You can also add it later{guest ? "" : " in Settings"}.</p>}
                </>
              ) : (
                <p className="text-xs text-muted-foreground">Ask your account owner to add a UPI ID in Settings.</p>
              )}
            </div>
          )}
          {(editingTerm || addingTerm) && <p className="text-xs text-amber-700 dark:text-amber-300">Save or cancel the term you're changing first.</p>}
          <p className="text-xs text-muted-foreground">These are simple ready terms, not legal advice. For big projects, ask a lawyer. Your client signs online (not Aadhaar eSign).</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(3)}><ArrowLeft className="w-4 h-4 mr-1.5" />Back</Button>
            <Button className="gradient-btn text-white" size="lg" disabled={create.isPending || upiBad || !!editingTerm || addingTerm} onClick={() => (guest ? continueToSignUp() : create.mutate())} data-testid="button-quick-create">
              {create.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}Make my link
            </Button>
          </div>
          {guest
            ? <p className="text-xs text-muted-foreground" data-testid="text-guest-next">Next: make a free account to send it. What you typed is saved. Your first 5 links are free, no card needed.</p>
            : <LinkCostLine />}
        </div>
      )}
    </div>
  );
}

export default function NewDealPage({ guest = false }: { guest?: boolean }) {
  const [, setLocation] = useLocation();
  // Set by the wizard once something is typed: the back arrow asks first (it used to drop everything silently).
  const dirtyRef = useRef(false);
  // Anything to prefill belongs to the full form, which knows how to read it. Never for a visitor (an ad's ?utm_…
  // is not a prefill), and not when a deal made before sign-up is waiting: that one finishes here.
  const [full] = useState(() => !guest && typeof window !== "undefined" && !readGuestDeal() && (window.location.pathname.endsWith("/full") || !!window.location.search || hasPendingDealPrefill()));
  if (full) {
    return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-emerald-600" /></div>}><CreateDealPage /></Suspense>;
  }
  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <header className="glass-header sticky top-0 z-40">
        <div className="px-4 py-4 flex items-center gap-3 max-w-3xl mx-auto">
          <Button variant="ghost" size="icon" aria-label="Back" onClick={() => { if (!dirtyRef.current || window.confirm("Leave this page? What you typed here will be lost.")) setLocation(guest ? "/" : "/deals"); }}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold">New deal</h1>
            <p className="text-xs text-muted-foreground">Quote, sign and advance in one WhatsApp link</p>
          </div>
          {guest && <Button variant="ghost" size="sm" className="shrink-0 text-primary" onClick={() => setLocation("/auth?mode=signin")} data-testid="button-guest-login">Log in</Button>}
        </div>
      </header>
      <main className="px-4 py-6 max-w-3xl mx-auto">
        <QuickNewDeal dirtyRef={dirtyRef} guest={guest} />
      </main>
      {!guest && <BottomNav />}
    </div>
  );
}
