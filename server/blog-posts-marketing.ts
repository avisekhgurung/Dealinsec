/**
 * Ten posts published 20 Nov 2026 in the "marketing" cluster: marketing, SEO and GEO (being found and cited by AI
 * answer engines) for freelancers and small agencies in India.
 *
 * Rules these posts keep: no promised rankings, no invented statistics (a study is named and its number hedged), what
 * search engines have NOT confirmed is said plainly (llms.txt), and DealInSec is described only as what it is: a tool
 * that finds and researches clients. It is not an SEO tool and no post says it is.
 */
import type { BlogPost } from "./blog";
import type { PostHelpers } from "./blog-posts-gta6";

const SEARCH = (alt: string) => ({ src: "/blog/search-answers-signal.jpg", alt, w: 1600, h: 900 });
const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const SRC = {
  geoPaper: ext("https://arxiv.org/abs/2311.09735", "GEO: Generative Engine Optimization (research paper)"),
  helpful: ext("https://developers.google.com/search/docs/fundamentals/creating-helpful-content", "Google: creating helpful, people-first content"),
  starter: ext("https://developers.google.com/search/docs/fundamentals/seo-starter-guide", "Google: SEO starter guide"),
  spam: ext("https://developers.google.com/search/docs/essentials/spam-policies", "Google: spam policies"),
  aiFeatures: ext("https://developers.google.com/search/docs/appearance/ai-features", "Google: AI features and your website"),
  local: ext("https://support.google.com/business/answer/7091", "Google: how local ranking works"),
  llms: ext("https://llmstxt.org/", "llmstxt.org"),
};
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 20 Nov 2026.</p>`;

export function marketingPosts(h: PostHelpers): BlogPost[] {
  const cta = h.cta(
    "Marketing brings clients to you. Radar goes to them.",
    "While your content grows, find clients directly: Client Radar researches real companies that fit you, with sources shown, and you send every message yourself. Free plan, no card.",
  );
  const D = "2026-11-20";
  const cluster = "marketing" as const;
  return [
    {
      slug: "geo-generative-engine-optimization-for-freelancers",
      cluster,
      region: "IN",
      related: ["seo-vs-geo-vs-aeo-explained", "how-to-get-cited-by-chatgpt-and-ai-overviews", "seo-for-freelancers-in-india-beginners-guide"],
      title: "GEO for Freelancers: How to Show Up When Clients Ask ChatGPT and Google's AI",
      metaTitle: "GEO (Generative Engine Optimization) for Freelancers",
      description:
        "GEO (generative engine optimization) for freelancers: how to show up when clients ask ChatGPT or Google's AI who to hire, and seven honest steps that help.",
      date: D,
      readMins: 6,
      excerpt: "Clients are starting to ask AI 'who can build my clinic's website in Pune?'. What decides whether your name is in the answer, and seven honest steps that improve your chances.",
      hero: SEARCH("Original illustration of a search box with an AI answer card and citations, for a guide to generative engine optimization"),
      faq: [
        { q: "What is GEO in marketing?", a: "GEO means generative engine optimization: making your business easy for AI answer tools, such as ChatGPT, Gemini, Perplexity and Google's AI Overviews, to find, understand and mention. It builds on normal SEO and adds clear facts, sources and consistent information about you across the web." },
        { q: "Can I pay to appear in ChatGPT answers?", a: "Be careful with anyone selling guaranteed placement in AI answers. Nobody outside those companies controls what the models say. What you can do is make your information clear, consistent and well supported, which improves the odds." },
      ],
      body: `<p class="lead">A clinic owner in Pune used to type "website designer near me" into Google. Today some of them ask an AI assistant: "Who can build a booking website for my dental clinic, and what should it cost?" The assistant gives one answer with a few names. If you are not one of them, you were never in the race.</p>

<div class="answer"><p><b>Quick answer:</b> GEO (generative engine optimization) is the work of making your business easy for AI answer tools to find, understand and mention. It starts with normal SEO, then adds clear facts about you, proof from other sites, and the same details everywhere. Nobody can guarantee a mention, but these steps raise your chances.</p></div>

<h2>How an AI answer gets made</h2>
<p>In simple terms, the tool reads many pages, picks the ones that seem relevant and trustworthy, and writes a summary. So two things matter: can it find a page about you that answers the question, and does it have reasons to trust that page?</p>
<p>The term GEO comes from a 2023 research paper by a team that included researchers at IIT Delhi and Princeton. In their tests, pages that added clear statistics, quotations and cited sources were shown noticeably more often in AI answers, by up to around 40% for some methods. That was one study on one benchmark, so treat the number as a direction, not a promise.</p>

<h2>Seven things that help</h2>
<ol>
<li><b>Say plainly what you do, for whom, and where.</b> "I build booking websites for clinics in Pune" is easy for a machine to repeat. "Crafting digital experiences" is not.</li>
<li><b>Answer real questions on your site.</b> Write pages for the questions clients ask: price ranges, timelines, what is included. Put a short direct answer at the top.</li>
<li><b>Add facts and proof.</b> Numbers from real projects, client names (with permission), dates. Vague claims get skipped.</li>
<li><b>Keep your details the same everywhere.</b> Name, service, city and prices should match on your site, LinkedIn, Google Business Profile and directories. Mismatched details confuse both people and machines.</li>
<li><b>Get mentioned by others.</b> A client's testimonial on their own site, a guest post, a directory listing in your niche. AI tools lean on what others say about you.</li>
<li><b>Do the SEO basics.</b> A fast site, clear titles, one topic per page. Start with <a href="/blog/seo-for-freelancers-in-india-beginners-guide">our beginner's guide to SEO</a>.</li>
<li><b>Check what AI already says about you.</b> Ask a few assistants about your name and your service. If the answer is wrong, find the page it came from and fix that page.</li>
</ol>

<h2>We learned step 7 ourselves</h2>
<p>AI summaries about DealInSec once repeated an out-of-date description. It was not on our website. It came from an old public page elsewhere. The fix was to correct the source, not to argue with the AI.</p>

<h2>Do not wait for it</h2>
<p>GEO and SEO take months. While they grow, go to clients directly: choose who you want, research them and write to them. That is what <a href="/">Client Radar</a> is for. If you sell SEO yourself, see <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>.</p>

__CTA__

${sources(SRC.geoPaper, SRC.aiFeatures, SRC.helpful)}`.replace("__CTA__", cta),
    },
    {
      slug: "seo-for-freelancers-in-india-beginners-guide",
      cluster,
      region: "IN",
      related: ["can-i-do-seo-myself", "free-keyword-research-for-freelancers", "how-much-does-seo-cost", "google-business-profile-for-freelancers-india", "geo-generative-engine-optimization-for-freelancers"],
      title: "SEO for Freelancers in India: A Beginner's Guide for Your Own Website",
      metaTitle: "SEO for Freelancers in India: Beginner's Guide",
      description:
        "SEO for freelancers in India, a beginner's guide: pick phrases you can win, build five pages that matter, fix the basics and earn first links. No tricks.",
      date: D,
      readMins: 6,
      excerpt: "You do not need to be an SEO expert to be found. Five pages, the right phrases and a few basics are enough to start getting enquiries from search.",
      hero: SEARCH("Original illustration of a search bar and a rising chart, for a beginner's guide to SEO for freelancers in India"),
      faq: [
        { q: "How long does SEO take to work for a freelancer?", a: "Usually a few months before you see steady visits, and it depends on how many others are competing for the same phrase. Narrow phrases, such as a service plus a city, tend to move sooner than broad ones." },
        { q: "Do I need a website, or is LinkedIn enough?", a: "LinkedIn is a good start, but you do not own it. A simple website of your own gives you pages that can appear in search for exactly what you sell, and a place clients can check before they contact you." },
      ],
      body: `<p class="lead">Most freelancers treat SEO like a mystery only agencies understand. For a one-person business it is much simpler: be the clearest answer on the internet to a small question, such as "Shopify developer in Jaipur".</p>

<div class="answer"><p><b>Quick answer:</b> Pick narrow phrases your clients really type (a service, plus a type of client or a city). Build five clear pages. Make the site fast and readable on a phone. Get listed and mentioned in a few real places. Then add one helpful article a month. Expect months, not days.</p></div>

<h2>Step 1: choose phrases you can win</h2>
<p>You will not rank for "web developer". You can rank for "WooCommerce developer for bakeries" or "SEO consultant in Indore". A good phrase has three parts: what you do, for whom, and often where. How to find them free is in <a href="/blog/free-keyword-research-for-freelancers">free keyword research for freelancers</a>.</p>

<h2>Step 2: build five pages</h2>
<ol>
<li><b>Home:</b> what you do, for whom, with proof, in the first screen.</li>
<li><b>One page per service:</b> what is included, a price range, the timeline, common questions.</li>
<li><b>Work:</b> two or three case studies with results. See <a href="/blog/case-study-that-ranks-and-wins-clients">how to write a case study</a>.</li>
<li><b>About:</b> your name, photo, city and experience. Real people are trusted more.</li>
<li><b>Contact:</b> email, phone or WhatsApp, and a short form.</li>
</ol>

<h2>Step 3: fix the basics</h2>
<ul>
<li><b>Page title:</b> the phrase plus your name, under about 60 characters. "Shopify Developer in Jaipur | Asha Mehta".</li>
<li><b>One main heading</b> per page that says the same thing in plain words.</li>
<li><b>Speed:</b> compress images. Most visitors in India are on a phone.</li>
<li><b>Free tools:</b> add your site to Google Search Console so Google knows it exists and you can see what people searched.</li>
</ul>

<h2>Step 4: get a few real mentions</h2>
<p>Links from other sites are votes of trust. Skip anyone selling "500 backlinks". Instead: a Google Business Profile (<a href="/blog/google-business-profile-for-freelancers-india">set it up here</a>), your client's "website by" credit, a listing in a directory for your niche, and a guest article for a local business group.</p>
<p>If you would rather pay someone for this part, check first <a href="/blog/how-much-does-seo-cost">how much SEO costs</a>: what freelancers and agencies normally charge, and the one promise, a guaranteed ranking, that should end the conversation.</p>

<h2>Step 5: one helpful article a month</h2>
<p>Write the answers to questions clients ask you on calls. "How much does a clinic website cost in India?" is an article. Google's own guidance is to write for people first, from real experience. Thin articles written only for search engines can hurt a site.</p>
<p>Want these five steps as a schedule? Follow <a href="/blog/can-i-do-seo-myself">the three-month plan for doing SEO yourself</a>, which spreads them over twelve weeks at three to four hours a week.</p>

<h2>What not to do</h2>
<ul>
<li>Do not stuff the same phrase into every sentence.</li>
<li>Do not buy links or copy other people's articles.</li>
<li>Do not publish dozens of AI-written pages nobody checked. Google's spam rules call this scaled content abuse.</li>
</ul>

<h2>While you wait</h2>
<p>SEO is slow. Do not sit idle while it grows. Find clients directly in the meantime with <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">a simple weekly system</a>.</p>

__CTA__

${sources(SRC.starter, SRC.helpful, SRC.spam)}`.replace("__CTA__", cta),
    },
    {
      slug: "newsjacking-trending-topics-for-small-business",
      cluster,
      region: "IN",
      related: ["gta-6-marketing-strategy-lessons", "content-marketing-plan-for-freelancers", "seo-for-freelancers-in-india-beginners-guide"],
      title: "Newsjacking: How to Use a Trending Topic (Like GTA 6) in Your Marketing Without Looking Desperate",
      metaTitle: "Newsjacking: How to Use Trending Topics in Marketing",
      description:
        "Newsjacking for small business: should you post about a trending topic like GTA 6? A simple test, a method that works, and the mistakes to avoid.",
      date: D,
      readMins: 5,
      excerpt: "Everyone is talking about one thing this week. A three-question test for whether you should join in, and how to do it so it helps your business and breaks no rules.",
      hero: SEARCH("Original illustration of search results and a rising chart, for a guide to newsjacking and trending topics"),
      faq: [
        { q: "What is newsjacking?", a: "Newsjacking means linking your marketing to a story that everyone is already talking about, so that you borrow some of its attention. It works when you add something useful for your own audience, and fails when you only repeat the news." },
        { q: "Can I use images from a trending game or film in my business posts?", a: "Usually not without permission. Official artwork, screenshots, logos and characters belong to their owners, and many companies allow only personal, non-commercial fan use. For a business, write your own words and use your own images, and say you are not affiliated." },
      ],
      body: `<p class="lead">This week the internet is talking about one thing: GTA 6. Brands of every kind are posting about it. Some will gain followers and customers. Most will get a few likes from people who will never buy anything. A few will get a legal letter.</p>

<div class="answer"><p><b>Quick answer:</b> Use a trending topic only if you can connect it honestly to what your audience needs from you. Add a lesson or a useful angle, do it within a day or two, use your own words and images, and say you are not affiliated. If the link to your business is forced, skip it.</p></div>

<h2>The three-question test</h2>
<ol>
<li><b>Is my audience actually interested?</b> Young freelancers and GTA 6, yes. A firm selling to chartered accountants, probably not.</li>
<li><b>Can I add something they cannot get from the news?</b> A lesson for their work, a comparison, a practical tip.</li>
<li><b>Would I still be proud of this post in a month?</b> If it only works this week, it is noise.</li>
</ol>
<p>Two yes answers are not enough. You need all three.</p>

<h2>A method that works</h2>
<ul>
<li><b>Pick one angle.</b> Not "10 things about the news". One idea your audience can use: what the launch teaches about pricing, patience or detail.</li>
<li><b>Lead with their problem, not the trend.</b> The trend is the hook. Their problem is the article.</li>
<li><b>Get the facts right.</b> Check dates and numbers at the source. Label estimates as estimates. One wrong "fact" and the comments turn on you.</li>
<li><b>Be quick.</b> Interest in a trend usually falls fast after the first few days.</li>
<li><b>Link to something lasting.</b> Send readers from the trend post to a guide that will still matter next year.</li>
</ul>
<p>Our own example: <a href="/blog/gta-6-marketing-strategy-lessons">what GTA 6's marketing teaches a small business</a>.</p>

<h2>Three mistakes to avoid</h2>
<ol>
<li><b>Using their artwork.</b> Game art, film stills and logos are owned. Rockstar's own policy, for example, covers non-commercial fan use only. A business page is commercial. Make your own image. That is why the pictures on our GTA 6 articles are our own drawings.</li>
<li><b>Pretending to be connected.</b> Never imply a partnership. Add a line saying you are not affiliated.</li>
<li><b>Flooding your site.</b> Publishing piles of thin trend posts can hurt your search visibility. Google's spam rules warn against mass-produced pages made mainly to catch searches. A few good posts tied to your real subject are fine.</li>
</ol>

<h2>Be honest about what it gives you</h2>
<p>A trend post brings a short spike of attention. It rarely brings clients directly. Its real value is new people seeing your name beside something useful. The clients still come from steady work: helpful content and direct, researched outreach.</p>

__CTA__

${sources(SRC.spam, SRC.helpful)}`.replace("__CTA__", cta),
    },
    {
      slug: "google-business-profile-for-freelancers-india",
      cluster,
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "free-keyword-research-for-freelancers", "how-to-find-clients-as-a-freelancer-in-india"],
      title: "Google Business Profile for Freelancers in India: Free Local Clients in 30 Minutes",
      metaTitle: "Google Business Profile for Freelancers (India)",
      description:
        "Google Business Profile for freelancers in India: set it up free, get on Google Maps, fill it in well, ask for reviews and learn what decides local ranking.",
      date: D,
      readMins: 5,
      excerpt: "When someone nearby searches for what you do, a free profile decides whether they see you. How to set it up properly and collect your first five reviews.",
      hero: SEARCH("Original illustration of a search result card, for a guide to Google Business Profile for freelancers in India"),
      faq: [
        { q: "Can a freelancer without an office create a Google Business Profile?", a: "Yes. If you visit clients or work with them remotely, you can set up as a service-area business and hide your home address, showing only the areas you serve. You must still be a real business that deals with customers." },
        { q: "Is Google Business Profile free?", a: "Yes, creating and managing a profile is free. Be careful with callers who claim to be from Google and ask for payment to list or verify you. Google does not charge for the profile." },
      ],
      body: `<p class="lead">Search for "photographer near me" and you see a map with three businesses before any website. Those three get most of the calls. Getting on that map is free, and many freelancers have never tried.</p>

<div class="answer"><p><b>Quick answer:</b> Create a free Google Business Profile, choose the most exact category, list your services and areas, add real photos, and ask happy clients for reviews. Google says local results depend on relevance, distance and prominence, so a complete profile with genuine reviews is the part you control.</p></div>

<h2>Set up your Google Business Profile</h2>
<ol>
<li><b>Go to Google Business Profile</b> and sign in with the Google account you will keep for years.</li>
<li><b>Business name:</b> your real name or trade name. Do not add extra words like "Best Web Designer Pune". That breaks Google's rules and can get the profile suspended.</li>
<li><b>Category:</b> pick the most exact one, such as "Website designer", "Photographer" or "Marketing consultant".</li>
<li><b>Location:</b> no office? Choose that you serve customers at their location, and list your city and nearby areas. Your home address stays hidden.</li>
<li><b>Contact:</b> phone number and website. A WhatsApp-ready number helps in India.</li>
<li><b>Verify.</b> Google will ask you to confirm by video, phone or post. Follow whichever it offers.</li>
</ol>

<h2>Fill it in properly</h2>
<ul>
<li><b>Services:</b> add each one with a short description and, if you can, a starting price.</li>
<li><b>Description:</b> what you do, for whom, where. Plain sentences.</li>
<li><b>Photos:</b> your real work and your face. Add a few every month.</li>
<li><b>Posts:</b> a short update now and then: a finished project, an offer, a tip.</li>
</ul>

<h2>Get your first five reviews</h2>
<p>Reviews matter to people first and to ranking second. Ask at the happiest moment, right after a client says "this looks great":</p>
<div class="callout tip"><p><b>Message to send</b>"Thank you, I am glad you like it. Could you spare one minute to leave a short Google review? It helps other business owners find me. Here is the link."</p></div>
<p>Reply to every review, good or bad, politely. Never buy reviews or write your own. Google removes them and can suspend the profile.</p>

<h2>What decides who shows up</h2>
<p>Google says three things: <b>relevance</b> (does the profile match the search), <b>distance</b> (how near you are) and <b>prominence</b> (how well known you are, including reviews and mentions on the web). You cannot change distance, so work on the other two.</p>

<h2>Local clients, directly</h2>
<p>A profile waits for people to search. You can also go to local businesses yourself. DealInSec's <a href="/find-local-clients">local client search</a> lists businesses in a city so you can research them and write to the ones that fit.</p>

__CTA__

${sources(SRC.local, SRC.starter)}`.replace("__CTA__", cta),
    },
    {
      slug: "content-marketing-plan-for-freelancers",
      cluster,
      region: "IN",
      related: ["case-study-that-ranks-and-wins-clients", "how-to-get-clients-on-linkedin", "newsjacking-trending-topics-for-small-business"],
      title: "A Content Marketing Plan for Freelancers: Two Hours a Week, One Idea, Four Places",
      metaTitle: "A Simple Content Marketing Plan for Freelancers",
      description:
        "A content marketing plan for freelancers: one useful idea a week turned into an article, a LinkedIn post, a short video and an email, in two hours a week.",
      date: D,
      readMins: 5,
      excerpt: "You do not need to post every day. One real idea a week, reused in four places, is enough to stay visible and bring in enquiries. Here is the full routine.",
      hero: SEARCH("Original illustration of content cards and a growth chart, for a content marketing plan for freelancers"),
      faq: [
        { q: "How often should a freelancer post content?", a: "Once a week, kept up for a year, beats daily posting for a month and then stopping. Pick a pace you can hold alongside client work." },
        { q: "What should a freelancer write about?", a: "Write about the questions clients ask you, mistakes you see in their industry, and what you learned on real projects. If a client asked it on a call, others are searching for it." },
      ],
      body: `<p class="lead">Freelancers hear "create content" and imagine filming every day. Then client work arrives, the posting stops, and the last update on the profile is from eight months ago. That silence costs more than never starting.</p>

<div class="answer"><p><b>Quick answer:</b> Take one useful idea a week from your real work. Write it once as a short article, then reuse it as a LinkedIn post, a one-minute video or carousel, and a line in an email to past clients. Two hours a week is enough if you keep it up.</p></div>

<h2>Where ideas come from</h2>
<p>Keep a note on your phone called "client questions". Every time a client asks something, write it down. In a month you will have a list like:</p>
<ul>
<li>"How long does a website take?"</li>
<li>"Why is my Instagram reach falling?"</li>
<li>"Do I need GST on my invoice?"</li>
<li>"What should I prepare before a photoshoot?"</li>
</ul>
<p>Each is one week of content. Add two more sources: mistakes you keep seeing, and lessons from finished projects.</p>

<h2>The two-hour week</h2>
<ol>
<li><b>60 minutes: write the article.</b> 500 to 700 words on your own website. Answer first, then explain. This is the piece that can be found in search for years.</li>
<li><b>20 minutes: the LinkedIn post.</b> The main point in ten short lines, with a link in the comments. More on this in <a href="/blog/how-to-get-clients-on-linkedin">how to get clients on LinkedIn</a>.</li>
<li><b>30 minutes: one visual.</b> A one-minute phone video or a five-slide carousel of the same idea, for Instagram or YouTube Shorts.</li>
<li><b>10 minutes: tell people.</b> Send it to two past clients or leads who would find it useful. Not a blast. Two people.</li>
</ol>

<h2>A month at a glance</h2>
<div class="tbl-scroll"><table class="cmp">
<tr><th>Week</th><th>Type</th><th>Example</th></tr>
<tr><td>1</td><td>A client question</td><td>How much does a clinic website cost in India?</td></tr>
<tr><td>2</td><td>A common mistake</td><td>Three things that make a cafe's Instagram look empty</td></tr>
<tr><td>3</td><td>A case study</td><td>How one landing page doubled a tutor's enquiries</td></tr>
<tr><td>4</td><td>A lesson or a trend</td><td>What a big launch teaches about pricing</td></tr>
</table></div>
<p>Week 3 matters most. See <a href="/blog/case-study-that-ranks-and-wins-clients">how to write a case study that wins clients</a>. For week 4, read <a href="/blog/newsjacking-trending-topics-for-small-business">how to use a trending topic properly</a>.</p>

<h2>Rules that keep it honest</h2>
<ul>
<li><b>Write from experience.</b> AI can tidy your draft. It cannot have your projects. Readers and search engines both notice the difference.</li>
<li><b>One clear next step</b> at the end: "reply if you want me to look at yours".</li>
<li><b>Never miss two weeks in a row.</b> One missed week is life. Two is the start of stopping.</li>
</ul>

<h2>Content is the slow engine</h2>
<p>Content builds trust over months. For clients this month, pair it with direct outreach: a few researched messages a week to businesses that fit you. That is the quick engine, and it is what <a href="/">DealInSec</a> helps with.</p>

__CTA__

${sources(SRC.helpful)}`.replace("__CTA__", cta),
    },
    {
      slug: "seo-vs-geo-vs-aeo-explained",
      cluster,
      region: "IN",
      related: ["geo-generative-engine-optimization-for-freelancers", "seo-for-freelancers-in-india-beginners-guide", "how-to-get-cited-by-chatgpt-and-ai-overviews"],
      title: "SEO vs GEO vs AEO: What Each One Means, in Simple Words",
      metaTitle: "SEO vs GEO vs AEO: The Difference, Simply Explained",
      description:
        "SEO vs GEO vs AEO explained simply: what each one means, how they differ, what they share, and where a freelancer should spend the first ten hours.",
      date: D,
      updated: "2026-11-21",
      readMins: 4,
      excerpt: "Three short words that sound like three jobs. They are mostly one job with three finishing touches. A plain explanation, and what to do first.",
      hero: SEARCH("Original illustration showing search, answers and citations, for an article comparing SEO, GEO and AEO"),
      faq: [
        { q: "Is GEO replacing SEO?", a: "No. AI answer tools mostly rely on pages that are already easy to find and trust, which is what SEO builds. GEO adds to SEO. A site with weak basics will struggle with both." },
        { q: "What is the difference between AEO and GEO?", a: "AEO (answer engine optimization) is about giving a short, direct answer that can be shown or read aloud, such as a featured snippet or a voice reply. GEO is about being used and mentioned as a source when an AI writes a longer answer from several pages. In practice the work overlaps a lot." },
        { q: "Is SEO dead in 2026?", a: "No, it is changing. People still search on Google every day, and AI answer tools mostly draw on pages that are already easy to find and trust. What has changed is that some questions are now answered on the results page or by an AI, so a page has to be clearer and more useful to earn the click or the mention." },
        { q: "Is AI replacing SEO?", a: "AI is replacing some SEO tasks, not the need for SEO. It can draft outlines, suggest keywords and check pages quickly. It cannot earn your reviews, links and mentions, know your real clients, or decide what your business should be known for. Those are still the parts that decide whether you are found." },
      ],
      body: `<p class="lead">If you read marketing posts, you have seen the letters: SEO, AEO, GEO. Each comes with an expert saying the others are dead. None of them are dead, and they are far more alike than different.</p>

<div class="answer"><p><b>Quick answer:</b> SEO helps your page appear in search results. AEO helps your page be picked as the direct answer to a question. GEO helps AI tools use and mention you when they write an answer. All three reward the same base: a clear, trustworthy page that answers a real question.</p></div>

<h2>SEO vs GEO vs AEO, side by side</h2>
<div class="tbl-scroll"><table class="cmp">
<tr><th></th><th>SEO</th><th>AEO</th><th>GEO</th></tr>
<tr><td><b>Full name</b></td><td>Search engine optimization</td><td>Answer engine optimization</td><td>Generative engine optimization</td></tr>
<tr><td><b>Goal</b></td><td>Appear in the list of results</td><td>Be the short answer shown on top or read aloud</td><td>Be used and named in an AI-written answer</td></tr>
<tr><td><b>Where</b></td><td>Google, Bing</td><td>Featured snippets, "People also ask", voice assistants</td><td>ChatGPT, Gemini, Perplexity, Google's AI Overviews</td></tr>
<tr><td><b>What helps most</b></td><td>Right phrases, good pages, links</td><td>A question as a heading and a short answer under it</td><td>Clear facts, sources, and others mentioning you</td></tr>
</table></div>

<h2>What they share</h2>
<ul>
<li><b>A real question.</b> All three start with what people actually ask.</li>
<li><b>A clear answer.</b> Say it in the first two sentences. Explain after.</li>
<li><b>Trust.</b> Your name, your experience, proof, and other sites that mention you.</li>
<li><b>A site that works.</b> Fast, readable on a phone, one topic per page.</li>
</ul>
<p>Do these four and you have done most of all three.</p>

<h2>The finishing touches</h2>
<ul>
<li><b>For SEO:</b> a good title for each page, and a few genuine links. See <a href="/blog/seo-for-freelancers-in-india-beginners-guide">the beginner's guide</a>.</li>
<li><b>For AEO:</b> write questions as headings, answer in 40 to 60 words, and add a short FAQ.</li>
<li><b>For GEO:</b> add numbers and sources, keep your details identical across the web, and earn mentions. See <a href="/blog/geo-generative-engine-optimization-for-freelancers">GEO for freelancers</a>.</li>
</ul>

<h2>Where to spend your first ten hours</h2>
<ol>
<li><b>4 hours:</b> rewrite your home and service pages so they say what you do, for whom and where.</li>
<li><b>2 hours:</b> set up a Google Business Profile and Search Console.</li>
<li><b>3 hours:</b> write one case study with real numbers.</li>
<li><b>1 hour:</b> make your name, service and city match on every profile you have.</li>
</ol>

<h2>One warning</h2>
<p>Be careful with anyone who guarantees "rank number one" or "placement in ChatGPT". Nobody outside those companies controls the results. Honest marketers talk about improving your chances.</p>

__CTA__

${sources(SRC.starter, SRC.aiFeatures, SRC.geoPaper)}`.replace("__CTA__", cta),
    },
    {
      slug: "how-to-get-cited-by-chatgpt-and-ai-overviews",
      cluster,
      region: "IN",
      related: ["geo-generative-engine-optimization-for-freelancers", "seo-vs-geo-vs-aeo-explained", "case-study-that-ranks-and-wins-clients"],
      title: "How to Get Your Business Mentioned by ChatGPT and Google's AI Overviews: A Practical Checklist",
      metaTitle: "Get Mentioned by ChatGPT and AI Overviews: Checklist",
      description:
        "How to get cited by ChatGPT and Google's AI Overviews: let AI crawlers in, keep your facts consistent, add structured data, earn mentions. A checklist.",
      date: D,
      updated: "2026-11-21",
      readMins: 6,
      excerpt: "The hands-on version of GEO: what to check on your website this weekend, the honest truth about llms.txt, and how to fix it when an AI says something wrong about you.",
      hero: SEARCH("Original illustration of an AI answer card with source chips, for a checklist on getting cited by ChatGPT and AI Overviews"),
      faq: [
        { q: "Does llms.txt help me appear in AI answers?", a: "It is not proven. llms.txt is a proposed file that gives AI tools a tidy summary of your site. It is cheap to add and may help some tools, but the large AI companies have not confirmed that they use it for answers, and Google has said it does not need it." },
        { q: "How do I fix wrong information about my business in an AI answer?", a: "Find where the wrong fact comes from, which is often an old profile, directory listing or page on another site, and correct it there. Then make sure your own site states the right fact clearly. AI answers usually follow their sources over time." },
        { q: "Can ChatGPT do SEO?", a: "It can help with parts of it: suggesting search phrases, drafting page titles and descriptions, outlining an article or checking a page against a list. It cannot see your real rankings or traffic, publish or fix your site, or earn links and reviews for you, and it can be confidently wrong. Use it as an assistant and check its work against Google Search Console." },
      ],
      body: `<p class="lead">You asked an AI assistant about your own business, and it either did not know you or got you wrong. Here is a checklist you can work through in a weekend. No promises of magic: these steps improve the odds, they do not buy a place.</p>

<div class="answer"><p><b>Quick answer:</b> Make sure AI tools can read your site, state your key facts plainly on it, keep those facts the same across the web, add basic structured data, and earn a few mentions from other sites. llms.txt is optional and unproven. If an AI gets you wrong, fix the source it learned from.</p></div>

<h2>1. Let them in</h2>
<ul>
<li><b>Check robots.txt.</b> Some website builders and security plugins block AI crawlers by default. If you want to be mentioned, do not block them.</li>
<li><b>Be in Google and Bing.</b> Several AI tools rely on ordinary search indexes. Add your site to Google Search Console and Bing Webmaster Tools. Both are free.</li>
<li><b>Put the important text in the page itself,</b> not only inside images or behind a login.</li>
</ul>

<h2>2. State your facts like a fact sheet</h2>
<p>Somewhere on your site, in plain sentences, say:</p>
<ul>
<li>Who you are and what you do.</li>
<li>Who it is for and where you work.</li>
<li>What it costs, or a range.</li>
<li>What you do <i>not</i> do.</li>
<li>When the page was last updated.</li>
</ul>
<p>An "About" page and a short FAQ are perfect for this. Machines repeat clear sentences. They skip slogans.</p>

<h2>3. Be the same everywhere</h2>
<p>Search your business name. Open every result: LinkedIn, Google Business Profile, directories, old portfolio sites, code-sharing pages. Is the description current? Are the prices right? One old listing can outvote your own website.</p>
<p>This happened to us. AI summaries about DealInSec repeated an out-of-date description that came from an old public page on another site. Correcting that source was the fix.</p>

<h2>4. Add structured data</h2>
<p>Structured data (schema) is a small block of code that labels your page: this is a business, this is its name, this is a question and its answer. Most website builders and SEO plugins add it with a few clicks. Start with Organization or LocalBusiness on your home page, and FAQ on pages with questions. Google's guidance for its AI features is the same as for normal search: follow the usual good practices.</p>

<h2>5. Earn mentions</h2>
<p>AI tools trust what others say about you more than what you say about yourself.</p>
<ul>
<li>Ask clients for a testimonial on <i>their</i> site or LinkedIn, not only yours.</li>
<li>Get listed in one or two directories for your niche.</li>
<li>Answer questions in communities where your clients are, using your real name.</li>
<li>Publish one case study with real numbers. See <a href="/blog/case-study-that-ranks-and-wins-clients">how to write one</a>.</li>
</ul>

<h2>6. llms.txt, honestly</h2>
<p>llms.txt is a simple text file, proposed in 2024, that lists your key pages with one-line descriptions for AI tools. It takes ten minutes to write. We publish one. But be clear about what is known: the big AI companies have not confirmed they use it for answers. Add it if you like, and do the five steps above first.</p>

<h2>7. Check again each quarter</h2>
<p>Ask three AI tools the questions your clients would ask. Note whether you appear and whether the facts are right. Fix sources and repeat. For the wider picture, read <a href="/blog/geo-generative-engine-optimization-for-freelancers">GEO for freelancers</a>.</p>

__CTA__

${sources(SRC.aiFeatures, SRC.llms, SRC.geoPaper)}`.replace("__CTA__", cta),
    },
    {
      slug: "free-keyword-research-for-freelancers",
      cluster,
      region: "IN",
      related: ["seo-for-freelancers-in-india-beginners-guide", "content-marketing-plan-for-freelancers", "google-business-profile-for-freelancers-india"],
      title: "Free Keyword Research for Freelancers: Find What Clients Search, Without Paid Tools",
      metaTitle: "Free Keyword Research for Freelancers (No Paid Tools)",
      description:
        "Free keyword research for freelancers: find what clients type into Google with autocomplete, People also ask, Google Trends, Search Console and your inbox.",
      date: D,
      readMins: 5,
      excerpt: "You do not need a ₹8,000-a-month tool to learn what clients search for. Five free sources and a simple way to pick the phrases you can actually win.",
      hero: SEARCH("Original illustration of a search bar with suggestions and a chart, for a guide to free keyword research"),
      faq: [
        { q: "What is keyword research?", a: "Keyword research is finding the words and questions people type into search engines when they need what you sell, so you can write pages that match them." },
        { q: "Which free keyword tools are best?", a: "Google's own are enough to start: autocomplete suggestions, the People also ask box, Google Trends, Keyword Planner inside a free Google Ads account, and Search Console once your site has some visits." },
      ],
      body: `<p class="lead">Keyword research sounds technical. It is really one question: when someone needs what I sell, what do they type? You can answer it in 45 minutes without paying for anything.</p>

<div class="answer"><p><b>Quick answer:</b> Collect phrases from five free places: your own client messages, Google autocomplete, the People also ask box, Google Trends and Search Console. Then choose narrow phrases that show a buyer's intent, such as a service plus a client type or a city, and give each one its own page.</p></div>

<h2>Source 1: your inbox and WhatsApp</h2>
<p>The best keywords are already in your chats. Read how clients describe their problem. They say "my website is not showing on Google", not "I need technical SEO". Use their words.</p>

<h2>Source 2: Google autocomplete</h2>
<p>Type the start of a phrase and stop. "Logo designer for…" and Google finishes it: "…for restaurant", "…for startup", "…for clothing brand". These are real searches. Try adding a city, and try "price", "cost" and "near me".</p>

<h2>Source 3: People also ask</h2>
<p>Search your service and look for the box of questions. Click one and more appear. Every question is a heading for a page or an FAQ answer.</p>

<h2>Source 4: Google Trends</h2>
<p>Trends shows whether interest is rising or falling, and compares two phrases. Set the region to India. Use it to choose between "website designer" and "web designer", or to see when demand peaks, such as wedding photography before the season.</p>

<h2>Source 5: Search Console</h2>
<p>Once your site has been live a while, Search Console shows the exact searches where Google already displayed you. Look for phrases where you appear low on the first page or on the second page. Improving that page is the easiest win there is.</p>

<h2>How to choose</h2>
<p>Put the phrases in a sheet and mark each one:</p>
<div class="tbl-scroll"><table class="cmp">
<tr><th>Phrase</th><th>Intent</th><th>Verdict</th></tr>
<tr><td>what is SEO</td><td>Learning</td><td>Too broad, and they are not buying</td></tr>
<tr><td>SEO consultant in Indore</td><td>Hiring</td><td>Yes: a service page</td></tr>
<tr><td>SEO cost for small business India</td><td>Comparing</td><td>Yes: an article with price ranges</td></tr>
<tr><td>SEO agency</td><td>Hiring</td><td>Too competitive for one person</td></tr>
</table></div>
<p>Good phrases for a freelancer are <b>narrow</b> and show <b>intent to hire</b>: service + client type, service + city, or service + "cost".</p>

<h2>One phrase, one page</h2>
<p>Give each chosen phrase its own page that answers it fully. Do not force ten phrases onto one page, and do not write five pages for the same phrase. What goes on the page is in <a href="/blog/seo-for-freelancers-in-india-beginners-guide">our SEO beginner's guide</a>.</p>

<h2>The same research finds clients</h2>
<p>The phrase that describes your ideal client for SEO, "D2C skincare brands in India" for example, is the same description you can use to find them directly. Type it into <a href="/">Client Radar</a> and it researches matching companies with sources shown.</p>

__CTA__

${sources(SRC.starter, SRC.helpful)}`.replace("__CTA__", cta),
    },
    {
      slug: "case-study-that-ranks-and-wins-clients",
      cluster,
      region: "IN",
      related: ["content-marketing-plan-for-freelancers", "how-to-get-cited-by-chatgpt-and-ai-overviews", "personalized-cold-email"],
      title: "How to Write a Case Study That Ranks on Google, Gets Quoted by AI, and Wins Clients",
      metaTitle: "How to Write a Case Study That Wins Clients",
      description:
        "How to write a case study that ranks and wins clients: a five-part format with a filled example, why it works for SEO and AI answers, and getting permission.",
      date: D,
      readMins: 5,
      excerpt: "One good case study does more than a page of skills. A five-part format you can fill in an hour, with an example, and the permission message to send your client.",
      hero: SEARCH("Original illustration of a document card with a results chart, for a guide to writing case studies"),
      faq: [
        { q: "How long should a case study be?", a: "Around 400 to 700 words is enough for most freelance projects. It should be quick to scan: the client, the problem, what you did, the result with a number, and a quote." },
        { q: "What if my client will not let me share their name?", a: "Describe them without naming them, such as 'a dental clinic in Pune with two branches', and share results as percentages. Always ask before publishing anything from a client's project." },
      ],
      body: `<p class="lead">"I am hard-working and detail-oriented" convinces nobody. "The new booking page took a clinic from 3 online appointments a week to 19" convinces almost everyone. That second sentence is a case study in one line.</p>

<div class="answer"><p><b>Quick answer:</b> Write each case study in five parts: the client, the problem, what you did, the result with a number, and a quote. Use real figures, ask permission, and give it a title that names the industry and the outcome. It then works in three places: search, AI answers and your outreach.</p></div>

<h2>The five parts of a case study that wins clients</h2>
<ol>
<li><b>The client.</b> One or two lines. Who they are, where, how big.</li>
<li><b>The problem.</b> What was going wrong, in their words if possible.</li>
<li><b>What you did.</b> Three to five steps. Plain language.</li>
<li><b>The result.</b> One or two numbers, with the time period.</li>
<li><b>The quote.</b> One sentence from the client.</li>
</ol>

<h2>A filled example</h2>
<div class="callout tip"><p><b>Booking page for a Pune dental clinic: from 3 to 19 online appointments a week</b>
<b>Client:</b> A two-branch dental clinic in Pune.<br/>
<b>Problem:</b> Patients had to call to book. The old site had no prices, and most visitors left from the home page.<br/>
<b>What I did:</b> Rebuilt the home page around one button, "Book an appointment". Added a price range for the five most common treatments. Connected online booking with WhatsApp confirmation. Made every page load quickly on a phone.<br/>
<b>Result:</b> Online appointments rose from about 3 a week to 19 a week within two months.<br/>
<b>Quote:</b> "Our front desk now spends less time on the phone, and we get bookings at night too."</p></div>
<p>(The example is made up to show the format. Yours must be real.)</p>

<h2>Why it works in three places</h2>
<ul>
<li><b>Search:</b> the title holds what a similar client would type: an industry, a city, a result.</li>
<li><b>AI answers:</b> it contains specific facts and numbers, which AI tools find easier to use than general claims. See <a href="/blog/how-to-get-cited-by-chatgpt-and-ai-overviews">the checklist for being mentioned by AI</a>.</li>
<li><b>Outreach:</b> one line from it makes a first message believable. See <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.</li>
</ul>

<h2>Getting the numbers</h2>
<p>Agree at the start what you will measure. Take a "before" screenshot on day one. Ask again 30 to 60 days after launch. If there is no number, use a clear change: "replies in a day instead of a week".</p>

<h2>Getting permission</h2>
<div class="callout tip"><p><b>Message to send</b>"Hi Dr. Kulkarni, I am glad the booking page is working well. May I write a short case study about the project for my website? I will share the draft with you first, and I can leave out the clinic's name if you prefer."</p></div>
<p>It is best to agree this in advance. A simple portfolio clause in your agreement does it. See <a href="/blog/freelance-contract-terms">freelance contract terms</a>.</p>

<h2>Rules</h2>
<ul>
<li>Never invent or round up a result.</li>
<li>Never share private data such as patient names or revenue without consent.</li>
<li>Update the case study if the result changes.</li>
</ul>

__CTA__

${sources(SRC.helpful)}`.replace("__CTA__", cta),
    },
    {
      slug: "marketing-numbers-freelancers-should-track",
      cluster,
      region: "IN",
      related: ["freelance-lead-pipeline-beginners", "content-marketing-plan-for-freelancers", "seo-for-freelancers-in-india-beginners-guide"],
      title: "The 7 Marketing Numbers a Freelancer Should Track (and the Ones to Ignore)",
      metaTitle: "7 Marketing Numbers Freelancers Should Track",
      description:
        "The 7 marketing numbers freelancers should track, and the ones to ignore: a simple monthly sheet, and what to change when one of the numbers is low.",
      date: D,
      readMins: 5,
      excerpt: "If you track only one thing, track conversations with possible clients. Seven numbers that matter, a one-page monthly sheet, and how to read it.",
      hero: SEARCH("Original illustration of a bar chart rising, for a guide to the marketing numbers freelancers should track"),
      faq: [
        { q: "What is a good reply rate for freelance outreach?", a: "It varies a lot by industry and by how well each message is researched, so compare against your own past months instead of someone else's claim. If almost nobody replies, the usual causes are the wrong companies or a message that is about you instead of them." },
        { q: "Which marketing metric matters most for a freelancer?", a: "Conversations with possible clients each month. Everything before it, such as visits and followers, only matters if it leads there, and everything after it, such as proposals and income, depends on it." },
      ],
      body: `<p class="lead">A post gets 400 likes and no enquiries. Another gets 12 likes and two clients. If you only watch likes, you will learn the wrong lesson and repeat the wrong post.</p>

<div class="answer"><p><b>Quick answer:</b> Track seven numbers each month: people reached out to, replies, conversations, proposals sent, clients won, average project value, and where each client came from. Ignore follower counts and likes unless they turn into conversations.</p></div>

<h2>The seven numbers</h2>
<ol>
<li><b>New people you contacted.</b> Researched messages you sent. The one number fully in your control.</li>
<li><b>Replies.</b> Any real answer, including "not now".</li>
<li><b>Conversations.</b> Calls or real chats about a possible project. This is the heart of the sheet.</li>
<li><b>Proposals or quotations sent.</b></li>
<li><b>Clients won.</b></li>
<li><b>Average project value.</b> Income divided by projects.</li>
<li><b>Source of each client.</b> Referral, outreach, LinkedIn, Google, a marketplace.</li>
</ol>

<h2>A one-page monthly sheet</h2>
<div class="tbl-scroll"><table class="cmp">
<tr><th>Number</th><th>October</th><th>November</th><th>What it tells you</th></tr>
<tr><td>Contacted</td><td>40</td><td>40</td><td>Are you doing the work?</td></tr>
<tr><td>Replies</td><td>6</td><td>9</td><td>Is the message good, and sent to the right people?</td></tr>
<tr><td>Conversations</td><td>3</td><td>5</td><td>Do replies turn into talks?</td></tr>
<tr><td>Proposals</td><td>2</td><td>4</td><td>Are talks serious?</td></tr>
<tr><td>Won</td><td>1</td><td>2</td><td>Do your proposals convince?</td></tr>
<tr><td>Average value</td><td>₹35,000</td><td>₹42,000</td><td>Are you moving up?</td></tr>
</table></div>
<p>(Sample figures to show the layout, not a benchmark.)</p>

<h2>How to read it</h2>
<ul>
<li><b>Many contacted, few replies:</b> wrong companies, or a message about you instead of them. Fix with <a href="/blog/how-to-research-a-company-before-outreach">better research</a>.</li>
<li><b>Replies but no conversations:</b> your follow-up is slow or unclear. Suggest a specific time.</li>
<li><b>Conversations but no proposals:</b> you are talking to people without a real need or budget.</li>
<li><b>Proposals but no wins:</b> price, proof or clarity. Add a case study and tighten the scope.</li>
<li><b>One source brings everything:</b> risky. Build a second.</li>
</ul>

<h2>Numbers you can mostly ignore</h2>
<ul>
<li><b>Followers and likes.</b> Nice to have, and they do not pay invoices.</li>
<li><b>Website visits alone.</b> A hundred visits from the right city beat ten thousand from nowhere.</li>
<li><b>Other people's "average" rates.</b> Most published benchmarks come from tool vendors. Your own last month is the fair comparison.</li>
</ul>

<h2>Ten minutes, once a month</h2>
<p>On the first of each month, fill the sheet. Pick the weakest step and change one thing. That is all the analytics a one-person business needs.</p>
<p>If you would rather not keep the sheet by hand, a pipeline does the counting. Our <a href="/blog/freelance-lead-pipeline-beginners">beginner's guide to a lead pipeline</a> shows how leads, follow-up dates and results sit in one place in DealInSec.</p>

__CTA__`.replace("__CTA__", cta),
    },
  ];
}
