/**
 * How a website gap is put to the writer: the observation may be stated, the need it might mean may not.
 */
import { describe, expect, it } from "vitest";
import { GAP_RULE, leadBlock, leadRule } from "./outreach-prompt";

const lead = { grade: "fact" as const, label: "Seen on their home page", value: "No online booking link or booking widget on the home page", date: null, dating: "undated" as const };

describe("a gap as the lead", () => {
  it("gets the gap rule: home page only, no loss, no judgement, no number, then a question", () => {
    const r = leadRule({ ...lead, gap: true });
    expect(r).toContain(GAP_RULE);
    expect(GAP_RULE).toMatch(/HOME PAGE/);
    expect(GAP_RULE).toMatch(/never say or imply it is costing them/);
    expect(GAP_RULE).toMatch(/never call their website bad/);
    expect(GAP_RULE).toMatch(/never put a number/);
    expect(GAP_RULE).toMatch(/ask one short, open question/);
    expect(leadBlock({ ...lead, gap: true })).toMatch(/seen on their home page; state what was seen and ask about it/);
  });
  it("any other lead is unchanged", () => {
    expect(leadRule(lead)).not.toContain(GAP_RULE);
    expect(leadRule(lead)).toMatch(/It has no date/);
    expect(leadBlock(lead)).toMatch(/a fact, undated/);
  });
});
