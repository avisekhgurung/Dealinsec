/**
 * The homepage's sample client link (/d/sample): example values only, never a real person's link, never a working
 * UPI payee, and no route touches the database or sends anything.
 */
import { describe, expect, it, vi } from "vitest";

const touched: string[] = [];
vi.mock("./storage", () => ({ storage: new Proxy({}, { get: (_t, k) => { touched.push(String(k)); return () => { throw new Error("storage used"); }; } }) }));
vi.mock("./emails", () => ({ sendEmail: () => { touched.push("sendEmail"); } }));

import { registerSampleLinkRoutes, sampleDocuments } from "./sampleLink";
import { SAMPLE_AGREEMENT_TOKEN, SAMPLE_QUOTE_TOKEN, SAMPLE_DEAL, isSampleToken } from "@shared/sample-link";
import { plausibleToken } from "./link-preview";

function routes() {
  const r = new Map<string, (req: any, res: any) => void>();
  const app: any = { get: (p: string, h: any) => r.set(`GET ${p}`, h), post: (p: string, h: any) => r.set(`POST ${p}`, h) };
  registerSampleLinkRoutes(app);
  return r;
}
function call(h: (req: any, res: any) => void, body: unknown = {}) {
  let status = 200; let json: any;
  const res: any = { status: (s: number) => { status = s; return res; }, json: (j: unknown) => { json = j; return res; } };
  h({ body, params: {} }, res);
  return { status, json };
}
const PNG = `data:image/png;base64,${"A".repeat(200)}`;

describe("sample link", () => {
  it("can never be a real client's link", () => {
    expect(plausibleToken(SAMPLE_QUOTE_TOKEN)).toBe(false);
    expect(plausibleToken(SAMPLE_AGREEMENT_TOKEN)).toBe(false);
    expect(isSampleToken("x".repeat(32))).toBe(false);
  });

  it("is the homepage's example, with the real ready terms", () => {
    const { quote, agreement, pay } = sampleDocuments(new Date("2026-11-28T06:00:00Z"));
    expect(quote.oneLink).toBe(true);
    expect(quote.dealTitle).toBe("Website for Asha Clinic");
    expect(quote.advanceLabel).toBe("₹15,000");
    expect(quote.terms.join(" ")).toContain("₹15,000 advance (50%)");
    expect(agreement.issuerName).toBe("Rahul Designs");
    // "@sample" is no bank's UPI handle.
    expect(pay.upiId).toBe(SAMPLE_DEAL.upiId);
    expect(pay.upiId.endsWith("@sample")).toBe(true);
  });

  it("answers every step like the real one and stores or sends nothing", () => {
    const r = routes();
    const view = call(r.get(`GET /api/public/quotes/${SAMPLE_QUOTE_TOKEN}`)!);
    expect(view.json.sample).toBe(true);
    expect(view.json.flow.agreement.token).toBe(SAMPLE_AGREEMENT_TOKEN);
    expect(call(r.get(`POST /api/public/quotes/${SAMPLE_QUOTE_TOKEN}/accept`)!).json.ok).toBe(true);
    expect(call(r.get(`GET /api/public/agreements/${SAMPLE_AGREEMENT_TOKEN}`)!).json.signed).toBe(false);
    const sign = r.get(`POST /api/public/agreements/${SAMPLE_AGREEMENT_TOKEN}/sign`)!;
    expect(call(sign, { signerName: "A", signerEmail: "a@b.co", signatureDataUrl: PNG, agree: true }).status).toBe(400);
    expect(call(sign, { signerName: "Asha", signerEmail: "a@b.co", signatureDataUrl: PNG, agree: true }).json.ok).toBe(true);
    const paid = r.get(`POST /api/public/deals/${SAMPLE_QUOTE_TOKEN}/paid`)!;
    expect(call(paid, { ref: "!!" }).status).toBe(400);
    expect(call(paid, { ref: "123456789012" }).json.advanceClaimRef).toBe("123456789012");
    expect(touched).toEqual([]);
  });
});
