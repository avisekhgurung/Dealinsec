import { describe, expect, it } from "vitest";
import { CAPABILITIES, PRICING, PRICING_LINES, NEVER_CLAIM, productFactsMarkdown, WORKFLOW } from "./product-facts";
import { GLOBAL_PLANS } from "./globalPlans";
import { PRO_INCLUDED_SEATS } from "./permissions";
import { users } from "./schema";

describe("product facts agree with the code that charges and enforces them", () => {
  it("checkout is India-only, as the order route enforces", () => {
    expect(PRICING.checkout).toMatch(/India only/);
    expect(PRICING_LINES.join(" ")).toMatch(/Outside India, including the United States, paid plans can't be bought yet/);
  });

  it("one subscription: Client Radar allowances come from the shared plan definition, never unlimited, no separate CRM/AI plan", async () => {
    const { OUTBOUND_ALLOWANCE_DEFAULTS } = await import("./outbound-plans");
    const text = productFactsMarkdown().split("## Never say")[0]; // the "never claim" list names these on purpose
    const ob = CAPABILITIES.find((c) => c.key === "ai_outbound")!.text;
    for (const t of ["free", "trial", "pro"] as const) expect(ob).toContain(String(OUTBOUND_ALLOWANCE_DEFAULTS[t].monthlySearches));
    expect(ob).toMatch(/the US, the UK, Canada, Australia, the UAE, India and others, or worldwide/);
    expect(PRICING_LINES.join(" ")).toMatch(/There is no separate plan for Client Radar or the CRM, and no annual plan/);
    expect(text).not.toMatch(/unlimited (AI|research|searches|sending|prospect)/i);
    // ₹199 is a superseded Pro price, and ₹299 (Pro's until 20 Nov 2026) is now Starter's only; "a year" would imply an annual plan.
    expect(text).not.toMatch(/Pro is ₹299|₹299 for Pro|₹199|a year/);
    expect(text).toMatch(/DealInSec Starter:[^₹]*₹299 a month/);
  });

  it("no trial: new accounts start on the free plan, and no public answer offers a trial", async () => {
    const { DEAL_LINK_FAQ } = await import("./deal-link-copy");
    const { ASK_CTA_TEXT } = await import("./ask-dealinsec");
    const offered = /\b\d+-day (pro |free )?trial|free trial|start (your|the) (free )?trial|trial (with|needs) no card/i;
    expect(productFactsMarkdown().split("## Never say")[0]).not.toMatch(/trial/i);
    expect(PRICING_LINES.join(" ")).not.toMatch(/trial/i);
    for (const f of DEAL_LINK_FAQ) expect(`${f.q} ${f.a}`, f.q).not.toMatch(offered);
    expect(ASK_CTA_TEXT).not.toMatch(offered);
    expect(NEVER_CLAIM.join(" ")).toMatch(/free trial of Pro/);
  });

  it("seats and the workflow", () => {
    expect(CAPABILITIES.find((c) => c.key === "team")!.text).toContain(String(PRO_INCLUDED_SEATS));
    expect(WORKFLOW).toEqual(["Prospect", "Lead", "Deal", "Quotation", "Agreement", "Invoice", "Payment tracking"]);
  });

  /**
   * The public README is a GEO surface, not just developer docs: answer engines cite the repo when they describe
   * DealInSec, and a wrong line there outlives the live site in their caches. So it is held to the same rules as the
   * marketing pages — and especially to the one server/site-head.test.ts enforces on page copy: no ₹ figure that
   * cannot be charged. A superseded price is still a number a crawler can lift out as the price, even where the
   * sentence around it says the figure is wrong, so the README's "out of date" note names no old price at all.
   */
  it("the public README claims only what is true, and quotes no price that can't be charged", async () => {
    const { readFileSync } = await import("node:fs");
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

    // The one link is the product, priced in link credits (shared/link-credits.ts); the README describes the one link,
    // not client finding.
    expect(readme).toMatch(/one link/i);
      expect(readme).toMatch(/does not collect, hold or move your clients' money/);
      expect(readme).toMatch(/not Aadhaar eSign/);
    // Every rupee figure must be a seeded link-pack price (script/migrate-link-credits.ts); packs are database-driven,
    // so a changed pack price belongs in both places.
    const { LINK_PACK_DEFAULTS } = await import("./link-credits");
    const chargeable = new Set<number>(LINK_PACK_DEFAULTS.map((p) => p.priceRupees));
    for (const m of readme.matchAll(/₹\s?([\d,]+)/g)) {
      expect(chargeable, `₹${m[1]} in README.md can't be charged`).toContain(Number(m[1]!.replace(/,/g, "")));
    }

    // The "out of date" note quotes the wrong descriptions in order to refute them, so the bans below are applied to
    // the rest of the file. The note itself may name no price at all, refuted or not.
    const heading = "## Note on out-of-date descriptions";
    const start = readme.indexOf(heading);
    expect(start, heading).toBeGreaterThan(0);
    const end = readme.indexOf("\n## ", start + heading.length);
    const note = readme.slice(start, end === -1 ? undefined : end);
    const body = readme.slice(0, start) + (end === -1 ? "" : readme.slice(end));

    expect(note).toMatch(/out of date/);
    expect(note).not.toMatch(/₹/);
    expect(body).not.toMatch(/deal-management OS|quote-to-cash|per signed contract|per-deal/i);
    expect(body).not.toMatch(/\d+\+?\s*(early |active |paying )?(users|customers|freelancers|agencies)\b/i);
    expect(body).not.toMatch(/\bStripe\b|\bPayU\b|\bInflideal\b/); // Razorpay only; the old repo name is dead
    expect(body).toMatch(/There is no free trial/); // stated, never offered
    expect(body).not.toMatch(/start (your|the) (free )?trial|\d+-day (free )?trial/i);
  });

  it("states the limits plainly: own-email sending only by a press, no auto-send, no payment collection", () => {
    const by = (k: string) => CAPABILITIES.find((c) => c.key === k)!;
    // Google refused OAuth verification for first-contact outreach (17 Nov 2026): a mailbox connects by its server and an
    // app password only, sends one email per press, and is never read.
    expect(by("gmail").status).toBe("live");
    expect(by("gmail").text).toMatch(/app password/);
    expect(by("gmail").text).toMatch(/one email per press/);
    expect(by("gmail").text).toMatch(/never reads your inbox/);
    // Follow-ups after a Send are drafts that wait for the person, and "They replied" stops them (20 Nov 2026).
    expect(by("gmail").text).toMatch(/a short follow-up is written for you after 3 working days and one last one 5 working days later/);
    expect(by("gmail").text).toMatch(/They replied/);
    expect(by("gmail").text).toMatch(/Outlook, Hotmail and Microsoft 365 addresses can't be connected/);
    expect(by("auto_send").status).toBe("not_available");
    expect(by("payment_collection").status).toBe("not_available");
    // Nothing unbuilt is described with a date or "coming soon".
    expect(productFactsMarkdown()).not.toMatch(/coming soon|next (week|month|quarter)|in 20\d\d/i);
  });
});
