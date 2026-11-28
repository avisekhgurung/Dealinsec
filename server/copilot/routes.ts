/**
 * The deal page's two helpers (the old chat assistant, briefing and action endpoints went with the client finder;
 * they live on the archive/client-finder branch):
 *   GET  /api/copilot/deal-intel/:dealId — what the deal needs next. Deterministic: no model, no tokens.
 *   POST /api/copilot/risk-suggest      — the Protection Check: flags are computed (riskcheck.ts); a model only
 *        rewords the suggested lines, and the default wording stands whenever it is unavailable.
 */
import type { Express } from "express";
import { isAuthenticated } from "../auth";
import { requireOrgPermission } from "../entitlements";
import { aiProvider, copilotConfigured } from "./provider";
import { tracedChat } from "../llm/traced";
import { copilotSettings } from "./workflow";
import { computeDealIntel } from "./insights";
import { voiceFor, termTailorSystemPrompt } from "./voice";
import { storage } from "../storage";
import { readDenial } from "./readAccess";
import { takeQuota } from "./quota";
import { formatMoney } from "@shared/money";

export function registerCopilotRoutes(app: Express) {
  app.get("/api/copilot/deal-intel/:dealId", isAuthenticated, async (req: any, res) => {
    try {
      if (readDenial("get_workflow_status", req.user)) return res.status(403).json({ error: "Your role doesn't allow viewing deals." });
      const intel = await computeDealIntel(parseInt(req.params.dealId), req.user);
      if (!intel) return res.status(404).json({ error: "Deal not found" });
      res.json(intel);
    } catch (err) {
      console.error("[copilot] deal-intel error:", err);
      res.status(500).json({ error: "Couldn't analyse this deal right now." });
    }
  });

  // ── Protection Check: flags are COMPUTED (riskcheck.ts); AI only phrases
  //    tailored term wording for the gaps. Falls back to the deterministic
  //    default wording when the model is unavailable — the feature never
  //    depends on AI being up. ──
  app.post("/api/copilot/risk-suggest", isAuthenticated, requireOrgPermission("ai.tasks"), async (req: any, res) => {
    try {
      if (readDenial("run_protection_check", req.user)) return res.status(403).json({ error: "Your role doesn't allow viewing deals." });
      const deal = await storage.getDeal(Number(req.body?.dealId));
      const owns = deal && (deal.organizationId
        ? deal.organizationId === req.user.organizationId
        : deal.userId === req.user.id);
      if (!owns) return res.status(404).json({ error: "Deal not found" });
      // Before the report: its suggested terms are written in the org's money.
      const settings = await copilotSettings(req.user);
      const report = (await import("./riskcheck")).analyzeDealProtections(deal!, settings);
      const gaps = report.flags.filter((f) => f.severity === "gap" && f.suggestedTerm);
      if (!gaps.length) {
        return res.json({ report, termsBlock: "", note: report.risks ? "Fix the flagged wording directly in the deal's terms — those need your judgement, not new lines." : "No missing protections found." });
      }
      let termsBlock = gaps.map((g) => g.suggestedTerm).join("\n");
      if (copilotConfigured() && takeQuota(req.user.id)) {
        try {
          const voice = voiceFor(settings.country);
          // A printed label, never the minor-unit column: see ./voice.
          const value = formatMoney(deal!.dealAmountMinor, settings.currency, settings.locale);
          const result = await tracedChat(
            { task: "assist", orgId: req.user.organizationId ?? `user:${req.user.id}`, userId: req.user.id, promptVersion: "risk-v1" },
            [
              { role: "system", content: termTailorSystemPrompt(voice) },
              { role: "user", content: `Deal: "${deal!.dealTitle}" for ${deal!.brandName}, value ${value}.\nExisting terms:\n${(deal!.customTerms ?? "(none)").slice(0, 600)}\n\nDefault protection lines to tailor:\n${termsBlock}` },
            ],
            { model: aiProvider.model },
          );
          const lines = (result.content ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
          // Accept the tailored block only if it stayed line-shaped; else keep defaults.
          if (lines.length >= gaps.length && lines.length <= gaps.length + 1) {
            termsBlock = lines.slice(0, gaps.length).join("\n");
          }
        } catch {
          /* model unavailable → deterministic defaults stand */
        }
      }
      res.json({ report, termsBlock });
    } catch (err) {
      console.error("[copilot] risk-suggest error:", err);
      res.status(500).json({ error: "Couldn't run the protection check right now." });
    }
  });

}
