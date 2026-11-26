/**
 * The client's copy of an invoice on their one link (/d/<token>/invoice/<number>). Built only from what the server
 * sends for the link (server/dealLink.ts toClientInvoice): the invoice's own printed details, nothing else.
 * "Download PDF" is the browser's print, which saves a clean A4 page.
 */
import { ArrowLeft, Download, FileText, ShieldCheck } from "lucide-react";
import { DealinsecLogo } from "@/components/dealinsec-logo";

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

export const invoiceKindLabel = (k: ClientInvoice["kind"]) => (k === "advance" ? "Advance invoice" : k === "final" ? "Balance invoice" : "Invoice");

function fmtDate(v: string | null) {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function invoicePath(token: string, number: string) {
  return `/d/${token}/invoice/${encodeURIComponent(number)}`;
}

/** A row per invoice, for the link's "All done" step. */
export function ClientInvoiceList({ token, invoices }: { token: string; invoices: ClientInvoice[] }) {
  if (!invoices.length) return null;
  return (
    <div className="mt-5 text-left space-y-2" data-testid="client-invoices">
      <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Your invoice{invoices.length > 1 ? "s" : ""}</p>
      {invoices.map((inv) => (
        <a key={inv.number} href={invoicePath(token, inv.number)} data-testid={`link-invoice-${inv.kind}`}
          className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-3.5 py-3 hover:border-emerald-500 transition-colors">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><FileText className="w-4 h-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold truncate">{invoiceKindLabel(inv.kind)}</span>
            <span className="block text-xs text-neutral-500 truncate">{inv.number} · {inv.totalLabel}</span>
          </span>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${inv.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
            {inv.status === "Paid" ? "PAID" : "DUE"}
          </span>
        </a>
      ))}
    </div>
  );
}

/** The full invoice page. */
export function ClientInvoicePage({ token, invoice }: { token: string; invoice: ClientInvoice }) {
  const paid = invoice.status === "Paid";
  return (
    <div className="min-h-screen bg-neutral-50 px-4 py-6 sm:py-10 print:bg-white print:p-0">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-4 print:hidden">
          <a href={`/d/${token}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-900" data-testid="link-back-to-deal">
            <ArrowLeft className="w-4 h-4" /> Back
          </a>
          <button type="button" onClick={() => window.print()} data-testid="button-download-invoice"
            className="h-10 px-4 rounded-xl text-white text-sm font-bold inline-flex items-center gap-2 shadow-md shadow-emerald-500/25"
            style={{ background: "linear-gradient(135deg, #059669 0%, #0D9488 100%)" }}>
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>

        <article className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-8 shadow-sm print:shadow-none print:border-0 print:rounded-none" data-testid="client-invoice">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">{invoiceKindLabel(invoice.kind)}</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">{invoice.number}</h1>
            </div>
            <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${paid ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-amber-50 text-amber-900"}`} data-testid="invoice-status">
              {paid ? "PAID" : "DUE"}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Invoice date</dt><dd className="font-semibold">{fmtDate(invoice.invoiceDate)}</dd></div>
            {paid && invoice.paidAt
              ? <div><dt className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Paid on</dt><dd className="font-semibold">{fmtDate(invoice.paidAt)}</dd></div>
              : <div><dt className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Due</dt><dd className="font-semibold">{invoice.dueDate ? fmtDate(invoice.dueDate) : "On receipt"}</dd></div>}
          </dl>

          <div className="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-neutral-50 p-4 print:bg-white print:border print:border-neutral-200">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">From</p>
              <p className="font-bold">{invoice.from.name}</p>
              {[invoice.from.address, invoice.from.email, invoice.from.phone, ...invoice.from.taxIds].filter(Boolean).map((l) => (
                <p key={l} className="text-neutral-600 break-words whitespace-pre-line">{l}</p>
              ))}
            </div>
            <div className="rounded-xl bg-neutral-50 p-4 print:bg-white print:border print:border-neutral-200">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">Bill to</p>
              <p className="font-bold">{invoice.billTo}</p>
              <p className="text-neutral-600">Re: {invoice.dealTitle}</p>
            </div>
          </div>

          <table className="mt-6 w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                <th className="text-left font-bold py-2">Description</th>
                <th className="text-center font-bold py-2 w-12">Qty</th>
                <th className="text-right font-bold py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((l, i) => (
                <tr key={i} className="border-b border-neutral-100 align-top">
                  <td className="py-2.5 pr-2 font-medium">{l.description}</td>
                  <td className="py-2.5 text-center tabular-nums">{l.quantity}</td>
                  <td className="py-2.5 text-right tabular-nums font-semibold whitespace-nowrap">{l.amountLabel}</td>
                </tr>
              ))}
              {invoice.taxLines.map((t) => (
                <tr key={t.label} className="text-neutral-600">
                  <td className="py-1.5" colSpan={2}>{t.label}</td>
                  <td className="py-1.5 text-right tabular-nums whitespace-nowrap">{t.amountLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 print:bg-white print:border print:border-emerald-200">
            <span className="text-sm font-bold text-emerald-900">{paid ? "Total paid" : "Total due"}</span>
            <span className="text-2xl font-extrabold text-emerald-700 tabular-nums" data-testid="invoice-total">{invoice.totalLabel}</span>
          </div>

          {paid && (
            <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" /> {invoice.from.name} confirmed this payment.
            </p>
          )}

          <div className="mt-8 pt-4 border-t border-neutral-100 flex items-center justify-between gap-3 text-[11px] text-neutral-400">
            <span>Sent with</span>
            <DealinsecLogo size="sm" withText />
          </div>
        </article>
      </div>
    </div>
  );
}
