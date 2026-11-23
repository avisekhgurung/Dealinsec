import { describe, expect, it } from "vitest";
import { prospectCompleteness } from "./prospect-completeness";

const base = { hasDecisionMaker: false, gaps: 0, setAside: false } as const;

describe("prospect completeness", () => {
  it("a bulk-list company: nothing judged yet, and the next step is to research it", () => {
    const c = prospectCompleteness({ ...base, classification: "not_researched", fitVerdict: null, contact: "none", gaps: 2 });
    expect(c.items.map((x) => [x.key, x.have])).toEqual([["fit", false], ["reason", false], ["contact", false], ["decider", false], ["gap", true]]);
    expect(c.have).toBe(1);
    expect(c.total).toBe(5);
    expect(c.next).toMatch(/^Research it/);
  });

  it("everything known: write the first message", () => {
    const c = prospectCompleteness({ classification: "ready", fitVerdict: "strong", timing: "strong", contact: "verified", hasDecisionMaker: true, gaps: 1, setAside: false });
    expect(c.have).toBe(5);
    expect(c.next).toBe("Write the first message.");
  });

  it("asks for the most important missing thing first: fit, then a way in, then a reason", () => {
    expect(prospectCompleteness({ ...base, classification: "insufficient_evidence", fitVerdict: "unclear", contact: "public" }).next).toMatch(/whether they fit/);
    expect(prospectCompleteness({ ...base, classification: "qualified", fitVerdict: "strong", timing: "strong", contact: "none" }).next).toMatch(/^Find a way to reach them/);
    expect(prospectCompleteness({ ...base, classification: "qualified", fitVerdict: "partial", timing: "stale", contact: "public" }).next).toMatch(/reason to write now/);
    expect(prospectCompleteness({ ...base, classification: "ready", fitVerdict: "strong", timing: "strong", contact: "public" }).next).toMatch(/find the owner first/);
  });

  it("an old or undated reason is not a reason to write now; a set-aside or unfit company has no next step", () => {
    expect(prospectCompleteness({ ...base, fitVerdict: "strong", timing: "context" }).items.find((x) => x.key === "reason")!.have).toBe(false);
    expect(prospectCompleteness({ ...base, classification: "not_a_fit", fitVerdict: "unclear" }).next).toBeNull();
    expect(prospectCompleteness({ ...base, setAside: true }).next).toBeNull();
  });
});

describe("a shared inbox is not the owner", () => {
  const ready = { classification: "ready" as const, fitVerdict: "strong", timing: "strong" as const, contact: "public" as const, gaps: 1, setAside: false, sharedInbox: true };
  it("says to find the owner first, or the named decision-maker on LinkedIn", () => {
    expect(prospectCompleteness({ ...ready, hasDecisionMaker: false }).next).toMatch(/^Find the owner first: the only address is a shared inbox/);
    expect(prospectCompleteness({ ...ready, hasDecisionMaker: true }).next).toMatch(/try their LinkedIn first/);
  });
});
