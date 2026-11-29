/**
 * Sentences in blog posts that describe the client-finding product (Client Radar, the AI helpers, lead plans) or link
 * to its pages. While the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN) each is swapped at render
 * time for a plain, true sentence, or removed. The general advice around them stays: it is still true.
 *
 * Exact phrases only. The same sentence often appears twice on a page (the FAQ text and its JSON-LD), and one swap
 * covers both. server/retired-copy.test.ts renders every blog page and fails if an old phrase is still there or if
 * an entry here no longer matches anything (so a post edit can't silently bring the old words back).
 */
export const RETIRED_BLOG_PHRASES: readonly [string, string][] = [
  // "Free plan" and "every plan": there are no plans now, only link credits. 29 Nov 2026.
  [
    "Free plans (DealInSec's covers the whole deal-to-invoice flow) exist for exactly this stage.",
    "Free starts (DealInSec gives you 5 free deal links) exist for exactly this stage.",
  ],
  ["and the agreement and invoice carry on from it, free on every plan.", "and the agreement and invoice carry on from it at no extra cost."],
  ["you'll know whether Pro is worth it.", "you'll know whether ₹19 a link is worth it."],
  [
    "and the app's free plan covers deals, quotations, agreements, invoices and payment tracking with no monthly cap and no card.",
    "and in the app your first 5 deal links are free, with no card.",
  ],
  ["the invoice and the payment tracking, free on every plan.", "the invoice and the payment tracking, with your first 5 links free."],

  // Quotation posts: old plan prices.
  [
    "a free plan with no card for deals and quotations, all free with no monthly cap; Pro (₹999/month) adds AI client research.",
    "one link where your client accepts the quote, signs and pays the advance by UPI. First 5 links free, no card.",
  ],
  ["₹0 to start (free tool / free plan); ₹999/mo for Pro", "₹0 for your first 5 links, then ₹19 a link"],
  ["Look for flat plans in ₹ — DealInSec's Pro is ₹999/month.", "Look for flat plans in ₹, or a free plan. DealInSec gives your first 5 links free, with no card."],

  // How to find clients as a freelancer in India.
  [
    `This is the part AI genuinely helps with: <a href="/">DealInSec's Client Radar</a> takes your client profile, searches the web or lists local businesses in a city, reads each company's own website and shows dated signals with their sources, so you spend your time on the companies worth writing to. It labels guesses as guesses, and it doesn't promise that every company has findable contact details — no honest tool can. `,
    "So keep your list short and spend the time on the companies worth writing to. ",
  ],
  [" DealInSec, for example, researches companies against your profile with sources shown, and you approve and send every message yourself.", ""],

  // Find international clients from India.
  [
    `Doing this across time zones and unfamiliar markets is where tools earn their keep — <a href="/">Client Radar</a> searches whichever countries you choose (the US, the UK, Canada, Australia, the UAE and others), reads each company's website against your profile and shows dated signals with sources. You still decide who is worth your time, and contact details aren't always findable`,
    "Across time zones and unfamiliar markets this takes longer, so pick fewer companies and read each one properly. Contact details aren't always findable",
  ],

  // How to find web development clients.
  [
    `This is exactly the kind of searching-and-reading that <a href="/">Client Radar</a> automates against your client profile, with each signal shown with its source and date, so your Tuesday prospecting block starts from researched companies instead of a blank search bar.`,
    "Note each one with its date and where you saw it, so your weekly search starts from a list, not a blank search bar.",
  ],

  // How to research a company before outreach.
  [
    `The routine above is exactly what <a href="/">DealInSec's Client Radar</a> runs at scale: describe your ideal client, and it searches, reads each company's own website, scores the fit, extracts dated signals with their sources and names decision makers where they're public. The honest limits don't disappear: findings carry sources so you can check them, inferences are labelled as inferences, unknowns are shown as unknowns, and contact details simply aren't always available. AI compresses the fifteen minutes to a review; it doesn't remove your judgement — the two minutes you spend reading the evidence before approving a message is the step that keeps your outreach true.`,
    "AI tools can speed up the reading, but they don't remove your judgement. Check every fact against its source before you use it, call a guess a guess, and accept that contact details aren't always available. The two minutes you spend checking is what keeps your message true.",
  ],

  // Personalised cold email.
  [
    "AI can draft a solid first version from researched facts — that's what DealInSec's Mika does, drafting only from what was verified about each company, for you to edit, approve and send yourself.",
    "AI can draft a solid first version from facts you have checked, for you to edit and send yourself.",
  ],
  [
    `In DealInSec, <a href="/ai-coworkers">Mika drafts the first message</a> from the facts Client Radar verified about each company — the observation and relevance lines come from real sources, not imagination — and nothing sends until you've edited and approved the exact text and sent it from your own email or WhatsApp. `,
    "If you use AI to draft, give it only facts you have checked: the observation and relevance lines must come from real sources, not imagination. Read and edit the exact text, and send it yourself from your own email or WhatsApp. ",
  ],

  // How digital marketing agencies get clients.
  [
    `<a href="/">Client Radar</a> runs it from a written ideal-client profile: it searches, reads each company's own site, scores fit against your profile and shows each signal with its source and date, and your team picks who deserves a message. For agencies serving local businesses, <a href="/find-local-clients">the local mode</a> starts from Google Maps listings in a chosen city.`,
    "Give it a fixed weekly block: one person scans, notes each signal with its source and date, and the team picks who deserves a message.",
  ],
  [
    `In DealInSec that's what the two <a href="/ai-coworkers">AI helpers</a> do — Nibo researches companies against the profile and saves qualified ones with evidence, Mika drafts the first message from verified facts only, and a person always approves and sends from the agency's own email or WhatsApp. `,
    "",
  ],

  // How to get clients on LinkedIn.
  [
    `That part is exactly what <a href="/">DealInSec's Client Radar</a> speeds up: it researches companies against your client profile and shows dated signals with sources, and you write and send the message yourself, from your own account.`,
    "Spend ten minutes on their profile and website first, then write and send the message yourself, from your own account.",
  ],

  // AI tools for freelancers.
  [
    `This is the category <a href="/">DealInSec</a> is built for: you describe your ideal client once, Client Radar searches and reads companies against that profile and shows dated signals with sources, and drafts cite the evidence found. You approve and send everything yourself, from your own email — because the honest boundary`,
    "AI tools can help you search and read faster, but check every fact and send every message yourself, because the honest boundary",
  ],

  // Bulk outreach is killing your reputation.
  [
    `This is, openly, the thesis DealInSec is built on: <a href="/">Client Radar</a> researches companies against your profile with sources and dates shown, drafts cite that evidence, allowances cap volume at a researched pace rather than a blasted one — and nothing sends unless you press send.`,
    "So research each company, name one true thing in the message, and send fewer messages, each one yourself.",
  ],

  // Marketing and SEO posts.
  [` That is what <a href="/">Client Radar</a> is for. If you sell SEO yourself, see <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>.`, ""],
  [
    `Type it into <a href="/">Client Radar</a> and it researches matching companies with sources shown.`,
    "Search for it, open the companies that come up, and you have a list to research.",
  ],
  [
    `DealInSec's Client Radar takes the other route: describe the businesses you want to work with and where, and it researches real companies that fit, checks each company's own website, and shows the evidence and sources, such as a site with no way to book online. It drafts a first message, and you approve and send it yourself. See how it works <a href="/for-seo-freelancers">for SEO freelancers</a>.`,
    `The other route is to write to businesses directly: pick the kind you want and where, check each one's website for a real gap, such as no way to book online, and send a short message about it. When one says yes, send the quote with <a href="/">DealInSec</a>: they accept, sign and pay the advance in one link.`,
  ],
  [
    "DealInSec's Client Radar works the other way round. Describe the businesses you want to work with and where, and it researches real companies that fit, with the evidence and sources shown, and drafts a first message you approve and send yourself.",
    "Writing to businesses directly works faster: pick the kind you want and where, find a real gap on each one's website, and send a short message about it.",
  ],
  [`, or see how DealInSec works <a href="/for-seo-freelancers">for SEO freelancers</a>.`, "."],
  [
    `If SEO is your service, see <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>, and for message structure, <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.`,
    `For message structure, see <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.`,
  ],
  [
    `<a href="/">Client Radar</a> researches real businesses that fit the clients you want, checks each company's own website and shows what it found with sources, so your first message can name something real. If you run an agency, see <a href="/for-digital-marketing-agencies">DealInSec for digital marketing agencies</a>.`,
    "Check each business's own website first, so your first message can name something real.",
  ],
  [
    `<a href="/">Client Radar</a> searches for companies that match that profile, checks each company's own website and shows why it fits, with sources. You decide who to contact, and you send every message yourself.`,
    "Search for businesses like your best client, check each one's website, and write only to the ones that fit.",
  ],
  [
    `That research is what DealInSec is for. <a href="/">Client Radar</a> finds businesses that fit your service, checks each company's own website, and shows what it found with sources and dates, so your first message is about them, not a score. See also <a href="/for-seo-freelancers">DealInSec for SEO freelancers</a>.`,
    "So check each business's own website and note what you found, so your first message is about them, not a score.",
  ],

  // "How to get clients as a ..." guides (one shared line, plus the FAQ answers).
  [
    ` If you work alone, <a href="/for-freelancers">DealInSec for freelancers</a> shows how Client Radar does the research step for you, with sources, and drafts a first message you send yourself.`,
    ` When a client says yes, <a href="/">DealInSec</a> sends them one link to accept your quote, sign and pay the advance.`,
  ],
  [
    "DealInSec's Client Radar can research companies in an industry you choose, check each one's own website and show what it found with sources, then draft an opening message you can edit and send yourself. It does not promise replies, so the strength",
    "Note what you found and where, then send a short message that points to it. The strength",
  ],
  [
    "DealInSec's Client Radar can do this research across many companies at once, showing what it found on each website with dates and sources, and drafts a first message you approve and send yourself.",
    "Mention that gap in a short first message you send yourself.",
  ],
  [
    "DealInSec's Client Radar can research companies in a sector and country you choose, check each company's own site and show its findings with sources, then prepare a first message that you check and send.",
    "Note which languages are missing and how good the current translations look, then send a short first message about it.",
  ],
  [" Judging their existing translations is your part.", ""],
  [
    " If you would rather begin from a list, DealInSec can research companies in a market you describe, with the source for each finding, and draft a first message that you review and send yourself. Watching their latest video is still your job.",
    " Watch their latest video before you write.",
  ],
  [
    " DealInSec can list local businesses of a chosen type in a city from Google Maps and research the websites you pick, then write a draft first message that you edit and send. Their social profiles you still check yourself.",
    "",
  ],
  [
    "Finding which startups to approach is the slow part; DealInSec can research companies matching a profile you describe, with dated sources, and draft a first message for you to finish and send.",
    "Finding which startups to approach is the slow part, so keep a short list and add a few each week.",
  ],
  [" DealInSec can list businesses like these in a city from Google Maps and write an opening message that you review and send, but judging the photos is up to you.", ""],
  [
    " DealInSec can research small businesses in a region you choose, check each company's own website, and draft a first message that you edit and send yourself. Signs like an accounts assistant vacancy are still worth checking by hand.",
    " Signs like an accounts assistant vacancy are worth checking too.",
  ],
  [
    "Friday: have DealInSec research ten more businesses in that industry with dated sources and draft first messages, then check their ads yourself and edit each draft before you send it.",
    "Friday: find ten more businesses in that industry, check their ads, and write a short first message to each.",
  ],
  [
    " DealInSec can research companies that match a profile you describe, check their websites and show sources, then write a first message for you to edit and send yourself. Your own sign-up test remains the most convincing detail to include.",
    " Your own sign-up test is the most convincing detail to include.",
  ],
  [
    " DealInSec can show local businesses in your sector from Google Maps for a city you name, research the websites you select, and write an opening note that you read and send. It does not check DNS records, so that part stays with you.",
    "",
  ],
  [
    " DealInSec keeps leads, follow-ups and the facts you learned about each company on one record, and drafts follow-ups you approve and send yourself.",
    " A simple sheet with those three columns is enough.",
  ],
  ["DealInSec keeps your leads, follow-up dates, quotations, agreements and invoices in one place", "DealInSec keeps your quotations, agreements and invoices in one place"],
  [
    "DealInSec's Client Radar can research companies that fit a profile you describe and look for recent, dated reasons to reach out, with sources, then draft a first message for you to review and send.",
    "When you spot one, note the date and the source, and send a short first message about it.",
  ],
  [" Deciding whether the brand truly needs work stays with you.", " First check that the brand truly needs work."],

  // GTA VI lesson posts.
  [`Describe that client once and <a href="/">Client Radar</a> looks for companies that match, with the evidence shown. `, "Write that client down in one line and search for it. "],
  [
    `Our <a href="/blog/freelance-lead-pipeline-beginners">beginner's guide to a lead pipeline</a> shows how to track it, and <a href="/">Client Radar</a> does the research step with sources shown.`,
    `<a href="/blog/how-to-research-a-company-before-outreach">How to research a company before outreach</a> shows the method.`,
  ],
  [
    `That is the job <a href="/">Client Radar</a> does. It reads each company's own website and shows what it found with the source and date, so your first line is true.`,
    "So read each company's own website and note what you found, with the date, so your first line is true.",
  ],
  [
    `DealInSec was built in India for exactly this: <a href="/">Client Radar</a> researches companies in the countries you choose and shows the source for each finding, and you send every message yourself.`,
    "DealInSec was built in India too. When a client says yes, it sends them one link to accept your quote, sign and pay the advance by UPI.",
  ],

  // Links to finding pages that are switched off.
  [` DealInSec's <a href="/find-local-clients">local client search</a> lists businesses in a city so you can research them and write to the ones that fit.`, " Make a short list of the ones that fit, check their websites and write to them."],
  [` For local businesses, DealInSec's <a href="/find-local-clients">local client search</a> lists businesses in a city so you can research them and write to the ones that fit.`, ""],
  [
    ` <a href="/find-local-clients">DealInSec's local mode</a> lists businesses in a city from Google Maps and researches the listed websites you choose, with the same honesty rule built in.`,
    "",
  ],
  [
    `If you would rather not keep the sheet by hand, a pipeline does the counting. Our <a href="/blog/freelance-lead-pipeline-beginners">beginner's guide to a lead pipeline</a> shows how leads, follow-up dates and results sit in one place in DealInSec.`,
    "A simple sheet is enough. Update it once a week and the numbers will tell you what is working.",
  ],
  [`a notebook works at five leads; a <a href="/crm-for-freelancers">simple CRM</a> works at fifty.`, "a notebook works at five leads; a simple sheet works at fifty."],
  [
    ` DealInSec's <a href="/crm-for-freelancers">pipeline</a> does this with stages and follow-up dates on every lead — and Pro includes seats for the team, so the pipeline is shared, not forwarded.`,
    " A shared sheet the whole team can see is enough to start.",
  ],

  // Trending and news posts.
  [
    `The research step is the slow part, and it is what DealInSec does. <a href="/">Client Radar</a> finds real companies that fit your profile, checks each company's own website, and shows what it found with sources and dates. Then you write, or let it draft, a first message that you read and send yourself.`,
    "The research step is the slow part: check each company's own website and note what you found, with the date. Then write a short first message and send it yourself.",
  ],
  [
    `That research is the part DealInSec speeds up. <a href="/">Client Radar</a> finds companies that fit your profile in the countries you choose, checks each company's own website, and shows dated reasons to reach out with their sources. Mika, the message writer, drafts a first message from those facts. You read it and send it yourself.`,
    `When one says yes, send the quote with <a href="/">DealInSec</a>. They accept, sign and pay the advance in one link, before the budget closes.`,
  ],
  [
    `The slow part is the research, and that is what <a href="/">Client Radar</a> does: it finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. A first message can be drafted from those facts. You read it and send it yourself.`,
    `The slow part is the research: read each company's own website and note one real thing. Then write a short message and send it yourself. When your first client says yes, <a href="/">DealInSec</a> sends them one link to accept the quote, sign and pay the advance.`,
  ],
  [` <a href="/">Client Radar</a> can research companies in any country you choose, with sources shown, and you send each message yourself.`, ""],
  [
    ` <a href="/">Client Radar</a> can research companies that fit and show what it found on their own sites, with sources, so you write to a real situation. You send every message yourself. Agencies can see <a href="/for-digital-marketing-agencies">DealInSec for digital marketing agencies</a>.`,
    "",
  ],
  [
    `DealInSec helps with the third. <a href="/">Client Radar</a> finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. You keep leads and follow-up dates in one place and send every message yourself.`,
    "DealInSec helps with the first. Send your client one link: they accept your quote, sign and pay the advance by UPI, straight to you.",
  ],
  [
    ` <a href="/">Client Radar</a> does that research for you: it finds companies that match the clients you describe, reads each one's own website and shows what it found, with sources. You send every message yourself.`,
    "",
  ],
  [
    `DealInSec helps with both ends. <a href="/">Client Radar</a> finds companies that match the clients you describe and shows what it found, with sources, and you send every message yourself. When you win the work, quotations, agreements, invoices and payment tracking are free on every plan. DealInSec records when an invoice is paid. It never collects or moves your clients' money, so it adds no payment fee.`,
    "DealInSec helps here. Your client pays the advance by UPI straight to your own UPI ID, through one link with your quote and agreement. DealInSec never collects or moves your clients' money, so it adds no fee of its own.",
  ],
  [
    ` When you need new clients, <a href="/">Client Radar</a> finds companies that match the clients you describe and shows its sources, and you send every message yourself.`,
    " For new work, one link lets the client accept your quote, sign and pay the advance by UPI.",
  ],
  // Bank-holiday post: "plans" and follow-up dates belonged to the old product.
  [
    "Invoices, payment tracking and follow-up dates are free on every plan.",
    "When your client pays the advance and you tap Advance received, the advance and balance invoices are made for you.",
  ],
];
