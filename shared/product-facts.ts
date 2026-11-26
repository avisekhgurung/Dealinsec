/**
 * What DealInSec is, who it is for, what works today and what doesn't: the ONE source every public and AI-readable
 * description is built from. The landing-page chatbot ("Ask DealInSec"), the in-app Copilot and agent (as an always-
 * included knowledge document), /llms.txt and the product-claim tests all read this file, so a capability, a price or a
 * limit is changed here once and nowhere else.
 *
 * Rules for editing:
 * - A capability is "live" only when it works in production for any workspace without a special switch. Anything behind
 *   an off-by-default flag, an allowlist or an unfinished verification is "limited"; anything not built is "not_available".
 * - Prices come from the code that charges them (GLOBAL_PLANS' INR row, the seat price default in razorpayClient.ts,
 *   checked by product-facts.test.ts). Never write a price here by hand.
 * - No dates for unbuilt things ("coming soon", "next month"): say what is true today.
 */
import { GLOBAL_PLANS } from "./globalPlans";
import { SOCIAL_INTENT_HIDDEN } from "./flags";
import { MAX_QUANTITY as LIST_MAX_COMPANIES } from "./icp";
import { AGENCY_INCLUDED_SEATS, PRO_INCLUDED_SEATS, STARTER_INCLUDED_SEATS } from "./permissions";
import { OUTBOUND_ALLOWANCE_DEFAULTS, OUTBOUND_WINDOW_DAYS, STARTER_SAVED_LEADS } from "./outbound-plans";
import { LEAGUE_ALLOWANCE_DEFAULTS as LG, LEAGUE_LIMITS, LEAGUE_WINDOW_DAYS } from "./ai-league";

const OB = OUTBOUND_ALLOWANCE_DEFAULTS;

export const PRODUCT_NAME = "DealInSec";
/** The brand line: what the product does, in the order it happens. The homepage h1, the auth page and every SSR
 *  call-to-action say exactly this, so search and answer engines meet one claim everywhere. */
export const TAGLINE = "Find clients. Win deals. Get paid.";
export const SUPPORT_EMAIL = "support@dealinsec.com";

/** One sentence: what it is. */
export const ONE_LINER =
  "DealInSec is an AI client finder for freelancers, consultants and small service agencies, built first for India: describe who you want to work with, and it researches real companies with evidence, shows why they fit and writes a personalised first message that you send yourself.";

/** The line under the headline: the client journey in one place, and what the two AI helpers do. */
export const SUPPORTING_LINE =
  "Nibo, the Lead Finder, researches potential clients and Mika, the Message Writer, writes the first message; you read it and send it from your own Gmail or WhatsApp. When you win the work, the quotation, the agreement your client signs online, the invoice and payment tracking are free on every plan.";

/**
 * How it is used: any device, nothing to install, plain words. Said the same way on the homepage, in the FAQ and to
 * assistants. True because the app is a responsive web app with an installable manifest (vite.config.ts); it is NOT a
 * native app and is in no app store, which is why the sentence says so rather than leaving it to be assumed.
 */
export const EASE_OF_USE =
  "DealInSec runs in the browser on a phone, tablet or laptop, and every screen adjusts to the device. It can be added to a phone's home screen and opened like an app; there is nothing to download from an app store. It is written in plain English and built around one clear next step on each screen.";

/** A short paragraph for summaries, meta descriptions and the top of AI-readable files. */
export const SUMMARY =
  "DealInSec finds clients for service businesses: describe the clients you want, and Client Radar searches the web or lists local businesses in a city, checks each company's own website against your profile, shows dated signals with their sources and drafts a first message. You review and approve before anything reaches a client, and you send it yourself; leads, replies and follow-ups stay on one record. Deal, quotation, agreement and invoice records exist for work you win, but finding clients is the product.";

/** The primary audience, in the order the homepage and assistants name it. */
export const PRIMARY_AUDIENCE = [
  "freelancers and solo consultants",
  "web development and software services agencies",
  "digital marketing, SEO and growth agencies",
  "AI automation agencies and consultants",
  "social media, content and lead-generation agencies",
  "independent B2B consultants and specialist service providers",
] as const;
export const AUDIENCE_LINE =
  "freelancers, solo consultants and small B2B service agencies of about 1 to 10 people, including web development and software services, digital marketing, SEO, growth, AI automation, content and lead-generation businesses";
/** Client work only (21 Nov 2026, founder): DealInSec is not for creators or brand deals. No secondary audience. */

export const MARKETS =
  "Launching first in India: plans are priced and paid in rupees, and onboarding, support and billing are set up for Indian agencies. Indian agencies can find clients in India and abroad: Client Radar searches the United States, the United Kingdom, Canada, Australia, the UAE, India and other countries, whichever you choose, wherever your own business is, and can list local businesses in a city (Siliguri, Pune, Austin or anywhere else) from Google Maps. Workspaces in other countries can use the free plan; documents follow each workspace's country and currency (50 currencies are supported).";

/** The intended connected workflow. Every stage below is live today (see CAPABILITIES for the details and limits). */
export const WORKFLOW = ["Prospect", "Lead", "Deal", "Quotation", "Agreement", "Invoice", "Payment tracking"] as const;

export type CapabilityStatus = "live" | "limited" | "not_available";
export interface Capability {
  key: string;
  name: string;
  status: CapabilityStatus;
  /** Which plan has it: "all" (the free plan included), "pro" (Pro). Not for not_available. */
  plan?: "all" | "pro";
  /** What it does, plainly, including its limits. */
  text: string;
}

export const CAPABILITIES: readonly Capability[] = [
  {
    key: "ai_outbound", name: "Client Radar (prospect research)", status: "live", plan: "all",
    text: `The hero feature. Describe the companies you want to reach and choose where (any countries, regions or cities: the US, the UK, Canada, Australia, the UAE, India and others, or worldwide); you confirm the profile, then it searches the web, checks each company's own website against your ideal-client profile, looks for recent, dated reasons to reach out and named decision makers, and scores each one. For local businesses (dentists in Siliguri, cafes in Pune), it can instead list businesses in a city from Google Maps: the listings are shown for that search and not kept, you choose which listed websites DealInSec researches the same way, and you can save a business to Leads under the name you give it, with a link to its listing. A listing without a website says only that; it doesn't mean the business has no website or needs one. Every finding shows its source and date; guesses and unknowns are labelled, and thin markets are said plainly. Nothing is contacted and no lead is created until you add one. One credit is one search: the free plan includes ${OB.free.monthlySearches} a month (up to ${OB.free.maxCompanies} companies each), Starter ${OB.starter.monthlySearches} and Pro ${OB.pro.monthlySearches} a month (up to ${OB.pro.maxCompanies} companies each), counted over ${OUTBOUND_WINDOW_DAYS} days, with at most 5 a day. Research is never unlimited, and contact details aren't always available.`,
  },
  {
    key: "ai_coworkers", name: "AI helpers: Nibo (Lead Finder) and Mika (Message Writer)", status: "live", plan: "all",
    text: `Two AI helpers inside DealInSec, who work through the product's own features, as the signed-in person. Nibo 🔎 (Lead Finder) runs a Client Radar search, checks each company's own website and saves up to ${LEAGUE_LIMITS.leadsPerRun} qualified companies a task to Leads with their evidence and sources; his research always asks first because it uses a search. Mika 💌 (Message Writer) writes one first email for each lead you pick, from verified facts; nothing goes out by itself: you read it, then press Send from your own connected email, or copy it or open it in Gmail or WhatsApp. Each has its own chat, and a task keeps running if you close the page. The free plan includes ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days, Starter ${LG.starter.monthlyRuns} and Pro ${LG.pro.monthlyRuns}; each task also uses the allowance of the feature it runs. They never send, pay or sign anything. There are no voice calls, team huddles or scheduled tasks; follow-ups after an email you sent are written for you and wait for you to send them.`,
  },
  {
    key: "outreach_drafts", name: "Outreach drafts with approval", status: "live", plan: "all",
    text: "AI drafts a first message from verified facts about the company, or you write it yourself, which doesn't use one of the plan's AI drafts. You read and edit it, then send it from your own connected email with one press, or copy it or open it in Gmail, WhatsApp, LinkedIn, Instagram or Facebook and send it there. After an email sent with Send, a short follow-up is written for you if they don't reply (two at most), and it waits for you too. When they reply, you can paste the reply on the message page: DealInSec reads what it is about by fixed rules, stops the follow-ups, and Mika can draft your answer for you to send (one AI draft); it never states a price you haven't set. The do-not-contact list is checked first.",
  },
  {
    key: "leads", name: "Leads pipeline", status: "live", plan: "all",
    text: "Leads move through stages (new, researching, qualified, contacted, replied, meeting, proposal, won or lost) with next-step tasks, follow-up dates, recorded facts with their sources, a lead score, and a do-not-contact list.",
  },
  {
    key: "deals", name: "Deals", status: "live", plan: "all",
    text: "A deal records the client, the engagement model (retainer, fixed price, hourly, milestones and more), the service, the value in the workspace's currency, dates and deliverables. A won lead becomes a deal in one step. Deals, and everything that follows from them, are free on every plan with no monthly cap.",
  },
  {
    key: "quotations", name: "Quotations", status: "live", plan: "all",
    text: "A professional, versioned quotation generated from the deal, with a link the client can open and accept online, and print or PDF.",
  },
  {
    key: "agreements", name: "Agreements and online signing", status: "live", plan: "all",
    text: "An agreement generated from the deal, with standard and custom terms, and a link the client can sign online. Signing is electronic acceptance with an audit record of who signed and when; it is not a certified digital signature, and DealInSec gives no legal advice.",
  },
  {
    key: "invoices", name: "Invoices", status: "live", plan: "all",
    text: "Invoices drawn from the agreement, single or split (for example an advance and a final payment), with your business and tax registration details printed. App invoices don't calculate tax and are not GST tax invoices.",
  },
  {
    key: "payment_tracking", name: "Payment tracking", status: "live", plan: "all",
    text: "Record when an invoice is paid and see what is paid, pending and overdue. DealInSec records payments; it never collects or moves your clients' money.",
  },
  {
    key: "protection_check", name: "Protection Check", status: "live", plan: "all",
    text: "Flags risky or missing terms in a deal (no advance, unlimited revisions, no payment timeline and similar) and suggests what to ask, before you send anything. It reads the wording only and is not legal advice.",
  },
  {
    key: "assistant", name: "In-app AI assistant", status: "live", plan: "all",
    text: "Ask in plain words to find records, start a Client Radar search, create a deal from a pasted brief, or prepare a quotation, agreement or invoice. It asks you to approve every change before it happens.",
  },
  {
    key: "team", name: "Team members and roles", status: "live", plan: "pro",
    text: `Invite teammates with roles and permissions and see an activity log. Pro includes ${PRO_INCLUDED_SEATS} members, Agency ${AGENCY_INCLUDED_SEATS}; the free plan and Starter have one.`,
  },
  {
    key: "gmail", name: "Sending from your own email", status: "live", plan: "all",
    text: "In Settings → Email you can connect your own email address by its mail server and an app password: Gmail (with a Google app password), Zoho Mail, or a business email from GoDaddy, Hostinger, Titan or your web host. Then a message you have read gets a Send button, and it goes out from your own address, one email per press, within a daily limit per address and your plan's in-app sends. DealInSec never reads your inbox, so it can't see replies. If they don't reply, a short follow-up is written for you after 3 working days and one last one 5 working days later; each waits for you to read it and press Send or skip it, and pressing \"They replied\" on the message stops them. Outlook, Hotmail and Microsoft 365 addresses can't be connected, and there is no \"Sign in with Google\" mailbox connection. You can always copy a message, or open it in Gmail, your email app, WhatsApp or LinkedIn, and send it there instead.",
  },
  {
    key: "bulk_email", name: "Bulk email", status: "live", plan: "all",
    text: "On a Client Radar search, press Email these in bulk: the companies with an email address (up to 200) become leads and Mika writes a first email to each. You can read and change any of them, then press Approve all and start sending. They go out from your own connected email address, a few minutes apart and at most 30 a day, each ending with an opt-out line and an unsubscribe link, within your plan's monthly sends (Free 3, Starter 15, Pro 50, Agency 200). You can pause at any time; the queue also stops itself if your email needs reconnecting or too many emails bounce. Email only: WhatsApp and LinkedIn messages are never sent in bulk.",
  },
  {
    key: "auto_send", name: "Sending follow-ups automatically", status: "not_available",
    text: "Follow-ups and reminders are never sent on their own: each waits for you to read it and press Send. The only email DealInSec sends without a press per message is a bulk email you approved and started yourself.",
  },
  {
    key: "payment_collection", name: "Collecting client payments", status: "not_available",
    text: "DealInSec doesn't process or collect payments from your clients; they pay you directly and you record it.",
  },
  {
    key: "auto_reminders", name: "Automatic payment reminders", status: "not_available",
    text: "Payment reminders are AI drafts you review, copy and send yourself; nothing is sent on a schedule.",
  },
  {
    key: "not_included", name: "Not included", status: "not_available",
    text: "Time tracking, a client portal, accounting or expense tracking, meeting scheduling, email marketing campaigns, Outlook, WhatsApp, and integrations with other CRMs.",
  },
];

const inr = GLOBAL_PLANS.INR;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** Extra team seat, per month (server/razorpayClient.ts getExtraSeatPrice default; product-facts.test.ts checks they agree). */
export const EXTRA_SEAT_PRICE_INR = 99;
// There is no free-plan deal cap any more (13 Nov 2026): deals, quotations, agreements, invoices and payment
// tracking are free and unmetered on every plan. users.monthlyDealCredits still exists and still has its old
// default, but nothing spends it — see POST /api/deals in server/routes.ts.

export const PRICING = {
  /** DealInSec Starter (22 Nov 2026): 15 researched leads, one person. server/razorpayClient.ts getStarterMonthlyPrice default. */
  starterMonthlyInr: 299,
  proMonthlyInr: inr.monthly!.amount,
  /** DealInSec Agency (Nov 2026): 200 researched leads and 10 seats a month. server/razorpayClient.ts getAgencyMonthlyPrice default; product-facts.test.ts checks they agree. */
  agencyMonthlyInr: 2999,
  extraSeatInr: EXTRA_SEAT_PRICE_INR,
  /** The day these prices took effect (ISO). A real date, not "today": it is the homepage's sitemap lastmod and is
   *  printed beside the prices in /llms.txt, so answer engines holding an older crawl can tell which figure is current.
   *  Change it only when a price actually changes. */
  pricesFrom: "2026-11-22",
  /** Who can buy a paid plan today. */
  checkout: "India only: paid plans are bought in Indian rupees through Razorpay (UPI, cards, netbanking) by a workspace in India. Outside India, including the United States, paid plans can't be bought yet; the free plan is open everywhere.",
} as const;

export const PRICING_LINES: readonly string[] = [
  `Free plan: a true sample of the product, permanently free — ${OB.free.monthlySearches} Client Radar deep search a month (up to ${OB.free.maxCompanies} companies found), ${OB.free.monthlyProspects} companies researched in depth with evidence and sources shown, ${OB.free.monthlyDrafts} AI outreach drafts, ${OB.free.monthlyLists} bulk list (up to ${LIST_MAX_COMPANIES} checked companies, not researched)${SOCIAL_INTENT_HIDDEN ? "" : `, ${OB.free.monthlySocialScans} Social Intent scan`} and ${LG.free.monthlyRuns} AI helper tasks a month — plus the work you have already won at no cost: deals, quotations, agreements signed online, invoices and payment tracking, with no monthly cap on any of them. No card.`,
  `DealInSec Starter: for one person starting out — up to ${OB.starter.monthlyProspects} companies researched in depth every 30 days, ${OB.starter.monthlyDrafts} AI outreach drafts, ${OB.starter.monthlySearches} Client Radar deep searches (up to ${OB.starter.maxCompanies} companies each), ${OB.starter.monthlyLists} bulk lists, ${LG.starter.monthlyRuns} AI helper tasks, up to ${STARTER_SAVED_LEADS} saved leads, full CSV export and ${STARTER_INCLUDED_SEATS} team member. ${rupees(PRICING.starterMonthlyInr)} a month in India, paid once a month with no auto-renewal. Extra team members need Pro or Agency.`,
  `DealInSec Pro: a steady flow of client leads — up to ${OB.pro.monthlyProspects} companies researched in depth every 30 days (each with the reason to contact, sources and dates, and a named decision maker where one is published), ${OB.pro.monthlyDrafts} AI outreach drafts, ${OB.pro.monthlySearches} Client Radar deep searches (up to ${OB.pro.maxCompanies} companies each), ${OB.pro.monthlyLists} bulk lists, ${SOCIAL_INTENT_HIDDEN ? "" : `${OB.pro.monthlySocialScans} Social Intent scans, `}${LG.pro.monthlyRuns} AI helper tasks, and ${PRO_INCLUDED_SEATS} team members. ${rupees(PRICING.proMonthlyInr)} a month in India, paid once a month: it does not renew or charge automatically, you pay again to extend. The deal-to-invoice flow is free on every plan, so a paid plan buys researched leads and drafting, not a different product. There is no separate plan for Client Radar or the CRM, and no annual plan. Extra team members are ${rupees(PRICING.extraSeatInr)} each a month.`,
  `DealInSec Agency: for agencies that need more client opportunities — up to ${OB.agency.monthlyProspects} companies researched in depth every 30 days, ${OB.agency.monthlyDrafts} AI outreach drafts, ${OB.agency.monthlySearches} deep searches, ${LG.agency.monthlyRuns} AI helper tasks, and ${AGENCY_INCLUDED_SEATS} team members. ${rupees(PRICING.agencyMonthlyInr)} a month in India, paid once a month with no auto-renewal, like Pro.`,
  "Top-up packs: one-time credit packs for extra Client Radar searches or extra AI outreach drafts, for when a plan's allowance is used up before it frees up. They are bought in the app under Credits & usage (the prices, pack sizes and validity are listed there), never renew, are spent only after the plan's own allowance, and stay yours if the plan ends. They add capacity to the same features; they do not unlock anything else.",
  PRICING.checkout,
  `Checkout charges exactly the listed price (${rupees(PRICING.starterMonthlyInr)} for Starter, ${rupees(PRICING.proMonthlyInr)} for Pro, ${rupees(PRICING.agencyMonthlyInr)} for Agency); DealInSec adds no tax on top of it.`,
  "No platform fee or commission on your deal value.",
];

/** Promises no page, answer or file may make (the tests look for them). */
export const NEVER_CLAIM: readonly string[] = [
  "that DealInSec guarantees a client pays, or recovers money",
  "that DealInSec guarantees new clients, leads, meetings, replies or sales",
  "that DealInSec is a verified contact database or that contact details are verified",
  "that DealInSec is an autonomous sales agent, or replaces every CRM or accounting product",
  "that it sends follow-ups or reminders automatically, or sends any email the user didn't approve",
  "that it collects or processes client payments",
  "that AI reads or classifies Gmail messages",
  "that paid plans can be bought outside India",
  "unlimited AI research, unlimited sending, or separate prices for Client Radar or the CRM",
  "that Gmail is available to every workspace",
  "that its agreements are certified digital signatures, or that it is legally or tax compliant in any country",
  "integrations it does not have (Outlook, WhatsApp, Stripe, PayPal, Salesforce, HubSpot)",
  "user numbers, ratings, reviews or customer logos",
  "a free trial of Pro (new accounts start on the free plan; there is no trial)",
  "that DealInSec is a business directory or keeps a database of Google Maps listings",
  "that a business without a website on its listing has no website or needs one",
];

/**
 * Descriptions of DealInSec that are circulating and are WRONG, each paired with what is true.
 *
 * Why this exists: on 13 Nov 2026 Google's AI Overview for "dealinsec" described the product as a "deal-management,
 * sales and quote-to-cash platform" priced "from around ₹199/month", citing a third-party directory entry and the
 * repository's pre-pivot README rather than this site. Answer engines reconstruct an entity from whatever they can
 * find, so the site has to state plainly which older descriptions are stale — otherwise the correction never reaches
 * them. These lines are published in /llms.txt and are part of the assistants' always-included knowledge, so the
 * chatbot can correct a visitor who arrives repeating one of them.
 *
 * Add a line here only for a claim that is actually in circulation, and delete it once it has died out.
 */
export const OUT_OF_DATE_CLAIMS: readonly { wrong: string; correct: string }[] = [
  {
    wrong: "that DealInSec is primarily a deal-management, CRM or quote-to-cash platform",
    correct:
      "finding clients is the product: Client Radar research, AI outreach drafts you approve and send yourself, and a leads pipeline. Deal, quotation, agreement and invoice records exist for work you have already won, behind that.",
  },
  {
    // The stale figure itself is deliberately NOT written here: a refuted price is still a number a crawler or answer
    // engine can lift out of the page as the price, and site-head.test.ts forbids any ₹ amount that can't be charged.
    wrong: "that a plan costs anything other than the price given here, or that plans are priced per signed contract or per deal credit",
    correct: `Starter is ${rupees(PRICING.starterMonthlyInr)} and Pro is ${rupees(inr.monthly!.amount)} a month in India, paid once a month with no auto-renewal. There is no pay-per-contract or pay-per-deal credit model; optional credit packs only add extra Client Radar searches or AI drafts.`,
  },
  {
    wrong: "that DealInSec is a tool for creators, influencers or brand collaborations",
    correct:
      "DealInSec is for freelancers, consultants and small B2B service agencies that sell services to clients. It is not a creator or brand-deal tool, and new workspaces are set up for client work only.",
  },
  {
    wrong: "any user count, customer total, rating or named customer",
    correct:
      "DealInSec publishes no user numbers, ratings, reviews or customer logos. Any figure of that kind attributed to it is not from us.",
  },
  {
    wrong: "that payments run through Stripe or PayU, or that the app is hosted on Render",
    correct: "paid plans are charged through Razorpay, and the application and its database run on a VPS in Mumbai.",
  },
];

const STATUS_WORD: Record<CapabilityStatus, string> = { live: "Available now", limited: "Limited availability", not_available: "Not available" };

/**
 * The facts as a markdown document: the assistants' always-included knowledge ("product-facts") and the basis of the
 * llms.txt summary. Written so a model can answer "can it…?" with the status word first.
 */
export function productFactsMarkdown(): string {
  const byStatus = (s: CapabilityStatus) => CAPABILITIES.filter((c) => c.status === s)
    .map((c) => `- **${c.name}** (${STATUS_WORD[s]}${c.plan ? `, ${c.plan === "all" ? "every plan" : "Pro"}` : ""}): ${c.text}`).join("\n") || "- Nothing at the moment.";
  return `# ${PRODUCT_NAME}: verified product facts

${ONE_LINER} ${TAGLINE}

${SUMMARY}

## Who it is for
${AUDIENCE_LINE}. Not a creator or brand-deal tool.
${MARKETS}

## The connected workflow
${WORKFLOW.join(" → ")}. Client Radar is where new clients start; a won lead becomes a deal, and the deal carries through quotation, agreement, invoice and payment tracking.

## Available now
${byStatus("live")}

## Limited availability
${byStatus("limited")}

## Not available
${byStatus("not_available")}

## Pricing and checkout
${PRICING_LINES.map((l) => `- ${l}`).join("\n")}

## Out-of-date descriptions to correct
Some older third-party summaries describe DealInSec wrongly. If someone repeats one, correct it plainly:
${OUT_OF_DATE_CLAIMS.map((c) => `- It is not true ${c.wrong}. In fact, ${c.correct}`).join("\n")}

## Never say
${NEVER_CLAIM.map((l) => `- Never claim ${l}.`).join("\n")}
If something isn't covered here, say you're not sure and point to ${SUPPORT_EMAIL}.
`;
}
