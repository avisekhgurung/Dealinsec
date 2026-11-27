import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PlatformIcon } from "@/components/platform-icon";
import { BottomNav } from "@/components/bottom-nav";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Plus, Trash2, Loader2, AlertTriangle, FileText, Pencil, Lock } from "lucide-react";
import { frequencyOptions, STANDARD_TERMS } from "@shared/schema-values";
import type { Deal, Deliverable } from "@shared/schema";
import {
  dealTypeOptions,
  brandDealTypeOptions,
  legacyDealTypeOptions,
  dealTypeMeta,
  TAXONOMY,
  getDeliverableLabels,
  type DealType,
  type AnyDealType,
} from "@shared/dealTypeTaxonomy";
import { TaxonomyCombobox } from "@/components/taxonomy-combobox";
import { audienceForDealType, normalizeBrandTerms } from "@shared/audience";
import { BrandTermsFields, emptyBrandTermsDraft, type BrandTermsDraft } from "@/components/brand-terms-fields";
import { MoneyCurrencyPendingError, useMoney } from "@/hooks/use-locale";
import { parseApiError } from "@/lib/api-error";
import { EngagementFields, ServiceSelect, draftForPick, draftToTerms, termsToDraft, type EngagementDraft } from "@/components/deals/engagement-fields";
import { ENGAGEMENT_MODELS, engagementModelMeta, isEngagementModel, suggestedValueMinor, validateEngagement, type EngagementModel } from "@shared/engagement";

const formSchema = z.object({
  brandName: z.string().min(1, "Enter the client or brand name"),
  dealTitle: z.string().min(1, "Enter a title for this deal"),
  // Accept legacy types so pre-pivot deals can still be edited; the type
  // selector grid only offers the Phase-1 sectors.
  dealType: z.enum([...dealTypeOptions, ...brandDealTypeOptions, ...legacyDealTypeOptions] as [string, ...string[]]).default("Custom"),
  // MAJOR units, as a human types them. The column is `dealAmountMinor`; the
  // conversion happens once on seed and once on save, nowhere else.
  dealAmount: z.coerce.number().positive("Enter a deal amount greater than zero"),
  startDate: z.string().min(1, "Choose a start date"),
  endDate: z.string().min(1, "Choose an end date"),
  brandUserId: z.string().optional().nullable(),
  deliverableMode: z.enum(["all", "any_one"]).optional().default("all"),
  deliverables: z.array(z.object({
    id: z.string(),
    platform: z.string().min(1, "Choose a category"),
    contentType: z.string().min(1, "Choose an output type"),
    quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
    frequency: z.string().min(1, "Choose a frequency"),
    notes: z.string().optional(),
  })).min(1, "Add at least one deliverable"),
  standardTermIds: z.array(z.string()).optional().default([]),
  customTerms: z.string().optional().nullable(),
});

type FormData = z.infer<typeof formSchema>;

type BrandOption = { id: string; name: string };

export default function EditDealPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const fmt = useMoney();

  const { data: deal, isLoading: isDealLoading } = useQuery<Deal>({
    queryKey: ["/api/deals", params.id],
  });

  const { data: existingQuote } = useQuery({
    queryKey: ["/api/deals", params.id, "quote"],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", `/api/deals/${params.id}/quote`);
        return res.json();
      } catch {
        return null;
      }
    },
  });

  const { data: brands = [] } = useQuery<BrandOption[]>({
    queryKey: ["/api/brands"],
  });

  // Signed or paid: nothing here can change any more (shared/deal-link.ts dealEditable); say so before any typing.
  const { data: linkState } = useQuery<{ signedAt?: string | null; advanceReceivedAt?: string | null }>({
    queryKey: [`/api/deals/${params.id}/deal-link`],
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      brandName: "",
      dealTitle: "",
      dealType: "Custom",
      dealAmount: 0,
      startDate: "",
      endDate: "",
      deliverableMode: "all",
      deliverables: [
        {
          id: crypto.randomUUID(),
          platform: "",
          contentType: "",
          quantity: 1,
          frequency: "One-time",
          notes: "",
        },
      ],
      standardTermIds: STANDARD_TERMS.map((t) => t.id),
      customTerms: "",
    },
  });

  const dealType = (form.watch("dealType") as AnyDealType) || "Custom";
  // Mirror the fallback getDeliverableLabels/getAgreementCopy use internally:
  // deal_type is a plain varchar, so an off-list value must not crash the page.
  const taxonomy = TAXONOMY[dealType] ?? TAXONOMY.Custom;
  const L = getDeliverableLabels(dealType);
  // Decided by the deal's STORED type, never by the card highlighted above: the
  // update route does not change a deal's type, so a card click must not make
  // the brand terms appear for a deal that is not a brand collaboration.
  const storedType = (deal as any)?.dealType as string | undefined;
  const isBrandDeal = storedType === "Brand Collaboration";
  const brandWording = audienceForDealType(dealType) === "brand_collaboration";
  const [brandTermsDraft, setBrandTermsDraft] = useState<BrandTermsDraft>(() => emptyBrandTermsDraft());

  // The engagement model, service and details, seeded from the deal. Only what
  // the person touches is sent, so a value this version doesn't recognise is
  // kept exactly as stored rather than cleared or guessed at.
  const [engModel, setEngModel] = useState<string | null>(null);
  const [engService, setEngService] = useState<string | null>(null);
  const [draft, setDraft] = useState<EngagementDraft>({});
  const [engTouched, setEngTouched] = useState({ model: false, service: false });
  const [engError, setEngError] = useState<{ field: string; message: string } | null>(null);
  const [draftDirty, setDraftDirty] = useState(false);
  const modelMeta = engagementModelMeta(engModel);
  const unknownModel = !!engModel && !modelMeta;
  const changeModel = (v: string) => {
    const next = v === "none" ? null : (v as EngagementModel);
    if (next !== engModel) setDraft(draftForPick(next));
    setEngModel(next);
    setEngTouched((t) => ({ ...t, model: true }));
    setEngError(null);
  };

  const handleDealTypeChange = (next: DealType) => {
    form.setValue("dealType", next);
    const current = form.getValues("deliverables");
    form.setValue(
      "deliverables",
      current.map((d) => ({ ...d, platform: "", contentType: "" })),
    );
  };

  const [watchStart, watchEnd, watchAmount] = form.watch(["startDate", "endDate", "dealAmount"]);
  let suggestedMinor: number | null = null;
  try {
    suggestedMinor = modelMeta && fmt.ready ? suggestedValueMinor(modelMeta.id, draftToTerms(draft, fmt.minor), { start: watchStart, end: watchEnd }) : null;
  } catch { suggestedMinor = null; }
  if (suggestedMinor !== null && suggestedMinor <= 0) suggestedMinor = null;

  // Itemizable custom terms — initialized from deal on load
  const [customTermsList, setCustomTermsList] = useState<string[]>([""]);
  const syncCustomTerms = (next: string[]) => {
    setCustomTermsList(next);
    form.setValue("customTerms", next.map(t => t.trim()).filter(Boolean).join("\n"));
  };

  // Seeded once per deal, and only once the org's currency is known.
  // `dealAmount` is MAJOR units, so seeding before `ready` converts with the
  // member's own exponent — an invitee (whose row defaults to INR) in a JPY org
  // would see ¥65,000 pre-filled as 650 and save ¥650. Depending on `fmt`
  // itself also re-ran this when `ready` flipped, wiping edits in progress.
  const [seededDealId, setSeededDealId] = useState<number | null>(null);
  useEffect(() => {
    if (deal && fmt.ready && seededDealId !== deal.id) {
      setSeededDealId(deal.id);
      const rawCustomTerms = (deal as any).customTerms ?? "";
      form.reset({
        brandName: deal.brandName,
        dealTitle: deal.dealTitle,
        dealType: ((deal as any).dealType as AnyDealType) ?? "Custom",
        dealAmount: fmt.major(deal.dealAmountMinor),
        startDate: deal.startDate,
        endDate: deal.endDate,
        brandUserId: deal.brandUserId ?? undefined,
        deliverableMode: (deal as any).deliverableMode ?? "all",
        deliverables: (deal.deliverables as Deliverable[]).map((d) => ({
          id: d.id ?? crypto.randomUUID(),
          platform: d.platform,
          contentType: d.contentType,
          quantity: d.quantity,
          frequency: d.frequency,
          notes: d.notes ?? "",
        })),
        standardTermIds: ((deal as any).standardTermIds as string[] | null) ?? STANDARD_TERMS.map((t) => t.id),
        customTerms: rawCustomTerms,
      });
      // Split saved customTerms back into list — fallback to single empty
      // entry if blank so the user sees at least one input row.
      const parts = String(rawCustomTerms).split(/\n+/).map(s => s.trim()).filter(Boolean);
      setCustomTermsList(parts.length > 0 ? parts : [""]);
      setBrandTermsDraft(emptyBrandTermsDraft((deal as any).brandTerms));
      setEngModel(deal.engagementModel ?? null);
      setEngService(deal.serviceCategory ?? null);
      setDraft(isEngagementModel(deal.engagementModel) ? termsToDraft(deal.engagementTerms, fmt.major) : {});
      setEngTouched({ model: false, service: false });
      setDraftDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deal, fmt.ready, seededDealId]);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "deliverables",
  });

  const updateDeal = useMutation({
    mutationFn: async ({ data, eng }: { data: FormData; eng: Record<string, unknown> }) => {
      // The one place major units become minor. `dealAmount` never leaves.
      const { dealAmount, ...rest } = data;
      const res = await apiRequest("PATCH", `/api/deals/${params.id}`, {
        ...rest,
        ...eng,
        dealAmountMinor: fmt.minor(dealAmount),
        currency: fmt.currency,
        // Sent only for a brand collaboration; null clears every term.
        ...(isBrandDeal ? { brandTerms: normalizeBrandTerms(brandTermsDraft) } : {}),
      });
      return res.json();
    },
    onSuccess: (saved: { quoteChanged?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/deal-links"] });
      queryClient.invalidateQueries({ queryKey: [`/api/copilot/deal-intel/${params.id}`] });
      toast({
        title: "Deal updated",
        // The link the client already has shows the change (server/services/sharing.ts refreshDealDocumentsAfterEdit).
        description: saved?.quoteChanged
          ? "Your client's link now shows the changes. If they had accepted the quote, they will accept it again."
          : "Your changes are saved.",
      });
      setLocation(`/deals/${params.id}`);
    },
    onError: (err) => {
      const parsed = parseApiError(err);
      if (parsed.status === 400 && parsed.field && parsed.error) {
        setEngError({ field: parsed.field, message: parsed.error });
        toast({ title: "Check the deal details", description: parsed.error, variant: "destructive" });
        return;
      }
      toast({
        title: "Couldn't save your changes",
        description: err instanceof MoneyCurrencyPendingError ? err.message : parsed.error || "Nothing was saved. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    // fmt.minor() throws until the org's currency is known — see create-deal.
    // Also refuses a form that was never seeded, whose amount is a placeholder.
    if (!fmt.ready || seededDealId === null) {
      toast({ title: "Nothing was saved", description: new MoneyCurrencyPendingError().message, variant: "destructive" });
      if (fmt.failed) fmt.retry();
      return;
    }
    // Sub-minor-unit amounts round to zero; caught here, not at the server.
    if (fmt.minor(data.dealAmount) < 1) {
      form.setError("dealAmount", { message: "Enter a deal amount greater than zero" });
      return;
    }
    // Checked as the server will check it: the deal as it will be saved.
    const detailsEdited = engTouched.model || (isEngagementModel(engModel) && draftDirty);
    const terms = isEngagementModel(engModel) ? draftToTerms(draft, fmt.minor) : null;
    const eng: Record<string, unknown> = {};
    if (detailsEdited) { eng.engagementModel = engModel; eng.engagementTerms = terms; }
    if (engTouched.service) eng.serviceCategory = engService;
    if (detailsEdited || engTouched.service || isEngagementModel(deal?.engagementModel)) {
      const checked = validateEngagement({
        engagementModel: engModel,
        serviceCategory: engService,
        engagementTerms: detailsEdited ? terms : deal?.engagementTerms,
        dealAmountMinor: fmt.minor(data.dealAmount),
      });
      if (!checked.ok) {
        setEngError({ field: checked.field, message: checked.message });
        document.getElementById("engagement-details")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    setEngError(null);
    updateDeal.mutate({ data, eng });
  };

  const addDeliverable = () => {
    append({
      id: crypto.randomUUID(),
      platform: "",
      contentType: "",
      quantity: 1,
      frequency: "One-time",
      notes: "",
    });
  };

  if (isDealLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (deal && (linkState?.signedAt || deal.advanceReceivedAt || deal.status === "Completed")) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-sm text-center space-y-3" data-testid="edit-deal-locked">
          <Lock className="w-6 h-6 mx-auto text-muted-foreground" />
          <p className="text-sm">
            {linkState?.signedAt
              ? "Your client has already signed this deal, so it can't be changed. Make a new deal for new work."
              : deal.advanceReceivedAt ? "This deal already has an invoice, so it can't be changed." : "This deal is finished, so it can't be changed."}
          </p>
          <Button variant="outline" onClick={() => setLocation(`/deals/${params.id}`)}>Back to the deal</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-3.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(`/deals/${params.id}`)}
            aria-label="Back to deal"
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25 sm:flex" aria-hidden><Pencil className="h-4 w-4" /></span>
          <h1 className="text-xl lg:text-lg font-bold tracking-tight">Edit deal</h1>
        </div>
      </header>

      <form onSubmit={form.handleSubmit(onSubmit)} className="px-4 py-6 space-y-6 animate-fade-in lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-7 lg:space-y-5">
        {existingQuote && (
          <div className="flex items-start gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-700 dark:text-yellow-400">
              {/* A shared quote is updated in place (server/services/sharing.ts refreshDealDocumentsAfterEdit). */}
              {existingQuote.shareToken && !existingQuote.shareRevokedAt
                ? "Your client's link will show these changes, at the same link. If they already accepted the quote, they will accept it again."
                : "Saving these changes marks the current quotation as revised. You can then create a new quotation from the deal page."}
            </p>
          </div>
        )}

        <section className="rounded-3xl border bg-card shadow-sm p-5 sm:p-6 space-y-4" id="engagement-details">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-primary mb-1">Engagement</div>
            <h2 className="text-base font-semibold text-foreground">How it's billed and what it's for</h2>
          </div>
          {unknownModel && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300" data-testid="unknown-engagement-model">
              This deal's engagement model ({engModel}) isn't one this version recognises. It's kept as is unless you choose another.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="engagement-model" className="text-xs font-medium">Engagement model</Label>
              <Select value={unknownModel ? "__unknown" : engModel ?? "none"} onValueChange={changeModel}>
                <SelectTrigger id="engagement-model" className="h-10" data-testid="select-engagement-model"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {unknownModel && <SelectItem value="__unknown" disabled>Unrecognised ({engModel})</SelectItem>}
                  <SelectItem value="none">No engagement model</SelectItem>
                  {ENGAGEMENT_MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {!isBrandDeal && (
              <div className="space-y-1.5">
                <Label htmlFor="service-category" className="text-xs font-medium">Service (optional)</Label>
                <ServiceSelect id="service-category" value={engService} onChange={(v) => { setEngService(v); setEngTouched((t) => ({ ...t, service: true })); setEngError(null); }} />
              </div>
            )}
          </div>
          {modelMeta && (
            <div className="border-t border-border/60 pt-4">
              <EngagementFields model={modelMeta.id} draft={draft} onChange={(d) => { setDraft(d); setDraftDirty(true); if (engError) setEngError(null); }} currency={fmt.currency ?? ""} error={engError} />
            </div>
          )}
          {engError && !modelMeta && <p className="text-xs font-medium text-destructive" role="alert">{engError.message}</p>}
          {engTouched.service && !isBrandDeal && (
            <p className="text-[11px] text-muted-foreground">A new service is for your reports and filters. The deliverable categories below stay as they are.</p>
          )}
        </section>

        <section className="rounded-3xl border bg-card shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-primary mb-1">
                Deal type
              </div>
              <h2 className="text-base font-semibold text-foreground">Work category</h2>
            </div>
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              Changing this resets the deliverables
            </span>
          </div>

          {/* A pre-pivot deal keeps its retired type: name it, because no card
              below will be selected and picking one rewrites the deal. */}
          {!(dealTypeOptions as readonly string[]).includes(dealType) && (
            <p className="text-xs text-muted-foreground">
              Current type: {dealTypeMeta[dealType]?.emoji} {dealTypeMeta[dealType]?.label ?? dealType}
              {(brandDealTypeOptions as readonly string[]).includes(dealType)
                ? ". Picking another type below will reset your deliverables."
                : " — no longer offered for new deals. Picking one below will reset your deliverables."}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {dealTypeOptions.map((dt) => {
              const meta = dealTypeMeta[dt];
              const selected = dealType === dt;
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => handleDealTypeChange(dt)}
                  className={`group relative rounded-xl border p-4 text-left transition-all duration-150 ${
                    selected
                      ? "border-primary/70 bg-gradient-to-br from-primary/[0.07] to-primary/[0.02] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_0_0_1px_rgba(16,185,129,0.18)]"
                      : "border-input/60 hover:border-primary/40 hover:bg-muted/40 bg-background/60"
                  }`}
                  data-testid={`select-deal-type-${dt}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`text-2xl leading-none transition-transform ${selected ? "scale-110" : "group-hover:scale-105"}`}>
                      {meta.emoji}
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-2 transition-all flex items-center justify-center ${
                        selected
                          ? "border-primary bg-primary"
                          : "border-input/60 group-hover:border-primary/40"
                      }`}
                    >
                      {selected && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                    </div>
                  </div>
                  <div className={`text-sm font-semibold leading-tight ${selected ? "text-primary" : "text-foreground"}`}>
                    {meta.label}
                  </div>
                  <div className="text-[11px] text-muted-foreground/90 mt-1 leading-snug line-clamp-2">
                    {meta.description}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border bg-card shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            {brandWording ? "Brand details" : "Client details"}
          </h2>

          <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-4 lg:space-y-0">
            <div className="space-y-2">
              <Label htmlFor="brandName">{L.who}</Label>
              <Input
                id="brandName"
                placeholder={
                  brandWording
                    ? "e.g., Nike, Adidas, Glossier"
                    : "Client / company name"
                }
                className="h-12"
                data-testid="input-brand-name"
                {...form.register("brandName")}
              />
              {form.formState.errors.brandName && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.brandName.message}
                </p>
              )}
            </div>

            {brands.length > 0 && (
              <div className="space-y-2">
                <Label>Assign to a brand account (optional)</Label>
                <Select
                  value={form.watch("brandUserId") || ""}
                  onValueChange={(value) => form.setValue("brandUserId", value === "none" ? undefined : value)}
                >
                  <SelectTrigger className="h-12" data-testid="select-brand-user">
                    <SelectValue placeholder="Select a brand account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No brand account</SelectItem>
                    {brands.map((brand) => (
                      <SelectItem key={brand.id} value={brand.id}>
                        {brand.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  The brand account you choose can view this deal.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="dealTitle">Deal title</Label>
              <Input
                id="dealTitle"
                placeholder={brandWording ? "e.g., Autumn skincare launch — 2 Reels" : "e.g., Website redesign — 5 pages"}
                className="h-12"
                data-testid="input-deal-title"
                {...form.register("dealTitle")}
              />
              {form.formState.errors.dealTitle && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.dealTitle.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dealAmount">{modelMeta ? modelMeta.valueLabel : "Deal amount"} ({fmt.symbol})</Label>
              <Input
                id="dealAmount"
                type="number"
                // One minor unit, not the default 1: a currency with decimals
                // must accept 1250.50, but not a third place that would be
                // silently rounded on save (see useMoney().inputStep).
                step={fmt.inputStep}
                placeholder="50000"
                className="h-12"
                data-testid="input-deal-amount"
                {...form.register("dealAmount")}
              />
              {form.formState.errors.dealAmount ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.dealAmount.message}
                </p>
              ) : modelMeta ? (
                <p className="text-[11px] text-muted-foreground">{modelMeta.valueHint}</p>
              ) : null}
              {suggestedMinor !== null && fmt.ready && fmt.minor(Number(watchAmount) || 0) !== suggestedMinor && (
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() => form.setValue("dealAmount", fmt.major(suggestedMinor), { shouldValidate: true, shouldDirty: true })}
                  data-testid="button-use-suggested-value"
                >
                  Use {fmt.money(suggestedMinor)} from the details above
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start date</Label>
                <Input
                  id="startDate"
                  type="date"
                  className="h-12"
                  data-testid="input-start-date"
                  {...form.register("startDate")}
                />
                {form.formState.errors.startDate && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.startDate.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">{modelMeta?.kind === "recurring" ? "End of first term" : "End date"}</Label>
                <Input
                  id="endDate"
                  type="date"
                  className="h-12"
                  data-testid="input-end-date"
                  {...form.register("endDate")}
                />
                {form.formState.errors.endDate && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.endDate.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Deliverables
            </h2>
            <span className="text-xs text-muted-foreground">
              {fields.length} item{fields.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <Card key={field.id} className="rounded-3xl border bg-card shadow-sm">
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {dealType === "Creator" ? (
                        <PlatformIcon
                          platform={form.watch(`deliverables.${index}.platform`) || "Instagram"}
                          size={18}
                        />
                      ) : (
                        <span className="text-lg">{dealTypeMeta[dealType]?.emoji ?? "·"}</span>
                      )}
                      <span className="font-medium text-sm">Deliverable {index + 1}</span>
                    </div>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        data-testid={`button-remove-deliverable-${index}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs">{L.category}</Label>
                      <TaxonomyCombobox
                        groups={taxonomy.categories}
                        value={form.watch(`deliverables.${index}.platform`) || ""}
                        onChange={(v) => form.setValue(`deliverables.${index}.platform`, v, { shouldValidate: true })}
                        placeholder={`Choose ${L.category.toLowerCase()}`}
                        testId={`select-platform-${index}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs">{L.type}</Label>
                      <TaxonomyCombobox
                        groups={taxonomy.outputs}
                        value={form.watch(`deliverables.${index}.contentType`) || ""}
                        onChange={(v) => form.setValue(`deliverables.${index}.contentType`, v, { shouldValidate: true })}
                        placeholder={`Choose ${L.type.toLowerCase()}`}
                        testId={`select-content-type-${index}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs">Quantity</Label>
                      <Input
                        type="number"
                        min={1}
                        className="h-11"
                        data-testid={`input-quantity-${index}`}
                        {...form.register(`deliverables.${index}.quantity`)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs">Frequency</Label>
                      <Select
                        value={form.watch(`deliverables.${index}.frequency`)}
                        onValueChange={(value) =>
                          form.setValue(`deliverables.${index}.frequency`, value)
                        }
                      >
                        <SelectTrigger
                          className="h-11"
                          data-testid={`select-frequency-${index}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {frequencyOptions.map((freq) => (
                            <SelectItem key={freq} value={freq}>{freq}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Notes (optional)</Label>
                    <Textarea
                      placeholder="Any specific requirements..."
                      className="min-h-[80px] resize-none"
                      data-testid={`textarea-notes-${index}`}
                      {...form.register(`deliverables.${index}.notes`)}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}

            <Button
              type="button"
              variant="outline"
              className="w-full h-12"
              onClick={addDeliverable}
              data-testid="button-add-deliverable"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add deliverable
            </Button>
          </div>

          {form.formState.errors.deliverables && (
            <p className="text-xs text-destructive">
              {form.formState.errors.deliverables.message}
            </p>
          )}
        </section>

        {/* Keyed on the seeded deal so it remounts once the saved terms are in,
            and opens itself when there are any. */}
        {isBrandDeal && (
          <BrandTermsFields key={seededDealId ?? "loading"} value={brandTermsDraft} onChange={setBrandTermsDraft} />
        )}

        <section className="rounded-3xl border bg-card shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Terms and conditions
            </h2>
          </div>

          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Standard terms (uncheck any you don't want)
            </p>
            <div className="space-y-2.5">
              {STANDARD_TERMS.map((t) => {
                const selected = form.watch("standardTermIds") || [];
                const checked = selected.includes(t.id);
                return (
                  <label
                    key={t.id}
                    htmlFor={`term-${t.id}`}
                    className="flex items-start gap-3 p-3 rounded-lg border border-border/60 bg-background/60 hover:border-primary/40 transition-colors cursor-pointer"
                  >
                    <Checkbox
                      id={`term-${t.id}`}
                      checked={checked}
                      onCheckedChange={(next) => {
                        const current = form.getValues("standardTermIds") || [];
                        if (next) {
                          form.setValue("standardTermIds", Array.from(new Set([...current, t.id])));
                        } else {
                          form.setValue(
                            "standardTermIds",
                            current.filter((id) => id !== t.id),
                          );
                        }
                      }}
                      className="mt-0.5"
                      data-testid={`checkbox-term-${t.id}`}
                    />
                    <span className="text-sm leading-relaxed">{t.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border/60">
            <div>
              <Label className="text-xs font-semibold">
                Your own terms (optional)
              </Label>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Add as many clauses as you need: revision rounds, usage rights, exclusivity, schedules and so on.
              </p>
            </div>

            <div className="space-y-2">
              {customTermsList.map((term, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <span className="flex-shrink-0 w-6 h-9 flex items-center justify-center text-xs font-semibold text-muted-foreground tabular-nums">
                    {i + 1}.
                  </span>
                  <div className="flex-1">
                    <Input
                      value={term}
                      onChange={(e) => syncCustomTerms(customTermsList.map((t, j) => j === i ? e.target.value : t))}
                      placeholder={i === 0 ? "e.g. 2 revision rounds included; extra rounds billed separately" : "Add another clause"}
                      className="h-9"
                      data-testid={`input-custom-term-${i}`}
                    />
                  </div>
                  {customTermsList.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 flex-shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => syncCustomTerms(customTermsList.filter((_, j) => j !== i))}
                      data-testid={`button-remove-custom-term-${i}`}
                      aria-label={`Remove term ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full h-9 border-dashed"
              onClick={() => syncCustomTerms([...customTermsList, ""])}
              data-testid="button-add-custom-term"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Add another term
            </Button>
          </div>
        </section>

        <div className="pt-4">
          <Button
            type="submit"
            className="w-full h-14 text-base font-semibold rounded-xl gradient-btn text-white"
            // Waits for the org's currency and the seeded form; a failed load
            // stays clickable so onSubmit can retry it and say why.
            disabled={updateDeal.isPending || (!fmt.failed && (!fmt.ready || seededDealId === null))}
            data-testid="button-submit-deal"
          >
            {updateDeal.isPending ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Saving…
              </>
            ) : fmt.failed ? (
              "Couldn't load your currency. Try again"
            ) : !fmt.ready ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Loading currency…
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>

      <BottomNav />
    </div>
  );
}
