/**
 * Two more posts published 24 Nov 2026 (the second batch that day), chosen from Google Trends India (past 24 hours,
 * 48 hours and 7 days; business, technology and jobs lists, read at 11:14 IST) and kept only where the searcher could
 * plausibly need DealInSec. The bigger trends that day (Anthropic's share price, Nvidia's CEO, gold rates) were left out:
 * those searchers want prices, not a client-finding tool.
 *
 *  - "डिजिटल पेमेंट" (digital payment, rising) and the standing interest in UPI charges: what the postponed 0.4% UPI
 *    merchant fee would mean for freelancers paid by UPI. Facts come from the government's own FAQ (15 Sep 2026).
 *  - "24 november 2026 ko kya hai" (10K+, public holiday) and "is market open today" (20K+): whether a client's payment
 *    still arrives on a bank holiday. Facts come from RBI's NEFT and RTGS FAQs and its holiday matrix.
 *
 * Same rules as blog-posts-trending-nov22.ts: reported decisions are called reported, nothing is presented as in force
 * without a notification, no forecasts or investment advice, and no invented people. DealInSec is described only as
 * shared/product-facts.ts describes it (it records payments; it never collects or moves clients' money).
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 24 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;

const SRC = {
  mdrFaq: ext("https://financialservices.gov.in/sites/default/files/2026-09/FAQs---Merchant-Discount-Rate--MDR--on-Select-UPI--P2M--Transactions_0.pdf", "the government's FAQ on UPI MDR, 15 Sep 2026"),
  outlookMdr: ext("https://www.outlookmoney.com/banking/upi-mdr-charges-when-will-new-merchant-transaction-fees-take-effect", "Outlook Money, 11 Nov 2026"),
  mediasaheb: ext("https://mediasaheb.com/big-relief-for-upi-users-the-decision-to-impose-charges-on-digital-payments-is-likely-to-be-deferred-until-2027/", "Mediasaheb (Hindi), 20 Nov 2026"),
  rbiNeft: ext("https://www.rbi.org.in/Scripts/FAQView.aspx?Id=60", "RBI's NEFT FAQ, updated 20 Nov 2026"),
  rbiRtgs: ext("https://www.rbi.org.in/Scripts/FAQView.aspx?Id=65", "RBI's RTGS FAQ, updated 14 Oct 2026"),
  rbiHolidays: ext("https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx", "RBI's bank holiday list"),
  angelBank: ext("https://www.angelone.in/news/market-updates/bank-holidays-in-november-2026-check-the-complete-list-of-state-wise-closures-in-india", "Angel One, 31 Oct 2026"),
  angelMarket: ext("https://www.angelone.in/news/market-updates/stock-market-nse-bse-holidays-this-month-november-2026", "Angel One on market holidays"),
};

export function trendingNov24bPosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-24";
  return [
    /* ── UPI merchant fee ─────────────────────────────────────────────────── */
    {
      slug: "upi-charges-for-freelancers-0-4-percent-mdr",
      cluster: "getting-paid",
      region: "IN",
      related: ["freelance-payment-terms", "advance-payment-terms", "freelance-invoice-guide"],
      title: "UPI Charges for Freelancers: Will the 0.4% Merchant Fee Cut Your Client Payments?",
      metaTitle: "UPI Charges for Freelancers: Will the 0.4% Fee Hit You?",
      description:
        "UPI's 0.4% merchant fee was postponed and has no new start date. Who pays it, when a freelancer's UPI payments stay free, and how to take large payments.",
      date: D,
      readMins: 8,
      excerpt: "A 0.4% fee on some UPI payments above 2,000 rupees was due on 15 October and was postponed. If clients pay you by UPI, here is who would pay it, when your payments stay free, and how to handle large invoices.",
      hero: { src: "/blog/quotation-format-review.webp", alt: "Reviewing invoices and figures at a desk, for a guide to UPI charges for freelancers", w: 1600, h: 1068 },
      faq: [
        { q: "Is there a charge on UPI payments now?", a: "Not for consumers, and not yet for merchants either, as far as we could find. The 0.4% merchant fee was due on 15 October 2026. NPCI postponed it to after Diwali with a date to be announced, according to Outlook Money, and no date had been announced by 24 November. Check NPCI's or your bank's notices before you rely on this." },
        { q: "Will I pay a fee when a client pays me by UPI?", a: "Only if you receive the money as a merchant and the payment is above 2,000 rupees, once the fee starts. Person-to-person payments are free at any amount, and small merchants receiving up to 1 lakh rupees a month by QR into their own account pay nothing. Ask your bank or app whether your QR is set up as a merchant." },
        { q: "How much would the fee be on a large invoice?", a: "0.4% of the payment: 12 rupees on 3,000, 200 rupees on 50,000, and a cap of 300 rupees on any payment of 75,000 or more. These are the examples in the government's FAQ." },
        { q: "Can I add the UPI fee to my client's bill?", a: "No. The FAQ says merchants cannot pass the fee on to customers. If your costs change, set your price to cover them instead of adding a UPI surcharge." },
        { q: "Is a bank transfer cheaper than UPI for large payments?", a: "The 0.4% fee applies only to merchant UPI payments. RBI's FAQ says online NEFT is free for savings account customers, and other bank transfer charges are capped by RBI. Ask your bank what it charges on your account type." },
      ],
      body: `<p class="lead">UPI charges are one of the most searched money topics in India, and this week "digital payment" is rising again. The 0.4% fee on some UPI payments was due on 15 October and was postponed. If clients pay your invoices by UPI, here is what the fee is, who would pay it, and how to set up so a large client payment doesn't lose money it doesn't need to.</p>

<div class="answer"><p><b>Quick answer:</b> The fee isn't in force yet. It was due on 15 October 2026 and NPCI postponed it to after Diwali, with no new date announced by 24 November. When it starts, merchants pay 0.4% on UPI payments above ₹2,000, capped at ₹300 for ₹75,000 and above. Person-to-person payments stay free at any amount, and small merchants receiving up to ₹1 lakh a month by QR pay nothing. The fee can't be added to the customer's bill.</p></div>

${takeaways(
  "<b>Not in force yet.</b> Postponed from 15 October, no new date as of 24 November.",
  "<b>Person-to-person UPI stays free</b> at any amount, for both sides.",
  "Merchant payments above ₹2,000: <b>0.4%, capped at ₹300</b>.",
  "Small merchants up to <b>₹1 lakh a month</b> by QR: no fee at all.",
  "You <b>can't add a UPI surcharge</b> to your client's bill.",
)}

${figure("upi-merchant-fee-freelancers.svg", "Table of the UPI merchant fee: on a merchant QR, 0 rupees on 1,500, 12 on 3,000, 200 on 50,000 and a 300-rupee cap on 1 lakh; person-to-person payments are free at every amount; small merchants up to 1 lakh a month pay nothing; not in force yet")}

<h2>What the 0.4% UPI fee is</h2>
<p>The fee is a merchant discount rate, or MDR: a charge a business pays its bank on payments it receives. UPI merchant payments have had no MDR so far. According to ${SRC.mdrFaq}, published by the Department of Financial Services:</p>
<ul>
<li><b>Rate:</b> 0.4% on person-to-merchant (P2M) UPI payments above ₹2,000. Payments of ₹2,000 or less stay free.</li>
<li><b>Cap:</b> ₹300 per payment for ₹75,000 and above. A ₹1,00,000 payment costs ₹300, not ₹400.</li>
<li><b>Who pays:</b> the merchant. Consumers pay nothing, and UPI apps can't add a platform fee.</li>
<li><b>No surcharge:</b> merchants "cannot pass on MDR charges to customers".</li>
<li><b>Lower rates:</b> a flat ₹5 per payment above ₹2,000 for railways, telecom, insurance, fuel and utilities, and 0.02% for mutual funds and brokers. Recurring AutoPay mandates carry no fee.</li>
</ul>
<p>The FAQ's own examples: ₹12 on a ₹3,000 payment and ₹200 on ₹50,000. So the 0.4% applies to the whole amount once a payment is above ₹2,000, not just to the part above it.</p>

<h2>When it starts: postponed, no date yet</h2>
<p>The FAQ set 15 October 2026 as the start date. On 13 October NPCI postponed it to after Diwali, saying the new date would be announced separately, as ${SRC.outlookMdr} reported. We found no announced date by 24 November. One Hindi news site, ${SRC.mediasaheb}, citing other press reports, says the fee could be put off into 2027. That is a press report, not an official decision. Until NPCI or your bank announces a date, nothing is charged.</p>

__CTA1__

<h2>Does it apply to you? It depends on how clients pay you</h2>
<p>The fee depends on whether the money lands in a merchant account. The FAQ doesn't mention freelancers by name, so match your setup to its three categories:</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>How the client pays you</th><th>Category</th><th>Fee once it starts</th></tr></thead>
<tbody>
<tr><td>To your ordinary personal UPI ID, like a transfer between people</td><td>Person to person (P2P)</td><td><b>None</b>, at any amount. The FAQ: no charges for "any person transferring or receiving any amount"</td></tr>
<tr><td>By scanning a small-business QR that pays into your own account, up to ₹1 lakh a month</td><td>Small merchant (P2PM)</td><td><b>None</b>, at any amount. No GST registration needed for this</td></tr>
<tr><td>To a merchant or business QR from your bank, a business app or a payment gateway, or a small-merchant QR above ₹1 lakh a month for three months in a row</td><td>Merchant (P2M)</td><td><b>0.4%</b> on payments above ₹2,000, capped at ₹300</td></tr>
</tbody>
</table></div>
<p>If you aren't sure which one your QR is, ask your bank or the app that gave it to you. Under the FAQ, the fee applies only when your acquiring bank or app has classified you as a merchant. A small merchant moves to the merchant category after receiving more than ₹1 lakh a month by UPI for three months in a row.</p>
<div class="callout tip"><p><b>Example, with made-up numbers</b>A web designer on a business QR bills a client ₹60,000 and is paid by UPI. Once the fee starts, ₹240 goes to the bank. On ₹90,000 it would be ₹300, the cap. Over a year of such invoices it adds up, but it is still well below card fees, which the FAQ puts at 1.5% to 2.5% for credit cards.</p></div>

<h2>What to do now</h2>
<ol>
<li><b>Find out which category your QR is.</b> One question to your bank or payment app settles it.</li>
<li><b>Keep a monthly total of UPI receipts on your QR.</b> If you're a small merchant, three months above ₹1 lakh moves you into the fee category.</li>
<li><b>Price your work to cover payment costs.</b> You can't add a UPI surcharge, so build costs into your rate, as you would any other business expense. <a href="/blog/how-much-to-charge-as-a-freelancer-in-india">How much to charge</a> covers rate setting.</li>
<li><b>Offer bank transfer on large invoices.</b> The 0.4% applies only to merchant UPI. RBI's NEFT FAQ says online NEFT is free for savings account customers, and other bank transfer charges are capped by RBI. Ask your bank what applies to your account.</li>
<li><b>Put both options on your invoice.</b> Your UPI ID and your bank details (account name, number and IFSC) let the client choose. The <a href="/blog/freelance-invoice-guide">freelance invoice guide</a> lists what else to include.</li>
<li><b>Write payment terms down.</b> Due date, advance and how to pay belong in the agreement, not a chat. See <a href="/blog/freelance-payment-terms">freelance payment terms</a> and <a href="/blog/advance-payment-terms">how to ask for an advance</a>.</li>
</ol>

${h.tpl(1, "Payment line for your invoice or agreement", `How to pay
Bank transfer (NEFT / RTGS / IMPS): {Account name}, A/c {number}, IFSC {code}
UPI: {your UPI ID}
Payment due: {date}. Please share the transaction reference (UTR) once paid.`, "Giving both options lets a client choose the one that suits a large payment, and the reference number makes it easy to match the money to the invoice.")}

<h2>Don't let a fee change your rate in a hurry</h2>
<p>₹300 on a ₹1 lakh project is 0.3%. Late payments, unbilled work and clients who drift away cost far more. Spend your effort there: invoice on time, chase what is due with a <a href="/blog/payment-reminder-email">payment reminder</a>, and keep finding new clients so no single payment matters too much.</p>
<p>DealInSec helps with both ends. <a href="/">Client Radar</a> finds companies that match the clients you describe and shows what it found, with sources, and you send every message yourself. When you win the work, quotations, agreements, invoices and payment tracking are free on every plan. DealInSec records when an invoice is paid. It never collects or moves your clients' money, so it adds no payment fee.</p>

__CTA2__

<h2>The bottom line</h2>
<p>The 0.4% UPI merchant fee is postponed with no new date. When it starts, it applies only to merchant payments above ₹2,000, capped at ₹300, and never to person-to-person transfers or small merchants under ₹1 lakh a month. Check how your QR is set up, offer bank transfer on large invoices, and price your work to cover your costs.</p>

${sources(SRC.mdrFaq, SRC.outlookMdr, SRC.mediasaheb, SRC.rbiNeft)}
${note("General information, not tax, legal or financial advice. The rates are from the government's FAQ of 15 September 2026. The postponement is as reported by Outlook Money, and we could not read NPCI's own notice. Confirm the start date and your account's category with NPCI's notices or your bank. DealInSec is not affiliated with NPCI, RBI or the government.")}`
        .replace("__CTA1__", h.cta("Spend less time on payments, more on clients", "Describe the clients you want. Client Radar researches matching companies and shows its sources. You send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Track every invoice until it's paid", "Quotations, agreements, invoices and payment tracking are free on every plan. DealInSec records payments and never touches your clients' money. Free plan, no card.")),
    },

    /* ── Bank holiday payments ────────────────────────────────────────────── */
    {
      slug: "bank-holiday-client-payment-neft-upi-cheque",
      cluster: "getting-paid",
      region: "IN",
      related: ["how-to-follow-up-on-unpaid-invoice", "payment-reminder-message-to-client", "freelance-payment-terms"],
      title: "Bank Holiday Today: Will Your Client's Payment Still Reach You? NEFT, RTGS, UPI and Cheques",
      metaTitle: "Bank Holiday: Will Your Client's Payment Still Arrive?",
      description:
        "24 November 2026 is a bank holiday in many states. NEFT, RTGS and UPI still run every day, but cheques wait. What freelancers should do about client payments.",
      date: D,
      readMins: 6,
      excerpt: "Banks are shut in much of India today for Guru Nanak Jayanti and Karthika Purnima. Online transfers still run, cheques wait, and your client's accounts team may be off. What that means for a payment you're expecting.",
      hero: { src: "/blog/fake-quotation-check.webp", alt: "Writing notes by hand over documents, for a guide to client payments on a bank holiday", w: 1600, h: 1068 },
      faq: [
        { q: "Does NEFT work on a bank holiday?", a: "Yes. RBI's NEFT FAQ says NEFT is available round the clock on all days of the year, in half-hourly batches. A client can send a NEFT payment on a holiday and it should be credited the same day." },
        { q: "Does RTGS work on bank holidays?", a: "Yes. RBI's RTGS FAQ says RTGS has been available 24x7x365 since 14 December 2020." },
        { q: "Is a cheque cleared on a bank holiday?", a: "No. Cheque clearing needs a working day, so a cheque deposited on a bank holiday is processed on the next working day in that city." },
        { q: "Is 24 November 2026 a bank holiday?", a: "In many states, yes. RBI's holiday list marks 24 November for Guru Nanak Jayanti, Karthika Purnima and Rahas Purnima. States on Angel One's list include Delhi, Maharashtra, West Bengal, Uttar Pradesh, Telangana, Rajasthan and Madhya Pradesh. Karnataka, Tamil Nadu, Gujarat and Kerala are not on it. Check RBI's list for your city." },
        { q: "Is the stock market open on 24 November 2026?", a: "No. NSE and BSE are shut for equity trading on 24 November 2026, according to Angel One's list of market holidays." },
      ],
      body: `<p class="lead">"24 November 2026 ko kya hai" and "is market open today" are two of India's top searches this morning. Today is Guru Nanak Jayanti, and bank branches are shut in much of the country. If a client promised to pay your invoice today, here is what still works, what waits, and what to do.</p>

<div class="answer"><p><b>Quick answer:</b> Online payments still work on a bank holiday. RBI says NEFT and RTGS run 24x7 on every day of the year, and UPI and IMPS run round the clock too. Cheques wait for the next working day. The usual reason a holiday payment is late isn't the bank but the client's accounts team being off. Confirm the payment method, ask for the transaction reference, and follow up on the next working day.</p></div>

${takeaways(
  "<b>NEFT and RTGS run 24x7</b>, holidays included, according to RBI.",
  "<b>UPI and IMPS</b> work on holidays too.",
  "<b>Cheques wait</b> for the next working day.",
  "Today is a bank holiday in <b>many states, not all</b>.",
  "Holiday delays usually come from <b>the client's office</b>, not the bank.",
)}

<h2>Is today a bank holiday where you are?</h2>
<p>${SRC.rbiHolidays} marks 24 November 2026 for Guru Nanak Jayanti, Karthika Purnima and Rahas Purnima. Holidays are set state by state. According to ${SRC.angelBank}, branches are shut today in Delhi, Maharashtra, West Bengal, Uttar Pradesh, Madhya Pradesh, Rajasthan, Telangana, Odisha, Jharkhand, Chhattisgarh, Uttarakhand, Himachal Pradesh, Jammu and Kashmir, Chandigarh, Mizoram, Nagaland and Arunachal Pradesh. Karnataka, Tamil Nadu, Gujarat and Kerala aren't on the list, so branches there should be open. NSE and BSE are also shut for trading today, according to ${SRC.angelMarket}.</p>

<h2>What still works today</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Payment method</th><th>On a bank holiday</th></tr></thead>
<tbody>
<tr><td><b>NEFT</b></td><td>Works. Available "round the clock throughout the year on all days", in half-hourly batches, per ${SRC.rbiNeft}</td></tr>
<tr><td><b>RTGS</b></td><td>Works. Available 24x7x365 since 14 December 2020, per ${SRC.rbiRtgs}</td></tr>
<tr><td><b>UPI and IMPS</b></td><td>Work. Both run round the clock through mobile and internet banking</td></tr>
<tr><td><b>Cheque</b></td><td>Waits. Clearing needs a working day, so it moves on the next one</td></tr>
<tr><td><b>Branch work</b> (demand drafts, cash at the counter)</td><td>Waits for the branch to open</td></tr>
<tr><td><b>Payment from a client abroad</b></td><td>Ask your bank. Converting currency and issuing paperwork may wait for a working day</td></tr>
</tbody>
</table></div>

__CTA1__

<h2>Why a holiday payment is still late</h2>
<p>The money rails rarely cause the delay. People do:</p>
<ul>
<li><b>The client's accounts team is off.</b> Many companies run payments on set days. If today was that day, the run may move to tomorrow or later.</li>
<li><b>Approvals wait.</b> A payment that needs a second signature waits for whoever signs.</li>
<li><b>The client meant a cheque.</b> A cheque handed over today clears no earlier than the next working day.</li>
<li><b>Month-end is close.</b> Late November holidays push some payments into the next payment run.</li>
</ul>

<h2>What to do if you're expecting a payment</h2>
<ol>
<li><b>Ask how they're paying.</b> If it's online, it can arrive today. If it's a cheque, expect it to clear after the holiday.</li>
<li><b>Ask for the transaction reference.</b> For NEFT and RTGS it is the UTR number. Your bank can trace a payment with it.</li>
<li><b>Check your account before you chase.</b> A short "received, thank you" keeps the relationship warm.</li>
<li><b>If it doesn't arrive, follow up on the next working day.</b> Keep it short and specific. RBI's NEFT FAQ also notes a penal interest rule for a delayed credit, which your bank can explain if a sent payment truly goes missing.</li>
<li><b>Next time, invoice before the holiday.</b> Check RBI's holiday list for the month and send invoices a few working days earlier.</li>
</ol>

${h.tpl(1, "A friendly check on a payment due today", `Hi {Name},

Hope you're having a good holiday. Just checking on invoice {number} for {amount}, due today. Has it gone out?

If it's sent by NEFT, RTGS or UPI, could you share the reference number so I can match it? If it'll go after the holiday, that's fine too. Just let me know the date.

Thanks,
{Your name}`, "Send it once, politely, and wait until the next working day before following up again.")}
<p>If it is still unpaid after that, the <a href="/blog/how-to-follow-up-on-unpaid-invoice">unpaid invoice follow-up guide</a> has the next steps.</p>

<h2>Set up so holidays don't matter</h2>
<ul>
<li><b>Put bank details and UPI on every invoice.</b> Online payments ignore holidays. The <a href="/blog/freelance-invoice-guide">freelance invoice guide</a> lists what to include.</li>
<li><b>Agree a due date, not "on delivery".</b> <a href="/blog/freelance-payment-terms">Freelance payment terms</a> shows the wording.</li>
<li><b>Take an advance.</b> If part of the money is already in, a one-day delay is no worry. See <a href="/blog/advance-payment-terms">how to ask for an advance</a>.</li>
<li><b>Track what's paid and pending.</b> A list of open invoices with due dates tells you who to chase on the next working day.</li>
</ul>
<p>DealInSec keeps that list for you. Invoices, payment tracking and follow-up dates are free on every plan. DealInSec records when an invoice is paid. It never collects or moves your clients' money. When you need new clients, <a href="/">Client Radar</a> finds companies that match the clients you describe and shows its sources, and you send every message yourself.</p>

__CTA2__

<h2>The bottom line</h2>
<p>A bank holiday closes branches, not online payments. NEFT, RTGS, UPI and IMPS still work, and cheques wait for the next working day. If a payment due today doesn't arrive, ask for the reference number, check your account, and follow up politely on the next working day.</p>

${sources(SRC.rbiNeft, SRC.rbiRtgs, SRC.rbiHolidays, SRC.angelBank, SRC.angelMarket)}
${note("General information, not legal or financial advice. Holidays vary by state, and banks can change their own service hours. Check RBI's holiday list and your bank's notices. DealInSec is not affiliated with RBI, NPCI or any bank.")}`
        .replace("__CTA1__", h.cta("Know which invoices are due, and who to chase", "Invoices and payment tracking are free on every plan. DealInSec records payments and never touches your clients' money. Free plan, no card."))
        .replace("__CTA2__", h.cta("Fewer chases, more clients", "Describe the clients you want. Client Radar researches matching companies and shows its sources. You send every message yourself. Free plan, no card.")),
    },
  ];
}
