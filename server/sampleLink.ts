/**
 * The SAMPLE client link (/d/sample, shared/sample-link.ts): the real client screens, answered from example values.
 *
 * Stateless by design: nothing is read from or written to the database, no email is sent, no view or signature is
 * recorded, and nothing a visitor types (their name, email, signature, a transaction ID) is stored or logged. Each
 * step answers the way the real one does, so the screens behave exactly as a client's would. Registered BEFORE the
 * real public routes (server/routes.ts), on exact paths only.
 */
import type { Express } from "express";
import { buildQuoteShareSnapshot } from "@shared/quoteShare";
import { buildAgreementShareSnapshot } from "@shared/contractSign";
import { DEFAULT_LOCALE_SETTINGS } from "@shared/schema-values";
import { buildDealTerms, templateById, addDaysIso } from "@shared/deal-templates";
import { normalizePaymentRef, upiPayUri } from "@shared/deal-link";
import { isoDateInZone } from "@shared/invoice-numbering";
import { SAMPLE_AGREEMENT_TOKEN, SAMPLE_DEAL, SAMPLE_QUOTE_TOKEN } from "@shared/sample-link";
import { isValidSignatureDataUrl } from "./signature-data";

/** The example deal, as the real link would carry it (dates start today, so it never looks stale). */
export function sampleDocuments(now = new Date()) {
  const tpl = templateById(SAMPLE_DEAL.templateId)!;
  const settings = DEFAULT_LOCALE_SETTINGS;
  const startDate = isoDateInZone(settings.timezone, now);
  const endDate = addDaysIso(startDate, tpl.days);
  const { standardTermIds, customTerms } = buildDealTerms({
    advancePercent: SAMPLE_DEAL.advancePercent, revisions: tpl.revisions, notIncluded: tpl.notIncluded,
    totalMinor: SAMPLE_DEAL.totalMinor, currency: settings.currency, locale: settings.locale,
  });
  const deliverables = tpl.deliverables.map((d) => ({ ...d, notes: "" }));
  const quote = buildQuoteShareSnapshot({
    issuerName: SAMPLE_DEAL.issuerName,
    deal: {
      brandName: SAMPLE_DEAL.clientName, dealTitle: SAMPLE_DEAL.dealTitle, dealType: tpl.dealType,
      deliverables: deliverables as any, startDate, endDate, dealAmountMinor: SAMPLE_DEAL.totalMinor,
      standardTermIds, customTerms, advancePercent: SAMPLE_DEAL.advancePercent,
    },
    quoteId: 0, version: 1, settings, now, oneLink: true, quoteNumber: "SAMPLE",
  });
  const agreement = buildAgreementShareSnapshot({
    issuerName: SAMPLE_DEAL.issuerName,
    contract: { brandName: SAMPLE_DEAL.clientName, contractName: SAMPLE_DEAL.dealTitle, startDate, endDate, contractValueMinor: SAMPLE_DEAL.totalMinor },
    dealType: tpl.dealType, exclusive: false, deliverables, dealStandardTermIds: standardTermIds, dealCustomTerms: customTerms, settings,
  });
  const pay = {
    upiId: SAMPLE_DEAL.upiId,
    payeeName: SAMPLE_DEAL.issuerName,
    upiUri: upiPayUri({ upiId: SAMPLE_DEAL.upiId, payeeName: SAMPLE_DEAL.issuerName, amountMinor: quote.advanceMinor ?? 0, currency: settings.currency, note: "Advance SAMPLE" }),
    paymentLink: null,
    paymentHost: null,
  };
  return { quote, agreement, pay };
}

export function registerSampleLinkRoutes(app: Express) {
  app.get(`/api/public/quotes/${SAMPLE_QUOTE_TOKEN}`, (_req, res) => {
    const { quote, pay } = sampleDocuments();
    res.json({
      snapshot: quote,
      acceptedAt: null,
      sample: true,
      flow: {
        agreement: { token: SAMPLE_AGREEMENT_TOKEN, signed: false, signedAt: null },
        pay,
        advanceClaimedAt: null,
        advanceClaimRef: null,
        advanceReceivedAt: null,
        invoices: [],
      },
    });
  });

  app.post(`/api/public/quotes/${SAMPLE_QUOTE_TOKEN}/accept`, (_req, res) => {
    res.json({ ok: true, acceptedAt: new Date() });
  });

  app.get(`/api/public/agreements/${SAMPLE_AGREEMENT_TOKEN}`, (_req, res) => {
    const { agreement } = sampleDocuments();
    res.json({ snapshot: agreement, signed: false, signedAt: null, signerName: null, signerEmail: null, signatureDataUrl: null, documentIntegrity: null, sample: true });
  });

  // The same checks as a real signature, so the sample teaches the real step; then nothing is kept.
  app.post(`/api/public/agreements/${SAMPLE_AGREEMENT_TOKEN}/sign`, (req: any, res) => {
    const signerName = String(req.body?.signerName || "").trim();
    if (signerName.length < 2) return res.status(400).json({ error: "Please enter the signer's full name." });
    const signerEmail = String(req.body?.signerEmail || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signerEmail)) return res.status(400).json({ error: "Please enter your email. Your signed copy is sent there." });
    if (!isValidSignatureDataUrl(req.body?.signatureDataUrl)) return res.status(400).json({ error: "Please draw a signature before signing." });
    if (req.body?.agree !== true) return res.status(400).json({ error: "Please confirm you agree to sign electronically." });
    res.json({ ok: true, signedAt: new Date() });
  });

  app.post(`/api/public/deals/${SAMPLE_QUOTE_TOKEN}/paid`, (req: any, res) => {
    const ref = normalizePaymentRef(req.body?.ref);
    if (ref === undefined) return res.status(400).json({ error: "That doesn't look like a transaction ID. Check the number, or leave it empty." });
    res.json({ ok: true, advanceClaimedAt: new Date(), advanceClaimRef: ref });
  });
}
