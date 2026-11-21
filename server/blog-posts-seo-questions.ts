/**
 * Two posts published 21 Nov 2026 in the "marketing" cluster, answering the "People also ask" questions around
 * "how to rank my website" that a DealInSec reader actually has:
 *
 *  - How much SEO costs (US, UK, India) and what to charge when you sell SEO: "How much does SEO cost in the UK?",
 *    "Is SEO paid or free?", "Does doing SEO cost money?"
 *  - Doing SEO yourself, with a three-month plan: "Can I do SEO by myself?", "Can I learn SEO in 3 months?"
 *
 * The salary, career and marketing-theory questions on the same map were left out on purpose: job seekers and
 * students are not people who need clients.
 *
 * Same rules as blog-posts-marketing.ts: no promised rankings, no invented statistics. The only survey is Ahrefs'
 * (named, hedged, in dollars); UK and rupee figures come from published price guides and are called that. DealInSec is
 * described only as what it is: a tool that finds and researches clients. It is not an SEO tool and neither post says
 * it is. Keep rupee amounts out of titles, descriptions and excerpts.
 */
import type { BlogPost } from "./blog";
import type { PostHelpers } from "./blog-posts-gta6";

const SEARCH = (alt: string) => ({ src: "/blog/search-answers-signal.jpg", alt, w: 1600, h: 900 });
const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const SRC = {
  ahrefs: ext("https://ahrefs.com/blog/seo-pricing/", "Ahrefs: SEO pricing survey"),
  needSeo: ext("https://developers.google.com/search/docs/fundamentals/do-i-need-seo", "Google: do you need an SEO?"),
  starter: ext("https://developers.google.com/search/docs/fundamentals/seo-starter-guide", "Google: SEO starter guide"),
  searchConsole: ext("https://support.google.com/webmasters/answer/9128668", "Google: about Search Console"),
  ukGuide: ext("https://whitehat-seo.co.uk/blog/seo-costs-uk", "Whitehat SEO: SEO costs in the UK"),
  inGuide: ext("https://pwskills.com/blog/seo-pricing-guide-digital-marketing/", "PW Skills: SEO pricing guide"),
};
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 21 Nov 2026.</p>`;

export function seoQuestionPosts(h: PostHelpers): BlogPost[] {
  const D = "2026-11-21";
  const cluster = "marketing" as const;
  return [
    /* ── 1. How much does SEO cost ───────────────────────────────────────── */
    {
      slug: "how-much-does-seo-cost",
      cluster,
      region: "IN",
      related: ["how-much-to-charge-as-a-freelancer-in-india", "can-i-do-seo-myself", "seo-for-freelancers-in-india-beginners-guide"],
      title: "How Much Does SEO Cost? Prices in the US, UK and India, and What to Charge if You Sell It",
      metaTitle: "How Much Does SEO Cost? US, UK and India Prices",
      description:
        "How much does SEO cost? What freelancers and agencies charge per month, per hour and per project in the US, UK and India, and how to price your own SEO work.",
      date: D,
      readMins: 6,
      excerpt: "Is SEO paid or free, what a monthly retainer usually costs in three markets, why quotes vary so much, and how to price SEO when you are the one selling it.",
      hero: SEARCH("Original illustration of a search bar and a rising chart, for a guide to what SEO costs and how to price it"),
      faq: [
        { q: "Is SEO paid or free?", a: "Ranking in Google's normal results is free: Google does not sell those places, and ads are a separate, labelled product. Doing the work is not free. You pay with your own time, or you pay a freelancer or agency, and some people add paid tools." },
        { q: "How much does SEO cost in the UK?", a: "Published UK price guides commonly put an experienced freelancer at roughly £500 to £1,500 a month and a small agency at roughly £1,000 to £3,000 a month, with hourly freelance rates often between £40 and £100. These are ranges from price guides, not a survey, and the scope of work decides where a quote falls." },
        { q: "Does doing SEO cost money?", a: "Not necessarily. A small business can do the basics itself with free tools such as Google Search Console and Google Business Profile. The real cost is time: writing useful pages, fixing problems and earning reviews and mentions usually takes a few hours a week for several months." },
        { q: "How much should I charge for SEO as a freelancer?", a: "Start from what you need to earn and the hours the work really takes, then package it: a fixed-price audit, then a monthly retainer with named deliverables and a minimum term. Survey and price-guide ranges are a check on your number, not the number itself." },
      ],
      body: `<p class="lead">Ask three SEO providers for a price and you can get three answers that are ten times apart. That is not always a scam. "SEO" covers everything from fixing a clinic's Google profile to rebuilding a large online shop. Here is what it usually costs, where the numbers come from, and how to price it if you are the one selling it.</p>

<div class="answer"><p><b>Quick answer:</b> Ranking in Google's normal results is free, but the work is not: you pay in time or you pay someone. In Ahrefs' survey of about 440 SEO providers worldwide, the most common monthly retainer was $501 to $1,000 and the most common hourly rate was $75 to $100, with agencies charging more than freelancers. UK price guides put freelancers at roughly £500 to £1,500 a month. In India, published guides put freelance retainers at roughly ₹10,000 to ₹25,000 a month. Treat all of these as ranges, not rules.</p></div>

<h2>Is SEO paid or free?</h2>
<p>Both, depending on what you mean. Google does not sell places in its normal (organic) results. Ads are a separate product and are labelled as ads. So nobody can pay Google to rank higher.</p>
<p>What costs money is the work: researching what clients search for, writing pages that answer them, fixing technical problems, and earning reviews and links. You can do that yourself for free with Google's own tools, which costs time, or pay a freelancer or agency to do it. If you want to try it yourself first, see <a href="/blog/can-i-do-seo-myself">can I do SEO myself? A three-month plan</a>.</p>

<h2>How SEO is priced: three models</h2>
<ul>
<li><b>Monthly retainer.</b> A fixed fee each month for ongoing work such as pages, fixes, reporting and outreach. In Ahrefs' survey this was the most common model by a wide margin.</li>
<li><b>Hourly.</b> Common for consulting, training or one-off advice. Easy to start, but the client cannot see the total in advance.</li>
<li><b>Per project.</b> A fixed price for a defined job, such as an audit, a website move or a set of service pages. In Ahrefs' survey the most common project fee was $2,501 to $5,000.</li>
</ul>

<h2>What SEO costs in the US, UK and India</h2>
<p>These figures come from one survey and from published price guides. They are a starting point for a conversation, not a price list.</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Market</th><th>Freelancer</th><th>Small agency</th><th>Where the number comes from</th></tr></thead>
<tbody>
<tr><td><b>Global / US</b></td><td>Most common retainer $501–$1,000 a month; most common hourly rate $75–$100</td><td>More often above $1,000 a month: about 57% of agencies charged over $1,000, against about 32% of freelancers</td><td>Ahrefs survey of about 440 SEO providers</td></tr>
<tr><td><b>UK</b></td><td>Roughly £500–£1,500 a month; often £40–£100 an hour</td><td>Roughly £1,000–£3,000 a month</td><td>UK agency price guides</td></tr>
<tr><td><b>India</b></td><td>Roughly ₹10,000–₹25,000 a month</td><td>Roughly ₹25,000–₹60,000 a month</td><td>Indian price guides; in Ahrefs' survey about three in four India-based providers charged $1,000 a month or less</td></tr>
</tbody>
</table></div>
<p>Two cautions. Most UK and Indian figures are published by firms that sell SEO, so they may lean high or low to suit their own prices. And a monthly fee often leaves out content writing, which can be the biggest cost of all.</p>

<h2>Why one quote is ten times another</h2>
<ul>
<li><b>Scope.</b> One local service page and a Google profile is a different job from 200 product pages.</li>
<li><b>Competition.</b> "Dentist in Siliguri" and "life insurance" are not the same fight.</li>
<li><b>What is included.</b> Writing, design, development and link outreach may be in the fee or billed on top.</li>
<li><b>Experience and reporting.</b> A specialist with results to show charges more, and so does detailed monthly reporting.</li>
</ul>
<p>One red flag matters more than price: a guaranteed ranking. Google's own guidance says no one can guarantee a number one place, and warns against anyone who claims to. It also says that improvements typically take four months to a year to show results, so a two-week promise is a warning sign too.</p>

__CTA__

<h2>If you sell SEO: how to price your own work</h2>
<ol>
<li><b>Start from your numbers, not your competitors'.</b> Work out what you need to earn and how many hours a client really takes. The method is in <a href="/blog/how-much-to-charge-as-a-freelancer-in-india">how much to charge as a freelancer</a>.</li>
<li><b>Sell an audit first.</b> A fixed-price audit lets the client see how you work before committing to months, and tells you what the retainer should cover.</li>
<li><b>Name the deliverables.</b> "SEO services" invites arguments. "Four service pages, monthly fixes from Search Console, a one-page report" does not.</li>
<li><b>Set a minimum term.</b> Results take months, so a three- to six-month minimum protects both sides from judging the work too early.</li>
<li><b>Put it in writing before you start.</b> Send a quotation with the scope and price, and agree <a href="/blog/freelance-payment-terms">payment terms</a>, including an advance. The free <a href="/tools/quotation-maker">quotation maker</a> does the first part.</li>
</ol>

<h2>The other half: finding clients who will pay it</h2>
<p>A good price only matters if there are clients to quote. Many SEO freelancers rely on referrals and marketplaces, which are slow and crowded. DealInSec's Client Radar takes the other route: describe the businesses you want to work with and where, and it researches real companies that fit, checks each company's own website, and shows the evidence and sources, such as a site with no way to book online. It drafts a first message, and you approve and send it yourself. See how it works <a href="/for-seo-freelancers">for SEO freelancers</a>.</p>

${sources(SRC.ahrefs, SRC.needSeo, SRC.ukGuide, SRC.inGuide)}`.replace("__CTA__", h.cta(
        "Priced it right? Now find the clients.",
        "Client Radar researches real businesses that fit your services, with sources shown, and drafts a first message you send yourself. Free plan, no card.",
      )),
    },

    /* ── 2. Can I do SEO myself ──────────────────────────────────────────── */
    {
      slug: "can-i-do-seo-myself",
      cluster,
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "free-keyword-research-for-freelancers", "how-much-does-seo-cost"],
      title: "Can I Do SEO Myself? Yes, and Here Is a Three-Month Plan",
      metaTitle: "Can I Do SEO Myself? A Simple Three-Month Plan",
      description:
        "Can you do SEO yourself? Yes, for a freelance or small business website. What you can do alone, a week-by-week three-month plan, and when to pay for help.",
      date: D,
      readMins: 6,
      excerpt: "Most SEO for a small website is clear pages, fixed basics and earned trust. What you can do alone, a three-month plan with free tools, and the jobs worth paying for.",
      hero: SEARCH("Original illustration of a search bar with suggestions, for a three-month plan to do SEO yourself"),
      faq: [
        { q: "Can I do SEO by myself?", a: "Yes. For a freelance or small business website, most SEO is choosing the right search phrases, writing a clear page for each service, fixing basic problems and earning reviews and mentions. Google's free tools cover what you need. Paid help is worth it for technical jobs such as moving a website, or for very competitive searches." },
        { q: "Can I learn SEO in 3 months?", a: "You can learn the basics and put them in place on your own site in three months, a few hours a week. You will not be an expert, and your rankings may still be growing: Google says improvements typically take four months to a year to show results." },
        { q: "How long does SEO take to work?", a: "Usually months, not weeks. Google says it typically takes four months to a year from making improvements to seeing the benefit. A brand-new site in a busy field can take longer, while a local Google Business Profile can bring enquiries sooner." },
      ],
      body: `<p class="lead">You have a website, or you are about to make one, and SEO sounds like a job for a specialist with expensive tools. For a small site it mostly is not. Most of it is writing clear pages for what you sell, fixing a few basics, and giving Google reasons to trust you. Here is what you can do alone, and a plan for the next three months.</p>

<div class="answer"><p><b>Quick answer:</b> Yes, you can do SEO yourself for a freelance or small business website. Google's free tools cover the essentials, and the work is mostly clear pages, fixed basics and earned reviews and mentions. In three months, a few hours a week, you can learn the basics and put them in place. Rankings can take longer: Google says improvements typically take four months to a year to show results.</p></div>

<h2>What you can do yourself, and what is worth paying for</h2>
<p>For a website with a handful of pages, most SEO is work you can do yourself: it is writing and checking, not code. The jobs worth paying for are the technical ones where a mistake can wipe out the traffic you already have, and the very competitive searches where you are up against large companies with large budgets.</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Do it yourself</th><th>Worth paying for</th></tr></thead>
<tbody>
<tr><td>Choosing search phrases your clients use</td><td>Moving a website to a new domain or platform</td></tr>
<tr><td>Writing a page for each service</td><td>Serious technical problems: pages not indexed, a very slow site</td></tr>
<tr><td>Titles, descriptions and headings</td><td>Very competitive national searches</td></tr>
<tr><td>Google Business Profile and reviews</td><td>A large site with hundreds of pages</td></tr>
<tr><td>Watching results in Search Console</td><td>When your time is worth more spent on paid client work</td></tr>
</tbody>
</table></div>

<h2>Can you learn SEO in three months?</h2>
<p>Yes, you can learn the basics of SEO in three months, at three to four hours a week. That is about 40 to 50 hours: enough to understand how Google finds and ranks pages, choose search phrases, write and structure service pages, set up Search Console and a Google Business Profile, and read your own results. Google's SEO starter guide is free, short and written by the people who run the search engine, and everything in the plan below uses it. What three months will not give you is the judgement that comes from working on many sites, which is what an experienced SEO specialist is paid for. That is fine. A freelance or small business website does not need an expert; it needs the basics done properly and kept up month after month. Expect the learning to be finished before the results arrive, since Google says improvements typically take four months to a year to show.</p>

<h2>The three-month plan</h2>
<p>About three to four hours a week. Each month builds on the last.</p>
<h3>Month 1: the foundation</h3>
<ul>
<li><b>Week 1:</b> Set up Google Search Console for your site, so you can see which searches show you and spot problems.</li>
<li><b>Week 2:</b> Write down five to ten phrases a client would type, such as "website designer for clinics in Pune". The method is in <a href="/blog/free-keyword-research-for-freelancers">free keyword research for freelancers</a>.</li>
<li><b>Week 3:</b> Give every page a clear title and description that says what it is, for whom and where.</li>
<li><b>Week 4:</b> If you serve clients locally, set up a free <a href="/blog/google-business-profile-for-freelancers-india">Google Business Profile</a>.</li>
</ul>
<h3>Month 2: the pages</h3>
<p>Month two is when you write the pages that can rank: one page for each service you sell, one case study, and links between them. Service pages matter most, because they are what a client lands on when they search for what you do.</p>
<ul>
<li><b>Weeks 5 and 6:</b> One page per service, each built around one phrase from your list, answering what a client asks before hiring you: what you do, for whom, how it works, what it costs or what affects the cost.</li>
<li><b>Week 7:</b> Write one real case study: the problem, what you did, the result. See <a href="/blog/case-study-that-ranks-and-wins-clients">how to write a case study that ranks</a>.</li>
<li><b>Week 8:</b> Link your pages to each other where it helps a reader, such as from the case study to the service page.</li>
</ul>
<h3>Month 3: trust, then measure</h3>
<p>Month three is about trust and measurement: reviews and mentions tell Google that real people vouch for you, and Search Console shows which of your pages are close to page one and worth improving first.</p>
<ul>
<li><b>Weeks 9 and 10:</b> Ask three to five happy clients for a review, and get listed where your clients look, such as a professional body or a local directory you would actually use.</li>
<li><b>Week 11:</b> Earn one or two real mentions: a guest article, a talk, a client who links to you from their "built by" line.</li>
<li><b>Week 12:</b> Open Search Console. Note which phrases show you and which pages get clicks. Improve the page that is closest to page one first.</li>
</ul>

__CTA__

<h2>The free tools you need</h2>
<ul>
<li><b>Google Search Console:</b> the searches that show your site, clicks, and problems Google found.</li>
<li><b>Google Business Profile:</b> your listing in local results and on Maps.</li>
<li><b>PageSpeed Insights:</b> whether your pages are slow on a phone.</li>
<li><b>Google's SEO starter guide:</b> the rules, from the people who write them.</li>
</ul>
<p>Paid tools are useful for agencies that track many sites. For one freelance website, they are optional.</p>

<h2>When to stop doing it yourself</h2>
<p>Pay for help when the job is technical and a mistake is costly, such as moving your site, or when the searches you want are dominated by large companies. If you are comparing quotes, <a href="/blog/how-much-does-seo-cost">how much SEO costs</a> explains what is normal and the one promise that should end the conversation. For the fuller beginner's version of the basics, see <a href="/blog/seo-for-freelancers-in-india-beginners-guide">SEO for freelancers: a beginner's guide</a>.</p>

<h2>While SEO grows, go to the clients</h2>
<p>SEO is a slow channel: worth building, but it will not fill next month's calendar. DealInSec's Client Radar works the other way round. Describe the businesses you want to work with and where, and it researches real companies that fit, with the evidence and sources shown, and drafts a first message you approve and send yourself. Try the free <a href="/tools/quotation-maker">quotation maker</a> for the clients you win, or see how DealInSec works <a href="/for-seo-freelancers">for SEO freelancers</a>.</p>

${sources(SRC.starter, SRC.needSeo, SRC.searchConsole)}`.replace("__CTA__", h.cta(
        "SEO takes months. Clients can't wait that long.",
        "While your pages grow, Client Radar finds real businesses that fit you, with sources shown, and drafts a first message you send yourself. Free plan, no card.",
      )),
    },
  ];
}
