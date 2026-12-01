/**
 * Client-facing agreement signing.
 *
 * Same split as server/quoteShare.ts (read that file's header first — same
 * token pattern, same rate limiter, same redaction discipline). The
 * difference here is that a successful sign is a BUSINESS EVENT: it sets
 * `contracts.status = "Signed"` and `signedByBrand = true`, exactly the state
 * the existing manual proof-upload path already produces (server/routes.ts,
 * POST /api/contracts/:id/proof) — this is a second way to reach that same
 * state, not a parallel one, so Money Radar, Deal Health, the workflow
 * stepper and the invoice ceiling all keep working with no change.
 *
 * Legal wording, unchanged from everywhere else this product says it:
 * electronic acceptance with an audit record, NOT a Digital Signature
 * Certificate or Aadhaar eSign.
 */
import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./auth";
import { memberCan, canReadModule } from "@shared/permissions";
import { documentLocaleSettings } from "@shared/money";
import { computeDocumentHash, verifyDocumentHash } from "@shared/contractSign";
import { sendEmail, agreementSignedByClientEmail, signedAgreementCopyEmail, appUrl } from "./emails";
import { issuedCurrency } from "./routes";
import { logOrgActivity } from "./entitlements";
import { createAgreementSignLink } from "./services/sharing";
import { chargeForFirstLink } from "./billing/link-credits";
import { clientIp } from "./client-ip";
import { isValidSignatureDataUrl } from "./signature-data";
import { OWNER_PREVIEW_ERROR, ownerIsViewing } from "./owner-preview";

const inOrg = (resource: { organizationId?: string | null; userId?: string | null } | null | undefined, user: { id: string; organizationId?: string | null }): boolean => {
  if (!resource) return false;
  if (resource.organizationId) return resource.organizationId === user.organizationId;
  return resource.userId === user.id;
};

const PER_IP_PER_DAY = 60;
const ipHits = new Map<string, { day: string; n: number }>();
function takeQuota(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const hit = ipHits.get(ip);
  if (!hit || hit.day !== day) {
    if (ipHits.size > 5000) ipHits.clear();
    ipHits.set(ip, { day, n: 1 });
    return true;
  }
  if (hit.n >= PER_IP_PER_DAY) return false;
  hit.n++;
  return true;
}



export function registerAgreementSignRoutes(app: Express) {
  // ── Owner side: authenticated, org-scoped ──────────────────────────────

  app.get("/api/contracts/:id/sign-share", isAuthenticated, async (req: any, res) => {
    try {
      // The signer's name and email are agreement data: the same module-read rule as the agreement itself.
      if (!canReadModule(req.user, "agreements")) return res.status(403).json({ code: "FORBIDDEN", error: "Your role doesn't include access to agreements." });
      const contract = await storage.getContract(parseInt(req.params.id, 10));
      if (!contract || !inOrg(contract, req.user)) return res.status(404).json({ error: "Agreement not found" });
      if (!contract.clientShareToken || contract.clientShareRevokedAt) return res.json({ active: false, signed: contract.signedByBrand });
      res.json({
        active: true,
        signed: contract.signedByBrand,
        url: `/s/${contract.clientShareToken}`,
        sharedAt: contract.clientSharedAt,
        viewCount: contract.clientShareViewCount,
        signerName: contract.clientSignerName,
        signerEmail: contract.clientSignerEmail,
        signedAt: contract.clientSignedAt,
        documentIntegrity: contract.clientSignedAt ? verifyDocumentHash(contract, contract.documentHash) : null,
      });
    } catch (err) {
      console.error("[agreement-sign] status error:", err);
      res.status(500).json({ error: "Couldn't load the signing link." });
    }
  });

  app.post("/api/contracts/:id/sign-share", isAuthenticated, async (req: any, res) => {
    try {
      const contract = await storage.getContract(parseInt(req.params.id, 10));
      if (!contract || !inOrg(contract, req.user)) return res.status(404).json({ error: "Agreement not found" });
      if (!memberCan(req.user, "agreements.create")) return res.status(403).json({ error: "Your role doesn't allow sending this for signature." });
      const charge = await chargeForFirstLink(req.user, { contractId: contract.id });
      if (!charge.ok) return res.status(charge.status).json({ code: charge.code, error: charge.error });
      const r = await createAgreementSignLink(req.user, contract.id);
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      res.json({ active: true, url: r.url, sharedAt: r.sharedAt });
    } catch (err) {
      console.error("[agreement-sign] create error:", err);
      res.status(500).json({ error: "Couldn't create the signing link." });
    }
  });

  app.post("/api/contracts/:id/sign-share/revoke", isAuthenticated, async (req: any, res) => {
    try {
      if (!memberCan(req.user, "agreements.create")) {
        return res.status(403).json({ error: "Your role doesn't allow revoking this link." });
      }
      const contract = await storage.getContract(parseInt(req.params.id, 10));
      if (!contract || !inOrg(contract, req.user)) return res.status(404).json({ error: "Agreement not found" });
      // Dedicated writer: an unsigned Pending agreement goes back to Draft; a signed one keeps its status.
      await storage.revokeContractShare(contract.id);
      res.json({ active: false });
    } catch (err) {
      console.error("[agreement-sign] revoke error:", err);
      res.status(500).json({ error: "Couldn't revoke the signing link." });
    }
  });

  // ── Public side: no session, token-only, rate-limited ──────────────────

  app.get("/api/public/agreements/:token", async (req: any, res) => {
    try {
      if (!takeQuota(clientIp(req))) return res.status(429).json({ error: "Too many requests. Try again shortly." });
      const token = String(req.params.token || "");
      if (token.length < 30 || token.length > 40) return res.status(404).json({ error: "Agreement not found." });
      const contract = await storage.getContractByShareToken(token);
      if (!contract || contract.clientShareRevokedAt || !contract.clientSignShareSnapshot) {
        return res.status(404).json({ error: "This signing link is no longer available." });
      }
      // The freelancer's own look is a preview: not counted as a client view, and it cannot sign (below).
      const ownerLooking = await ownerIsViewing(req, contract, (id) => storage.getUser(id));
      if (!ownerLooking) storage.updateContract(contract.id, { clientShareViewCount: (contract.clientShareViewCount ?? 0) + 1 }).catch(() => {});
      res.json({
        ...(ownerLooking ? { ownerPreview: true } : {}),
        snapshot: contract.clientSignShareSnapshot,
        signed: contract.signedByBrand,
        signedAt: contract.clientSignedAt,
        signerName: contract.clientSignerName,
        signerEmail: contract.clientSignerEmail,
        // Only ever returned to whoever holds this exact token — which is the
        // person who drew it. Letting them see (and print) their own
        // signature again on a later visit is the point of a "download your
        // signed agreement" page; it is not exposed anywhere the token's
        // holder didn't already have access to.
        signatureDataUrl: contract.signedByBrand ? contract.clientSignatureDataUrl : null,
        documentIntegrity: contract.clientSignedAt ? verifyDocumentHash(contract, contract.documentHash) : null,
      });
    } catch (err) {
      console.error("[agreement-sign] public view error:", err);
      res.status(500).json({ error: "Couldn't load this agreement." });
    }
  });

  app.post("/api/public/agreements/:token/sign", async (req: any, res) => {
    try {
      if (!takeQuota(clientIp(req))) return res.status(429).json({ error: "Too many requests. Try again shortly." });
      const token = String(req.params.token || "");
      // Same exact-length gate as the GET route — newToken() always produces
      // this length, so anything else cannot be a real token and is rejected
      // before it ever reaches the database.
      if (token.length < 30 || token.length > 40) return res.status(404).json({ error: "This signing link is no longer available." });
      const contract = await storage.getContractByShareToken(token);
      if (!contract || contract.clientShareRevokedAt || !contract.clientSignShareSnapshot) {
        return res.status(404).json({ error: "This signing link is no longer available." });
      }
      // Early check FIRST, before touching anything the model/client sent —
      // fails fast for the common case (an already-signed link reloaded) and
      // avoids validating a body that can't lead anywhere. This alone is
      // NOT the concurrency guard: two requests can both pass it before
      // either writes. The real guard is the atomic claim in
      // claimContractSignatureOnce below, whose WHERE clause is what
      // actually decides which of two simultaneous signers wins.
      if (contract.signedByBrand) {
        return res.status(409).json({ error: "This agreement has already been signed.", signedAt: contract.clientSignedAt });
      }
      // The freelancer signed in to the workspace that owns this agreement is never the client (server/owner-preview.ts).
      if (await ownerIsViewing(req, contract, (id) => storage.getUser(id))) return res.status(403).json({ error: OWNER_PREVIEW_ERROR, ownerPreview: true });

      const signerName = String(req.body?.signerName || "").trim().slice(0, 120);
      if (signerName.length < 2) return res.status(400).json({ error: "Please enter the signer's full name." });
      const signerEmailRaw = String(req.body?.signerEmail || "").trim().slice(0, 200);
      const signerEmail = signerEmailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signerEmailRaw) ? signerEmailRaw : null;
      // Required (27 Nov 2026): the signed copy is sent there, and it makes the signing record stronger.
      if (!signerEmail) return res.status(400).json({ error: "Please enter your email. Your signed copy is sent there." });
      if (!isValidSignatureDataUrl(req.body?.signatureDataUrl)) {
        return res.status(400).json({ error: "Please draw a signature before signing." });
      }
      if (req.body?.agree !== true) {
        return res.status(400).json({ error: "Please confirm you agree to sign electronically." });
      }

      const now = new Date();
      // The hash covers exactly the fields being written here — computed from
      // the SAME values before they're stored, not re-read afterwards, so it
      // can never drift from what verifyDocumentHash later recomputes.
      const documentHash = computeDocumentHash({
        clientSignShareSnapshot: contract.clientSignShareSnapshot,
        clientSignerName: signerName,
        clientSignerEmail: signerEmail,
        clientSignatureDataUrl: req.body.signatureDataUrl,
        clientSignedAt: now,
      });
      const updated = await storage.claimContractSignatureOnce(contract.id, token, {
        status: "Signed",
        signedDate: now.toISOString().slice(0, 10),
        clientSignedAt: now,
        clientSignerName: signerName,
        clientSignerEmail: signerEmail,
        clientSignatureDataUrl: req.body.signatureDataUrl,
        clientSignerIp: clientIp(req),
        documentHash,
      });
      if (!updated) {
        // Someone else's request won the atomic claim between our read above
        // and this write — or the link was re-made or revoked in between, so
        // what this signer saw is no longer what the agreement shows. Either
        // way nothing was written.
        return res.status(409).json({ error: "This agreement has already been signed, or this link is no longer current." });
      }

      // Best-effort notification — never blocks the client's confirmation.
      const deal = await storage.getDeal(contract.dealId);
      const owner = await storage.getUser(contract.userId);
      if (owner?.email) {
        const settings = documentLocaleSettings(
          contract.organizationId ? await storage.getOrganization(contract.organizationId) : undefined,
          owner,
          issuedCurrency(contract) ? { currency: issuedCurrency(contract)! } : null,
        );
        const { subject, html } = agreementSignedByClientEmail({
          firstName: owner.firstName || undefined,
          clientName: contract.brandName,
          contractName: contract.contractName,
          amountMinor: contract.contractValueMinor,
          contractId: contract.id,
          signerName,
          locale: settings,
        });
        void sendEmail({ to: owner.email, subject, html });
      }
      if (deal && owner) {
        logOrgActivity(owner, "signed online", "agreement", contract.id, `Signed by ${signerName} for ${contract.brandName}`);
      }
      // The client's own copy, best effort: a link to the signed agreement, which opens with Download PDF.
      {
        const snap = contract.clientSignShareSnapshot as { issuerName?: string } | null;
        const { subject, html } = signedAgreementCopyEmail({
          signerName,
          issuerName: snap?.issuerName || "the sender",
          contractName: contract.contractName,
          url: `${appUrl()}/s/${token}`,
        });
        void sendEmail({ to: signerEmail, subject, html }).catch(() => console.error("[agreement-sign] copy email failed"));
      }

      res.json({ ok: true, signedAt: now });
    } catch (err) {
      console.error("[agreement-sign] sign error:", err);
      res.status(500).json({ error: "Couldn't record the signature. Please try again." });
    }
  });
}
