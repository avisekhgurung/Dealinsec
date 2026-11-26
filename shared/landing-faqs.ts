/**
 * The landing-page FAQ — ONE source for the visible accordion
 * (client/src/pages/landing.tsx) and the crawler fallback + FAQPage JSON-LD
 * (server/landing-seo.ts). Structured data must match what a visitor sees, so
 * never fork this list. Every answer must be true of the shipped product, and
 * prices come from shared/product-facts.ts.
 *
 * Order follows the visitor's own questions: what it is and who it's for, how
 * finding clients works, the AI team, what reaches a client, the free deal-to-
 * invoice flow, then plans, limits, boosters and billing, then the edge cases.
 */
import { PRICING } from "./product-facts";
import { AGENCY_INCLUDED_SEATS, PRO_INCLUDED_SEATS } from "./permissions";
import { OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS, STARTER_SAVED_LEADS } from "./outbound-plans";
import { LEAGUE_ALLOWANCE_DEFAULTS as LG, LEAGUE_WINDOW_DAYS } from "./ai-league";

export interface LandingFaq {
  q: string;
  a: string;
}

export const LANDING_FAQS: LandingFaq[] = [
  {
    q: "What is DealInSec?",
    a: "DealInSec is client-finding software for freelancers, consultants and small service agencies, built first for India. Describe who you want to work with, and Client Radar researches companies that fit, with a dated reason to reach out and its source. Mika, the Message Writer, drafts the first message; you read it and send it from your own email with one press, or copy it, and if they don't reply a short follow-up is written for you to send. Leads, replies and follow-ups stay on one record. When you win the work, the quotation, the agreement your client signs online, the invoice and payment tracking are free on every plan. Find clients. Win deals. Get paid.",
  },
  {
    q: "Who is DealInSec for?",
    a: "People who sell services to clients: freelance web developers, designers, digital marketers and SEO consultants, independent consultants and other solo service providers, and small agencies of about 1 to 10 people (web development, software services, digital marketing, SEO, growth, AI automation, content and lead generation), in India and abroad. Pro includes up to 3 team members and Agency up to 10; it is not built for large sales teams.",
  },
  {
    q: "Does DealInSec work on my phone?",
    a: "Yes. DealInSec runs in the browser on a phone, tablet or laptop, and every screen adjusts to the device. You can add it to your phone's home screen and open it like an app; there is nothing to download from an app store. It is built to be simple: you describe the clients you want in plain words and follow one clear step at a time.",
  },
  {
    q: "How do I find clients as a freelancer in India?",
    a: `Describe the clients you want (D2C brands in Bengaluru, dental clinics in Pune, SaaS startups in the US) and where, confirm the profile DealInSec reads back, and Client Radar researches companies that fit, each with a dated reason to reach out and its source. Work the A-grade ones first, read the first message drafted from those facts, and send it from your own email with one press or from WhatsApp. If they don't reply, a short follow-up is written for you to send. The free plan includes ${OB.free.monthlyProspects} researched leads to try, with no card.`,
  },
  {
    q: "How does AI prospect research work?",
    a: `Client Radar searches the web for companies that match your profile, checks each company's own website, looks for recent, dated reasons to reach out and for named decision makers, and scores each company with its reasons. Each one gets a grade: A when it fits, has a recent reason to reach out and can be contacted, B when one of those is missing, C when it needs more research. It also notes gaps on their website, such as no online booking for a clinic or salon, or no WhatsApp button. Every fact shows its source and date; guesses are labelled as guesses. You choose who to save as a lead, and the AI drafts a first message from verified facts for you to read and edit. Searches are limited per plan and counted over a rolling ${OUTBOUND_WINDOW_DAYS} days.`,
  },
  {
    q: "Can DealInSec find local businesses in my city?",
    a: "Yes. Choose Local businesses, type the kind of business and the city (dentists in Siliguri, coaching institutes in Kota, cafes in Pune), and DealInSec lists matching businesses from Google Maps with their address, phone, website if listed, and a link to the listing. The listings are shown for that search and not kept in DealInSec: you choose which websites it researches, or save a business to Leads under the name you give it. One local search uses one Client Radar search. A listing without a website only means none is listed; it doesn't prove the business has no website or needs one.",
  },
  {
    q: "What do Nibo and Mika do?",
    a: `They are two AI helpers inside DealInSec. Nibo, the Lead Finder, researches companies that fit what you sell and saves the qualified ones to your leads with evidence. Mika, the Message Writer, writes a first message for each lead; you read it and send it from your own email with one press, or copy it or open it in Gmail or WhatsApp. They ask before anything that spends your allowance, and never send, pay or sign anything. The free plan includes ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days and Pro ${LG.pro.monthlyRuns}.`,
  },
  {
    q: "Does DealInSec send emails for me?",
    a: "Only when you press Send. The AI drafts a first message from what is known about the prospect; you read it and send it from your own connected email with one press, or copy it or open it in Gmail, WhatsApp, LinkedIn, Instagram or Facebook and send it there. After an email you sent with Send, a follow-up is written for you if they don't reply (two at most), and it waits for you too. Your do-not-contact list is checked before anything is drafted. Nothing is sent automatically, including follow-ups and payment reminders.",
  },
  {
    q: "Does DealInSec work with Gmail?",
    a: "Yes, for sending. In Settings → Email you connect your Gmail with a Google app password (or a Zoho or business email with its password), and every message you've read gets a Send button: it goes out from your own address, one email per press, within a daily limit. You can also approve a whole Bulk email at once and it goes out a few minutes apart, at most 30 a day. DealInSec never sends anything you haven't approved and never reads your inbox, so it can't see replies. If they don't reply, a short follow-up is written for you after 3 working days and one last one 5 working days later: you read it and press Send or Skip, and \"They replied\" stops them. You can also open any message in Gmail and send it there yourself.",
  },
  {
    q: "Is the deal-to-invoice flow really free?",
    a: "Yes, on every plan, with no monthly cap and no card: create a deal, send a quotation your client accepts online, generate the agreement they sign online, raise invoices and track what's paid, pending and overdue. Paid plans only buy more AI client research and AI drafts, and on Pro and Agency team seats. Top-up packs never apply to it.",
  },
  {
    q: "How are agreements, invoices and payments managed?",
    a: "The agreement is generated from the deal with your standard and custom terms, and your client signs it online through a link, with an audit record of who signed and when (electronic acceptance, not a certified digital signature). Invoices are generated from the agreement, as one invoice, an advance and a final payment, or milestones, and can never exceed it; your business and tax details are printed. Your client pays you directly; you mark each invoice paid and DealInSec shows what is paid, pending and overdue. It never collects or moves your client's money, and in-app invoices are not GST tax invoices. Protection Check flags risky or missing terms before you send.",
  },
  {
    q: "What is included in the free plan?",
    a: `Permanent and ₹0: the whole deal-to-invoice flow with no monthly cap; the lead pipeline; ${OB.free.monthlySearches} Client Radar search every ${OUTBOUND_WINDOW_DAYS} days, with up to ${OB.free.monthlyProspects} companies researched in depth; ${OB.free.monthlyDrafts} AI outreach drafts every ${OUTBOUND_WINDOW_DAYS} days; local business search from Google Maps; and ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days. No card is needed, in every country.`,
  },
  {
    q: "What do Starter, Pro and Agency unlock?",
    a: `Paid plans are priced in researched client leads. DealInSec Starter is ₹${PRICING.starterMonthlyInr} a month in India, for one person: up to ${OB.starter.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days, ${OB.starter.monthlyDrafts} AI outreach drafts and up to ${STARTER_SAVED_LEADS} saved leads. DealInSec Pro is ₹${PRICING.proMonthlyInr} a month in India: up to ${OB.pro.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days, ${OB.pro.monthlyDrafts} AI outreach drafts, more helper tasks, and up to ${PRO_INCLUDED_SEATS} team members. DealInSec Agency is ₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")} a month: up to ${OB.agency.monthlyProspects} researched leads, ${OB.agency.monthlyDrafts} drafts and up to ${AGENCY_INCLUDED_SEATS} team members. None has a separate fee for AI research or the CRM, and there is no annual plan. The deal-to-invoice flow is free for everyone, so a paid plan is about finding more clients, not unlocking the paperwork.`,
  },
  {
    q: "What happens when I reach my AI search limit?",
    a: `Searches are counted over a rolling ${OUTBOUND_WINDOW_DAYS} days, with at most 5 a day; a search that stopped before searching the web isn't counted. At the limit on Free you can upgrade, buy a top-up pack or wait; on a paid plan, searches free up as earlier ones pass ${OUTBOUND_WINDOW_DAYS} days, or a top-up pack covers the next ones right away. Only searching pauses: your leads, drafts and the whole deal-to-invoice flow keep working, and everything you already found stays in your workspace. Searching is never unlimited.`,
  },
  {
    q: "What are top-up packs?",
    a: "One-time credit packs of extra Client Radar searches or extra AI outreach drafts, for when your plan's allowance is used up before it frees up. Buy one in the app under Credits & usage (also on Plan & billing); the pack sizes, prices and validity are shown before you pay. Credits are spent only after your plan's own allowance, never renew, and stay yours if your plan ends. They add capacity to the same features and unlock nothing else.",
  },
  {
    q: "How do billing and cancellation work?",
    a: `Starter (₹${PRICING.starterMonthlyInr}), Pro (₹${PRICING.proMonthlyInr}) and Agency (₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")}) are paid for one month at a time, in rupees through Razorpay (UPI, cards or netbanking) by a workspace in India; DealInSec adds no tax on top. It is a one-time payment with no auto-debit, so there is nothing to cancel: if you don't pay again, the account returns to the free plan when the month ends and your records stay. Top-up packs are one-time too. The refund policy explains what applies to a purchase. Outside India, including the United States, paid plans can't be bought yet; the free plan is open everywhere.`,
  },
  {
    q: "Does DealInSec guarantee customers or verified contact details?",
    a: "No. DealInSec helps you research and organise potential clients; it does not guarantee clients, replies, meetings or sales. It is not a contact database: contact details are shown only when a company publishes them or a connected data provider returns them, they are not always available, and some markets have thinner coverage. Where the AI suggests a possible opportunity, that is labelled as an inference, not a fact.",
  },
  {
    q: "Can I use DealInSec with international clients?",
    a: "Yes. Client Radar can search the US, the UK, Canada, Australia, the UAE, India and other countries. You choose your own country and billing currency at sign-up, from 50 currencies, and your quotations, agreements and invoices use it; the tax field, bank labels, invoice numbering and agreement wording follow the country you work from. Your client can receive documents anywhere and sign the agreement online, or on paper, in which case you upload the signed copy.",
  },
  {
    q: "Can DealInSec create a deal from a client's message?",
    a: "Yes. Paste the client's email or brief and DealInSec drafts the deal from what was said: the client, scope, amount, dates and terms. Anything the message doesn't state is left as Not specified, nothing is created until you confirm it, and it never invents an amount. It is AI-assisted, so check the draft.",
  },
  {
    q: "Can a solo freelancer use DealInSec?",
    a: "Yes. Freelancers and solo consultants are a main audience and use the same workflow and pricing as small agencies: Client Radar to find companies that fit, Mika to draft the first message you approve, and the free deal-to-invoice flow when you win. It is not a marketplace: it finds and researches companies for you to contact, it does not hand you projects.",
  },
];
