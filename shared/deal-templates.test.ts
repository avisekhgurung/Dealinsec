import { describe, expect, it } from "vitest";
import { STANDARD_TERMS } from "./schema-values";
import { DEAL_TEMPLATES, TEMPLATE_GROUPS, applyTermEdits, buildDealTerms, defaultDealTerms, defaultDealTitle, NO_TERM_EDITS, VALIDITY_TERM_ID, VALIDITY_TERM_TEXT, refreshMoneyTerms, balanceDaysFromTerms, BALANCE_DAY_CHOICES, BALANCE_DUE_DAYS } from "./deal-templates";

const base = { advancePercent: 25, revisions: 2, notIncluded: "hosting fees." };

describe("quick deal terms", () => {
  it("the validity line is word for word the standard term it stands for", () => {
    expect(STANDARD_TERMS.find((t) => t.id === VALIDITY_TERM_ID)?.label).toBe(VALIDITY_TERM_TEXT);
  });

  it("has no late fee or interest by default; a person adds one if they want it", () => {
    expect(defaultDealTerms(base).some((t) => /%\s*a month|interest|late fee/i.test(t.text))).toBe(false);
  });

  it("writes every term the client agrees to, in plain sentences", () => {
    expect(defaultDealTerms(base).map((t) => t.text)).toEqual([
      "The client pays 25% advance first. Work starts after this is paid.",
      "The client pays the other 75% within 7 days of getting the work.",
      "2 rounds of changes are free. More changes or new work are quoted separately.",
      "The work is accepted if the client asks for no changes within 7 days of getting it.",
      "Not included: hosting fees.",
      "If the client cancels after work starts, the advance is not returned.",
      "If a payment is late, work pauses until it is paid.",
      "The final work belongs to the client after full payment.",
      VALIDITY_TERM_TEXT,
    ]);
  });

  it("follows the advance and the changes count", () => {
    const full = defaultDealTerms({ advancePercent: 100, revisions: 1, notIncluded: "" }).map((t) => t.text);
    expect(full[0]).toBe("The client pays the full price before work starts.");
    expect(full).toContain("1 round of changes is free. More changes or new work are quoted separately.");
    expect(full.some((l) => l.startsWith("Not included"))).toBe(false);
    const none = defaultDealTerms({ advancePercent: 0, revisions: 0, notIncluded: "" }).map((t) => t.text);
    expect(none[0]).toBe("The client pays the full price within 7 days of getting the work.");
    expect(none).toContain("Changes are not included. Any change is quoted separately.");
  });

  it("the cancel line never mentions an advance the client didn't pay", () => {
    const cancel = (advancePercent: number) => defaultDealTerms({ advancePercent, revisions: 2, notIncluded: "" }).find((t) => t.key === "cancel")?.text;
    expect(cancel(50)).toBe("If the client cancels after work starts, the advance is not returned.");
    expect(cancel(100)).toBe("If the client cancels after work starts, the amount paid is not returned.");
    expect(cancel(0)).toBe("If the client cancels after work starts, the client pays for the work done until then.");
    for (const pct of [0, 100]) {
      expect(defaultDealTerms({ advancePercent: pct, revisions: 2, notIncluded: "" }).some((t) => /advance/i.test(t.text))).toBe(false);
    }
  });

  it("stores the untouched validity line as the quotation-only standard term", () => {
    const r = buildDealTerms(base);
    expect(r.standardTermIds).toEqual([VALIDITY_TERM_ID]);
    expect(r.customTerms).not.toContain("valid for 30 days");
    expect(r.customTerms.split("\n")).toHaveLength(8);
  });

  it("applies edits, removals and added terms", () => {
    const e = { edited: { cancel: "The advance is returned if work has not started.", validity: "Valid for 15 days." }, removed: ["ownership"], added: [{ key: "added-1", text: "  Work is done in Hindi and English. " }] };
    const r = buildDealTerms(base, e);
    expect(r.standardTermIds).toEqual([]);
    const lines = r.customTerms.split("\n");
    expect(lines).toContain("The advance is returned if work has not started.");
    expect(lines).toContain("Valid for 15 days.");
    expect(lines.at(-1)).toBe("Work is done in Hindi and English.");
    expect(lines.some((l) => l.includes("belongs to the client"))).toBe(false);
  });

  it("a removed validity line leaves no standard term, and an emptied line is dropped", () => {
    expect(buildDealTerms(base, { ...NO_TERM_EDITS, removed: ["validity"] }).standardTermIds).toEqual([]);
    expect(applyTermEdits(defaultDealTerms(base), { ...NO_TERM_EDITS, edited: { cancel: "   " } }).some((t) => t.key === "cancel")).toBe(false);
  });

  it("keeps one term per line even if a person typed a line break", () => {
    const r = buildDealTerms(base, { ...NO_TERM_EDITS, added: [{ key: "added-1", text: "Two\nlines" }] });
    expect(r.customTerms.split("\n").at(-1)).toBe("Two lines");
  });

  it("says the real amounts the link collects, and a percentage only when it is exact", () => {
    const inr = { currency: "INR", locale: "en-IN" };
    const big = defaultDealTerms({ ...base, totalMinor: 30_000_00, ...inr }).map((t) => t.text);
    expect(big[0]).toBe("The client pays ₹7,500 advance (25%) first. Work starts after this is paid.");
    expect(big[1]).toBe("The client pays the other ₹22,500 within 7 days of getting the work.");
    // 25% of ₹10 is ₹2.50; the link collects whole rupees, ₹3, so "25%" would not be true.
    const tiny = defaultDealTerms({ ...base, totalMinor: 10_00, ...inr }).map((t) => t.text);
    expect(tiny[0]).toBe("The client pays ₹3 advance first. Work starts after this is paid.");
    expect(tiny[1]).toBe("The client pays the other ₹7 within 7 days of getting the work.");
    expect(tiny.join(" ")).not.toContain("25%");
    const full = defaultDealTerms({ ...base, advancePercent: 100, totalMinor: 30_000_00, ...inr }).map((t) => t.text);
    expect(full[0]).toBe("The client pays the full price, ₹30,000, before work starts.");
  });
});

describe("the project name when it is left empty", () => {
  const card = (id: string) => DEAL_TEMPLATES.find((t) => t.id === id)!;
  it("is the work and the client, never the card's example", () => {
    expect(defaultDealTitle(card("logo"), " Mehta Bakery ")).toBe("Logo for Mehta Bakery");
    expect(defaultDealTitle(card("website"), "Mehta Bakery")).toBe("Website for Mehta Bakery");
    expect(defaultDealTitle(card("app"), "FitZone")).toBe("App for FitZone");
    expect(defaultDealTitle(card("custom"), "Mehta Bakery")).toBe("Work for Mehta Bakery");
    for (const t of DEAL_TEMPLATES) expect(defaultDealTitle(t, "Mehta Bakery")).not.toBe(t.titleHint);
  });
  it("still reads well without a client name", () => {
    expect(defaultDealTitle(card("logo"), "")).toBe("Logo");
    expect(defaultDealTitle(card("custom"), "  ")).toBe("Project");
    expect(defaultDealTitle(null, "")).toBe("Project");
  });
});

describe("refreshMoneyTerms", () => {
  const money = { currency: "INR", locale: "en-IN" };
  it("rewrites the ready payment lines for a new price, and leaves the person's own lines", () => {
    const { customTerms } = buildDealTerms({ advancePercent: 50, revisions: 2, notIncluded: "printing", totalMinor: 1_200_000, ...money });
    const own = `${customTerms}\nMy own line about ₹6,000.`;
    const next = refreshMoneyTerms(own, { totalMinor: 1_200_000, advancePercent: 50 }, { totalMinor: 2_000_000, advancePercent: 50 }, money)!;
    expect(next).toContain("₹10,000 advance (50%)");
    expect(next).not.toContain("₹6,000 advance");
    expect(next).toContain("My own line about ₹6,000.");
    expect(next.split("\n").length).toBe(own.split("\n").length);
  });
  it("a full-payment deal changed to 50% gets its balance line", () => {
    const { customTerms } = buildDealTerms({ advancePercent: 100, revisions: 2, notIncluded: "", totalMinor: 1_000_000, ...money });
    const next = refreshMoneyTerms(customTerms, { totalMinor: 1_000_000, advancePercent: 100 }, { totalMinor: 1_000_000, advancePercent: 50 }, money)!;
    expect(next).toContain("₹5,000 advance (50%)");
    expect(next).toContain("The client pays the other ₹5,000");
    expect(next).toContain("the advance is not returned");
  });
  it("leaves terms alone when the money didn't change", () => {
    expect(refreshMoneyTerms("a\nb", { totalMinor: 1, advancePercent: 50 }, { totalMinor: 1, advancePercent: 50 }, money)).toBe("a\nb");
  });
});

describe("the work types on the New link picker", () => {
  it("every work type has a unique id, a known section, and ready lines to start from", () => {
    const ids = DEAL_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = new Set(TEMPLATE_GROUPS.map((g) => g.id));
    for (const t of DEAL_TEMPLATES) {
      expect(groups.has(t.group)).toBe(true);
      expect(t.days).toBeGreaterThan(0);
      if (t.id !== "custom") expect(t.deliverables.every((d) => d.contentType.trim() && d.quantity >= 1)).toBe(true);
    }
    for (const g of TEMPLATE_GROUPS) expect(DEAL_TEMPLATES.some((t) => t.group === g.id)).toBe(true);
    expect(DEAL_TEMPLATES.at(-1)?.id).toBe("custom");
  });

  it("names a project in plain words when the person leaves the name empty", () => {
    expect(defaultDealTitle(DEAL_TEMPLATES.find((t) => t.id === "plumbing"), "Sharma home")).toBe("Plumbing for Sharma home");
    expect(defaultDealTitle(DEAL_TEMPLATES.find((t) => t.id === "makeup"), "Priya")).toBe("Makeup for Priya");
  });
});

describe("balance window (3, 7, 15 or 30 days)", () => {
  const money = { currency: "INR", locale: "en-IN" };
  it("reads the days back from the payment line, so the balance invoice is due when the terms say", () => {
    for (const d of BALANCE_DAY_CHOICES) {
      const { customTerms } = buildDealTerms({ ...base, balanceDays: d, totalMinor: 3_000_000, ...money });
      expect(balanceDaysFromTerms(customTerms)).toBe(d);
    }
  });
  it("full price later (no advance) carries the window too", () => {
    const { customTerms } = buildDealTerms({ ...base, advancePercent: 0, balanceDays: 30, totalMinor: 3_000_000, ...money });
    expect(balanceDaysFromTerms(customTerms)).toBe(30);
  });
  it("falls back to 7 when the terms have no such line", () => {
    expect(balanceDaysFromTerms(null)).toBe(BALANCE_DUE_DAYS);
    expect(balanceDaysFromTerms("Payment on delivery.")).toBe(BALANCE_DUE_DAYS);
    // The acceptance line ("…within 15 days of getting it.") is not the payment line.
    expect(balanceDaysFromTerms("The work is accepted if the client asks for no changes within 15 days of getting it.")).toBe(BALANCE_DUE_DAYS);
  });
  it("a new price or advance keeps the deal's own window", () => {
    const { customTerms } = buildDealTerms({ ...base, advancePercent: 50, balanceDays: 15, totalMinor: 3_000_000, ...money });
    const next = refreshMoneyTerms(customTerms, { totalMinor: 3_000_000, advancePercent: 50 }, { totalMinor: 4_000_000, advancePercent: 30 }, money);
    expect(next).toContain("₹28,000 within 15 days of getting the work");
    expect(balanceDaysFromTerms(next)).toBe(15);
  });
});
