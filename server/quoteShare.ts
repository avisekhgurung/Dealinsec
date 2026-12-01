/**
 * Client-facing quotation sharing.
 *
 * A signed-in freelancer creates a share link for a deal's current quotation;
 * the link needs no account to view. The public route returns ONLY the frozen,
 * redacted snapshot in shared/quoteShare.ts — never the live deal, never the
 * issuer's profile. See shared/schema.ts (the `quotes` share columns) and
 * script/migrate-quote-share.ts for the storage this depends on.
 *
 * Authorization split, as required:
 *  - creating/revoking a link: authenticated, org-scoped, same permission as
 *    generating the quotation itself (quotations.create).
 *  - viewing/accepting a link: PUBLIC, no session, rate-limited per IP,
 *    looked up ONLY by the opaque token (never by deal id or quote id).
 */
import type { Express } from "express";
import { storage } from "./storage";
import { isAuthenticated } from "./auth";
import { memberCan } from "@shared/permissions";
import { documentLocaleSettings } from "@shared/money";
import { sendEmail, quoteAcceptedEmail } from "./emails";
import { createQuoteShareLink } from "./services/sharing";
import { chargeForFirstLink } from "./billing/link-credits";
import { oneLinkFlow } from "./dealLink";
import { clientIp } from "./client-ip";
import type { QuoteShareSnapshot } from "@shared/quoteShare";
import { OWNER_PREVIEW_ERROR, ownerIsViewing } from "./owner-preview";

const inOrg = (resource: { organizationId?: string | null; userId?: string | null } | null | undefined, user: { id: string; organizationId?: string | null }): boolean => {
  if (!resource) return false;
  if (resource.organizationId) return resource.organizationId === user.organizationId;
  return resource.userId === user.id;
};

/* ── Public-endpoint rate limiting — the same lightweight per-IP + daily
   pattern already used for the public Copilot guide and the free AI tool. ── */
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

export function registerQuoteShareRoutes(app: Express) {
  // ── Owner side: authenticated, org-scoped ──────────────────────────────

  app.get("/api/deals/:id/quote/share", isAuthenticated, async (req: any, res) => {
    try {
      const deal = await storage.getDeal(parseInt(req.params.id, 10));
      if (!deal || !inOrg(deal, req.user)) return res.status(404).json({ error: "Deal not found" });
      const quote = await storage.getQuoteByDealId(deal.id);
      if (!quote) return res.status(404).json({ error: "No quotation for this deal yet" });
      if (!quote.shareToken || quote.shareRevokedAt) {
        return res.json({ active: false });
      }
      res.json({
        active: true,
        // Part of the deal's one client link (server/dealLink.ts): managed on the deal page, not here.
        oneLink: !!(quote.shareSnapshot as { oneLink?: boolean } | null)?.oneLink,
        token: quote.shareToken,
        url: `/d/${quote.shareToken}`,
        sharedAt: quote.sharedAt,
        viewCount: quote.shareViewCount,
        acceptedAt: quote.acceptedAt,
      });
    } catch (err) {
      console.error("[quote-share] status error:", err);
      res.status(500).json({ error: "Couldn't load the share link." });
    }
  });

  // A deal's one client link is managed on the deal page only (28 Nov 2026 audit: this older control made a
  // quote-only link that replaced the one the client already had, and its one-tap revoke left signing open).
  const oneLinkLive = async (dealId: number, user: any) => {
    const deal = await storage.getDeal(dealId);
    if (!deal || !inOrg(deal, user)) return false;
    const q = await storage.getQuoteByDealId(deal.id);
    return !!(q?.shareToken && !q.shareRevokedAt && (q.shareSnapshot as { oneLink?: boolean } | null)?.oneLink);
  };
  const ONE_LINK_HERE = "This quote is part of your client link. Change or share it on the deal page.";

  app.post("/api/deals/:id/quote/share", isAuthenticated, async (req: any, res) => {
    try {
      if (await oneLinkLive(parseInt(req.params.id, 10), req.user)) return res.status(409).json({ error: ONE_LINK_HERE });
      const deal = await storage.getDeal(parseInt(req.params.id, 10));
      if (!deal || !inOrg(deal, req.user)) return res.status(404).json({ error: "Deal not found" });
      if (!memberCan(req.user, "quotations.create")) return res.status(403).json({ error: "Your role doesn't allow sharing quotations." });
      const charge = await chargeForFirstLink(req.user, { dealId: deal.id });
      if (!charge.ok) return res.status(charge.status).json({ code: charge.code, error: charge.error });
      const r = await createQuoteShareLink(req.user, parseInt(req.params.id, 10));
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      res.json({ active: true, token: r.token, url: r.url, sharedAt: r.sharedAt });
    } catch (err) {
      console.error("[quote-share] create error:", err);
      res.status(500).json({ error: "Couldn't create the share link." });
    }
  });

  app.post("/api/deals/:id/quote/share/revoke", isAuthenticated, async (req: any, res) => {
    try {
      if (!memberCan(req.user, "quotations.create")) {
        return res.status(403).json({ error: "Your role doesn't allow revoking this link." });
      }
      const deal = await storage.getDeal(parseInt(req.params.id, 10));
      if (!deal || !inOrg(deal, req.user)) return res.status(404).json({ error: "Deal not found" });
      const quote = await storage.getQuoteByDealId(deal.id);
      if (!quote) return res.status(404).json({ error: "No quotation for this deal." });
      if (await oneLinkLive(deal.id, req.user)) return res.status(409).json({ error: ONE_LINK_HERE });
      await storage.updateQuote(quote.id, { shareRevokedAt: new Date() });
      res.json({ active: false });
    } catch (err) {
      console.error("[quote-share] revoke error:", err);
      res.status(500).json({ error: "Couldn't revoke the share link." });
    }
  });

  // ── Public side: no session, token-only, rate-limited ──────────────────

  app.get("/api/public/quotes/:token", async (req: any, res) => {
    try {
      if (!takeQuota(clientIp(req))) return res.status(429).json({ error: "Too many requests. Try again shortly." });
      const token = String(req.params.token || "");
      // Exact-length check before it ever reaches the database: newToken()
      // always produces this length, so anything else cannot be a real token.
      if (token.length < 30 || token.length > 40) return res.status(404).json({ error: "Quotation not found." });
      const quote = await storage.getQuoteByShareToken(token);
      // A cancelled one-link (server/dealLink.ts) names who sent it, so the client knows whom to ask.
      const cancelled = quote?.shareRevokedAt && (quote.shareSnapshot as QuoteShareSnapshot | null)?.oneLink;
      if (cancelled) return res.status(410).json({ error: "This link is no longer available.", cancelled: true, issuerName: (quote!.shareSnapshot as QuoteShareSnapshot).issuerName });
      if (!quote || quote.shareRevokedAt || !quote.shareSnapshot) {
        return res.status(404).json({ error: "This quotation link is no longer available." });
      }
      // Best-effort: a lost view count is not worth failing the request over. The freelancer's own Preview (signed
      // in to the workspace that owns the quote) is not the client opening it, so it isn't counted, and it is
      // marked as a preview: the page lets them tap through, and the accept/sign/paid routes refuse them
      // (server/owner-preview.ts). The pay details are their own, so the preview can show the pay step too.
      const ownerLooking = await ownerIsViewing(req, quote, (id) => storage.getUser(id));
      if (!ownerLooking) storage.updateQuote(quote.id, { shareViewCount: (quote.shareViewCount ?? 0) + 1 }).catch(() => {});
      // A one-link deal also carries where the client is in signing and paying (server/dealLink.ts); a plain
      // quotation link gets exactly the response it always had.
      const flow = await oneLinkFlow(quote, { ownerPreview: ownerLooking });
      res.json({ snapshot: quote.shareSnapshot, acceptedAt: quote.acceptedAt, ...(flow ? { flow } : {}), ...(ownerLooking ? { ownerPreview: true } : {}) });
    } catch (err) {
      console.error("[quote-share] public view error:", err);
      res.status(500).json({ error: "Couldn't load this quotation." });
    }
  });

  app.post("/api/public/quotes/:token/accept", async (req: any, res) => {
    try {
      if (!takeQuota(clientIp(req))) return res.status(429).json({ error: "Too many requests. Try again shortly." });
      const token = String(req.params.token || "");
      // Same exact-length gate as the GET route — newToken() always produces
      // this length, so anything else cannot be a real token and is rejected
      // before it ever reaches the database.
      if (token.length < 30 || token.length > 40) return res.status(404).json({ error: "This quotation link is no longer available." });
      const quote = await storage.getQuoteByShareToken(token);
      if (!quote || quote.shareRevokedAt || !quote.shareSnapshot) {
        return res.status(404).json({ error: "This quotation link is no longer available." });
      }
      if (quote.acceptedAt) return res.json({ ok: true, acceptedAt: quote.acceptedAt }); // idempotent
      // The freelancer's own preview never accepts for the client (server/owner-preview.ts).
      if (await ownerIsViewing(req, quote, (id) => storage.getUser(id))) return res.status(403).json({ error: OWNER_PREVIEW_ERROR, ownerPreview: true });
      // The snapshot's own "valid until" is enforced, not just printed. Older snapshots carry no
      // timestamp and never expire (we can't invent a stricter deadline than the client was shown).
      const validUntilIso = (quote.shareSnapshot as { validUntilIso?: string } | null)?.validUntilIso;
      if (validUntilIso && Date.now() > new Date(validUntilIso).getTime()) {
        const shown = (quote.shareSnapshot as { validUntil?: string } | null)?.validUntil;
        return res.status(410).json({ error: `This quotation was valid until ${shown ?? "an earlier date"} and can no longer be accepted. Ask ${(quote.shareSnapshot as { issuerName?: string } | null)?.issuerName ?? "the sender"} for a fresh one.` });
      }
      const acceptedAt = new Date();
      await storage.updateQuote(quote.id, { acceptedAt });

      // Best-effort notification — never blocks the client's confirmation.
      const deal = await storage.getDeal(quote.dealId);
      if (deal) {
        const owner = await storage.getUser(deal.userId);
        if (owner?.email) {
          const settings = documentLocaleSettings(
            deal.organizationId ? await storage.getOrganization(deal.organizationId) : undefined,
            owner,
          );
          const { subject, html } = quoteAcceptedEmail({
            firstName: owner.firstName || undefined,
            clientName: deal.brandName,
            dealTitle: deal.dealTitle,
            amountMinor: (quote.shareSnapshot as { amountMinor?: number } | null)?.amountMinor ?? deal.dealAmountMinor,
            dealId: deal.id,
            locale: settings,
            oneLink: !!(quote.shareSnapshot as { oneLink?: boolean } | null)?.oneLink,
          });
          void sendEmail({ to: owner.email, subject, html });
        }
      }
      res.json({ ok: true, acceptedAt });
    } catch (err) {
      console.error("[quote-share] accept error:", err);
      res.status(500).json({ error: "Couldn't record acceptance. Please try again." });
    }
  });
}
