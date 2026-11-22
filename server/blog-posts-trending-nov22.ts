/**
 * Four posts published 22 Nov 2026, chosen from Google Trends' seven-day "Trending now" lists (India and US, read the
 * same day) and kept only where the searcher could plausibly need DealInSec: freelancers and small agencies.
 *
 *  - "salesforce layoffs" / "qualcomm india layoffs" (20K+ searches each, India): first freelance client after a layoff
 *  - "us dollar to inr" (20K+, India): what a stronger rupee does to a dollar invoice
 *  - "mailchimp" (5K+, US): the sale to Bending Spoons, for freelancers who run client email
 *  - RBI's Export Declaration Form rule: not a trend itself, but the live rule change behind paid-from-abroad searches
 *
 * Rules these posts keep: unconfirmed numbers are called reported, legal and tax points rest on the text of the rule
 * where it could be read and say so where it could not, no forecasts, and no invented people: every worked figure is
 * labelled an example. DealInSec is described only as shared/product-facts.ts describes it.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 22 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;

const SRC = {
  btQualcomm: ext("https://www.businesstoday.in/technology/news/story/1000-qualcomm-jobs-at-risk-in-india-as-chipmaker-begins-layoffs-severance-details-emerge-566795-2026-11-11", "Business Today on Qualcomm"),
  sfBen: ext("https://www.salesforceben.com/more-salesforce-layoffs-just-three-months-after-last-wave/", "Salesforce Ben"),
  settlement: ext("https://www.pockethrms.com/guide/full-and-final-settlement/", "Pocket HRMS on final settlement"),
  fivePaisa: ext("https://www.5paisa.com/blog/rupee-recovery-past-93-us-dollar-20-november-2026", "5paisa"),
  unitedIndian: ext("https://www.theunitedindian.com/news/rupee-dollar-rate-today-november-20-2026", "The United Indian"),
  investing: ext("https://www.investing.com/currencies/usd-inr-historical-data", "Investing.com USD/INR history"),
  eefc: ext("https://taxguru.in/finance/eefc-accounts-indian-exporters-2026-rbi-conversion-deadline-fema-edf-gst-tax.html", "TaxGuru on EEFC accounts"),
  rbiRegs: ext("https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13277&Mode=0", "RBI: the 2026 export regulations (consolidated)"),
  rbiSep: ext("https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13714&Mode=0", "RBI: amendment of 22 September 2026"),
  rbiNov: ext("https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13750&Mode=0", "RBI: amendment of 2 November 2026"),
  rbiFaq: ext("https://www.rbi.org.in/Scripts/FAQDisplay.aspx", "RBI: FAQ list"),
  intuit8k: ext("https://www.sec.gov/Archives/edgar/data/896878/000119312526468834/d182669d8k.htm", "Intuit's filing with the SEC"),
  mcNotice: ext("https://mailchimp.com/newsroom/intuit-mailchimp-bendingspoons/", "Mailchimp's notice"),
  mcExport: ext("https://mailchimp.com/help/view-export-contacts/", "Mailchimp help: export contacts"),
  stocktitan: ext("https://www.stocktitan.net/articles/intuit-sells-mailchimp-bending-spoons-2026", "StockTitan"),
  techhacker: ext("https://thetechhacker.com/news/intuit-sells-mailchimp-bending-spoons-what-users-should-do/", "TheTechHacker"),
};

export function trendingNov22Posts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-22";
  return [
    /* ── Layoffs ──────────────────────────────────────────────────────────── */
    {
      slug: "laid-off-from-tech-first-freelance-client",
      cluster: "finding-clients",
      region: "IN",
      related: ["how-to-find-clients-as-a-freelancer-in-india", "how-to-get-clients-on-linkedin", "freelance-contract-terms"],
      title: "Laid Off From a Tech Job in India? How to Win Your First Freelance Client in 30 Days",
      metaTitle: "Laid Off From Tech? Get Your First Freelance Client",
      description:
        "Laid off from a tech job in India? What to secure in the first week, how to turn a salary into a day rate, who to write to, and a 30-day plan to one client.",
      date: D,
      readMins: 9,
      excerpt: "Salesforce and Qualcomm job cuts are in the news this week. If one reached you, here is a calm 30-day plan: secure your papers, set a rate, pick one offer, and write to the right twenty people.",
      hero: { src: "/blog/deal-thread-meeting.webp", alt: "People talking over a laptop at a table, for a guide to finding a first freelance client after a layoff", w: 1600, h: 1067 },
      faq: [
        { q: "Can I start freelancing straight after a layoff?", a: "Usually yes once your last working day has passed, but read your contract and severance letter first. Look for clauses on confidentiality, intellectual property, and contacting your former employer's clients or staff. If you are serving notice, check whether outside work is allowed until it ends. Ask a lawyer if a clause is unclear." },
        { q: "How long does it take to get a first freelance client?", a: "It varies a lot. People who already know you are the quickest route, because they don't need to be convinced you can do the work. Plan your savings for a few months without income rather than counting on a date." },
        { q: "How do I convert my salary into a freelance rate?", a: "Take the yearly income you need, add what an employer used to cover such as insurance, leave and gaps between projects, and divide by the days you can realistically bill, which is far fewer than 365. Then compare the result with what clients in your market pay." },
        { q: "When should my final settlement be paid in India?", a: "Section 17(2) of the Code on Wages, in force since 21 November 2025, says wages payable are due within two working days of removal, dismissal, retrenchment or resignation. Gratuity and provident fund follow their own timelines. Ask HR for each date in writing and take advice if money is late." },
      ],
      body: `<p class="lead">Two layoff stories filled Indian searches this week: Salesforce and Qualcomm. If one of them, or a quieter one, reached you, you don't need a motivational speech. You need a plan for the next 30 days. Freelancing is one option, not the only one, and you can do it while you look for a job.</p>

<div class="answer"><p><b>Quick answer:</b> In the first week after a tech layoff, get your papers and settlement in writing and read your contract before you contact anyone. Then set a day rate, choose one narrow thing to sell, and write personally to about twenty people who already know your work. Researched messages to companies come next. Keep applying for jobs at the same time.</p></div>

${takeaways(
  "<b>Paper first.</b> Settlement, relieving letter and severance terms in writing, before the laptop goes back.",
  "<b>Read your contract</b> for confidentiality, ownership of work and contacting old clients.",
  "A day rate is <b>not salary divided by 365</b>. You bill far fewer days than you work.",
  "Your first client is most likely <b>someone who has already seen your work</b>.",
  "Sell <b>one small, finishable thing</b>, not \"anything in software\".",
)}

<h2>What is actually confirmed about the layoffs</h2>
<p><b>Qualcomm:</b> the company's chief executive announced a "performance-focused" reduction in October. ${SRC.btQualcomm} reported that cuts in India began at Bengaluru on 9 November, with about 1,000 jobs at risk. Qualcomm has not published an India number, and some reports put it lower.</p>
<p><b>Salesforce:</b> ${SRC.sfBen}, citing Business Insider's view of internal messages, reported a new round around 17 November. Salesforce has not said how many people or which places are affected.</p>
<p>The rest of this guide doesn't depend on either number.</p>

<h2>Week 1: secure what you are owed</h2>
<ol>
<li><b>Ask for dates in writing.</b> Last working day, final settlement, leave encashment, bonus, unvested shares, notice pay. ${SRC.settlement} quotes section 17(2) of the Code on Wages: wages payable are due within two working days of removal, dismissal, retrenchment or resignation. Gratuity and provident fund have their own, longer timelines.</li>
<li><b>Don't sign under pressure.</b> Reports on the Qualcomm severance mention an extra payment for signing within days. Qualcomm hasn't confirmed it. Whatever your employer offers, read what you give up before you sign.</li>
<li><b>Collect documents.</b> Relieving and experience letters, payslips, tax certificates, provident fund details.</li>
<li><b>Check health cover.</b> Company insurance often stops on the last day. Ask, and price your own.</li>
<li><b>Take nothing that isn't yours.</b> No code, client lists, decks or chat exports. Write down what you achieved in general words instead.</li>
<li><b>Work out your runway:</b> savings plus severance, divided by what your household spends in a month.</li>
</ol>

__CTA1__

<h2>Week 2: turn your job into one offer and one rate</h2>
<h3>Choose one thing to sell</h3>
<p>"Full-stack developer available" makes the client do the thinking. Describe a problem, a result and a limit instead:</p>
<ul>
<li>"I find and fix the five slowest pages in your app, in two weeks."</li>
<li>"I clean up a messy Salesforce setup so your sales reports match."</li>
<li>"I set up test automation for your main sign-up and payment flows."</li>
</ul>
<p>Small offers are easier to approve, and they show a stranger how you work.</p>

<h3>Work out a day rate</h3>
<div class="callout tip"><p><b>Example, with made-up numbers</b>You want to replace a salary of ₹18,00,000. Add 25% for insurance, leave and gaps: ₹22,50,000. If you can bill 140 days a year, that is about ₹16,000 a day. Change the 25% and the 140 to fit your life.</p></div>
<p>Then check it against the market. <a href="/blog/how-much-to-charge-as-a-freelancer-in-india">How much to charge as a freelancer in India</a> has the full method, including when to price by project.</p>

<h2>Week 3: write to the twenty people who know your work</h2>
<p>Make a list: former managers who have moved on, colleagues now at smaller companies, vendors you worked beside, people from a community or college. Check your contract before adding anyone who was your employer's client.</p>
${h.tpl(1, "To someone you worked with", `Subject: A quick update, and a question

Hi {Name},

My role at {Company} ended this month. While I look at what's next, I'm taking on a few short projects.

You saw my work on {project you did together}. What I'm offering is narrow: {one-line offer, with a limit}.

Is that a problem for {their company} now, or for anyone you'd be comfortable introducing me to? If not, no reply needed, and I hope {something true about them} is going well.

{Your name}`, "Send these one at a time. Ask for an introduction only if you'd be happy to make one for them.")}
<p>LinkedIn helps once your profile says what you sell rather than what you lost. See <a href="/blog/how-to-get-clients-on-linkedin">how to get clients on LinkedIn</a>, and if you build apps, <a href="/blog/how-to-get-clients-as-an-app-developer">how to get clients as an app developer</a>.</p>

<h2>Week 4: research ten companies and write to each</h2>
<p>When your own network has answered, look outside it. Pick ten companies that fit your offer. For each, find one true, recent, public thing: a job advert open for months, a slow page, a new product, a funding note. Then write about that. Our guide to <a href="/blog/how-to-research-a-company-before-outreach">researching a company before outreach</a> takes about 15 minutes a company, and the <a href="/tools/cold-email-templates">cold email templates</a> give you a starting shape.</p>
<p>The slow part is the research, and that is what <a href="/">Client Radar</a> does: it finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. A first message can be drafted from those facts. You read it and send it yourself.</p>

<h2>Before you start the work: put it in writing</h2>
<p>The habits of employment can hurt you here. Nobody pays you on the 1st unless a document says so.</p>
<ul>
<li><b>Scope:</b> what is included, and what counts as extra.</li>
<li><b>Advance:</b> ask for part of the fee before you begin. <a href="/blog/advance-payment-terms">How to ask for an advance</a> has the wording.</li>
<li><b>Dates:</b> when you deliver and when they pay.</li>
<li><b>Ownership:</b> when the work becomes theirs. See <a href="/blog/freelance-contract-terms">freelance contract terms</a>.</li>
</ul>
<p>Put tax money aside from the first payment, and check whether <a href="/blog/advance-tax-for-freelancers-15-december-2026">the 15 December advance tax date</a> applies to you. A salary may have hidden this from you, because your employer deducted it.</p>

<h2>If freelancing turns out not to be for you</h2>
<p>That is a fine result. A month of writing to people, describing what you do in one line and finishing one small project is also good job-hunting. Set a date to review: what came in, what it paid per day, and whether you liked it.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Secure your papers, pick one offer, set a rate that covers the days you can't bill, and start with the people who have seen you work. One good client in a month is a strong start. If none arrives, the same messages are keeping your name in front of people who hire.</p>

${sources(SRC.btQualcomm, SRC.sfBen, SRC.settlement)}
${note("General information, not legal, tax or financial advice. Layoff details are as reported and largely unconfirmed by the companies. Qualcomm and Salesforce are trademarks of their owners; DealInSec is not affiliated with either.")}`
        .replace("__CTA1__", h.cta("Keep the search for clients in one place", "Leads, follow-up dates and the quotations you send live together in DealInSec. Free plan, no card."))
        .replace("__CTA2__", h.cta("Find ten companies worth writing to", "Describe the work you do and the clients you want. Client Radar researches matching companies and shows its sources. You send every message yourself. Free plan, no card.")),
    },

    /* ── Dollar to rupee ──────────────────────────────────────────────────── */
    {
      slug: "dollar-to-rupee-for-freelancers",
      cluster: "business",
      region: "IN",
      related: ["find-international-clients-from-india", "how-much-to-charge-as-a-freelancer-in-india", "freelance-payment-terms"],
      title: "Dollar to Rupee for Freelancers: What a Stronger Rupee Does to Your Invoice",
      metaTitle: "Dollar to Rupee for Freelancers: Protect Your Rate",
      description:
        "Dollar to rupee for freelancers: the rupee has moved from a 96.96 low to about 92.7, so a dollar invoice now brings less. Set a floor and review your price.",
      date: D,
      readMins: 8,
      excerpt: "The rupee has strengthened sharply in November, and a dollar invoice brings fewer rupees than it did in May. How much less, how to check what your bank kept, and the clause that protects your rate.",
      hero: { src: "/blog/quotation-format-review.webp", alt: "Reviewing invoices and figures at a desk, for a guide to dollar invoices and the rupee", w: 1600, h: 1068 },
      faq: [
        { q: "Is a stronger rupee bad for freelancers?", a: "If you are paid in dollars and spend in rupees, each invoice brings fewer rupees when the rupee strengthens. If you pay for software or hosting in dollars, those costs fall. What matters is the balance between the two, and whether your price leaves room for the rate to move." },
        { q: "Should I invoice foreign clients in dollars or rupees?", a: "Most foreign clients prefer their own currency, and it makes your price easy to compare. Invoicing in dollars means you carry the exchange risk. Invoicing in rupees moves that risk to the client, who may not want it. A middle path is a dollar price with a written right to review it if the rate moves by an agreed amount." },
        { q: "How do I know how much my bank or payment provider kept?", a: "Divide the rupees that reached you by the dollars invoiced. That is your real rate. Compare it with the mid-market rate for the same day. The gap is the exchange margin plus fees." },
        { q: "Can I keep my dollars and convert later?", a: "Some exporters use an EEFC foreign currency account. Guides say the balance generally has to be converted to rupees by the end of the following month, after approved uses. Ask your bank which rules apply to you before relying on it." },
      ],
      body: `<p class="lead">"US dollar to INR" was one of India's fast-rising business searches this week, and for freelancers it isn't idle curiosity. If your client pays in dollars, the same invoice brings noticeably fewer rupees than it did in May. Your work didn't change. The rate did.</p>

<div class="answer"><p><b>Quick answer:</b> On 20 November 2026 the rupee was at about 92.7 to the dollar, against a record low of 96.96 in late May. A $1,000 invoice is worth about ₹92,700 now, roughly ₹4,260 less. You can't control the rate, so set a rupee floor for your work, check what your bank keeps, shorten payment times, and write a review clause into longer contracts.</p></div>

${takeaways(
  "The rupee moved from <b>96.96</b> (late May low) to <b>94.19</b> (13 November) to <b>about 92.7</b> (20 November), as reported.",
  "On <b>$1,000</b> that is <b>about ₹4,260 less</b> than at the May low, before charges.",
  "Matching May's rupees would take an invoice of <b>about $1,046</b>.",
  "Check your <b>real rate</b>: rupees received divided by dollars invoiced.",
  "Put a <b>currency review clause</b> in any contract longer than about three months.",
)}

<h2>What happened to the rupee</h2>
<p>${SRC.fivePaisa} reported the rupee crossing 93 on 20 November for the first time since April. It put the record low at 96.96 in late May, quoting an analyst. ${SRC.unitedIndian} gave the 13 November close as 94.19, and ${SRC.investing} shows a close of about 92.7 on 20 November. The reasons given were foreign money flowing into Indian shares, exporters selling dollars and a softer dollar.</p>
<p>Nobody can tell you reliably where it goes next. This post makes no forecast, and your pricing shouldn't depend on one.</p>
${figure("dollar-invoice-rupees.svg", "The same 1,000 dollar invoice in rupees: 96,960 at the late May 2026 low, 94,190 on 13 November and 92,700 on 20 November, about 4,260 rupees less than in May")}

<h2>What your dollar invoice is worth now</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Invoice</th><th>At 96.96 (late May)</th><th>At 94.19 (13 Nov)</th><th>At 92.7 (20 Nov)</th><th>Change since May</th></tr></thead>
<tbody>
<tr><td>$500</td><td>₹48,480</td><td>₹47,095</td><td>₹46,350</td><td>−₹2,130</td></tr>
<tr><td>$1,000</td><td>₹96,960</td><td>₹94,190</td><td>₹92,700</td><td>−₹4,260</td></tr>
<tr><td>$2,000</td><td>₹1,93,920</td><td>₹1,88,380</td><td>₹1,85,400</td><td>−₹8,520</td></tr>
<tr><td>$5,000</td><td>₹4,84,800</td><td>₹4,70,950</td><td>₹4,63,500</td><td>−₹21,300</td></tr>
</tbody>
</table></div>
<p>May was an extreme. If you set your prices before the rupee fell, you may simply be back where you planned. If you set them this summer, look again.</p>

__CTA1__

<h2>Step 1: find your real rate</h2>
<p>The rate in the news is not the rate you get. Work it out from your last payment:</p>
<p><b>Rupees received ÷ dollars invoiced = your real rate.</b></p>
<div class="callout tip"><p><b>Example</b>You invoiced $1,000 and ₹90,900 reached your account on a day the mid-market rate was 92.70. Your real rate was 90.90. The gap of 1.80 rupees is about 1.9% of the invoice, or ₹1,800.</p></div>
<p>Do this for two or three payments. If the gap is large, ask your bank for its margin and compare providers. This is often an easier gain than raising your price.</p>

<h2>Step 2: set a rupee floor</h2>
<p>Decide the fewest rupees you'll accept for a piece of work, then turn it into dollars using a <b>cautious</b> rate, lower than today's. If your floor is ₹1,00,000, that is about $1,031 at 96.96 and about $1,079 at 92.7. Pricing at the lower number because the rate was kind in May is how a good month becomes a bad contract.</p>
<p><a href="/blog/how-much-to-charge-as-a-freelancer-in-india">How much to charge as a freelancer in India</a> explains how to find that floor.</p>

<h2>Step 3: shorten the time between work and money</h2>
<p>Between agreeing a price and receiving the money, the rate can move either way. The longer the gap, the more it can move.</p>
<ul>
<li>Take part of the fee <b>in advance</b>.</li>
<li>Bill at <b>milestones</b> instead of once at the end.</li>
<li>Offer <b>shorter terms</b>. <a href="/blog/freelance-payment-terms">Freelance payment terms</a> compares Net 15 and Net 30, and the <a href="/tools/invoice-due-date-calculator">due date calculator</a> gives the exact day.</li>
</ul>

<h2>Step 4: write a currency review clause</h2>
<p>For a monthly retainer or anything longer than about three months, agree in advance what happens if the rate moves a lot. It works in both directions, which is why clients accept it.</p>
${h.tpl(1, "Currency review clause", `Fees are stated in US dollars. They were set at a reference rate of {rate} rupees to one dollar on {date}, using {published source}.

If the rate from the same source differs from the reference rate by more than {5}% for {30} days in a row, either of us may ask to review the fee for future invoices. Invoices already sent are not changed.`, "Sample wording, not legal advice. Choose the percentage, days and source together.")}

<h2>Step 5: raise the price the right way</h2>
<p>"The rupee went up" is your problem, not your client's. A US client doesn't lose anything when the rupee strengthens, and won't see why the fee should change. So raise prices at a natural moment, such as a renewal or a new project, and for a reason they value: more scope, faster turnaround, better results.</p>
${h.tpl(2, "Price change at renewal", `Subject: Our next three months

Hi {Name},

Our agreement runs to {date}. Since we started, we've {result you can both see}.

From {date} my fee will be {new fee} a month, including {what's new or continuing}. I'm telling you now so you have time to plan.

Shall I send the updated agreement?

{Your name}`, "Send at least a month before the renewal.")}

<h2>What about keeping dollars?</h2>
<p>Some exporters hold an EEFC account in foreign currency. ${SRC.eefc} says a month's receipts generally have to be converted by the last day of the following month, after approved uses, so it isn't a place to wait for a better rate. Other rules apply to money from abroad too, including how soon it must arrive. They changed this autumn: see <a href="/blog/rbi-edf-rules-for-freelancers">RBI's EDF rule for freelancers</a>.</p>

<h2>Look at the other side: what you spend in dollars</h2>
<p>If you pay for hosting, design tools or AI subscriptions in dollars, a stronger rupee makes them cheaper. Add up a month of dollar costs and set it against the drop in your income. Your true exposure is the difference.</p>

<h2>More clients is also protection</h2>
<p>If one dollar client is most of your income, one exchange rate decides your year. Work in more than one currency, and some in rupees, softens that. <a href="/blog/find-international-clients-from-india">Finding international clients from India</a> covers the UK, Europe, Australia and the Gulf as well as the US. <a href="/">Client Radar</a> can research companies in any country you choose, with sources shown, and you send each message yourself.</p>

__CTA2__

<h2>The bottom line</h2>
<p>You can't set the rate. You can know your real one, set a floor, get paid sooner and agree a review clause. Do those four things and the next move in the rupee, in either direction, is a line in your spreadsheet rather than a shock.</p>

${sources(SRC.fivePaisa, SRC.unitedIndian, SRC.investing, SRC.eefc)}
${note("General information, not financial, tax or legal advice, and not a forecast. Rates are as reported by the sources named and differ slightly between them. Amounts are before bank, provider and tax deductions.")}`
        .replace("__CTA1__", h.cta("Know who has paid, and who is late", "Keep each client's agreement, invoices and payment status together in DealInSec. Free on every plan, no card."))
        .replace("__CTA2__", h.cta("Don't let one client decide your year", "Client Radar researches companies in the countries you choose and shows why each one fits. You send every message yourself. Free plan, no card.")),
    },

    /* ── RBI EDF ──────────────────────────────────────────────────────────── */
    {
      slug: "rbi-edf-rules-for-freelancers",
      cluster: "getting-paid",
      region: "IN",
      related: ["find-international-clients-from-india", "freelance-invoice-guide", "advance-payment-terms"],
      title: "RBI's EDF Rule for Freelancers: Do You Have to File Anything? (After the November 2026 Change)",
      metaTitle: "RBI EDF Rule for Freelancers: Do You Need to File?",
      description:
        "RBI's EDF rule for freelancers after the 2 November 2026 amendment: resident individuals are deemed to have filed. Who still files, dates and a checklist.",
      date: D,
      readMins: 8,
      excerpt: "Many articles still say every freelancer must file an export form each month. RBI changed that on 2 November. What the text says now, who still has to file by 30 November, and what to ask your bank.",
      hero: { src: "/blog/fake-quotation-check.webp", alt: "Writing notes by hand over documents, for a guide to the RBI export declaration form", w: 1600, h: 1068 },
      faq: [
        { q: "Do freelancers have to file the EDF with RBI?", a: "Under the amendment of 2 November 2026, a resident individual who exports services is deemed to have submitted the Export Declaration Form once they give their bank the payment information it needs to credit the money. The text sets no amount limit for individuals. That is different from being exempt: you still have to answer your bank." },
        { q: "What is the Rs 10 lakh limit in the EDF rule?", a: "It applies to exporters who are not resident individuals, such as companies, LLPs and partnership firms. They get the same deemed filing for an inward remittance of up to Rs 10 lakh. Above that, they file the form." },
        { q: "What is the EDF deadline for October 2026 invoices?", a: "For exporters who have to file, the form is due within 30 days after the end of the month in which the invoice was raised. For October invoices that is 30 November 2026." },
        { q: "How long do I have to receive money from a foreign client?", a: "Under the amended regulations, nine months from the invoice date for services, and twelve months if invoiced or settled in rupees. Your bank may extend this if you ask with reasons." },
        { q: "Is a sole proprietor treated as an individual for the EDF?", a: "The amendment defines a resident individual as a natural person resident in India and does not mention proprietorships. Many people read a proprietor as the individual, but that is an interpretation. Ask your bank in writing, and check RBI's FAQ." },
      ],
      body: `<p class="lead">Since 1 October, freelancers with foreign clients have been told they must file an RBI export form every month. Then, on 2 November, RBI changed the rule, and much of what you'll find in search still describes the old one. This is what the current text says, read from RBI's own notifications.</p>

<div class="answer"><p><b>Quick answer:</b> If you are a resident individual paid from abroad for services, you are deemed to have submitted the Export Declaration Form (EDF) once you give your bank the payment information it needs to credit the money. There is no amount limit for individuals. Companies, LLPs and partnership firms get that only for receipts up to ₹10 lakh; above it they file, and October invoices are due by 30 November 2026.</p></div>

${takeaways(
  "The change is dated <b>2 November 2026</b> and applies <b>from 1 October 2026</b>.",
  "Individuals are <b>deemed to have filed</b>, which isn't the same as exempt. <b>Answer your bank's questions.</b>",
  "Companies, LLPs and firms: deemed up to <b>₹10 lakh</b> per remittance, otherwise <b>file within 30 days after the invoice month</b>.",
  "Money for services should arrive within <b>nine months of the invoice date</b>.",
  "RBI lists an <b>FAQ dated 20 November 2026</b>. Read it before acting on any article, including this one.",
)}

<h2>What the EDF is, in plain words</h2>
<p>The Export Declaration Form tells your bank, and through it RBI, what you sold abroad and for how much, so the money can be matched when it arrives. Under the 2026 export regulations, in force since 1 October, it covers services as well as goods.</p>
<p>The rules are in ${SRC.rbiRegs}. They were amended on ${SRC.rbiSep.replace("RBI: amendment of ", "")} and again on ${SRC.rbiNov.replace("RBI: amendment of ", "")}.</p>
${figure("edf-freelancer-check.svg", "Which Export Declaration Form rule applies: a resident individual is deemed to have filed once the bank has the payment details, while a company, LLP or partnership files only for receipts above 10 lakh rupees")}

<h2>If you freelance as an individual</h2>
<p>The November amendment adds a definition: a "resident individual" is a person resident in India who is a natural person. It then says that person is deemed to have submitted the form when they give the bank the information needed for the payment to be credited. Three things follow:</p>
<ul>
<li><b>No separate monthly form,</b> on the wording of the amendment.</li>
<li><b>No amount limit.</b> The ₹10 lakh figure you may have seen is for others.</li>
<li><b>Your bank still matters.</b> The text doesn't list the information required, and each bank sets its own procedure. If it asks what a payment is for, reply, and keep a copy.</li>
</ul>
<p>The text doesn't say what happens if a bank never asks, so send the details yourself. There is a message you can copy below.</p>

<h2>If you bill through a company, LLP or partnership</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Amount received</th><th>What the rule says</th></tr></thead>
<tbody>
<tr><td>Up to ₹10 lakh, or the same in foreign currency</td><td>Deemed submitted once the bank has the information it needs</td></tr>
<tr><td>Above ₹10 lakh</td><td>File the form with your bank within 30 days after the end of the month you raised the invoice. One form can cover a month's invoices to several clients</td></tr>
</tbody>
</table></div>
<p>So for invoices raised in October 2026 the date is <b>30 November 2026</b>. Your bank may extend it if you ask with reasons. Software exporters may file through STPI instead.</p>

<h2>If you are a sole proprietor</h2>
<p>The amendment doesn't mention proprietorships. A proprietor isn't a separate legal person from the owner, so many people read them as the individual. That is an interpretation, not the text. Ask your bank to confirm in writing how it treats your account, especially if it is a current account in a business name.</p>

__CTA1__

<h2>How soon must the money arrive?</h2>
<p>The September amendment shortened the period. Under the regulations now:</p>
<ul>
<li><b>Services:</b> nine months from the invoice date.</li>
<li><b>Invoiced or settled in rupees:</b> twelve months from the invoice date.</li>
</ul>
<p>Older articles say 15 and 18 months. Your bank can extend the time if you give reasons. If a foreign client is late, chase early: <a href="/blog/how-to-follow-up-on-unpaid-invoice">how to follow up on an unpaid invoice</a> has the sequence, and <a href="/blog/advance-payment-terms">an advance</a> avoids much of the problem.</p>

<h2>Why articles disagree</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>You may read</th><th>What the current text says</th></tr></thead>
<tbody>
<tr><td>"Every freelancer must file an EDF each month"</td><td>True of the rule as first written. Changed for resident individuals on 2 November</td></tr>
<tr><td>"Freelancers are exempt"</td><td>Not exempt. Deemed to have submitted, once the bank has the information</td></tr>
<tr><td>"Individuals are fine only up to ₹10 lakh"</td><td>That limit is for exporters who aren't resident individuals</td></tr>
<tr><td>"You have 15 months to bring the money in"</td><td>Nine months for services since the September amendment</td></tr>
</tbody>
</table></div>

<h2>A checklist for this week</h2>
<ol>
<li><b>Decide who is billing:</b> you, your proprietorship, or a company.</li>
<li><b>Read RBI's FAQ dated 20 November</b> in ${SRC.rbiFaq}. We could see it listed but couldn't open the document, so nothing here relies on it.</li>
<li><b>Find your bank's procedure.</b> The regulations require banks to publish one.</li>
<li><b>Send your bank the details</b> of recent foreign payments if it hasn't asked.</li>
<li><b>Match every payment to an invoice</b> number, client, date and amount.</li>
<li><b>List anything unpaid after six months,</b> so nine doesn't surprise you.</li>
</ol>
${h.tpl(1, "To your bank", `Subject: Export of services: payment details for account ending {last 4 digits}

Dear {Bank / branch},

I am a resident individual providing {service} to clients outside India.

For the payment of {amount and currency} received on {date} from {client, country}: invoice {number} dated {date}, for {short description}.

Please confirm (1) that you have the information you need for this receipt under the FEMA (Export and Import of Goods and Services) Regulations, 2026, as amended on 2 November 2026, and (2) whether you need anything else from me for future receipts.

{Your name}
{Phone}`, "Don't put full account numbers in email. Use your bank's secure message box if it has one.")}

<h2>Keep the paperwork together</h2>
<p>Most of the trouble people have with a bank query is finding the papers. For each foreign client keep the agreement, each invoice, and the bank's advice of the payment. An invoice with a number, date, client address, description and currency answers most questions before they are asked; the <a href="/blog/freelance-invoice-guide">freelance invoice guide</a> lists every field, and the <a href="/tools/proforma-invoice-generator">proforma invoice generator</a> is useful when a client needs a document before paying an advance.</p>
<p>If the rate at which you're paid is the bigger worry this month, see <a href="/blog/dollar-to-rupee-for-freelancers">dollar to rupee for freelancers</a>.</p>

__CTA2__

<h2>The bottom line</h2>
<p>If you freelance in your own name, the November amendment takes away the monthly form but not the duty to tell your bank what a payment is for. If you bill through a company or firm, check any receipt above ₹10 lakh before 30 November. And because this rule changed twice in six weeks, check RBI's own page before relying on anything written earlier.</p>

${sources(SRC.rbiRegs, SRC.rbiSep, SRC.rbiNov, SRC.rbiFaq)}
${note("General information about RBI's regulations as read on 22 Nov 2026. Not legal, tax or banking advice. Rules and bank procedures change; confirm with your bank or a chartered accountant.")}`
        .replace("__CTA1__", h.cta("Know which foreign invoices are still unpaid", "Raise the invoice and see at a glance who hasn't paid and how late. Free on every plan, no card."))
        .replace("__CTA2__", h.cta("Keep the agreement, invoice and payment together", "DealInSec keeps each client's quotation, signed agreement, invoices and payment status on one deal. Free on every plan, no card.")),
    },

    /* ── Mailchimp sale ───────────────────────────────────────────────────── */
    {
      slug: "mailchimp-sale-bending-spoons-freelancers",
      cluster: "marketing",
      region: "IN",
      related: ["how-to-get-clients-as-an-email-marketer", "personalized-cold-email", "microsoft-365-outage-november-2026-lessons-for-freelancers"],
      title: "Mailchimp Is Being Sold to Bending Spoons: What to Do If You Run Email for Clients",
      metaTitle: "Mailchimp Sale to Bending Spoons: What to Do Now",
      description:
        "Mailchimp is being sold to Bending Spoons. What is confirmed, what isn't, and a calm checklist for freelancers who run client email: access, exports, consent.",
      date: D,
      readMins: 7,
      excerpt: "Intuit agreed on 19 November to sell Mailchimp. No price or plan change has been announced. What to back up now, what an export leaves out, and a note to send your clients.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop, notepad and coffee on a desk, for a guide to preparing client email accounts for the Mailchimp sale", w: 1600, h: 1067 },
      faq: [
        { q: "Is Mailchimp shutting down?", a: "No shutdown has been announced. Intuit agreed on 19 November 2026 to sell Mailchimp to Bending Spoons, with closing expected in early 2027 subject to approvals. Mailchimp says it remains part of Intuit until then." },
        { q: "Will Mailchimp prices go up after the sale?", a: "Neither company has announced any price or plan change. Some commentators expect changes because of what happened at other products Bending Spoons bought. Treat that as a reason to keep good backups, not as a fact about Mailchimp." },
        { q: "Should I move my clients off Mailchimp now?", a: "Not because of this news alone. Moving costs time and can hurt delivery if it is rushed. Back up, check who owns the account, and decide when there are real changes to compare." },
        { q: "What does a Mailchimp contact export leave out?", a: "According to Mailchimp's help page, exporting contacts gives you audience fields, marketing permissions, tags, notes and opt-in data. It does not include email report data such as opens and clicks, or purchase history. Only owners and admins can export an audience." },
      ],
      body: `<p class="lead">On 19 November, Intuit agreed to sell Mailchimp to Bending Spoons. "Mailchimp" jumped in US searches, and clients have started asking their freelancers whether to leave. If you run email for anyone, this is a week for backups and a calm message, not a migration.</p>

<div class="answer"><p><b>Quick answer:</b> Mailchimp is being sold to Bending Spoons for about $3.68 billion, with closing expected in early 2027. No price, plan or product change has been announced. Make sure your client owns the account, export contacts with their consent records, save reports and templates separately, and list every form and integration. Decide about moving only when there is a real change.</p></div>

${takeaways(
  "Announced <b>19 November 2026</b>; closing expected in <b>early 2027</b>, if regulators approve.",
  "<b>No price or plan change</b> has been announced by Intuit, Mailchimp or Bending Spoons.",
  "A contact export includes permissions and tags but <b>not opens, clicks or purchase history</b>.",
  "The biggest risk is usually <b>who owns the login</b>, not who owns the company.",
  "Clients are asking anyway, so <b>write to them first</b>.",
)}

<h2>What is confirmed about the Mailchimp sale</h2>
<ul>
<li><b>The deal:</b> ${SRC.intuit8k} gives a base price of $3.68 billion. About $368 million of that goes back into shares of Bending Spoons' parent company.</li>
<li><b>The past price:</b> Intuit completed its purchase of Mailchimp in November 2021 for about $12 billion.</li>
<li><b>Timing:</b> expected to close in early 2027, after regulatory approvals.</li>
<li><b>Until then:</b> ${SRC.mcNotice} says Mailchimp remains part of Intuit and customers should keep the same product and service.</li>
</ul>

<h2>What is not confirmed</h2>
<p>Everything about price, plans and features afterwards. Commentators point to earlier purchases by Bending Spoons: ${SRC.techhacker}, for example, describes staff cuts and a limit on free transfers at WeTransfer. Much of the sharpest commentary comes from companies selling competing email tools, so read it with that in mind. It may turn out right. It isn't a fact about Mailchimp yet.</p>
<p>Separately, Mailchimp's free plan is already small. ${SRC.stocktitan}, citing the pricing page in mid-November, puts it at 250 contacts and 500 emails a month. That was before the sale.</p>

__CTA1__

<h2>The five-step backup for each client account</h2>
<h3>1. Check who owns the account</h3>
<p>Log in and look at the users. Your client should be the owner, with their own email and their own card on file. If the account is in your name, agree a date to hand it over. This protects you as much as them.</p>
<h3>2. Export contacts, with consent records</h3>
<p>${SRC.mcExport} says an export covers audience fields, marketing permissions, tags, notes and opt-in data, as a CSV file. Only owners and admins can do it, and the file stays available for 30 days. Keep unsubscribed and cleaned contacts too: without them you could email someone who asked you to stop.</p>
<h3>3. Save what the export leaves out</h3>
<p>Opens, clicks and purchase history aren't in a contact export. Save the reports for your most important campaigns. Keep the text, images and HTML of your templates outside Mailchimp.</p>
<h3>4. Map the automations</h3>
<p>For each one: what starts it, who gets it, how long it waits, and what it sends. One page per automation is enough to rebuild it anywhere.</p>
<h3>5. List every connection</h3>
<p>Sign-up forms, pop-ups, landing pages, the online shop, the booking tool, and the domain settings that prove the emails are really from your client. These are what break in a rushed move.</p>
<div class="callout warn"><p><b>Contact lists are personal data</b>Store exports somewhere only the client and you can open, share them by a protected link and not as an attachment, and delete your copy when you no longer need it.</p></div>

<h2>What to tell clients this week</h2>
${h.tpl(1, "Note to a client", `Subject: Mailchimp's sale: what it means for {Business}

Hi {Name},

You may have seen that Intuit is selling Mailchimp to Bending Spoons. It's expected to close early next year. No change to prices or plans has been announced, so nothing needs to move today.

What I'm doing this week: checking that the account is in {Business}'s name, saving your contacts with their permissions, and writing down how your forms and automations work. Then we can move calmly if there's ever a good reason to.

I'll tell you if anything real changes.

{Your name}`, "Send before they ask. Only promise the checks you're going to do.")}

<h2>Should you move a client off Mailchimp?</h2>
<p>Ask four questions before anyone decides:</p>
<ol>
<li>What does the client pay now, and what would the same list cost elsewhere, at the size it will be in a year?</li>
<li>Which features do they really use?</li>
<li>Who will rebuild the forms and automations, and test them?</li>
<li>Can you move gradually, so delivery isn't hurt by a sudden change of sender?</li>
</ol>
<p>If the answer is still yes, it is a project, so quote it like one, with a scope and an end date. See <a href="/blog/scope-creep">how to keep scope from growing</a>.</p>

<h2>A fair way to offer this as a service</h2>
<p>An "email account health check" is a useful, honest, fixed-price piece of work at the moment: ownership, backup, automation map and a one-page report. Don't sell it on fear. Nothing is shutting down.</p>
<p>If email is your main service, <a href="/blog/how-to-get-clients-as-an-email-marketer">how to get clients as an email marketer</a> covers where to find them. <a href="/">Client Radar</a> can research companies that fit and show what it found on their own sites, with sources, so you write to a real situation. You send every message yourself. Agencies can see <a href="/for-digital-marketing-agencies">DealInSec for digital marketing agencies</a>.</p>

<h2>The wider lesson</h2>
<p>Any tool can be sold, fail for a day or change its price. Keep the things that are hard to rebuild, such as contacts, consent and how-it-works notes, somewhere you control. We made the same point about <a href="/blog/microsoft-365-outage-november-2026-lessons-for-freelancers">the Microsoft 365 outage</a>, and it applies to us as well: download the documents that matter from DealInSec too.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Mailchimp is changing owners, not closing. Put the account in the client's name, back up contacts with their permissions, save what exports miss, and tell clients before they ask. Then wait for facts.</p>

${sources(SRC.intuit8k, SRC.mcNotice, SRC.mcExport, SRC.stocktitan, SRC.techhacker)}
${note("Mailchimp and Intuit are trademarks of Intuit Inc.; Bending Spoons and other names belong to their owners. DealInSec is not affiliated with any of them, and is not an email marketing tool. Deal terms may change before closing.")}`
        .replace("__CTA1__", h.cta("Looking for email clients?", "Client Radar researches companies that fit your service, with sources and dates shown. You write, or let it draft, and you send it yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Turn one health check into a steady client list", "Find companies that fit, keep every lead and follow-up date in one place, and quote from the same record. Free plan, no card.")),
    },
  ];
}
