/**
 * Outreach as a hand-over (shared/flags.ts OUTREACH_SUITE_HIDDEN = true), pinned whatever the flag says today: the
 * five-step journey, a Home that doesn't ask anyone to mark a message sent, and a next step that says the message is
 * ready instead of waiting on an approval nobody is asked for.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("./flags", async (orig) => ({ ...(await orig() as object), OUTREACH_SUITE_HIDDEN: true }));

import { SIMPLE_FLOW_STEPS, simpleFlowState, type FlowInput } from "./outbound-flow";
import { nextAction, type NextActionInput } from "./next-action";
import { todayQueue, type TodayAccess } from "./today-queue";
import { checklistFor, type ChecklistAccess, type Facts } from "./getting-started";

const flow: FlowInput = { view: "searches", composing: null, run: null, results: null, anyInLeads: false, queue: null };

describe("the five-step journey", () => {
  it("has five steps and names the last one as the person's own", () => {
    const s = simpleFlowState(flow);
    expect(s.steps).toEqual(SIMPLE_FLOW_STEPS);
    expect(s.steps).toHaveLength(5);
    expect(s.done).toHaveLength(5);
    expect(SIMPLE_FLOW_STEPS[4]).toMatch(/yourself/);
  });
  it("steps 1 to 4 move on real state exactly as before", () => {
    expect(simpleFlowState(flow).current).toBe(1);
    expect(simpleFlowState({ ...flow, composing: "confirming" }).current).toBe(2);
    expect(simpleFlowState({ ...flow, run: { status: "running", stage: "verify" } }, { verify: "Checking each company" })).toMatchObject({ current: 3, working: true });
    expect(simpleFlowState({ ...flow, run: { status: "done", stage: "done" }, results: 4 }).current).toBe(4);
    expect(simpleFlowState({ ...flow, view: "prospects" }).current).toBe(4);
  });
  it("never goes past review, reads no queue, and ticks the last step once a company is in Leads", () => {
    const withQueue = simpleFlowState({ ...flow, view: "outreach", run: { status: "done", stage: "done" }, results: 3, queue: { waiting: 2, sent: 5 } });
    expect(withQueue.current).toBe(4);
    expect(withQueue.done[4]).toBe(false); // messages in a queue are not what finishes the journey
    expect(simpleFlowState({ ...flow, run: { status: "done", stage: "done" }, results: 3, anyInLeads: true }).done[4]).toBe(true);
  });
});

describe("Home and the lead's next step", () => {
  const ALL: TodayAccess = { invoices: true, agreements: true, leads: true, outbound: true, quotations: true };
  it("an approved message is never a thing to do on Home: nobody is asked to mark it sent", () => {
    const q = todayQueue({ outreach: [{ id: 1, status: "approved", leadId: 1, companyName: "Acme" }] }, new Date("2026-11-20T06:00:00Z"), ALL);
    expect(q.items.map((i) => i.kind)).not.toContain("approved_outreach");
  });
  it("a follow-up due opens the lead's message page, where the follow-up is written for them", () => {
    const auto = todayQueue({ followUps: { today: "2026-11-20", overdue: [], dueToday: [{ id: 3, title: "Follow up with ABC Dental", due: "2026-11-20", leadId: 9, companyName: "ABC Dental" }] } }, new Date("2026-11-20T06:00:00Z"), ALL);
    expect(auto.items[0]).toMatchObject({ kind: "follow_ups", title: "Follow up with ABC Dental", href: "/leads/9/outreach", action: "Open follow-up" });
    expect(auto.items[0].detail).toContain("Nothing goes out by itself");
    const own = todayQueue({ followUps: { today: "2026-11-20", overdue: [], dueToday: [{ id: 4, title: "Call back", due: "2026-11-20", leadId: 9, companyName: "ABC Dental" }] } }, new Date("2026-11-20T06:00:00Z"), ALL);
    expect(own.items[0]).toMatchObject({ title: "ABC Dental: Call back", detail: "Follow-up due today.", href: "/leads/9/outreach" });
  });
  const base: NextActionInput = { status: "qualified", archived: false, doNotContact: false, hasContactEmail: true, researched: true, fit: "strong", score: { total: 60, knownMax: 80, confidence: "high" }, pendingMessage: null, daysSinceContact: null, overdueTicket: false, canConvert: false };
  it("a stored message, draft or approved, is simply ready to copy or open", () => {
    for (const pendingMessage of ["draft", "approved"] as const) {
      const n = nextAction({ ...base, pendingMessage });
      expect(n.label).toBe("Your message is ready");
      expect(n.reason).toMatch(/copy it or open it/);
      expect(n.reason).not.toMatch(/approv|mark it sent/i);
    }
  });
  it("a researched, reachable lead is asked for a message, in those words", () => {
    expect(nextAction(base)).toMatchObject({ action: "draft_outreach", label: "Write a message" });
  });
  it("do-not-contact still stops everything", () => {
    expect(nextAction({ ...base, doNotContact: true, pendingMessage: "draft" })).toMatchObject({ action: "none", blockedBy: "do_not_contact" });
  });
});

describe("the getting-started checklist", () => {
  const ZERO: Facts = { outboundRuns: 0, leads: 0, contactedLeads: 0, idealClientSet: false, deals: 0, quotations: 0, agreements: 0, invoices: 0, paidInvoices: 0 };
  const ALL: ChecklistAccess = { outbound: true, leads: true, deals: true, agreements: true, invoices: true };
  const step = (f: Partial<Facts>) => checklistFor("find_clients", { ...ZERO, ...f }, ALL).find((s) => s.id === "first_message")!;
  it("asks for a written message, in words that never say DealInSec sends it or that anything is approved", () => {
    const s = step({});
    expect(s.title).toBe("Write a first message");
    expect(s.detail).toMatch(/your own email app/);
    expect(`${s.title} ${s.detail}`).not.toMatch(/approv|mark/i);
    expect(s.href).toBe("/outbound?view=prospects");
  });
  it("is done by a written message, or by a lead the person moved to contacted; never by leads alone or an unknown count", () => {
    expect(step({ leads: 4 }).done).toBe(false);
    expect(step({ writtenMessages: null }).done).toBe(false);
    expect(step({ writtenMessages: 1 }).done).toBe(true);
    expect(step({ contactedLeads: 1 }).done).toBe(true);
  });
});
