import { useState, useRef , useEffect} from "react";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { BottomNav } from "@/components/bottom-nav";
import { useAuth } from "@/hooks/useAuth";
import { useLocale, useMoney } from "@/hooks/use-locale";
import { memberCan } from "@shared/permissions";
import { canEditEstamp, isAgreementSigned } from "@shared/agreement-lifecycle";
import { useToast } from "@/hooks/use-toast";
import { useConfirm } from "@/components/confirm-dialog";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useUpgradeModal } from "@/components/upgrade-modal";
import { parseApiError, isUpgradeError } from "@/lib/api-error";
import { ArrowLeft, Calendar, Shield, Upload, FileText, Loader2, CheckCircle, CheckCircle2, ExternalLink, Download, Scissors, ReceiptIndianRupee as Receipt, Trash2, Pencil, ArrowRight, FileSignature } from "lucide-react";
import { moneyIcon } from "@/components/money-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Landmark } from "lucide-react";
import type { Contract, Deal, BrandInvoice, Quote } from "@shared/schema";
import { WorkflowStepper } from "@/components/workflow-stepper";
import { AgreementSignPanel } from "@/components/agreement-sign-panel";
import { recordNo } from "@shared/schema-values";
import { executionRecordDisclosure } from "@shared/agreementClauses";
import { dealAudienceLabels } from "@shared/audience";
import { httpErrorKind } from "@shared/http-error-kind";
import { DetailSkeleton, DetailUnavailable } from "@/components/document/detail-states";
import { fadeUp, stagger, tBase, useCalmMotion } from "@/lib/motion";

export default function ContractDetailsPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const fmt = useMoney();
  const MoneyIcon = moneyIcon(fmt.currency);
  const canInvoice = memberCan(user as any, "invoices.create");
  const canAgree = memberCan(user as any, "agreements.create");
  const confirm = useConfirm();
  const { openUpgradeModal } = useUpgradeModal();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // Invoice amount, split and bank-details capture all moved to the invoice
  // composer (/brand-invoices/new). This page only links to it now.

  // Inline edit of existing invoice amount (post-creation correction only)
  const [editingInvoiceId, setEditingInvoiceId] = useState<number | null>(null);
  const [editAmount, setEditAmount] = useState("");

  const { data: contract, isLoading, isError, error, refetch, isFetching } = useQuery<Contract>({
    queryKey: ["/api/contracts", params.id],
  });
  // The entrance plays once, and only when the page actually had to wait for
  // the agreement: a cached one (back from the PDF view) is simply there, and
  // a refetch never replays it.
  const calm = useCalmMotion();
  const [enter] = useState(() => isLoading && !calm);

  const { data: deal } = useQuery<Deal>({
    queryKey: ["/api/deals", contract?.dealId],
    enabled: !!contract?.dealId,
  });

  // The other party's name follows the deal's own type: "Brand" for a brand
  // collaboration, "Client" for everything else.
  const party = dealAudienceLabels(deal?.dealType).party;

  const { data: dealBrandInvoices = [], isLoading: invoicesLoading } = useQuery<BrandInvoice[]>({
    queryKey: ["/api/deals", contract?.dealId, "brand-invoices"],
    queryFn: async () => {
      const res = await fetch(`/api/deals/${contract?.dealId}/brand-invoices`, { credentials: "include", headers: { "X-DealInSec-Money": "minor" } });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!contract?.dealId,
  });

  // Only link the Quote step when a quotation actually exists.
  const { data: dealQuote } = useQuery<Quote | null>({
    queryKey: ["/api/deals", contract?.dealId, "quote"],
    enabled: !!contract?.dealId,
    queryFn: async () => {
      const res = await fetch(`/api/deals/${contract?.dealId}/quote`, { credentials: "include", headers: { "X-DealInSec-Money": "minor" } });
      return res.ok ? res.json() : null;
    },
  });
  const hasQuote = !!dealQuote;

  // e-Stamp certificate reference (not stamp duty itself — see the card below).
  const [estampNo, setEstampNo] = useState("");
  const [estampDate, setEstampDate] = useState("");
  const [estampAmount, setEstampAmount] = useState("");
  const [estampAuthority, setEstampAuthority] = useState("");
  useEffect(() => {
    // Not until the org's currency is known: the seeded figure depends on its
    // exponent, and seeding with the member's own (an invitee's row says INR
    // whatever the org uses) and re-seeding once it loads would both show a
    // wrong figure and wipe anything typed in between. The card is not shown
    // until then, so there is nothing to wipe.
    if (!contract || !fmt.ready) return;
    setEstampNo((contract as any).estampCertificateNo || "");
    setEstampDate((contract as any).estampDate || "");
    // Seed the field in MAJOR units — the number the user typed, not paise.
    setEstampAmount((contract as any).estampAmountMinor != null ? fmt.input((contract as any).estampAmountMinor) : "");
    setEstampAuthority((contract as any).estampAuthority || "");
    // `fmt.input` keeps its identity unless the org's locale actually changes.
  }, [contract, fmt.ready, fmt.input]);

  const saveEstamp = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/contracts/${params.id}/estamp`, {
        estampCertificateNo: estampNo.trim(),
        estampDate: estampDate || null,
        // A lone "." survives cleanInput mid-typing; it means "nothing entered",
        // and must not reach minor(), which throws on NaN.
        estampAmountMinor: Number.isFinite(parseFloat(estampAmount)) ? fmt.minor(parseFloat(estampAmount)) : null,
        estampAuthority: estampAuthority.trim(),
        // The agreement's ISSUED currency — what the server compares an e-stamp
        // edit against, not whatever the workspace uses today.
        currency: (contract as { currency?: string | null } | undefined)?.currency ?? fmt.currency,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contracts", params.id] });
      toast({
        title: estampNo.trim() ? "Stamp details saved" : "Stamp details cleared",
        description: estampNo.trim() ? "They now print on the agreement." : undefined,
      });
    },
    onError: (err) => toast({
      title: "Couldn't save the stamp details",
      description: parseApiError(err).error || "Please try again.",
      variant: "destructive",
    }),
  });

  const hasInvoice = dealBrandInvoices.length > 0;
  // Signed online or by an uploaded copy — the server's rule, not "has a proof file".
  const isSigned = isAgreementSigned(contract);

  // Timeline step: 1=Deal done, 2=Quote done, 3=Agreement active/done, 4=Invoice
  const timelineStep = hasInvoice ? 4 : isSigned ? 4 : 3;

  const backPath = "/contracts";

  const uploadProof = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("proof", file);

      const response = await fetch(`/api/contracts/${params.id}/proof`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        // Standard "STATUS: json" shape so parseApiError can read the server's reason.
        const text = await response.text().catch(() => "");
        throw new Error(`${response.status}: ${text}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contracts", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/contracts"] });
      toast({
        title: "Signed copy uploaded",
        description: "It's saved with this agreement.",
      });
    },
    onError: (err: unknown) => {
      // The server says why (signed online already, not a real PDF, too large,
      // storage unavailable); "try again" only fits a failure that may pass on
      // retry. A server error shows its reference, never its internals.
      const parsed = parseApiError(err);
      if (isUpgradeError(parsed)) {
        openUpgradeModal({ feature: "agreements" });
        return;
      }
      const reference = parsed.errorId ? ` (Reference: ${parsed.errorId})` : "";
      toast({
        title: "Upload failed",
        description: (parsed.error || "Use a PDF or image under 5 MB and try again.") + reference,
        variant: "destructive",
      });
    },
  });

  const deleteBrandInvoice = useMutation({
    mutationFn: async (invoiceId: number) => {
      const res = await fetch(`/api/brand-invoices/${invoiceId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        // Standard "STATUS: json" shape so parseApiError can route gate errors.
        const text = await res.text().catch(() => "");
        throw new Error(`${res.status}: ${text}`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brand-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals", contract?.dealId, "brand-invoices"] });
      toast({ title: "Invoice deleted" });
    },
    onError: (err: any) => {
      const parsed = parseApiError(err);
      if (isUpgradeError(parsed)) {
        openUpgradeModal({ feature: "invoices" });
        return;
      }
      toast({
        title: "Couldn't delete the invoice",
        description: parsed.error || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateInvoiceAmount = useMutation({
    // `amount` is MAJOR units as typed; it crosses to minor exactly once, here.
    mutationFn: async ({ invoiceId, amount, currency }: { invoiceId: number; amount: number; currency?: string | null }) => {
      const res = await apiRequest("PATCH", `/api/brand-invoices/${invoiceId}`, {
        dealAmountMinor: fmt.minor(amount),
        // The invoice's own issued currency, for the same reason as above.
        currency: currency ?? fmt.currency,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brand-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals", contract?.dealId, "brand-invoices"] });
      toast({ title: "Invoice amount updated" });
      setEditingInvoiceId(null);
      setEditAmount("");
    },
    onError: (err: any) => {
      const parsed = parseApiError(err);
      if (isUpgradeError(parsed)) {
        openUpgradeModal({ feature: "payment_tracking" });
        return;
      }
      toast({
        title: "Couldn't update the amount",
        description: parsed.error || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "This file type isn't supported",
        description: "Upload a PDF, JPG, PNG or WebP file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Choose a file under 5 MB.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      await uploadProof.mutateAsync(file);
    } finally {
      setUploading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(fmt.locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const header = (actions?: React.ReactNode) => (
    <header className="glass-header sticky top-0 z-40">
      <div className="flex items-center justify-between gap-3 px-4 py-4 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-3.5">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(backPath)}
            aria-label="Back to agreements"
            data-testid="button-back-contracts"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25 sm:flex" aria-hidden><FileSignature className="h-4 w-4" /></span>
          <h1 className="text-xl lg:text-lg font-bold tracking-tight truncate">Agreement details</h1>
        </div>
        {actions}
      </div>
    </header>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        {header()}
        <main className="px-4 py-6 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-8">
          <DetailSkeleton what="agreement" mainBlocks={2} railBlocks={2} />
        </main>
        <BottomNav />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-background pb-20">
        {header()}
        <main className="px-4 py-6 lg:max-w-3xl lg:mx-auto lg:px-8 lg:py-8">
          <DetailUnavailable
            // No error and no row is the server saying "nothing here".
            kind={isError ? httpErrorKind(error) : "not_found"}
            what="agreement"
            backHref={backPath}
            backLabel="Back to agreements"
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {header(
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLocation(`/contracts/${params.id}/export`)}
          data-testid="button-export-contract-pdf"
        >
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>,
      )}

      <motion.main
        variants={stagger}
        initial={enter ? "hidden" : false}
        animate="visible"
        className="px-4 py-6 space-y-6 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-8 lg:space-y-8"
      >

        {/* 4-step workflow timeline — every step that has a record is a link. */}
        <motion.div variants={fadeUp}>
        <WorkflowStepper
          currentStep={timelineStep}
          steps={[
            { label: "Deal", step: 1, href: contract.dealId ? `/deals/${contract.dealId}` : null },
            { label: "Quote", step: 2, href: hasQuote ? `/deals/${contract.dealId}/quote` : null },
            { label: "Agreement", step: 3, href: null },
            {
              label: "Invoice",
              step: 4,
              href: dealBrandInvoices.length
                ? `/brand-invoices/${dealBrandInvoices[0].id}`
                : canInvoice && isAgreementSigned(contract)
                ? `/brand-invoices/new?contractId=${contract.id}&mode=full`
                : null,
            },
          ]}
        />
        </motion.div>

        <div className="lg:grid lg:grid-cols-3 lg:gap-6 lg:items-start">
        <div className="lg:col-span-2 space-y-6">
        {/* The one thing to do next, by where the agreement is in its life:
            Draft → send it for signature; Pending → wait, and share the link;
            Signed → invoice it. Each is an action the page already had. */}
        <motion.div variants={fadeUp}>
          {isSigned ? (
            <SignedNextStep
              contractId={contract.id}
              invoices={dealBrandInvoices}
              invoicesLoading={invoicesLoading}
              canInvoice={canInvoice}
              brandName={contract.brandName}
            />
          ) : (
            <AgreementSignPanel
              contractId={contract.id}
              party={party.toLowerCase()}
              proofAnchor={canAgree ? "#files-proof" : undefined}
            />
          )}
        </motion.div>

        <motion.div variants={fadeUp}>
        <Card className="rounded-3xl border bg-card shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold truncate" data-testid="text-contract-name">
                  {contract.contractName}
                </h2>
                <p className="text-muted-foreground">{contract.brandName}</p>
              </div>
              <StatusBadge status={contract.status} />
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {contract.exclusive && (
                <Badge
                  variant="secondary"
                  className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 no-default-hover-elevate no-default-active-elevate"
                >
                  <Shield className="w-3 h-3 mr-1" />
                  Exclusive agreement
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 py-4">
              <div className="rounded-xl border border-border/60 bg-card/40 p-3.5">
                <p className="text-xs text-muted-foreground mb-1.5">Agreement value</p>
                <p className="font-bold text-xl text-primary tabular-nums">{fmt.money(contract.contractValueMinor)}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-card/40 p-3.5">
                <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Agreement period</p>
                <p className="font-semibold text-sm leading-snug">{formatDate(contract.startDate)} – {formatDate(contract.endDate)}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-card/40 p-3.5 col-span-2 lg:col-span-1">
                <p className="text-xs text-muted-foreground mb-1.5">{contract.signedByBrand ? "Signed on" : "Deal"}</p>
                <p className="font-semibold text-sm leading-snug flex items-center gap-1.5">
                  {contract.signedByBrand && contract.signedDate
                    ? <><CheckCircle className="w-4 h-4 text-emerald-500" /> {formatDate(contract.signedDate)}</>
                    : deal
                      ? <Link href={`/deals/${deal.id}`} className="text-primary hover:underline inline-flex items-center gap-1">DL-{deal.id} <ExternalLink className="w-3.5 h-3.5" /></Link>
                      : "—"}
                </p>
              </div>
            </div>

            {deal && (
              <Link href={`/deals/${deal.id}`}>
                <div className="mt-4 p-3 rounded-lg bg-muted/50 flex items-center justify-between hover-elevate active-elevate-2 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">View linked deal</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                </div>
              </Link>
            )}

            <div className="mt-4">
              <div className={`p-4 rounded-lg flex items-center gap-3 ${
                contract.signedByBrand
                  ? "bg-emerald-50 dark:bg-emerald-900/20"
                  : "bg-amber-50 dark:bg-amber-900/20"
              }`}>
                {contract.signedByBrand ? (
                  <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Calendar className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                )}
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${
                    contract.signedByBrand
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-amber-700 dark:text-amber-300"
                  }`}>
                    {party} signature
                  </p>
                  <p className={`text-xs ${
                    contract.signedByBrand
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}>
                    {contract.signedByBrand && contract.signedDate
                      ? `Signed on ${formatDate(contract.signedDate)}`
                      : `Waiting for the ${party.toLowerCase()} to sign`}
                  </p>
                </div>
              </div>
            </div>

            {/* Execution record — mirrors the printable document so the team
                sees who is bound and what the signature means WITHOUT having to
                open the export. Wording per ESIGN_RECOMMENDATION.md: this is
                electronic acceptance, never a Digital Signature Certificate. */}
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Execution record
                </p>
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                  {recordNo("agreement", contract.id)}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs mb-3">
                <div>
                  <dt className="text-muted-foreground">Signed by</dt>
                  <dd className="font-semibold">{contract.signerName || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Signature on document</dt>
                  <dd className="font-semibold">
                    {contract.signatureUrl ? "Added when the agreement was created" : "Not added"}
                  </dd>
                </div>
              </dl>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {executionRecordDisclosure(fmt.settings.country)}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground" data-testid="text-agreement-legal-note">
                This agreement template is provided for convenience and does not constitute legal advice. Review important terms with a qualified professional before use.
              </p>
            </div>
          </CardContent>
        </Card>
        </motion.div>

        {/* ── Download Agreement PDF — prominent CTA ── */}
        <motion.div variants={fadeUp}>
        <Card className="rounded-3xl border bg-card shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-bold text-base">Agreement PDF</h3>
                <p className="text-white/75 text-xs leading-snug">
                  {contract.signedByBrand
                    ? "Signed. Download a copy for your records."
                    : `Preview or download it, and share the signing link with ${contract.brandName}.`}
                </p>
              </div>
            </div>
          </div>
          <CardContent className="p-4 space-y-3">
            {/* Live preview — same-origin full-bleed export route; printing
                only happens from the full view's own button. */}
            <PreviewFrame src={`/contracts/${params.id}/export`} />
            <Button
              className="w-full h-12 font-semibold rounded-xl gradient-btn text-white"
              onClick={() => setLocation(`/contracts/${params.id}/export`)}
              data-testid="button-download-agreement-pdf"
            >
              <Download className="w-5 h-5 mr-2" />
              View and download PDF
            </Button>
          </CardContent>
        </Card>
        </motion.div>

{/* Contract proof moved to the Files & Proof rail card */}

        <motion.section variants={fadeUp} className="space-y-3">
            <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Invoices
            </h3>

            {/* Existing invoices — always visible when present */}
            {hasInvoice && (
              <Card className="rounded-3xl border bg-card shadow-sm">
                <CardContent className="p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    {dealBrandInvoices.length} invoice{dealBrandInvoices.length > 1 ? "s" : ""} on file
                  </p>
                  {dealBrandInvoices.map(inv => {
                    const isEditing = editingInvoiceId === inv.id;
                    const typeLabel = (inv as any).invoiceType === "advance" ? "Advance invoice" : (inv as any).invoiceType === "final" ? "Final invoice" : "Invoice";
                    return (
                      <div key={inv.id} className="p-3 rounded-xl border bg-card shadow-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/brand-invoices/${inv.id}`} className="flex items-center gap-3 flex-1 min-w-0 hover-elevate rounded-lg -m-1 p-1 cursor-pointer">
                            <div className={`flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0 ${
                              (inv as any).invoiceType === "advance"
                                ? "bg-blue-100 dark:bg-blue-900/30"
                                : (inv as any).invoiceType === "final"
                                ? "bg-teal-100 dark:bg-teal-900/30"
                                : "bg-gray-100 dark:bg-gray-800/30"
                            }`}>
                              <Receipt className={`w-4 h-4 ${
                                (inv as any).invoiceType === "advance"
                                  ? "text-blue-600 dark:text-blue-400"
                                  : (inv as any).invoiceType === "final"
                                  ? "text-teal-600 dark:text-teal-400"
                                  : "text-muted-foreground"
                              }`} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-sm font-medium block truncate">{typeLabel}</span>
                              <span className="text-xs text-muted-foreground">{fmt.money(inv.dealAmountMinor)} · {inv.invoiceNumber}</span>
                            </div>
                          </Link>
                          <div className="flex items-center gap-1 ml-2">
                            <Badge
                              variant={inv.status === "Paid" ? "default" : "secondary"}
                              className={`text-xs ${inv.status === "Paid" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : ""}`}
                            >
                              {inv.status}
                            </Badge>
                            {inv.status !== "Paid" && !isEditing && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-primary"
                                  onClick={() => {
                                    setEditingInvoiceId(inv.id);
                                    setEditAmount(fmt.input(inv.dealAmountMinor));
                                  }}
                                  // Seeding before the org's currency loads
                                  // converts with the member's exponent: a
                                  // stored ¥65,000 would pre-fill as "650" and
                                  // save as ¥650.
                                  disabled={!fmt.ready}
                                  data-testid={`button-edit-invoice-${inv.id}`}
                                  aria-label="Edit amount"
                                  title="Edit amount"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-rose-600"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: "Delete this invoice?",
                                      description: `Invoice ${inv.invoiceNumber} for ${fmt.money(inv.dealAmountMinor)} will be permanently deleted. This can't be undone.`,
                                      confirmText: "Delete invoice",
                                      destructive: true,
                                    });
                                    if (ok) deleteBrandInvoice.mutate(inv.id);
                                  }}
                                  disabled={deleteBrandInvoice.isPending}
                                  data-testid={`button-delete-invoice-${inv.id}`}
                                  aria-label="Delete invoice"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>

                        {isEditing && (
                          <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{fmt.symbol}</span>
                              <Input
                                type="text"
                                inputMode="decimal"
                                value={editAmount}
                                onChange={(e) => setEditAmount(fmt.cleanInput(e.target.value))}
                                // Room for the glyph: "₹" fits pl-7, "NZ$" does not.
                                className={`${fmt.symbol.length > 1 ? "pl-11" : "pl-7"} h-9`}
                                autoFocus
                                data-testid={`input-edit-invoice-${inv.id}`}
                              />
                            </div>
                            <Button
                              size="sm"
                              className="gradient-btn text-white h-9"
                              onClick={() => {
                                const n = Number(editAmount);
                                // `minor(n) < 1` also refuses "0.004", which
                                // passes `n > 0` and would save a zero invoice.
                                if (!Number.isFinite(n) || fmt.minor(n) < 1) {
                                  toast({ title: "Enter a valid amount", description: "The amount must be greater than zero.", variant: "destructive" });
                                  return;
                                }
                                updateInvoiceAmount.mutate({ invoiceId: inv.id, amount: n, currency: (inv as { currency?: string | null }).currency });
                              }}
                              // fmt.minor() throws until the currency is known;
                              // a disabled button cannot reach it.
                              disabled={updateInvoiceAmount.isPending || !fmt.ready}
                              data-testid={`button-save-invoice-${inv.id}`}
                            >
                              {updateInvoiceAmount.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9"
                              onClick={() => {
                                setEditingInvoiceId(null);
                                setEditAmount("");
                              }}
                              disabled={updateInvoiceAmount.isPending}
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Generate new — while the contract is signed AND the
                member's role includes invoice creation. */}
            {canInvoice && (
            <Card id="generate-invoice" className="rounded-3xl border bg-card shadow-sm scroll-mt-20">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{hasInvoice ? "Create another invoice" : `Create an invoice for this ${party.toLowerCase()}`}</p>
                    <p className="text-xs text-muted-foreground">
                      {!isAgreementSigned(contract)
                        ? "You can create invoices once the agreement is signed online or you upload a signed copy."
                        : hasInvoice
                        ? "Need to bill a different amount or stage? Create another invoice."
                        : `Create an invoice for ${contract.brandName} based on this agreement.`}
                    </p>
                  </div>
                </div>

                {/* Creation itself lives in the invoice composer
                    (/brand-invoices/new). This card stays as the shortcut from
                    the agreement — it just stops being the implementation, so
                    dates, itemised lines and notes have a real home. */}
                <div className="mb-3 flex items-center justify-between rounded-lg border border-input/60 bg-muted/30 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">Agreement value</span>
                  <span className="text-sm font-semibold text-foreground">
                    {fmt.money(contract.contractValueMinor)}
                  </span>
                </div>
                <Button
                  className="w-full gradient-btn text-white mb-2"
                  onClick={() => setLocation(`/brand-invoices/new?contractId=${contract.id}&mode=full`)}
                  disabled={!isAgreementSigned(contract)}
                  data-testid="button-generate-brand-invoice"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  {hasInvoice ? "Create another invoice" : "Create invoice"}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setLocation(`/brand-invoices/new?contractId=${contract.id}&mode=split`)}
                    disabled={!isAgreementSigned(contract)}
                    data-testid="button-split-invoice"
                  >
                    <Scissors className="w-4 h-4 mr-2" />
                    Advance + final
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setLocation(`/brand-invoices/new?contractId=${contract.id}&mode=custom`)}
                    disabled={!isAgreementSigned(contract)}
                    data-testid="button-show-custom-invoice"
                  >
                    <MoneyIcon className="w-4 h-4 mr-2" />
                    Custom amount
                  </Button>
                </div>
              </CardContent>
            </Card>
            )}
          </motion.section>
        </div>

        {/* ── Right rail: summary · files & proof · activity ── */}
        <motion.div variants={fadeUp} className="lg:col-span-1 space-y-6 mt-6 lg:mt-0">
          {/* e-Stamp certificate. We record the certificate the user bought;
              we do not issue, sell or verify stamp duty — and the copy says so,
              because an uploaded picture of stamp paper is not stamping.
              India only: the card sends people to India's e-stamping portal
              and asks for a certificate that only exists there. It waits for
              the org's settings, since before they load the country is the
              viewer's own row. A certificate already recorded still prints on
              the agreement either way. */}
          {canAgree && fmt.ready && fmt.settings.country === "IN" && (
            <Card className="rounded-3xl border bg-card shadow-sm">
              <CardContent className="p-5">
                <h3 className="font-semibold mb-1 pb-2 border-b-2 border-emerald-500/60 inline-block">Stamp duty</h3>
                <p className="text-xs text-muted-foreground mt-2 mb-4 leading-relaxed">
                  Bought an e-stamp for this agreement? Record its certificate number and it prints on the
                  document. DealInSec doesn't sell or pay stamp duty — buy it from{" "}
                  <a
                    href="https://www.shcilestamp.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                    data-testid="link-shcil"
                  >
                    shcilestamp.com
                  </a>{" "}
                  (the government-authorised e-stamping portal) or your state portal.
                </p>
                {!canEditEstamp(contract) && (
                  <p className="text-xs text-muted-foreground mb-3" data-testid="text-estamp-locked">
                    Signed by the {party.toLowerCase()}, so the stamp details can no longer be changed.
                  </p>
                )}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="estamp-no" className="text-xs">Certificate number</Label>
                    <Input
                      id="estamp-no" value={estampNo} onChange={(e) => setEstampNo(e.target.value)}
                      placeholder="IN-WB12345678901234X" className="h-9 text-sm font-mono"
                      data-testid="input-estamp-no"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="estamp-date" className="text-xs">Date</Label>
                      <Input id="estamp-date" type="date" value={estampDate}
                        onChange={(e) => setEstampDate(e.target.value)} className="h-9 text-sm"
                        data-testid="input-estamp-date" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="estamp-amt" className="text-xs">Duty paid ({fmt.symbol})</Label>
                      <Input id="estamp-amt" inputMode="decimal" value={estampAmount}
                        onChange={(e) => setEstampAmount(fmt.cleanInput(e.target.value))}
                        placeholder="500" className="h-9 text-sm" data-testid="input-estamp-amount" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="estamp-auth" className="text-xs">Issued by</Label>
                    <Input id="estamp-auth" value={estampAuthority}
                      onChange={(e) => setEstampAuthority(e.target.value)}
                      placeholder="SHCIL / State Treasury" className="h-9 text-sm"
                      data-testid="input-estamp-authority" />
                  </div>
                  <Button
                    className="w-full h-9 text-sm gradient-btn text-white"
                    onClick={() => saveEstamp.mutate()}
                    disabled={saveEstamp.isPending || !fmt.ready || !canEditEstamp(contract)}
                    data-testid="button-save-estamp"
                  >
                    {saveEstamp.isPending
                      ? <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> Saving…</>
                      : estampNo.trim() ? "Save stamp details" : "Clear stamp details"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="rounded-3xl border bg-card shadow-sm">
            <CardContent className="p-5">
              <h3 className="font-semibold mb-4 pb-2 border-b-2 border-emerald-500/60 inline-block">Agreement summary</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd><StatusBadge status={contract.status} size="compact" /></dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Agreement value</dt>
                  <dd className="font-bold tabular-nums">{fmt.money(contract.contractValueMinor)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Agreement period</dt>
                  <dd className="font-medium text-right">{formatDate(contract.startDate)} – {formatDate(contract.endDate)}</dd>
                </div>
                {contract.signedDate && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Signed on</dt>
                    <dd className="font-medium">{formatDate(contract.signedDate)}</dd>
                  </div>
                )}
                {deal && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Deal type</dt>
                      <dd className="font-medium">{(deal as any).dealType || "Custom"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Deliverables</dt>
                      <dd className="font-medium">{deal.deliverables.length} item{deal.deliverables.length !== 1 ? "s" : ""}</dd>
                    </div>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* Once signed, the signing record (who, when, how) lives here; before
              that, the signing panel is the page's next step, at the top. */}
          {isSigned && (
            <section className="space-y-3">
              <AgreementSignPanel contractId={contract.id} party={party.toLowerCase()} />
            </section>
          )}

          <section id="files-proof" className="space-y-3 scroll-mt-20">
            <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Signed copy and files
            </h3>

            <Card className="rounded-3xl border bg-card shadow-sm">
              <CardContent className="p-4 space-y-3">
                {contract.proofFileName ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                        <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate" data-testid="text-proof-filename">
                          {contract.proofFileName}
                        </p>
                        <p className="text-xs text-muted-foreground">Signed copy on file</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 gradient-btn text-white"
                        onClick={() => { window.location.href = `/api/contracts/${params.id}/proof`; }}
                        data-testid="button-download-proof"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                      {canAgree && (
                        <Button
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                          data-testid="button-replace-proof"
                        >
                          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Replace"}
                        </Button>
                      )}
                    </div>
                  </>
                ) : !canAgree ? (
                  // The server's rule for POST /api/contracts/:id/proof (agreements.create), mirrored.
                  <p className="text-sm text-muted-foreground py-2" data-testid="text-proof-role">
                    No signed copy on file. Your role can't upload one, so ask your workspace owner.
                  </p>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover-elevate active-elevate-2 transition-colors"
                    data-testid="button-upload-proof"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span className="text-sm">Uploading…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-6 h-6" />
                        <span className="text-sm font-medium">Upload a signed copy</span>
                        <span className="text-xs">PDF or image, up to 5 MB</span>
                      </>
                    )}
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </CardContent>
            </Card>
          </section>

          <ActivityRail contractId={contract.id} />
        </motion.div>
        </div>
      </motion.main>


      <BottomNav />
    </div>
  );
}


// ─── Next step once signed: invoice it ──────────────────────────────────────
// The same composer link the invoice card below already offers; this only puts
// it first. While the deal's invoices are still loading it shows neither
// "Raise" nor "View", so it never offers the wrong one for a moment.
function SignedNextStep({
  contractId, invoices, invoicesLoading, canInvoice, brandName,
}: {
  contractId: number;
  invoices: BrandInvoice[];
  invoicesLoading: boolean;
  canInvoice: boolean;
  brandName: string;
}) {
  const invoiced = invoices.length > 0;
  return (
    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-4" data-testid="agreement-next-step">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4" aria-hidden /> Signed{invoiced ? " and invoiced" : ". Next, create the invoice"}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {invoicesLoading
              ? "Checking for invoices…"
              : invoiced
              ? `${invoices.length} invoice${invoices.length > 1 ? "s" : ""} created for ${brandName}.`
              : canInvoice
              ? `Create the invoice for ${brandName} from this agreement.`
              : "Your role can't create invoices. Ask a teammate with invoice access."}
          </p>
        </div>
        {invoicesLoading ? (
          <Skeleton className="h-9 w-32" aria-hidden />
        ) : invoiced ? (
          <Link href={`/brand-invoices/${invoices[0].id}`}>
            <Button size="sm" variant="outline" data-testid="button-next-view-invoice">
              <Receipt className="w-4 h-4 mr-1.5" /> View invoice
            </Button>
          </Link>
        ) : canInvoice ? (
          <Link href={`/brand-invoices/new?contractId=${contractId}&mode=full`}>
            <Button size="sm" className="gradient-btn text-white" data-testid="button-next-raise-invoice">
              <Receipt className="w-4 h-4 mr-1.5" /> Create invoice <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}

// ─── Live preview of the printable agreement ────────────────────────────────
// The frame stays invisible until its document has loaded, with a sheet-shaped
// placeholder underneath, then fades in (opacity only, so nothing readable
// moves). Printing only happens from the full view's own button.
function PreviewFrame({ src }: { src: string }) {
  const calm = useCalmMotion();
  const [loaded, setLoaded] = useState(false);
  const [settled, setSettled] = useState(false);
  return (
    <div className="relative rounded-xl border border-border/60 overflow-hidden bg-white h-[380px] lg:h-[440px]">
      {!settled && (
        <div className="absolute inset-0 p-6 space-y-4" role="status" aria-busy={!loaded} data-testid="agreement-preview-loading">
          <span className="sr-only">Loading the agreement preview…</span>
          <div className="flex justify-between gap-6" aria-hidden>
            <div className="space-y-2"><Skeleton className="h-6 w-36 bg-neutral-200" /><Skeleton className="h-3 w-24 bg-neutral-200" /></div>
            <div className="space-y-2 flex flex-col items-end"><Skeleton className="h-4 w-16 rounded-full bg-neutral-200" /><Skeleton className="h-3 w-28 bg-neutral-200" /></div>
          </div>
          {[100, 92, 96, 70, 100, 88, 60].map((w, i) => (
            <Skeleton key={i} className="h-3 bg-neutral-200" style={{ width: `${w}%` }} aria-hidden />
          ))}
        </div>
      )}
      <motion.iframe
        src={src}
        title="Agreement preview"
        className="relative w-full h-full"
        loading="lazy"
        initial={false}
        animate={{ opacity: loaded ? 1 : 0 }}
        transition={calm ? { duration: 0 } : tBase}
        onLoad={() => { setLoaded(true); if (calm) setSettled(true); }}
        onAnimationComplete={() => { if (loaded) setSettled(true); }}
      />
    </div>
  );
}

// ─── Activity timeline rail ──────────────────────────────────────────────────
// Agreement-scoped slice of the org activity log. Hidden entirely for members
// whose role lacks activity.view (the query 403s and we render nothing).
function ActivityRail({ contractId }: { contractId: number }) {
  // A timestamp in the viewer's own locale — when something happened is about
  // them reading it, not about the org's currency.
  const { locale } = useLocale();
  const { data: activity = [], isError } = useQuery<{
    id: number; userName: string | null; action: string; entityType: string;
    entityId: string | null; createdAt: string;
  }[]>({ queryKey: ["/api/org/activity"], retry: false });
  const rows = activity
    .filter((a) => a.entityType === "agreement" && a.entityId === String(contractId))
    .slice(0, 5);
  if (isError || !rows.length) return null;
  return (
    <Card className="rounded-3xl border bg-card shadow-sm">
      <CardContent className="p-5">
        <h3 className="font-semibold mb-4">Activity</h3>
        <ol className="space-y-3.5">
          {rows.map((a) => (
            <li key={a.id} className="flex items-start gap-2.5 text-sm">
              <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="leading-snug">
                  Agreement {a.action}
                  <span className="text-muted-foreground"> by {a.userName ?? "someone"}</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {new Date(a.createdAt).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/settings" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          View full activity <ExternalLink className="w-3 h-3" />
        </Link>
      </CardContent>
    </Card>
  );
}
