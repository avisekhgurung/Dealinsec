/** The client's copy of an invoice on their one link, and the email that points them to it. */
import { describe, expect, it } from "vitest";
import { toClientInvoice } from "./client-invoice";
import { clientInvoiceEmail } from "./emails";

const base = {
  id: 1, invoiceNumber: "INV-2627-0003", invoiceDate: "2026-11-26", dueDate: null, brandName: "Chai Point Cafe",
  influencerName: "Rahul", influencerEmail: "rahul@example.com", dealAmountMinor: 600000, invoiceType: "advance",
  lineItems: null, status: "Paid", paidAt: new Date("2026-11-26T08:00:00Z"), currency: "INR",
} as any;

describe("toClientInvoice", () => {
  it("prints the issuer frozen on the invoice, and names the advance", () => {
    const inv = toClientInvoice({ ...base, issuerSnapshot: { name: "Rahul Designs", email: "r@x.in", phone: "98", billingAddress: "Pune", taxIds: [{ label: "GSTIN", number: "27ABC" }] } }, { dealTitle: "Logo" }, null);
    expect(inv.from).toEqual({ name: "Rahul Designs", email: "r@x.in", phone: "98", address: "Pune", taxIds: ["GSTIN: 27ABC"] });
    expect(inv.lines).toEqual([{ description: "Advance for Logo", quantity: 1, amountLabel: "₹6,000" }]);
    expect(inv).toMatchObject({ number: "INV-2627-0003", kind: "advance", status: "Paid", totalLabel: "₹6,000", billTo: "Chai Point Cafe" });
  });
  it("never shows the PAN on the client's copy (the GSTIN stays)", () => {
    const inv = toClientInvoice({ ...base, issuerSnapshot: { name: "Rahul Designs", taxIds: [{ field: "gstNumber", label: "GSTIN", number: "27ABC" }, { field: "panNumber", label: "PAN", number: "ABCDE1234F" }] } }, { dealTitle: "Logo" }, null);
    expect(inv.from.taxIds).toEqual(["GSTIN: 27ABC"]);
    const old = toClientInvoice(base, { dealTitle: "Logo" }, { firstName: "R", lastName: null, email: null, phone: null, billingAddress: null, gstNumber: null, panNumber: "ABCDE1234F" } as any);
    expect(JSON.stringify(old)).not.toContain("ABCDE1234F");
  });
  it("older invoices without a snapshot use the owner's profile; the balance invoice says Balance", () => {
    const inv = toClientInvoice({ ...base, invoiceType: "final", status: "Unpaid", paidAt: null }, { dealTitle: "Logo" },
      { firstName: "Rahul", lastName: "S", email: "rahul@example.com", phone: null, billingAddress: null, gstNumber: "27X", panNumber: null } as any);
    expect(inv.from.name).toBe("Rahul S");
    expect(inv.from.taxIds).toEqual(["GSTIN: 27X"]);
    expect(inv.lines[0].description).toBe("Balance for Logo");
    expect(inv.status).toBe("Unpaid");
    expect(inv.paidAt).toBeNull();
  });
  it("never carries account data beyond what the invoice prints (no bank, no ids)", () => {
    const inv = toClientInvoice({ ...base, issuerSnapshot: { name: "R", bank: { accountNumber: "123" } } }, { dealTitle: "Logo" }, null) as any;
    expect(JSON.stringify(inv)).not.toContain("123");
    expect(inv.id).toBeUndefined();
  });
});

describe("clientInvoiceEmail", () => {
  it("escapes the client-typed name and links to the invoice", () => {
    const { subject, html } = clientInvoiceEmail({ clientName: "<b>Asha</b>", issuerName: "Rahul", dealTitle: "Logo", invoiceNumber: "INV-1", amountLabel: "₹6,000", url: "https://www.dealinsec.com/d/tok/invoice/INV-1" });
    expect(subject).toBe("Invoice INV-1 from Rahul: advance received");
    expect(html).not.toContain("<b>Asha</b>");
    expect(html).toContain("&lt;b&gt;Asha&lt;/b&gt;");
    expect(html).toContain("https://www.dealinsec.com/d/tok/invoice/INV-1");
  });
});
