/**
 * Three posts published 21 Nov 2026 in the "marketing" cluster, answering the remaining client-relevant questions
 * from the "how to rank my website" People-also-ask map (the cost and do-it-yourself questions are in
 * blog-posts-seo-questions.ts; the salary, career and marketing-theory ones were left out on purpose):
 *
 *  - "Is PPC better than SEO?"
 *  - "What is the 80/20 rule in SEO?"
 *  - "What is a good SEO score?"
 *
 * Written to the seomachine /write checklist: direct answer first, key takeaways, named examples, a sign-up prompt
 * early and late, natural-language FAQ, dated sources. Rules: no promised rankings, no invented statistics (click
 * costs are agency-reported ranges and say so; the 80/20 chart is labelled an illustration), and DealInSec is
 * described only as a tool that finds and researches clients, never as an SEO or ads tool. Keep rupee amounts out of
 * titles, descriptions and excerpts.
 */
import type { BlogPost } from "./blog";
import type { PostHelpers } from "./blog-posts-gta6";

const SEARCH = (alt: string) => ({ src: "/blog/search-answers-signal.jpg", alt, w: 1600, h: 900 });
const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 21 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;

const SRC = {
  adsPricing: ext("https://ads.google.com/home/pricing/", "Google Ads: pricing"),
  keywordPlanner: ext("https://ads.google.com/home/tools/keyword-planner/", "Google Keyword Planner"),
  upgrowth: ext("https://upgrowth.in/google-ads-pricing-india-2026/", "upGrowth: Google Ads pricing in India, 2026"),
  starter: ext("https://developers.google.com/search/docs/fundamentals/seo-starter-guide", "Google: SEO starter guide"),
  pareto: ext("https://en.wikipedia.org/wiki/Pareto_principle", "Wikipedia: Pareto principle"),
  gscPerf: ext("https://support.google.com/webmasters/answer/7576553", "Google: Search Console performance report"),
  lighthouse: ext("https://web.dev/articles/pass-lighthouse-seo-audit", "web.dev: measuring SEO with Lighthouse"),
  vitals: ext("https://web.dev/articles/vitals", "web.dev: Core Web Vitals"),
  muellerDa: ext("https://www.seroundtable.com/google-advice-on-increasing-your-da-33158.html", "Search Engine Roundtable on Google and Domain Authority"),
  ahrefsDr: ext("https://help.ahrefs.com/en/articles/907673-do-search-engines-use-domain-authority-domain-rating-as-a-ranking-factor", "Ahrefs help: do search engines use DA or DR?"),
};

export function seoBasicsPosts(h: PostHelpers): BlogPost[] {
  const D = "2026-11-21";
  const cluster = "marketing" as const;
  return [
    /* ── PPC vs SEO ───────────────────────────────────────────────────────── */
    {
      slug: "ppc-vs-seo",
      cluster,
      region: "IN",
      related: ["how-much-does-seo-cost", "can-i-do-seo-myself", "seo-for-freelancers-in-india-beginners-guide"],
      title: "Is PPC Better Than SEO? How a Small Business Should Choose",
      metaTitle: "PPC vs SEO: Which Is Better for a Small Business?",
      description:
        "Is PPC better than SEO? Neither wins on its own: PPC buys clicks today and stops when you stop paying, SEO is slow but keeps working. How to choose, in India.",
      date: D,
      readMins: 7,
      excerpt: "Ads bring visitors this week. SEO brings them next year, and the year after. A plain comparison of cost, speed and trust, with a simple way to decide what to start with.",
      hero: SEARCH("Original illustration of a search results page with ads and organic results, for a comparison of PPC and SEO"),
      faq: [
        { q: "Is PPC better than SEO?", a: "Neither is better in every case. PPC (paid ads such as Google Ads) brings visitors as soon as an ad is live and stops when you stop paying. SEO takes months to build but keeps bringing visitors without paying per click. Most small businesses do best starting with the one that fits their deadline and budget, then adding the other." },
        { q: "Is PPC more expensive than SEO?", a: "They cost money in different ways. With PPC you pay for every click, so the cost grows with the traffic. With SEO you pay for time or for someone's work up front, and visitors from search are free once you rank. Over a year or more, SEO usually costs less per visitor; in the first months, PPC is the only one that brings any." },
        { q: "Should a new business start with PPC or SEO?", a: "If you need enquiries this month, start a small, tightly targeted PPC campaign and do the SEO basics alongside it. Use what the ads teach you, such as which searches bring real enquiries, to choose the pages you build for SEO." },
        { q: "How much does PPC cost in India?", a: "Google Ads has no minimum budget. Agency guides for 2026 put typical search clicks in India at roughly 10 to 150 rupees, depending on the industry and city, plus GST. Check your own phrases in Google Keyword Planner before you set a budget." },
      ],
      body: `<p class="lead">"Should I run Google Ads or do SEO?" is one of the first questions a business owner asks when they want more customers from the internet. The honest answer is that one is not better than the other. They do different jobs, and the right choice depends on how soon you need enquiries and how long you plan to stay in business.</p>

<div class="answer"><p><b>Quick answer:</b> PPC (pay-per-click ads, such as Google Ads) is better when you need visitors now: an ad can bring clicks the day it goes live, but traffic stops the day you stop paying. SEO is better for the long run: it takes months, but once a page ranks, visitors keep coming without a cost per click. Most small businesses should start with the one that fits their deadline, then add the other.</p></div>

${takeaways(
  "<b>PPC is fast and rented.</b> Clicks start within a day and stop when the budget does.",
  "<b>SEO is slow and owned.</b> Expect months, not weeks, but the traffic keeps coming.",
  "Google Ads has <b>no minimum budget</b>. Indian search clicks are reported at <b>roughly 10 to 150 rupees</b> each, by industry, plus GST.",
  "Use <b>PPC to learn which searches bring real enquiries</b>, then build SEO pages for those searches.",
  "If you sell either as a service, <b>recommend by deadline and budget</b>, not by which one you happen to sell.",
)}

<h2>PPC vs SEO: the difference in one table</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th></th><th>PPC (Google Ads)</th><th>SEO</th></tr></thead>
<tbody>
<tr><td><b>How you pay</b></td><td>Per click, every click</td><td>Your time, or someone's work, up front</td></tr>
<tr><td><b>How fast</b></td><td>Same day once the ad is approved</td><td>Usually months</td></tr>
<tr><td><b>When you stop</b></td><td>Traffic stops at once</td><td>Rankings fade slowly, if at all</td></tr>
<tr><td><b>Where you appear</b></td><td>Ad slots, marked "Sponsored"</td><td>The normal results below</td></tr>
<tr><td><b>Best for</b></td><td>Launches, offers, testing, urgent demand</td><td>Steady enquiries, trust, lower cost per visitor over time</td></tr>
<tr><td><b>Main risk</b></td><td>Paying for clicks that never enquire</td><td>Waiting months for pages that don't rank</td></tr>
</tbody>
</table></div>

<h2>When PPC is better than SEO</h2>
<ul>
<li><b>You need enquiries this month.</b> A new clinic, a seasonal offer, a launch. SEO will not help in time.</li>
<li><b>You are testing an idea.</b> A week of ads tells you whether people search for your service and click.</li>
<li><b>The search is very commercial.</b> Phrases like "AC repair near me" are often crowded with ads and map listings at the top of the page, so paying to be seen can be worth it.</li>
<li><b>You have a short, clear offer.</b> Ads work best when the page they land on asks for one thing.</li>
</ul>

__CTA1__

<h2>When SEO is better than PPC</h2>
<ul>
<li><b>You plan to be here next year.</b> Pages you build now keep working.</li>
<li><b>Each click would cost too much.</b> In crowded industries, paying for every visitor eats the profit.</li>
<li><b>People research before they buy.</b> Questions like "how much does a website cost" are answered by articles, not ads.</li>
<li><b>You want trust.</b> Many people skip anything marked "Sponsored" and click the first normal result.</li>
</ul>
<p>To start on SEO without a budget, see <a href="/blog/can-i-do-seo-myself">can I do SEO myself?</a>, and for the price of hiring help, <a href="/blog/how-much-does-seo-cost">how much SEO costs</a>.</p>

<h2>What PPC really costs in India</h2>
<p>Google Ads has no minimum spend: you set a daily budget and pay only when someone clicks, as Google explains on its ${SRC.adsPricing} page. What a click costs depends on how many advertisers want the same search. Agency guides for 2026, such as ${SRC.upgrowth}, report typical search clicks in India of roughly 10 to 150 rupees, with finance, insurance and legal phrases costing more. GST is added on top.</p>
<p>A quick way to see if ads can pay for themselves:</p>
<div class="callout tip"><p><b>Example</b>Say you spend 15,000 rupees a month and a click costs about 50 rupees. That is 300 clicks. If 3 in every 100 visitors send an enquiry, you get about 9 enquiries, or roughly 1,700 rupees each. If one client is worth 20,000 rupees to you and 1 in 3 enquiries becomes a client, the ads pay for themselves. If not, fix the page or the targeting before you raise the budget.</p></div>
<p>These numbers are only an example. Look up your own phrases and city in ${SRC.keywordPlanner}, which shows the range advertisers pay.</p>

<h3>A short story</h3>
<p>Neha runs a small physiotherapy clinic in Pune. She opened in June and had no time to wait for SEO, so she ran Google Ads for "physiotherapist near me" in three nearby areas, at about 500 rupees a day. The ads brought patients from week one. They also showed her something useful: "knee pain physiotherapy" brought more bookings than "back pain". She wrote one helpful page on knee pain treatment and set up her Google Business Profile. By November that page and her map listing were bringing a steady share of bookings, and she cut the ad budget in half.</p>

<h2>The best answer is usually both, in order</h2>
<ol>
<li><b>Start with the basics of SEO anyway.</b> A clear page for each service, your city, prices or a price range, and a Google Business Profile. Ads and SEO both work better on a good page. See <a href="/blog/google-business-profile-for-freelancers-india">Google Business Profile for freelancers</a>.</li>
<li><b>Run a small, tight PPC test</b> if you need enquiries soon. A few phrases, one area, one landing page.</li>
<li><b>Write down which searches bring real enquiries</b>, not just clicks.</li>
<li><b>Build SEO pages for those searches.</b> Our <a href="/blog/free-keyword-research-for-freelancers">free keyword research guide</a> shows how to find more of them.</li>
<li><b>Lower the ad budget</b> as the organic pages start to rank.</li>
</ol>

<h2>If you sell PPC or SEO to clients</h2>
<p>Clients ask "which is better?" because they want to know which will bring customers soonest for the least money. Answer that question, not the one you would like them to ask. A freelancer who only sells SEO and tells a new restaurant to "wait six months" loses the client to someone who explains both.</p>
<p>Rohit, a marketing freelancer in Lucknow, now opens every first call with two questions: "When do you need the first enquiries?" and "How much is one new customer worth to you?" The answers decide the plan. Clients trust the advice more because it is clearly not a sales script, and he wins more of the work, both the ads and the SEO.</p>
<p>Finding those clients is its own job. <a href="/">Client Radar</a> researches real businesses that fit the clients you want, checks each company's own website and shows what it found with sources, so your first message can name something real. If you run an agency, see <a href="/for-digital-marketing-agencies">DealInSec for digital marketing agencies</a>.</p>

__CTA2__

<h2>The bottom line</h2>
<p>PPC is not better than SEO, and SEO is not better than PPC. PPC buys attention now; SEO builds it for later. Choose by your deadline and what a customer is worth, start small, measure enquiries rather than clicks, and let each one make the other cheaper.</p>

${sources(SRC.adsPricing, SRC.keywordPlanner, SRC.upgrowth, SRC.starter)}
<p class="muted" style="font-size:13.5px">Click costs are ranges reported by agencies and change by industry, city and season. Google Ads and Keyword Planner are trademarks of Google LLC; DealInSec is not affiliated with Google. The people in the examples are illustrations, not real clients.</p>`
        .replace("__CTA1__", h.cta("Selling ads or SEO? Find the businesses that need it", "Client Radar researches real companies that fit your service, with sources and dates shown. You write, or let it draft, and you send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Pitch with a real observation, not a template", "Describe your ideal client. Client Radar finds and researches matching businesses and drafts a first message from what it found. You read it and send it.")),
    },

    /* ── The 80/20 rule in SEO ────────────────────────────────────────────── */
    {
      slug: "80-20-rule-in-seo",
      cluster,
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "marketing-numbers-freelancers-should-track", "can-i-do-seo-myself"],
      title: "What Is the 80/20 Rule in SEO? How to Find the 20% That Matters",
      metaTitle: "The 80/20 Rule in SEO: Find the 20% That Matters",
      description:
        "The 80/20 rule in SEO says a few pages, searches and tasks bring most of your results. How to find your top 20% in Search Console and spend your time there.",
      date: D,
      readMins: 6,
      excerpt: "A handful of your pages bring most of your visitors, and a handful of tasks bring most of the gains. How to find them in Google Search Console in 20 minutes, and what to do with the rest.",
      hero: SEARCH("Original illustration of search results and a ranking signal, for a guide to the 80/20 rule in SEO"),
      faq: [
        { q: "What is the 80/20 rule in SEO?", a: "It is the Pareto principle applied to search: a small share of your pages, searches and tasks usually brings most of your traffic and results. On many sites a few pages bring most of the clicks. The numbers are rarely exactly 80 and 20; the point is to find the few things that matter and spend most of your time on them." },
        { q: "How do I find my top 20% of pages?", a: "In Google Search Console, open Performance, then the Pages tab, choose the last 3 or 6 months and sort by clicks. Add up the clicks from the top down. The pages that make up most of the total are your top group." },
        { q: "What SEO tasks give the most results for the least work?", a: "For most small sites: improving pages that already rank on page one or two, rewriting titles and descriptions so more people click, adding internal links to your best pages, and making sure each important page answers its search clearly at the top." },
      ],
      body: `<p class="lead">If your website has 40 pages, it is tempting to treat them all equally: update each one, check each one, worry about each one. The 80/20 rule in SEO says don't. A few pages, a few searches and a few tasks usually bring most of your results. Find those, and you can do better SEO in two hours a week than many people do in ten.</p>

<div class="answer"><p><b>Quick answer:</b> The 80/20 rule in SEO is the Pareto principle applied to search: about 20% of your pages, keywords and tasks bring about 80% of your traffic and results. The numbers are rarely exact. Use Google Search Console to find your top pages and your "nearly ranking" pages, spend most of your time there, and merge or retire the pages that bring nothing.</p></div>

${takeaways(
  "The rule comes from economics: <b>a small share of causes often brings most of the effect</b>.",
  "In SEO it shows up in <b>pages, searches and tasks</b>. On many sites a few pages bring most clicks.",
  "<b>Search Console's Pages report</b> shows your own split in about 20 minutes.",
  "The biggest quick wins are usually <b>pages already at position 5 to 15</b>.",
  "It applies to clients too: <b>a few clients usually bring most of your income</b>.",
)}

<h2>Where the 80/20 rule comes from</h2>
<p>The Italian economist Vilfredo Pareto noticed, around 1900, that about 80% of the land in Italy was owned by about 20% of the people. Decades later, quality expert Joseph Juran turned the observation into a general idea, the "vital few and the trivial many", as described in ${SRC.pareto}. It is a pattern, not a law. Your split might be 70/30 or 90/10. What matters is that the split is uneven, so effort spent evenly is effort wasted.</p>

<h2>Three places the 80/20 rule shows up in SEO</h2>
<figure class="hero-img"><img src="/blog/seo-80-20-pages.svg" alt="Illustration of the 80/20 rule in SEO: on an example site with ten pages, two pages bring about 80% of the clicks, with three actions: protect the winners, lift the pages at position 5 to 15, and merge or retire the rest" width="1200" height="675" loading="lazy" /></figure>
<h3>1. Pages</h3>
<p>On most small sites, a handful of pages bring most visitors from Google. Often it is the home page, one or two service pages and one helpful article that happened to answer a common question.</p>
<h3>2. Searches</h3>
<p>Each page is usually found through many different searches, but a few of them bring most of the clicks. Those few tell you what people really want from that page.</p>
<h3>3. Tasks</h3>
<p>There are hundreds of things you could do for SEO. For a small site, a few do most of the good: a clear page for each service, titles that match what people search, a direct answer at the top, internal links to your best pages, and a fast, mobile-friendly site. Google's own ${SRC.starter} covers most of them.</p>

__CTA1__

<h2>How to find your top 20% in Google Search Console</h2>
<ol>
<li>Open Google Search Console and go to <b>Performance</b>, then <b>Search results</b>. (Google's guide to the ${SRC.gscPerf} explains each number.)</li>
<li>Set the date range to the <b>last 3 or 6 months</b>, so one odd week does not mislead you.</li>
<li>Open the <b>Pages</b> tab and sort by <b>Clicks</b>.</li>
<li>Export to a spreadsheet and add a running total. Mark where the running total passes about 80% of all clicks. Everything above that line is your top group.</li>
<li>Now tick <b>Average position</b> and look for pages at <b>position 5 to 15</b> with plenty of impressions. These are your "nearly there" pages.</li>
<li>Finally, note pages with almost no impressions in six months.</li>
</ol>

<h3>A short story</h3>
<p>Kavya builds websites for restaurants in Kochi. Her site had 38 pages, and she was trying to update all of them. Search Console showed that 5 pages brought most of her clicks, and one of them, a post on restaurant website costs, sat at position 9 with lots of impressions. She spent one afternoon improving that post: a price table, a clear answer at the top, and links to it from her service pages. Over the next two months it moved onto the first page and became her biggest source of enquiries. She merged eleven old posts that nobody read into three better ones and stopped worrying about the rest.</p>

<h2>What to do with each group</h2>
<ul>
<li><b>Top pages: protect them.</b> Keep the facts current, check they load fast on a phone, and link to them from your other pages. Never change their address without a redirect.</li>
<li><b>"Nearly there" pages: lift them.</b> Improve the title so more people click, answer the main search in the first two lines, add what is missing compared with the pages above you, and link to them from your top pages.</li>
<li><b>Pages that bring nothing: merge or retire them.</b> If several thin pages cover one topic, combine them into one strong page and redirect the old addresses. If a page has no purpose, remove it. Fewer, better pages are easier for both people and Google.</li>
</ul>
<p>If you do your own SEO, our <a href="/blog/can-i-do-seo-myself">three-month do-it-yourself plan</a> fits this well, and <a href="/blog/seo-for-freelancers-in-india-beginners-guide">the beginner's SEO guide</a> covers the basics.</p>

<h2>The 80/20 rule beyond SEO: your clients</h2>
<p>The same pattern shows up in a freelancer's income. Often a few clients bring most of the money, and a few kinds of client are the easiest to win and keep. Look at last year's invoices: which three clients paid you the most, and what do they have in common? That is the profile to look for more of. Our guide to <a href="/blog/marketing-numbers-freelancers-should-track">the marketing numbers freelancers should track</a> shows how to measure it.</p>
<p>Once you know your best kind of client, finding more of them is easier. <a href="/">Client Radar</a> searches for companies that match that profile, checks each company's own website and shows why it fits, with sources. You decide who to contact, and you send every message yourself.</p>

__CTA2__

<h2>The bottom line</h2>
<p>The 80/20 rule in SEO is a reminder to stop treating every page and task the same. Find the few pages that bring your visitors, lift the ones that are nearly there, and clear out the rest. Then do the same with your clients.</p>

${sources(SRC.pareto, SRC.gscPerf, SRC.starter)}
<p class="muted" style="font-size:13.5px">The chart is an illustration, not data from a real site. The people in the examples are illustrations, not real clients. Google and Search Console are trademarks of Google LLC; DealInSec is not affiliated with Google.</p>`
        .replace("__CTA1__", h.cta("Spend your hours on the clients who matter", "Describe the clients you want most. Client Radar finds and researches companies like them, with sources shown, and you send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Find more of your best 20% of clients", "Client Radar searches for companies that match your best clients and explains why each one fits. Start free, no card.")),
    },

    /* ── What is a good SEO score? ────────────────────────────────────────── */
    {
      slug: "what-is-a-good-seo-score",
      cluster,
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "80-20-rule-in-seo", "how-much-does-seo-cost"],
      title: "What Is a Good SEO Score? What the Number Means, and What Google Ignores",
      metaTitle: "What Is a Good SEO Score? (And What Google Ignores)",
      description:
        "What is a good SEO score? 90 or more in Lighthouse means the basics are in place. But every tool scores differently, and Google uses none of these numbers.",
      date: D,
      updated: "2026-11-22",
      readMins: 6,
      excerpt: "Your SEO checker says 64. A competitor's says 91. What does it mean? The main kinds of SEO score, what counts as good on each, and the numbers that actually matter.",
      hero: SEARCH("Original illustration of a search box and a score gauge, for a guide to what a good SEO score is"),
      faq: [
        { q: "What is a good SEO score?", a: "It depends on the tool. In Google's free Lighthouse audit, 90 to 100 is good, and a simple, well-built site can usually reach 100. Site-audit 'health' scores from paid tools are best used to find and fix errors, not to chase a number. Authority scores such as Domain Authority are only useful compared with your direct competitors." },
        { q: "Does Google use SEO scores to rank websites?", a: "No. Scores from SEO tools are made by those tools. Google's John Mueller has said Google does not use Domain Authority, and Moz, which created it, says the same. Lighthouse is made by Google but its SEO score only checks technical basics, and Google does not use it as a ranking signal." },
        { q: "Why is my SEO score different on every tool?", a: "Each tool checks different things and weighs them differently. One may count missing image descriptions heavily; another may care more about broken links or page speed. Use one tool consistently and track whether its list of problems gets shorter." },
        { q: "Is a 100 SEO score enough to rank first?", a: "No. A perfect technical score only means search engines can find and read the page. Ranking depends on whether the page answers the search better than others, and on trust signals such as mentions, links and reviews." },
      ],
      body: `<p class="lead">A business owner runs their website through a free SEO checker and gets 58 out of 100. The next week, an email arrives: "Your SEO score is poor, we can fix it." Is 58 bad? What would good look like? And does Google care? The short answer is that an SEO score is a checklist, not a ranking.</p>

<div class="answer"><p><b>Quick answer:</b> A good SEO score depends on the tool. In Google's free Lighthouse audit, 90 to 100 is good, and most simple sites can reach 100. Paid site-audit "health" scores are best used as to-do lists. Authority scores like Domain Authority only mean something compared with your competitors. Google does not use any of these scores to rank pages.</p></div>

${takeaways(
  "<b>Lighthouse SEO score: aim for 90 to 100.</b> It checks technical basics only.",
  "<b>Site-audit health scores</b> (paid tools) are to-do lists. Fix the errors, don't chase the number.",
  "<b>Authority scores</b> (DA, DR) are made by tool companies. Google says it doesn't use Domain Authority.",
  "Google's own \"good\" thresholds are the <b>Core Web Vitals</b>: LCP 2.5 seconds or less, INP 200 ms or less, CLS 0.1 or less.",
  "The numbers that matter in the end: <b>clicks, enquiries and clients</b>.",
)}

<h2>The three kinds of SEO score</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Kind of score</th><th>Examples</th><th>What it measures</th><th>What counts as good</th></tr></thead>
<tbody>
<tr><td><b>Page check</b></td><td>Lighthouse SEO score (free, by Google, in Chrome)</td><td>Technical basics on one page: title, description, can it be indexed, links, image text</td><td>90 to 100. A simple site can usually reach 100.</td></tr>
<tr><td><b>Site health</b></td><td>Site-audit scores in paid SEO tools</td><td>Errors across the whole site: broken links, missing titles, redirects, duplicate pages</td><td>Fewer errors each month. Each tool sets its own scale.</td></tr>
<tr><td><b>Authority</b></td><td>Domain Authority (Moz), Domain Rating (Ahrefs)</td><td>An estimate of a site's link strength, made by that tool</td><td>Only useful against your direct competitors, never on its own</td></tr>
</tbody>
</table></div>

<h2>What a good Lighthouse SEO score means</h2>
<p>Lighthouse is built into Chrome (open the page, then Developer tools, then Lighthouse). Its SEO score is made of simple pass-or-fail checks, as explained on ${SRC.lighthouse}: does the page have a title and a description, can search engines index it, do links have readable text, do images have descriptions. Older guides also list tap-target and font-size checks, but Google has since taken those out of the SEO score. Like Lighthouse's other scores, it shows 90 to 100 in green.</p>
<p>Two things to know. First, it does <b>not</b> check whether your content is good, whether you use the words people search for, or whether anyone links to you. Second, a 100 only means the door is open. It does not mean anyone will walk in.</p>

__CTA1__

<h2>Site health scores: use them as a to-do list</h2>
<p>Paid tools crawl your whole site and give a single health percentage. The number itself is not very useful, because every tool calculates it differently. The list behind it is useful: broken links, pages missing titles, chains of redirects, pages blocked from Google by mistake. Fix the errors that affect your important pages first, and ignore warnings that do not apply to a small site.</p>

<h2>Authority scores: Google doesn't use them</h2>
<p>Domain Authority (DA) and Domain Rating (DR) estimate how strong a site's links are. They were made by the companies that sell the tools. Google's John Mueller has said Google does not use Domain Authority (see ${SRC.muellerDa}), and Ahrefs says there is no evidence search engines use DA or DR (${SRC.ahrefsDr}). They can still help you compare: if every site ranking for your main phrase has a far higher score than yours, you probably need more mentions and links before that phrase is realistic.</p>
<div class="callout warn"><p><b>Watch out</b>Emails that open with "your SEO score is low" are often sent to thousands of sites at once. A low score on a free checker is not proof that anything is wrong.</p></div>

<h2>The scores Google does define: Core Web Vitals</h2>
<p>Google publishes its own "good" thresholds for page experience, the ${SRC.vitals}:</p>
<ul>
<li><b>LCP (Largest Contentful Paint)</b>, how fast the main content appears: 2.5 seconds or less.</li>
<li><b>INP (Interaction to Next Paint)</b>, how fast the page reacts to a tap or click: 200 milliseconds or less.</li>
<li><b>CLS (Cumulative Layout Shift)</b>, how much the page jumps around while loading: 0.1 or less.</li>
</ul>
<p>Search Console shows these for your real visitors. They are worth fixing because slow, jumpy pages lose customers, whatever they do for rankings.</p>

<h3>A short story</h3>
<p>Imran builds websites in Hyderabad. A client forwarded him a free checker's report: score 61, "poor". Imran ran Lighthouse: 92. The free checker had marked the site down for "too few words on the home page" and "no keyword in the domain name". Neither matters much. Instead of arguing about the number, he showed the client the Search Console clicks, which were growing, and fixed the two real problems Lighthouse found: missing image descriptions and one page blocked from Google by mistake. The client stopped forwarding reports.</p>

<h2>The numbers that actually matter</h2>
<ol>
<li><b>Clicks from Google</b> to the pages that sell, in Search Console.</li>
<li><b>Positions for your main phrases</b>, and whether they are moving up.</li>
<li><b>Enquiries</b> that came from search.</li>
<li><b>Clients</b> won from those enquiries.</li>
</ol>
<p>A score is a tool for finding problems. These four tell you whether SEO is working. To find which pages deserve your effort first, use <a href="/blog/80-20-rule-in-seo">the 80/20 rule in SEO</a>, and for the basics, <a href="/blog/seo-for-freelancers-in-india-beginners-guide">the beginner's SEO guide</a>.</p>

<h2>If you sell SEO: don't lead with a score</h2>
<p>Business owners receive "your SEO score is 54" emails every week and delete them. A message that names one specific, checkable thing on their site, such as "your booking page can't be found on Google because it's set to noindex", gets read. Research beats a number.</p>
<p>That research is what DealInSec is for. <a href="/">Client Radar</a> finds businesses that fit your service, checks each company's own website, and shows what it found with sources and dates, so your first message is about them, not a score. See also <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>.</p>

__CTA2__

<h2>The bottom line</h2>
<p>A good SEO score is 90 or more in Lighthouse, a shrinking error list in a site audit, and an authority score close to your competitors'. None of them decide your rankings. Use them to find problems, fix what matters, and judge your SEO by clicks, enquiries and clients.</p>

${sources(SRC.lighthouse, SRC.vitals, SRC.muellerDa, SRC.ahrefsDr)}
<p class="muted" style="font-size:13.5px">Lighthouse, Chrome and Search Console are Google products; Domain Authority is a Moz metric and Domain Rating an Ahrefs metric. DealInSec is not affiliated with any of them. The people in the examples are illustrations, not real clients.</p>`
        .replace("__CTA1__", h.cta("Pitch SEO clients with a finding, not a score", "Client Radar researches businesses that fit your service and shows what it found on their own sites, with sources. You write, or let it draft, and you send it. Free plan, no card."))
        .replace("__CTA2__", h.cta("Find SEO clients with evidence", "Describe who you want to work with. Client Radar finds matching businesses, explains why each one fits, and drafts a first message you send yourself.")),
    },
  ];
}
