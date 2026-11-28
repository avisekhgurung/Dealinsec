/**
 * Two posts published 29 Nov 2026 (third batch), for the month-end searches that spike every year in India
 * ("rules changing from 1 December", "December due dates", "GSTR-9 due date"). The day's live Google Trends were
 * already used in the earlier batches (HDFC SMS alerts, belated ITR) or off-topic (sport, exams, water cuts, a temple
 * festival, petrol prices).
 *
 *  - december-2026-due-dates-freelancers-india: 1 December changes per Business Today (26 Nov 2026, citing Mint):
 *    SBI Card 1% fee (notice of 27 Oct), RBI MPC 2-4 Dec, Aadhaar email update free in the app until 31 Dec; plus
 *    standard statutory dates (TDS 7th, GSTR-1 11th, GSTR-3B 20th, advance tax 15 Dec, belated ITR and GSTR-9 31 Dec).
 *  - gstr-9-2025-26-do-freelancers-need-to-file: GST portal shows 31 Dec 2026 (CAclubindia); Notification
 *    15/2025-CT exempts aggregate turnover up to ₹2 crore from FY 2024-25 onwards; GSTR-9C above ₹5 crore;
 *    Notification 07/2023-CT late fee for up to ₹5 crore: ₹25/day CGST capped at 0.02% of state turnover.
 *
 * Same rules as the earlier trending files: reports are called reports, no invented people, no tax advice beyond
 * "ask a CA", DealInSec described only as the one-link copy describes it.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 29 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;

const SRC = {
  bt: ext("https://www.businesstoday.in/personal-finance/story/6-money-changes-from-december-1-sbi-card-users-borrowers-investors-and-pensioners-need-to-know-these-updates-569753-2026-11-26", "Business Today, 26 Nov 2026"),
  cciPortal: ext("https://www.caclubindia.com/news/gst-portal-enables-gstr-9-and-gstr-9c-filing-for-fy-2025-26-26861.asp", "CAclubindia on GSTR-9 for 2025-26"),
  cciExempt: ext("https://www.caclubindia.com/news/cbic-exempts-small-taxpayers-from-filing-gst-annual-return-for-fy-2024-25-onwards-25469.asp", "CAclubindia on Notification 15/2025-Central Tax"),
  lateFee: ext("https://www.caclubindia.com/notice_circulars/rationalisation-of-late-fee-for-gstr-9-and-amnesty-to-gstr-9-non-filers-11125.asp", "Notification 07/2023-Central Tax"),
};

export function trendingNov29cPosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-29";
  return [
    /* ── December 2026 dates ──────────────────────────────────────────────── */
    {
      slug: "december-2026-due-dates-freelancers-india",
      cluster: "business",
      region: "IN",
      related: ["advance-tax-for-freelancers-15-december-2026", "belated-itr-31-december-2026-freelancers", "gstr-9-2025-26-do-freelancers-need-to-file"],
      title: "December 2026 for Freelancers in India: Due Dates and What Changes",
      metaTitle: "December 2026 Due Dates for Freelancers in India",
      description:
        "Every December 2026 date a freelancer in India should know: advance tax on 15 December, the 31 December deadlines, GST returns and the 1 December changes.",
      date: D,
      readMins: 6,
      excerpt: "December is the busiest month of the year for tax and paperwork. Here are the dates that matter to freelancers and small businesses in India, from the 1 December changes to the 31 December deadlines, and which ones you can ignore.",
      hero: { src: "/blog/deal-management-handshake.webp", alt: "Two people shaking hands over a desk, for a December 2026 calendar of due dates for freelancers", w: 1600, h: 1068 },
      faq: [
        { q: "What are the main tax dates for freelancers in December 2026?", a: "15 December for the third advance tax instalment, and 31 December for a belated income tax return for 2025-26. If you're registered for GST, your monthly returns are due on the 11th and 20th, and GSTR-9 on 31 December if your turnover is above ₹2 crore." },
        { q: "What changes from 1 December 2026?", a: "Business Today reported that SBI Card starts a 1% fee on transport transactions above ₹30,000 and on fuel spending above ₹50,000 in a billing cycle, and that SEBI's revised commodity margins apply. The RBI's policy meeting runs from 2 to 4 December." },
        { q: "Do I need to pay advance tax on 15 December?", a: "If your tax for the year after TDS will be ₹10,000 or more, yes: by 15 December you should have paid 75% of it in total. If you use presumptive taxation under section 44ADA, you can pay it all in one instalment by 15 March instead." },
        { q: "Is 25 December 2026 a bank holiday?", a: "Yes, Christmas falls on Friday 25 December and banks are closed. UPI, NEFT and RTGS keep working, so clients can still pay you." },
        { q: "Is updating my email in Aadhaar free?", a: "Until 31 December 2026, updating your email address through the official Aadhaar app is free, Business Today reported. Other Aadhaar updates aren't covered by that waiver." },
      ],
      body: `<p class="lead">December is the busiest month of the year for tax and paperwork, and searches for "December due dates" and "rules changing from 1 December" rise every year around now. Here are the dates that matter to freelancers and small businesses in India in December 2026, what changes from 1 December, and which ones you can safely ignore.</p>

<div class="answer"><p><b>Quick answer:</b> The two dates most freelancers need are <b>15 December</b> (third advance tax instalment) and <b>31 December</b> (last day for a belated income tax return for 2025-26). If you're registered for GST, monthly returns are due on the 11th and 20th, and GSTR-9 on 31 December only if your turnover is above ₹2 crore. From 1 December, SBI Card charges a 1% fee on large fuel and transport spends.</p></div>

${takeaways(
  "<b>15 December</b>: advance tax, 75% of the year's tax paid in all.",
  "<b>31 December</b>: last day for a belated ITR for 2025-26.",
  "<b>GSTR-9</b> is due 31 December, but <b>not needed up to ₹2 crore</b> turnover.",
  "<b>1 December</b>: SBI Card's 1% fee on big fuel and transport spends.",
  "<b>25 December</b> is a bank holiday, but UPI and NEFT keep working.",
)}

${figure("december-2026-freelancer-dates.svg", "Calendar of December 2026 for freelancers in India: 1 December SBI card fee, 2 to 4 December RBI meeting, 7 December TDS deposit, 11 and 20 December GST returns, 15 December advance tax, 25 December Christmas holiday, 31 December belated ITR, GSTR-9 and free Aadhaar email update ends")}

<h2>The December 2026 calendar</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Date</th><th>What</th><th>Who it's for</th></tr></thead>
<tbody>
<tr><td><b>1 Dec</b></td><td>SBI Card's 1% fee on large fuel and transport spends starts</td><td>SBI credit card holders</td></tr>
<tr><td><b>2–4 Dec</b></td><td>RBI monetary policy meeting</td><td>Anyone with a loan</td></tr>
<tr><td><b>7 Dec</b></td><td>Deposit TDS deducted in November</td><td>Only if you deduct TDS</td></tr>
<tr><td><b>11 Dec</b></td><td>GSTR-1 for November</td><td>Monthly GST filers</td></tr>
<tr><td><b>13 Dec</b></td><td>Invoice Furnishing Facility (IFF) for November, optional</td><td>Quarterly (QRMP) GST filers</td></tr>
<tr><td><b>15 Dec</b></td><td>Advance tax, third instalment</td><td>Tax after TDS of ₹10,000 or more</td></tr>
<tr><td><b>20 Dec</b></td><td>GSTR-3B for November</td><td>Monthly GST filers</td></tr>
<tr><td><b>25 Dec</b></td><td>GST payment for November (PMT-06). Christmas bank holiday</td><td>Quarterly GST filers; everyone</td></tr>
<tr><td><b>31 Dec</b></td><td>Belated ITR for 2025-26; GSTR-9; free Aadhaar email update ends</td><td>Late filers; GST turnover above ₹2 crore; everyone</td></tr>
</tbody>
</table></div>
<p>If you aren't registered for GST and don't deduct TDS, which is true of many freelancers, the only dates that apply to you are 15 and 31 December.</p>

__CTA1__

<h2>15 December: advance tax</h2>
<p>If your income tax for the year, after TDS your clients deducted, will be ₹10,000 or more, you pay it in instalments. By 15 December you should have paid <b>75% of the year's tax</b> in total. Missing it means interest of 1% a month on the shortfall. If you use presumptive taxation under section 44ADA, you can pay the whole year's tax in one go by 15 March instead. <a href="/blog/advance-tax-for-freelancers-15-december-2026">Our advance tax guide</a> walks through the numbers.</p>

<h2>31 December: three deadlines</h2>
<ul>
<li><b>Belated income tax return.</b> If you missed this year's due date for income earned in 2025-26, 31 December 2026 is the last day for a belated return, with a late fee of up to ₹5,000. See <a href="/blog/belated-itr-31-december-2026-freelancers">the belated ITR guide</a>.</li>
<li><b>GSTR-9.</b> The GST annual return for 2025-26 is due, but businesses with aggregate turnover up to ₹2 crore don't have to file it. See <a href="/blog/gstr-9-2025-26-do-freelancers-need-to-file">who needs to file GSTR-9</a>.</li>
<li><b>Aadhaar email update.</b> Updating your email address through the official Aadhaar app is free until 31 December, ${SRC.bt} reported. Other Aadhaar updates aren't covered.</li>
</ul>

<h2>What changes from 1 December</h2>
<p>According to ${SRC.bt}, citing Mint:</p>
<ul>
<li><b>SBI credit cards:</b> under the issuer's notice of 27 October, a 1% fee applies to single transport transactions above ₹30,000. For fuel, once spending passes ₹50,000 in a billing cycle, 1% is charged on the whole cycle's fuel spend, plus taxes. If you pay business travel or fuel on an SBI card, plan for it.</li>
<li><b>RBI policy, 2–4 December:</b> any change to the repo rate could change loan rates, depending on how lenders pass it on.</li>
<li><b>Commodity derivatives:</b> SEBI's revised minimum margins of 6% to 10% apply. This only matters if you trade commodities.</li>
</ul>

<h2>Getting paid over the holidays</h2>
<p>Christmas falls on Friday 25 December, so many offices close for a long weekend, and some clients pause payments until January. UPI, NEFT and RTGS keep working on bank holidays, so <a href="/blog/bank-holiday-client-payment-neft-upi-cheque">a holiday doesn't stop a client paying you</a>. The bigger risk is starting December work without an advance and then waiting into January for the money.</p>

${h.tpl(1, "Before the year-end break", `Hi {Name},

Quick note before the holidays: to start {project} before the break, I'll need the advance of ₹{amount} by {date}.

Once it's in, I'll begin and have {first deliverable} with you by {date}.

{Your name}`, "Send it early in December. Clients' finance teams slow down in the last week of the year.")}

<p>DealInSec puts the quote, the agreement and the advance in one link. Your client opens it on their phone, accepts the quote, signs and pays the advance by UPI straight to you, before the break. DealInSec never touches the money. When you tap Advance received, the advance and balance invoices are made for you, which also helps at tax time.</p>

__CTA2__

<h2>The bottom line</h2>
<p>For most freelancers in India, December 2026 comes down to two dates: advance tax on 15 December and, if you're behind, a belated return by 31 December. Add GST returns if you're registered, and GSTR-9 only above ₹2 crore turnover. Get December's advances in early, because the last week of the year is slow for payments.</p>

${sources(SRC.bt, SRC.cciPortal, SRC.cciExempt)}
${note("General information, not tax or financial advice. The 1 December changes are as reported by Business Today. Statutory dates can be extended by the government, so check the income tax and GST portals, and ask a chartered accountant about your own case. DealInSec is not affiliated with SBI, the RBI or UIDAI.")}`
        .replace("__CTA1__", h.cta("Get the advance before the holidays", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },

    /* ── GSTR-9 for 2025-26 ───────────────────────────────────────────────── */
    {
      slug: "gstr-9-2025-26-do-freelancers-need-to-file",
      cluster: "business",
      region: "IN",
      related: ["december-2026-due-dates-freelancers-india", "belated-itr-31-december-2026-freelancers", "freelance-invoice-guide"],
      title: "GSTR-9 for 2025-26: Do Freelancers Need to File by 31 December?",
      metaTitle: "GSTR-9 for 2025-26: Do Freelancers Need to File?",
      description:
        "GSTR-9 for 2025-26 is due on 31 December 2026, but turnover up to 2 crore rupees is exempt. Who has to file, the late fee, and a short checklist.",
      date: D,
      readMins: 6,
      excerpt: "The GST annual return for 2025-26 is due on 31 December 2026. Most freelancers and small businesses don't have to file it: turnover up to 2 crore rupees is exempt. Here is who has to file, what the late fee is, and what to check.",
      hero: { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A laptop with a spreadsheet open, for a guide to the GSTR-9 annual return", w: 1600, h: 1140 },
      faq: [
        { q: "What is the due date for GSTR-9 for 2025-26?", a: "31 December 2026, as shown on the GST portal, unless the government extends it." },
        { q: "Do I need to file GSTR-9 if my turnover is under ₹2 crore?", a: "No. Notification 15/2025-Central Tax exempts registered persons with aggregate turnover up to ₹2 crore in a financial year from filing the annual return, from 2024-25 onwards. Your monthly or quarterly returns still apply." },
        { q: "I'm a freelancer not registered for GST. Do I file GSTR-9?", a: "No. GSTR-9 is only for businesses registered under GST. Most freelancers providing services only need to register once their turnover crosses ₹20 lakh a year (₹10 lakh in some states)." },
        { q: "What is the late fee for GSTR-9?", a: "For turnover up to ₹5 crore, ₹25 a day under CGST, capped at 0.02% of turnover in the state, under Notification 07/2023-Central Tax. States usually charge the same under SGST, so ₹50 a day in all." },
        { q: "Who has to file GSTR-9C?", a: "Registered persons with aggregate turnover above ₹5 crore, who file the reconciliation statement with GSTR-9." },
      ],
      body: `<p class="lead">"GSTR-9 due date" is one of the searches that climb every December. The GST annual return for 2025-26 is due on <b>31 December 2026</b>. The good news for most freelancers and small businesses: if your turnover is up to ₹2 crore, you don't have to file it at all. Here is who does, what it costs to be late, and what to check if you're above the line.</p>

<div class="answer"><p><b>Quick answer:</b> GSTR-9 for 2025-26 is due on 31 December 2026. If your aggregate turnover for April 2025 to March 2026 was up to ₹2 crore, you're exempt under Notification 15/2025-Central Tax. Between ₹2 crore and ₹5 crore, file GSTR-9. Above ₹5 crore, file GSTR-9 and the GSTR-9C reconciliation. If you aren't registered for GST, none of this applies.</p></div>

${takeaways(
  "GSTR-9 for 2025-26 is due <b>31 December 2026</b>.",
  "Turnover <b>up to ₹2 crore</b>: <b>not required</b>.",
  "<b>₹2 crore to ₹5 crore</b>: file GSTR-9. <b>Above ₹5 crore</b>: GSTR-9 and 9C.",
  "Late fee up to ₹5 crore turnover: <b>₹25 a day under CGST</b>, capped.",
  "Not registered for GST? <b>It doesn't apply to you.</b>",
)}

${figure("gstr-9-who-files-2025-26.svg", "Who files GSTR-9 for 2025-26: up to 2 crore rupees turnover not required; 2 to 5 crore file GSTR-9 by 31 December, late fee 25 rupees a day under CGST; above 5 crore file GSTR-9 and 9C; not registered for GST, it doesn't apply")}

<h2>Who has to file GSTR-9 for 2025-26</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Your aggregate turnover, 2025-26</th><th>GSTR-9</th><th>GSTR-9C</th></tr></thead>
<tbody>
<tr><td>Not registered for GST</td><td>Not applicable</td><td>Not applicable</td></tr>
<tr><td>Up to ₹2 crore</td><td><b>Not required</b> (exempt)</td><td>No</td></tr>
<tr><td>₹2 crore to ₹5 crore</td><td><b>Required</b> by 31 December 2026</td><td>No</td></tr>
<tr><td>Above ₹5 crore</td><td><b>Required</b></td><td><b>Required</b></td></tr>
</tbody>
</table></div>
<p>The ₹2 crore exemption comes from Notification 15/2025-Central Tax of 17 September 2025, which applies from 2024-25 onwards, as ${SRC.cciExempt} explains. The 31 December 2026 due date is what the GST portal shows for 2025-26, according to ${SRC.cciPortal}. Aggregate turnover is counted across all your GST registrations under one PAN, including exempt and export supplies, and excluding the GST itself.</p>
<p>The exemption covers only the annual return. Your GSTR-1 and GSTR-3B, monthly or quarterly, are still due as usual.</p>

__CTA1__

<h2>What being late costs</h2>
<p>Under ${SRC.lateFee}, for businesses with turnover up to ₹5 crore, the late fee for GSTR-9 is <b>₹25 a day under CGST</b>, capped at 0.02% of turnover in the state. States usually charge the same under SGST, so it's ₹50 a day in all, capped at 0.04%. Bigger businesses pay more per day. The fee keeps running until you file, so a late return is still better filed soon.</p>

<h2>If you have to file: a short checklist</h2>
<ol>
<li><b>Match your returns.</b> Total your GSTR-1 and GSTR-3B for April 2025 to March 2026 and compare them with your books.</li>
<li><b>Check input tax credit.</b> Compare the credit you claimed with what your suppliers reported, as shown in GSTR-2B.</li>
<li><b>Fix gaps first.</b> Any tax you under-paid during the year can be paid with the annual return. Talk to your CA before you do.</li>
<li><b>Match invoices to payments.</b> Every invoice you raised should be in GSTR-1, including advances where GST applied.</li>
<li><b>Start early.</b> The portal gets busy in the last week of December.</li>
</ol>

<h2>Freelancers below the line</h2>
<p>Most freelancers aren't registered for GST at all, because services only need registration once turnover crosses ₹20 lakh a year (₹10 lakh in some states). If you are registered and below ₹2 crore, there's no annual return to file. Your job is simply to keep monthly or quarterly returns on time and your invoices in order.</p>
<p>That's easier when each deal's paperwork is in one place. With DealInSec, your client accepts the quote, signs and pays the advance by UPI straight to you in one link. When you tap Advance received, the advance and balance invoices are made for you. DealInSec never touches the money. <a href="/blog/freelance-invoice-guide">The freelance invoice guide</a> covers what every invoice should show.</p>

__CTA2__

<h2>The bottom line</h2>
<p>GSTR-9 for 2025-26 is due on 31 December 2026, but if your aggregate turnover was up to ₹2 crore, you don't have to file it. Between ₹2 crore and ₹5 crore, file GSTR-9. Above ₹5 crore, add GSTR-9C. And if you aren't registered for GST, none of it applies.</p>

${sources(SRC.cciPortal, SRC.cciExempt, SRC.lateFee)}
${note("General information, not tax advice. The exemption and late fee are as set out in the notifications named above. The government can extend due dates or change exemptions, so check the GST portal and ask a chartered accountant about your own case.")}`
        .replace("__CTA1__", h.cta("Keep every deal's invoices in one place", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },
  ];
}
