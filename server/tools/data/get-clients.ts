/**
 * "How to get clients as a {service}" guides (21 Nov 2026): one entry per service, written by hand from how that
 * service is actually bought. See types.ts (GetClientsSpec) for the field rules and lengths. No invented figures:
 * pricing notes describe models and what moves the price. DealInSec is mentioned at most once per entry, and only
 * as shared/product-facts.ts describes it.
 */
import type { GetClientsSpec } from "./types";

export const GET_CLIENTS_SPECS: GetClientsSpec[] = [
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "graphic-designers",
    plural: "Graphic designers",
    service: "graphic design",
    metaTitle: "How to Get Clients as a Graphic Designer",
    metaDescription:
      "Where graphic designers find steady clients: agencies with overflow, brands with tired packaging, printers, and the public signs a business needs design now.",
    h1: "How to Get Clients as a Graphic Designer",
    intro:
      "Most steady design work comes from a few clients who need design every month, not from strangers who need one logo. Printers, marketing agencies, packaged-goods brands and event businesses produce a constant stream of menus, labels, decks and social graphics, and they would rather keep one designer they trust than brief a new one each time. Portfolio sites help people judge you, but they rarely start the first conversation. That usually comes from noticing a business whose visual material is visibly behind its ambitions, and showing the owner one specific piece you would fix. Pick one or two industries where you already understand the jargon and the print specs, make three samples for them, and approach those businesses directly before you widen out.",
    bestClients: [
      {
        type: "Marketing and web agencies without an in-house designer",
        why: "They win more work than their team can draw, and they want someone who can follow a brand guide and hit deadlines without supervision.",
      },
      {
        type: "Food, drink and cosmetics brands",
        why: "Every new flavour, size or seasonal run needs a label, a shelf card and launch graphics, so the same client comes back again and again.",
      },
      {
        type: "Commercial printers",
        why: "Their customers often arrive with unusable artwork, and many printers keep a freelance designer on call to fix files and lay out jobs.",
      },
      {
        type: "Event organisers and conference companies",
        why: "Each event needs fresh banners, badges, schedules and social posts, on a tight but predictable calendar.",
      },
      {
        type: "Schools, colleges and training providers",
        why: "Prospectuses, open-day material and course flyers come round every term, and the budget for them is usually planned in advance.",
      },
    ],
    whereToFind: [
      {
        place: "Behance and Dribbble job boards",
        how: "Keep your portfolio there, but also read the job listings and note agencies that post design roles more than once, since they have recurring overflow.",
      },
      {
        place: "Google Maps searches for printers and sign makers",
        how: "Search 'printing services' in your city, open the ones with a website, and offer to be their overflow designer for customer artwork.",
      },
      {
        place: "Supermarket shelves and marketplaces like Amazon and Etsy",
        how: "Look for small brands whose packaging looks home-made next to the competitors on the same shelf or search page.",
      },
      {
        place: "Eventbrite and Meetup listings",
        how: "Recurring events with weak banners and mismatched posters are run by organisers who will need the same work again next month.",
      },
      {
        place: "LinkedIn search for agency founders",
        how: "Search for 'creative director' or 'founder' at small marketing agencies near you, then watch for posts about being busy or hiring.",
      },
      {
        place: "Trade fair exhibitor lists",
        how: "Exhibitors need stands, brochures and pull-up banners weeks before the show, and most fairs publish the exhibitor list on their website.",
      },
    ],
    needSignals: [
      {
        signal: "A blurry or pixelated logo on their website",
        check: "Zoom into the header logo and the browser tab icon; soft edges usually mean nobody has the original files any more.",
      },
      {
        signal: "Social posts that each use different fonts and colours",
        check: "Scroll the last twenty posts on their Instagram grid and ask whether it looks like one brand or five.",
      },
      {
        signal: "A new product, location or rebrand announced",
        check: "Read their news page or LinkedIn updates for launches in the last two months; new things need new artwork.",
      },
      {
        signal: "Printed menus or brochures that are out of date",
        check: "Download the PDF menu or brochure from their site and compare prices, addresses and phone numbers with the homepage.",
      },
      {
        signal: "A designer vacancy that has stayed open for weeks",
        check: "Search their name on job boards; a role still unfilled after a month often means they would welcome freelance help meanwhile.",
      },
    ],
    weekPlan: [
      "Monday: choose one industry you understand and write down the five design pieces it orders most often.",
      "Tuesday: make two before-and-after concepts for that industry, clearly marked as unsolicited practice work.",
      "Wednesday: list twenty businesses in that industry with a visible design problem, noting the exact piece you would redo.",
      "Thursday: send five short messages, each naming the one piece you noticed and offering a quick mock-up.",
      "Friday: contact three local printers or agencies and ask whether they need an overflow designer for customer files.",
    ],
    pricingNote:
      "Graphic design is commonly priced per project for one-off pieces such as a logo or a packaging range, and as a monthly retainer for ongoing social and marketing graphics. The price usually moves with the number of concepts and revision rounds, whether print-ready and source files are handed over, and who owns the usage rights. Agencies buying overflow work often expect an hourly or day rate instead.",
    mistakes: [
      "Showing every style you can do, so a bakery and a law firm both struggle to picture what you would make for them.",
      "Leaving revision rounds open-ended on the first job, which teaches the client that changes cost nothing.",
      "Waiting for Behance views to turn into enquiries instead of approaching businesses whose artwork you can visibly improve.",
      "Ignoring print details like bleed and colour profiles, which quietly loses you repeat work with printers.",
    ],
    faq: [
      {
        q: "Do I need a niche as a graphic designer?",
        a: "It helps more than most designers expect. A café owner wants to see menus and cup sleeves, not a mixed gallery of posters and app icons. Choose one industry for your outreach and your first three samples, even if your portfolio stays broader. You can widen later, and clients in a single trade tend to refer each other, because they talk at the same suppliers and events.",
      },
      {
        q: "Should I design for free to build a portfolio?",
        a: "Unpaid client work tends to attract clients who keep expecting it. Self-initiated work is a better route: redesign a real but dated menu or label as a concept, mark it clearly as unsolicited, and use it in your portfolio and outreach. It shows the same skill, you keep control of the scope, and nobody learns that your time is free.",
      },
      {
        q: "How can I find businesses that need design without guessing?",
        a: "Look for evidence you can point to: a blurry logo, mismatched social posts, an out-of-date PDF brochure or a product launch. DealInSec's Client Radar can research companies in an industry you choose, check each one's own website and show what it found with sources, then draft an opening message you can edit and send yourself. It does not promise replies, so the strength of your sample still decides most conversations.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "video-editors",
    plural: "Video editors",
    service: "video editing",
    metaTitle: "How to Get Clients as a Video Editor",
    metaDescription:
      "How video editors win repeat clients: businesses on YouTube, video podcasts, agencies and course companies, where to find them, and signs they need an editor.",
    h1: "How to Get Clients as a Video Editor",
    intro:
      "Video editing pays best when the footage keeps coming. A company channel that uploads every week, a podcast filmed in a studio, or an agency producing ads for several brands needs an editor on a schedule, and those clients are worth far more than a one-off highlight reel. The quickest way in is usually proof of turnaround, because people hiring editors worry most about missed upload dates and endless rounds of notes. Show finished edits in the style the client already publishes, keep a clear process for feedback, and look for businesses whose videos are good enough to grow but rough enough that you can name what you would tighten. Pacing, captions, thumbnails and audio clean-up are the things a prospect notices fastest.",
    bestClients: [
      {
        type: "Businesses publishing weekly on YouTube",
        why: "A fixed upload schedule means a fixed amount of editing every week, which is the closest thing to a salary in this work.",
      },
      {
        type: "Video podcasts",
        why: "Each episode becomes a full edit plus several short clips for other platforms, so one recording turns into a bundle of paid tasks.",
      },
      {
        type: "Production companies and ad agencies",
        why: "They shoot more than they can cut in time and hire freelance editors per project, often again for their next client.",
      },
      {
        type: "Online course and training companies",
        why: "Courses are filmed in long batches, and dozens of lessons need consistent graphics, captions and clean audio.",
      },
      {
        type: "Estate agents and property developers",
        why: "Every new listing or development needs a walkthrough edit, and busy agents order them week after week.",
      },
    ],
    whereToFind: [
      {
        place: "YouTube search filtered by upload date",
        how: "Search your niche, filter to this week, and note business channels with regular uploads but slow pacing, no captions or inconsistent thumbnails.",
      },
      {
        place: "Apple Podcasts and Spotify",
        how: "Find shows that also post full video on YouTube, then check whether their short clips are properly cut or simply cropped from the wide shot.",
      },
      {
        place: "Production companies on Google Maps",
        how: "Search 'video production' in nearby cities; many small studios rely on freelance editors and list a contact email on their site.",
      },
      {
        place: "Meta Ad Library",
        how: "Search brands in a niche you edit for and open those running many video ads; heavy advertisers need fresh cuts and variations often.",
      },
      {
        place: "LinkedIn posts, not just LinkedIn Jobs",
        how: "Search phrases like 'looking for a video editor' in posts and sort by latest, since many marketing managers ask there before advertising a role.",
      },
      {
        place: "Property portals",
        how: "Browse listings in a city and note agents using shaky phone clips, or no video at all, on their most expensive homes.",
      },
    ],
    needSignals: [
      {
        signal: "Uploads that have become irregular",
        check: "Compare the upload dates on their channel; a gap after a steady run often means whoever edited left or ran out of time.",
      },
      {
        signal: "Long videos with no short clips",
        check: "Check whether their Shorts, Reels or TikTok accounts exist and actually post cuts from the main videos.",
      },
      {
        signal: "Missing captions, or auto-captions full of errors",
        check: "Play one minute with captions on and count how many words come out wrong.",
      },
      {
        signal: "Audio that echoes or jumps in volume",
        check: "Listen to the first two minutes on headphones; uneven sound is something viewers feel even when they cannot name it.",
      },
      {
        signal: "Ad campaigns still running months-old cuts",
        check: "Open the brand in the Meta Ad Library and look at the start dates on its active video ads.",
      },
    ],
    weekPlan: [
      "Monday: pick one type of client, such as video podcasts, and gather ten edits in that format that you admire.",
      "Tuesday: cut a one-minute sample from footage you have the rights to, styled the way that client type publishes.",
      "Wednesday: list fifteen channels or shows on a regular schedule with one clear editing gap, with links to the videos.",
      "Thursday: send five messages offering one short sample clip cut from their own published episode, delivered within two days.",
      "Friday: email three local production companies your showreel and the dates you are free next month.",
    ],
    pricingNote:
      "Video editing is commonly priced per finished minute, per video, or as a monthly package for a set number of uploads, and production companies often pay a day rate. The price usually depends on how much raw footage there is, how much motion graphics, colour and sound work is needed, the number of revision rounds, and how fast the turnaround has to be.",
    mistakes: [
      "Sending a showreel of cinematic travel footage to a company that publishes talking-head tutorials.",
      "Agreeing to unlimited revisions, which turns a one-day edit into a week of small changes.",
      "Never asking how footage will be delivered, then losing days to slow uploads and missing files.",
      "Taking only one-off edits and never offering a monthly package to clients who already publish on a schedule.",
    ],
    faq: [
      {
        q: "How do I get my first video editing client with no portfolio?",
        a: "Edit footage you are allowed to use, such as your own recordings, a friend's business or free stock clips, and cut it in a real client format like a podcast clip or a product ad. Two or three short samples matching what a prospect publishes beat a long showreel. Then ask for a small, clearly limited first job, such as cutting three clips from one episode.",
      },
      {
        q: "Is it better to charge per minute or per video?",
        a: "Per finished minute is easy to explain but can undercharge short videos that need heavy graphics. Per video suits a fixed format, such as a weekly episode with the same structure. Many editors move regular clients onto a monthly package once the workload is predictable, so both sides can plan. Whichever you choose, state the raw footage limit and the number of revision rounds.",
      },
      {
        q: "Where can I find businesses that post video but need help?",
        a: "Start where their output is public: YouTube, podcast apps, the Meta Ad Library and property portals all show what a business publishes and how often. If you would rather begin from a list, DealInSec can research companies in a market you describe, with the source for each finding, and draft a first message that you review and send yourself. Watching their latest video is still your job.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "content-writers",
    plural: "Content writers",
    service: "content writing",
    metaTitle: "How to Get Clients as a Content Writer",
    metaDescription:
      "A practical guide for content writers: which businesses pay for articles every month, where to find them, and how to spot a blog that needs a writer now.",
    h1: "How to Get Content Writing Clients",
    intro:
      "Content writing clients are rarely short of writers. They are short of writers who understand their subject, follow a brief without hand-holding and produce something their customers actually search for. That is why generalists struggle while specialists in software, finance, health or law get rebooked. The quickest route to steady work is a niche you can write about with some authority, three published samples in it, and a habit of approaching companies whose blog has visibly stalled. SEO and content agencies are the other big buyer: they sell monthly retainers and need dependable writers to fill them. Aim for monthly commitments rather than single posts, because one company needing four pieces a month is easier to keep than four companies needing one.",
    bestClients: [
      {
        type: "SEO and content marketing agencies",
        why: "They sell monthly content packages to many clients and need writers who can turn a keyword brief into a usable draft.",
      },
      {
        type: "B2B software companies",
        why: "They publish guides, comparison pages and help articles continuously, and value writers who can explain a product without hype.",
      },
      {
        type: "Financial, legal and healthcare firms",
        why: "Accuracy matters so much that they pay more for writers who understand the field and cite sources properly.",
      },
      {
        type: "Online retailers with large catalogues",
        why: "Category pages, buying guides and product descriptions are needed in volume, and every new range brings more.",
      },
      {
        type: "Recruitment and staffing firms",
        why: "They post sector news and career advice to stay visible to candidates and employers, and rarely have time to write it.",
      },
    ],
    whereToFind: [
      {
        place: "Company blogs found through Google search",
        how: "Search a niche topic plus 'guide' or 'blog', open the companies that rank, and note the ones whose newest post is several months old.",
      },
      {
        place: "Clutch and other agency directories",
        how: "Filter for small SEO and content agencies, then check their careers page or email the founder about freelance writing capacity.",
      },
      {
        place: "LinkedIn content marketing managers",
        how: "Search for 'content marketing manager' at companies in your niche; they hire freelance writers but rarely post public job ads for it.",
      },
      {
        place: "Trade publications and industry newsletters",
        how: "Writers who contribute to a trade publication get noticed by the companies that advertise and read there.",
      },
      {
        place: "The ProBlogger job board",
        how: "Use it for leads, but answer only posts in your niche, and include one specific article idea for the company in your reply.",
      },
      {
        place: "Product Hunt launches",
        how: "Newly launched software companies often have a website and no articles yet, and their founders are usually writing posts late at night themselves.",
      },
    ],
    needSignals: [
      {
        signal: "A blog whose latest post is months old",
        check: "Check the date on the newest article; a stalled blog usually means the writer left or the founder ran out of time.",
      },
      {
        signal: "Thin posts on competitive topics",
        check: "Search the topic yourself and compare the depth of their article with the top three results.",
      },
      {
        signal: "A vacancy for a content marketer or writer",
        check: "Search their name on LinkedIn Jobs; a full-time opening often means freelance help is welcome while they hire.",
      },
      {
        signal: "A new product with no supporting articles",
        check: "Open the product page and see whether any guides, comparisons or FAQs link to it.",
      },
      {
        signal: "Old statistics and dead links in key articles",
        check: "Open their most-shared posts and check whether the years, figures and outbound links still hold up.",
      },
    ],
    weekPlan: [
      "Monday: choose a niche you know well and list the ten questions its customers ask most.",
      "Tuesday: write one sample article answering one of those questions, publish it under your name, and cite your sources.",
      "Wednesday: find twenty companies in the niche with a stalled or thin blog, noting the last post date and one missing topic.",
      "Thursday: email five SEO or content agencies the sample and a one-line description of the niche you cover.",
      "Friday: pitch five of the companies one specific article title that fills a gap on their blog, with a three-line outline.",
    ],
    pricingNote:
      "Content writing is commonly priced per word, per article, or as a monthly retainer for a set number of pieces. Rates usually depend on how much research and subject knowledge the topic demands, whether interviews or original data are involved, whether keyword research and uploading to the site are included, and the length of each piece.",
    mistakes: [
      "Calling yourself a writer for every industry, which makes you look interchangeable with the cheapest option.",
      "Sending samples without links to where they were published or who they were written for.",
      "Pitching 'regular blog content' instead of one article idea the company can say yes to.",
      "Overlooking agencies, which often provide steadier volume than chasing companies one at a time.",
    ],
    faq: [
      {
        q: "Do content writers need to know SEO?",
        a: "You do not need to be an SEO specialist, but you should understand search intent, how to use a keyword naturally, how to structure headings, and why a piece must answer the question better than what already ranks. Many clients send a brief built in an SEO tool. Writers who can read that brief, and spot when it is wrong, are the ones who get kept.",
      },
      {
        q: "How many samples do I need before pitching?",
        a: "Three strong ones in your niche are usually enough. They should be complete, published pieces that show research and structure, not excerpts pasted into a document. If you have no client work yet, publish on your own site or LinkedIn under your name. A prospect wants proof you can handle their kind of subject, so one sharp niche sample beats ten unrelated ones.",
      },
      {
        q: "How do I find companies whose blogs have gone quiet?",
        a: "Search your niche topic with words like 'guide' or 'blog', open the companies that rank, and check the date of their newest post. Note the gap and one topic they are missing. DealInSec's Client Radar can do this research across many companies at once, showing what it found on each website with dates and sources, and drafts a first message you approve and send yourself.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "copywriters",
    plural: "Copywriters",
    service: "copywriting",
    metaTitle: "How to Get Clients as a Copywriter",
    metaDescription:
      "How copywriters find clients who pay for words that sell, from landing pages to ads and emails, and the public signs that weak copy is costing sales.",
    h1: "How to Get Clients as a Copywriter",
    intro:
      "Copywriting is judged by results, so clients buy it when they can see their words losing them money. A landing page that gets traffic but no sign-ups, ads that read like every competitor's, a sales email that sounds like the terms and conditions: these are the openings. Copywriters with steady work tend to specialise in one format, such as landing pages, email sequences or ad copy, and in one kind of business, so they can talk about conversions in the client's own terms. Your best early clients are often businesses already paying for ads or traffic, because better copy makes money they are already spending work harder. Lead with a specific rewrite of their headline or offer, not a list of services.",
    bestClients: [
      {
        type: "Businesses running paid ads",
        why: "They already pay for every click, so a landing page that turns more of those clicks into customers is easy for them to value.",
      },
      {
        type: "Software companies with a free plan or demo",
        why: "The homepage, pricing page and onboarding emails decide whether visitors become customers, and these teams test copy often.",
      },
      {
        type: "Online shops selling higher-priced products",
        why: "Buyers hesitate before larger purchases, so product pages and abandoned-cart emails have to persuade, not just describe.",
      },
      {
        type: "Consultants and training providers with launches",
        why: "A single sales page carries the whole sale, and they relaunch offers several times a year.",
      },
      {
        type: "Web design agencies",
        why: "They build sites and campaigns but often lack a dedicated writer, so they bring one in for each project.",
      },
    ],
    whereToFind: [
      {
        place: "Meta Ad Library",
        how: "Search an industry, open advertisers with many active ads, click through to their landing pages and judge whether each page keeps the ad's promise.",
      },
      {
        place: "Google Ads Transparency Center",
        how: "Look up businesses in a niche to see which run search ads, then check whether their landing page headline answers what people searched for.",
      },
      {
        place: "Product Hunt and software directories",
        how: "New launches often pair a clever product with a vague homepage, and the founders are usually reachable on LinkedIn or X.",
      },
      {
        place: "Web design agencies on Clutch or Google Maps",
        how: "Agencies frequently ship sites with placeholder or client-written copy and are glad to find a writer they can rely on.",
      },
      {
        place: "Your own inbox",
        how: "Subscribe to newsletters and onboarding emails from businesses in your niche and note which sequences are weak or stop after one message.",
      },
      {
        place: "LinkedIn founders announcing launches",
        how: "A founder posting about a new offer or relaunch will need a sales page and launch emails for it within weeks.",
      },
    ],
    needSignals: [
      {
        signal: "Ads that promise one thing and pages that say another",
        check: "Click an ad from the ad library and see whether the page headline repeats the ad's offer in the first line.",
      },
      {
        signal: "A homepage headline about the company, not the customer",
        check: "Read the first line above the fold and ask whether a stranger would know what they get and why it matters.",
      },
      {
        signal: "A pricing page that only lists features",
        check: "See whether the plans are compared in plain language or just stacked with ticks and jargon.",
      },
      {
        signal: "One welcome email and then silence",
        check: "Join their list and wait a week to see whether any second message arrives.",
      },
      {
        signal: "Reviews praising something the website never mentions",
        check: "Read their Google or Trustpilot reviews and note benefits customers repeat that the copy leaves out.",
      },
    ],
    weekPlan: [
      "Monday: pick one format, such as landing pages, and one kind of business that pays for traffic.",
      "Tuesday: rewrite the headline and opening section of one real page as a private sample, with three bullet points explaining why.",
      "Wednesday: use the Meta Ad Library to find fifteen advertisers whose landing pages do not match their ads.",
      "Thursday: write to five of those advertisers with one alternative headline for their page.",
      "Friday: ask two web design agencies whether they need a writer for client sites over the coming month.",
    ],
    pricingNote:
      "Copywriting is usually priced per project, such as a landing page, a sales page or an email sequence, rather than per word, because the value sits in the thinking behind a few lines. The price commonly reflects research and customer interviews, how many variations are needed for testing, how large an audience the copy will reach, and revision rounds. Some copywriters add a monthly retainer for ongoing testing and new pages.",
    mistakes: [
      "Charging by the word, which rewards long copy and undervalues the headline that matters most.",
      "Rewriting a page without reading the business's reviews, so the copy guesses at what customers care about.",
      "Promising a conversion lift you cannot control, instead of explaining what you will test and how.",
      "Calling yourself a 'wordsmith' rather than naming the format and the outcome you work on.",
    ],
    faq: [
      {
        q: "What is the difference between copywriting and content writing?",
        a: "Content writing informs and builds trust over time, through articles and guides. Copywriting asks the reader to act now: buy, book, sign up or reply. Clients often mix the two terms, so say clearly which you do. If you write sales pages, ads and emails, show those, and talk about what the page has to make its reader do.",
      },
      {
        q: "How do I prove my copy works without case studies?",
        a: "Show your reasoning instead of results. Take a real page, explain what its reader is probably thinking, rewrite the headline and offer, and say what you would test first. That demonstrates judgement, which is what clients pay for. With your first client, agree on one simple measure before you start, such as sign-ups from a single page, so you have something honest to report.",
      },
      {
        q: "Which businesses should a new copywriter approach first?",
        a: "Those already paying for attention: businesses running ads, launching products, or sending traffic to a page that does not match the offer. You can see much of this in the Meta Ad Library and the Google Ads Transparency Center. Approach them with one specific rewrite rather than a general pitch. Small web agencies are a second good source, since every new site needs words.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "social-media-managers",
    plural: "Social media managers",
    service: "social media management",
    metaTitle: "How to Get Clients as a Social Media Manager",
    metaDescription:
      "Where social media managers find clients who keep paying: restaurants, gyms, clinics and agencies, and the signs a business's account has been left behind.",
    h1: "How to Get Clients as a Social Media Manager",
    intro:
      "Social media management is a monthly service, so the real job is finding businesses that will still be paying you in six months. Those are usually places where posts bring customers through the door or into the inbox: restaurants, gyms, clinics, salons, estate agents and local shops. Owners know they should post, start with enthusiasm, then stop when things get busy. That gap is visible to anyone who opens their profile. Approach them with something they can picture, like a week of posts planned around their own menu or services, and be clear about what you handle: posting, replying to comments, a monthly report, perhaps short videos. Clients cancel when they cannot tell what they are paying for, so a simple monthly summary matters as much as the posts.",
    bestClients: [
      {
        type: "Restaurants, cafés and bakeries",
        why: "New dishes, offers and events supply endless posts, and diners check Instagram before deciding where to eat.",
      },
      {
        type: "Gyms, yoga studios and fitness centres",
        why: "Class timetables, member stories and challenges need posting every week, and their audience expects to see activity.",
      },
      {
        type: "Dental, skin and physiotherapy clinics",
        why: "Patients look for reassurance online, and clinics want posts that build trust while respecting professional advertising rules.",
      },
      {
        type: "Estate agents",
        why: "Every listing, price change and sale is something to post, and agents compete hard on local visibility.",
      },
      {
        type: "Small digital marketing agencies",
        why: "They sell social management but need extra hands to run accounts for several clients at the same time.",
      },
    ],
    whereToFind: [
      {
        place: "Google Maps reviews",
        how: "Search a business type in a nearby area, pick places with many recent good reviews, then check whether their Instagram matches that popularity.",
      },
      {
        place: "Instagram location tags",
        how: "Open a neighbourhood's location tag and see which businesses customers tag often but that rarely post anything themselves.",
      },
      {
        place: "Local business groups on Facebook",
        how: "Owners ask for marketing recommendations there; answer helpfully in public and follow up privately only when someone asks.",
      },
      {
        place: "Chamber of commerce member directories",
        how: "Members are established and local, are often quiet online, and the directory gives you names and websites to start from.",
      },
      {
        place: "New openings in local news",
        how: "A shop or restaurant that has just opened needs to build an audience fast and usually has a launch budget set aside.",
      },
      {
        place: "LinkedIn search for agency owners",
        how: "Find owners of small digital agencies and ask whether they need a freelance account manager when they take on new clients.",
      },
    ],
    needSignals: [
      {
        signal: "No post for more than a month",
        check: "Open their Instagram and Facebook pages and check the date of the most recent post.",
      },
      {
        signal: "Comments and questions left unanswered",
        check: "Read the comments on their last few posts; questions with no reply are customers quietly walking away.",
      },
      {
        signal: "Busy Google reviews but a quiet social account",
        check: "Compare how many recent reviews they get with how often they post.",
      },
      {
        signal: "Broken or missing social links on the website",
        check: "Click the social icons in their website footer and see where they actually go.",
      },
      {
        signal: "Profile details that contradict Google Maps",
        check: "Check whether the opening hours, address and phone number in their bio match their Maps listing.",
      },
    ],
    weekPlan: [
      "Monday: choose one local business type and study five accounts in that category, anywhere in the world, that post well.",
      "Tuesday: build a sample one-week content calendar for that category, with captions and post ideas.",
      "Wednesday: list twenty nearby businesses of that type whose accounts have gone quiet or ignore comments.",
      "Thursday: walk into or message five of those businesses with a week of post ideas built from their own menu, services or listings.",
      "Friday: draft a one-page monthly report template so your first client can see exactly what you did.",
    ],
    pricingNote:
      "Social media management is almost always a monthly retainer, scoped by the number of platforms, posts per week, and whether community management and reporting are included. Content creation usually drives the price most, since photography, short-form video and design all add time. Ad spend is normally paid by the client separately from your fee.",
    mistakes: [
      "Promising follower growth, which you cannot control and which many local businesses do not even need.",
      "Taking on every platform at once instead of doing one or two well.",
      "Not agreeing who approves posts and how quickly, so the calendar stalls waiting for the owner.",
      "Skipping the monthly summary, so the client forgets what the fee buys.",
    ],
    faq: [
      {
        q: "How do I keep social media clients from cancelling?",
        a: "Clients cancel when the work becomes invisible. Send a short monthly summary: what was posted, which posts drew the most saves or messages, what you replied to, and what comes next. Tie it to things the owner cares about, like bookings or enquiries, wherever you can see them. Agree an approval routine at the start so posts never sit waiting for a reply.",
      },
      {
        q: "Should I offer paid ads as well as posting?",
        a: "Only once you have learned to run them properly, since ad spend is the client's money and mistakes cost them directly. Many social media managers start with organic posting and community management, then add ads later. If a client wants ads now, you can partner with a PPC specialist and keep the day-to-day relationship yourself.",
      },
      {
        q: "How do I find local businesses with neglected accounts?",
        a: "Start on Google Maps: businesses with many recent reviews but quiet social profiles are popular offline and underserved online. Check the date of their last post and whether comments get answers. DealInSec can list local businesses of a chosen type in a city from Google Maps and research the websites you pick, then write a draft first message that you edit and send. Their social profiles you still check yourself.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "ui-ux-designers",
    plural: "UI/UX designers",
    service: "UI/UX design",
    metaTitle: "How to Get Clients as a UI/UX Designer",
    metaDescription:
      "How UI/UX designers find freelance clients: funded startups, software teams and dev agencies, where to look, and the signs a product needs design help now.",
    h1: "How to Get Clients as a UI/UX Designer",
    intro:
      "UI/UX work is bought by teams building software, and they usually hire when something is about to change: a funding round, a redesign, a new product, or developers shipping faster than anyone can design. Your portfolio has to show how you think, not only polished screens: the problem, what you learned from users, the decision you made and what happened next. Freelance clients here are often startups without a full-time designer and development agencies that need designs before they can build. Both care about handoff, so show that your Figma files are organised and that you work well with engineers. A short, honest audit of one flow in their product, such as sign-up or checkout, opens more doors than any portfolio link.",
    bestClients: [
      {
        type: "Early-stage startups after a funding round",
        why: "They need to look credible and fix usability fast, often before they can hire a full-time designer.",
      },
      {
        type: "Software development agencies",
        why: "They build apps and platforms for clients and need screens and prototypes signed off before development starts.",
      },
      {
        type: "Software companies with a small design team",
        why: "They bring in freelancers for a redesign, a design system or a new feature when their own designers are stretched.",
      },
      {
        type: "E-commerce businesses",
        why: "Checkout, product filters and mobile layouts affect revenue directly, so improvements are easy to justify to the owner.",
      },
      {
        type: "Companies with home-built internal tools",
        why: "Dashboards and admin screens are often built without any designer, and staff waste time every day until someone fixes them.",
      },
    ],
    whereToFind: [
      {
        place: "Funding news on Crunchbase and tech news sites",
        how: "Companies that just raised money are planning hiring and product work, so reach the founder or head of product within a few weeks of the news.",
      },
      {
        place: "Dribbble and Behance case studies",
        how: "Product teams read process, not just pretty shots, so publish detailed case studies there rather than single screens.",
      },
      {
        place: "Clutch listings for development agencies",
        how: "Filter by location and size, then contact agencies whose team page shows developers but no designers.",
      },
      {
        place: "Product Hunt launches",
        how: "Look for new products with strong ideas but confusing onboarding, and contact the makers listed on the launch page.",
      },
      {
        place: "Figma Community",
        how: "Publishing a genuinely useful file, such as a UI kit or flow template, puts your work in front of the people who design and build products.",
      },
      {
        place: "LinkedIn heads of product",
        how: "Search for product leads at companies in a sector you know, such as fintech or health, and engage with what they post before you pitch.",
      },
    ],
    needSignals: [
      {
        signal: "App store reviews complaining about confusing screens",
        check: "Read recent one- and two-star reviews on the App Store or Google Play for words like confusing, can't find or gave up.",
      },
      {
        signal: "An open product designer role",
        check: "Check their careers page; an unfilled design vacancy signals a need that a freelancer can cover in the meantime.",
      },
      {
        signal: "Recent funding or a new product announced",
        check: "Search their name in tech news and on their LinkedIn page for the last three months.",
      },
      {
        signal: "Buttons, fonts and spacing that change from page to page",
        check: "Click through five screens of their web app and count how many different button styles you see.",
      },
      {
        signal: "A sign-up flow that asks for too much",
        check: "Start their sign-up yourself and count the fields and steps before you see anything useful.",
      },
    ],
    weekPlan: [
      "Monday: rewrite one portfolio project as a case study showing the problem, research, decision and result.",
      "Tuesday: choose one industry and list fifteen products in it that raised funding or launched in the last six months.",
      "Wednesday: walk through the sign-up flow of five of them and write a short, polite audit of one problem each.",
      "Thursday: send those five audits to the founder or product lead, offering a short call to walk through your notes.",
      "Friday: contact three development agencies on Clutch whose team pages show no designers.",
    ],
    pricingNote:
      "UI/UX design is commonly priced per project for a defined scope, such as a set of screens or a clickable prototype, or at a weekly or monthly rate when a designer joins a product team for a stretch. The price usually depends on how much user research and testing is included, the number of screens and states, whether a design system is part of the work, and how involved the developer handoff is.",
    mistakes: [
      "Showing finished screens with no explanation of the problem or the reasoning behind them.",
      "Ignoring developers, so designs look good in Figma but cannot be built in the time available.",
      "Pitching a full redesign when the client only feels pain in one flow.",
      "Leaving 'done' undefined, which lets a design project keep growing with no end date.",
    ],
    faq: [
      {
        q: "Do I need a UX certificate to get clients?",
        a: "Clients rarely ask for one. They want evidence of how you solve problems: case studies with research, decisions and results. A course can teach methods, but the portfolio is what gets you hired. If you are changing careers, use past work where you improved a process or a tool at your job, and show the before and after clearly.",
      },
      {
        q: "Should I specialise in UI or UX?",
        a: "Most freelance clients want both, because small teams cannot hire two people. Larger companies sometimes bring in a specialist for research or for visual design alone. A practical approach is to present yourself as a product designer covering the whole process, then lean into your stronger side in each pitch, depending on what that client's product is missing.",
      },
      {
        q: "How do I approach a startup without a referral?",
        a: "Lead with something useful about their product. Walk through one flow, note one problem with a screenshot, and suggest a fix in a few lines. Send it to the founder or product lead, not a general inbox. Finding which startups to approach is the slow part; DealInSec can research companies matching a profile you describe, with dated sources, and draft a first message for you to finish and send.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "app-developers",
    plural: "App developers",
    service: "mobile app development",
    metaTitle: "How to Get Clients as an App Developer",
    metaDescription:
      "How mobile app developers find clients: businesses with outdated apps, agencies short of developers, and public signs a company needs an app built or fixed.",
    h1: "How to Get Clients as a Mobile App Developer",
    intro:
      "Mobile app projects are large, so clients take longer to decide and care a great deal about trust. They are not only buying code. They want to know the app will pass store review, keep working after the next iOS or Android update, and that you will still answer when something breaks. That is why maintenance and support often matter more to long-term income than the first build. Good early clients are businesses that already have customers and an ageing app, agencies that sell apps but lack developers, and funded startups with a clear first version in mind. Show apps you have shipped with store links, explain how you handle updates, and say plainly which platform and framework you work in, native or cross-platform.",
    bestClients: [
      {
        type: "Businesses with an existing but neglected app",
        why: "They already depend on it, poor reviews hurt them daily, and fixing it usually leads to an ongoing maintenance agreement.",
      },
      {
        type: "Digital agencies that sell apps",
        why: "They win app projects but rarely keep enough mobile developers on staff, so they subcontract builds and fixes.",
      },
      {
        type: "Funded startups building a first version",
        why: "They need a working app quickly and often keep the same developer for the releases that follow.",
      },
      {
        type: "Restaurants, gyms and retailers with ordering or loyalty apps",
        why: "Ordering, booking and rewards apps tie directly to revenue, and they need changes whenever offers or menus change.",
      },
      {
        type: "Logistics and field-service companies",
        why: "Drivers and technicians rely on internal apps for jobs, routes and proof of delivery, and those apps are maintained for years.",
      },
    ],
    whereToFind: [
      {
        place: "App Store and Google Play listings",
        how: "Search a business category and check each app's 'last updated' date and newest reviews; old, poorly rated apps belong to owners who need help.",
      },
      {
        place: "Clutch and GoodFirms agency directories",
        how: "Contact small agencies that sell mobile development and ask whether they use subcontractors or white-label developers.",
      },
      {
        place: "Startup funding announcements",
        how: "Companies that raised a seed round often have a mobile app on their roadmap; check their careers page for mobile roles to confirm.",
      },
      {
        place: "GitHub",
        how: "Contributing fixes to open-source packages in your framework, such as Flutter or React Native libraries, gets you noticed by the teams that depend on them.",
      },
      {
        place: "Company websites with app banners",
        how: "A site that promotes an app download, or links to an app that no longer exists in the store, is worth a closer look.",
      },
      {
        place: "Trade associations for one industry",
        how: "Sectors with shared problems, like clinics needing appointment apps, discuss them in association newsletters and meetings you can join or sponsor.",
      },
    ],
    needSignals: [
      {
        signal: "An app not updated in over a year",
        check: "Check the 'last updated' date on its App Store or Google Play listing.",
      },
      {
        signal: "Reviews mentioning crashes after an OS update",
        check: "Read the newest reviews and look for complaints that began after a recent iOS or Android release.",
      },
      {
        signal: "A mobile developer vacancy",
        check: "Search their careers page and LinkedIn Jobs for iOS, Android, Flutter or React Native roles.",
      },
      {
        signal: "A website feature people would use far more on a phone",
        check: "Try their booking, ordering or account pages on your phone and note where they struggle.",
      },
      {
        signal: "An app on only one platform",
        check: "Search both stores; an iPhone-only app leaves Android users out, and the reverse is just as common.",
      },
    ],
    weekPlan: [
      "Monday: list the apps you have shipped with store links, and write one paragraph each on what you built and how it is maintained.",
      "Tuesday: search the app stores in one category and note twenty business apps with old update dates or crash complaints.",
      "Wednesday: install three of them and write down one specific fix or improvement for each.",
      "Thursday: contact five mobile development agencies on Clutch offering subcontract capacity for the coming month.",
      "Friday: send three of those app owners your notes and offer a fixed-price health check of their app.",
    ],
    pricingNote:
      "App development is usually priced as a fixed-price project for a clearly scoped first version, or at a monthly or hourly rate when the scope will keep changing. The price depends heavily on the platforms, the number of screens, the back end and integrations such as payments or maps, and how much design is included. Ongoing maintenance and store updates are commonly a separate monthly agreement.",
    mistakes: [
      "Quoting a fixed price before the features are written down, then absorbing every new request.",
      "Treating launch as the finish line and never offering maintenance, where steady income usually sits.",
      "Showing screenshots without live store links, so a careful client cannot check the app is real.",
      "Staying silent about who owns the code, the store accounts and the signing keys.",
    ],
    faq: [
      {
        q: "Native or cross-platform: which gets more clients?",
        a: "Both have demand. Cross-platform frameworks such as Flutter and React Native appeal to startups and small businesses wanting iPhone and Android from one codebase. Native development is often preferred for apps that need deep device features or top performance. Pick one, get very good at it, and say in every pitch which you use and why it suits that client.",
      },
      {
        q: "How do I win app clients without a big portfolio?",
        a: "Ship something small and real: a useful app in a store, under your name, beats screenshots of tutorial projects. Contribute to an open-source package in your framework. Offer agencies help on a defined piece of work, such as bug fixes or one feature, which is low risk for them. Each of those jobs becomes a store link or a reference you can show.",
      },
      {
        q: "Should I sign an NDA before discussing an app idea?",
        a: "Many developers do, because founders feel safer sharing details. Read it first: a fair NDA protects their confidential information without stopping you from working for other clients in the same industry. Be wary of clauses claiming ownership of your general skills or code you wrote before the project. If anything is unclear, ask a lawyer before you sign.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "photographers",
    plural: "Photographers",
    service: "commercial photography",
    metaTitle: "How to Get Clients as a Commercial Photographer",
    metaDescription:
      "How commercial photographers find business clients in food, hotels, property and products, where to find them, and the signs a business needs new photos.",
    h1: "How to Get Clients as a Commercial Photographer",
    intro:
      "Commercial photography clients buy pictures that help them sell: a dish on a delivery app, a hotel room on a booking site, a product on a white background, a team on an About page. The work repeats when the business keeps changing, with new menus, new stock, new staff and new seasons. Many photographers wait for referrals, yet the need is often visible from outside: dim phone photos on a menu listing, stock images on a company website, product shots with uneven lighting. The strongest pitch puts what a business uses now beside what it could use, with a simple package it understands. Specialising in one kind of commercial work, such as food, property or products, makes you easier to price and to remember.",
    bestClients: [
      {
        type: "Restaurants and delivery kitchens",
        why: "Menu changes and delivery app listings need new photos regularly, and appetising images affect what people order.",
      },
      {
        type: "Hotels, guest houses and holiday rentals",
        why: "Rooms are sold almost entirely through photos, and refurbishments or seasons bring regular reshoots.",
      },
      {
        type: "Estate agents and developers",
        why: "Each property needs photos fast, and agents with a steady flow of listings book a photographer every week.",
      },
      {
        type: "E-commerce brands",
        why: "New products and colour variants need consistent studio shots, often in monthly batches.",
      },
      {
        type: "Professional firms and corporate offices",
        why: "Staff headshots, office photos and event coverage are needed whenever people join or the company hosts something.",
      },
    ],
    whereToFind: [
      {
        place: "Food delivery apps such as Uber Eats, Deliveroo, Swiggy or Zomato",
        how: "Browse restaurants in your area and note the ones with high ratings but poor or missing dish photos.",
      },
      {
        place: "Booking.com and Airbnb listings",
        how: "Search your city and look for properties with dark, distorted phone photos despite strong guest reviews.",
      },
      {
        place: "Property portals",
        how: "Agents using phone shots on higher-priced homes are your prospects, and each listing names the agency behind it.",
      },
      {
        place: "Amazon, Etsy and Shopify stores",
        how: "Small brands whose product photos change background and lighting from one listing to the next need a consistent set.",
      },
      {
        place: "LinkedIn company pages",
        how: "Look for team pages full of mismatched selfies or empty profile pictures, then offer a headshot day at their office.",
      },
      {
        place: "Event venues and conference centres",
        how: "Venues need photos of their spaces to sell bookings, and they can recommend you to the companies holding events there.",
      },
    ],
    needSignals: [
      {
        signal: "Dim phone photos on a menu or booking listing",
        check: "Open their listing on a delivery app or booking site and look at the first three images a customer sees.",
      },
      {
        signal: "Stock photos on the About or Team page",
        check: "Run an image through Google reverse image search; if it shows up on unrelated sites, it is stock.",
      },
      {
        signal: "A refurbishment, new menu or new collection",
        check: "Check their social posts or news page for launches in the last two months.",
      },
      {
        signal: "Product photos with mismatched backgrounds",
        check: "Scroll their online shop and see whether the product images share the same lighting and background.",
      },
      {
        signal: "A staff page missing faces",
        check: "Compare their team page with their staff's LinkedIn profiles for missing or mismatched headshots.",
      },
    ],
    weekPlan: [
      "Monday: choose one area of commercial work, such as food or property, and pick your twelve best images for it.",
      "Tuesday: write a simple package with a fixed number of edited photos, a turnaround time and clear usage terms.",
      "Wednesday: browse delivery apps or booking sites and list twenty local businesses with weak photos and strong reviews.",
      "Thursday: visit or message five of them with a side-by-side example of the improvement you could make.",
      "Friday: contact two estate agents and two marketing agencies, offering to be their photographer for short-notice bookings.",
    ],
    pricingNote:
      "Commercial photography is commonly priced per shoot, per half or full day, or per edited image, with usage rights either priced separately or included for a stated purpose. The price usually depends on location and travel, styling and props, the number of final images, the level of retouching, and how widely and for how long the business may use the photos.",
    mistakes: [
      "Leaving usage rights unstated, so photos shot for a website end up on billboards with no extra fee.",
      "Showing weddings and portraits to a business that is looking for product or property work.",
      "Delivering hundreds of unedited files instead of a smaller set of finished images.",
      "Forgetting to plan the repeat work, such as seasonal menus or new stock, when agreeing the first shoot.",
    ],
    faq: [
      {
        q: "How do I price usage rights as a photographer?",
        a: "Start by asking where the photos will appear and for how long: a website and social media is a smaller use than print adverts or packaging. Many photographers include a standard licence, such as online use for the client's own business, and charge more for broader or exclusive use. Write the terms into the quote so nobody is surprised later.",
      },
      {
        q: "Do I need a studio for product photography?",
        a: "Not at first. Many photographers shoot small products at home with a table, a backdrop and two or three lights, then rent a studio for larger items or bigger sets. What clients notice is consistency across their whole catalogue. A setup you can repeat exactly every month matters more than an expensive space.",
      },
      {
        q: "How can I find businesses that need better photos?",
        a: "Look where they sell: delivery apps, booking sites, property portals and online shops all show their current photos beside their competitors'. Choose businesses with good reviews and weak images, since they have customers and a reason to improve. DealInSec can list businesses like these in a city from Google Maps and write an opening message that you review and send, but judging the photos is up to you.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "bookkeepers",
    plural: "Bookkeepers",
    service: "bookkeeping",
    metaTitle: "How to Get Bookkeeping Clients: A Practical Guide",
    metaDescription:
      "How to get bookkeeping clients: accountants with overflow work, growing small businesses, software partner directories, and signs the books need help.",
    h1: "How to Get Bookkeeping Clients",
    intro:
      "Bookkeeping is one of the most loyal services a small business buys. Once someone trusts you with their books, they rarely switch, so each client can stay for years. The hard part is the first conversation, because owners seldom look for a bookkeeper until the books are already a mess, usually just before a tax deadline. Two routes work well. The first is accountants and tax practices, who often have more bookkeeping than they want and pass it on. The second is growing businesses showing strain: hiring, opening a second site, or advertising for an accounts assistant. Specialise in one accounting package and one or two industries, such as construction or hospitality, so you can talk about their particular headaches, like job costing or daily takings.",
    bestClients: [
      {
        type: "Accountants and tax practices",
        why: "Many prefer to focus on tax and advice and outsource monthly bookkeeping, which can send you a steady flow of clients.",
      },
      {
        type: "Trades and construction businesses",
        why: "Job costing, subcontractor payments and piles of materials receipts are complicated, and the owner is on site rather than at a desk.",
      },
      {
        type: "Restaurants and cafés",
        why: "Daily takings, supplier invoices, staff costs and tips create a heavy weekly stream of transactions.",
      },
      {
        type: "Landlords with several properties",
        why: "Rent, repairs and expenses across many units have to be tracked carefully for tax, every month.",
      },
      {
        type: "Growing online shops",
        why: "Sales across several platforms, refunds and payment fees make reconciliation hard without a regular routine.",
      },
    ],
    whereToFind: [
      {
        place: "Xero, QuickBooks and Zoho Books partner directories",
        how: "Each lists certified advisors or partners that businesses can search, so earning the certification puts your name where owners already look.",
      },
      {
        place: "Small accounting practices on Google Maps",
        how: "Contact local practices and offer to handle bookkeeping overflow, either under their supervision or for their clients directly.",
      },
      {
        place: "Job boards",
        how: "A business advertising for a part-time accounts assistant may prefer an outsourced service, so reply offering that alternative.",
      },
      {
        place: "Chamber of commerce and networking groups",
        how: "Owners there talk openly about admin pain, and a bookkeeper who explains things simply is remembered.",
      },
      {
        place: "Industry associations",
        how: "Trade groups for builders, restaurants or landlords run newsletters and events where a specialist bookkeeper can offer a short talk.",
      },
      {
        place: "Public company registers",
        how: "Registers such as Companies House in the UK list newly formed businesses, which need their books set up properly from the start.",
      },
    ],
    needSignals: [
      {
        signal: "A vacancy for an accounts assistant or bookkeeper",
        check: "Search the business name on job boards and LinkedIn Jobs.",
      },
      {
        signal: "Hiring or opening a new location",
        check: "Check their website news and social posts; growth brings payroll and many more transactions.",
      },
      {
        signal: "Late or overdue accounts on a public register",
        check: "Where filings are public, as at Companies House, look at the filing history for late or overdue accounts.",
      },
      {
        signal: "Owners posting about deadline stress",
        check: "Read local business groups and LinkedIn in the weeks before tax deadlines for owners asking for help.",
      },
      {
        signal: "A move from spreadsheets to cloud accounting",
        check: "Look for posts or job ads mentioning a switch to Xero, QuickBooks or Zoho Books, which often needs setup and clean-up help.",
      },
    ],
    weekPlan: [
      "Monday: pick the accounting software you know best and start or finish its partner or advisor certification.",
      "Tuesday: choose one or two industries and write a one-page list of the bookkeeping problems they commonly face.",
      "Wednesday: list fifteen small accounting practices nearby and find out who does their bookkeeping.",
      "Thursday: call or email five of them offering to take overflow bookkeeping, with a clear monthly process.",
      "Friday: search job boards for businesses hiring an accounts assistant and offer three of them an outsourced alternative.",
    ],
    pricingNote:
      "Bookkeeping is commonly priced as a fixed monthly fee based on transaction volume, the number of bank accounts, and whether payroll, sales tax returns or management reports are included. Some bookkeepers charge hourly for catch-up work on months of messy records, then move the client onto a monthly fee once the books are current.",
    mistakes: [
      "Overlooking accountants, who are often the most reliable source of new bookkeeping work.",
      "Taking on catch-up work at the monthly price, then spending weeks untangling past records for free.",
      "Saying you work with any business, so a builder cannot tell that you understand job costing.",
      "Not setting a monthly deadline for receipts and statements, which pushes all your work to the last minute.",
    ],
    faq: [
      {
        q: "Do I need a qualification to offer bookkeeping?",
        a: "Requirements vary by country, and some places regulate services such as payroll or tax filing more closely than basic bookkeeping. Many clients and accountants look for a recognised bookkeeping certificate plus software certifications. Check the rules where you and your clients are based, consider professional indemnity insurance, and be clear about what you do not do, such as tax advice.",
      },
      {
        q: "How do I get referrals from accountants?",
        a: "Make their lives easier. Show that you deliver clean, reconciled books on time each month, in the software they use, and that you will never give tax advice to their clients. Start by offering to handle one or two overflow clients. Once they trust your work, accountants often refer more, because tidy books save them hours at year end.",
      },
      {
        q: "Can I find bookkeeping clients outside my city?",
        a: "Yes. Cloud software has made remote bookkeeping normal, and many clients never meet their bookkeeper in person. Choose a region whose tax rules you understand. DealInSec can research small businesses in a region you choose, check each company's own website, and draft a first message that you edit and send yourself. Signs like an accounts assistant vacancy are still worth checking by hand.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "virtual-assistants",
    plural: "Virtual assistants",
    service: "virtual assistance",
    metaTitle: "How to Get Clients as a Virtual Assistant",
    metaDescription:
      "How virtual assistants find steady clients: busy consultants, estate agents, founders and online shops, where they ask for help, and signs someone needs a VA.",
    h1: "How to Get Clients as a Virtual Assistant",
    intro:
      "Virtual assistance is bought by people drowning in admin who have finally admitted it. They rarely search for a virtual assistant. Instead they complain about email, missed follow-ups, calendar chaos or slow replies to customers. The best clients are owners whose time is expensive, such as consultants, estate agents, founders and small agency owners, because every hour you save them is worth more than it costs. A specialised offer gets hired faster than a general one: inbox and calendar management for consultants, listing admin for estate agents, customer support for online shops. Trust is the main barrier, since you will touch their email and accounts, so explain your process, how you handle logins through a password manager, and how they can see what you did each day.",
    bestClients: [
      {
        type: "Independent consultants",
        why: "They sell their time, so scheduling, invoice reminders and follow-ups eat directly into the hours they can bill.",
      },
      {
        type: "Estate agents",
        why: "Listing uploads, viewing schedules and buyer follow-ups pile up, and agents would rather be out meeting clients.",
      },
      {
        type: "Founders of small agencies and startups",
        why: "They juggle too many roles and often hire a VA well before they can justify a full-time operations person.",
      },
      {
        type: "Online shops",
        why: "Order queries, returns, product uploads and supplier emails are repetitive and easy to hand over with clear instructions.",
      },
      {
        type: "Therapy and medical practices",
        why: "Appointment booking, reminders and patient emails take up staff time, though privacy rules must be followed carefully.",
      },
    ],
    whereToFind: [
      {
        place: "LinkedIn posts about being overwhelmed",
        how: "Search phrases like 'drowning in email' or 'need an assistant' in posts, and leave a genuinely helpful reply before you send any message.",
      },
      {
        place: "Coworking spaces and business networking groups",
        how: "Members often need a few hours of help a week and prefer someone a person they know can vouch for.",
      },
      {
        place: "Facebook groups for small business owners",
        how: "Answer admin and tools questions well, and people remember the helpful VA when they are finally ready to hire.",
      },
      {
        place: "Estate agent listings on property portals",
        how: "Agents with many listings and slow-to-update pages are strong candidates for listing admin support.",
      },
      {
        place: "Job boards for part-time admin roles",
        how: "A business hiring a part-time office assistant may be open to a remote, flexible arrangement instead of an employee.",
      },
      {
        place: "Former employers and colleagues",
        how: "People who have already seen you work trust you, which removes the biggest hurdle in selling this service.",
      },
    ],
    needSignals: [
      {
        signal: "Unanswered questions on posts and reviews",
        check: "Look at their recent social posts and Google reviews for questions or complaints that nobody has answered.",
      },
      {
        signal: "Booking that relies on back-and-forth email",
        check: "Check whether their site offers an online scheduler or simply asks people to email to arrange a time.",
      },
      {
        signal: "A vacancy for an office assistant or administrator",
        check: "Search job boards and their website's careers page for the business name.",
      },
      {
        signal: "Founder posts about long hours and admin",
        check: "Read their recent LinkedIn posts for complaints about inbox overload or scheduling.",
      },
      {
        signal: "Past dates still showing on their website",
        check: "Check events, listings or availability pages for dates that have already gone by.",
      },
    ],
    weekPlan: [
      "Monday: choose one type of client and write down the five admin tasks they would most like to hand over.",
      "Tuesday: write a one-page offer describing those tasks, your working hours, and how you report what you did.",
      "Wednesday: list twenty owners of that type with visible signs of admin overload, such as unanswered reviews.",
      "Thursday: message five former colleagues or contacts, telling them what you now offer and who it is for.",
      "Friday: send five tailored messages to owners on your list, each naming one task you could take off their plate.",
    ],
    pricingNote:
      "Virtual assistants are commonly paid hourly or through a monthly package covering a set number of hours, sometimes with a higher rate for specialised work such as bookkeeping support or customer service platforms. The rate usually reflects the skills involved, the time zone and response hours expected, and whether you work alone or through an agency.",
    mistakes: [
      "Listing forty skills instead of one clear offer for one type of client.",
      "Asking clients to send passwords by email instead of using a password manager or delegated access.",
      "Not logging time and tasks, so the client cannot see what each hour bought.",
      "Agreeing to be available at all hours without setting working hours and response times.",
    ],
    faq: [
      {
        q: "What tasks can a new virtual assistant offer?",
        a: "Start with tasks you have done before: inbox sorting, calendar management, travel booking, data entry, customer replies, social media scheduling or simple bookkeeping support. Clients trust experience more than courses. Group three to five tasks into a package for one type of client, such as admin for estate agents, so it is easy to understand and buy.",
      },
      {
        q: "How do I build trust with a client I have never met?",
        a: "Be clear and visible. Agree working hours, work inside the client's own tools, share a short daily or weekly log of what you did, and use delegated access or a password manager rather than asking for passwords. Begin with a small, paid starter period of a week or two. Reliability in the first month is what turns a small job into a long arrangement.",
      },
      {
        q: "Where do people looking for a virtual assistant usually start?",
        a: "Most ask people they know first, then post in business groups or browse freelance platforms. That makes your network and local groups more important than any listing. Tell former colleagues exactly what you offer. You can also look for owners showing admin strain, such as unanswered reviews or email-only booking, and offer help with that one task.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "translators",
    plural: "Translators",
    service: "translation",
    metaTitle: "How to Get Clients as a Translator",
    metaDescription:
      "How translators find direct and agency clients: exporters, online sellers shipping abroad, legal work, ProZ and associations, and signs a business needs one.",
    h1: "How to Get Clients as a Translator",
    intro:
      "Translation clients come in two kinds, and most translators need both. Translation agencies supply volume and handle the selling, though they keep part of the fee. Direct clients, such as exporters, law firms, manufacturers and online sellers, usually pay better and stay longer, but you have to find them yourself. The common thread is specialisation: a translator who knows legal, medical, technical or marketing language in one language pair is far easier to hire than one who translates anything. Direct clients often reveal their need in public, by listing overseas offices, selling into new countries, or running a website in one language for customers who speak another. Approach them with an observation about their own material, and state your language pair, field and any certification for official documents.",
    bestClients: [
      {
        type: "Exporters and manufacturers",
        why: "Manuals, safety sheets, contracts and catalogues need translating for every new market, and each product update repeats the job.",
      },
      {
        type: "Law firms and immigration advisers",
        why: "Contracts, court papers and personal certificates often need accurate or certified translation, usually against a deadline.",
      },
      {
        type: "E-commerce sellers shipping abroad",
        why: "Product listings, customer service replies and returns policies must be localised for each marketplace they enter.",
      },
      {
        type: "Software and app companies",
        why: "Interface text, help articles and release notes need updating in every supported language whenever the product changes.",
      },
      {
        type: "Translation agencies",
        why: "They provide regular volume in your pair and field, especially to translators who never miss a deadline.",
      },
    ],
    whereToFind: [
      {
        place: "ProZ.com",
        how: "Build a full profile with your language pairs and specialism, then use its directory and job posts to reach agencies and some direct clients.",
      },
      {
        place: "Professional translator associations",
        how: "Bodies such as the ATA in the United States and the CIOL and ITI in the UK run directories that clients search when they want a vetted translator.",
      },
      {
        place: "Export promotion agencies and chambers of commerce",
        how: "Many publish lists of companies selling abroad, sorted by sector, which gives you a ready list of direct prospects.",
      },
      {
        place: "International marketplace stores",
        how: "Sellers listing on Amazon or Etsy in a second country with machine-translated descriptions are clear prospects.",
      },
      {
        place: "LinkedIn company pages",
        how: "Companies that list offices or distributors in several countries often need contracts, training and marketing material in those languages.",
      },
      {
        place: "International trade fair exhibitor lists",
        how: "Foreign exhibitors need brochures, signage and web pages in the host country's language before the fair opens.",
      },
    ],
    needSignals: [
      {
        signal: "An international business with a one-language website",
        check: "Check the contact page for overseas offices or distributors while the site itself offers only one language.",
      },
      {
        signal: "Obvious machine translation on product pages",
        check: "Read a translated page in your target language and note awkward phrasing or wrong technical terms.",
      },
      {
        signal: "A new overseas office, distributor or market launch",
        check: "Read their news page and LinkedIn updates for announcements about entering a new country.",
      },
      {
        signal: "Job ads asking for a second language",
        check: "Search their careers page; staff hired for language skills often end up translating instead of doing their actual job.",
      },
      {
        signal: "Foreign customers complaining about instructions",
        check: "Read reviews on international marketplaces for comments about confusing instructions, labels or packaging.",
      },
    ],
    weekPlan: [
      "Monday: define your offer in one line: language pair, specialist field and the documents you handle best.",
      "Tuesday: complete your ProZ profile and your entry in your national translator association's directory.",
      "Wednesday: list twenty exporters or online sellers whose material in your target language is missing or machine-translated.",
      "Thursday: send five of them a short note with one corrected sentence from their own page and a polite offer.",
      "Friday: apply to three translation agencies that work in your field, with a short sample in that field.",
    ],
    pricingNote:
      "Translation is commonly priced per source word, sometimes per page, or per hour for editing and review, often with a minimum fee for short jobs. Rates usually depend on the language pair, how specialised the text is, the deadline, whether certification is required, and whether repeated text from a translation memory is charged at a lower rate.",
    mistakes: [
      "Translating into a language that is not your native or strongest one.",
      "Calling yourself a general translator instead of naming your field and language pair.",
      "Relying only on agencies, so you never build direct clients who pay better and stay longer.",
      "Pointing out a company's poor translation in a way that insults whoever wrote it.",
    ],
    faq: [
      {
        q: "Do I need certification to get translation clients?",
        a: "For many jobs, no: clients want proof that you know the field and both languages. For official documents like birth certificates or court papers, certification or sworn status is often required, and the rules depend on the country receiving the document. Membership of a professional association also helps direct clients trust you, so check what authorities in your target country accept.",
      },
      {
        q: "Will machine translation reduce the work available?",
        a: "It has changed the work. Many clients now use machine translation for low-stakes text, and some ask translators to post-edit its output. Careful human translation is still needed for legal, medical, technical and marketing content, where mistakes are costly or tone matters. Specialising in those areas, and being honest about when machine output is good enough, keeps you useful.",
      },
      {
        q: "How do I find exporters that need translation?",
        a: "Start with export directories, chambers of commerce and trade fair exhibitor lists, then check each company's website for the languages it offers. DealInSec's Client Radar can research companies in a sector and country you choose, check each company's own site and show its findings with sources, then prepare a first message that you check and send. Judging their existing translations is your part.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "ppc-specialists",
    plural: "PPC specialists",
    service: "paid ads management",
    metaTitle: "How to Get Clients as a PPC Specialist",
    metaDescription:
      "How PPC specialists find ad clients: businesses already spending on Google and Meta, where to see their ads, and the signs an ad account is wasting money.",
    h1: "How to Get Clients as a PPC Specialist",
    intro:
      "PPC clients are easier to find than most, because their ads are public. Any business running Google or Meta ads can be looked up in the Google Ads Transparency Center and the Meta Ad Library, along with how many ads it runs and roughly how long they have been live. The best prospects are already spending and getting mixed results: ads that send people to a generic homepage, the same creative running for months, or competitors bidding on their brand name. Businesses selling high-value services, such as clinics, law firms, home improvement and education, are especially good, because one extra customer covers a lot of management. Approach with one specific observation about their ads, never a promised result, and explain how you would measure leads or sales rather than clicks.",
    bestClients: [
      {
        type: "Home improvement and trades businesses",
        why: "Each job is worth a lot, so they keep investing in search ads for as long as the enquiries keep coming.",
      },
      {
        type: "Private clinics and dental practices",
        why: "Patients search for treatments locally, and practices compete hard for those few searches in their area.",
      },
      {
        type: "Law firms",
        why: "Clicks for legal services can be expensive, so careful management makes a visible difference to what each enquiry costs.",
      },
      {
        type: "E-commerce brands",
        why: "Shopping and social campaigns drive much of their revenue, and product feeds need constant attention.",
      },
      {
        type: "Education and training providers",
        why: "Enrolment periods create seasonal campaigns that come back every year.",
      },
    ],
    whereToFind: [
      {
        place: "Google Ads Transparency Center",
        how: "Search a business name or domain to see whether it runs search, display or video ads, and in which regions.",
      },
      {
        place: "Meta Ad Library",
        how: "Search a category, open advertisers with many active ads, and note how long each creative has run and where it sends people.",
      },
      {
        place: "Google results for local service searches",
        how: "Search terms like 'emergency plumber' or 'dental implants' plus a city, and note which advertisers send that traffic to weak pages.",
      },
      {
        place: "Web design agencies on Clutch",
        how: "Agencies often build sites for clients who also want ads managed, and many would rather refer or subcontract that work than learn it.",
      },
      {
        place: "LinkedIn marketing managers",
        how: "Search for marketing managers at companies in high-value service industries and engage with their posts before reaching out.",
      },
      {
        place: "BuiltWith",
        how: "Check whether a site carries the Google Ads tag or Meta pixel; a business running ads without tracking needs help measuring anything.",
      },
    ],
    needSignals: [
      {
        signal: "Ads that land on a generic homepage",
        check: "Click their ad and see whether the page matches the search term or the offer in the ad.",
      },
      {
        signal: "The same Meta creative running for many months",
        check: "In the Meta Ad Library, look at the start dates on their active ads.",
      },
      {
        signal: "Competitors bidding on their brand name",
        check: "Search their brand name and see whose ads appear above their own listing.",
      },
      {
        signal: "No conversion tracking on the site",
        check: "Use BuiltWith or a tag-checking browser extension to look for the Google Ads tag, Meta pixel or analytics.",
      },
      {
        signal: "Landing pages that are slow or broken on mobile",
        check: "Open the ad's landing page on your phone and time how long it takes, then try the form.",
      },
    ],
    weekPlan: [
      "Monday: choose one high-value service industry and search its main terms in two or three cities.",
      "Tuesday: record fifteen advertisers whose ads lead to unmatched pages, confirming in the Google Ads Transparency Center that they advertise.",
      "Wednesday: look each one up in the Meta Ad Library and BuiltWith, noting tracking tags and the age of their creatives.",
      "Thursday: write a short, specific note to five of them about one issue you found, without promising any result.",
      "Friday: have DealInSec research ten more businesses in that industry with dated sources and draft first messages, then check their ads yourself and edit each draft before you send it.",
    ],
    pricingNote:
      "PPC management is commonly priced as a monthly fee, either flat or tied to ad spend, sometimes with a one-off setup or audit fee. The fee usually depends on the number of platforms and campaigns, how much landing page and tracking work is needed, the depth of reporting, and how often the account must be adjusted. The ad spend itself is paid by the client directly to the platform.",
    mistakes: [
      "Promising a return on ad spend before seeing the account, the tracking or the client's margins.",
      "Reporting clicks and impressions when the client only cares about calls, bookings or sales.",
      "Ignoring the landing page, which often matters as much as the ads pointing to it.",
      "Taking on clients whose budget is too small to test anything meaningful.",
    ],
    faq: [
      {
        q: "How can I see a business's ads before contacting them?",
        a: "The Google Ads Transparency Center shows the ads a verified advertiser runs on Google, and the Meta Ad Library shows active ads on Facebook and Instagram with their start dates. Together they tell you whether a business advertises, roughly what, and where people are sent. Neither shows spend or results, so do not guess at those in your message.",
      },
      {
        q: "Should I charge a percentage of ad spend?",
        a: "Some clients like it because the fee scales with the account, but it can look as though you gain when they spend more. A flat monthly fee, reviewed when the work changes, is often easier to trust. Many specialists use a minimum fee with tiers by spend. Whatever you choose, state what is included and that ad spend is billed separately.",
      },
      {
        q: "Do I need Google Ads certification?",
        a: "It is free through Google's Skillshop and shows you know the basics, so it is worth having, and some clients ask about Google Partner status. But clients hire for results and clear thinking, not badges. A short case study showing what you changed in an account and what happened to leads or sales will persuade more than a row of certificates.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "email-marketers",
    plural: "Email marketers",
    service: "email marketing",
    metaTitle: "How to Get Clients as an Email Marketer",
    metaDescription:
      "How email marketers find clients: online shops, software firms and course businesses with lists they underuse, and public signs their emails need work.",
    h1: "How to Get Clients as an Email Marketer",
    intro:
      "Email marketing clients usually already have the hard part, a list of customers or subscribers, and are doing very little with it. An online shop sends one discount email a month. A software company has a welcome message and nothing after it. A training business never follows up with people who downloaded its guide. You can see much of this from outside simply by signing up and watching what arrives, which makes outreach unusually concrete: you can describe their actual welcome sequence and what is missing from it. The best clients sell something people buy repeatedly, such as e-commerce, subscriptions, software and courses, so automated flows keep earning after they are built. Offer to build or fix one flow first, such as abandoned cart or onboarding, then grow into a campaign retainer.",
    bestClients: [
      {
        type: "E-commerce brands",
        why: "Abandoned cart, browse and post-purchase flows affect sales directly, and campaigns go out every week.",
      },
      {
        type: "Software companies with self-serve sign-ups",
        why: "Onboarding and re-engagement emails decide whether new users ever become paying customers.",
      },
      {
        type: "Online course and membership businesses",
        why: "Launches, nurture sequences and member updates all run on email, and they relaunch often.",
      },
      {
        type: "Restaurants, hotels and venues with guest lists",
        why: "Seasonal menus, events and offers sent to past guests can fill quiet nights.",
      },
      {
        type: "B2B service firms with a dormant newsletter",
        why: "They collect contacts at events and through their website but rarely send anything useful afterwards.",
      },
    ],
    whereToFind: [
      {
        place: "Your own inbox",
        how: "Sign up to the lists of businesses in one niche and record what each sends over two weeks.",
      },
      {
        place: "BuiltWith",
        how: "Look up sites using Klaviyo, Mailchimp, Brevo or similar tools to find businesses that already have a list and a platform.",
      },
      {
        place: "Klaviyo and Mailchimp partner directories",
        how: "Both list agencies and experts; joining their programmes puts you where their own customers look for help.",
      },
      {
        place: "Meta Ad Library",
        how: "Brands paying for ads that collect sign-ups need emails that turn those sign-ups into sales, so check what follows after you join.",
      },
      {
        place: "LinkedIn heads of e-commerce and retention",
        how: "Search for those titles at brands in your niche and comment usefully on what they post about customer retention.",
      },
      {
        place: "Online communities for store owners",
        how: "Shopify and e-commerce forums are full of questions about email that you can answer properly, in public.",
      },
    ],
    needSignals: [
      {
        signal: "No welcome email, or only one",
        check: "Subscribe to their newsletter and wait a week to see what arrives.",
      },
      {
        signal: "No abandoned cart reminder",
        check: "Add a product to the cart while signed in with your email, leave, and see whether a reminder follows.",
      },
      {
        signal: "A sign-up box with no reason to join",
        check: "Look at their sign-up form; a box that only says subscribe usually means nobody owns email there.",
      },
      {
        signal: "Irregular sending",
        check: "If they publish a campaign archive, as many Mailchimp users do, check the dates of past campaigns.",
      },
      {
        signal: "Emails landing in spam or breaking on mobile",
        check: "See which folder their emails reach in your inbox and open one on your phone.",
      },
    ],
    weekPlan: [
      "Monday: choose one niche, such as skincare shops or B2B software, and sign up to fifteen of their lists.",
      "Tuesday: use BuiltWith to note which email platform each one uses.",
      "Wednesday: map what each has sent so far, and run a cart or onboarding test wherever you can.",
      "Thursday: write a sample three-email welcome sequence for one of them to use in your outreach.",
      "Friday: send five businesses a short note describing what their sign-up currently sends and the one email you would add first.",
    ],
    pricingNote:
      "Email marketing is commonly priced per project for building flows, such as a welcome or abandoned cart sequence, and as a monthly retainer for campaigns, list management and reporting. The price usually depends on the number of emails and segments, how much copywriting and design is involved, platform setup or migration, and whether testing and monthly reports are included.",
    mistakes: [
      "Pitching weekly newsletters before fixing the automated flows that work around the clock.",
      "Ignoring deliverability basics like domain authentication, so good emails end up in spam.",
      "Sending a generic portfolio instead of describing what the prospect's own sign-up sends today.",
      "Reporting open rates as the main result, even though privacy features in some mail apps make opens unreliable.",
    ],
    faq: [
      {
        q: "Which email platform should I learn first?",
        a: "Learn the one your target clients use. Online shops often run Klaviyo or Mailchimp, software companies may use Customer.io or HubSpot, and many small businesses use Brevo or Mailchimp. BuiltWith shows which platform a given site uses. Knowing one platform deeply, including its flows and segmentation, is more useful than knowing many superficially.",
      },
      {
        q: "Do I need to write the copy and design the emails too?",
        a: "Many clients expect a complete service: strategy, copy, design and setup. If one of those is a weak spot, partner with a designer or copywriter you trust. Some email marketers focus on strategy and technical setup and leave copy to the client's team. Either way, state in each proposal who writes, designs, approves and schedules every email.",
      },
      {
        q: "How can I find businesses that need email help?",
        a: "Sign up to the lists of businesses in your niche and watch what arrives. Missing welcome emails and absent cart reminders are clear, specific openings. DealInSec can research companies that match a profile you describe, check their websites and show sources, then write a first message for you to edit and send yourself. Your own sign-up test remains the most convincing detail to include.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "branding-agencies",
    plural: "Branding agencies",
    service: "branding",
    metaTitle: "How to Get Clients for a Branding Agency",
    metaDescription:
      "How branding agencies win clients: businesses after funding, mergers, new markets or new leaders, where to find them, and the public signs a rebrand is due.",
    h1: "How to Get Clients for a Branding Agency",
    intro:
      "Branding projects are bought at turning points. A company raises money, merges with another, enters a new market, changes its name, or simply outgrows the logo a founder made years ago. Outside those moments, few businesses think about branding at all, so timing matters more than volume. Agencies that win consistently watch for change: funding news, leadership hires, new locations, product launches and mergers. They also specialise, because a founder in healthcare or hospitality wants to see brands built for businesses like theirs. Projects are large and decisions involve several people, so expect a longer sales process with a proposal, a presentation and sometimes a paid discovery phase. Case studies that explain the business problem, not just the new logo, do most of the persuading.",
    bestClients: [
      {
        type: "Companies that recently raised funding",
        why: "They are hiring, launching and pitching investors, and an amateur brand starts to hold them back.",
      },
      {
        type: "Businesses after a merger or acquisition",
        why: "Two brands have to become one, or a new owner wants to reposition what they bought.",
      },
      {
        type: "Family businesses passing to a new generation",
        why: "New leaders often want to modernise the brand while keeping its history and its loyal customers.",
      },
      {
        type: "Hospitality groups opening new sites",
        why: "Each new restaurant or hotel needs a name, identity, signage and menus, and groups open sites repeatedly.",
      },
      {
        type: "Professional services firms",
        why: "Law, accounting and consulting firms rebrand when partners change or when they move towards larger clients.",
      },
    ],
    whereToFind: [
      {
        place: "Crunchbase and business press funding news",
        how: "Track companies that raised money in the last quarter and compare how their brand looks against the size of their ambitions.",
      },
      {
        place: "Trade press merger and acquisition news",
        how: "Deals reported in sector publications point to brands that are about to be combined or repositioned.",
      },
      {
        place: "LinkedIn announcements of new marketing leaders",
        how: "A new head of marketing often reviews the brand within the first months, so note who has just started.",
      },
      {
        place: "Local business news about openings",
        how: "New restaurants, clinics and shops announced in local news need a brand well before the doors open.",
      },
      {
        place: "Clutch and Dribbble profiles",
        how: "Buyers compare agencies by the businesses they have helped, so publish full case studies there, not just logo sheets.",
      },
      {
        place: "Sector conferences",
        how: "Speaking or exhibiting at a conference in your chosen sector puts you in the room with the founders who make branding decisions.",
      },
    ],
    needSignals: [
      {
        signal: "A logo that falls apart at small sizes",
        check: "Look at their favicon, app icon and social avatar; a mark that breaks when small or in one colour needs work.",
      },
      {
        signal: "A brand that looks different everywhere",
        check: "Compare their website, LinkedIn page and Google Maps photos for consistent colours, type and tone.",
      },
      {
        signal: "A funding round, merger or market launch",
        check: "Search their name in business news and scan their LinkedIn page for the last six months.",
      },
      {
        signal: "A newly arrived marketing leader",
        check: "Check LinkedIn for a marketing director or CMO who joined in the last six months.",
      },
      {
        signal: "A name or tagline that no longer fits what they sell",
        check: "Read their tagline and About page, then compare them with the services they now list.",
      },
    ],
    weekPlan: [
      "Monday: choose one sector where your work is strongest and rewrite two case studies around the business problem you solved.",
      "Tuesday: list fifteen companies in that sector with recent funding, a merger or a new marketing leader.",
      "Wednesday: for each, write two lines on how their current brand falls short of where the business is heading.",
      "Thursday: send five personal notes to the founder or marketing lead, mentioning the change and offering a short call.",
      "Friday: contact two web development agencies and one PR firm serving the same sector to discuss referrals both ways.",
    ],
    pricingNote:
      "Branding is commonly priced per project, often split into stages such as discovery and strategy, identity design and guidelines, with applications like packaging or signage priced separately. The price usually depends on the depth of research and workshops, how many stakeholders are involved, the number of brand applications, and whether naming or messaging work is included.",
    mistakes: [
      "Showing logos alone, without the business result or the problem the brand had to solve.",
      "Pitching a full rebrand to a company that needs a refresh, or the other way round.",
      "Skipping a paid discovery stage, so strategy is given away for free inside the pitch.",
      "Contacting companies at random instead of at the moments when they are changing.",
    ],
    faq: [
      {
        q: "How long does it take to win a branding project?",
        a: "Often longer than other creative services, because a brand affects the whole company and several people must agree. A typical path is a first conversation, a discovery call, a proposal and a presentation, sometimes followed by a paid discovery stage. Keep in touch with prospects who are not ready yet, since the trigger, such as funding or a new hire, may arrive later.",
      },
      {
        q: "Should a branding agency specialise in one industry?",
        a: "Specialising usually makes winning work easier. A hotel group would rather hire an agency that has branded hotels and understands guest experience, signage and booking sites. You can still accept other projects, but lead your marketing with one or two sectors where your case studies are strongest, and let the rest come through referrals.",
      },
      {
        q: "How can we find companies at the right moment for a rebrand?",
        a: "Watch for change: funding announcements, mergers, new marketing leaders, new locations and product launches. DealInSec's Client Radar can research companies that fit a profile you describe and look for recent, dated reasons to reach out, with sources, then draft a first message for you to review and send. Deciding whether the brand truly needs work stays with you.",
      },
    ],
  },
  // ---------------------------------------------------------------------------------------------------------------
  {
    slug: "it-support",
    plural: "IT support providers",
    service: "IT support and managed services",
    metaTitle: "How to Get IT Support and Managed Services Clients",
    metaDescription:
      "How IT support providers win managed services clients: offices moving or growing, regulated practices, and the public signs a business needs better IT help.",
    h1: "How to Get IT Support Clients",
    intro:
      "Small businesses usually change IT provider after something goes wrong: an outage, a ransomware scare, a failed backup, or a long wait for the old provider to answer. They also look for help at moments of change, such as moving office, opening a second site, hiring quickly or facing a new compliance requirement. A managed services contract is valuable because it renews every month, so one client can matter for years. The strongest local providers specialise in sectors with particular needs, such as dental and medical practices, law firms, accountants or schools, because they understand the software and regulations those offices run on. Trust and response time decide the sale, so being local, reachable and clear about what is covered counts for more than a long list of technologies.",
    bestClients: [
      {
        type: "Dental and medical practices",
        why: "Practice management software, imaging systems and patient data rules make reliable IT and tested backups essential.",
      },
      {
        type: "Law firms",
        why: "Client confidentiality, document management and secure email are central to their work, and downtime costs billable hours.",
      },
      {
        type: "Accounting firms",
        why: "Tax season puts heavy load on their systems and data security, so they need dependable support at fixed busy times.",
      },
      {
        type: "Growing offices without an in-house IT person",
        why: "Someone in the office has become the accidental IT person, and the business has outgrown that arrangement.",
      },
      {
        type: "Schools and training centres",
        why: "Many devices, shared networks and safeguarding rules need regular management and a reliable help desk.",
      },
    ],
    whereToFind: [
      {
        place: "Office moves and new leases",
        how: "Relocations mentioned by local commercial estate agents, or announced by companies on LinkedIn, all need networks, phones and devices set up.",
      },
      {
        place: "Google Maps searches for regulated practices",
        how: "Search dental practices, law firms or accountants in your area and read their websites for the systems and software they mention.",
      },
      {
        place: "Practice manager groups and chambers of commerce",
        how: "Office and practice managers ask peers for IT recommendations at these meetings and in their member newsletters.",
      },
      {
        place: "Public posts about outages",
        how: "Search X, LinkedIn and local business groups for businesses complaining that their email or systems are down.",
      },
      {
        place: "Microsoft and sector software partner directories",
        how: "Vendors list approved partners, and becoming certified in a dental or legal software package can bring referrals from that vendor.",
      },
      {
        place: "Job boards",
        how: "A business advertising for an IT support technician may prefer an outsourced service to making its first IT hire.",
      },
    ],
    needSignals: [
      {
        signal: "An office move or new location announced",
        check: "Check their LinkedIn page and website news for a new address or opening date.",
      },
      {
        signal: "Public complaints about outages or email problems",
        check: "Search their name with words like 'down' or 'email' on social media and in local groups.",
      },
      {
        signal: "An expired website certificate",
        check: "Open their website and look at the padlock and certificate date; it often means nobody is watching their systems.",
      },
      {
        signal: "Email without SPF or DMARC records",
        check: "Use a free public DNS lookup such as MXToolbox to check their domain's email security records.",
      },
      {
        signal: "A vacancy for an IT technician or administrator",
        check: "Search job boards and their careers page for IT roles.",
      },
    ],
    weekPlan: [
      "Monday: choose one sector, such as dental practices, and list the software and compliance needs they share.",
      "Tuesday: build a short checklist of public checks, including SPF, DMARC and the website certificate, to review a prospect in minutes.",
      "Wednesday: list twenty practices in that sector nearby and run the checklist on each.",
      "Thursday: send five of them a short, polite note with one finding and an offer of a free review on site.",
      "Friday: call two commercial estate agents and ask whether they would introduce tenants who are moving offices.",
    ],
    pricingNote:
      "IT support is commonly sold as a monthly managed services contract priced per user or per device, with project work such as office moves, migrations and new hardware quoted separately. Some providers also offer pay-as-you-go hourly support or prepaid blocks of hours. The price usually depends on response times, hours covered, the security and backup services included, and on-site visits.",
    mistakes: [
      "Leading with technical jargon when the office manager cares about response times and fewer interruptions.",
      "Selling to every kind of business instead of mastering the software one sector relies on.",
      "Contacting a business right after a public outage in a way that sounds like you are profiting from it.",
      "Leaving the monthly contract's scope vague, so every request becomes a debate about what is covered.",
    ],
    faq: [
      {
        q: "How do I win clients from an existing IT provider?",
        a: "Most businesses switch because of slow responses, repeated problems or a security scare. You cannot cause those, but you can be the provider they remember when one happens. Stay in touch with brief, useful advice, offer a free review of their backups or email security, and make switching look easy, including exactly how you will take over from the old provider.",
      },
      {
        q: "Is per-user or per-device pricing better for managed services?",
        a: "Per-user pricing is simpler when each staff member has a laptop, a phone and cloud accounts, since one price covers them all. Per-device pricing can suit offices with shared machines, such as clinics or schools. Many providers combine a per-user fee with a separate charge for servers or network equipment. What matters most is a clear list of what is included.",
      },
      {
        q: "How can I find local businesses that might need IT support?",
        a: "List businesses in your target sector and area, then run a few quick public checks: email security records, the website certificate, and any job ads for IT staff. DealInSec can show local businesses in your sector from Google Maps for a city you name, research the websites you select, and write an opening note that you read and send. It does not check DNS records, so that part stays with you.",
      },
    ],
  },
];
