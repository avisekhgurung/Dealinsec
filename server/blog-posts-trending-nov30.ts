/**
 * Two posts published 30 Nov 2026. Google Trends India that Sunday night was sport, Bigg Boss and exam answer keys;
 * the money story of the weekend was SBI Research's call (ANI, 29 Nov) for a 50 bps RBI hike on 4 December.
 *
 *  - rbi-rate-hike-4-december-2026-freelancers: repo 5.50% after the 25 bps hike of 7 Oct 2026 (first since Feb 2023,
 *    stance "calibrated tightening"; Drishti IAS); MPC 2-4 Dec, decision 4 Dec; Reuters poll 13-20 Nov: 56 of 61
 *    economists expect 25 bps to 5.75%, three no change, two 50 bps (IndexBox); SBI Research 50 bps to 6%, 6% terminal
 *    (ANI). EMI examples computed at 8.5% → 8.75% / 9.0%, assuming the full change is passed on.
 *  - inflation-6-percent-raise-freelance-rates-2027: MoSPI CPI release for October 2026 (12 Nov): 6.09% provisional,
 *    up from 5.54% in September; food 8.94%; base year 2024.
 *
 * Same rules as the earlier trending files: reports are called reports, forecasts are forecasts, no invented people,
 * no financial advice beyond general information, DealInSec described only as the one-link copy describes it.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 30 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;

const SRC = {
  ani: ext("https://aninews.in/news/business/rbi-likely-to-hike-repo-rate-by-50-bps-in-december-followed-by-extended-pause-sbi-research20261129184129/", "ANI on SBI Research, 29 Nov 2026"),
  poll: ext("https://www.indexbox.io/blog/rbi-expected-to-raise-key-rate-to-575-in-december-reuters-poll-shows/", "IndexBox on the Reuters poll"),
  oct: ext("https://www.drishtiias.com/daily-updates/daily-news-analysis/rbi-mpc-raises-repo-rate-to-5-50", "Drishti IAS on the October hike"),
  cpi: ext("https://www.mospi.gov.in/uploads/latestReleases/latest_release_1794478693814_7c90e80f-9e64-4aa4-b44a-1dc727b0fed9_Press_Release_of_CPI_for_October_2026_.pdf", "MoSPI CPI release for October 2026"),
};

export function trendingNov30Posts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-30";
  return [
    /* ── RBI decision on 4 December ───────────────────────────────────────── */
    {
      slug: "rbi-rate-hike-4-december-2026-freelancers",
      cluster: "business",
      region: "IN",
      related: ["inflation-6-percent-raise-freelance-rates-2027", "december-2026-due-dates-freelancers-india", "50-percent-advance-payment-terms"],
      title: "RBI Rate Hike Expected on 4 December 2026: What It Means for Freelancers",
      metaTitle: "RBI Rate Hike Expected 4 Dec: For Freelancers",
      description:
        "Most economists expect the RBI to raise the repo rate on 4 December 2026. What a hike means for your loans, your savings and your clients' payments.",
      date: D,
      readMins: 6,
      excerpt: "The RBI announces its rate decision on 4 December 2026, and most economists expect a hike. Here is what is expected, what it would do to your EMIs and savings, and why it matters for getting paid by clients.",
      hero: { src: "/blog/deal-thread-meeting.webp", alt: "People in a meeting discussing numbers, for a guide to the RBI's December 2026 rate decision", w: 1600, h: 1067 },
      faq: [
        { q: "When is the RBI policy decision in December 2026?", a: "The Monetary Policy Committee meets from 2 to 4 December 2026, and the decision is announced on 4 December." },
        { q: "Will the RBI raise the repo rate in December 2026?", a: "Nobody knows until 4 December, but most economists expect a hike. In a Reuters poll taken from 13 to 20 November, 56 of 61 economists expected a 25 basis point rise to 5.75%. SBI Research expects 50 basis points, to 6%." },
        { q: "What is the current repo rate?", a: "5.50%, after the RBI raised it by 25 basis points on 7 October 2026, its first hike since February 2023." },
        { q: "How much will my EMI go up if the repo rate rises?", a: "It depends on your loan and how your bank passes it on. As an example, on a ₹30 lakh, 20-year home loan at 8.5%, a 0.25% rise adds about ₹476 a month, and a 0.50% rise about ₹957, if the full change is passed on." },
        { q: "Why are rates going up?", a: "Retail inflation was 6.09% in October 2026, above the RBI's upper limit of 6%. Raising the repo rate makes borrowing dearer, which is meant to slow price rises." },
      ],
      body: `<p class="lead">On <b>4 December 2026</b> the Reserve Bank of India announces its next interest rate decision, and this time most economists expect rates to go <b>up</b>. If you're a freelancer with a home loan, a business loan or money in fixed deposits, or with clients who borrow to run their business, it touches you. Here is what's expected and what to do this week.</p>

<div class="answer"><p><b>Quick answer:</b> The repo rate is 5.50% after a hike in October. A Reuters poll found 56 of 61 economists expect a further 25 basis point rise to 5.75% on 4 December; SBI Research expects 50 basis points, to 6%. A hike would make floating-rate loans dearer over the following months and fixed deposits pay a little more. For freelancers, the bigger effect may be clients: dearer credit can mean tighter budgets and slower payments, so it's a good time to insist on advances.</p></div>

${takeaways(
  "Decision on <b>4 December</b>. Repo rate now <b>5.50%</b>.",
  "Most economists expect <b>+0.25%</b> to <b>5.75%</b>. SBI Research says <b>+0.50%</b>.",
  "Floating-rate <b>EMIs rise</b>; <b>FD rates</b> tend to rise too.",
  "Clients' credit gets dearer: <b>ask for advances</b>, shorten payment terms.",
  "These are <b>forecasts</b>. Check the RBI's decision on 4 December.",
)}

${figure("rbi-repo-rate-december-2026.svg", "The RBI repo rate: 5.25% before October 2026, raised to 5.50% on 7 October, decision due 4 December 2026 with most economists expecting 5.75% and SBI Research expecting 6%; example EMI change on a 30 lakh rupee, 20-year home loan at 8.5%: about 476 rupees more a month for a 0.25% rise and 957 rupees for 0.50%")}

<h2>What's expected on 4 December</h2>
<p>The RBI raised the repo rate by 25 basis points to 5.50% on 7 October 2026, its first increase since February 2023, and changed its stance to "calibrated tightening", according to ${SRC.oct}. Inflation has risen since: retail inflation was 6.09% in October, above the RBI's tolerance band of 2% to 6%.</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Forecast</th><th>Expected change</th><th>Repo rate after</th></tr></thead>
<tbody>
<tr><td>Reuters poll, 56 of 61 economists</td><td>+0.25%</td><td><b>5.75%</b></td></tr>
<tr><td>Reuters poll, 2 economists</td><td>+0.50%</td><td>6.00%</td></tr>
<tr><td>Reuters poll, 3 economists</td><td>No change</td><td>5.50%</td></tr>
<tr><td>SBI Research (29 November)</td><td>+0.50%</td><td><b>6.00%</b></td></tr>
</tbody>
</table></div>
<p>The poll figures are from ${SRC.poll}. SBI Research raised its own call from 25 to 50 basis points in a report on 29 November, and said it expects 6% to be the peak, as ${SRC.ani} reported. These are forecasts. The decision is the RBI's, on 4 December.</p>

<h2>Your loans: what a hike does to your EMI</h2>
<p>Most new floating-rate home loans in India are linked to the repo rate, so a hike usually reaches your EMI at the next reset, often within three months. Loans linked to a bank's MCLR move more slowly. Fixed-rate loans don't change. Here is what a rise could mean, if your bank passes the full change on:</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Loan, at 8.5% today</th><th>EMI now</th><th>+0.25%</th><th>+0.50%</th></tr></thead>
<tbody>
<tr><td>₹30 lakh home loan, 20 years</td><td>₹26,035</td><td>₹26,511 (+₹476)</td><td>₹26,992 (+₹957)</td></tr>
<tr><td>₹10 lakh business loan, 5 years</td><td>₹20,517</td><td>₹20,637 (+₹120)</td><td>₹20,758 (+₹241)</td></tr>
</tbody>
</table></div>
<p>Some banks keep the EMI the same and stretch the loan instead, which costs more in total. Ask your bank which it does, and if you have spare cash, a part-prepayment often saves more than it earns sitting in a savings account.</p>

__CTA1__

<h2>Your savings: a small upside</h2>
<p>When the repo rate rises, banks tend to raise fixed deposit rates too, though not always straight away or by the same amount. If you keep money aside for advance tax or a quiet month, as most freelancers should, it may earn a little more. Compare rates before you lock in a long deposit.</p>

<h2>Your clients: where it really bites</h2>
<p>Many of your clients run on credit: overdrafts, working-capital loans, business cards. When credit gets dearer, the first things to slow are new projects and supplier payments, and freelancers are suppliers. ${SRC.ani} noted SBI Research's concern that higher borrowing costs for retail and small business borrowers could weigh on growth. Three things help:</p>
<ul>
<li><b>Ask for an advance on every new project.</b> A client who pays an advance has the budget. See <a href="/blog/50-percent-advance-payment-terms">how to set advance terms</a>.</li>
<li><b>Shorten your payment terms.</b> Balance due on delivery, or within 7 days, rather than 30 or 45.</li>
<li><b>Price for inflation.</b> With prices rising about 6% a year, an unchanged rate is a pay cut. See <a href="/blog/inflation-6-percent-raise-freelance-rates-2027">how to raise your rates for 2027</a>.</li>
</ul>

${h.tpl(1, "Asking for an advance on new work", `Hi {Name},

Thanks for the go-ahead on {project}. To book the time, I take an advance of {advance %} (₹{amount}) before I start, with the balance on delivery.

Once it's in, I'll begin and send {first deliverable} by {date}.

{Your name}`, "Send it with the quote, not after the work has started.")}

<p>DealInSec puts the quote, the agreement and the advance in one link. Your client opens it on their phone, accepts the quote, signs and pays the advance by UPI straight to you. DealInSec never touches the money. When you tap Advance received, the advance and balance invoices are made for you.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Most economists expect the RBI to raise the repo rate on 4 December 2026, by 0.25% or possibly 0.50%. Check how your loans are linked, compare deposit rates, and protect your income where it's most exposed: take advances, keep payment terms short and update your prices.</p>

${sources(SRC.oct, SRC.poll, SRC.ani, SRC.cpi)}
${note("General information, not financial advice. The expected changes are forecasts reported by the sources named above; the RBI's decision on 4 December may differ. EMI figures are illustrations at the rates shown and assume the full change is passed on. Ask your bank or a financial adviser about your own loans. DealInSec is not affiliated with the RBI, SBI or Reuters.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },

    /* ── Inflation and raising rates ──────────────────────────────────────── */
    {
      slug: "inflation-6-percent-raise-freelance-rates-2027",
      cluster: "getting-paid",
      region: "IN",
      related: ["rbi-rate-hike-4-december-2026-freelancers", "scope-creep", "advance-payment-terms"],
      title: "Inflation Is Above 6%: How to Raise Your Freelance Rates for 2027",
      metaTitle: "Inflation Above 6%: Raise Your Freelance Rates",
      description:
        "Retail inflation in India hit 6.09% in October 2026. If your rates haven't changed, you've taken a pay cut. How much to raise, when, and what to say.",
      date: D,
      readMins: 7,
      excerpt: "Retail inflation in India reached 6.09% in October 2026, with food prices up almost 9%. If your rates are the same as last year, your income has quietly fallen. Here is how much to raise them, when, and the messages to send.",
      hero: { src: "/blog/fake-quotation-check.webp", alt: "Someone checking figures on a document, for a guide to raising freelance rates for inflation", w: 1600, h: 1068 },
      faq: [
        { q: "What is India's inflation rate in October 2026?", a: "Retail (CPI) inflation was 6.09% in October 2026, provisional, according to MoSPI's release of 12 November. It was 5.54% in September. Food inflation was 8.94%." },
        { q: "How much should I raise my freelance rates for inflation?", a: "At least enough to keep up with prices, so around 6% just to stand still. Many freelancers raise existing clients by 5% to 10% and quote new clients at their full new rate." },
        { q: "When should I tell clients about a rate increase?", a: "Give existing clients at least 30 days' notice. Telling them in early December for a change from 1 January works well. New quotes can use the new rate straight away." },
        { q: "What if a client says no to the new rate?", a: "Offer choices instead of a discount: the same price for a smaller scope, a longer commitment at a small saving, or payment up front. If none works, you may be better off spending that time on a client who pays the new rate." },
        { q: "Should I add a price review clause to my agreements?", a: "Yes. A line saying rates are reviewed once a year, with 30 days' notice, makes next year's conversation routine instead of awkward." },
      ],
      body: `<p class="lead">India's retail inflation reached <b>6.09%</b> in October 2026, above the RBI's 6% upper limit, with food prices up almost 9%. The RBI is expected to raise interest rates again on 4 December. If you charge clients the same as you did last year, your income hasn't stayed the same. It has fallen. Here is how to raise your rates for 2027 without losing the clients you want to keep.</p>

<div class="answer"><p><b>Quick answer:</b> With prices up about 6% in a year, an unchanged rate is roughly a 6% pay cut. Use your new rate on every new quote from today. Give existing clients 30 days' notice of a 5% to 10% increase from 1 January 2027. Put a "valid until" date on quotes, add a yearly review line to your agreements, and when a client pushes back, offer a smaller scope rather than a lower price.</p></div>

${takeaways(
  "CPI inflation: <b>6.09%</b> in October 2026; food <b>8.94%</b>.",
  "Same rate as last year = roughly a <b>6% pay cut</b>.",
  "New quotes: <b>new rate today</b>. Existing clients: <b>30 days' notice</b>.",
  "Trade <b>scope, not price</b>, when a client pushes back.",
  "Add a <b>yearly review line</b> so next year is routine.",
)}

<h2>What the numbers say</h2>
<p>According to the ${SRC.cpi}, released on 12 November, year-on-year retail inflation was <b>6.09%</b> in October 2026 (provisional), up from 5.54% in September. Food and beverages rose 8.94%. That's what you pay for groceries, rent rises, fuel and the tools you work with. The RBI raised its repo rate in October and is expected to raise it again on 4 December; see <a href="/blog/rbi-rate-hike-4-december-2026-freelancers">what the December decision means for freelancers</a>.</p>

<h2>What an unchanged rate costs you</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>What you charge</th><th>Today</th><th>+6% (keeping up)</th><th>+10%</th></tr></thead>
<tbody>
<tr><td>Website project</td><td>₹40,000</td><td>₹42,400</td><td>₹44,000</td></tr>
<tr><td>Monthly retainer</td><td>₹25,000</td><td>₹26,500</td><td>₹27,500</td></tr>
<tr><td>Hourly rate</td><td>₹1,500</td><td>₹1,590</td><td>₹1,650</td></tr>
</tbody>
</table></div>
<p>On a ₹25,000 retainer, not raising your rate costs about ₹18,000 over 2027 in buying power. Across several clients, that's a month's income.</p>

${figure("raise-rates-2027-steps.svg", "Raising freelance rates for 2027 in four steps: new rate on every new quote from today; 30 days' notice to existing clients for 1 January 2027; trade scope not price when a client pushes back; add a yearly review line to agreements. October 2026 retail inflation 6.09 percent")}

__CTA1__

<h2>How to raise your rates: five steps</h2>
<h3>1. Use the new rate on every new quote, today</h3>
<p>A new client has no "old price" to compare with. Quote your 2027 rate now. Put a "valid until" date on every quote, 15 or 30 days out, so a quote from today can't be accepted at today's price next spring.</p>

<h3>2. Give existing clients 30 days' notice</h3>
<p>Send it in early December for 1 January. Keep it short, give the date and the new figure, and don't over-explain. Most clients expect an annual increase; the ones who don't will remember that you told them early.</p>

<h3>3. Raise by a clear amount</h3>
<p>Somewhere between 5% and 10% for existing clients is common, enough to keep up with prices. If your skills or results have grown, you can go further with new clients than with old ones.</p>

<h3>4. Trade scope, not price</h3>
<p>If a client can't pay more, offer a smaller scope at the old price: fewer pages, fewer revisions, a slower turnaround. Discounting the same work trains clients to push back next year. Clear scope also keeps <a href="/blog/scope-creep">scope creep</a> in check.</p>

<h3>5. Make next year easy</h3>
<p>Add one line to your agreements: "Rates are reviewed once a year, with 30 days' notice." Then the next increase is something you agreed on, not a surprise.</p>

<h2>The messages to send</h2>
${h.tpl(1, "Telling an existing client about your 2027 rate", `Hi {Name},

A quick heads-up for planning: from 1 January 2027, my rate for {service} will be ₹{new amount}, up from ₹{old amount}.

Anything you book before then stays at the current rate. Thanks for working with me this year, and I'm looking forward to {next project} in 2027.

{Your name}`, "Send it in the first week of December, at least 30 days before the change.")}

${h.tpl(2, "When a client pushes back", `Hi {Name},

I understand. Budgets are tight for everyone right now.

To keep it at ₹{old amount}, I could {smaller scope: e.g. two revision rounds instead of three / a 10-day turnaround instead of 5}. Or, if you pay {three months} up front, I can hold the current rate until {date}.

Let me know which works better for you.

{Your name}`, "Offer two options, both of which you're happy with.")}

<p>DealInSec puts the quote, the agreement and the advance in one link. Your client sees each line of your new quote, accepts it, signs and pays the advance by UPI straight to you. DealInSec never touches the money. When you tap Advance received, the advance and balance invoices are made for you.</p>

__CTA2__

<h2>The bottom line</h2>
<p>With retail inflation at 6.09% and interest rates rising, standing still on price means earning less. Put your 2027 rate on every new quote today, give existing clients 30 days' notice for 1 January, offer a smaller scope instead of a discount, and write a yearly review into your agreements so you never have to have this conversation from scratch again.</p>

${sources(SRC.cpi, SRC.oct, SRC.poll)}
${note("General business information, not financial advice. Inflation figures are MoSPI's provisional numbers for October 2026. The rupee examples are illustrations, not market rates for any service.")}`
        .replace("__CTA1__", h.cta("Send your 2027 quote in one link", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },
  ];
}
