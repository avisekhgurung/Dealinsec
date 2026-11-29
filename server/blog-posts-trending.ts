/**
 * Four time-sensitive posts published 21 Nov 2026, written to the SEO Machine article checklist
 * (github.com/TheCraigHewitt/seomachine, /write): a direct answer first, a Key takeaways block, two short named
 * scenarios, a call to action in the first 500 words and another near the end, natural-language FAQ, and sources.
 *
 *  - Google's November 2026 core update (rolling out from 10 Nov 2026)
 *  - Black Friday / Cyber Monday 2026 (27 and 30 Nov) for freelancers and agencies
 *  - The 15 Dec 2026 advance-tax instalment, the first December one under the Income-tax Act, 2025
 *  - Year-end client budgets: December for US/UK clients, January to March for Indian ones
 *
 * Same rules as the other news posts: every fact names who reported it, disputed or unconfirmed details are said to
 * be so, tax and legal points carry "not tax advice", no company's artwork or logos, and DealInSec is described only
 * as what shared/product-facts.ts says it does. Keep rupee amounts out of titles, descriptions and excerpts.
 */
import type { BlogPost } from "./blog";
import { trendingNov22Posts } from "./blog-posts-trending-nov22";
import { trendingNov24Posts } from "./blog-posts-trending-nov24";
import { trendingNov24bPosts } from "./blog-posts-trending-nov24b";
import { trendingNov27Posts } from "./blog-posts-trending-nov27";
import { trendingNov29Posts } from "./blog-posts-trending-nov29";
import { trendingNov29bPosts } from "./blog-posts-trending-nov29b";
import { trendingNov29cPosts } from "./blog-posts-trending-nov29c";
import { trendingNov29dPosts } from "./blog-posts-trending-nov29d";
import { trendingNov30Posts } from "./blog-posts-trending-nov30";

export interface TrendingHelpers {
  /** An inline call-to-action block that links to sign-up. */
  cta: (heading: string, sub: string) => string;
  /** A copy-ready template block (blog.ts `tpl`). Passed in so this file never imports blog.ts at runtime. */
  tpl: (n: number, title: string, body: string, when?: string) => string;
}

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 21 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;

const SRC = {
  serCore: ext("https://www.seroundtable.com/google-november-2026-core-update-42504.html", "Search Engine Roundtable"),
  sejCore: ext("https://www.searchenginejournal.com/google-november-2026-core-update/596614/", "Search Engine Journal"),
  status: ext("https://status.search.google.com/", "Google Search Status Dashboard"),
  coreDoc: ext("https://developers.google.com/search/updates/core-updates", "Google: core updates and your site"),
  helpful: ext("https://developers.google.com/search/docs/fundamentals/creating-helpful-content", "Google: creating helpful, people-first content"),
  metaBf: ext("https://about.fb.com/news/2025/11/how-black-friday-is-becoming-indias-new-shopping-moment/", "Meta: how Black Friday is becoming India's new shopping moment"),
  e4mBf: ext("https://www.exchange4media.com/marketing-news/indias-black-friday-gets-bigger-as-brands-start-early-and-spend-smarter-149737.html", "exchange4media"),
  indiaBriefing: ext("https://www.india-briefing.com/news/indias-advance-tax-due-dates-tax-year-2026-27-45178.html/", "India Briefing: advance tax calendar 2026-27"),
  caclub: ext("https://www.caclubindia.com/articles/advance-tax-due-dates-for-fy-202627-55345.asp", "CAclubindia"),
  taxguru58: ext("https://taxguru.in/income-tax/section-58-presumptive-taxation-income-tax-act-2025.html", "Taxguru on section 58"),
  itPortal: ext("https://www.incometax.gov.in/", "Income Tax e-filing portal"),
  digiday: ext("https://digiday.com/marketing/irrational-budget-dumping-end-year-means-use-lose-marketing-projects/", "Digiday on use-it-or-lose-it budgets"),
  drum: ext("https://www.thedrum.com/industry-insight/why-your-q4-budget-is-burning-a-hole-in-your-pockets", "The Drum"),
};

export function trendingPosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-21";
  return [
    /* ── 1. Google November 2026 core update ─────────────────────────────── */
    {
      slug: "google-november-2026-core-update",
      cluster: "marketing",
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "seo-vs-geo-vs-aeo-explained", "case-study-that-ranks-and-wins-clients"],
      title: "Google November 2026 Core Update: What Freelancers and Agencies Should Do Now",
      metaTitle: "Google November 2026 Core Update: What to Do Now",
      description:
        "Google's November 2026 core update began on 10 November. What it is, why a drop isn't a penalty, when to check traffic, and how SEO freelancers find clients.",
      date: D,
      updated: "2026-11-22",
      readMins: 8,
      excerpt: "Rankings are moving. Here is what the November 2026 core update is, why a drop is not a penalty, the one-week rule before you judge your traffic, and the honest pitch that wins SEO clients this month.",
      hero: { src: "/blog/search-answers-signal.jpg", alt: "Original illustration of a search box and ranked results, for a guide to Google's November 2026 core update", w: 1600, h: 900 },
      faq: [
        { q: "When did the Google November 2026 core update start?", a: "Google started rolling it out on 10 November 2026, according to its Search Status Dashboard as reported by Search Engine Roundtable and Search Engine Journal. Google said it applies to all languages and may take up to two weeks to finish, so around 24 November, though some past updates took longer." },
        { q: "My traffic dropped after the core update. Was my site penalised?", a: "Not necessarily. Google says a core update is not a penalty or a manual action. It re-ranks pages against each other, so a drop can mean other pages now look more helpful for that search. Wait until the rollout is complete, then compare a full week of Search Console data with a week before 10 November." },
        { q: "What should I change on my site after a core update?", a: "Google's guidance is to look at the whole site and ask whether its pages are helpful, reliable and written for people. Improve or merge thin pages, add real experience and proof, and fix pages that no longer answer the search well. Avoid quick tricks during the rollout. Recovery, if it comes, usually shows after later updates." },
        { q: "How can an SEO freelancer get clients after a Google update?", a: "Business owners notice drops and look for help. Pick a niche, check a few real sites in it, and write to the owner with one specific, honest observation about their site rather than a promise of rankings. Never guarantee a position: nobody outside Google controls rankings." },
      ],
      body: `<p class="lead">Google started rolling out its November 2026 core update on 10 November, and rankings are still moving. If you run your own site, or you are an SEO freelancer with clients asking "why did we drop?", this guide tells you what the update is, what Google says to do, and what to say to a worried client this week.</p>

<div class="answer"><p><b>Quick answer:</b> The Google November 2026 core update is a broad change to how Google ranks pages. It began on 10 November 2026, applies to all languages and, per Google, may take up to two weeks. It is not a penalty. Do not make big changes during the rollout. When Google marks it complete, wait one more week, then compare your Search Console data with the week before 10 November.</p></div>

${takeaways(
  "The update began on <b>10 November 2026</b>. Google gave a window of up to two weeks, so about 24 November, but past updates have sometimes run longer.",
  "It is the <b>third core update of 2026</b>, after March and May, as reported by Search Engine Roundtable.",
  "A drop is <b>not a penalty</b>. Core updates re-rank pages against each other.",
  "Judge results only after the rollout is <b>complete plus one week</b>.",
  "For SEO freelancers, this is the month business owners are <b>looking for help</b>. Win them with one honest observation, never a ranking guarantee.",
)}

<h2>What is the Google November 2026 core update?</h2>
<p>A core update is a broad change to Google's main ranking systems. It does not target one kind of site or one trick. Google runs several each year. This one, as reported by ${SRC.serCore} and ${SRC.sejCore}, started on 10 November 2026 at about 10 am Pacific time, which was late night on 10 November in India.</p>
<p>Google described it as a regular core update. It applies worldwide and to all languages, so Indian sites in English and in Hindi are both in scope. It follows the March 2026 update (27 March to 8 April) and the May 2026 update (21 May to 2 June).</p>
${figure("core-update-timeline.svg", "Timeline of the Google November 2026 core update: rollout from 10 November, completion expected by about 24 November, wait one more week, then compare Search Console data and improve pages")}

<h2>Is the November 2026 core update finished?</h2>
<p>As of 22 November 2026, we found no report that it had finished, and trackers still described it as rolling out. The only reliable place to check is the ${SRC.status}. Google posts there when an update is complete. Until then, any "winners and losers" list you see is a guess based on partial data.</p>

<h3>A drop is not a penalty</h3>
<p>Google says this plainly in ${SRC.coreDoc}: a core update is not a manual action and does not mean your site broke a rule. Think of a top-ten list for "best biryani in Hyderabad". If a new restaurant joins the list, someone drops out, and that restaurant did nothing wrong.</p>

__CTA1__

<h2>How to read your traffic after the update</h2>
<p>Most mistakes after an update come from looking too early. Use this order:</p>
<ol>
<li><b>Wait for "complete".</b> Watch the status dashboard.</li>
<li><b>Wait one more week.</b> Rankings settle after the rollout ends.</li>
<li><b>Compare like with like.</b> In Search Console, compare a full week after completion with a full week before 10 November. Same days of the week.</li>
<li><b>Look at pages, not the total.</b> Sort by pages that lost the most clicks. A site rarely drops evenly.</li>
<li><b>Check the searches.</b> For each losing page, open the queries. Did you drop for your main phrase, or for loosely related ones you were lucky to rank for?</li>
<li><b>Rule out other causes.</b> A site migration, a slow server, a broken tag or the season can look like an update.</li>
</ol>

<h3>An example of why waiting helps</h3>
<p>Say a web design studio sees its blog traffic drop by a third in the first days of an update. The tempting answer is to rewrite twenty posts that weekend. The better one is to wait, then sort by pages that lost clicks. If most of the loss turns out to sit on two old posts about free logo makers, which have nothing to do with the studio's services, then only those two need a decision. Rewriting all twenty would have cost a month and shown nothing about the cause.</p>

<h2>What Google says to do if you lost traffic</h2>
<p>Google gives no special checklist for this update. Its general advice is the same as before: look at your site as a whole and ask whether it is helpful, reliable and made for people, not for search engines. Its ${SRC.helpful} page has the full self-assessment. In practice, for a freelancer or small agency site, that means:</p>
<ul>
<li><b>Show real experience.</b> Real projects, real numbers, real screenshots. A <a href="/blog/case-study-that-ranks-and-wins-clients">case study with proof</a> beats a generic "10 tips" post.</li>
<li><b>Answer the search directly.</b> Put the short answer at the top of the page, then the detail.</li>
<li><b>Merge thin pages.</b> Five weak posts on one topic often do worse than one strong one.</li>
<li><b>Say who wrote it.</b> A name, a short bio and a way to check you are real.</li>
<li><b>Keep the basics right.</b> Fast pages, clear titles, one topic per page. Our <a href="/blog/seo-for-freelancers-in-india-beginners-guide">beginner's SEO guide for Indian freelancers</a> covers them.</li>
</ul>
<p>AI answers matter too. Pages that are clear, factual and well sourced tend to be the ones AI Overviews and chat assistants cite. See <a href="/blog/seo-vs-geo-vs-aeo-explained">SEO vs GEO vs AEO, explained</a>.</p>

<h2>For SEO freelancers: how to turn the update into clients</h2>
<p>Every core update creates the same moment. Business owners see a dip, search "why did my website traffic drop" and look for someone they can trust. That trust is easy to lose with one bad promise.</p>

<h3>What not to say</h3>
<ul>
<li>"I can get you back to number one." Nobody outside Google controls rankings, and Google's own guidance warns against anyone who guarantees them.</li>
<li>"Your site was penalised." Usually it was not, and saying so scares people for the wrong reason.</li>
<li>"I'll fix it in a week." Recovery from a core update usually shows over months, often after a later update.</li>
</ul>

<h3>What works instead</h3>
<p>Pick one niche, such as clinics in Pune or interior designers in Bengaluru. Look at a handful of real sites. Write to each owner with one specific, checkable observation and a small first step.</p>
<p>For example, to a dental clinic: "Your treatment pages don't list prices or timings, which patients search for." It is specific, the owner can check it in a minute, and it doesn't promise a ranking. A dozen messages like that take longer than one blast to hundreds of addresses, but a blast also risks spam complaints against your own domain. (Why that happens: <a href="/blog/bulk-outreach-is-killing-your-freelance-reputation">bulk outreach is killing your reputation</a>.)</p>
<p>The research step is the slow part, and it is what DealInSec does. <a href="/">Client Radar</a> finds real companies that fit your profile, checks each company's own website, and shows what it found with sources and dates. Then you write, or let it draft, a first message that you read and send yourself. If SEO is your service, see <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>, and for message structure, <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.</p>

<h2>What to tell your existing clients this week</h2>
${h.tpl(1, "Update note to a client", `Subject: Google's November update: what it means for {Client business}

Hi {Name},

Google began a core update on 10 November. It changes rankings across all sites and is still rolling out. It is not a penalty.

What I'm doing: watching your main pages and searches. I'll wait until Google says the update is complete, give it one more week to settle, then send you a clear before-and-after with anything we should change.

What I'm not doing: making big changes in a panic while things are still moving.

You'll hear from me by {date}.

{Your name}`, "Send before they ask. A calm note now is worth more than a long report later.")}

__CTA2__

<h2>The bottom line</h2>
<p>The November 2026 core update is a normal, broad re-ranking. Wait for it to finish, wait one more week, then fix the pages that actually lost, with real experience and clear answers. If you sell SEO, this is a good month to find clients, as long as you lead with honest observations and never a guarantee.</p>

${sources(SRC.serCore, SRC.sejCore, SRC.status, SRC.coreDoc, SRC.helpful)}
<p class="muted" style="font-size:13.5px">Google and Search Console are trademarks of Google LLC. DealInSec is not affiliated with Google. Rollout details may change; check the Search Status Dashboard for the official status.</p>`
        .replace("__CTA1__", h.cta("Business owners are asking for help this month", "Client Radar finds businesses that fit your service and shows what it found on their own sites, with sources. You write, you send. Free plan, no card."))
        .replace("__CTA2__", h.cta("Find your next SEO client with evidence, not guesswork", "Describe the clients you want. Client Radar researches real companies, explains why each one fits, and drafts a first message you send yourself.")),
    },

    /* ── 2. Black Friday 2026 for freelancers and agencies ─────────────────── */
    {
      slug: "black-friday-2026-for-freelancers-and-agencies",
      cluster: "business",
      region: "IN",
      related: ["how-much-to-charge-as-a-freelancer-in-india", "advance-payment-terms", "cold-email-templates-for-freelancers"],
      title: "Black Friday 2026 for Freelancers and Agencies: Should You Offer a Deal?",
      metaTitle: "Black Friday 2026 for Freelancers: Deals That Work",
      description:
        "Black Friday 2026 is on 27 November. Should freelancers and agencies discount? Four offers that win clients without cutting your rate, and who to pitch now.",
      date: D,
      readMins: 7,
      excerpt: "Black Friday is now a shopping moment in India too. Here is why a big discount on your rate usually backfires, four offers that work better, and why the brands running sales are your best clients this week.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop, notepad and coffee on a desk, planning a Black Friday offer for a freelance business", w: 1600, h: 1067 },
      faq: [
        { q: "When is Black Friday 2026?", a: "Black Friday 2026 is on Friday, 27 November 2026, the day after US Thanksgiving (26 November). Cyber Monday is on 30 November 2026. Indian retailers set their own sale dates, so check each one." },
        { q: "Should freelancers give Black Friday discounts?", a: "Usually not on your normal rate. A discount teaches clients to wait for the next sale and makes your usual price look inflated. A fixed-scope starter package, a bonus on prepaid work or a time-limited audit tends to bring the same new clients without lowering what you are worth." },
        { q: "What Black Friday offer can a service business run?", a: "Good options are a fixed-price starter package with a clear scope, extra value on a prepaid retainer, a small paid audit that leads to bigger work, or a booking slot for January at today's price. Put the end date and the scope in writing." },
      ],
      body: `<p class="lead">Black Friday 2026 falls on Friday, 27 November, and Cyber Monday on 30 November. Shops will shout about discounts all week. If you are a freelancer or run a small agency in India, should you join in? Usually, not with a discount on your rate. There are better ways to use the week.</p>

<div class="answer"><p><b>Quick answer:</b> Most freelancers and service agencies should not cut their normal rate for Black Friday. Offer extra value instead: a fixed-price starter package, a bonus on prepaid work, or a small paid audit. And spend the week pitching the brands that are running Black Friday sales, because they need landing pages, ads, emails and content right now.</p></div>

${takeaways(
  "<b>Black Friday 2026 is 27 November</b>, Cyber Monday is 30 November. Small Business Saturday falls on 28 November.",
  "Meta reported in 2025 that Black Friday is becoming <b>a real shopping moment in India</b>, not only in the US.",
  "A discount on your rate <b>trains clients to wait</b> and makes your usual price look padded.",
  "Four offers that work better: <b>starter package, prepaid bonus, paid audit, January slot at today's price</b>.",
  "The bigger chance is <b>selling to businesses running sales</b>: D2C brands, shops and coaches need help this week.",
)}

<h2>Black Friday 2026 dates</h2>
<table class="cmp">
<tr><th>Day</th><th>Date</th><th>What it means for you</th></tr>
<tr><td>US Thanksgiving</td><td>Thursday, 26 November 2026</td><td>US clients are offline. Don't expect replies.</td></tr>
<tr><td>Black Friday</td><td>Friday, 27 November 2026</td><td>The main sale day. Brands are busy running it, not buying.</td></tr>
<tr><td>Small Business Saturday</td><td>Saturday, 28 November 2026</td><td>A good day to share your own small-business story.</td></tr>
<tr><td>Cyber Monday</td><td>Monday, 30 November 2026</td><td>Online sale day. After it, December planning begins.</td></tr>
</table>
<p>Indian retailers announce their own dates. Many run sales for the whole week or longer, as ${SRC.e4mBf} reported for last year's season.</p>

<h2>Why a Black Friday discount on your rate usually backfires</h2>
<p>A product shop can discount old stock. A freelancer sells hours, skill and attention, and none of those are old stock. A 40% off offer sends three messages you don't want to send:</p>
<ul>
<li><b>"My normal price has room in it."</b> Clients will ask for the same cut next time.</li>
<li><b>"Wait for the sale."</b> Your best clients learn to hold work until November.</li>
<li><b>"I'm competing on price."</b> That puts you next to the cheapest bid on every marketplace.</li>
</ul>
<p>If you have not set your prices with care yet, start with <a href="/blog/how-much-to-charge-as-a-freelancer-in-india">how much to charge as a freelancer in India</a>.</p>

__CTA1__

<h2>Four Black Friday offers that work for service businesses</h2>
<h3>1. A fixed-price starter package</h3>
<p>Take one small, clear piece of work and give it a fixed price and a fixed scope. For example, "a one-page landing site in 7 days" or "a 30-day Instagram content calendar". New clients get a low-risk way to try you, and your hourly rate stays the same. Write the scope down so it cannot grow. See <a href="/blog/scope-creep">how to stop scope creep</a>.</p>

<h3>2. A bonus on prepaid work</h3>
<p>Instead of lowering the price, add something. "Book three months of SEO by 30 November and get a technical audit included." The client feels the deal, and you get paid upfront. Put the payment terms in writing: <a href="/blog/advance-payment-terms">advance payment terms</a> explains how.</p>

<h3>3. A small paid audit</h3>
<p>A paid review of a website, an ad account or a brand kit, with three clear fixes. It is a useful thing on its own, and it often leads to the bigger project. Price it so it is worth your time even if nothing follows.</p>

<h3>4. A January slot at today's price</h3>
<p>If you plan to raise your rates in the new year, say so. "Book a January project before 30 November at this year's rate." It is honest, it gives a real reason to decide now, and it fills your January.</p>

<h3>A short story</h3>
<p>Last year Karan, a video editor in Kolkata, offered 50% off for Black Friday. He got six new clients. Four of them never came back at full price, and one asked for the same discount in February. This year he is offering "10 short-form edits at a fixed price, delivered by 15 December", with his rate unchanged. Same appeal, none of the damage.</p>

<h2>The bigger chance: sell to businesses running Black Friday sales</h2>
<p>Here is the part most freelancers miss. The brands running Black Friday sales need help right now: a sale landing page, ad creatives, product photos, email sequences, WhatsApp broadcasts, faster checkout pages. And after the sale, they need someone to make sense of the results.</p>
<p>${SRC.metaBf} said Indian shoppers are taking part in Black Friday and the wider "Cyber 5" days more each year. That means more Indian D2C brands, shops and coaches running sales, and many of them run on small teams.</p>
<p>Who to look for this week:</p>
<ul>
<li><b>D2C brands</b> with a sale banner but a slow or broken product page.</li>
<li><b>Local shops and cafes</b> announcing offers on Instagram but with no booking or order link.</li>
<li><b>Coaches and course sellers</b> with a "Black Friday price" and no follow-up email.</li>
</ul>
<p>Write to each with one specific, helpful observation, not a template. For the message itself, see <a href="/blog/cold-email-templates-for-freelancers">cold email templates for freelancers</a>.</p>
${h.tpl(1, "Pitch to a brand running a Black Friday sale", `Subject: Your Black Friday page on mobile

Hi {Name},

I saw {Brand}'s Black Friday offer on {where you saw it}. On my phone, the sale page took a while to load and the "Buy" button sat below three large images.

On a sale day, that's where shoppers drop off. I build fast sale pages for D2C brands; {one short proof, e.g. a past result}.

If it's useful, I can send you a two-minute screen recording of three quick fixes before Friday. No charge for the recording.

{Your name}
{Your website}`, "Send it early in the week. By Friday, they're busy running the sale.")}

__CTA2__

<h2>Use the quiet days after Cyber Monday</h2>
<p>The first week of December is quieter for many service businesses. Use it to follow up with everyone you pitched, send invoices for November work (<a href="/tools/payment-reminder-email-generator">the payment reminder email generator</a> helps with late ones), and plan the clients you want next year.</p>

<h2>The bottom line</h2>
<p>Black Friday is a sale for products. For services, keep your rate and add value: a starter package, a prepaid bonus, a paid audit or a January slot. Then spend the week helping the businesses that are running sales, because that is where the paid work is.</p>

${sources(SRC.metaBf, SRC.e4mBf)}
<p class="muted" style="font-size:13.5px">Dates are based on US Thanksgiving (the fourth Thursday of November). Indian retailers publish their own sale dates. The people in the examples are illustrations, not real clients.</p>`
        .replace("__CTA1__", h.cta("Find the brands that need help this week", "Client Radar finds real businesses that fit your service, checks their own websites and shows what it found, with sources. You send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Pitch with a reason, not a discount", "Research a company, see a dated reason to reach out, and get a first message drafted from facts. You read it and send it yourself.")),
    },

    /* ── 3. Advance tax 15 December 2026 ──────────────────────────────────── */
    {
      slug: "advance-tax-for-freelancers-15-december-2026",
      cluster: "business",
      region: "IN",
      related: ["how-much-to-charge-as-a-freelancer-in-india", "freelance-invoice-guide", "find-international-clients-from-india"],
      title: "Advance Tax for Freelancers: The 15 December 2026 Instalment, Explained Simply",
      metaTitle: "Advance Tax for Freelancers: 15 December 2026 Guide",
      description:
        "Advance tax for freelancers: 75% of your 2026-27 tax is due by 15 December 2026. Who must pay, the section 58 exception, interest and how to pay online.",
      date: D,
      updated: "2026-11-22",
      readMins: 8,
      excerpt: "Freelancers with foreign clients often owe advance tax and don't know it. A plain-words guide to the 15 December 2026 instalment: who pays, the 75% rule, the section 58 exception, interest and the steps to pay online.",
      hero: { src: "/blog/quotation-format-review.webp", alt: "Reviewing invoices and tax papers at a desk before paying advance tax", w: 1600, h: 1068 },
      faq: [
        { q: "What is the advance tax due date in December 2026?", a: "15 December 2026. By then you should have paid, in total, 75% of your estimated tax for tax year 2026-27 (1 April 2026 to 31 March 2027), as reported under section 408 of the Income-tax Act, 2025. The other dates are 15 June (15%), 15 September (45%) and 15 March 2027 (100%)." },
        { q: "Do freelancers have to pay advance tax?", a: "Yes, if your estimated tax for the year, after TDS already deducted, is 10,000 rupees or more. Freelancers with foreign clients are often caught out, because foreign clients do not deduct Indian TDS, so all of the tax is still to pay." },
        { q: "I use presumptive taxation (44ADA). Do I pay in December?", a: "Professionals who use presumptive taxation, now under section 58 of the Income-tax Act, 2025 in place of the old section 44ADA, can pay the whole year's advance tax in one instalment by 15 March 2027, as reported by tax commentators. Confirm your case with a chartered accountant." },
        { q: "What happens if I miss the advance tax instalment?", a: "You pay interest on the shortfall, roughly 1% a month, until it is made up. There is no separate fine for missing an instalment itself, but the interest adds up, so it is cheaper to pay late than not at all." },
      ],
      body: `<p class="lead">If you freelance in India and earn well, 15 December 2026 is a date to circle. It is the third advance tax instalment for tax year 2026-27, and the first December one under the new Income-tax Act, 2025. Many freelancers, especially those paid by foreign clients, don't know they owe it until interest shows up.</p>

<div class="answer"><p><b>Quick answer:</b> By 15 December 2026 you should have paid 75% of your estimated income tax for 1 April 2026 to 31 March 2027, if that tax (after TDS) is 10,000 rupees or more. If you use presumptive taxation as a professional (section 58, which replaced 44ADA), you can instead pay it all by 15 March 2027. Pay online through e-Pay Tax on the income tax portal. This is general information, not tax advice.</p></div>

${takeaways(
  "Due date: <b>15 December 2026</b>. Total paid by then should be <b>75%</b> of the year's estimated tax.",
  "It applies if your tax after TDS is <b>10,000 rupees or more</b> for the year.",
  "<b>Foreign clients don't deduct Indian TDS</b>, so freelancers paid from abroad usually owe the most advance tax.",
  "Professionals on presumptive tax (<b>section 58</b>, earlier 44ADA) can pay everything by <b>15 March 2027</b>.",
  "Missing it costs <b>interest of about 1% a month</b> on the shortfall, so pay late rather than never.",
)}

<h2>What changed in 2026: the Income-tax Act, 2025</h2>
<p>From 1 April 2026, income is taxed under the Income-tax Act, 2025, which replaced the 1961 Act. Two things you will notice:</p>
<ul>
<li><b>"Tax year" replaces "previous year" and "assessment year".</b> Income earned from 1 April 2026 to 31 March 2027 is tax year 2026-27.</li>
<li><b>Section numbers changed.</b> The advance tax schedule is reported as section 408 (it was 211), and presumptive tax for professionals as section 58 (it was 44ADA). The rules themselves stayed largely the same, according to ${SRC.indiaBriefing} and ${SRC.caclub}.</li>
</ul>

<h2>Advance tax due dates for tax year 2026-27</h2>
${figure("advance-tax-ladder.svg", "Advance tax due dates for tax year 2026-27: 15% by 15 June 2026, 45% by 15 September 2026, 75% by 15 December 2026 and 100% by 15 March 2027, with presumptive professionals paying all by 15 March")}
<table class="cmp">
<tr><th>Due date</th><th>Total paid by this date</th></tr>
<tr><td>15 June 2026</td><td>15% of the year's tax</td></tr>
<tr><td>15 September 2026</td><td>45%</td></tr>
<tr><td><b>15 December 2026</b></td><td><b>75%</b></td></tr>
<tr><td>15 March 2027</td><td>100%</td></tr>
</table>
<p>The percentages are totals, not separate slices. If you paid 45% by September, you need another 30% by 15 December.</p>

__CTA1__

<h2>Do freelancers have to pay advance tax?</h2>
<p>Yes, if your tax for the year, after subtracting TDS, will be 10,000 rupees or more. "Freelancer" makes no difference: you have professional income, and nobody is deducting all of your tax for you.</p>
<h3>Why freelancers with foreign clients get caught</h3>
<p>Indian companies often deduct TDS when they pay a professional, and that TDS counts towards your tax. A client in the US, UK or Dubai does not deduct Indian TDS. So if most of your money comes from abroad, almost all of your tax is still unpaid until you pay it yourself.</p>
<p>For example, a UI designer in Bengaluru starts working for two US startups in April. By November they have earned more than in all of last year, none of it with TDS, and have paid no advance tax in June or September. The practical step is to have the year's tax estimated, pay the 75% by 15 December, and accept the interest on the missed instalments, which keeps growing the longer it is left. If you work with clients abroad, <a href="/blog/find-international-clients-from-india">finding international clients from India</a> covers the business side too.</p>

<h2>How to work out your December instalment</h2>
<ol>
<li><b>Estimate your income for the full year</b>, 1 April 2026 to 31 March 2027. Use what you've earned so far plus a careful guess for the rest. Your invoices are the best record; see <a href="/blog/freelance-invoice-guide">the freelance invoice guide</a>.</li>
<li><b>Subtract business expenses</b> (or use presumptive income, below) to get taxable income.</li>
<li><b>Work out the tax</b> under the regime you use. A CA or the portal's calculator helps.</li>
<li><b>Subtract TDS</b> already deducted by Indian clients. Check it in your Form 26AS or annual information statement on the portal.</li>
<li><b>Take 75%</b> of what is left, and subtract what you already paid in June and September. That is your December payment.</li>
</ol>
<div class="callout tip"><p><b>Example</b>Say your estimated tax for the year after TDS is 1,20,000 rupees. 75% of that is 90,000. You paid 54,000 by September. So you pay 36,000 by 15 December 2026.</p></div>

<h2>The presumptive tax exception (section 58, earlier 44ADA)</h2>
<p>Many freelancers in design, development, consulting and other professions use presumptive taxation. You declare a fixed share of your receipts as income and skip detailed expense accounts. Under the 2025 Act, ${SRC.taxguru58} and other commentators report that:</p>
<ul>
<li>it is now <b>section 58</b>, replacing section 44ADA;</li>
<li>presumed income is <b>50% of gross receipts</b> (or more if you actually earned more);</li>
<li>the receipts limit is <b>50 lakh rupees</b>, or <b>75 lakh</b> if cash receipts are no more than 5% of the total;</li>
<li>advance tax can be paid in <b>one instalment by 15 March 2027</b>, so the December date does not apply.</li>
</ul>
<p>Paying in March is allowed, but it does not have to be the plan. Some freelancers still pay in December so they are not hit by one large bill in March.</p>

<h2>Interest if you pay less or late</h2>
<p>There is no penalty for missing an instalment as such, but you pay interest on the shortfall, roughly 1% a month. These rules are reported as sections 424 and 425 of the new Act (234B and 234C before). In the example above, missing the 36,000 December payment entirely could cost roughly 1,000 rupees in interest by March, and more if you go past March. Paying late is far cheaper than not paying.</p>

<h2>How to pay advance tax online</h2>
<ol>
<li>Go to the ${SRC.itPortal} and log in with your PAN.</li>
<li>Choose <b>e-File, then e-Pay Tax</b>, and create a new payment.</li>
<li>Pick <b>Income Tax</b>, the right tax year (2026-27), and <b>Advance Tax</b> as the type of payment.</li>
<li>Enter the amount and pay by net banking, UPI, card or at a bank.</li>
<li><b>Download the receipt</b> (the challan) and keep it with your records. You will need it when you file your return.</li>
</ol>

__CTA2__

<h2>A simple habit for next year</h2>
<p>Every time a client pays you, move a fixed share, say 15 to 20%, into a separate savings account for tax. On each due date the money is already there. It helps to know who has paid and who is still late; chasing payments is covered in <a href="/blog/how-to-follow-up-on-unpaid-invoice">how to follow up on an unpaid invoice</a>.</p>

<h2>The bottom line</h2>
<p>By 15 December 2026, have 75% of your year's estimated tax paid, unless you are on presumptive tax and choose to pay it all by 15 March 2027. Freelancers with foreign clients should check first, because nobody else has paid any of their tax for them. When in doubt, ask a chartered accountant.</p>

${sources(SRC.indiaBriefing, SRC.caclub, SRC.taxguru58, SRC.itPortal)}
<p class="muted" style="font-size:13.5px">General information about Indian income tax as reported on 21 Nov 2026. It is not tax or legal advice, and section numbers under the Income-tax Act, 2025 are as reported by tax commentators. Your situation may differ; check with a chartered accountant.</p>`
        .replace("__CTA1__", h.cta("Know what you've earned before you estimate tax", "DealInSec keeps your quotations, invoices and who has paid in one place, free on every plan. And when you want new clients, Client Radar finds them."))
        .replace("__CTA2__", h.cta("Invoices and payment tracking, free on every plan", "Raise invoices, see who hasn't paid and how late, and keep every receipt next to the deal. No card needed.")),
    },

    /* ── 4. Year-end client budgets ───────────────────────────────────────── */
    {
      slug: "year-end-budgets-best-time-to-pitch-clients",
      cluster: "finding-clients",
      region: "IN",
      related: ["find-international-clients-from-india", "cold-email-templates-for-freelancers", "how-to-research-a-company-before-outreach"],
      title: "Year-End Budgets: The Best Time to Pitch US, UK and Indian Clients",
      metaTitle: "Year-End Budgets: When to Pitch Clients (2026 Guide)",
      description:
        "Year-end budgets: pitch US and UK clients in early December and Indian clients before 31 March. When to reach out, what to offer, and a message to send.",
      date: D,
      readMins: 7,
      excerpt: "Budgets are decided on a calendar. US and UK clients often spend leftovers in December; Indian clients before the 31 March close. Pitch before the money is decided, with an offer that fits the timing.",
      hero: { src: "/blog/deal-management-handshake.webp", alt: "Two people agreeing a project with a handshake, timed to a client's year-end budget", w: 1600, h: 1068 },
      faq: [
        { q: "When is the best time to pitch clients for a new project?", a: "Just before budgets are decided. Many US and UK companies run on the calendar year, so early December (for leftover budget) and January (for the new year's plans) are good. Indian companies mostly use the April to March financial year, so January to March is the season for leftover budget." },
        { q: "What is a use-it-or-lose-it budget?", a: "A budget that resets at the end of the financial year. Money not spent by then is lost, and a team that underspends may get less next year. That pushes some teams to spend what is left on small, useful projects near the year-end." },
        { q: "Is December a bad month to look for clients?", a: "The second half is slow in the US and UK because of the holidays. The first two weeks are often good: decision makers are still at work, and some have money to spend or next year's plan to fill. Send early and follow up in early January." },
      ],
      body: `<p class="lead">Company budgets run on a calendar. Pitch at the right point in that calendar and the same message gets a "yes, let's do it before the year ends". Pitch at the wrong point and it gets "come back next quarter". For freelancers and agencies in India selling to clients at home and abroad, there are two seasons to know.</p>

<div class="answer"><p><b>Quick answer:</b> Many US and UK companies plan on the calendar year, so the best time to pitch them is the first two weeks of December (for leftover budget) and January (for new plans). Indian companies mostly close their books on 31 March, so pitch them from January to early March. Offer small, fixed-scope projects that can be paid for before the year closes.</p></div>

${takeaways(
  "<b>US/UK clients</b>: many budget on the calendar year. Pitch in <b>early December</b>, then follow up in <b>January</b>.",
  "<b>Indian clients</b>: the financial year ends <b>31 March</b>. Pitch from <b>January to early March</b>.",
  "Year-end money goes to <b>small, clear, finishable projects</b>, not big programmes.",
  "<b>Avoid the last two weeks of December</b> for US/UK outreach. Most decision makers are away.",
  "Always <b>ask when their year ends</b>. Plenty of companies use a different financial year.",
)}

<h2>Why year-end budgets matter for freelancers</h2>
<p>Many teams get a yearly budget. If they don't spend it, they may lose it, and next year they may be given less. ${SRC.digiday} has reported for years on marketers trying to spend what is left in the final quarter, and agencies seeing a rush of "can we do something before December 31?" requests. Not every company works this way, and ${SRC.drum} has argued that rushed year-end spending is often wasteful. But the pattern is real enough to plan around.</p>
<p>What it means for you: in the weeks before a budget closes, a buyer with money left wants a small, useful project that can be finished and invoiced quickly. In the weeks after, a buyer with a fresh budget wants a plan for the year.</p>

${figure("year-end-budget-calendar.svg", "Calendar of client budget seasons: US and UK companies on the calendar year spend leftover budget in December and start new projects in January, Indian companies spend leftover budget before 31 March")}

<h2>US and UK clients: pitch in early December</h2>
<p>For calendar-year companies, December has two halves:</p>
<ul>
<li><b>1 to 15 December:</b> people are still working, budgets are being closed, and next year's plans are being written. A good time to reach out.</li>
<li><b>16 to 31 December:</b> holidays. Replies slow down a lot. Messages sent now often get buried.</li>
</ul>
<p>So send in the first half of December. If they say "not now", ask to talk in the second week of January, when the new budget is live.</p>

__CTA1__

<h3>A short story</h3>
<p>Arjun runs a three-person web agency in Siliguri. In early December last year he wrote to fifteen small US software companies. Each message pointed out one thing on their site, like a pricing page without a clear call to action, and offered a fixed-price fix that could be done by 20 December. Two said yes that month, because they had budget to use. Four more replied "talk in January". He followed up on 12 January, and one of those became his largest client of the year.</p>

<h2>Indian clients: pitch from January to early March</h2>
<p>Most Indian companies use the April to March financial year. Their "use it before it's gone" season is January to March, with the final weeks of March busy with closing the books. That makes January and February the sweet spot:</p>
<ul>
<li><b>January:</b> teams know what is left for the year.</li>
<li><b>February:</b> projects that start now can still finish and be invoiced before 31 March.</li>
<li><b>Late March:</b> finance teams are closing the year. New approvals slow down.</li>
</ul>
<p>If you invoice an Indian client for year-end work, make sure the invoice is dated and sent before the close. See <a href="/blog/freelance-invoice-guide">the freelance invoice guide</a> and the <a href="/tools/gst-invoice-generator">GST invoice generator</a>.</p>

<h2>What to offer at year-end</h2>
<p>Year-end buyers want something they can approve fast and finish soon. Good offers:</p>
<ul>
<li><b>A fixed-price, fixed-scope project</b> done by a set date. "Speed up your five main pages by 20 December."</li>
<li><b>A paid audit or plan for next year</b>, such as a content plan, an SEO review or a design system check.</li>
<li><b>Prepaid hours or a retainer</b> starting in January, paid from this year's budget, with clear <a href="/blog/advance-payment-terms">advance payment terms</a>.</li>
</ul>
<p>Avoid big, open-ended proposals. Nobody signs a six-month programme in the last two weeks of a budget year.</p>

<h2>A message to send this week</h2>
${h.tpl(1, "Year-end pitch to a US or UK company", `Subject: A quick fix before the year ends

Hi {Name},

I was looking at {Company}'s {page or product} and noticed {one specific, checkable observation}.

If you have budget to use before the year ends, I can fix this as a fixed-price project, finished by {date before 20 December}. If the timing is wrong, I'm happy to talk in January when you're planning next year.

{One line of proof: a past result or a link to similar work}

{Your name}`, "Send between 1 and 15 December. Follow up once in the second week of January.")}
<p>The observation is what makes this work. A real one needs research: who the company is, what they sell, what is weak on their site, and who decides. Here's <a href="/blog/how-to-research-a-company-before-outreach">how to research a company before outreach</a>, and more message ideas are in <a href="/blog/cold-email-templates-for-freelancers">cold email templates for freelancers</a>.</p>
<p>That research is the part DealInSec speeds up. <a href="/">Client Radar</a> finds companies that fit your profile in the countries you choose, checks each company's own website, and shows dated reasons to reach out with their sources. Mika, the message writer, drafts a first message from those facts. You read it and send it yourself.</p>

__CTA2__

<h2>Ask when their year ends</h2>
<p>All of this is a pattern, not a rule. Plenty of US and UK companies have financial years that end in March, June or September. Some Indian subsidiaries of foreign companies follow the parent's calendar. On a first call, ask: "When does your financial year end?" It tells you when money is decided, and it shows you think about their business, not only your invoice.</p>

<h2>The bottom line</h2>
<p>Pitch before the budget is decided: early December for many US and UK companies, January to early March for Indian ones. Offer something small, clear and finishable, back it with one real observation, and follow up when the new budget opens.</p>

${sources(SRC.digiday, SRC.drum)}
<p class="muted" style="font-size:13.5px">Budget timing varies by company. The people in the examples are illustrations, not real clients.</p>`
        .replace("__CTA1__", h.cta("Find companies worth pitching before their year ends", "Choose who you want and where. Client Radar researches real companies against your profile, with sources and dates, and you send every message yourself. Free plan, no card."))
        .replace("__CTA2__", h.cta("Research ten companies before 15 December", "Describe your ideal client, pick the countries, and get researched companies with a reason to reach out now. Start free, no card.")),
    },
    ...trendingNov22Posts(h),
    ...trendingNov24Posts(h),
    ...trendingNov24bPosts(h),
    ...trendingNov27Posts(h),
    ...trendingNov29Posts(h),
    ...trendingNov29bPosts(h),
    ...trendingNov29cPosts(h),
    ...trendingNov29dPosts(h),
    ...trendingNov30Posts(h),
  ];
}
