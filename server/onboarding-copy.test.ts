/**
 * Onboarding is one screen for people who sell services to clients (21 Nov 2026, founder's call): no clients-or-brands
 * question, no creator roles, and only what the first minutes need. Read from the source, like landing-copy.test.ts.
 */
import fs from "fs";
import path from "path";
import { describe, expect, it, vi } from "vitest";
vi.mock("@shared/flags", async (orig) => ({ ...(await orig() as object), CLIENT_FINDER_HIDDEN: false }));
import { AUDIENCES } from "@shared/audience";

const src = fs.readFileSync(path.join(__dirname, "..", "client/src/pages/onboarding.tsx"), "utf8");

describe("onboarding", () => {
  it("never asks clients or brands, and saves every new workspace as client work (a value the server accepts)", () => {
    expect(src).not.toMatch(/AudiencePicker/);
    expect(src).toMatch(/const CLIENT_WORK: Audience = "client_work"/);
    expect(AUDIENCES as readonly string[]).toContain("client_work");
    expect(src).toMatch(/audience: CLIENT_WORK/);
  });
  it("offers no creator or brand-deal roles", () => {
    const roles = src.match(/const DESCRIBES_YOU = \[([^\]]+)\]/)?.[1] ?? "";
    expect(roles).toMatch(/"Freelancer"/);
    expect(roles).not.toMatch(/Creator|Influencer|UGC|Brand/i);
  });
  it("is one screen: no stepper, no phone or billing address before value, and where to search is left to /start", () => {
    expect(src).not.toMatch(/OnboardingStepper/);
    expect(src).not.toMatch(/billingAddress|input-phone|onboarding-target-market/);
    expect(src).toMatch(/onboardingComplete: true/);
  });
  it("the free-lead promise comes from the plan, never typed in", () => {
    expect(src).toMatch(/OUTBOUND_ALLOWANCE_DEFAULTS\.free\.monthlyProspects/);
    expect(src).not.toMatch(/first 3 researched/);
  });
});

describe("client work only, beyond onboarding (21 Nov 2026)", () => {
  const read = (p: string) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
  it("Settings has no work-type picker; a workspace still in brand mode gets one way out to client work", () => {
    const settings = read("client/src/pages/settings.tsx");
    expect(settings).not.toMatch(/AudiencePicker/);
    expect(settings).toMatch(/=== "brand_collaboration" &&/);
    expect(settings).toMatch(/saveAudience\.mutate\("client_work"\)/);
  });
  it("the homepage menu and footer no longer link the creator page, and its FAQ no longer offers brand mode", async () => {
    const landing = read("client/src/pages/landing.tsx");
    expect(landing).not.toMatch(/label: "For creators"/);
    const { LANDING_FAQS } = await import("@shared/landing-faqs");
    const faq = LANDING_FAQS.map((f) => `${f.q} ${f.a}`).join("\n");
    expect(faq).not.toMatch(/I work with brands|brand collaborations|creators/i);
  });
});

describe("what AI answer engines and the assistant read says client work only", () => {
  it("llms.txt and the product facts name no creator audience and no creator page", async () => {
    const { llmsTxt } = await import("./llms");
    const { productFactsMarkdown } = await import("@shared/product-facts");
    const llms = llmsTxt("https://www.dealinsec.com");
    expect(llms).not.toContain("/for-creators");
    expect(llms).not.toMatch(/Also used by|creators who do paid brand collaborations/);
    expect(llms).toMatch(/not a tool for creators or brand deals/);
    expect(productFactsMarkdown()).not.toMatch(/Secondary|creators who do paid brand collaborations/);
  });
});
