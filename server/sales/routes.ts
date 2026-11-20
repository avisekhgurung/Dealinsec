/**
 * The sales agent: HTTP surface (all under /api/sales, all authenticated).
 *
 *   GET /api/sales/leads/:id/score         the score out of 100, each component with its reason, and what is missing
 *   GET /api/sales/leads/:id/next-action   the next best action and why
 *   POST /api/sales/leads/:id/research     start researching the lead's own website (202; the work continues, poll the GET)
 *   GET  /api/sales/leads/:id/research     the latest run: status, pages read, what was kept and what was thrown away
 *   GET  /api/sales/leads/:id/messages     the lead's outreach messages, newest first
 *   POST /api/sales/leads/:id/draft        write the first message (one model call; stored as a draft for review)
 *                                          or, with { write: "own", subject, body }, save the person's own text as the draft
 *   PATCH /api/sales/messages/:id          edit the text (an approved message returns to draft)
 *   POST /api/sales/messages/:id/approve   approve the text the person read ({ bodyHash })
 *   POST /api/sales/messages/:id/sent      the person says they sent it from their own email app
 *   POST /api/sales/messages/:id/cancel    throw the draft away
 *
 * Every rule lives in server/services/sales.ts and the pure modules it calls; a route parses the request and
 * maps the result to HTTP. A lead in another workspace answers 404, like one that does not exist.
 */
import type { Express, Request, Response } from "express";
import { isAuthenticated } from "../auth";
import { agentLog } from "../agent/log";
import { leadsTablesReady } from "../leads/store";
import * as sales from "../services/sales";
import { getResearch, startResearch } from "./research";
import { addSuppression, answerReply, approveMessage, cancelMessage, chooseVariant, draftOutreach, draftOutreachVariants, editDraft, listMessages, listOutreachQueue, listSuppressions, readReply, markSent, openApproved, recordOutcome, removeSuppression, rewriteDraft, tweakDraft, writeOwnMessage } from "./outreach";
import { messagesTablesReady } from "./message-store";
import { strategyStats } from "./strategy-stats";
import { salesTablesReady } from "./research-store";

export function registerSalesRoutes(app: Express) {
  const gate = async (req: Request, res: Response, next: () => void) => {
    if (!(req as any).user?.organizationId) return res.status(403).json({ code: "no_organization", error: "Finish setting up your workspace first." });
    try {
      if (!(await leadsTablesReady())) return res.status(503).json({ code: "LEADS_NOT_SETUP", error: "Leads aren't set up on this server yet." });
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where: "sales_tables" });
      return res.status(503).json({ code: "LEADS_NOT_SETUP", error: "Leads aren't available right now." });
    }
    next();
  };
  /** Research needs its own table and the model trace; without them only the sales agent is off. */
  const researchGate = async (req: Request, res: Response, next: () => void) => {
    try {
      if (!(await salesTablesReady())) return res.status(503).json({ code: "SALES_NOT_SETUP", error: "The sales agent isn't set up on this server yet." });
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where: "sales_research_tables" });
      return res.status(503).json({ code: "SALES_NOT_SETUP", error: "The sales agent isn't available right now." });
    }
    next();
  };
  const idOf = (v: unknown): number | null => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
  const run = (pick: (a: sales.Assessment) => Record<string, unknown>, where: string) => async (req: any, res: Response) => {
    try {
      const id = idOf(req.params.id);
      if (!id) return res.status(404).json({ code: "not_found", error: "That lead isn't in your workspace." });
      const r = await sales.assessLead(req.user, id);
      if (!r.ok) return res.status(r.status).json({ code: r.code, error: r.message });
      return res.json(pick(r));
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where });
      res.status(500).json({ code: "internal", error: "Something went wrong on our side." });
    }
  };
  app.get("/api/sales/leads/:id/score", isAuthenticated, gate, run((a) => ({ score: a.score, fit: a.fit, researched: a.researched }), "sales_score"));
  app.get("/api/sales/leads/:id/next-action", isAuthenticated, gate, run((a) => ({ next: a.next }), "sales_next_action"));
  app.post("/api/sales/leads/:id/research", isAuthenticated, gate, researchGate, async (req: any, res: Response) => {
    try {
      const id = idOf(req.params.id);
      if (!id) return res.status(404).json({ code: "not_found", error: "That lead isn't in your workspace." });
      const r = await startResearch(req.user, id);
      if (!r.ok) return res.status(r.status).json({ code: r.code, error: r.message });
      return res.status(202).json({ researchId: r.researchId, status: "running" });
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where: "sales_research_start" });
      res.status(500).json({ code: "internal", error: "Something went wrong on our side." });
    }
  });
  app.get("/api/sales/leads/:id/research", isAuthenticated, gate, researchGate, async (req: any, res: Response) => {
    try {
      const id = idOf(req.params.id);
      if (!id) return res.status(404).json({ code: "not_found", error: "That lead isn't in your workspace." });
      const r = await getResearch(req.user, id);
      if (!r.ok) return res.status(r.status).json({ code: r.code, error: r.message });
      return res.json({ research: r.research });
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where: "sales_research_get" });
      res.status(500).json({ code: "internal", error: "Something went wrong on our side." });
    }
  });

  /** Drafts need their own table and the model trace; without them only outreach is off. */
  const messagesGate = async (req: Request, res: Response, next: () => void) => {
    try {
      if (!(await messagesTablesReady())) return res.status(503).json({ code: "MESSAGES_NOT_SETUP", error: "Outreach drafts aren't set up on this server yet." });
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where: "sales_message_tables" });
      return res.status(503).json({ code: "MESSAGES_NOT_SETUP", error: "Outreach drafts aren't available right now." });
    }
    next();
  };
  const notFound = (res: Response) => res.status(404).json({ code: "not_found", error: "That isn't in your workspace." });
  /** Maps a service result to HTTP: the failure's own status and code, plus the few fields a client acts on. */
  const reply = (res: Response, r: any, ok: (r: any) => Record<string, unknown>, status = 200) => {
    if (r.ok) return res.status(status).json(ok(r));
    const extra: Record<string, unknown> = {};
    if (r.issues) extra.issues = r.issues;
    if (r.messageId) extra.messageId = r.messageId;
    if (r.topUp) extra.topUp = r.topUp; // which purchased credits would unblock this (draft)
    if (r.fit) extra.fit = r.fit; // the ideal-client verdict behind a fit_excluded / fit_weak refusal
    return res.status(r.status).json({ code: r.code, error: r.message, ...extra });
  };
  const guarded = (where: string, fn: (req: any, res: Response, id: number) => Promise<unknown>) => async (req: any, res: Response) => {
    try {
      const id = idOf(req.params.id);
      if (!id) return notFound(res);
      await fn(req, res, id);
    } catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where });
      res.status(500).json({ code: "internal", error: "Something went wrong on our side." });
    }
  };
  app.get("/api/sales/leads/:id/messages", isAuthenticated, gate, messagesGate, guarded("sales_messages", async (req, res, id) => reply(res, await listMessages(req.user, id), (r) => ({ messages: r.messages, sample: r.sample, style: r.style, followUp: r.followUp, gap: r.gap, hasWebsite: r.hasWebsite, fit: r.fit, fitStale: r.fitStale }))));
  app.post("/api/sales/leads/:id/draft", isAuthenticated, gate, messagesGate, guarded("sales_draft", async (req, res, id) => {
    // `write: "own"` saves the person's own subject and message as the draft: no model call, not an AI draft.
    if (req.body?.write === "own") return reply(res, await writeOwnMessage(req.user, id, { subject: req.body?.subject, body: req.body?.body }), (r) => ({ message: r.message }), 201);
    // `confirmFit: true` is the person answering the "doesn't match your ideal client" warning on this lead. It can
    // never lift an exclusion, and the service ignores it for anything but a person's own click.
    const opts = { offerSample: req.body?.offerSample === true, confirmFit: req.body?.confirmFit === true, by: "user" as const };
    // `variants: true` writes up to three versions to choose from (one AI draft against the allowance); without it, the single draft as ever.
    if (req.body?.variants === true) return reply(res, await draftOutreachVariants(req.user, id, opts), (r) => ({ variants: r.variants, retried: r.retried, fit: r.fit }), 201);
    return reply(res, await draftOutreach(req.user, id, opts), (r) => ({ message: r.message, retried: r.retried, fit: r.fit }), 201);
  }));
  // "Paste their reply": read it by fixed rules (nothing stored, no model), then record it and, if asked, draft the answer.
  app.post("/api/sales/leads/:id/reply/read", isAuthenticated, gate, messagesGate, guarded("sales_reply_read", async (req, res, id) => { res.setHeader("Cache-Control", "no-store"); return reply(res, await readReply(req.user, id, req.body), (r) => ({ intent: r.intent })); }));
  app.post("/api/sales/leads/:id/reply/answer", isAuthenticated, gate, messagesGate, guarded("sales_reply_answer", async (req, res, id) => reply(res, await answerReply(req.user, id, req.body), (r) => ({ intent: r.intent, recorded: r.recorded, movedTo: r.movedTo, message: r.message, draftProblem: r.draftProblem }))));
  app.post("/api/sales/messages/:id/choose", isAuthenticated, gate, messagesGate, guarded("sales_message_choose", async (req, res, id) => reply(res, await chooseVariant(req.user, id, req.body?.bodyHash), (r) => ({ message: r.message, already: r.already }))));
  app.patch("/api/sales/messages/:id", isAuthenticated, gate, messagesGate, guarded("sales_message_edit", async (req, res, id) => reply(res, await editDraft(req.user, id, req.body), (r) => ({ message: r.message }))));
  app.post("/api/sales/messages/:id/approve", isAuthenticated, gate, messagesGate, guarded("sales_message_approve", async (req, res, id) => reply(res, await approveMessage(req.user, id, req.body?.bodyHash), (r) => ({ message: r.message, already: r.already }))));
  app.post("/api/sales/messages/:id/open", isAuthenticated, gate, messagesGate, guarded("sales_message_open", async (req, res, id) => { res.setHeader("Cache-Control", "no-store"); return reply(res, await openApproved(req.user, id, req.body?.bodyHash), (r) => ({ to: r.to, subject: r.subject, body: r.body })); }));
  app.post("/api/sales/messages/:id/sent", isAuthenticated, gate, messagesGate, guarded("sales_message_sent", async (req, res, id) => reply(res, await markSent(req.user, id), (r) => ({ message: r.message, already: r.already, movedTo: r.movedTo }))));
  app.post("/api/sales/messages/:id/cancel", isAuthenticated, gate, messagesGate, guarded("sales_message_cancel", async (req, res, id) => reply(res, await cancelMessage(req.user, id), (r) => ({ message: r.message }))));

  // Outreach review queue, outcomes and the do-not-contact list (server/sales/outreach.ts).
  const plain = (where: string, fn: (req: any, res: Response) => Promise<unknown>) => async (req: any, res: Response) => {
    try { await fn(req, res); }
    catch (err) {
      agentLog("error", { errorType: (err as Error)?.name ?? "Error", where });
      res.status(500).json({ code: "internal", error: "Something went wrong on our side." });
    }
  };
  /** At most 60 hand-made list entries an hour per person (in this process): enough for real use, not for a script. */
  const addsByUser = new Map<string, number[]>();
  const addAllowed = (userId: string) => { const now = Date.now(), recent = (addsByUser.get(userId) ?? []).filter((t) => now - t < 3_600_000); if (recent.length >= 60) return false; recent.push(now); addsByUser.set(userId, recent); return true; };
  app.get("/api/sales/outreach", isAuthenticated, gate, messagesGate, plain("sales_outreach_queue", async (req, res) => reply(res, await listOutreachQueue(req.user, { status: req.query?.status }), (r) => ({ items: r.items }))));
  app.get("/api/sales/outreach/strategy-stats", isAuthenticated, gate, messagesGate, plain("sales_strategy_stats", async (req, res) => reply(res, await strategyStats(req.user, { days: req.query?.days }), (r) => ({ days: r.days, rows: r.rows }))));
  app.post("/api/sales/messages/:id/rewrite", isAuthenticated, gate, messagesGate, guarded("sales_message_rewrite", async (req, res, id) => reply(res, await rewriteDraft(req.user, id, req.body), (r) => ({ message: r.message, action: r.action }))));
  app.post("/api/sales/messages/:id/tweak", isAuthenticated, gate, messagesGate, guarded("sales_message_tweak", async (req, res, id) => reply(res, await tweakDraft(req.user, id, req.body), (r) => ({ proposal: r.proposal, note: r.note }))));
  app.post("/api/sales/messages/:id/outcome", isAuthenticated, gate, messagesGate, guarded("sales_message_outcome", async (req, res, id) => reply(res, await recordOutcome(req.user, id, req.body), (r) => ({ outcome: r.outcome, already: r.already, suppressed: r.suppressed, cancelled: r.cancelled, movedTo: r.movedTo }))));
  app.get("/api/sales/suppressions", isAuthenticated, gate, plain("sales_suppressions", async (req, res) => reply(res, await listSuppressions(req.user), (r) => ({ entries: r.entries }))));
  app.post("/api/sales/suppressions", isAuthenticated, gate, plain("sales_suppression_add", async (req, res) => {
    if (!addAllowed(req.user.id)) return res.status(429).json({ code: "rate_limited", error: "That's a lot of entries at once. Try again in a while." });
    return reply(res, await addSuppression(req.user, req.body), (r) => ({ entry: r.entry, created: r.created, cancelled: r.cancelled }), 201);
  }));
  app.delete("/api/sales/suppressions/:id", isAuthenticated, gate, guarded("sales_suppression_remove", async (req, res, id) => reply(res, await removeSuppression(req.user, id), () => ({ removed: true }))));
}
