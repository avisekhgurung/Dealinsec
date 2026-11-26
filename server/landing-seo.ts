/**
 * Crawlable landing content.
 *
 * The landing page is a client-rendered SPA, so the HTML Google receives for
 * "/" is a ~7KB shell with no <h1> and no copy. Search engines can execute JS,
 * but indexing is slower and less reliable than reading real markup — and every
 * word of our positioning was invisible in the initial response.
 *
 * This injects the same headings, answers and links the page shows, INSIDE
 * <div id="root">. React's createRoot replaces the container's children when it
 * mounts, so a browser sees the real app and a crawler sees real content. It is
 * a fallback, not cloaking: keep the text here honest and in step with
 * landing.tsx.
 *
 * FAQPage structured data lives here too — the questions below are the ones a
 * prospect actually types, so they are the ones worth being eligible for rich
 * results.
 */

import { LANDING_FAQS } from "@shared/landing-faqs";
import { guidesHtml } from "./blog";
import { EASE_OF_USE, ONE_LINER, PRICING, SUPPORTING_LINE, TAGLINE, WORKFLOW } from "@shared/product-facts";
import { DEAL_SUITE_LABEL } from "@shared/nav-model";
import { OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { AGENCY_INCLUDED_SEATS, PRO_INCLUDED_SEATS } from "@shared/permissions";

const FAQS = LANDING_FAQS;

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function faqSchema(): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

/** The markup a crawler reads before React takes over. */
export function landingSeoBody(): string {
  const faqs = FAQS.map(
    (f) => `<h3>${escape(f.q)}</h3><p>${escape(f.a)}</p>`,
  ).join("");

  return `<div id="seo-fallback">
<h1>${TAGLINE}</h1>
<p>${ONE_LINER} ${SUPPORTING_LINE} AI researches and drafts; you approve every message and send it yourself, and nothing is sent automatically. Free plan: the whole deal-to-invoice flow with no monthly cap, the lead pipeline and ${OB.free.monthlySearches} AI research search every ${OUTBOUND_WINDOW_DAYS} days. Starter: ₹${PRICING.starterMonthlyInr} a month in India, for up to ${OB.starter.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days. Pro: ₹${PRICING.proMonthlyInr} a month, for up to ${OB.pro.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days. Top-up packs add searches or drafts when a month runs short.</p>

<h2>What is DealInSec? Client-finding software for freelancers and small agencies in India</h2>
<p>DealInSec is one workspace that finds the client, wins the deal and gets you paid, built first for freelancers, consultants and small service agencies in India. It has three parts. <strong>Client Radar</strong> finds clients: describe the companies you want and where, and it researches companies that fit, with a dated reason to reach out and its source, a named decision maker where one is published, and a score with its reasons; it can also list local businesses in a city from Google Maps. Two AI helpers do the legwork: <strong>Nibo</strong>, the Lead Finder, researches the companies, and <strong>Mika</strong>, the Message Writer, writes a first message you send yourself. The <strong>${DEAL_SUITE_LABEL}</strong> wins the deal and gets you paid: a deal, a quotation your client accepts online, the agreement they sign online, the invoice and payment tracking, free on every plan with no monthly cap. It is not a contact database, not a marketplace, and it never sends on its own: you approve every message and send it yourself.</p>

<h2>Easy to use, on every screen</h2>
<p>${EASE_OF_USE}</p>

<h2>How it works: from a search to a paid invoice</h2>
<ol>
<li><strong>Describe who you want; AI researches</strong> (Free): say who you want to work with and where, in any country, or list local businesses in a city from Google Maps (for example dentists in Siliguri); Client Radar checks each company's own website against your profile and shows recent, dated signals with their sources. Inferences are labelled as possible opportunities, not facts, and nobody is contacted until you choose.</li>
<li><strong>Approve the first message and send it</strong> (Free): AI drafts a first message from the verified facts about the company — or you write your own. You edit and approve the exact text and send it yourself — from your own email, WhatsApp or LinkedIn; a do-not-contact list is checked first. Nothing is ever sent without your approval, and DealInSec never contacts anyone on its own.</li>
<li><strong>Track replies, next steps and follow-ups</strong> (Free): every prospect becomes a lead with a stage, recorded facts with sources, a next step and a follow-up date, so no conversation goes quiet by accident. Follow-up drafts are prepared when due, for you to approve and send.</li>
<li><strong>When you win the work, the paperwork follows</strong> (Free): a won lead becomes a deal with its quotation your client accepts online, then the agreement they sign, the invoice and payment tracking — all free, on every plan. Protection Check flags missing terms first, and DealInSec never processes your clients' payments.</li>
</ol>

<h2>${DEAL_SUITE_LABEL}: deal to invoice, free on every plan</h2>
<p>When you win the work, the paperwork follows from the same deal, at no cost on any plan and with no monthly cap: create the deal (client, engagement model, value, dates, deliverables), send a versioned quotation your client opens and accepts online, generate the agreement with your standard and custom terms for your client to sign online with an audit record of who signed and when, raise invoices (one, an advance and a balance, or milestones, never more than the agreement) with your business and tax details printed, and mark each one paid as the money arrives to see what is paid, pending and overdue. Protection Check reads the terms first and flags what is missing or risky, such as no advance or unlimited revisions. Documents use your own currency: rupees with PAN and GSTIN for India, and 50 currencies for clients elsewhere. Signing is electronic acceptance, not a certified digital signature; in-app invoices are not GST tax invoices; your client pays you directly and DealInSec never collects or holds the money. Pro does not change any of this: it only buys more AI client research, more AI drafts and team seats.</p>

<h2>What DealInSec does</h2>
<ul>
<li><strong>AI-assisted prospect research</strong>: companies online in any country, or local businesses in a city from Google Maps listings (shown for the search, not kept); a score with reasons, dated signals with sources, and first messages drafted from verified facts. Contact details aren't always available, and DealInSec doesn't guarantee clients, replies or meetings.</li>
<li><strong>Lead and deal management</strong>: a lead pipeline, deals by engagement model (retainer, fixed price, hourly, milestones and more) and a dashboard of what needs you today.</li>
<li><strong>Quotations and client proposals</strong>: versioned quotations your client accepts online, as a link or a PDF.</li>
<li><strong>Agreements and signatures</strong>: standard and custom terms, signed online or uploaded as a signed paper copy.</li>
<li><strong>Invoices and payment tracking</strong>: invoices bounded by the agreement, payment status, and follow-up messages drafted for late invoices.</li>
<li><strong>A connected client workflow</strong>: the prospect becomes the lead, the lead the deal, and every document comes from that deal, so the scope and the numbers match.</li>
</ul>

<h2>Nibo and Mika: the Lead Finder and the Message Writer</h2>
<p>Two AI helpers do the legwork, through the same features you use yourself. <strong>Nibo 🔎, Lead Finder,</strong> researches companies that fit what you sell, checks each one's own website and saves the qualified ones to your leads with their evidence and sources. <strong>Mika 💌, Message Writer,</strong> writes one personalised first message from what was verified about each lead; you read it, copy it or open it in Gmail or WhatsApp, and send it yourself. A search keeps running if you close the page. They ask before anything that spends your allowance, and never send, pay or sign anything. There are no voice calls, team huddles or scheduled tasks. <a href="/ai-coworkers">How the AI helpers work</a>.</p>

<h2>Why keep the client journey in one place</h2>
<p>Prospects in browser tabs and spreadsheets, outreach in an inbox, quotations and agreements in documents, invoices in another tool and payments in a bank app means re-typing the client, the scope and the fee at every step. In DealInSec one record carries the client from research to payment. It doesn't replace accounting software.</p>

<h2>Built for people who sell services</h2>
<p>Freelancers and solo service providers first, and small agencies of up to about 10 people (web development and software services, digital marketing, SEO and growth, AI automation and other service businesses), in India and abroad. See <a href="/for-freelancers">DealInSec for freelancers and consultants</a>.</p>
<ul>
<li><strong><a href="/for-web-developers">Freelance web developers</a></strong>: find growing businesses and local companies whose web presence trails the business, with dated evidence, then reach out with a message that names what you saw.</li>
<li><strong><a href="/for-seo-freelancers">Digital marketers and SEO consultants</a></strong>: find companies already investing in growth — hiring, launching, publishing — and pitch with observed facts instead of cold audits.</li>
<li><strong><a href="/for-digital-marketing-agencies">Digital marketing agencies</a></strong>: a researched pipeline with buying signals, founder-approved outreach and shared leads for a 2–10 person team.</li>
<li><strong><a href="/for-web-development-agencies">Web development agencies</a></strong> and <strong><a href="/for-software-agencies">software agencies</a></strong>: keep the project pipeline full between referrals, in India and the countries you choose abroad.</li>
<li><strong><a href="/for-ai-automation-consultants">AI automation consultants</a></strong>: find businesses showing signals of manual, repetitive work, with inference kept apart from evidence.</li>
<li><strong>Designers and creatives</strong>: find businesses launching or rebranding, with the evidence to open the conversation, then spell out deliverables and revision rounds when you win the work.</li>
<li><strong>Independent consultants</strong>: turn a researched conversation into a lead, a deal and a professional quotation, and keep track of what you're owed.</li>
</ul>
<p>Not sure what a client's message leaves out? The free <a href="/tools/deal-risk-checker">Deal Risk Checker</a> lists what is missing, with no account.</p>

<h2>Create invoices. Track payments. Follow up professionally.</h2>
<p>Track every invoice from sent to paid: total invoiced, paid, pending and overdue at a glance. DealInSec tracks payments but does not process them; your client pays you directly and you mark the invoice paid. When something is late, AI drafts a polite payment reminder and you review and send it yourself.</p>

<h2>Look professional from the first quote to the final invoice</h2>
<p>Give every client a clear, consistent experience with a professional quotation, agreement and invoice, all generated from the same deal.</p>

<h2>One workspace, set up for how you bill</h2>
<p><strong>Agencies in the United States</strong>: quote, agree and invoice in US dollars with your business details on every document; invoice numbers restart each calendar year; DealInSec doesn't calculate sales tax. Use the free plan today; paid plans can't be bought from the US yet.</p>
<p><strong>Agencies in India</strong>: quote, agree and invoice in rupees with your PAN and GSTIN on documents; invoice numbers follow the financial year from 1 April; in-app invoices aren't GST tax invoices, and the free GST invoice generator is built for those. Starter is ₹${PRICING.starterMonthlyInr} a month and Pro ₹${PRICING.proMonthlyInr}, paid through Razorpay (UPI, cards or netbanking).</p>
<p>Clients elsewhere? Bill in any of 50 currencies, including EUR, GBP, CAD, AUD and AED.</p>

<h2>Built so you stay in charge</h2>
<ul>
<li><strong>Nothing goes out without you</strong>: every outreach message, quotation share and signing link is your decision.</li>
<li><strong>Do-not-contact, respected</strong>: add an address or a whole domain once and DealInSec won't draft or approve messages to it.</li>
<li><strong>Your clients' money never touches us</strong>: DealInSec tracks what's paid; your client pays you directly.</li>
<li><strong>Signatures with an audit record</strong>: who signed, when, from which IP, and a fingerprint of the exact agreement. It isn't a certified digital signature.</li>
<li><strong>Roles for your team</strong>: Owner, Admin, Sales and Accounts roles, or your own.</li>
<li><strong>AI you can check</strong>: AI drafts from real records and labels what it inferred; nothing is created until you confirm it.</li>
</ul>

<h2>Free tools, no sign-up</h2>
<p>Check a client's request with the <a href="/tools/deal-risk-checker">Deal Risk Checker</a>, or create a <a href="/tools/quotation-maker">quotation</a>, a <a href="/tools/bill-generator">bill</a>, a <a href="/tools/payment-reminder-email-generator">payment reminder email</a>, a <a href="/tools/purchase-order-generator">purchase order</a>, a <a href="/tools/service-agreement-template">service agreement</a> or a
<a href="/tools/proforma-invoice-generator">proforma invoice</a> — free in your browser, no account needed. There is also an <a href="/tools/invoice-format/for-freelancers">invoice format for freelancers</a>. Country tools: a <a href="/tools/gst-invoice-generator">GST invoice</a> with CGST, SGST and IGST computed and a <a href="/tools/gst-calculator">GST calculator</a> for India, and a <a href="/tools/uk-late-payment-calculator">UK late payment calculator</a> that works out the statutory interest and compensation you can claim when a UK client pays late.</p>

<h2>What DealInSec covers</h2>
<p><a href="/for-freelancers">For freelancers</a> · <a href="/crm-for-freelancers">CRM for freelancers in India</a> · <a href="/for-web-developers">For web developers</a> · <a href="/for-seo-freelancers">For SEO freelancers</a> · <a href="/for-digital-marketing-agencies">For digital marketing agencies</a> · <a href="/for-web-development-agencies">For web development agencies</a> · <a href="/for-software-agencies">For software agencies</a> · <a href="/for-ai-automation-consultants">For AI automation consultants</a> · <a href="/find-local-clients">Find local business clients</a> · <a href="/ai-coworkers">AI helpers (Nibo and Mika)</a> · <a href="/freelancer-invoice-software">Freelancer invoice software</a> · <a href="/quotation-software">quotation software</a> · <a href="/proposal-management">proposal management</a> · <a href="/contract-management">contract management</a> · <a href="/e-signature">e-signature</a> · <a href="/invoice-management">invoice management</a> · <a href="/freelance-business-management-software">freelance business management software</a> · <a href="/bonsai-alternatives">Bonsai alternatives</a> · <a href="/bonsai-vs-dealinsec">Bonsai vs DealInSec</a> · <a href="/refrens-alternative">Refrens alternative</a> · <a href="/vyapar-alternative">Vyapar alternative</a> — one thread per deal, from first quote to final payment.</p>

<h2>Guides</h2>
<p>From the <a href="/blog">DealInSec blog</a>:</p>
${guidesHtml()}

<h2 id="pricing">Start free. Upgrade when you need more.</h2>
<p>The free plan is permanent: ${OB.free.monthlySearches} Client Radar search every ${OUTBOUND_WINDOW_DAYS} days with ${OB.free.monthlyProspects} companies researched in full, ${OB.free.monthlyDrafts} AI drafts, the leads pipeline, and the whole deal-to-invoice flow with no monthly cap. It needs no card, in every country. Starter, for one person, is ₹${PRICING.starterMonthlyInr} a month in India: up to ${OB.starter.monthlyProspects} researched client leads and ${OB.starter.monthlyDrafts} drafts. Pro is ₹${PRICING.proMonthlyInr} a month: up to ${OB.pro.monthlyProspects} researched client leads and ${OB.pro.monthlyDrafts} AI outreach drafts every ${OUTBOUND_WINDOW_DAYS} days and up to ${PRO_INCLUDED_SEATS} team members. Agency is ₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")} a month: up to ${OB.agency.monthlyProspects} researched leads, ${OB.agency.monthlyDrafts} drafts and up to ${AGENCY_INCLUDED_SEATS} team members; the deal-to-invoice flow is free on every plan, so a paid plan buys more client finding, not a different product. Searches are counted over a rolling ${OUTBOUND_WINDOW_DAYS} days, with at most 5 a day; when you reach the limit, more become available as earlier searches pass ${OUTBOUND_WINDOW_DAYS} days, or a one-time top-up pack of extra searches or drafts, bought in the app under Credits &amp; usage, covers the next ones right away. Top-up credits are spent only after the plan's own allowance, never renew and stay yours if the plan ends; nothing is unlimited. Paid plans are paid once a month with no auto-renewal: pay again to extend, or it returns to the free plan. In the United States and other countries the free plan is open; paid plans can't be bought from outside India yet. No platform fee on your deal value.</p>

<h2 id="faq">Frequently asked questions</h2>
${faqs}

<p><a href="/auth?mode=signup">Get started free</a> · <a href="/pricing">Pricing</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p>
</div>`;
}

/**
 * Inject the fallback into the shell's #root. React replaces these children on
 * mount, so this never reaches a real browser's painted output.
 */
export function injectLandingSeo(html: string): string {
  // Structured data goes in <head>, NOT inside #root — React empties the
  // container on mount, and Google reads structured data from the RENDERED
  // DOM. Schema placed in the fallback would vanish before it was ever seen.
  let out = html.includes("</head>")
    ? html.replace("</head>", `${faqSchema()}\n  </head>`)
    : html;

  const marker = '<div id="root"></div>';
  if (out.includes(marker)) {
    out = out.replace(marker, `<div id="root">${landingSeoBody()}</div>`);
  }
  return out;
}
