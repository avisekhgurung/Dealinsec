import { describe, expect, it, vi } from "vitest";
// The full outreach suite (shared/flags.ts OUTREACH_SUITE_HIDDEN = false) is what this file pins, whatever the flag says
// today; shared/outreach-hand-over.test.ts pins the hand-over shape.
vi.mock("./flags", async (orig) => ({ ...(await orig() as object), OUTREACH_SUITE_HIDDEN: false, CLIENT_FINDER_HIDDEN: false }));
import {
  FIRST_GOALS, FIRST_GOAL_META, checklistFor, checklistState, destinationFor, isFirstGoal,
  type ChecklistAccess, type Facts,
} from "./getting-started";

const ZERO: Facts = {
  outboundRuns: 0, leads: 0, contactedLeads: 0, idealClientSet: false, deals: 0, quotations: 0, agreements: 0, invoices: 0, paidInvoices: 0,
};
const ALL: ChecklistAccess = { outbound: true, leads: true, deals: true, agreements: true, invoices: true };
const ids = (goal: Parameters<typeof checklistFor>[0], facts = ZERO, can = ALL) => checklistFor(goal, facts, can).map((s) => s.id);

describe("isFirstGoal", () => {
  it("accepts exactly the three goals", () => {
    for (const g of FIRST_GOALS) expect(isFirstGoal(g)).toBe(true);
  });
  it("rejects junk", () => {
    for (const x of ["", "FIND_CLIENTS", "get paid", "none", null, undefined, 1, {}, ["get_paid"]]) expect(isFirstGoal(x)).toBe(false);
  });
});

describe("checklistFor ordering", () => {
  it("find_clients is the whole journey on its own: offer, research, lead, first message — and no Deal Suite step", () => {
    // describe_offer first: every AI draft describes the sender only from the ideal client, so it comes before the search.
    expect(ids("find_clients")).toEqual(["describe_offer", "run_search", "add_lead", "first_message"]);
    // The Deal Suite is a separate part of the product with its own goals; it is never a stage of this one.
    expect(checklistFor("find_clients", ZERO, ALL).every((x) => !x.discovery)).toBe(true);
  });
  it("manage_deals starts inside the Deal Suite, not in Leads", () => {
    expect(ids("manage_deals")).toEqual(["first_deal", "send_quote", "run_search"]);
    // Only the last step crosses over, and only this way: the Deal Suite may point at the product, never the reverse.
    expect(checklistFor("manage_deals", ZERO, ALL).map((s) => s.discovery)).toEqual([false, false, true]);
  });
  it("get_paid runs deal → quote → agreement → invoice → payment, then suggests outbound", () => {
    expect(ids("get_paid")).toEqual(["first_deal", "send_quote", "agreement", "invoice", "record_payment", "run_search"]);
    expect(checklistFor("get_paid", ZERO, ALL).map((s) => s.discovery)).toEqual([false, false, false, false, false, true]);
  });
  it("no goal falls back to find_clients: finding clients is the product's face", () => {
    expect(ids(null)).toEqual(ids("find_clients"));
  });
});

describe("checklistFor done flags", () => {
  it("derives done from real counts", () => {
    const steps = checklistFor("get_paid", { ...ZERO, deals: 2, quotations: 1 }, ALL);
    expect(Object.fromEntries(steps.map((s) => [s.id, s.done]))).toEqual({
      first_deal: true, send_quote: true, agreement: false, invoice: false, record_payment: false, run_search: false,
    });
  });
  it("first_message is done only by contacted leads, not by leads alone", () => {
    const steps = checklistFor("find_clients", { ...ZERO, leads: 3 }, ALL);
    expect(steps.find((s) => s.id === "add_lead")!.done).toBe(true);
    expect(steps.find((s) => s.id === "first_message")!.done).toBe(false);
  });
  it("the Deal Suite goal's first step is the deal, and only deals decide it — a lead never does", () => {
    const first = (f: Partial<Facts>) => checklistFor("manage_deals", { ...ZERO, ...f }, ALL)[0];
    expect(first({}).id).toBe("first_deal");
    expect(first({}).done).toBe(false);
    expect(first({ leads: 1 }).done).toBe(false);
    expect(first({ deals: 1 }).done).toBe(true);
    expect(first({ deals: null }).done).toBe(null); // an unknown count is never 'not done'
  });
});

describe("permissions", () => {
  it("drops steps whose module the person can't reach", () => {
    const invoicesOnly: ChecklistAccess = { outbound: false, leads: false, deals: false, agreements: false, invoices: true };
    expect(ids("get_paid", ZERO, invoicesOnly)).toEqual(["invoice", "record_payment"]);
    expect(ids("find_clients", ZERO, invoicesOnly)).toEqual([]);
  });
  it("hides outbound and leads steps without access, which empties this goal entirely", () => {
    expect(ids("find_clients", ZERO, { ...ALL, outbound: false, leads: false })).toEqual([]);
  });
  it("quotation steps follow deals unless quotations is given", () => {
    expect(ids("manage_deals", ZERO, { ...ALL, deals: false })).toEqual(["run_search"]);
    expect(ids("manage_deals", ZERO, { ...ALL, deals: false, quotations: true })).toEqual(["send_quote", "run_search"]);
  });
  it("an empty list counts as complete, so nothing is shown", () => {
    const none: ChecklistAccess = { outbound: false, leads: false, deals: false, agreements: false, invoices: false };
    expect(checklistState(checklistFor("get_paid", ZERO, none))).toEqual({ total: 0, done: 0, complete: true, anyUnknown: false });
  });
});

describe("unknown facts", () => {
  const unknown: Facts = {
    outboundRuns: null, leads: null, contactedLeads: null, idealClientSet: null, deals: null, quotations: null, agreements: null, invoices: null, paidInvoices: null,
  };
  it("returns done = null, never false", () => {
    for (const g of [...FIRST_GOALS, null]) {
      for (const s of checklistFor(g, unknown, ALL)) expect(s.done).toBe(null);
    }
  });
  it("is never complete while anything is unknown", () => {
    const everythingElseDone: Facts = { outboundRuns: 1, leads: 1, contactedLeads: 1, idealClientSet: true, deals: 1, quotations: 1, agreements: 1, invoices: 1, paidInvoices: null };
    const state = checklistState(checklistFor("get_paid", everythingElseDone, ALL));
    expect(state).toEqual({ total: 6, done: 5, complete: false, anyUnknown: true });
  });
  it("is complete when every step is known and done", () => {
    const all: Facts = { outboundRuns: 1, leads: 1, contactedLeads: 1, idealClientSet: true, deals: 1, quotations: 1, agreements: 1, invoices: 1, paidInvoices: 1 };
    for (const g of [...FIRST_GOALS, null]) expect(checklistState(checklistFor(g, all, ALL)).complete).toBe(true);
  });
});

describe("destinationFor", () => {
  it("lands each goal where its first step is", () => {
    expect(destinationFor("find_clients")).toBe("/start"); // the first run: what you sell, a first search, first leads
    expect(destinationFor("get_paid")).toBe("/deals/new"); // the deal suite is free and reachable again
    expect(destinationFor("manage_deals")).toBe("/deals/new"); // a Deal Suite goal starts inside the Deal Suite, like its checklist
    expect(destinationFor(null)).toBe("/start"); // no goal lands on the product's promise: finding clients
  });
});

describe("copy", () => {
  it("never claims DealInSec sends email or collects payments", () => {
    const text = [...FIRST_GOALS, null]
      .flatMap((g) => checklistFor(g, ZERO, ALL))
      .map((s) => `${s.title} ${s.detail}`)
      .concat(Object.values(FIRST_GOAL_META).map((m) => `${m.label} ${m.description}`))
      .join("\n");
    expect(text).not.toMatch(/we('ll| will)? (send|email|collect)/i);
    expect(text).not.toMatch(/DealInSec (sends|emails|collects)/i);
    const message = checklistFor("find_clients", ZERO, ALL).find((s) => s.id === "first_message")!;
    expect(message.detail).toMatch(/your own email app/);
    const payment = checklistFor("get_paid", ZERO, ALL).find((s) => s.id === "record_payment")!;
    expect(payment.detail).toMatch(/your client pays you directly/);
  });
});
