/**
 * Transactional email module — Resend.
 *
 * Branded, table-based HTML (works across all email clients). Each send is
 * best-effort: failures are logged but never throw, so an email outage can't
 * break a payment or contract flow. A send counts as done only when the service
 * accepted it (see sendProblem): its library reports a refusal as a value, not a throw.
 *
 * Required env var:
 *   RESEND_API_KEY
 * Optional:
 *   EMAIL_FROM        (default: "DealInSec <support@dealinsec.com>")
 *   APP_URL           (used for links/buttons; default https://www.dealinsec.com)
 */
import { Resend } from "resend";
import { getLocaleSettings, toMinor, type LocaleFields } from "@shared/schema";
import { formatMoney } from "@shared/money";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

let _resend: Resend | null = null;

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY!);
  return _resend;
}

function fromAddress(): string {
  return process.env.EMAIL_FROM || "DealInSec <support@dealinsec.com>";
}

export function appUrl(): string {
  return (process.env.APP_URL || "https://www.dealinsec.com").replace(/\/$/, "");
}

interface SendArgs {
  to: string;
  subject: string;
  html: string;
}

const CODE = /^[a-z][a-z0-9_]{2,49}$/;
/**
 * Why a send did not go out, from what the email service answered; null when it went out.
 *
 * The service's library never throws: a refused key, an unverified sending domain, a rate limit and even a failed
 * connection all come back as `{ data: null, error }`. Reading only "did it throw" counted every one of those as sent.
 * Only the service's short reason code and the HTTP status are kept: its message can quote an email address.
 */
export function sendProblem(result: unknown): { reason: string; status: number | null } | null {
  const r = (result ?? {}) as { data?: unknown; error?: unknown };
  if (!r.error && r.data) return null;
  const e = (r.error ?? {}) as { name?: unknown; statusCode?: unknown };
  const reason = typeof e.name === "string" && CODE.test(e.name) ? e.name : r.error ? "unknown_error" : "no_answer";
  return { reason, status: typeof e.statusCode === "number" && Number.isInteger(e.statusCode) ? e.statusCode : null };
}

/** The part after the @, so the log says where a mail was going without naming the person. */
const domainOf = (to: string): string | null => { const at = to.lastIndexOf("@"); return at > 0 && at < to.length - 1 ? to.slice(at + 1).trim().toLowerCase().slice(0, 100) : null; };
const logEmail = (kind: "email_send_failed" | "email_skipped", reason: string, status: number | null, to: string) =>
  console.log(JSON.stringify({ kind, reason, status, toDomain: domainOf(to) }));

/**
 * Fire-and-forget send. Never throws: it answers true only when the email service accepted the message, and
 * otherwise writes one line to the log (the reason code, never the recipient or the text) and answers false.
 */
export async function sendEmail({ to, subject, html }: SendArgs): Promise<boolean> {
  if (!to) return false;
  if (!isEmailConfigured()) { logEmail("email_skipped", "no_key", null, to); return false; }
  try {
    const problem = sendProblem(await getResend().emails.send({ from: fromAddress(), to, subject, html }));
    if (!problem) return true;
    logEmail("email_send_failed", problem.reason, problem.status, to);
    return false;
  } catch (err) {
    logEmail("email_send_failed", "threw", null, to);
    return false;
  }
}

/** Tests only: forget the cached client, so a changed key or a replaced library is picked up. */
export function resetEmailClientForTests(): void { _resend = null; }

// ───────────────────────────────────────────────────────────────────────
// Shared branded layout
// ───────────────────────────────────────────────────────────────────────

const COLORS = {
  ink: "#0F172A",
  primary: "#0E8C5A",
  accent: "#10B981",
  muted: "#64748B",
  border: "#E5E9EF",
  bg: "#F7F9FB",
  white: "#FFFFFF",
};

/**
 * Money in an email is written exactly as it is written in the app and on the
 * PDF — same formatter, same rules. The receipt a user forwards to their
 * accountant must match the invoice it is a receipt for.
 *
 * `locale` is optional and omitting it means India, which is what every row
 * held before the expansion: a caller that hasn't been taught to pass the
 * organisation's settings yet keeps sending exactly the email it sends today.
 */
function money(minor: number, locale?: LocaleFields | null): string {
  const s = getLocaleSettings(locale);
  return formatMoney(minor, s.currency, s.locale);
}

function layout(opts: { preview: string; bodyHtml: string }): string {
  const base = appUrl();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>DealInSec</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${opts.preview}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg};padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${COLORS.white};border:1px solid ${COLORS.border};border-radius:16px;overflow:hidden;">
        <!-- Header: the logo as a PNG (most mail apps, Gmail included, don't show SVG), with the name as its alt text.
             A thin emerald rule keeps the brand colour without putting the green mark on green. -->
        <tr>
          <td style="padding:22px 28px 18px;border-bottom:3px solid ${COLORS.accent};">
            <a href="${base}" style="text-decoration:none;">
              <img src="${base}/brand/dealinsec-logo@2x.png" width="144" height="32" alt="DealInSec" style="display:block;border:0;outline:none;width:144px;height:32px;color:${COLORS.ink};font-size:18px;font-weight:700;" />
            </a>
          </td>
        </tr>
        <!-- Body -->
        <tr><td style="padding:32px 28px;">${opts.bodyHtml}</td></tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 28px;border-top:1px solid ${COLORS.border};">
            <p style="margin:0 0 6px;color:${COLORS.muted};font-size:12px;line-height:1.5;">
              DealInSec · ${CLIENT_FINDER_HIDDEN ? "Quote. Sign. Get the advance." : "Find clients. Win deals. Get paid."}
            </p>
            <p style="margin:0;color:${COLORS.muted};font-size:12px;">
              <a href="${base}" style="color:${COLORS.primary};text-decoration:none;">dealinsec.com</a>
              &nbsp;·&nbsp;
              <a href="mailto:support@dealinsec.com" style="color:${COLORS.primary};text-decoration:none;">support@dealinsec.com</a>
            </p>
          </td>
        </tr>
      </table>
      <p style="max-width:520px;margin:16px auto 0;color:#94A3B8;font-size:11px;text-align:center;line-height:1.5;">
        You're receiving this because you have a DealInSec account.
      </p>
    </td></tr>
  </table>
</body>
</html>`;
}

function heading(text: string): string {
  return `<h1 style="margin:0 0 12px;color:${COLORS.ink};font-size:22px;font-weight:700;letter-spacing:-0.3px;">${text}</h1>`;
}
function para(text: string): string {
  return `<p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">${text}</p>`;
}
function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="border-radius:10px;background:linear-gradient(135deg,#0E8C5A 0%,#0D9488 100%);">
    <a href="${href}" style="display:inline-block;padding:12px 24px;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;border-radius:10px;">${label}</a>
  </td></tr></table>`;
}
function infoRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;color:${COLORS.muted};font-size:13px;">${label}</td>
    <td style="padding:8px 0;color:${COLORS.ink};font-size:14px;font-weight:600;text-align:right;">${value}</td>
  </tr>`;
}
function infoCard(rows: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg};border:1px solid ${COLORS.border};border-radius:12px;padding:8px 16px;margin:0 0 20px;">${rows}</table>`;
}

// ───────────────────────────────────────────────────────────────────────
// Templates
// ───────────────────────────────────────────────────────────────────────

export function inviteEmail(args: {
  orgName: string;
  inviterName: string;
  roleLabel: string;
  token: string;
  /** The inviting org's own country — known at the call site (req.org),
   *  unlike welcomeEmail's pre-onboarding moment. "GST invoices" only means
   *  anything to an Indian org; everywhere else it's just "invoices". */
  country?: string | null;
}): { subject: string; html: string } {
  const acceptUrl = `${appUrl()}/invite/${args.token}`;
  const subject = `You've been invited to join ${args.orgName} on DealInSec`;
  const invoiceWord = args.country === "IN" ? "GST invoices" : "invoices";
  const html = layout({
    preview: `${args.inviterName} invited you to join ${args.orgName} as ${args.roleLabel}.`,
    bodyHtml: `
      ${heading(`Join ${args.orgName} on DealInSec`)}
      ${para(`<strong>${args.inviterName}</strong> has invited you to join <strong>${args.orgName}</strong> as <strong>${args.roleLabel}</strong>.`)}
      ${para(`DealInSec is where the team runs its deals — quotations, e-signed agreements, ${invoiceWord} and payment tracking in one workflow.`)}
      ${button("Accept Invitation", acceptUrl)}
      ${para("You'll set a password and land right inside the organization. This invitation expires in 7 days.")}
      ${para("Didn't expect this? You can safely ignore this email.")}
    `,
  });
  return { subject, html };
}

export function welcomeEmail(args: { firstName?: string }): { subject: string; html: string } {
  // Fires at SIGNUP, before onboarding finishes. New accounts start on the
  // free plan (there is no trial), and the copy never mentions credit counts
  // (invited members see this too).
  const name = args.firstName ? `, ${args.firstName}` : "";
  const subject = "Welcome to DealInSec — let's close your first deal 🎉";
  // One-link mode: the welcome says what the product is now (no Client Radar, which is hidden).
  if (CLIENT_FINDER_HIDDEN) {
    return {
      subject: "Welcome to DealInSec: send your first link",
      html: layout({
        preview: "Make a quote, send one link, get it signed and get the advance.",
        bodyHtml: `
      ${heading(`Welcome${name}!`)}
      ${para("DealInSec gives you one link for each job. Your client opens it, accepts your quote, signs and pays the advance to your UPI. Free, no card.")}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">1️⃣ &nbsp;Make your quote (about 2 minutes)</td></tr>
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">2️⃣ &nbsp;Send the link on WhatsApp</td></tr>
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">3️⃣ &nbsp;Client signs and pays the advance to you</td></tr>
      </table>
      ${button("Make your first link", `${appUrl()}/deals/new`)}
      ${para("Questions? Just reply to this email. We read every one.")}
    `,
      }),
    };
  }
  const html = layout({
    preview: "Your free plan is ready: create a deal and send your first quotation.",
    bodyHtml: `
      ${heading(`Welcome aboard${name}!`)}
      ${para("DealInSec helps you track deals, send quotations, sign agreements, and bill clients — all in one workflow.")}
      ${para("Your free plan is ready: Client Radar to find clients, and deals, quotations, agreements signed online, invoices and payment tracking, all free with no card. Here's your first move:")}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">1️⃣ &nbsp;Create your first deal</td></tr>
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">2️⃣ &nbsp;Send a professional quotation</td></tr>
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">3️⃣ &nbsp;Sign the agreement &amp; raise the invoice</td></tr>
        <tr><td style="padding:6px 0;color:#334155;font-size:14px;">4️⃣ &nbsp;Track payments until you're paid</td></tr>
      </table>
      ${button("Create your first deal", `${appUrl()}/deals/new`)}
      ${para(`Questions? Just reply to this email — we read every one.`)}
    `,
  });
  return { subject, html };
}

export function passwordResetEmail(args: {
  firstName?: string;
  email: string;
  token: string;
}): { subject: string; html: string } {
  const name = args.firstName ? `, ${args.firstName}` : "";
  const resetUrl = `${appUrl()}/reset-password?email=${encodeURIComponent(args.email)}&token=${encodeURIComponent(args.token)}`;
  const subject = "Reset your DealInSec password";
  const html = layout({
    preview: "Set a new password — this link is valid for 30 minutes.",
    bodyHtml: `
      ${heading(`Reset your password${name}`)}
      ${para("We received a request to reset the password for your DealInSec account. Click below to set a new one — the link is valid for <strong>30 minutes</strong>.")}
      ${button("Set a new password", resetUrl)}
      ${para("If the button doesn't work, copy this link into your browser:")}
      ${para(`<a href="${resetUrl}" style="color:#059669;word-break:break-all;">${resetUrl}</a>`)}
      ${para("Didn't request this? You can safely ignore this email — your password stays unchanged.")}
    `,
  });
  return { subject, html };
}

// ── DealInSec's OWN billing (not the user's money) ─────────────────────
// These two receipts are for what the user paid US, on the India-only
// Razorpay rail. `payu_orders.amount` is whole rupees and was deliberately
// left out of the minor-units migration (server/routes.ts multiplies it by
// 100 when it hands the order to Razorpay — that IS the conversion), so the
// unit is in the parameter name and the conversion happens here, once.

export function paymentReceiptEmail(args: {
  firstName?: string;
  product: string;
  /** Whole rupees, straight off payu_orders.amount. */
  amountRupees: number;
  paymentId: string;
  date: string;
}): { subject: string; html: string } {
  const paid = money(toMinor(args.amountRupees, "INR"));
  const subject = `Payment received — ${args.product}`;
  const html = layout({
    preview: `Your payment of ${paid} was successful.`,
    bodyHtml: `
      ${heading("Payment successful ✅")}
      ${para(`Hi${args.firstName ? " " + args.firstName : ""}, your purchase is confirmed and ready to use.`)}
      ${infoCard(
        infoRow("Purchase", args.product) +
        infoRow("Amount paid", paid) +
        infoRow("Payment ID", args.paymentId) +
        infoRow("Date", args.date),
      )}
      ${button("Go to dashboard", `${appUrl()}/dashboard`)}
      ${para("This email is your receipt. Keep it for your records.")}
    `,
  });
  return { subject, html };
}

export function proPlanReceiptEmail(args: {
  firstName?: string;
  /** Whole rupees, straight off payu_orders.amount. */
  amountRupees: number;
  paymentId: string;
  date: string;
  term: "monthly" | "yearly";
  expiresOn: string;
}): { subject: string; html: string } {
  const paid = money(toMinor(args.amountRupees, "INR"));
  const termLabel = args.term === "monthly" ? "Monthly" : "1 year";
  const covered = args.term === "monthly" ? "this month" : "the next year";
  const subject = "Welcome to DealInSec Pro — the full workflow is unlocked";
  const html = layout({
    preview: `Your payment of ${paid} was successful. DealInSec Pro is now active.`,
    bodyHtml: `
      ${heading("You're on Pro 🎉")}
      ${para(`Hi${args.firstName ? " " + args.firstName : ""}, your DealInSec Pro plan is active for ${covered}: more Client Radar searches, more AI outreach drafts and room for your team. Deals, quotations, agreements and invoices stay free, as always.`)}
      ${infoCard(
        infoRow("Plan", `DealInSec Pro — ${termLabel}`) +
        infoRow("Workflow", "Unlimited") +
        infoRow("Amount paid", paid) +
        (args.expiresOn ? infoRow("Valid until", args.expiresOn) : "") +
        infoRow("Payment ID", args.paymentId) +
        infoRow("Date", args.date),
      )}
      ${button("Go to dashboard", `${appUrl()}/dashboard`)}
      ${para("Plans are one-time payments — nothing auto-renews. This email is your receipt.")}
    `,
  });
  return { subject, html };
}

// ── AI League reports ──────────────────────────────────────────────────
// A coworker's report is ready (server/ai-league/runtime.ts). Everything shown is escaped: a headline can carry
// company names that came from the web. Only counts and a link: the report itself stays in the app.
const escHtml = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export function leagueReportEmail(args: { coworker: string; taskLabel: string; headline: string; counts: { label: string; value: number }[]; runId: string; partial: boolean }): { subject: string; html: string } {
  const subject = `${args.coworker}: ${args.taskLabel} report is ready${args.partial ? " (partial)" : ""}`.slice(0, 140);
  const html = layout({
    preview: escHtml(args.headline).slice(0, 140),
    bodyHtml: `
      ${heading(`${escHtml(args.coworker)}'s report is ready`)}
      ${para(`<strong>${escHtml(args.taskLabel)}</strong>: ${escHtml(args.headline)}`)}
      ${args.counts.length ? infoCard(args.counts.slice(0, 6).map((c) => infoRow(escHtml(c.label), String(c.value))).join("")) : ""}
      ${args.partial ? para("This report is partial: it says what was covered and why it stopped.") : ""}
      ${button("Open the report", `${appUrl()}/ai-league?run=${encodeURIComponent(args.runId)}`)}
    `,
  });
  return { subject, html };
}

// ── One-link deal: the client says they paid the advance ─────────────────
// A CLAIM, not a payment: DealInSec never sees the money. The email says so, and asks the freelancer to check
// their own bank or UPI app before confirming. Client-typed text is escaped.
export function advanceClaimedEmail(args: {
  firstName?: string;
  clientName: string;
  dealTitle: string;
  advanceLabel: string;
  dealId: number;
  /** The UPI transaction ID the client typed, already tidied to letters, digits and hyphens. */
  ref?: string | null;
  /** The client said "paid" earlier and now added the transaction ID. */
  addingRef?: boolean;
}): { subject: string; html: string } {
  const subject = (args.addingRef
    ? `${args.clientName} added the UPI transaction ID for the advance`
    : `${args.clientName} says they've paid the advance`).slice(0, 140);
  const html = layout({
    preview: `${escHtml(args.clientName)} says they've paid ${escHtml(args.advanceLabel)} for ${escHtml(args.dealTitle)}.`.slice(0, 140),
    bodyHtml: `
      ${heading("Client says they paid: check your bank")}
      ${para(`<strong>${escHtml(args.clientName)}</strong> says they paid the <strong>${escHtml(args.advanceLabel)}</strong> advance for <strong>${escHtml(args.dealTitle)}</strong>.`)}
      ${args.ref ? para(`UPI transaction ID (UTR): <strong>${escHtml(args.ref)}</strong>. Search this number in your bank or UPI app to find the payment.`) : ""}
      ${para("DealInSec can't see payments. Please check your bank or UPI app. If the money is there, open the deal and tap <strong>Advance received</strong>.")}
      ${button("Open deal", `${appUrl()}/deals/${args.dealId}`)}
    `,
  });
  return { subject, html };
}

/** To the CLIENT, once the freelancer confirmed the advance: their invoice, one tap away. Client-typed names escaped. */
export function clientInvoiceEmail(args: {
  clientName: string;
  issuerName: string;
  dealTitle: string;
  invoiceNumber: string;
  amountLabel: string;
  url: string;
  /** advance (paid), full (a Full payment deal, paid) or final (the balance, due by dueDate). Default advance. */
  kind?: "advance" | "full" | "final";
  /** YYYY-MM-DD, for the balance invoice. */
  dueDate?: string | null;
}): { subject: string; html: string } {
  const e = escHtml;
  const kind = args.kind ?? "advance";
  if (kind === "final") {
    const due = args.dueDate ? new Date(`${args.dueDate}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
    const subject = `Invoice ${args.invoiceNumber} from ${args.issuerName}: balance for ${args.dealTitle}`.slice(0, 140);
    const html = layout({
      preview: `The ${e(args.amountLabel)} balance for ${e(args.dealTitle)}${due ? `, due by ${due}` : ""}.`.slice(0, 140),
      bodyHtml: `
        ${heading("Your balance invoice")}
        ${para(`Hi ${e(args.clientName)}, <strong>${e(args.issuerName)}</strong> has delivered the work for <strong>${e(args.dealTitle)}</strong>.`)}
        ${para(`Your balance invoice <strong>${e(args.invoiceNumber)}</strong> is for <strong>${e(args.amountLabel)}</strong>${due ? `, due by <strong>${due}</strong>, as your agreement says` : ""}. You can view it and save it as a PDF.`)}
        ${button("View invoice", args.url)}
      `,
    });
    return { subject, html };
  }
  const what = kind === "full" ? "payment" : "advance";
  const subject = `Invoice ${args.invoiceNumber} from ${args.issuerName}: ${what} received`.slice(0, 140);
  const html = layout({
    preview: `${e(args.issuerName)} received your ${e(args.amountLabel)} ${what} for ${e(args.dealTitle)}.`.slice(0, 140),
    bodyHtml: `
      ${heading(`${kind === "full" ? "Payment" : "Advance"} received, thank you`)}
      ${para(`Hi ${e(args.clientName)}, <strong>${e(args.issuerName)}</strong> received your <strong>${e(args.amountLabel)}</strong> ${what} for <strong>${e(args.dealTitle)}</strong>.`)}
      ${para(`Your invoice <strong>${e(args.invoiceNumber)}</strong> is ready. You can view it and save it as a PDF.`)}
      ${button("View invoice", args.url)}
    `,
  });
  return { subject, html };
}

/** To the CLIENT right after they sign: a link to their own signed copy (it opens with Download PDF). */
export function signedAgreementCopyEmail(args: {
  signerName: string;
  issuerName: string;
  contractName: string;
  url: string;
}): { subject: string; html: string } {
  const subject = `Your signed agreement with ${args.issuerName}`.slice(0, 140);
  const html = layout({
    preview: `Your copy of "${escHtml(args.contractName)}", signed with ${escHtml(args.issuerName)}.`.slice(0, 140),
    bodyHtml: `
      ${heading("Your signed agreement")}
      ${para(`Hi ${escHtml(args.signerName)}, you signed <strong>${escHtml(args.contractName)}</strong> with <strong>${escHtml(args.issuerName)}</strong>.`)}
      ${para("Keep this email. The link below opens your copy of the signed agreement, which you can save as a PDF.")}
      ${button("View signed agreement", args.url)}
    `,
  });
  return { subject, html };
}

// ── The USER's money ───────────────────────────────────────────────────
// Minor units, formatted in the ORGANISATION's currency — the same locale
// the agreement and the invoice were printed in. Pass
// resolveLocaleSettings(org, user); omitting it means India.

export function quoteAcceptedEmail(args: {
  firstName?: string;
  clientName: string;
  dealTitle: string;
  amountMinor: number;
  dealId: number;
  locale?: LocaleFields | null;
  /** Accepted on a one-link deal: the client signs on the same link next, so there is nothing to create. */
  oneLink?: boolean;
}): { subject: string; html: string } {
  const subject = `${args.clientName} accepted your quotation`;
  const client = escHtml(args.clientName), title = escHtml(args.dealTitle);
  const html = layout({
    preview: `${client} accepted the quotation for ${title}.`,
    bodyHtml: `
      ${heading("Quotation accepted ✅")}
      ${para(`<strong>${client}</strong> accepted your quotation for <strong>${title}</strong>.`)}
      ${infoCard(
        infoRow("Client", client) +
        infoRow("Project", title) +
        infoRow("Amount", money(args.amountMinor, args.locale)),
      )}
      ${button("Open deal", `${appUrl()}/deals/${args.dealId}`)}
      ${para(args.oneLink
        ? "They can sign the agreement on the same link next. You'll get an email as soon as they do."
        : "This confirms interest, not a signed agreement — create the agreement next when you're ready to start.")}
    `,
  });
  return { subject, html };
}

export function agreementSignedByClientEmail(args: {
  firstName?: string;
  clientName: string;
  contractName: string;
  amountMinor: number;
  contractId: number;
  signerName: string;
  locale?: LocaleFields | null;
}): { subject: string; html: string } {
  const subject = `${args.clientName} signed your agreement`;
  // The signer's name is typed by whoever holds the link, so every value is escaped: a "name" with a link in it must
  // never become a working link inside a real DealInSec email (27 Nov 2026 audit).
  const signer = escHtml(args.signerName), client = escHtml(args.clientName), contract = escHtml(args.contractName);
  const html = layout({
    preview: `${signer} signed ${contract} online.`,
    bodyHtml: `
      ${heading("Agreement signed ✍️")}
      ${para(`<strong>${signer}</strong>, on behalf of <strong>${client}</strong>, signed your agreement online.`)}
      ${infoCard(
        infoRow("Agreement", contract) +
        infoRow("Signed by", signer) +
        infoRow("Value", money(args.amountMinor, args.locale)),
      )}
      ${button("View agreement", `${appUrl()}/contracts/${args.contractId}`)}
      ${para(`This is electronic acceptance with an audit record — who signed, when, and which signature was used — not ${
        args.locale?.country === "IN" ? "a Digital Signature Certificate" : "a certificate-based digital signature"
      }. You can generate the invoice next.`)}
    `,
  });
  return { subject, html };
}

export function contractSignedEmail(args: {
  firstName?: string;
  brandName: string;
  contractValueMinor: number;
  contractId: number;
  locale?: LocaleFields | null;
}): { subject: string; html: string } {
  const client = escHtml(args.brandName);
  const subject = `Agreement created — ${args.brandName}`;
  const html = layout({
    preview: `Your agreement with ${client} is ready to send for signature.`,
    bodyHtml: `
      ${heading("Agreement created ✍️")}
      ${para(`Your agreement with <strong>${client}</strong> has been created and signed by you. It's a draft until your client signs it.`)}
      ${infoCard(
        infoRow("Client", client) +
        infoRow("Contract value", money(args.contractValueMinor, args.locale)),
      )}
      ${button("View agreement", `${appUrl()}/contracts/${args.contractId}`)}
      ${para("Send it to your client for signature from the agreement page, or upload a copy they've signed. You can invoice once it's signed.")}
    `,
  });
  return { subject, html };
}

export function paymentReceivedEmail(args: {
  firstName?: string;
  brandName: string;
  amountMinor: number;
  invoiceNumber: string;
  locale?: LocaleFields | null;
}): { subject: string; html: string } {
  const received = money(args.amountMinor, args.locale);
  const subject = `You've been paid — ${received} from ${args.brandName} 💰`;
  const html = layout({
    preview: `${args.brandName} paid invoice ${args.invoiceNumber}.`,
    bodyHtml: `
      ${heading("You got paid! 💰")}
      ${para(`<strong>${args.brandName}</strong> has paid your invoice. Nice work${args.firstName ? ", " + args.firstName : ""}!`)}
      ${infoCard(
        infoRow("From", args.brandName) +
        infoRow("Invoice", args.invoiceNumber) +
        infoRow("Amount", received),
      )}
      ${button("View billing", `${appUrl()}/invoices`)}
    `,
  });
  return { subject, html };
}
