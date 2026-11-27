import { describe, it, expect } from "vitest";
import {
  parseAdvancePercent, normalizeClientPhone, normalizeUpiId, normalizePayeeName, normalizePaymentLink, paymentLinkHost,
  advanceFor, upiPayUri, dealLinkMessage, whatsappShareUrl, dealLinkStage, upiPlatform, upiAppLinks, dealEditable, dealLockedReason, parsePriceInput,
} from "./deal-link";
import { buildQuoteShareSnapshot } from "./quoteShare";

describe("deal link inputs", () => {
  it("advance percent: whole 0–100, blank clears", () => {
    expect(parseAdvancePercent(50)).toBe(50);
    expect(parseAdvancePercent("30")).toBe(30);
    expect(parseAdvancePercent(0)).toBe(0);
    expect(parseAdvancePercent("")).toBeNull();
    expect(parseAdvancePercent(101)).toBeUndefined();
    expect(parseAdvancePercent(33.5)).toBeUndefined();
    expect(parseAdvancePercent("abc")).toBeUndefined();
  });

  it("client phone: Indian mobiles get 91, others keep their code", () => {
    expect(normalizeClientPhone("98765 43210")).toBe("919876543210");
    expect(normalizeClientPhone("098765-43210")).toBe("919876543210");
    expect(normalizeClientPhone("+91 98765 43210")).toBe("919876543210");
    expect(normalizeClientPhone("+44 7700 900123")).toBe("447700900123");
    expect(normalizeClientPhone("")).toBeNull();
    expect(normalizeClientPhone("call me")).toBeUndefined();
    expect(normalizeClientPhone("12345")).toBeUndefined();
  });

  it("UPI ID: handle@provider only", () => {
    expect(normalizeUpiId(" Rahul.Designs@okaxis ")).toBe("rahul.designs@okaxis");
    expect(normalizeUpiId("9876543210@ybl")).toBe("9876543210@ybl");
    expect(normalizeUpiId("rahul")).toBeUndefined();
    expect(normalizeUpiId("rahul@")).toBeUndefined();
    expect(normalizeUpiId("a@b c")).toBeUndefined();
    expect(normalizeUpiId("")).toBeNull();
  });

  it("payee name: plain text only", () => {
    expect(normalizePayeeName("  Rahul   Designs ")).toBe("Rahul Designs");
    expect(normalizePayeeName("<b>x</b>")).toBeUndefined();
    expect(normalizePayeeName("R")).toBeUndefined();
  });

  it("payment link: https to a real host, never other schemes or credentials", () => {
    expect(normalizePaymentLink("paypal.me/rahul")).toBe("https://paypal.me/rahul");
    expect(normalizePaymentLink("https://wise.com/pay/me/rahul")).toBe("https://wise.com/pay/me/rahul");
    expect(normalizePaymentLink("http://paypal.me/rahul")).toBeUndefined();
    expect(normalizePaymentLink("javascript:alert(1)")).toBeUndefined();
    expect(normalizePaymentLink("https://user:pw@paypal.me/x")).toBeUndefined();
    expect(normalizePaymentLink("https://localhost/x")).toBeUndefined();
    expect(paymentLinkHost("https://www.paypal.me/rahul")).toBe("paypal.me");
  });
});

describe("advance and UPI link", () => {
  it("splits like the advance invoice: the advance takes the rounding, the two sum to the total", () => {
    expect(advanceFor(3_000_000, 50, "INR")).toEqual({ percent: 50, advanceMinor: 1_500_000, balanceMinor: 1_500_000 });
    const odd = advanceFor(6_500_100, 50, "INR")!;
    expect(odd.advanceMinor + odd.balanceMinor).toBe(6_500_100);
    expect(advanceFor(3_000_000, 0, "INR")).toBeNull();
    expect(advanceFor(3_000_000, null, "INR")).toBeNull();
  });

  it("builds a upi:// link in rupees for INR only", () => {
    const uri = upiPayUri({ upiId: "rahul@okaxis", payeeName: "Rahul Designs", amountMinor: 1_500_000, currency: "INR", note: "Advance QUO-0001" })!;
    expect(uri.startsWith("upi://pay?")).toBe(true);
    const q = new URLSearchParams(uri.slice("upi://pay?".length));
    expect(q.get("pa")).toBe("rahul@okaxis");
    expect(q.get("pn")).toBe("Rahul Designs");
    expect(q.get("am")).toBe("15000.00");
    expect(q.get("cu")).toBe("INR");
    expect(uri).not.toContain("+");
    expect(uri).toContain("pa=rahul@okaxis&");
    expect(upiPayUri({ upiId: "rahul@okaxis", payeeName: "R", amountMinor: 100, currency: "USD", note: "x" })).toBeNull();
    expect(upiPayUri({ upiId: null, payeeName: "R", amountMinor: 100, currency: "INR", note: "x" })).toBeNull();
  });

  it("WhatsApp: the message carries the link; the number when known", () => {
    const msg = dealLinkMessage({ clientName: "Asha", dealTitle: "Website redesign", url: "https://www.dealinsec.com/d/abc", advanceLabel: "₹15,000" });
    expect(msg).toContain("https://www.dealinsec.com/d/abc");
    expect(msg).toContain("₹15,000 advance");
    expect(msg).toContain("here is the quote for Website redesign");
    expect(whatsappShareUrl(msg, "9876543210").startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(whatsappShareUrl(msg, null).startsWith("https://wa.me/?text=")).toBe(true);
  });
});

describe("stage", () => {
  it("follows the client through the link", () => {
    expect(dealLinkStage({ shared: false })).toBe("not_sent");
    expect(dealLinkStage({ shared: true })).toBe("sent");
    expect(dealLinkStage({ shared: true, acceptedAt: 1 })).toBe("accepted");
    expect(dealLinkStage({ shared: true, acceptedAt: 1, signedAt: 1, advancePercent: 0 })).toBe("signed");
    expect(dealLinkStage({ shared: true, signedAt: 1, advancePercent: 50 })).toBe("advance_due");
    expect(dealLinkStage({ shared: true, signedAt: 1, advancePercent: 50, advanceClaimedAt: 1 })).toBe("advance_claimed");
    expect(dealLinkStage({ shared: true, signedAt: 1, advancePercent: 50, advanceReceivedAt: 1 })).toBe("advance_received");
  });
});

describe("quote snapshot", () => {
  const deal = {
    brandName: "Asha Clinic", dealTitle: "Website redesign", dealType: "Development", deliverables: [], startDate: "2026-12-01", endDate: "2026-12-20",
    dealAmountMinor: 3_000_000, standardTermIds: [], customTerms: null, advancePercent: 50,
  } as any;
  const settings = { country: "IN", currency: "INR", locale: "en-IN", timezone: "Asia/Kolkata" } as any;

  it("a plain quotation link is unchanged: no oneLink, no advance", () => {
    const s = buildQuoteShareSnapshot({ issuerName: "Rahul", deal, quoteId: 1, version: 1, settings });
    expect(s.oneLink).toBeUndefined();
    expect(s.advanceMinor).toBeUndefined();
  });

  it("a one-link deal freezes the advance with the price", () => {
    const s = buildQuoteShareSnapshot({ issuerName: "Rahul", deal, quoteId: 1, version: 1, settings, oneLink: true });
    expect(s.oneLink).toBe(true);
    expect(s.advancePercent).toBe(50);
    expect(s.advanceMinor).toBe(1_500_000);
    expect(s.advanceLabel).toContain("15,000");
    expect(s.balanceLabel).toContain("15,000");
  });

  it("no advance asked: still one link, no advance fields", () => {
    const s = buildQuoteShareSnapshot({ issuerName: "Rahul", deal: { ...deal, advancePercent: 0 }, quoteId: 1, version: 1, settings, oneLink: true });
    expect(s.oneLink).toBe(true);
    expect(s.advanceMinor).toBeUndefined();
  });
});

describe("UPI app buttons", () => {
  const uri = upiPayUri({ upiId: "riya@okicici", payeeName: "Riya Sharma", amountMinor: 600000, currency: "INR", note: "Advance QUO-1" })!;
  const query = uri.slice("upi://pay?".length);

  it("knows the phone from the user agent", () => {
    expect(upiPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8)")).toBe("android");
    expect(upiPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(upiPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe("ios");
    expect(upiPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe("computer");
    expect(upiPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("computer");
  });

  it("Android: GPay, PhonePe, Paytm by package, then any UPI app, all the same payment", () => {
    const links = upiAppLinks(uri, "android");
    expect(links.map((l) => l.label)).toEqual(["GPay", "PhonePe", "Paytm", "Other app"]);
    expect(links[0].href).toBe(`intent://pay?${query}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`);
    expect(links[1].href).toContain("package=com.phonepe.app;end");
    expect(links[2].href).toContain("package=net.one97.paytm;end");
    expect(links[3].href).toBe(uri);
    for (const l of links) expect(l.href).toContain("pa=riya@okicici&pn=Riya%20Sharma&am=6000.00&cu=INR");
  });

  it("iPhone: each app's own scheme, never a bare upi:// link", () => {
    const links = upiAppLinks(uri, "ios");
    expect(links.map((l) => l.href)).toEqual([`gpay://upi/pay?${query}`, `phonepe://pay?${query}`, `paytmmp://upi/pay?${query}`]);
    expect(links.some((l) => l.href.startsWith("upi:"))).toBe(false);
  });

  it("computer or a broken link: no app buttons", () => {
    expect(upiAppLinks(uri, "computer")).toEqual([]);
    expect(upiAppLinks("https://example.com/?a=1", "android")).toEqual([]);
  });
});

describe("the payment reference with 'I have paid'", () => {
  it("is optional, tidied, and refuses anything that is not a reference", async () => {
    const { normalizePaymentRef } = await import("./deal-link");
    expect(normalizePaymentRef(undefined)).toBeNull();
    expect(normalizePaymentRef("   ")).toBeNull();
    expect(normalizePaymentRef("4123 5678 9012")).toBe("412356789012");
    expect(normalizePaymentRef("axis-ab12cd")).toBe("AXIS-AB12CD");
    expect(normalizePaymentRef("123")).toBeUndefined();
    expect(normalizePaymentRef("<b>412356789012</b>")).toBeUndefined();
    expect(normalizePaymentRef(412356789012)).toBeUndefined();
  });

  it("the WhatsApp note names the amount, the work and the reference when there is one", async () => {
    const { paidWhatsappMessage } = await import("./deal-link");
    expect(paidWhatsappMessage({ advanceLabel: "₹6,000", dealTitle: "Logo", ref: "412356789012" }))
      .toBe("Hi, I have paid the ₹6,000 advance for Logo. UPI transaction ID: 412356789012. Please check and confirm. Thank you!");
    expect(paidWhatsappMessage({ advanceLabel: "₹6,000", dealTitle: "Logo" })).not.toContain("transaction");
  });
});

describe("addDaysIsoDate: the balance invoice's due date", () => {
  it("adds whole days across month and year ends", async () => {
    const { addDaysIsoDate } = await import("./deal-link");
    expect(addDaysIsoDate("2026-11-27", 7)).toBe("2026-12-04");
    expect(addDaysIsoDate("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDaysIsoDate("2028-02-25", 7)).toBe("2028-03-03");
  });
});

describe("dealEditable", () => {
  it("can change until the client signs, then never", () => {
    expect(dealEditable({ status: "Pending" }, null)).toBe(true);
    // Making the link sets the deal Active: still editable while nobody signed.
    expect(dealEditable({ status: "Active" }, { signedByBrand: false, clientSignedAt: null })).toBe(true);
    expect(dealEditable({ status: "Active" }, { signedByBrand: true })).toBe(false);
    expect(dealEditable({ status: "Active" }, { signedByBrand: false, clientSignedAt: new Date() })).toBe(false);
    expect(dealEditable({ status: "Active", advanceReceivedAt: new Date() }, null)).toBe(false);
    expect(dealEditable({ status: "Active" }, null, true)).toBe(false);
    expect(dealEditable({ status: "Completed" }, null)).toBe(false);
    expect(dealLockedReason({ status: "Active" }, { signedByBrand: true })).toMatch(/already signed/);
  });
});

describe("parsePriceInput", () => {
  it("reads prices the way people type them", () => {
    expect(parsePriceInput("30000")).toBe(30000);
    expect(parsePriceInput("₹30,000")).toBe(30000);
    expect(parsePriceInput("Rs 30000/-")).toBe(30000);
    expect(parsePriceInput("30k")).toBe(30000);
    expect(parsePriceInput("1.5 lakh")).toBe(150000);
    expect(parsePriceInput("45999.50")).toBe(45999.5);
    expect(parsePriceInput("thirty")).toBeNaN();
    expect(parsePriceInput("")).toBeNaN();
  });
});
