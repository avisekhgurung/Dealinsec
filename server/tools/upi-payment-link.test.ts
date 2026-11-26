import { describe, expect, it } from "vitest";
import { CORE_JS, upiPaymentLinkPage, QR_LIB, FAQ } from "./upi-payment-link";
import { upiPayUri } from "@shared/deal-link";
import { existsSync } from "fs";
import { join } from "path";

const core = new Function(`${CORE_JS}; return { upiLink, upiCheckId, upiMessage };`)() as {
  upiLink: (o: any) => any; upiCheckId: (s: string) => string | null; upiMessage: (r: any) => string;
};

describe("UPI payment link generator", () => {
  it("builds the same link as the one-link pay step (literal @, encoded name and note)", () => {
    const r = core.upiLink({ id: " Priya.S@OKAXIS ", name: "Priya Sharma", amount: "5,000", note: "Advance for logo" });
    expect(r.ok).toBe(true);
    expect(r.uri).toBe(upiPayUri({ upiId: "priya.s@okaxis", payeeName: "Priya Sharma", amountMinor: 500000, currency: "INR", note: "Advance for logo" }));
    expect(r.uri).toContain("pa=priya.s@okaxis&");
  });

  it("leaves the amount out when it is empty, and refuses bad input", () => {
    expect(core.upiLink({ id: "a1@ybl", name: "", amount: "" }).uri).toBe("upi://pay?pa=a1@ybl&pn=a1%40ybl&cu=INR");
    expect(core.upiLink({ id: "not an id", amount: "10" }).error).toBe("id");
    for (const a of ["0", "-5", "12.345", "abc", "99999999"]) expect(core.upiLink({ id: "a1@ybl", amount: a }).error, a).toBe("amount");
    expect(core.upiLink({ id: "a1@ybl", amount: "₹2,499.50" }).uri).toContain("am=2499.50");
  });

  it("the WhatsApp message carries the UPI ID and amount, because WhatsApp may not make a upi:// link tappable", () => {
    const msg = core.upiMessage(core.upiLink({ id: "a1@ybl", name: "Ravi", amount: "1500", note: "advance" }));
    expect(msg).toMatch(/UPI ID: a1@ybl/);
    expect(msg.startsWith("Hi, please pay ₹1,500 for advance by UPI.")).toBe(true);
    expect(core.upiMessage(core.upiLink({ id: "a1@ybl", name: "Ravi", amount: "" })).startsWith("Hi, please pay by UPI.")).toBe(true);
  });

  it("the page is honest and self-hosts its QR library", () => {
    const html = upiPaymentLinkPage();
    expect(html).toContain("<h1>UPI Payment Link Generator</h1>");
    expect(html).toContain(`src="${QR_LIB}"`);
    expect(existsSync(join(__dirname, "../../client/public", QR_LIB))).toBe(true);
    expect(html).toMatch(/nothing you type leaves your phone or computer/);
    expect(html).not.toMatch(/guarantee|instant settlement|100% safe/i);
    expect(FAQ.some((f) => /PIN/.test(f.a))).toBe(true);
  });
});
