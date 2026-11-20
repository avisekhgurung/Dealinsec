/**
 * What a public sample page may show: business facts and observed proof, never a person or a way to reach one.
 */
import { describe, expect, it } from "vitest";
import { buildSampleSnapshot, defaultSampleTitle, publicEvidence, safeUrl, sampleMessage, sampleProspect, scrub, type SampleFindingInput } from "./sample-pack";

const NOW = new Date("2026-11-20T10:00:00Z");
const f = (o: Partial<SampleFindingInput>): SampleFindingInput => ({ kind: "fact", type: "description", value: "x", status: "confirmed", sourceType: "website", sourceUrl: "https://aktiv.example/about", quote: null, observedAt: null, meta: {}, ...o });
const PROSPECT = { name: "Aktiv Studios", website: "https://aktiv.example", domain: "aktiv.example", profile: { industry: { value: "Web design studio" }, location: { value: "Atlanta, GA" }, country: { value: "United States" } }, angle: { problem: "They are hiring a project manager (, undated) for new client work", reason: "Internal note: avoid guessing the person", opportunity: "A ready onboarding flow" } };

describe("scrub", () => {
  it("hides email addresses and phone numbers, keeps ordinary numbers, and cuts long text", () => {
    expect(scrub("Write to jane@aktiv.example today", 100)).toBe("Write to [email hidden] today");
    expect(scrub("Call +91 98765 43210 or (404) 555-0199", 100)).toBe("Call [number hidden] or [number hidden]");
    expect(scrub("Founded in 2015, 12 people, 3 offices", 100)).toBe("Founded in 2015, 12 people, 3 offices");
    expect(scrub("a".repeat(50), 10)).toHaveLength(10);
    expect(scrub(null, 10)).toBe("");
  });
  it("prints only http(s) links", () => {
    expect(safeUrl("https://aktiv.example/jobs")).toBe("https://aktiv.example/jobs");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("not a url")).toBeNull();
  });
});

describe("publicEvidence", () => {
  it("never shows a person, a contact detail or an inference", () => {
    const ev = publicEvidence([
      f({ kind: "decision_maker", type: "Founder", value: "Jane Aktiv — Founder", meta: { email: "jane@aktiv.example", emailStatus: "on_site" } }),
      f({ type: "business_email", value: "hello@aktiv.example" }),
      f({ type: "business_phone", value: "+1 404 555 0199" }),
      f({ kind: "opportunity", type: "opportunity", value: "They need onboarding", status: "inferred", sourceType: "derived" }),
      f({ type: "pain_point", value: "Slow onboarding", status: "inferred", sourceType: "derived" }),
      f({ type: "services", value: "Websites and branding" }),
    ]);
    expect(ev.map((e) => e.text)).toEqual(["Websites and branding"]);
    expect(JSON.stringify(ev)).not.toMatch(/jane|hello@|404/i);
  });
  it("puts signals first, newest first, with their date, and drops unconfirmed ones and duplicates", () => {
    const ev = publicEvidence([
      f({ type: "description", value: "A web design studio" }),
      f({ kind: "signal", type: "HIRING", value: "Hiring a project manager", observedAt: new Date("2026-10-01"), quote: "We are hiring a project manager" }),
      f({ kind: "signal", type: "NEW_SERVICE", value: "Launched SEO packages", observedAt: new Date("2026-11-01") }),
      f({ kind: "signal", type: "FUNDING", value: "Raised a round", status: "unknown" }),
      f({ type: "services", value: "a web design studio" }),
    ]);
    expect(ev.map((e) => [e.label, e.text, e.date])).toEqual([
      ["New service", "Launched SEO packages", "2026-11-01"],
      ["Hiring", "Hiring a project manager", "2026-10-01"],
      ["What they do", "A web design studio", null],
    ]);
    expect(ev[1].quote).toBe("We are hiring a project manager");
  });
});

describe("sampleProspect", () => {
  it("names the decision-maker's role only, and says whether a contact was found", () => {
    const p = sampleProspect(PROSPECT, [f({ kind: "decision_maker", type: "Founder", value: "Jane Aktiv — Founder", meta: { title: "Founder", email: "jane@aktiv.example", emailStatus: "on_site" } })]);
    expect(p.decisionMakerRole).toBe("Founder");
    expect(p.contactFound).toBe(true);
    expect(JSON.stringify(p)).not.toMatch(/jane/i);
  });
  it("never prints a name that sits where a role should be", () => {
    const p = sampleProspect(PROSPECT, [f({ kind: "decision_maker", type: "Jane Aktiv", value: "Jane Aktiv", meta: {} })]);
    expect(p.decisionMakerRole).toBe("Decision maker");
    expect(p.contactFound).toBe(false);
  });
  it("takes the problem (never the model's working note) and the opportunity from the angle, and the place from the profile", () => {
    const p = sampleProspect(PROSPECT, []);
    expect(JSON.stringify(p)).not.toContain("Internal note");
    expect(p).toMatchObject({ reason: "They are hiring a project manager (undated) for new client work", opportunity: "A ready onboarding flow", industry: "Web design studio", location: "Atlanta, GA, United States" });
  });
  it("without an angle, the reason is the newest dated signal", () => {
    const p = sampleProspect({ ...PROSPECT, angle: null }, [f({ kind: "signal", type: "HIRING", value: "Hiring a designer", observedAt: new Date("2026-11-02") })]);
    expect(p.reason).toBe("Hiring a designer");
    expect(p.opportunity).toBeNull();
  });
  it("falls back to the domain when the stored website isn't a web link", () => {
    expect(sampleProspect({ ...PROSPECT, website: "javascript:x" }, []).website).toBe("https://aktiv.example");
  });
});

describe("buildSampleSnapshot", () => {
  it("keeps at most five, defaults the heading, and is frozen with its date", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ prospect: { ...PROSPECT, name: `Biz ${i}` }, findings: [] }));
    const s = buildSampleSnapshot({ now: NOW, prospects: many, preparedBy: "Avisekh", forWhom: "  Pixelcraft   Studio " });
    expect(s.prospects).toHaveLength(5);
    expect(s.title).toBe(defaultSampleTitle(5));
    expect(s.forWhom).toBe("Pixelcraft Studio");
    expect(s.createdAt).toBe(NOW.toISOString());
    expect(defaultSampleTitle(1)).toBe("1 business that may need your services");
  });
  it("scrubs the person's own heading too", () => {
    expect(buildSampleSnapshot({ now: NOW, prospects: [], title: "Call me on +91 98765 43210" }).title).toBe("Call me on [number hidden]");
  });
});

describe("sampleMessage", () => {
  it("greets by first name when there is one and carries the link", () => {
    expect(sampleMessage({ url: "https://x/sample/abc", forWhom: "Ravi Kumar", count: 5 })).toMatch(/^Hi Ravi, I found 5 businesses[\s\S]*https:\/\/x\/sample\/abc/);
    expect(sampleMessage({ url: "u", forWhom: null, count: 1 })).toMatch(/^Hi, I found a business that looks like/);
  });
});
