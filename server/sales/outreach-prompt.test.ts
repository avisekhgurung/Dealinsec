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
    expect(GAP_RULE).toMatch(/step 1 of "How the email is built"/);
    expect(leadBlock({ ...lead, gap: true })).toMatch(/seen on their home page; state what was seen and ask about it/);
  });
  it("any other lead is unchanged", () => {
    expect(leadRule(lead)).not.toContain(GAP_RULE);
    expect(leadRule(lead)).toMatch(/It has no date/);
    expect(leadBlock(lead)).toMatch(/a fact, undated/);
  });
});

describe("a gap compared with the others nearby", () => {
  it("adds the peer rule: the count may be said, nobody named, no race", async () => {
    const { PEER_RULE } = await import("./outreach-prompt");
    const r = leadRule({ ...lead, gap: true, peer: true });
    expect(r).toContain(GAP_RULE);
    expect(r).toContain(PEER_RULE);
    expect(PEER_RULE).toMatch(/Never name, describe or point to any other business/);
    expect(PEER_RULE).toMatch(/never call them competitors/);
    expect(leadRule({ ...lead, gap: true })).not.toContain(PEER_RULE);
  });
});

describe("the offer-first structure (draft-v9)", () => {
  it("is in every first-email prompt, with or without a lead point, in every strategy", async () => {
    const { draftSystemPrompt, STRUCTURE_RULE, OUTREACH_PROMPT_VERSION, versionFor } = await import("./outreach-prompt");
    expect(OUTREACH_PROMPT_VERSION).toBe("draft-v9");
    expect(versionFor("problem")).toBe("draft-v9:problem"); // keeps the "draft-" prefix the AI-draft allowance counts
    for (const s of ["trigger", "problem", "value", "direct", undefined] as const) {
      expect(draftSystemPrompt(s, null, null, null)).toContain(STRUCTURE_RULE);
      expect(draftSystemPrompt(s, null, { ...lead, gap: true }, null)).toContain(STRUCTURE_RULE);
    }
  });
  it("says what each step may not become: no loss, no number, no offer to make something, one hedge at most", async () => {
    const { STRUCTURE_RULE } = await import("./outreach-prompt");
    expect(STRUCTURE_RULE).toMatch(/Never say or imply they are losing or missing out/);
    expect(STRUCTURE_RULE).toMatch(/never use a number/);
    expect(STRUCTURE_RULE).toMatch(/never offer to build, make, prepare or send them something/);
    expect(STRUCTURE_RULE).toMatch(/If the sender has not described their offer, leave this step out entirely/);
    expect(STRUCTURE_RULE).toMatch(/never say or suggest they are not selling anything/);
    expect(STRUCTURE_RULE).toMatch(/answer with a yes or a no/);
    expect(STRUCTURE_RULE).toMatch(/at most ONE in the whole email/);
    expect(STRUCTURE_RULE).toMatch(/Never hedge news or facts you were given/);
  });
  it("the gap rule hands its question to step 4 instead of asking its own", () => {
    expect(GAP_RULE).toMatch(/step 1 of "How the email is built"/);
    expect(GAP_RULE).not.toMatch(/ask one short, open question/);
  });
});
