/**
 * Two posts published 29 Nov 2026 (second batch), from Google Trends India:
 *
 *  - "एचडीएफसी बैंक" (10K+, +500%, Business and Finance, 48h): HDFC Bank stops SMS alerts for UPI transactions of
 *    ₹500 or less from 1 Jan 2027, email alerts continue (IANS, 28 Nov 2026). Angle: freelancers confirming a client's
 *    payment from the bank, not from a screenshot or an SMS.
 *  - December searches ("డిసెంబర్" 5K+): the 31 December 2026 last day for a belated return for income earned in
 *    2025-26. Dates and fees from PwC's India tax summaries (last reviewed May 2026, after the Finance Act 2026) and
 *    CBDT Circular 7/2026 (audit cases only extended to 21 Nov; non-audit 31 Aug unchanged).
 *
 * Left out: sport, exams, gold and silver prices, Nvidia, the Flipkart CEO story, RBI's ATM and card directions (cash
 * withdrawals, not getting paid).
 *
 * Same rules as the earlier trending files: reports are called reports, no invented people, no tax advice beyond
 * "ask a CA", DealInSec described only as the one-link copy describes it. DealInSec does not detect payments: the
 * freelancer taps Advance received after seeing the money, which is exactly what the HDFC post tells them to check.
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
  ians: ext("https://www.socialnews.xyz/2026/11/28/hdfc-bank-to-stop-sms-alerts-for-upi-transactions-up-to-rs-500-from-jan-2027/", "IANS report, 28 Nov 2026"),
  pwcInd: ext("https://taxsummaries.pwc.com/India/Individual/Tax-administration", "PwC Worldwide Tax Summaries, India individual tax administration (reviewed 12 May 2026)"),
  pwcCorp: ext("https://taxsummaries.pwc.com/India/Corporate/Tax-administration", "PwC Worldwide Tax Summaries, India tax administration (reviewed 11 May 2026)"),
  cbdt: ext("https://incometaxindia.gov.in/documents/d/guest/circular-7-2026-pdf", "CBDT Circular 7/2026"),
};

export function trendingNov29bPosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-29";
  return [
    /* ── HDFC Bank UPI SMS alerts ─────────────────────────────────────────── */
    {
      slug: "hdfc-bank-upi-sms-alert-500-check-client-payment",
      cluster: "getting-paid",
      region: "IN",
      related: ["upi-charges-for-freelancers-0-4-percent-mdr", "bank-holiday-client-payment-neft-upi-cheque", "advance-payment-request-message"],
      title: "HDFC Bank Ends SMS Alerts for Small UPI Payments: How to Check a Client Paid",
      metaTitle: "HDFC Ends Small UPI SMS Alerts: Check Payments",
      description:
        "From 1 January 2027, HDFC Bank won't send SMS alerts for UPI payments of 500 rupees or less. What changes, and how to confirm a client really paid you.",
      date: D,
      readMins: 6,
      excerpt: "HDFC Bank has told customers it will stop SMS alerts for UPI transactions of 500 rupees or less from 1 January 2027, while email alerts continue. Here is what changes, and a simple way to confirm a client's payment without relying on an SMS or a screenshot.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop and phone on a desk, for a guide to checking a client's UPI payment", w: 1600, h: 1067 },
      faq: [
        { q: "Is HDFC Bank stopping SMS alerts for UPI?", a: "Only for UPI transactions of ₹500 or less, from 1 January 2027, according to an IANS report of 28 November 2026 based on the bank's message to customers. Transactions above ₹500 still get an instant SMS." },
        { q: "Will I still get email alerts from HDFC Bank for small UPI payments?", a: "Yes. The bank said email alerts continue for all UPI transactions, whatever the amount, and asked customers to keep their registered email up to date." },
        { q: "Do UPI payments of ₹500 or less still work?", a: "Yes. Only the SMS alert stops. The payments themselves are not restricted." },
        { q: "Why is HDFC Bank doing this?", a: "Reports say revised RBI rules on transaction alerts require banks to send an SMS for electronic transactions above ₹500, and let each bank decide for ₹500 or less, as long as it doesn't charge for those alerts." },
        { q: "How do I check a client really paid me by UPI?", a: "Look for the credit in your bank app or statement, not in a screenshot. Match the amount, time and payer's name, and if anything is unclear, ask for the 12-digit UPI reference number (UTR) and look it up in your bank's transaction history." },
      ],
      body: `<p class="lead">HDFC Bank is one of India's top business searches this week. The bank has told customers it will stop SMS alerts for small UPI transactions from 1 January 2027. Most client payments are well above ₹500, so for most freelancers this is a small change. It is still a good moment to fix a bigger habit: counting a payment as received because of a screenshot or an SMS, instead of checking your bank.</p>

<div class="answer"><p><b>Quick answer:</b> From 1 January 2027, HDFC Bank won't send SMS alerts for UPI transactions of ₹500 or less. Transactions above ₹500 still get an SMS, and email alerts continue for every UPI transaction, according to an IANS report of 28 November 2026. Payments still work as before. Before you start work on a client's advance, see the money in your bank app or statement, not in a screenshot.</p></div>

${takeaways(
  "From <b>1 January 2027</b>: no SMS for HDFC UPI transactions of <b>₹500 or less</b>.",
  "Above ₹500: <b>SMS continues</b>. Email alerts continue for <b>every</b> UPI transaction.",
  "Payments of ₹500 or less <b>still work</b>. Only the SMS stops.",
  "Keep your <b>registered email</b> up to date with the bank.",
  "Count a client's payment only when you see it <b>in your bank</b>.",
)}

<h2>What HDFC Bank is changing</h2>
<p>According to an ${SRC.ians} based on the bank's message to customers:</p>
<ul>
<li>From <b>1 January 2027</b>, HDFC Bank will no longer send SMS alerts for UPI transactions of <b>₹500 or less</b>.</li>
<li>UPI transactions <b>above ₹500</b> will still trigger an instant SMS.</li>
<li><b>Email alerts continue</b> for all UPI transactions, whatever the amount. The bank has asked customers to keep their registered email ID current.</li>
<li>The change follows revised RBI rules on transaction alerts. Banks must send an instant SMS for electronic transactions above ₹500. For ₹500 or less, each bank can decide, as long as it doesn't charge for those alerts.</li>
</ul>
<p>The report describes UPI transactions in general. If small client payments come into an HDFC account, assume their SMS may stop too, and check the bank's own message for the exact wording. Because the RBI rule covers every bank, other banks could make the same choice.</p>

${figure("hdfc-upi-sms-alerts-2027.svg", "Table of HDFC Bank UPI alerts from 1 January 2027: for 500 rupees or less the SMS stops and email continues; above 500 rupees both continue; plus four steps to check a client's payment in your bank")}

__CTA1__

<h2>Does this matter for freelancers?</h2>
<p>Mostly not for the payment itself. Advances and invoices are usually far above ₹500, so they still trigger an SMS. It matters in three smaller ways:</p>
<ul>
<li><b>Small payments.</b> A token booking amount, a short paid consultation or a small top-up from a client will arrive without an SMS. Watch your email or the bank app instead.</li>
<li><b>Your registered email.</b> If the email on your bank account is old or rarely checked, update it now through NetBanking, the bank's app or a branch.</li>
<li><b>Spotting problems.</b> Small, unexpected debits are often the first sign of misuse, and an email alert is easier to miss than an SMS. Check your account regularly.</li>
</ul>

<h2>How to confirm a client really paid</h2>
<p>An SMS was never proof, and a screenshot is even weaker: screenshots can be edited, and fake payment screenshots are a common trick. Before you start work on an advance, do this:</p>
<ol>
<li><b>See the credit in your bank.</b> Open your bank app or statement and find the incoming payment. A UPI app's history works too, as long as it shows money received into your account.</li>
<li><b>Match the details.</b> The amount, the date and time, and the payer's name should match what the client told you.</li>
<li><b>Use the UTR when in doubt.</b> Every UPI payment has a 12-digit reference number. Ask the client for it and look it up in your transaction history.</li>
<li><b>Wait for the money, not the message.</b> If it isn't in your account, it hasn't arrived, whatever the screenshot shows. Ask politely and wait before you start.</li>
</ol>

${h.tpl(1, "When the payment hasn't reached you yet", `Hi {Name},

Thanks for sending the advance. I can't see it in my account yet.

Could you share the 12-digit UPI reference number (UTR) from your payment app? I'll check it with my bank and start as soon as it shows.

{Your name}`, "Polite and specific. Most of the time it is a delay or a typo in the UPI ID, not bad faith.")}

<h2>Where DealInSec fits</h2>
<p>With DealInSec, the quote, the agreement and the advance go in one link. Your client opens it on their phone, accepts the quote, signs and pays the advance by UPI straight to you. DealInSec never touches the money and doesn't read your bank, so you stay in control: when you see the advance in your account, tap Advance received, and the advance and balance invoices are made for you. <a href="/blog/advance-payment-request-message">This advance request message</a> helps if a client needs a nudge.</p>

__CTA2__

<h2>The bottom line</h2>
<p>From 1 January 2027, HDFC Bank stops SMS alerts for UPI transactions of ₹500 or less, while email alerts continue and larger payments still get an SMS. For freelancers the bigger lesson is older than this change: a payment is received when it's in your bank, not when you get a message or a screenshot.</p>

${sources(SRC.ians)}
${note("General information, not banking or legal advice. The details are as reported by IANS from HDFC Bank's message to customers. Check the bank's own communication for the exact terms. DealInSec is not affiliated with HDFC Bank.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start work", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },

    /* ── Belated ITR by 31 December ───────────────────────────────────────── */
    {
      slug: "belated-itr-31-december-2026-freelancers",
      cluster: "business",
      region: "IN",
      related: ["advance-tax-for-freelancers-15-december-2026", "freelance-invoice-guide", "upi-charges-for-freelancers-0-4-percent-mdr"],
      title: "Missed Your ITR? The 31 December 2026 Deadline for Freelancers",
      metaTitle: "Belated ITR by 31 December: A Freelancer's Guide",
      description:
        "If you freelance and missed this year's return, 31 December 2026 is the last day for a belated ITR. The late fee, interest, and what you lose by filing late.",
      date: D,
      readMins: 7,
      excerpt: "If you freelance and haven't filed your return for income earned between April 2025 and March 2026, the last day for a belated return is 31 December 2026. Here is what filing late costs, what you lose, and a simple way to get it done this month.",
      hero: { src: "/blog/quotation-vs-proposal-discussion.webp", alt: "Two people going through papers together, for a guide to filing a belated income tax return", w: 1600, h: 1067 },
      faq: [
        { q: "What is the last date for a belated ITR this year?", a: "31 December 2026, for income earned between 1 April 2025 and 31 March 2026 (assessment year 2026-27), or earlier if the assessment is completed first." },
        { q: "What was the due date for freelancers this year?", a: "31 August 2026 for individuals with business or professional income whose accounts don't need an audit, after Budget 2026 moved it from 31 July. Audit cases were extended to 21 November 2026 by CBDT Circular 7/2026." },
        { q: "What is the late fee for a belated return?", a: "Up to ₹5,000, or ₹1,000 if your total income is ₹5 lakh or less. Interest of 1% a month is also charged on any tax still unpaid." },
        { q: "Can I choose the old tax regime in a belated return?", a: "If you have business or professional income, generally no: the choice to leave the new regime has to be made by the due date. Ask a chartered accountant about your case." },
        { q: "What if I miss 31 December too?", a: "You can still file an updated return (ITR-U) later, but you pay extra tax of 25% to 70% of the tax and interest due, depending on how late it is. It can't be used to claim a refund or report a loss." },
        { q: "Until when can I revise a return I already filed?", a: "31 March 2027, after the Finance Act 2026 extended the window. Revisions made after 31 December carry a fee of ₹1,000 if total income is up to ₹5 lakh, and ₹5,000 otherwise." },
      ],
      body: `<p class="lead">December is when late tax returns come back to mind, and searches for the month are rising. If you freelance and haven't filed your return for income earned between April 2025 and March 2026, 31 December 2026 is the last day for a belated return. After that, the only way is a costlier updated return. Here is what filing late costs and a simple way to get it done this month.</p>

<div class="answer"><p><b>Quick answer:</b> For income earned in 2025-26, a belated return can be filed until <b>31 December 2026</b>. Expect a late fee of up to ₹5,000 (₹1,000 if total income is ₹5 lakh or less), 1% a month interest on unpaid tax, no carrying forward of business losses and, with business income, no switch to the old regime. Miss 31 December and you can only file an updated return, with extra tax of 25% to 70%.</p></div>

${takeaways(
  "Last day for a <b>belated return</b>: <b>31 December 2026</b>.",
  "Late fee: <b>up to ₹5,000</b>, or <b>₹1,000</b> if income is ₹5 lakh or less.",
  "Plus <b>1% a month interest</b> on any tax still unpaid.",
  "Filing late can cost you <b>loss carry-forward</b> and the <b>old regime</b>.",
  "Revising a filed return: until <b>31 March 2027</b>, with a fee after 31 December.",
)}

<h2>The dates that apply this year</h2>
<p>These are for income earned between 1 April 2025 and 31 March 2026 (assessment year 2026-27), per ${SRC.pwcInd} and ${SRC.cbdt}:</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>What</th><th>Date</th><th>Notes</th></tr></thead>
<tbody>
<tr><td><b>Due date</b>, business or professional income, no audit</td><td>31 August 2026</td><td>Moved from 31 July by Budget 2026. Passed.</td></tr>
<tr><td><b>Due date</b>, audit cases</td><td>21 November 2026</td><td>Extended from 31 October by CBDT Circular 7/2026. Passed.</td></tr>
<tr><td><b>Belated return</b></td><td>31 December 2026</td><td>Or earlier if the assessment is completed first.</td></tr>
<tr><td><b>Revised return</b></td><td>31 March 2027</td><td>Fee if revised after 31 December.</td></tr>
<tr><td><b>Updated return (ITR-U)</b></td><td>Up to 48 months later</td><td>Extra 25% to 70% of tax and interest.</td></tr>
</tbody>
</table></div>

${figure("belated-itr-deadlines-2026.svg", "Timeline for income earned April 2025 to March 2026: due date 31 August 2026 passed; 31 December 2026 last day for a belated return with a late fee up to 5,000 rupees; 31 March 2027 last day to revise with a fee after 31 December; after that only an updated return with 25 to 70 percent extra tax")}

__CTA1__

<h2>What filing late costs you</h2>
<ul>
<li><b>Late fee.</b> Up to ₹5,000. If your total income is ₹5 lakh or less, it can't be more than ₹1,000.</li>
<li><b>Interest.</b> 1% a month on any tax still unpaid from the due date, on top of interest for missed advance tax instalments.</li>
<li><b>Losses.</b> A business loss can't be carried forward to later years if the return is filed late.</li>
<li><b>Tax regime.</b> The new regime is the default. With business or professional income, leaving it for the old regime has to be done by the due date, so a belated return is generally stuck with the new regime.</li>
</ul>
<p>For most freelancers with modest income and tax already covered by TDS, the late fee is the main cost. That's still much cheaper than waiting past 31 December.</p>

<h2>What if you miss 31 December too?</h2>
<p>After 31 December 2026, you can't file a belated return. The remaining route is an <b>updated return (ITR-U)</b>, which can be filed up to 48 months after the end of the assessment year, with extra tax of 25% of the tax and interest due if filed within the first 12 months, rising to 50%, 60% and 70% for later years. It can't be used to claim a refund or to report a loss. In short, file now.</p>

<h2>Filing it this month: a simple checklist</h2>
<ol>
<li><b>Total what clients paid you</b> between 1 April 2025 and 31 March 2026. Your invoices and bank statements are the record.</li>
<li><b>Check Form 26AS and the AIS</b> on the income tax portal. Clients who deducted TDS on your fees (usually under section 194J) should show there, and the credit reduces what you owe.</li>
<li><b>Pick the right form.</b> If your gross receipts are within the limit for presumptive taxation under section 44ADA, generally ₹75 lakh when almost all of it comes in by bank or UPI, you can declare 50% of receipts as income on ITR-4. Otherwise it's usually ITR-3.</li>
<li><b>Pay any tax due first</b>, with interest, then file and e-verify within 30 days.</li>
<li><b>Ask a chartered accountant</b> if you have foreign clients, losses, or income from more than one source. A few hundred rupees of advice can save the late fee several times over.</li>
</ol>

<h2>Make next year easier</h2>
<p>The hardest part of a late return is usually rebuilding a year of client payments from scattered chats and bank lines. Keep one invoice per payment as it happens. With DealInSec, your client accepts the quote, signs and pays the advance by UPI straight to you in one link. When you tap Advance received, the advance and balance invoices are made for you, so each deal's paperwork is in one place at tax time. The next date to watch is the <a href="/blog/advance-tax-for-freelancers-15-december-2026">15 December advance tax instalment</a>.</p>

__CTA2__

<h2>The bottom line</h2>
<p>If you freelance and haven't filed for 2025-26, 31 December 2026 is the last day for a belated return. The late fee is at most ₹5,000, or ₹1,000 on income of ₹5 lakh or less, and filing late can cost you loss carry-forward and the old regime. Missing 31 December as well is much more expensive. Gather your receipts, check your TDS, and file this month.</p>

${sources(SRC.pwcInd, SRC.pwcCorp, SRC.cbdt)}
${note("General information, not tax advice. The dates and fees are as summarised by PwC after the Finance Act 2026 and in CBDT's circular. Rules depend on your income and situation, so check the income tax portal and ask a chartered accountant before you file.")}`
        .replace("__CTA1__", h.cta("Get paid before you start work", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },
  ];
}
