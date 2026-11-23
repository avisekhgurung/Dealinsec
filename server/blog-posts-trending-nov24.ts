/**
 * Two posts published 24 Nov 2026, chosen from Google Trends (India and US, past 48 hours and past 7 days, business,
 * jobs and technology lists, read the same night) and kept only where the searcher could plausibly need DealInSec.
 *
 *  - "epfo passbook" (100K+, India, 7 days) and "epfo micro-contributions uan linked proposal" (2K+): what EPFO's
 *    19 November board meeting means for someone who left a job to freelance
 *  - "sensex nifty stock market" (100K+, India, +1,000%) and the AI-stock selloff behind it: what a market fall does
 *    and doesn't mean for freelance client budgets
 *
 * Same rules as blog-posts-trending-nov22.ts: reported decisions are called reported, nothing is presented as in force
 * without a notification, no forecasts or investment advice, and no invented people. DealInSec is described only as
 * shared/product-facts.ts describes it.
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
  bt7: ext("https://www.businesstoday.in/latest/photo/epfo-cuts-pf-withdrawal-wait-to-2-months-7-major-changes-employees-must-know-568796-2026-11-20", "Business Today, 20 Nov 2026"),
  bsSwp: ext("https://www.business-standard.com/finance/personal-finance/epfo-changes-pf-withdrawal-rules-retirees-can-now-opt-for-monthly-payouts-126112000301_1.html", "Business Standard on monthly payouts"),
  outlook: ext("https://www.outlookmoney.com/retirement/epfo-proposes-monthly-withdrawal-plan-minimum-balance-requirement-reduced-to-10-per-cent", "Outlook Money, 19 Nov 2026"),
  miscw: ext("https://www.miscw.com/epfo-approves-monthly-pf-payouts-and-member-top-ups-but-top-up-system-is-not-yet-notified-157426.html", "MiscW on top-ups, 23 Nov 2026"),
  btOct: ext("https://www.businesstoday.in/personal-finance/retirement-planning/story/epf-members-can-withdraw-75-of-pf-immediately-after-job-loss-pension-after-36-months-epfo-clarifies-498526-2025-10-16", "Business Today on the October 2025 clarification"),
  passbook: ext("https://passbook.epfindia.gov.in/", "EPFO member passbook"),
  tribune: ext("https://www.tribuneindia.com/news/ai-bubble/sensex-plunges-1484-points-nifty-falls-1-75-by-closing-amid-high-profit-booking", "ANI via The Tribune, 23 Nov 2026"),
};

export function trendingNov24Posts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-24";
  return [
    /* ── EPFO ─────────────────────────────────────────────────────────────── */
    {
      slug: "epfo-changes-pf-after-leaving-job-to-freelance",
      cluster: "business",
      region: "IN",
      related: ["laid-off-from-tech-first-freelance-client", "advance-tax-for-freelancers-15-december-2026", "how-much-to-charge-as-a-freelancer-in-india"],
      title: "EPFO's November 2026 Changes: What Happens to Your PF When You Leave a Job to Freelance",
      metaTitle: "EPFO Changes Nov 2026: Your PF After Leaving a Job",
      description:
        "EPFO's board approved a two-month wait for full PF withdrawal after a job loss, down from twelve. What's in force, what isn't, and what freelancers should do.",
      date: D,
      readMins: 8,
      excerpt: "EPFO's board met on 19 November and approved faster PF withdrawals after a job loss, a lower minimum balance and voluntary top-ups. None of it has a start date yet. What it means if you have left a job to freelance.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop and papers on a desk, for a guide to provident fund after leaving a job to freelance", w: 1600, h: 1067 },
      faq: [
        { q: "Can I withdraw my full PF after two months of leaving a job?", a: "Not yet, as far as we could find. EPFO's board approved cutting the wait from twelve months to two at its meeting on 19 November 2026, according to news reports, but no start date had been announced by 24 November. Until EPFO notifies the change, the existing rule applies. Check the EPFO website or helpdesk before you file a claim." },
        { q: "Can a freelancer keep paying into EPF?", a: "Not today. EPF is built around an employer and an employee. The board has discussed letting members add money themselves through their UAN, but reports say that system has not been notified and its rules have not been published." },
        { q: "Does my PF keep earning interest after I leave a job?", a: "Generally yes while the account stays with EPFO, but the rules on long-unused accounts and on tax for interest earned after you leave a job are detailed. Ask EPFO or a chartered accountant about your own case before deciding to leave the money in or take it out." },
        { q: "Is PF withdrawal taxable?", a: "If your total service is under five years, a withdrawal is generally taxable and tax may be deducted at source above a threshold. Service with earlier employers usually counts if the accounts were transferred. Check the current rules with a chartered accountant." },
        { q: "How do I check my EPFO passbook?", a: "Log in to EPFO's member passbook site with your UAN and password, or use the UMANG app. Check that every employer's contributions appear and that old accounts are linked to your UAN." },
      ],
      body: `<p class="lead">"EPFO passbook" was one of India's biggest money searches this week, and the reason is a board meeting on 19 November. EPFO's trustees approved faster PF withdrawals after a job loss, a lower minimum balance and a way for members to add money themselves. If you have left a job to freelance, or are thinking about it, here is what changed, what hasn't yet, and what to do now.</p>

<div class="answer"><p><b>Quick answer:</b> EPFO's board approved cutting the wait for full PF withdrawal after a job loss from twelve months to two, and the minimum balance for partial withdrawals from 25% to 10%, according to news reports. Neither had a start date by 24 November 2026. Today you can still take up to 75% soon after leaving a job. Freelancers can't contribute to EPF on their own yet. Check your passbook now, link old accounts, and decide calmly whether to withdraw at all.</p></div>

${takeaways(
  "<b>Approved is not in force.</b> No start date has been announced for the November changes.",
  "Today: up to <b>75% soon after leaving a job</b>, the rest after twelve months out of work.",
  "Reported change: the rest after <b>two months</b>, and a <b>10%</b> minimum balance instead of 25%.",
  "Freelancers <b>can't pay into EPF</b> themselves yet. The top-up idea has no rules published.",
  "Withdrawing is a choice, not a deadline. <b>Taxes and lost interest</b> belong in the decision.",
)}

${figure("epfo-after-leaving-job.svg", "Comparison of EPFO rules after leaving a job: October 2025 allowed up to 75% at once and the rest after 12 months with a 25% minimum balance; the board's 19 November 2026 approval, as reported, makes it the rest after 2 months and a 10% minimum, with no start date yet")}

<h2>What EPFO's board decided on 19 November 2026</h2>
<p>The Central Board of Trustees, EPFO's top body, held its 240th meeting on 19 November, chaired by the Labour Minister. ${SRC.bt7}, ${SRC.outlook} and ${SRC.miscw} reported these decisions:</p>
<ul>
<li><b>Final PF withdrawal after a job loss:</b> the waiting period cut from twelve months to two.</li>
<li><b>Minimum balance:</b> the share of contributions you must leave in the account during partial withdrawals cut from 25% to 10%.</li>
<li><b>Monthly payouts for older members:</b> a voluntary plan to take the balance in instalments instead of all at once, first for members over 55. ${SRC.bsSwp} has the details.</li>
<li><b>Top-ups and micro-contributions:</b> a way for members, and in some reports customers' tips to gig workers, to add money through the UAN.</li>
</ul>
<p>The reports don't agree on everything. Outlook's article calls the minimum-balance change a proposal while its headline says it was reduced. Business Today calls the top-ups proposed, and MiscW says they were approved but not notified. All three agree on one point: <b>no start date has been announced</b>. Until EPFO publishes the change, the current rules apply.</p>

<h2>The rules today, if you have left a job</h2>
<p>EPFO's board changed the withdrawal rules in October 2025. After criticism, the Labour Ministry clarified that members can take up to 75% of their balance immediately after losing a job, and the remaining 25% after twelve months out of work, as ${SRC.btOct} reported. The pension part (EPS) has a longer wait, reported as 36 months. The November reports don't mention pension.</p>
<p>So if you left a job in, say, September, you can usually claim most of your PF now. The question for most new freelancers isn't "can I?" but "should I?".</p>

__CTA1__

<h2>Should you withdraw your PF to fund freelancing?</h2>
<p>Sometimes it's the right call, for example to clear an expensive loan. But think it through:</p>
<ol>
<li><b>It is retirement money.</b> Once spent, it is hard to rebuild, and EPF is one of the few places where your savings grow without you having to manage them.</li>
<li><b>Tax may apply.</b> A withdrawal is generally taxable if your total service is under five years, and tax may be deducted at source. Service at earlier employers usually counts if the accounts were transferred to your UAN.</li>
<li><b>Interest after you leave a job is a detail.</b> The balance generally keeps earning while it stays with EPFO, but interest earned after you stop working there may be taxable. A chartered accountant can tell you how it applies to you.</li>
<li><b>Runway is better built from income.</b> Three months of expenses set aside, and a first client paying an advance, are safer than emptying your PF.</li>
</ol>
<div class="callout tip"><p><b>Example, with made-up numbers</b>A designer leaves a job with ₹4,00,000 in PF and spends ₹50,000 a month. Taking 75% gives about six months of runway but leaves only the remainder for retirement. Keeping the PF and finding one client who pays ₹40,000 a month with an advance stretches savings far longer. The numbers are illustrations, not advice.</p></div>

<h2>What to do this week, whatever you decide</h2>
<ol>
<li><b>Open your passbook.</b> The ${SRC.passbook} or the UMANG app shows every employer's deposits. Check that the last months before you left appear.</li>
<li><b>Link old accounts.</b> If you have had several employers, make sure every PF account sits under one UAN. Unlinked accounts are the usual cause of rejected claims and broken service history.</li>
<li><b>Fix your KYC.</b> Aadhaar, PAN and the bank account must match your name exactly. A mismatch is the most common reason claims are delayed.</li>
<li><b>Keep your relieving letter and final payslip.</b> You may need the exact date you left.</li>
<li><b>Write down the date you left the job.</b> Whatever the waiting period turns out to be, it counts from then.</li>
</ol>

<h2>Can freelancers pay into EPF?</h2>
<p>Not today. EPF depends on an employer deducting and matching contributions, and a freelancer has clients, not an employer. The board has discussed UAN-linked voluntary contributions, which could one day let members add money themselves. Reports say how much, how often and who qualifies hasn't been published, and labour unions want platforms and the government to contribute too. Until there are rules, plan your retirement saving outside EPF. The usual options for self-employed people, such as PPF or NPS, are worth discussing with an adviser.</p>

<h2>The real protection: steady income</h2>
<p>The biggest risk when you leave a job isn't the PF rule. It is months without paid work. Three habits help most:</p>
<ul>
<li><b>Ask for an advance</b> before you start. <a href="/blog/advance-payment-terms">How to ask for an advance</a> has the wording.</li>
<li><b>Put tax aside from every payment.</b> No one deducts it for you now. Check whether <a href="/blog/advance-tax-for-freelancers-15-december-2026">the 15 December advance tax date</a> applies to you.</li>
<li><b>Keep finding clients while you're busy.</b> <a href="/blog/laid-off-from-tech-first-freelance-client">Our 30-day plan after a tech layoff</a> covers the first month, and <a href="/blog/how-much-to-charge-as-a-freelancer-in-india">how much to charge</a> covers your rate.</li>
</ul>
<p>DealInSec helps with the third. <a href="/">Client Radar</a> finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. You keep leads and follow-up dates in one place and send every message yourself.</p>

__CTA2__

<h2>The bottom line</h2>
<p>EPFO approved faster withdrawals and a lower minimum balance on 19 November, but nothing has a start date yet. Today you can usually take up to 75% soon after leaving a job. Check your passbook, link old accounts, fix your KYC, and treat PF as the last source of runway, not the first.</p>

${sources(SRC.bt7, SRC.outlook, SRC.miscw, SRC.bsSwp, SRC.btOct, SRC.passbook)}
${note("General information, not tax, legal or financial advice. The November 2026 decisions are as reported by the news outlets above. We could not read EPFO's own notice of the meeting, and EPFO's October 2025 press notes no longer load on its website. Check EPFO's website or helpdesk, and a chartered accountant, before you file a claim. DealInSec is not affiliated with EPFO.")}`
        .replace("__CTA1__", h.cta("Build runway from clients, not your PF", "Describe the clients you want. Client Radar researches matching companies and shows its sources. You send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Keep your first clients in one place", "Leads, follow-up dates, quotations and invoices live together in DealInSec. Free plan, no card.")),
    },

    /* ── Market fall ──────────────────────────────────────────────────────── */
    {
      slug: "stock-market-fall-freelance-client-budgets",
      cluster: "finding-clients",
      region: "IN",
      related: ["year-end-budgets-best-time-to-pitch-clients", "advance-payment-terms", "client-not-paying"],
      title: "Stock Market Fall: Will Clients Cut Freelance Budgets? What to Do This Week",
      metaTitle: "Stock Market Fall: Will Clients Cut Freelance Budgets?",
      description:
        "The Sensex fell 1.77% on 23 November 2026. What a market fall does and doesn't mean for freelance clients, and six steps to protect your income this week.",
      date: D,
      readMins: 7,
      excerpt: "Indian shares fell sharply on 23 November, after a global sell-off in AI stocks. A falling market rarely cancels next month's project. Here is how to tell which clients may pause, and what to do now.",
      hero: { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A laptop showing figures, for a guide to freelance client budgets after a stock market fall", w: 1600, h: 1140 },
      faq: [
        { q: "Does a stock market fall mean clients will cut freelance work?", a: "Not by itself. Most small and mid-sized clients set budgets from their own sales and plans, not from the daily index. A long slowdown in their own business is what cuts budgets. Watch your clients' signals, such as slower replies, smaller briefs and later payments, rather than the Sensex." },
        { q: "Which clients are most likely to pause spending?", a: "Usually those whose income depends on raising money or on market activity: early-stage startups between funding rounds, and firms tied to trading, lending or property. Businesses selling everyday products and services to their own customers tend to change budgets more slowly." },
        { q: "Should I lower my rates when the market falls?", a: "Usually not as a first move. A smaller first project, a shorter scope or a phased payment keeps your rate intact and lowers the client's risk. Discounts are hard to undo once the market recovers." },
        { q: "Should I move my savings when the market falls?", a: "That is an investment decision, and we don't give investment advice. Talk to a registered adviser. This guide is only about your freelance clients and income." },
      ],
      body: `<p class="lead">Searches for the Sensex and Nifty jumped more than tenfold in India this week, after a sharp fall on Monday. If you freelance or run a small agency, the question behind the screen is simple: will clients stop spending? Usually not because of one bad day. But a fall is a good reason to check how exposed your income is.</p>

<div class="answer"><p><b>Quick answer:</b> On 23 November 2026 the Sensex closed 1.77% lower and the Nifty 1.75% lower, after a global sell-off driven by worries about an AI bubble. One day's fall rarely changes a client's budget. Clients cut spending when their own business slows. This week, check how much of your income depends on one client, invoice everything that is due, ask for advances on new work, and keep pitching smaller first projects.</p></div>

${takeaways(
  "<b>The index isn't your client.</b> Budgets follow the client's own sales and plans.",
  "Clients tied to <b>fundraising, trading, lending or property</b> tend to pause first.",
  "If one client is <b>more than about a third</b> of your income, start finding the next one now.",
  "<b>Invoice what's due today</b> and ask for advances on new work.",
  "Protect your rate with <b>smaller first projects</b>, not discounts.",
)}

<h2>What happened on 23 November</h2>
<p>According to ${SRC.tribune}, the Sensex fell 1,483.72 points to 82,435.99 and the Nifty fell 450.95 points to 25,349.65. The report blamed a global sell-off over worries about an AI bubble and tighter US monetary policy, heavy selling in bank and metal shares, and profit-taking after a rally. Nifty Metal fell 3.7% and the bank indices about 3%. Nifty IT was the only major sector index to close higher, up 1.8%.</p>
<p>That is a bad day, not a recession. Nobody knows what markets will do next, and this guide doesn't guess. It is about the part you control: your clients and your cash.</p>

<h2>Why one bad day rarely cancels a project</h2>
<p>A business owner who hired you to redo a website, run ads or build an app made that decision based on their own customers, revenue and plans. Those don't change on a Monday afternoon. What does change budgets is a slowdown that reaches the client's own sales, and that takes weeks or months to show.</p>
<p>So watch your clients, not the ticker. The early signs are practical:</p>
<ul>
<li>Replies that used to take a day now take a week.</li>
<li>"Let's revisit this next quarter" on work that was agreed.</li>
<li>Briefs that get smaller, or approvals that need more people.</li>
<li>Invoices paid later than usual.</li>
</ul>

<h2>Which clients are more likely to pause</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Client type</th><th>Why they may pause</th><th>What to do</th></tr></thead>
<tbody>
<tr><td><b>Early-stage startups</b></td><td>Their spending depends on raising the next round, and investors get cautious when markets fall</td><td>Shorter phases, advance payments, no long unpaid stretches</td></tr>
<tr><td><b>Trading, lending and property firms</b></td><td>Their income moves with market activity</td><td>Ask early about plans for the next quarter</td></tr>
<tr><td><b>Businesses selling to their own customers</b></td><td>Budgets follow their own sales, which change more slowly</td><td>Keep delivering, and pitch work that brings sales or saves cost</td></tr>
<tr><td><b>Clients with a year-end budget to spend</b></td><td>Unused money may be lost after the financial year ends</td><td>Propose a clear, finishable project now</td></tr>
</tbody>
</table></div>
<p>These are tendencies, not rules. Ask your clients directly. Most will tell you if plans are changing.</p>

__CTA1__

<h2>Six things to do this week</h2>
<ol>
<li><b>Check your concentration.</b> Add up last quarter's income by client. If one client is more than about a third of it, your risk is that client, not the market. Start finding the next one now.</li>
<li><b>Invoice everything that is due.</b> Unbilled work is the easiest money to lose in a slowdown. Use the <a href="/blog/freelance-invoice-guide">freelance invoice guide</a> if your invoices need tightening.</li>
<li><b>Chase late payments politely, now.</b> The <a href="/blog/payment-reminder-email">payment reminder email</a> templates help. If a client stops paying altogether, see <a href="/blog/client-not-paying">what to do when a client doesn't pay</a>.</li>
<li><b>Ask for an advance on new work.</b> It is normal, and more so when clients are cautious. <a href="/blog/advance-payment-terms">How to ask for an advance</a> has the wording.</li>
<li><b>Offer a smaller first step instead of a discount.</b> A two-week audit or one landing page gets a yes when a three-month retainer won't, and keeps your rate intact.</li>
<li><b>Keep pitching.</b> The freelancers who struggle in a slowdown usually stopped looking for clients while they were busy.</li>
</ol>

<h2>How to pitch when clients are nervous</h2>
<p>Pitch work that is easy to justify in a cautious meeting: it brings in sales, saves cost, or fixes something that is already losing money. "Your enquiry form doesn't work on phones" is easier to approve now than "let's refresh your brand."</p>
${h.tpl(1, "A calm check-in with an existing client", `Subject: Planning the next few months

Hi {Name},

Markets have been jumpy this week, so I wanted to check in rather than guess.

Are your plans for {project or next phase} still on for {month}? If budgets are tighter, I can split it into a smaller first part, {one specific smaller piece}, and we pick up the rest when it suits you.

Either way, happy to plan around what works.

{Your name}`, "Send it to each active client, one at a time. It shows you're thinking about their business, and it tells you early if plans are changing.")}
<p>For new clients, research matters more when budgets are tight, because a specific, checkable observation beats a general offer. <a href="/blog/how-to-research-a-company-before-outreach">How to research a company before outreach</a> shows the method. <a href="/">Client Radar</a> does that research for you: it finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. You send every message yourself.</p>

<h2>Don't forget the year-end budgets</h2>
<p>Many companies still have money left for this financial year, and a falling market can make teams spend it on safe, finishable projects rather than big bets. <a href="/blog/year-end-budgets-best-time-to-pitch-clients">Why year-end is a good time to pitch</a> explains how to find them.</p>

__CTA2__

<h2>The bottom line</h2>
<p>The Sensex fell sharply on 23 November, but your clients' budgets follow their own business, not the index. Spread your income across more than one client, invoice and chase what is due, take advances, offer smaller first steps instead of discounts, and keep pitching.</p>

${sources(SRC.tribune)}
${note("General information about running a freelance business, not investment or financial advice. Market figures are from the report above. We make no forecast about markets. Talk to a registered adviser about your savings and investments.")}`
        .replace("__CTA1__", h.cta("Spread your income across more clients", "Describe the clients you want. Client Radar researches matching companies, with sources and dates shown. You send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Keep every lead and follow-up in one place", "Leads, follow-up dates, quotations and invoices live together in DealInSec, so nothing slips while clients are slow. Free plan, no card.")),
    },
  ];
}
