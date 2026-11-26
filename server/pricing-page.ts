/**
 * /pricing for people who are not signed in: a server-rendered page with the four plans, so a search for
 * "DealInSec pricing" lands on a real page (SEO audit, 21 Nov 2026: /pricing was an empty, noindexed app shell).
 *
 * The same address stays the app's own pricing page for a signed-in person (client/src/pages/pricing.tsx, where
 * plans are bought): this route steps aside for them and the app answers. Every number comes from the constants the
 * server enforces, and the FAQ is the homepage's own wording (shared/landing-faqs.ts), so nothing here can drift.
 */
import type { Express } from "express";
import { PAGES, renderCategoryPage, type CategoryPage } from "./category-pages";
import { esc } from "./tools/layout";
import { EXTRA_SEAT_PRICE_INR, PRICING } from "@shared/product-facts";
import { AGENCY_INCLUDED_SEATS, PRO_INCLUDED_SEATS, STARTER_INCLUDED_SEATS } from "@shared/permissions";
import { FREE_SAVED_LEADS, OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS, STARTER_SAVED_LEADS } from "@shared/outbound-plans";
import { LEAGUE_ALLOWANCE_DEFAULTS as LG } from "@shared/ai-league";
import { FREE_EXPORT_ROWS } from "@shared/prospect-workspace";
import { LANDING_FAQS } from "@shared/landing-faqs";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const PLAN_FAQ = ["What is included in the free plan?", "What do Starter, Pro and Agency unlock?", "What happens when I reach my AI search limit?", "What are top-up packs?", "How do billing and cancellation work?", "Is the deal-to-invoice flow really free?"];

const row = (label: string, free: string | number, starter: string | number, pro: string | number, agency: string | number) =>
  `<tr><td><b>${esc(label)}</b></td><td>${esc(String(free))}</td><td>${esc(String(starter))}</td><td>${esc(String(pro))}</td><td>${esc(String(agency))}</td></tr>`;

export const PRICING_PAGE: CategoryPage = {
  path: "/pricing",
  region: "IN",
  updated: PRICING.pricesFrom,
  metaTitle: `Pricing: Free, Starter ${inr(PRICING.starterMonthlyInr)}, Pro ${inr(PRICING.proMonthlyInr)} and Agency ${inr(PRICING.agencyMonthlyInr)}`,
  description: `DealInSec plans: free to start, Starter at ${inr(PRICING.starterMonthlyInr)} a month for up to ${OB.starter.monthlyProspects} researched client leads, Pro at ${inr(PRICING.proMonthlyInr)} for up to ${OB.pro.monthlyProspects}, Agency at ${inr(PRICING.agencyMonthlyInr)} for up to ${OB.agency.monthlyProspects}.`,
  h1: "Pricing: start free, pay for researched client leads",
  sub: `The free plan is permanent and needs no card. Paid plans buy more researched client leads and AI drafts; the quotation, agreement and invoice for work you win are free on every plan.`,
  chips: ["Free plan, no card", `Starter ${inr(PRICING.starterMonthlyInr)}/month`, `Pro ${inr(PRICING.proMonthlyInr)}/month`, `Agency ${inr(PRICING.agencyMonthlyInr)}/month`, "No auto-debit", "Deal to invoice free"],
  shortLabel: "Pricing",
  sectionsFirst: true,
  sections: `
<section><div class="wrap">
  <h2>The four plans</h2>
  <p class="sec-sub">Every ${OUTBOUND_WINDOW_DAYS} days, counted on a rolling basis. Prices are in rupees, for workspaces in India; the free plan works in every country.</p>
  <div class="tbl-scroll"><table class="cmp">
    <tr><th></th><th>Free ${inr(0)}</th><th>Starter ${inr(PRICING.starterMonthlyInr)} a month</th><th>Pro ${inr(PRICING.proMonthlyInr)} a month</th><th>Agency ${inr(PRICING.agencyMonthlyInr)} a month</th></tr>
    ${row("Researched client leads (companies researched in full)", OB.free.monthlyProspects, `up to ${OB.starter.monthlyProspects}`, `up to ${OB.pro.monthlyProspects}`, `up to ${OB.agency.monthlyProspects}`)}
    ${row("AI message drafts", OB.free.monthlyDrafts, OB.starter.monthlyDrafts, OB.pro.monthlyDrafts, OB.agency.monthlyDrafts)}
    ${row("Deep searches (up to 10 companies found each)", OB.free.monthlySearches, OB.starter.monthlySearches, OB.pro.monthlySearches, OB.agency.monthlySearches)}
    ${row("Bulk lists of checked companies", OB.free.monthlyLists, OB.starter.monthlyLists, OB.pro.monthlyLists, OB.agency.monthlyLists)}
    ${row("Emails sent from your connected address", OB.free.monthlySends, OB.starter.monthlySends, OB.pro.monthlySends, OB.agency.monthlySends)}
    ${row("AI helper tasks (Nibo and Mika)", LG.free.monthlyRuns, LG.starter.monthlyRuns, LG.pro.monthlyRuns, LG.agency.monthlyRuns)}
    ${row("Team members", 1, STARTER_INCLUDED_SEATS, PRO_INCLUDED_SEATS, AGENCY_INCLUDED_SEATS)}
    ${row("Saved leads", `up to ${FREE_SAVED_LEADS}`, `up to ${STARTER_SAVED_LEADS}`, "unlimited", "unlimited")}
    ${row("CSV and Excel export", `${FREE_EXPORT_ROWS} rows`, "full", "full", "full")}
    ${row("Deals, quotations, agreements signed online, invoices, payment tracking", "free, no cap", "free, no cap", "free, no cap", "free, no cap")}
  </table></div>
  <div class="callout honest"><b>What a researched lead is</b><p>A company Client Radar has read in full against your ideal client: its own website, a dated reason to get in touch where there is one, a published way to contact it, gaps on its site and a grade from A to C, every fact with its source. It is not a contact database, and no plan promises clients, replies or meetings.</p></div>
</div></section>

<section><div class="wrap">
  <h2>How paying works</h2>
  <div class="feat">
    <div class="ft"><b>One month at a time</b><p>Starter, Pro and Agency are paid in rupees through Razorpay (UPI, cards or netbanking) by a workspace in India. It is a one-time payment for one month with no auto-debit, so there is nothing to cancel: if you don't pay again, the workspace returns to the free plan and your records stay.</p></div>
    <div class="ft"><b>No tax on top, no commission</b><p>Checkout charges exactly the listed price. DealInSec takes no fee or commission on the value of your deals, and your clients pay you directly.</p></div>
    <div class="ft"><b>Top-up packs for a busy month</b><p>One-time packs of extra Client Radar searches or extra AI drafts, bought in the app under Credits &amp; usage, with the size and price shown before you pay. They are used after your plan's own allowance, never renew, and stay yours if the plan ends.</p></div>
    <div class="ft"><b>More team members</b><p>Free and Starter are for one person; Pro includes ${PRO_INCLUDED_SEATS} people and Agency ${AGENCY_INCLUDED_SEATS}. Extra seats are ${inr(EXTRA_SEAT_PRICE_INR)} each a month on those two plans. The <a href="/refund">refund policy</a> explains when a payment is refunded.</p></div>
  </div>
</div></section>`,
  faq: PLAN_FAQ.map((q) => {
    const f = LANDING_FAQS.find((x) => x.q === q);
    if (!f) throw new Error(`pricing page: the homepage FAQ "${q}" is gone`);
    return { q: f.q, a: f.a };
  }),
};

/** Signed-out visitors (and crawlers) get this page; a signed-in person falls through to the app's pricing page. */
export function registerPricingPage(app: Express) {
  const html = renderCategoryPage(PRICING_PAGE, PAGES);
  app.get(PRICING_PAGE.path, (req: any, res, next) => {
    if (req?.session?.userId || req?.user) return next();
    res.type("html").send(html);
  });
}
