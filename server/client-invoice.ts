/**
 * The client's copy of an invoice, shown on their one link (/d/<token>/invoice/<number>) once the freelancer
 * confirmed the advance. Pure, so it is tested without a database. server/dealLink.ts clientInvoicesFor picks the rows.
 */
import { formatMoney } from "@shared/money";
import { readInvoiceTaxLines } from "@shared/invoice-tax";
import type { BrandInvoice, Deal, User } from "@shared/schema";
import { businessNameOf, personNameOf } from "@shared/issuer-name";

/** The client's copy of an invoice: only what is printed on the invoice itself, nothing else from the account. */
export interface ClientInvoice {
  number: string;
  kind: "advance" | "final" | "full";
  status: "Paid" | "Unpaid";
  invoiceDate: string;
  dueDate: string | null;
  paidAt: string | null;
  from: { name: string; email: string; phone: string; address: string; taxIds: string[] };
  billTo: string;
  dealTitle: string;
  lines: { description: string; quantity: number; amountLabel: string }[];
  taxLines: { label: string; amountLabel: string }[];
  totalLabel: string;
}

const moneyLocale = (currency: string) => (currency === "INR" ? "en-IN" : "en-US");

/** `orgName`: the workspace's name, the business name the client sees when one was typed (shared/issuer-name.ts). */
export function toClientInvoice(inv: BrandInvoice, deal: Pick<Deal, "dealTitle">, owner: Pick<User, "firstName" | "lastName" | "email" | "phone" | "billingAddress" | "gstNumber" | "panNumber"> | null | undefined, orgName?: string | null): ClientInvoice {
  const currency = inv.currency || "INR";
  const money = (m: number) => formatMoney(m, currency, moneyLocale(currency));
  // The issuer as frozen on the invoice when it was issued; older rows fall back to the owner's profile.
  const snap = (inv as { issuerSnapshot?: { name?: string; email?: string; phone?: string; billingAddress?: string; taxIds?: { field?: string; label?: string; number?: string }[] } | null }).issuerSnapshot;
  // No PAN on this copy (28 Nov 2026 audit): the link has no expiry and is easy to forward, and a PAN is not needed on
  // a client's invoice; the GSTIN stays, because a GST invoice must show it. The freelancer's own PDF keeps both.
  const isPan = (t: { field?: string; label?: string }) => t.field === "panNumber" || /^pan\b/i.test(t.label ?? "");
  const from = snap?.name
    ? { name: snap.name, email: snap.email ?? "", phone: snap.phone ?? "", address: snap.billingAddress ?? "", taxIds: (snap.taxIds ?? []).filter((t) => t?.number && !isPan(t)).map((t) => `${t.label}: ${t.number}`) }
    : {
        name: businessNameOf(orgName) || personNameOf(owner) || inv.influencerName,
        email: owner?.email ?? inv.influencerEmail ?? "",
        phone: owner?.phone ?? "",
        address: owner?.billingAddress ?? "",
        taxIds: [owner?.gstNumber && `GSTIN: ${owner.gstNumber}`].filter(Boolean) as string[],
      };
  const taxLines = readInvoiceTaxLines(inv);
  const taxTotal = taxLines.reduce((n, t) => n + (t.amountMinor ?? 0), 0);
  const items = Array.isArray(inv.lineItems) && inv.lineItems.length
    ? inv.lineItems.map((li) => ({ description: li.description, quantity: li.quantity, amountLabel: money(li.amountMinor) }))
    : [{
        description: `${inv.invoiceType === "advance" ? "Advance for " : inv.invoiceType === "final" ? "Balance for " : ""}${deal.dealTitle || "Professional services"}`,
        quantity: 1,
        amountLabel: money(inv.dealAmountMinor - taxTotal),
      }];
  return {
    number: inv.invoiceNumber,
    kind: inv.invoiceType === "advance" || inv.invoiceType === "final" ? inv.invoiceType : "full",
    status: inv.status === "Paid" ? "Paid" : "Unpaid",
    invoiceDate: inv.invoiceDate,
    dueDate: inv.dueDate ?? null,
    paidAt: inv.paidAt ? new Date(inv.paidAt).toISOString() : null,
    from,
    billTo: inv.brandName,
    dealTitle: deal.dealTitle,
    lines: items,
    taxLines: taxLines.map((t) => ({ label: `${t.label} ${(t.rateMilliPercent / 1000).toString()}%`, amountLabel: money(t.amountMinor ?? 0) })),
    totalLabel: money(inv.dealAmountMinor),
  };
}

