/** The first run: three searches from three answers, the ideal client they save, progress, and best leads first. */
import { describe, expect, it } from "vitest";
import { answersComplete, bestFirst, cardGrade, firstSearches, idealClientFrom, progressState } from "./first-run";

const A = { service: "Websites", clients: "Dental clinics", where: "Siliguri" };

describe("first searches", () => {
  it("makes three plain searches: the need, a reason to buy now, a website gap", () => {
    expect(firstSearches(A).map((s) => s.request)).toEqual([
      "dental clinics in Siliguri that may need websites",
      "dental clinics in Siliguri that are hiring, expanding or launching something new, and may need websites",
      "dental clinics in Siliguri with an outdated website or no online booking, that may need websites",
    ]);
  });
  it("keeps acronyms as typed and trims the answers", () => {
    expect(firstSearches({ service: "SEO", clients: "  D2C brands ", where: " India " })[0].request).toBe("D2C brands in India that may need SEO");
  });
  it("needs all three answers", () => {
    expect(answersComplete(A)).toBe(true);
    expect(answersComplete({ ...A, where: " " })).toBe(false);
  });
});

describe("the ideal client it saves", () => {
  it("is built from the answers when nothing is saved", () => {
    expect(idealClientFrom(A)).toEqual({ about: "I offer websites to dental clinics.", services: ["Websites"], targetIndustries: ["Dental clinics"], targetLocations: ["Siliguri"], exclusions: [] });
  });
  it("adds to what is already saved, keeping its description and exclusions, never duplicating", () => {
    const saved = { about: "Web studio", services: ["websites"], targetIndustries: ["Salons"], targetLocations: ["Pune"], exclusions: ["Hospitals"] };
    expect(idealClientFrom(A, saved)).toEqual({ about: "Web studio", services: ["websites"], targetIndustries: ["Dental clinics", "Salons"], targetLocations: ["Siliguri", "Pune"], exclusions: ["Hospitals"] });
  });
});

describe("progress", () => {
  it("marks the steps a running search has passed, and all of them once it stops", () => {
    expect(progressState("enrich", "running")).toEqual(["done", "done", "current", "todo", "todo"]);
    expect(progressState("verify", "done")).toEqual(["done", "done", "done", "done", "done"]);
  });
});

describe("best leads first", () => {
  const card = (id: number, over: Record<string, unknown>) => ({ id, status: "ready", fit: { verdict: "strong" }, classification: "ready", contact: "public", score: { total: 50 }, ...over });
  it("grades a card with the table's own rule", () => {
    expect(cardGrade(card(1, {})).grade).toBe("A");
    expect(cardGrade(card(1, { contact: "none" })).grade).toBe("B");
    expect(cardGrade(card(1, { fit: { verdict: "weak" } })).grade).toBe("X");
  });
  it("orders by grade then score and leaves out set-aside and not-a-fit companies", () => {
    const out = bestFirst([
      card(1, { contact: "none", score: { total: 90 } }), card(2, { score: { total: 40 } }), card(3, { score: { total: 70 } }),
      card(4, { status: "rejected" }), card(5, { fit: { verdict: "excluded" } }),
    ] as any);
    expect(out.map((c: any) => c.id)).toEqual([3, 2, 1]);
  });
});
