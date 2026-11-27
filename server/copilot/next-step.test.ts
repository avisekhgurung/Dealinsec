import { describe, expect, it, vi } from "vitest";
vi.mock("../storage", () => ({ storage: {} }));
import { computeNextBestAction } from "./insights";
import { linkStageOf } from "@shared/deal-link";

const settings = { currency: "INR", locale: "en-IN", timezone: "Asia/Kolkata" } as any;
const deal = (over: any = {}) => ({ id: 7, dealTitle: "Logo", brandName: "Asha Cafe", status: "Pending", dealAmountMinor: 2000000, advancePercent: 50, endDate: "2099-01-01", ...over }) as any;
const signedContract = { id: 3, dealId: 7, status: "Signed", signedByBrand: true, contractValueMinor: 2000000 } as any;
const data = (over: any = {}) => ({ deals: [], contracts: [], invoices: [], settings, ...over }) as any;
const next = (d: any, o: any) => computeNextBestAction(d, data(o))!;

describe("suggested next step for a deal sent with the one link", () => {
  it("a new deal with nothing sent: send the one link (no button, the panel above is the action)", () => {
    const n = next(deal(), {});
    expect(n.action).toBe("Send your client the one link");
    expect(n.route).toBe("/deals/7");
  });

  it("follows the link: sent, accepted, advance due, client says paid", () => {
    expect(next(deal(), { links: new Map([[7, "sent"]]), contracts: [{ id: 3, dealId: 7, status: "Draft" }] }).action).toMatch(/hasn't signed yet/);
    expect(next(deal(), { links: new Map([[7, "accepted"]]), contracts: [{ id: 3, dealId: 7, status: "Draft" }] }).action).toBe("Client accepted the quote. Ask them to sign");
    const due = next(deal({ status: "Active" }), { links: new Map([[7, "advance_due"]]), contracts: [signedContract] });
    expect(due.action).toMatch(/^Wait for the ₹10,000(\.00)? advance before you start work$/);
    expect(due.action).not.toMatch(/Invoice the remaining/);
    const claimed = next(deal({ status: "Active" }), { links: new Map([[7, "advance_claimed"]]), contracts: [signedContract] });
    expect(claimed.action).toMatch(/Client says they paid the ₹10,000(\.00)? advance\. Check your bank, then tap "Advance received"/);
    expect(claimed.urgency).toBe("red");
  });

  it("after the advance: collect the balance on its invoice, then the usual steps", () => {
    const invoices = [
      { id: 40, dealId: 7, invoiceType: "advance", status: "Paid", dealAmountMinor: 1000000 },
      { id: 41, dealId: 7, invoiceType: "final", status: "Unpaid", dealAmountMinor: 1000000 },
    ];
    const n = next(deal({ status: "Active" }), { links: new Map([[7, "advance_received"]]), contracts: [signedContract], invoices });
    expect(n.action).toMatch(/^Balance invoice sent\. Collect the ₹10,000(\.00)? balance$/);
    expect(n.route).toBe("/brand-invoices/41");
    // Before "Work delivered" made the balance invoice: point at that button on the deal page.
    const before = next(deal({ status: "Active" }), { links: new Map([[7, "advance_received"]]), contracts: [signedContract], invoices: [invoices[0]] });
    expect(before.action).toMatch(/tap "Work delivered" to send the ₹10,000(\.00)? balance invoice$/);
    expect(before.route).toBe("/deals/7");
    const paid = invoices.map((i) => ({ ...i, status: "Paid" }));
    expect(next(deal({ status: "Active" }), { links: new Map([[7, "advance_received"]]), contracts: [signedContract], invoices: paid }).action).toBe("Mark the deal completed");
  });

  it("a deal without the one link keeps the usual steps", () => {
    expect(next(deal({ status: "Active", advancePercent: null }), { contracts: [signedContract] }).action).toMatch(/^Invoice the remaining/);
    expect(next(deal({ status: "Active" }), { links: new Map([[7, "signed"]]), contracts: [signedContract] }).action).toMatch(/^Invoice the remaining/);
  });
});

describe("linkStageOf", () => {
  const q = { shareToken: "t", shareRevokedAt: null, shareSnapshot: { oneLink: true }, acceptedAt: null };
  it("reads the stage from the deal, its quote and its agreement", () => {
    expect(linkStageOf({ advancePercent: 50 }, null, null)).toEqual({ live: false, stage: "not_sent" });
    expect(linkStageOf({ advancePercent: 50 }, q, null).stage).toBe("sent");
    expect(linkStageOf({ advancePercent: 50 }, { ...q, shareSnapshot: {} }, null).live).toBe(false);
    expect(linkStageOf({ advancePercent: 50 }, { ...q, acceptedAt: new Date() }, { signedByBrand: true, clientSignedAt: new Date() }).stage).toBe("advance_due");
    expect(linkStageOf({ advancePercent: 50, advanceClaimedAt: new Date() }, q, { signedByBrand: true }).stage).toBe("advance_claimed");
  });
});
