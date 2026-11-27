/**
 * Comparison and pillar pages — the commercial layer for a GLOBAL audience:
 *
 *   /freelance-business-management-software   the pillar
 *   /bonsai-alternatives                       "Bonsai alternatives"
 *   /bonsai-vs-dealinsec                       "bonsai pricing", "bonsai vs dealinsec"
 *
 * Rendered by the same renderer as the category pages (region "global"): no
 * rupee prices, no India framing, and structured data that advertises only the
 * free plan — a price nobody in the reader's country can pay is not an offer.
 *
 * HOW THESE PAGES STAY HONEST
 *  1. Every competitor price and feature below comes from that vendor's OWN
 *     pricing page, opened on `reviewedOn`. Aggregator sites disagree with each
 *     other and with the vendors (HoneyBook, Dubsado and Indy all differed), so
 *     none is used as a source. A vendor that has not been checked on the date
 *     printed must be removed, not left with stale numbers.
 *  2. Tables are generated from VENDORS / FEATURES, and the reviewed date is
 *     rendered next to every table from the same data, so the visible text and
 *     the data cannot drift (server/seo.test.ts asserts it).
 *  3. A feature cell only says what the vendor's pricing page lists. "—" means
 *     "not listed on the pricing page on the review date", which is not proof
 *     the product lacks it; the page says so.
 *  4. DealInSec's own column states its real limits: it does not track time,
 *     run a client portal, do accounting or collect card payments, and its paid
 *     plan can only be bought in India today.
 *
 * When you refresh prices: re-open each pricing URL, update the numbers, set a
 * new `reviewedOn`, and bump `updated` on the pages.
 */
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { DEAL_LINK_DESCRIPTION } from "@shared/deal-link-copy";
import type { Express } from "express";
import { esc } from "./tools/layout";
import { AUDIENCE_LINE, ONE_LINER, PRICING } from "@shared/product-facts";
import { renderCategoryPage, type CategoryPage } from "./category-pages";
import { ORGANIZATION_SAME_AS } from "./site-head";
import { GET_CLIENTS_SPECS } from "./tools/data/get-clients";
import { getClientsGuide } from "./tools/data/get-clients-slugs";
import { AGENCY_INCLUDED_SEATS, PRO_INCLUDED_SEATS } from "@shared/permissions";
import { OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";

export const REVIEWED_ON = "2026-09-26";

interface VendorPlan {
  name: string;
  /** As printed on the vendor's page, e.g. "$25/user/month". */
  monthly?: string;
  annual?: string;
  note?: string;
}

export interface Vendor {
  key: "bonsai" | "moxie" | "honeybook" | "dubsado" | "indy";
  name: string;
  pricingUrl: string;
  /** ISO date this vendor's own pricing page was last opened and read. */
  reviewedOn: string;
  trial: string;
  plans: VendorPlan[];
  /** What the pricing page itself says about billing. */
  billing: string;
}

export const VENDORS: Vendor[] = [
  {
    key: "bonsai",
    name: "Bonsai",
    pricingUrl: "https://www.hellobonsai.com/pricing",
    reviewedOn: REVIEWED_ON,
    trial: "7 days",
    billing: "Per user. The lower price applies when billed annually; Elite has a 3-user minimum.",
    plans: [
      { name: "Basic", monthly: "$15", annual: "$9" },
      { name: "Essentials", monthly: "$25", annual: "$19", note: "Adds invoices & payments, proposals & contracts, client portal, expense and income tracking" },
      { name: "Premium", monthly: "$39", annual: "$29" },
      { name: "Elite", monthly: "$59", annual: "$49", note: "3-user minimum" },
    ],
  },
  {
    key: "moxie",
    name: "Moxie",
    pricingUrl: "https://www.withmoxie.com/pricing",
    reviewedOn: REVIEWED_ON,
    trial: "14 days",
    billing: "Monthly or annual; the lower price applies when billed annually.",
    plans: [
      { name: "Starter", monthly: "$12", annual: "$10" },
      { name: "Pro", monthly: "$25", annual: "$20", note: "Adds a white-labelled client portal, workflow automation and integrations" },
      { name: "Teams", monthly: "$40", annual: "$32", note: "Up to five team members" },
    ],
  },
  {
    key: "honeybook",
    name: "HoneyBook",
    pricingUrl: "https://www.honeybook.com/pricing",
    reviewedOn: REVIEWED_ON,
    trial: "30 days, no card",
    billing: "Monthly or billed yearly; card payments carry processing fees listed on the page.",
    plans: [
      { name: "Starter", monthly: "$29", annual: "$29" },
      { name: "Essentials", monthly: "$59", annual: "$49", note: "Adds scheduler, automations and QuickBooks Online integration" },
      { name: "Premium", monthly: "$129", annual: "$109" },
    ],
  },
  {
    key: "dubsado",
    name: "Dubsado",
    pricingUrl: "https://www.dubsado.com/pricing",
    reviewedOn: REVIEWED_ON,
    trial: "21 days",
    billing: "Shown as annual prices; the monthly equivalents are the page's own.",
    plans: [
      { name: "Starter", annual: "$335/year", note: "About $27.92/month" },
      { name: "Premier", annual: "$525/year", note: "About $43.75/month; adds unlimited lead forms, advanced scheduling, automated workflows" },
    ],
  },
  {
    key: "indy",
    name: "Indy",
    pricingUrl: "https://weareindy.com/pricing",
    reviewedOn: REVIEWED_ON,
    trial: "7 days on Pro",
    billing: "A free plan, plus a Pro bundle shown at $12.50/month against $300 billed every two years.",
    plans: [
      { name: "Free", monthly: "$0", note: "3 proposals, contracts, invoices and clients per month" },
      { name: "Pro", monthly: "$12.50/month", annual: "$300 every 2 years", note: "Unlimited proposals, contracts, invoices and clients" },
    ],
  },
];

const vendor = (k: Vendor["key"]) => VENDORS.find((v) => v.key === k)!;

const reviewedNote = (vs: Vendor[]) =>
  `<p class="muted" style="font-size:14px;margin-top:10px">Prices read from ${vs
    .map((v) => `<a href="${esc(v.pricingUrl)}" rel="noopener noreferrer" target="_blank">${esc(v.name)}'s pricing page</a>`)
    .join(", ")} on <time datetime="${REVIEWED_ON}">26 September 2026</time>. Prices change — check the vendor before you buy.</p>`;

function pricingTable(vs: Vendor[]): string {
  const rows = vs
    .flatMap((v) =>
      v.plans.map(
        (p, i) =>
          `<tr>${i === 0 ? `<td rowspan="${v.plans.length}"><b>${esc(v.name)}</b><br><span class="muted" style="font-size:13px">Trial: ${esc(v.trial)}</span></td>` : ""}<td>${esc(p.name)}</td><td>${esc(p.monthly ?? "—")}</td><td>${esc(p.annual ?? "—")}</td><td>${esc(p.note ?? "")}</td></tr>`,
      ),
    )
    .join("");
  return `<div class="tbl-scroll"><table class="cmp">
    <tr><th>Tool</th><th>Plan</th><th>Monthly</th><th>Annual billing</th><th>Notes from the pricing page</th></tr>
    ${rows}
  </table></div>`;
}

/* ── Feature matrix ────────────────────────────────────────────────────── */

type Col = Vendor["key"] | "dealinsec";

interface FeatureRow {
  label: string;
  cells: Partial<Record<Col, string>>;
}

/** "—" = not listed on the vendor's pricing page on the review date. */
const FEATURES: FeatureRow[] = [
  { label: "Proposals / quotations", cells: { bonsai: "Proposals (Essentials)", moxie: "Proposals, quotes (Starter)", honeybook: "Proposals (Starter)", indy: "Proposals", dealinsec: "Quotations, with a client acceptance link (Free)" } },
  { label: "Contracts / e-signature", cells: { bonsai: "Contracts (Essentials)", moxie: "Contracts (Starter)", honeybook: "Contracts (Starter)", indy: "Contracts", dealinsec: CLIENT_FINDER_HIDDEN ? "Agreements signed online on the same link (free)" : "Agreements with a public signing link (Pro)" } },
  { label: "Invoicing", cells: { bonsai: "Invoices (Essentials)", moxie: "Invoicing (Starter)", honeybook: "Invoices (Starter)", indy: "Invoices", dealinsec: "Invoices from the agreement (free, every plan)" } },
  { label: "Collects payments online", cells: { bonsai: "Yes — invoices & payments", moxie: "Yes — invoicing & payments", honeybook: "Yes — card fees listed", indy: "—", dealinsec: "No — tracks payment status; your client pays you directly" } },
  { label: "Time tracking", cells: { bonsai: "Yes (Basic)", moxie: "Yes", honeybook: "—", indy: "Yes", dealinsec: "No" } },
  { label: "Client portal", cells: { bonsai: "Yes (Essentials)", moxie: "White-labelled portal (Pro)", honeybook: "Yes (Starter)", indy: "Branded portal (Pro)", dealinsec: "No — public links for a quotation and an agreement" } },
  { label: "Accounting / expenses", cells: { bonsai: "Expense & income tracking (Essentials)", moxie: "Basic accounting", honeybook: "QuickBooks Online integration (Essentials)", indy: "—", dealinsec: "No" } },
  { label: "Checks terms for scope risk before you send", cells: { bonsai: "—", moxie: "—", honeybook: "—", indy: "—", dealinsec: "Yes — Protection Check" } },
];

function featureTable(cols: Col[]): string {
  const head = cols.map((c) => `<th>${c === "dealinsec" ? "DealInSec" : esc(vendor(c as Vendor["key"]).name)}</th>`).join("");
  const rows = FEATURES.map(
    (f) => `<tr><td><b>${esc(f.label)}</b></td>${cols.map((c) => `<td>${esc(f.cells[c] ?? "—")}</td>`).join("")}</tr>`,
  ).join("");
  return `<div class="tbl-scroll"><table class="cmp">
    <tr><th></th>${head}</tr>
    ${rows}
  </table></div>
  <p class="muted" style="font-size:14px;margin-top:10px">"—" means the feature is not listed on that vendor's pricing page on the review date. It does not prove the product lacks it — check the vendor.</p>`;
}

const AVAILABILITY = CLIENT_FINDER_HIDDEN ? `<div class="callout honest"><b>What DealInSec costs</b><p>Free, no card needed, in every country. Your client pays you directly; DealInSec takes no cut.</p></div>` : `<div class="callout honest"><b>Where DealInSec's paid plans are available</b><p>The free plan — deals, quotations, agreements, invoices and payment tracking, with no monthly cap — is open in every country, with no card. Paid plans can currently be bought in India only (Starter ₹${PRICING.starterMonthlyInr} a month, Pro ₹${PRICING.proMonthlyInr} a month, Agency ₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")} a month); we can't yet take payments from other countries, and we'll say so here as soon as that changes.</p></div>`;

const METHODOLOGY = (vs: Vendor[]) => `<section><div class="wrap">
  <h2>How this comparison was made</h2>
  <p class="sec-sub">Each competitor's prices and features were read from that vendor's own pricing page on <time datetime="${REVIEWED_ON}">26 September 2026</time> (${vs.map((v) => esc(v.name)).join(", ")}). Aggregator and review sites were not used as sources, because they disagree with each other and with the vendors. Feature cells contain only what the vendor's pricing page lists. DealInSec's column describes what the product does today, including what it does not do. We make DealInSec, so read this with that in mind and verify anything that matters to you on the vendors' own sites. More on <a href="/about">how we write our guides</a>.</p>
</div></section>`;

/* ── Pages ─────────────────────────────────────────────────────────────── */

const HERO_IMAGE = { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A laptop on a desk showing a dashboard of charts and figures", w: 1600, h: 1140 };

export const COMPARISON_PAGES: CategoryPage[] = [
  /* ── The pillar ───────────────────────────────────────────────────────── */
  {
    path: "/freelance-business-management-software",
    region: "global",
    updated: REVIEWED_ON,
    ogImage: HERO_IMAGE,
    metaTitle: "Freelance Business Management Software: Deal to Paid",
    description:
      "What freelance business management software should do — quotes, agreements, invoices and payment tracking on one record per client — and where DealInSec fits, and where it doesn't.",
    h1: "Freelance business management software, built around the client deal",
    sub: "Freelancers don't need an enterprise CRM. They need every client deal — quotation, agreement, invoice, payment — on one record that stays consistent. Here is what to look for, and where DealInSec fits.",
    chips: ["Quote → agreement → invoice → payment", "50 currencies", "Free plan in every country", "No card needed"],
    shortLabel: "Freelance Business Management",
    sections: `
<section><div class="wrap">
  <h2>What freelance business management software is — and isn't</h2>
  <p class="sec-sub">The phrase covers three different kinds of product. Knowing which one you need saves months of trial and error.</p>
  <div class="feat">
    <div class="ft"><b>Deal-to-paid tools</b><p>Run each client engagement: the quotation, the signed scope, the invoices and who has paid. This is where DealInSec sits.</p></div>
    <div class="ft"><b>All-in-one suites</b><p>Add time tracking, project tasks, a client portal, expenses and sometimes accounting. Bonsai, Moxie and HoneyBook are examples; see the <a href="/bonsai-alternatives">comparison</a>.</p></div>
    <div class="ft"><b>Freelancer CRM</b><p>Manage leads, contacts and a sales pipeline before a deal exists. DealInSec is not a CRM: it starts when a deal does.</p></div>
    <div class="ft"><b>Accounting software</b><p>Books, taxes and reconciliation. Separate again — DealInSec records what you billed and what is paid, and does not replace an accountant or bookkeeping tool.</p></div>
  </div>
</div></section>
<section><div class="wrap">
  <h2>What to check before you choose</h2>
  <ul>
    <li><b>Do the documents agree with each other?</b> A quotation that turns into an agreement that turns into an invoice — with the same figures — removes the retyping where mistakes happen.</li>
    <li><b>Can the client accept and sign without an account?</b> Anything that makes your client register will slow a yes down.</li>
    <li><b>Does it protect the scope?</b> Missing revision limits, no advance and vague deliverables are where freelancers lose money. Look for a check before you send.</li>
    <li><b>Does it show what you are owed?</b> Overdue and due-this-week, at a glance, so chasing is a habit and not a memory test.</li>
    <li><b>Does it work in your currency and country?</b> Tax fields, invoice numbering and date formats differ. So does what the software can charge you — see availability below.</li>
    <li><b>What does it not do?</b> If you need time tracking, a client portal or expense tracking, say so up front.</li>
  </ul>
</div></section>
<section><div class="wrap">
  <h2>Start with the free tools</h2>
  <p class="sec-sub">You can run a real deal today without an account. Each tool works in any country and runs in your browser.</p>
  <div class="feat">
    <div class="ft"><b><a href="/tools/quotation-maker">Quotation maker</a></b><p>Itemised quote with terms, in your currency, as a PDF.</p></div>
    <div class="ft"><b><a href="/tools/service-agreement-template">Freelance agreement template</a></b><p>Scope, fees, revisions, cancellation and signatures.</p></div>
    <div class="ft"><b><a href="/tools/bill-generator">Invoice generator</a></b><p>A clean invoice with optional tax and a paid/due stamp.</p></div>
    <div class="ft"><b><a href="/tools/payment-reminder-email-generator">Payment reminder email generator</a></b><p>A polite reminder, friendly to final notice, from your invoice details.</p></div>
  </div>
</div></section>
<section><div class="wrap">
  <h2>How DealInSec fits — and where it doesn't</h2>
  <div class="feat">
    <div class="ft"><b>What it does</b><p>Deals, quotations with a client acceptance link, agreements with a public signing link, invoices drawn from the agreement, payment tracking, a Protection Check on your terms, and AI-drafted follow-ups you review and send yourself.</p></div>
    <div class="ft"><b>What it doesn't do</b><p>Track time, run a client portal, do accounting or expenses, schedule meetings, send reminders automatically or collect card payments — your client pays you directly and you mark the invoice paid.</p></div>
    <div class="ft"><b>Who it suits</b><p>Freelancers and solo service providers whose income comes from scoped client deals — a website, a brand, a batch of articles, an edit — and who want the scope signed and the payment followed up.</p></div>
    <div class="ft"><b>Who should look elsewhere</b><p>Anyone who needs hourly time tracking, a full client portal or built-in accounting. The <a href="/bonsai-alternatives">alternatives page</a> compares five options with prices read from their own sites.</p></div>
  </div>
  ${AVAILABILITY}
</div></section>
<section><div class="wrap">
  <h2>Finding clients, by service</h2>
  <p class="sec-sub">Who pays well, where to find them and the signs they need you, written for each kind of work: ${GET_CLIENTS_SPECS.map((s) => getClientsGuide(s.slug)!).map((g) => `<a href="/blog/${g.slug}">${esc(g.label.replace(/^How to get clients as an? /, ""))}</a>`).join(" · ")}. Each links to cold email templates for the same service.</p>
</div></section>
<section><div class="wrap">
  <h2>Guides by stage</h2>
  <p class="sec-sub">Free guides for each step of a client deal. None of them needs an account.</p>
  <div class="feat">
    <div class="ft"><b>Before the work: the deal and the quote</b><p>Decide between a <a href="/blog/quotation-vs-proposal">quotation and a proposal</a>, then follow <a href="/blog/how-to-manage-a-deal-from-quotation-to-invoice">one deal from quotation to invoice</a> so nothing gets dropped. For the category itself, see <a href="/blog/what-is-deal-management-software">what deal management software is</a>.</p></div>
    <div class="ft"><b>Protecting the scope</b><p>Put the <a href="/blog/freelance-contract-terms">contract clauses that protect you</a> in writing, set <a href="/blog/revision-limits">revision limits</a>, and know what to say when <a href="/blog/scope-creep">scope creep</a> starts.</p></div>
    <div class="ft"><b>Invoicing and terms</b><p>Agree <a href="/blog/freelance-payment-terms">payment terms</a>, including what Net 30 means, before you start, then <a href="/blog/freelance-invoice-guide">invoice each stage</a> against the agreement.</p></div>
    <div class="ft"><b>Getting paid</b><p>Start with a polite <a href="/blog/payment-reminder-email">payment reminder email</a>, then an <a href="/blog/overdue-invoice-email">overdue invoice email</a>, then the <a href="/blog/how-to-follow-up-on-unpaid-invoice">unpaid-invoice follow-up sequence</a>. More wording is in the <a href="/blog/reminder-email-templates">reminder email templates</a>.</p></div>
  </div>
</div></section>
<section><div class="wrap">
  <h2>Go deeper</h2>
  <p class="sec-sub">See how it handles each step: <a href="/quotation-software">quotation software</a>, <a href="/contract-management">contract management</a>, <a href="/e-signature">e-signature</a> and <a href="/invoice-management">invoice management</a> (these pages are written for India). Comparing tools? Start with <a href="/bonsai-vs-dealinsec">Bonsai vs DealInSec</a>. Chasing money? Read the <a href="/blog/payment-reminder-email">payment reminder email templates</a>. Working from India? <a href="/refrens-alternative">Refrens</a> and <a href="/vyapar-alternative">Vyapar</a> comparisons are there too.</p>
</div></section>`,
    faq: [
      {
        q: "What is freelance business management software?",
        a: "Software that runs the business side of freelancing: winning and scoping deals, sending quotations or proposals, agreeing terms, invoicing and following up on payment. Some products add time tracking, project management, a client portal and accounting. DealInSec focuses on the deal from quotation to payment.",
      },
      {
        q: "Is DealInSec a freelancer CRM?",
        a: "No. It does not manage leads, contacts or a sales pipeline. It starts when a deal starts and keeps the quotation, agreement, invoice and payment status together for each client.",
      },
      {
        q: "Does DealInSec have time tracking, a client portal or accounting?",
        a: "No. It does not track time, run a client portal or do accounting and expenses. Clients receive public links to accept a quotation and sign an agreement, but there is no client login area.",
      },
      {
        q: "Can I use DealInSec for free?",
        a: CLIENT_FINDER_HIDDEN ? "Yes. It is free, with no card, in every country: deals, quotations, agreements signed online, invoices, and the client's advance paid straight to you." : "Yes. The free plan covers the whole deal-to-invoice flow — deals, quotations, agreements, invoices and payment tracking — with no monthly cap, no card, in every country. Pro buys more AI client research, and can currently be bought in India only.",
      },
      {
        q: "Does DealInSec collect payments from my clients?",
        a: "No. It tracks payment status. Your client pays you directly, by bank transfer or however you already get paid, and you mark the invoice paid.",
      },
    ],
  },

  /* ── Bonsai alternatives ──────────────────────────────────────────────── */
  {
    path: "/bonsai-alternatives",
    region: "global",
    updated: REVIEWED_ON,
    ogImage: HERO_IMAGE,
    metaTitle: "Bonsai Alternatives for Freelancers: Pricing Compared",
    description:
      "Bonsai alternatives for freelancers — Moxie, HoneyBook, Dubsado, Indy and DealInSec — with prices read from each vendor's own page (reviewed 26 Sep 2026) and honest trade-offs.",
    h1: "Bonsai alternatives for freelancers: features, pricing and workflow",
    sub: "Bonsai is a capable all-in-one suite. If its per-user pricing, its feature spread or its workflow isn't the right fit, here are five ways to run your client work — compared from each vendor's own pricing page.",
    chips: ["Prices from vendors' own pages", "Reviewed 26 Sep 2026", "Honest trade-offs", "No 'best' claims"],
    shortLabel: "Bonsai Alternatives",
    sections: `
<section><div class="wrap">
  <h2>Why freelancers look for a Bonsai alternative</h2>
  <p class="sec-sub">Common reasons, in the order people mention them: the price per user, needing only part of the suite (proposals, contracts and invoices, without the rest), wanting a free tier, or preferring a different workflow. None of that makes Bonsai a bad product — it is a broad one, and breadth is not what everyone wants.</p>
</div></section>
<section><div class="wrap">
  <h2>Bonsai's pricing, for reference</h2>
  ${pricingTable([vendor("bonsai")])}
  ${reviewedNote([vendor("bonsai")])}
  <p style="margin-top:12px">Invoicing, contracts and proposals start on the Essentials plan, so the entry price for those is the Essentials price, per user. Time tracking and task management are on every plan.</p>
</div></section>
<section><div class="wrap">
  <h2>The alternatives, side by side</h2>
  <div class="feat">
    <div class="ft"><b>Moxie</b><p><i>Best for:</i> an all-in-one that includes time tracking, basic accounting and invoicing at a lower entry price. <i>Pricing:</i> Starter $12/month ($10 billed annually), Pro $25, Teams $40. <i>Trade-off:</i> the white-labelled client portal and workflow automation sit on the Pro plan.</p></div>
    <div class="ft"><b>HoneyBook</b><p><i>Best for:</i> client-services businesses that want proposals, contracts, invoices and lead forms in one place. <i>Pricing:</i> Starter $29/month, Essentials $59 ($49 billed yearly), Premium $129 ($109). <i>Trade-off:</i> card payments carry processing fees, and automation and scheduling start on Essentials.</p></div>
    <div class="ft"><b>Dubsado</b><p><i>Best for:</i> service businesses that lean on forms, client portals and workflows. <i>Pricing:</i> Starter $335/year, Premier $525/year. <i>Trade-off:</i> shown as annual prices, and unlimited lead forms, advanced scheduling and workflows are on Premier.</p></div>
    <div class="ft"><b>Indy</b><p><i>Best for:</i> solo freelancers who want a free tier to start. <i>Pricing:</i> Free (3 proposals, contracts, invoices and clients a month); Pro shown at $12.50/month against $300 billed every two years. <i>Trade-off:</i> the free plan is capped at three of each per month.</p></div>
    <div class="ft"><b>DealInSec</b><p><i>Best for:</i> freelancers whose income comes from scoped client deals and who want the quotation, the signed agreement, the invoice and the follow-up on one record, with a check on the terms before sending. <i>Pricing:</i> ${CLIENT_FINDER_HIDDEN ? "free (the whole deal-to-invoice flow, with the client's advance paid straight to you by UPI)." : "free plan (the whole deal-to-invoice flow, no monthly cap); Pro at ₹999/month for more AI client research, bought in India only today."} <i>Trade-off:</i> no time tracking, client portal, accounting or online payment collection.</p></div>
  </div>
  ${AVAILABILITY}
</div></section>
<section><div class="wrap">
  <h2>Prices in one table</h2>
  ${pricingTable([vendor("moxie"), vendor("honeybook"), vendor("dubsado"), vendor("indy")])}
  ${reviewedNote([vendor("moxie"), vendor("honeybook"), vendor("dubsado"), vendor("indy")])}
</div></section>
<section><div class="wrap">
  <h2>What each one lists, feature by feature</h2>
  ${featureTable(["bonsai", "moxie", "honeybook", "indy", "dealinsec"])}
  <p class="muted" style="font-size:14px">Dubsado is left out of this table because its pricing page lists features by plan in a different shape; see its pricing page above.</p>
</div></section>
<section><div class="wrap">
  <h2>How to choose</h2>
  <ul>
    <li><b>You track hours or bill by the hour:</b> pick a suite with time tracking (Bonsai, Moxie or Indy). DealInSec doesn't have it.</li>
    <li><b>You want clients to log in and see everything:</b> choose one with a client portal.</li>
    <li><b>You mostly sell scoped projects and lose money to scope creep or late payment:</b> the deal-to-paid workflow and the pre-send check are the point of DealInSec.</li>
    <li><b>You want to start free:</b> Indy's free plan covers three of each document a month; DealInSec's free plan covers deals, quotations, agreements and invoices with no monthly cap.</li>
    <li><b>You need to take card payments through the tool:</b> Bonsai, Moxie and HoneyBook list it; DealInSec doesn't.</li>
  </ul>
  <p>For the head-to-head with the most-searched option, see <a href="/bonsai-vs-dealinsec">Bonsai vs DealInSec</a>; for the wider picture, <a href="/freelance-business-management-software">freelance business management software</a>.</p>
</div></section>
${METHODOLOGY(VENDORS)}`,
    faq: [
      {
        q: "What is the best alternative to Bonsai?",
        a: CLIENT_FINDER_HIDDEN
          ? "It depends on what you need. Moxie is the closest all-in-one at a lower entry price, HoneyBook suits client-services businesses that want lead forms and scheduling, Indy has a free tier, and DealInSec suits freelancers and small businesses in India who want the advance before they start: one link where the client accepts the quote, signs and pays the advance by UPI straight to them, free. This page compares them without ranking them."
          : "It depends on what you need. Moxie is the closest all-in-one at a lower entry price, HoneyBook suits client-services businesses that want lead forms and scheduling, Indy has a free tier, and DealInSec suits freelancers who need new clients as well as the paperwork: it researches companies to contact, then keeps each won deal on one record. This page compares them without ranking them.",
      },
      {
        q: "Is there a free alternative to Bonsai?",
        a: "Indy lists a free plan with three proposals, contracts, invoices and clients a month, and DealInSec's free plan covers deals, quotations, agreements and invoices with no monthly cap. Bonsai offers a 7-day free trial rather than a free plan.",
      },
      {
        q: "How much does Bonsai cost?",
        a: "On Bonsai's own pricing page on 26 September 2026: Basic $15, Essentials $25, Premium $39 and Elite $59 per user per month, or $9, $19, $29 and $49 per user per month when billed annually. Invoicing, proposals and contracts start on Essentials. Check the page before you buy, as prices change.",
      },
      {
        q: CLIENT_FINDER_HIDDEN ? "Can I use DealInSec outside India?" : "Can I use DealInSec's paid plan outside India?",
        a: CLIENT_FINDER_HIDDEN ? "Yes. DealInSec is free in every country. Outside India your client pays the advance through your own payment link (for example PayPal, Wise or Stripe), straight to you." : "Not yet. The free plan is open in every country, but paid plans can currently be bought in India only. We can't yet take payments from other countries.",
      },
      {
        q: "Why do other comparison sites show different prices?",
        a: "Vendors change plans and prices, and third-party sites often lag or mix monthly and annual figures. The prices here were read from each vendor's own pricing page on the date shown, and that date is printed next to every table.",
      },
    ],
  },

  /* ── Bonsai vs DealInSec ──────────────────────────────────────────────── */
  {
    path: "/bonsai-vs-dealinsec",
    region: "global",
    updated: REVIEWED_ON,
    ogImage: HERO_IMAGE,
    metaTitle: "Bonsai vs DealInSec: Pricing & Features Compared",
    description:
      "Bonsai vs DealInSec, honestly: Bonsai's current pricing (reviewed 26 Sep 2026), what each includes, what DealInSec doesn't do, and who each is for.",
    h1: "Bonsai vs DealInSec: an honest comparison for freelancers",
    sub: "Bonsai is a broad freelance suite priced per user. DealInSec finds you clients first, with research and a first message you send yourself, then runs each won deal from quotation to payment at no cost. They overlap on proposals, contracts and invoices, and differ on almost everything else.",
    chips: ["Bonsai pricing, read from its own page", "What DealInSec doesn't do", "Reviewed 26 Sep 2026", "No 'best' claims"],
    shortLabel: "Bonsai vs DealInSec",
    sections: `
<section><div class="wrap">
  <h2>The short answer</h2>
  <div class="callout honest"><b>Choose Bonsai if…</b><p>you want an all-in-one suite: time tracking, tasks, a client portal, expense tracking and payments collected in the tool, with integrations. Its plans are priced per user.</p></div>
  <div class="callout honest"><b>Choose DealInSec if…</b><p>your income comes from scoped client deals and you want the quotation, the signed agreement, the invoice and the payment follow-up on one record — with a check on your terms before you send. It has no time tracking, client portal or accounting, and it doesn't collect payments for you.</p></div>
</div></section>
<section><div class="wrap">
  <h2>Pricing side by side</h2>
  ${pricingTable([vendor("bonsai")])}
  <div class="tbl-scroll"><table class="cmp">
    <tr><th>Tool</th><th>Plan</th><th>Price</th><th>What you get</th></tr>
    <tr><td rowspan="${CLIENT_FINDER_HIDDEN ? 1 : 4}"><b>DealInSec</b><br><span class="muted" style="font-size:13px">Free plan, no card, in every country</span></td><td>Free</td><td>$0 / ₹0</td><td>${CLIENT_FINDER_HIDDEN ? "One link per deal: quotation, signed agreement, advance paid straight to you by UPI, and invoices, in every country" : "Deals, quotations, agreements, invoices and payment tracking, uncapped, in every country"}</td></tr>
    ${CLIENT_FINDER_HIDDEN ? "" : `<tr><td>Starter</td><td>₹${PRICING.starterMonthlyInr}/month (India only)</td><td>Up to ${OB.starter.monthlyProspects} researched client leads and ${OB.starter.monthlyDrafts} AI outreach drafts every ${OUTBOUND_WINDOW_DAYS} days, for one person</td></tr>
    <tr><td>Pro</td><td>₹${PRICING.proMonthlyInr}/month (India only)</td><td>Up to ${OB.pro.monthlyProspects} researched client leads and ${OB.pro.monthlyDrafts} AI outreach drafts every ${OUTBOUND_WINDOW_DAYS} days and up to ${PRO_INCLUDED_SEATS} team members; deals, agreements with a signing link, invoices and payment tracking are free on every plan</td></tr>
    <tr><td>Agency</td><td>₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")}/month (India only)</td><td>Up to ${OB.agency.monthlyProspects} researched client leads and ${OB.agency.monthlyDrafts} AI outreach drafts every ${OUTBOUND_WINDOW_DAYS} days and up to ${AGENCY_INCLUDED_SEATS} team members</td></tr>`}
  </table></div>
  ${reviewedNote([vendor("bonsai")])}
  ${AVAILABILITY}
  <p style="margin-top:12px">To compare like with like: Bonsai's invoicing, proposals and contracts start on Essentials ($25 per user per month, $19 billed annually). ${CLIENT_FINDER_HIDDEN ? "DealInSec's quotation, agreement and invoice are free." : "DealInSec's equivalent is Pro, with a per-account price rather than per user."}</p>
</div></section>
<section><div class="wrap">
  <h2>Feature by feature</h2>
  ${featureTable(["bonsai", "dealinsec"])}
</div></section>
<section><div class="wrap">
  <h2>What Bonsai has that DealInSec doesn't</h2>
  <ul>
    <li>Time tracking and task management on every plan.</li>
    <li>A client portal (Essentials and above).</li>
    <li>Collecting payments through invoices, in the tool.</li>
    <li>Expense and income tracking, scheduling and forms.</li>
    <li>Integrations such as QuickBooks, Xero, Zapier and Calendly on higher plans, and native mobile apps.</li>
  </ul>
  <p>If two or three of those matter to you, Bonsai is the better fit and DealInSec isn't a substitute.</p>
</div></section>
<section><div class="wrap">
  <h2>What DealInSec does differently</h2>
  <div class="feat">
    <div class="ft"><b>One thread per client</b><p>The quotation becomes the agreement and the agreement becomes the invoice, and DealInSec won't let you invoice more than the agreement is worth. Nothing is retyped.</p></div>
    <div class="ft"><b>Protection Check</b><p>Reads your terms before you send and flags risky wording — unlimited revisions, no advance, no payment deadline — and suggests lines to add. Nothing is added unless you approve it.</p></div>
    <div class="ft"><b>Links clients can use without an account</b><p>A quotation link the client can accept, and an agreement link they sign by drawing or typing a signature. The agreement records who signed, when and with which signature — electronic acceptance with an audit record, not a certified e-signature.</p></div>
    <div class="ft"><b>Follow-up you review and send</b><p>Copilot drafts a payment reminder from the real invoice — number, amount, due date, days overdue. It only drafts. You send it, and nothing is sent automatically.</p></div>
  </div>
</div></section>
<section><div class="wrap">
  <h2>Who each is for</h2>
  <div class="tbl-scroll"><table class="cmp">
    <tr><th></th><th>Bonsai</th><th>DealInSec</th></tr>
    <tr><td><b>Built around</b></td><td>The whole freelance business: projects, time, clients, money</td><td>Finding clients, then each won deal from quotation to payment</td></tr>
    <tr><td><b>Pricing model</b></td><td>Per user, four plans</td><td>${CLIENT_FINDER_HIDDEN ? "Free, no card" : `Free plan, then Starter (₹${PRICING.starterMonthlyInr}), Pro (₹${PRICING.proMonthlyInr}) and Agency (₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")}), bought in India only today`}</td></tr>
    <tr><td><b>Strongest when</b></td><td>You want one suite for delivery and admin</td><td>You want scoped deals signed, invoiced and followed up</td></tr>
    <tr><td><b>Weakest when</b></td><td>You only need quotes, contracts and invoices</td><td>You need time tracking, a portal or accounting</td></tr>
  </table></div>
</div></section>
${METHODOLOGY([vendor("bonsai")])}`,
    faq: [
      {
        q: "How much does Bonsai cost?",
        a: "On Bonsai's own pricing page on 26 September 2026: Basic $15, Essentials $25, Premium $39 and Elite $59 per user per month, or $9, $19, $29 and $49 per user per month billed annually. Invoicing, proposals and contracts start on Essentials. Prices change, so check the page.",
      },
      {
        q: "Is DealInSec a Bonsai alternative?",
        a: "For part of it. They overlap on quotations or proposals, agreements and invoices. DealInSec has no time tracking, client portal, accounting or online payment collection, so it suits freelancers who mainly need to run scoped client deals rather than a full suite.",
      },
      {
        q: "Does DealInSec have time tracking?",
        a: "No. DealInSec does not track time, so it is not a fit if you bill by the hour and need timesheets.",
      },
      {
        q: "Does DealInSec collect payments like Bonsai?",
        a: "No. DealInSec tracks payment status. Your client pays you directly and you mark the invoice paid, so it never handles your client's money.",
      },
      {
        q: CLIENT_FINDER_HIDDEN ? "Can I use DealInSec outside India?" : "Can I use DealInSec's paid plan outside India?",
        a: CLIENT_FINDER_HIDDEN ? "Yes. DealInSec is free in every country. Outside India your client pays the advance through your own payment link (for example PayPal, Wise or Stripe), straight to you." : "Not yet. The free plan is open in every country, but paid plans can currently be bought in India only (₹999/month).",
      },
    ],
  },
  /* ── About — the entity page ──────────────────────────────────────────── */
  {
    path: "/about",
    region: "global",
    updated: REVIEWED_ON,
    metaTitle: "About DealInSec: Who Makes It and How We Write",
    description:
      CLIENT_FINDER_HIDDEN ? "About DealInSec: one link that turns a client's yes into a signed agreement and a paid advance, for freelancers and small businesses in India. Who makes it, what it does and doesn't do, and how our guides are written." : "About DealInSec: a simple business workspace for freelancers, consultants and small service agencies, with Client Radar and two AI helpers. Who makes it, what it does and doesn't do, where paid plans are available, and how our guides are written.",
    h1: "About DealInSec",
    sub: CLIENT_FINDER_HIDDEN ? `${DEAL_LINK_DESCRIPTION} Built and run by an independent founder.` : `${ONE_LINER} It helps freelancers, consultants and small agencies find clients, win deals and get paid — built and run by an independent founder.`,
    chips: CLIENT_FINDER_HIDDEN ? ["Independent founder", "For freelancers and small businesses in India", "Quote, sign and advance in one link", "Money straight to you", "Free, no card"] : ["Independent founder", "Freelancers and small agencies", "Client Radar and two AI helpers", "50 currencies", "Free plan, no card"],
    shortLabel: "About DealInSec",
    extraJsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: "About DealInSec",
        url: "https://www.dealinsec.com/about",
        about: { "@id": "https://www.dealinsec.com/#organization" },
      },
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": "https://www.dealinsec.com/#organization",
        name: "DealInSec",
        url: "https://www.dealinsec.com/",
        logo: "https://www.dealinsec.com/apple-touch-icon.png",
        email: "support@dealinsec.com",
        description: ONE_LINER,
        sameAs: [...ORGANIZATION_SAME_AS],
        founder: { "@type": "Person", name: "Avisekh Gurung" },
        address: { "@type": "PostalAddress", addressLocality: "Darjeeling", addressRegion: "West Bengal", addressCountry: "IN" },
      },
    ],
    sections: `
<section><div class="wrap">
  <h2>What DealInSec is</h2>
  <p class="sec-sub">${CLIENT_FINDER_HIDDEN ? `${DEAL_LINK_DESCRIPTION} Each deal carries one connected record:` : `${ONE_LINER} It is built for ${AUDIENCE_LINE}. Client Radar researches real prospects and shows the evidence for each; you approve the outreach and send it yourself; and each won deal carries one connected record:`} a quotation the client can accept online, an agreement they can sign online, invoices drawn from that agreement, and a clear view of what is paid, pending and overdue. Freelancers use it the same way. It works in 50 currencies, with the tax field, invoice numbering and date format of the country you work from.</p>
</div></section>
<section><div class="wrap">
  <h2>Who makes it</h2>
  <p class="sec-sub">DealInSec is a sole proprietorship of Avisekh Gurung, an independent founder based in Darjeeling, India. It is not backed by investors or run by a large team; the same person who builds the product answers support email. The legal details are in the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</p>
</div></section>
<section><div class="wrap">
  <h2>What it does — and what it doesn't</h2>
  <div class="feat">
    <div class="ft"><b>What it does</b><p>Client Radar prospect research with sources and dates; two AI helpers (Nibo finds and researches clients, Mika writes the first message) who ask before using one of your searches; a leads pipeline with follow-up tasks and a do-not-contact list; AI-drafted first messages you approve and send from your own email; deals and quotations with a client acceptance link; agreements with a public signing link, recording who signed, when and with which signature; invoices drawn from the agreement; payment tracking; a Protection Check that flags risky or missing terms before you send; and AI-drafted payment reminders that you review and send yourself.</p></div>
    <div class="ft"><b>What it doesn't</b><p>It is not a marketplace, an email marketing platform or an autonomous sales agent: it never contacts prospects or clients on your behalf, and it doesn't send emails, follow-ups or reminders automatically. It does not track time, run a client portal, do accounting or expenses, schedule meetings or collect payments. Your client pays you directly and you mark the invoice paid. Online signing is electronic acceptance with an audit record, not a certified digital signature, and nothing it produces is legal advice.</p></div>
  </div>
</div></section>
<section><div class="wrap">
  <h2>Where it is available</h2>
  <p class="sec-sub">${CLIENT_FINDER_HIDDEN
    ? `DealInSec is free, with no card, in every country: the quote, the agreement signed online, the advance paid straight to you and the invoices. There are no paid plans right now, and DealInSec takes no cut of what your client pays you. The <a href="/tools">free tools</a> need no account and don't store what you type on our servers.`
    : `The free plan (deals, quotations, agreements, invoices and payment tracking, with no monthly cap) is open in every country, with no card. The paid plans, from ₹${PRICING.starterMonthlyInr} a month, can currently be bought in India only. We can't yet take payments from other countries, and we will say so on this page when that changes. The <a href="/tools">free tools</a> need no account and don't store what you type on our servers.`}</p>
</div></section>
<section><div class="wrap">
  <h2>How we write our guides</h2>
  <ul>
    <li><b>No invented numbers.</b> We do not publish statistics, customer counts or testimonials we cannot show. When we cite a figure, we say where it comes from.</li>
    <li><b>Competitor facts from the source.</b> Prices and features on our <a href="/bonsai-alternatives">comparison pages</a> are read from each vendor's own pricing page, and the review date is printed next to every table.</li>
    <li><b>Law and tax, hedged.</b> Rules on contracts, interest and tax differ by country. Our guides say when something depends on your country or contract, and they are general information, not legal or tax advice.</li>
    <li><b>We make DealInSec.</b> Where a guide mentions our product, read it with that in mind; we state what DealInSec doesn't do as plainly as what it does.</li>
    <li><b>Dated and updated.</b> Each guide shows when it was published and, after a substantive change, when it was updated.</li>
  </ul>
</div></section>
<section><div class="wrap">
  <h2>Contact</h2>
  <p class="sec-sub">Email <a href="mailto:support@dealinsec.com">support@dealinsec.com</a> for support, corrections to a guide or comparison, or anything else.</p>
</div></section>`,
    faq: [
      {
        q: "Who owns DealInSec?",
        a: "DealInSec is a sole proprietorship of Avisekh Gurung, an independent founder based in Darjeeling, India.",
      },
      {
        q: "Can I use DealInSec outside India?",
        a: CLIENT_FINDER_HIDDEN
          ? "Yes. It is free in every country, and documents follow your currency and country. Outside India your client pays the advance through your own payment link (for example PayPal, Wise or Stripe), straight to you."
          : "Yes. The free plan is open in every country, and documents follow your currency and country. The paid Pro plan can currently be bought in India only.",
      },
      {
        q: "Does DealInSec handle my clients' payments?",
        a: "No. It tracks payment status. Your client pays you directly, and you mark the invoice paid.",
      },
      {
        q: "Is DealInSec a freelance marketplace?",
        a: CLIENT_FINDER_HIDDEN
          ? "No. It does not hand you projects or take a cut. When a client says yes, you send them one link: they accept your quote, sign and pay the advance by UPI straight to you, and the invoice is made for you."
          : "No. It researches companies for you to contact; it does not hand you projects or take a cut. When you win the work, it turns the client's request into clear terms, a quotation, an agreement and an invoice.",
      },
      {
        q: "How do I report a mistake in a guide or comparison?",
        a: "Email support@dealinsec.com with the page and the correction. Comparison prices are re-read from vendors' own pages and the review date is updated when they change.",
      },
    ],
  },

];

/** Paths for the sitemap, each with the date the page was last reviewed. */
export function comparisonSitemapPaths(): { loc: string; lastmod?: string }[] {
  return COMPARISON_PAGES.map((p) => ({ loc: p.path, lastmod: p.updated }));
}

export function registerComparisonPages(app: Express) {
  // /about is not part of "the rest of the thread" on comparison pages.
  const siblings = COMPARISON_PAGES.filter((p) => p.path !== "/about");
  for (const p of COMPARISON_PAGES) {
    app.get(p.path, (_req, res) => res.type("html").send(renderCategoryPage(p, siblings)));
  }
}
