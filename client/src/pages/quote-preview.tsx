/**
 * Quotation document — built on the DealInSec document system.
 *
 * The printable artifact is a PagedDocument of explicit A4 sheets: exact
 * "Page X of Y", no orphan headings, intentional composition instead of the
 * old accidental bottom whitespace. Identity: the shared brand band (the
 * quotation keeps the green that was already its strength), PREPARED BY /
 * PREPARED FOR, a deliverables table that flows cleanly past one page,
 * a prominent total, a payment schedule derived ONLY when the deal's terms
 * state exactly one advance percentage, and numbered terms.
 *
 * The quotation number is stable (QT-xxxx from the quote row) rather than the
 * old date-derived string that changed every day the page was opened.
 */
import { useEffect, useMemo } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useIssuer } from "@/hooks/useIssuer";
import { useMoney } from "@/hooks/use-locale";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/bottom-nav";
import { ArrowLeft, Download, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import type { Deal, Quote } from "@shared/schema";
import { STANDARD_TERMS, termsForPhase, recordNo } from "@shared/schema-values";
import { getDeliverableLabels } from "@shared/dealTypeTaxonomy";
import { brandTermRows, dealAudienceLabels } from "@shared/audience";
import { PagedDocument, type DocBlock } from "@/components/document/paged";
import { useDocumentStyle } from "@/hooks/use-document-style";
import {
  DocHeader, docFooter, SectionTitle, TwoParties, Party, tableBlocks, TotalBlock,
  SignatureCell, DocWarnings, docMoney, docDate, KV,
} from "@/components/document/primitives";
import {
  detectPaymentConflicts, deriveSchedule, validateDocData,
} from "@/components/document/checks";
import { DocLocalePending } from "@/components/document/locale-pending";
import { DetailSkeleton, DetailUnavailable } from "@/components/document/detail-states";
import { httpErrorKind } from "@shared/http-error-kind";
import { QuoteSharePanel } from "@/components/quote-share-panel";
import { formatTaxRegistration, invoiceTaxProfile, taxRegistrations } from "@shared/invoice-tax";

function slugify(s: string): string {
  return (s || "").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
}

const STEPS = [
  { label: "Deal", step: 1 },
  { label: "Quotation", step: 2 },
  { label: "Agreement", step: 3 },
  { label: "Invoice", step: 4 },
];

export default function QuotePreviewPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { style: docStyle } = useDocumentStyle();
  const issuer = useIssuer();
  // The ORG's locale — a quotation prints the same currency for every teammate.
  const fmt = useMoney();
  const loc = fmt.settings;

  const { data: deal, isLoading: dealLoading, isError: dealError, error: dealErr, refetch: refetchDeal, isFetching: dealFetching } = useQuery<Deal>({
    queryKey: ["/api/deals", params.id],
  });
  const dLabels = getDeliverableLabels(deal?.dealType);

  const { data: quote, isLoading: quoteLoading, isError: quoteError, refetch: refetchQuote, isFetching: quoteFetching } = useQuery<Quote | null>({
    queryKey: ["/api/deals", params.id, "quote"],
    queryFn: async () => {
      const res = await fetch(`/api/deals/${params.id}/quote`, { credentials: "include", headers: { "X-DealInSec-Money": "minor" } });
      // 404 is "no quote row yet" (the legacy number below). Anything else is a
      // failure: printing the fallback number then would put a wrong number
      // on a document the client receives.
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${res.status}: ${await res.text().catch(() => "")}`);
      return res.json();
    },
  });

  const dealId = parseInt(params.id || "0");
  // Stable identity from the quote row; legacy date-based fallback only when
  // no quote row exists yet.
  // The number the client was given, when the quote was shared (the workspace's own series since 28 Nov 2026).
  const sharedNumber = (quote?.shareSnapshot as { quoteNumber?: string } | null | undefined)?.quoteNumber;
  const quoteNumber = sharedNumber || (quote
    ? recordNo("quotation", quote.id)
    : `QT-D${dealId}`);
  const issuedOn = quote?.createdAt ? new Date(quote.createdAt) : new Date();
  const validUntil = new Date(issuedOn.getTime() + 30 * 86400000);

  useEffect(() => {
    if (!deal) return;
    const previous = document.title;
    document.title = `Quote_${slugify(deal.brandName) || "Quote"}_${quoteNumber}`;
    return () => { document.title = previous; };
  }, [deal, quoteNumber]);

  const fullName = issuer.name || `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "—";

  /* ── Document blocks ─────────────────────────────────────────────────── */
  const blocks = useMemo<DocBlock[]>(() => {
    if (!deal) return [];
    const out: DocBlock[] = [];
    const partyWord = dealAudienceLabels(deal.dealType).partyLower;
    // Only the terms the deal states; the creator sees what is missing in
    // Protection Check, and a document sent to a brand does not print blanks.
    const brandRows = brandTermRows((deal as any).brandTerms, { withCampaign: true });

    out.push({
      key: "head",
      keepWithNext: true,
      node: (
        <DocHeader
          brand={fullName !== "—" ? fullName : undefined}
          docType="Quotation"
          docNo={quoteNumber}
          status={quote?.status === "revised" ? "Revised" : undefined}
          meta={[
            { label: "Date", value: docDate(issuedOn, loc) },
            { label: "Valid until", value: docDate(validUntil, loc) },
            ...(quote && quote.version > 1 ? [{ label: "Version", value: `v${quote.version}` }] : []),
          ]}
        />
      ),
    });

    out.push({
      key: "parties",
      node: (
        <TwoParties
          left={
            <Party
              heading="Prepared by"
              name={fullName}
              // The same registrations, labels and order the invoice prints
              // (shared/invoice-tax.ts). Outside India the gstNumber slot holds
              // a VAT or other number, which "GSTIN:" mislabelled. India's
              // profile is PAN then GSTIN, so its quotation is unchanged.
              lines={[issuer.billingAddress, issuer.email, issuer.phone, ...taxRegistrations(invoiceTaxProfile(loc.country), issuer).map(formatTaxRegistration)]}
            />
          }
          right={
            <Party
              heading="Prepared for"
              name={deal.brandName}
              lines={[deal.dealTitle, `Engagement: ${docDate(deal.startDate, loc)} – ${docDate(deal.endDate, loc)}`]}
            />
          }
        />
      ),
    });

    out.push({
      key: "deliv-title",
      keepWithNext: true,
      node: (
        <div>
          <SectionTitle>
            {deal.deliverableMode === "any_one" ? `Deliverable options — ${partyWord} selects one` : "Deliverables & services"}
          </SectionTitle>
          {deal.deliverableMode === "any_one" && (
            <p className="doc-small doc-muted-t">The {partyWord} may choose one of the following options.</p>
          )}
        </div>
      ),
    });

    out.push(
      ...tableBlocks({
        keyPrefix: "deliv",
        cols: [
          { label: "#", width: "8mm", align: "center" },
          { label: dLabels.category, width: "30mm" },
          { label: dLabels.type },
          { label: "Qty", width: "12mm", align: "center" },
          { label: "Frequency", width: "22mm" },
          { label: "Notes", width: "48mm" },
        ],
        rows: deal.deliverables ?? [],
        renderCell: (d: any, ci, ri) =>
          ci === 0 ? <span className="doc-muted-t doc-num">{ri + 1}</span>
          : ci === 1 ? <span style={{ fontWeight: 600 }}>{d.platform}</span>
          : ci === 2 ? d.contentType
          : ci === 3 ? <span style={{ fontWeight: 600 }}>{d.quantity}</span>
          : ci === 4 ? d.frequency
          : <span className="doc-small doc-muted-t">{d.notes || "—"}</span>,
      }),
    );

    if (brandRows.length) {
      out.push({
        key: "brand-terms",
        node: (
          <div>
            <SectionTitle>Campaign, usage &amp; exclusivity</SectionTitle>
            <div style={{ display: "grid", gap: "2.5mm" }}>
              {brandRows.map((r) => (
                <KV key={r.key} label={r.label}>{r.value}</KV>
              ))}
            </div>
          </div>
        ),
      });
    }

    // The currency decides the split's rounding factor (1 for JPY, 100 for
    // INR), so it must be the document's — the one the server's split uses.
    const schedule = deriveSchedule((deal as any).customTerms, deal.dealAmountMinor, loc.currency);
    out.push({
      key: "total",
      node: (
        <TotalBlock
          label="Total deal value"
          amountMinor={deal.dealAmountMinor}
          note={`Subject to applicable taxes · ${loc.currency}`}
        />
      ),
    });

    if (schedule) {
      out.push({
        key: "schedule",
        node: (
          <div>
            <SectionTitle>Payment schedule</SectionTitle>
            <table className="doc-table">
              <tbody>
                {schedule.map((s) => (
                  <tr key={s.label}>
                    <td>{s.label}</td>
                    <td className="doc-td-r doc-num" style={{ fontWeight: 600, width: "40mm" }}>{docMoney(s.amountMinor, loc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="doc-small doc-muted-t" style={{ marginTop: "1.5mm" }}>
              As per the payment terms below.
            </p>
          </div>
        ),
      });
    }

    // Terms — numbered, chunked so long lists flow without orphaning the title.
    const selectedIds = ((deal as any).standardTermIds as string[] | null) ?? STANDARD_TERMS.map((t) => t.id);
    const terms: string[] = [
      ...termsForPhase(selectedIds, "quotation").map((t) => t.label),
      ...((deal as any).customTerms ?? "").split("\n").map((l: string) => l.trim()).filter(Boolean),
    ];
    if (terms.length) {
      out.push({
        key: "terms-title",
        keepWithNext: true,
        node: <SectionTitle>Terms &amp; conditions</SectionTitle>,
      });
      const CHUNK = 6;
      for (let i = 0; i < terms.length; i += CHUNK) {
        out.push({
          key: `terms-${i}`,
          node: (
            <ol className="doc-body" style={{ margin: 0, paddingLeft: "6mm", listStyleType: "decimal", display: "grid", gap: "1.6mm" }} start={i + 1}>
              {terms.slice(i, i + CHUNK).map((t, j) => (
                <li key={j} className="doc-muted-t" style={{ paddingLeft: "1mm" }}>{t}</li>
              ))}
            </ol>
          ),
        });
      }
    }

    // Next step. A QUOTATION is accepted, never signed — the AGREEMENT is the
    // document that carries a signature (see contract-pdf.tsx). No client
    // pen-line here on purpose: printing one implied the client had to sign
    // THIS document, which is exactly the confusion this section used to
    // cause. "Prepared by" is the freelancer's own record, not a counter-
    // party signature, so it stays.
    out.push({
      key: "acceptance",
      node: (
        <div>
          <SectionTitle>Next step</SectionTitle>
          <p className="doc-small doc-muted-t" style={{ margin: "0 0 4mm" }}>
            Accept this quotation online to confirm your approval of the proposed project, before {docDate(validUntil, loc)}.
            An agreement will be provided separately for review and electronic signing.
          </p>
          {/* Constrained to one column's width, not the full page: this used
              to sit beside a second cell in a 2-column grid, and the pen
              line (.doc-sig-box's bottom border) stretches to fill whatever
              contains it — full width reads as one enormous, empty
              underline once the client cell it used to sit beside is gone. */}
          <div style={{ maxWidth: "70mm" }}>
            <SignatureCell
              heading="Prepared by"
              name={fullName}
              date={docDate(issuedOn, loc)}
              signatureUrl={issuer.digitalSignature || null}
            />
          </div>
        </div>
      ),
    });

    out.push({
      key: "closing",
      node: (
        <p className="doc-small doc-muted-t" style={{ textAlign: "center" }}>
          {/* The currency's name, not its code: quotations already in clients'
              hands read "Indian Rupees" here and must re-render unchanged. */}
          This quotation is an offer, not an invoice. Prices are in {fmt.currencyName} and valid until {docDate(validUntil, loc)}.
        </p>
      ),
    });

    return out;
  }, [deal, quote, issuer, fullName, quoteNumber, loc, fmt]);

  /* ── Screen states ───────────────────────────────────────────────────── */
  // Not before the org's settings load: until then `loc` is the viewer's own
  // row, which prints the wrong currency and tax labels for an invitee.
  if (!dealLoading && deal && !fmt.ready) {
    return <DocLocalePending failed={fmt.failed} onRetry={fmt.retry} />;
  }
  if (dealLoading || !deal || quoteLoading || quoteError) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="glass-header sticky top-0 z-40 print:hidden">
          <div className="flex items-center gap-3 px-4 py-4">
            <Link href={`/deals/${params.id}`}>
              <Button variant="ghost" size="icon" aria-label="Back to the deal"><ArrowLeft className="w-5 h-5" /></Button>
            </Link>
            <h1 className="text-xl lg:text-lg font-bold lg:font-semibold">Quotation preview</h1>
          </div>
        </header>
        <main className="px-4 py-4 lg:max-w-4xl lg:mx-auto lg:px-8 lg:py-6">
          {dealLoading || (deal && quoteLoading) ? (
            <DetailSkeleton what="quotation" layout="document" />
          ) : deal ? (
            <DetailUnavailable
              kind="failed"
              what="quotation"
              backHref={`/deals/${params.id}`}
              backLabel="Back to the deal"
              onRetry={() => refetchQuote()}
              retrying={quoteFetching}
            />
          ) : (
            <DetailUnavailable
              // The quotation is read through its deal: no deal, no quotation.
              kind={dealError ? httpErrorKind(dealErr) : "not_found"}
              what="quotation"
              backHref="/deals"
              backLabel="Back to deals"
              onRetry={() => refetchDeal()}
              retrying={dealFetching}
            />
          )}
        </main>
        <BottomNav />
      </div>
    );
  }

  const warnings = [
    ...validateDocData({
      clientName: deal.brandName,
      sellerName: fullName === "—" ? "" : fullName,
      amountMinor: deal.dealAmountMinor,
      startDate: deal.startDate,
      endDate: deal.endDate,
    }),
    ...detectPaymentConflicts((deal as any).customTerms),
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="glass-header sticky top-0 z-40 print:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Link href={`/deals/${params.id}`}>
              <Button variant="ghost" size="icon" aria-label="Back to the deal"><ArrowLeft className="w-5 h-5" /></Button>
            </Link>
            <h1 className="text-xl lg:text-lg font-bold lg:font-semibold">Quotation preview</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()} className="flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Download PDF
          </Button>
        </div>
      </header>

      {/* 4-step timeline (screen only) */}
      <div className="px-4 pt-4 pb-2 print:hidden">
        <div className="flex items-center justify-between">
          {STEPS.map((s, idx) => {
            const isCompleted = s.step < 2;
            const isActive = s.step === 2;
            return (
              <div key={s.step} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all ${
                    isCompleted ? "bg-emerald-500 text-white" : isActive ? "bg-amber-400 text-white ring-2 ring-amber-300/50" : "bg-muted text-muted-foreground"}`}>
                    {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : isActive ? <span className="w-2.5 h-2.5 rounded-full bg-white" /> : s.step}
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${
                    isCompleted ? "text-emerald-600 dark:text-emerald-400" : isActive ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-muted-foreground"}`}>
                    {s.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 rounded-full ${s.step < 2 ? "bg-emerald-400" : s.step === 2 ? "bg-amber-300" : "bg-muted"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {quote?.status === "revised" && (
        <div className="px-4 pt-2 print:hidden">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">This quotation is out of date</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">The deal was edited after this quotation was created. Go back to the deal and create a new quotation.</p>
            </div>
          </div>
        </div>
      )}

      <main className="px-4 py-4 animate-fade-in lg:max-w-4xl lg:mx-auto lg:px-8 lg:py-6">
        <DocWarnings warnings={warnings} />

        <PagedDocument
          blocks={blocks}
          locale={loc}
          footer={docFooter(quoteNumber, `Deal ${recordNo("deal", deal.id)}`, docStyle.footerNote)}
        />

        <div className="mt-4 print:hidden">
          <QuoteSharePanel dealId={deal.id} party={dealAudienceLabels(deal.dealType).partyLower} />
        </div>

        {!sharedNumber && (
          <p className="text-xs text-muted-foreground px-1 pt-4 print:hidden">
            Your quotation is ready. Next, create the agreement from this deal, get it signed online and raise the invoices, free on every plan.
          </p>
        )}

        {/* Stacked on narrow phones: side by side, the two labels need ~420px. */}
        <div className="flex flex-col min-[440px]:flex-row gap-3 pb-2 print:hidden pt-2">
          <Button variant="outline" className="flex-1 h-12 rounded-xl font-semibold" onClick={() => window.print()}>
            <Download className="w-4 h-4 mr-2" /> Download PDF
          </Button>
          <Link href={`/deals/${params.id}/contract`} className="flex-1">
            <Button className="w-full h-12 rounded-xl font-semibold gradient-btn text-white">
              Continue to agreement <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
