/**
 * Social Intent out of the product (shared/flags.ts SOCIAL_INTENT_HIDDEN = true), pinned whatever the flag says today:
 * nothing public may sell or describe a feature the app no longer shows. The product facts feed /llms.txt, the
 * assistant, the README check and the SSR copy, so they are the place to pin it.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("./flags", async (orig) => ({ ...(await orig() as object), SOCIAL_INTENT_HIDDEN: true }));

import { PRICING_LINES, productFactsMarkdown } from "./product-facts";

describe("Social Intent is not sold or described while hidden", () => {
  it("no plan line names it or its scans", () => {
    for (const line of PRICING_LINES) expect(line).not.toMatch(/social intent|social scan/i);
  });
  it("the plan lines still read as sentences where it used to sit", () => {
    const text = PRICING_LINES.join("\n");
    expect(text).not.toMatch(/, ,|,\s+and\s+,|\(\s*,|\s{2,}/);
    expect(text).toMatch(/bulk list \(up to \d+ checked companies, not researched\) and \d+ AI helper tasks a month/);
    expect(text).toMatch(/bulk lists, \d+ AI helper tasks/);
  });
  it("the facts handed to the assistant and to answer engines never mention it", () => {
    expect(productFactsMarkdown()).not.toMatch(/social intent/i);
  });
});
