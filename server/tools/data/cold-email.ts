/**
 * "Cold email templates for {service}": one page per service, written by hand for that service (see types.ts).
 * Every intro, signal, template, follow-up, mistake and FAQ here belongs to its own page; programmatic-sets.test.ts
 * rejects sentences repeated between pages. No invented statistics, and DealInSec is described only as
 * shared/product-facts.ts allows.
 */
import type { ColdEmailSpec } from "./types";

export const COLD_EMAIL_SPECS: ColdEmailSpec[] = [
  {
    slug: "web-designers",
    plural: "Web designers",
    service: "web design",
    intro:
      "Most businesses already have a website, so a cold email that says 'you need a new one' gets deleted. What gets read is a note about one specific problem the owner can confirm in ten seconds: the menu breaks on a phone, the booking button goes nowhere, the footer still says 2019. Web design is easy to sell by email because the evidence is public and visual. You can point to it, and they can check it before they reply. Keep the first email to one problem, one sentence on why it costs them enquiries, and one question. Leave the redesign pitch for the call. The templates below are built that way, with a follow-up that brings something new instead of a nudge.",
    idealClients: [
      { type: "Dental and physio clinics", why: "Patients compare clinics on their phones, and an awkward booking flow sends them to the next result." },
      { type: "Independent restaurants and cafes", why: "Menus, opening hours and table bookings change often, and an out-of-date site creates confused phone calls." },
      { type: "Local trades such as plumbers, electricians and roofers", why: "Many run on a site a relative built years ago and win most jobs from people searching on a phone." },
      { type: "Boutique hotels and guest houses", why: "Good photos and a clear direct-booking path let them keep more of each booking away from travel sites." },
      { type: "Small law and accounting firms", why: "Clients judge trust from the site before they call, and a tired design reads as a tired firm." },
    ],
    signals: [
      { signal: "The site is hard to use on a phone", check: "Open it on your phone: see whether text needs zooming, buttons sit too close together or the menu covers the page." },
      { signal: "The footer year or the newest news item is years old", check: "Scroll to the bottom of the homepage, then open the news or blog page and note the latest date you can find." },
      { signal: "The main call to action is broken or buried", check: "Tap the 'Book', 'Contact' or 'Get a quote' button and see whether a working form appears within two taps." },
      { signal: "Pages load slowly", check: "Run the homepage through PageSpeed Insights and look at the mobile result and the heaviest images." },
      { signal: "The site doesn't match their newer branding", check: "Compare the logo and colours on their Instagram or shop sign with what the website shows." },
    ],
    templates: [
      {
        name: "The phone check",
        when: "You opened their site on a phone and found one specific, visible problem.",
        subject: "your site on a phone",
        body:
          "Hi {First name},\n\nI opened the {Company} site on my phone this morning and {what you noticed}. On a small screen, the main booking button ends up below a block of text that a lot of visitors won't scroll past.\n\nI design websites for clinics and local services, and this kind of fix is usually small. I took a screenshot of what a phone visitor sees.\n\nWould you like me to send it over?\n\nIf the website isn't something you're working on this year, tell me and I'll stop there.\n\n{Your name}",
      },
      {
        name: "The free homepage sketch",
        when: "Their reviews are strong but the homepage hides what they do.",
        subject: "a quick homepage sketch",
        body:
          "Hi {First name},\n\nI'm a web designer, and I've been looking at {their type of business} sites in {their city}. Your reviews mention {what customers praise}, but the homepage doesn't say what you do until the third scroll.\n\nI sketched a rough version of the top of your homepage with your services, phone number and booking link on the first screen. It's one image, and you can keep it.\n\nShall I send it?\n\nIf now's a bad time, a one-word 'no' is completely fine.\n\n{Your name}",
      },
      {
        name: "The new location",
        when: "They opened a second site or moved, and the website hasn't caught up.",
        subject: "website for {their new location}?",
        body:
          "Hi {First name},\n\nCongratulations on opening {their new location}. I noticed the website still lists only the original address, and the map on the contact page points there too.\n\nI build sites for local businesses with more than one location, and adding a location page with its own hours, map and booking link is a tidy, contained job.\n\nIs anyone already handling the website side of the new site?\n\nIf it's covered, please ignore this, and I hope opening week is busy.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "one more thing on the {Company} site",
      body:
        "Hi {First name},\n\nOne more small thing I spotted after my last email: {a second small issue}. It's a quick fix, whoever ends up doing it.\n\nThat's my last note on this. If you ever want a second pair of eyes on the site, you know where to find me.\n\n{Your name}",
    },
    subjectLines: [
      "your site on a phone",
      "the booking button on {Company}",
      "a quick homepage sketch",
      "website for {their new location}?",
      "your site footer still says 2019",
      "two taps to contact you",
      "question about the {Company} site",
    ],
    mistakes: [
      "Opening with 'your website is outdated'. Owners hear an insult, not a problem. Name the one thing a visitor struggles with instead.",
      "Attaching a full redesign before they've replied. It's hours of unpaid work, and it often misses details only the owner knows, like which service actually brings in the money.",
      "Linking to your portfolio before you've shown you looked at their site. Earn the click by being specific first.",
      "Emailing chains and franchises whose site is run by head office. The local manager can't approve a website project.",
    ],
    faq: [
      {
        q: "Should I send a mock-up in the first email?",
        a: "Usually not as an attachment. Offer it and let them say yes, which keeps your email clear of spam filters that distrust unknown attachments, and tells you who is interested. If you do share one, a single image of the top of the homepage is enough. A whole redesign takes you hours and hands them something they could give to a cheaper designer.",
      },
      {
        q: "How do I find businesses whose websites need work?",
        a: "Pick one type of business in one area, such as physios in Leeds, and open twenty of their sites on your phone. Note the ones with a broken booking flow, tiny text or an ancient footer year. That list, with what you saw on each site, is the start of every email above. It takes an evening and gives you far better openers than a bought list.",
      },
      {
        q: "Is it rude to point out problems with someone's website?",
        a: "It can be if it reads as criticism of their taste. Keep it to function: what a customer sees on a phone, a button that doesn't work, a page that won't load. Those are facts the owner can check and usually wants to know. Avoid words like 'ugly' or 'old-fashioned', and never comment on a design choice they clearly made on purpose.",
      },
    ],
    metaDescription:
      "Cold email templates for web designers: three first emails, a follow-up and subject lines built on what you can see on a site, like a broken phone view.",
  },
  {
    slug: "web-developers",
    plural: "Web developers",
    service: "web development",
    intro:
      "Web development is harder to sell by cold email than design, because the problems stay invisible to most owners until something breaks. A founder rarely knows their WordPress plugins are years behind or that the checkout throws an error on Safari. That gives you an opening, as long as you translate the technical finding into a result they can see: lost orders, a form that silently drops enquiries, a browser warning that the site isn't secure. Lead with one finding, explain what it means in a sentence, and offer to show them. Skip the stack talk and the list of languages you know. Developers who win work this way usually write to businesses that already sell or take bookings online, since that is where a bug has a cost.",
    idealClients: [
      { type: "Online shops on WooCommerce or Shopify", why: "Checkout bugs, slow product pages and app conflicts cost them orders directly, so they budget for fixes." },
      { type: "SaaS startups after a seed round", why: "They often need a contractor to ship features faster than a small team can hire." },
      { type: "Design agencies that don't write code", why: "Many need a dependable developer to build what their designers mock up, and they send repeat work." },
      { type: "Membership sites and online course businesses", why: "Login, payment and content-access plugins break in ways that lock out paying members." },
      { type: "Businesses with custom booking or quote forms", why: "Hand-built forms tend to break quietly after a hosting or plugin update, and enquiries vanish." },
    ],
    signals: [
      { signal: "The browser shows a 'not secure' warning or mixed content", check: "Load the site in Chrome, look at the padlock, then open the console and look for mixed-content warnings." },
      { signal: "The checkout or contact form throws an error", check: "Add an item to the basket, or fill the form, up to the final step without submitting, and watch for errors." },
      { signal: "The CMS or plugins are visibly out of date", check: "View the page source and search for 'ver=' or the generator tag, or run the site through Wappalyzer or BuiltWith." },
      { signal: "Product or service pages are slow on mobile", check: "Run PageSpeed Insights on an inner page, not just the homepage, and note the slowest element." },
      { signal: "They're advertising for a developer", check: "Check their careers page, LinkedIn jobs or startup job boards for a front-end or full-stack role that's been open for weeks." },
    ],
    templates: [
      {
        name: "The bug you found",
        when: "You hit a real error on their site and can describe exactly where it happens.",
        subject: "an error on your checkout page",
        body:
          "Hi {First name},\n\nI was browsing {Company}'s shop, and when I added {the product} to the basket on Safari, the checkout page {what happened}. I didn't place an order, but I'd guess some customers hit the same wall.\n\nI'm a web developer and I fix WooCommerce and Shopify problems like this one. I can write up the steps to reproduce it, so whoever looks after your site can check.\n\nWant me to send those steps?\n\nIf you already know about it, there's no need to reply.\n\n{Your name}",
      },
      {
        name: "The free outside-only tech check",
        when: "Their site looks neglected under the surface and you can explain three issues plainly.",
        subject: "three things from a quick tech check",
        body:
          "Hi {First name},\n\nI build and maintain websites for small online businesses. I ran a quick, outside-only look at {Company}'s site, nothing that touches your server, and found three things worth knowing about, including {the most important finding}.\n\nI've written them up in plain English, with how urgent each one is. It's half a page and yours to keep, whether we ever work together or not.\n\nShould I send it to you or to whoever manages the site?\n\nIf this isn't useful right now, just say and I'll drop it.\n\n{Your name}",
      },
      {
        name: "The funding round and the open role",
        when: "They raised money or launched, and a developer job has been open for a while.",
        subject: "contract dev while you hire?",
        body:
          "Hi {First name},\n\nI saw {Company} announced {their funding or launch} recently. Congratulations. Your careers page lists a senior front-end role, and those often take a while to fill.\n\nI'm a contract developer working in {their stack}, and I usually help teams in that gap: a defined feature or a backlog of fixes, handed over cleanly when the hire starts.\n\nWould a short-term contractor help while you recruit?\n\nIf you'd rather wait for the permanent hire, that makes sense and I won't chase.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "re: the checkout error",
      body:
        "Hi {First name},\n\nA quick addition to my note last week: I checked again today and {what you found on the second check}. I've put the steps below in case they help whoever handles your site.\n\n{the steps}\n\nNo reply needed. I won't email about this again.\n\n{Your name}",
    },
    subjectLines: [
      "an error on your checkout page",
      "{Company} checkout on safari",
      "three things from a quick tech check",
      "contract dev while you hire?",
      "your site's security warning",
      "the contact form on {Company}",
      "plugin updates on your shop",
    ],
    mistakes: [
      "Leading with your stack. 'React, Node, Laravel' means nothing to a shop owner. Lead with the order they might be losing.",
      "Running scans that hammer their server or poke at login pages. Stick to what any visitor can see, or you'll look like an attacker.",
      "Describing a bug vaguely. 'Your site has issues' gets ignored; 'checkout fails on Safari at the delivery step' gets forwarded to the person who can say yes.",
      "Pitching a rebuild when they need a fix. A small paid fix is often how you become someone's developer for years.",
    ],
    faq: [
      {
        q: "Is it okay to test someone's site before emailing them?",
        a: "Browsing as a normal visitor is fine: loading pages, adding to a basket, reading the page source, using public lookup tools. Don't submit forms with fake data, try passwords, or point aggressive security scanners at a site you don't own. Apart from being rude, it can break computer misuse laws in plenty of countries. If a finding needs deeper testing, ask permission first.",
      },
      {
        q: "Who should I email at a small online business?",
        a: "At a shop with fewer than ten people, the founder usually decides on website spend, even if someone else uploads the products. At a funded startup, it's the CTO or head of engineering, and the founder only if there's no technical lead. Check the team page and LinkedIn. Avoid generic info@ addresses for technical findings; they rarely reach someone who understands them.",
      },
      {
        q: "Should I include my GitHub or portfolio link?",
        a: "One link at most, and only to something close to their problem: a shop you fixed, a booking system you built. A GitHub profile means little to a non-technical owner, so save it for the technical lead at a startup. Too many links in a first cold email can also make it look like bulk mail to spam filters.",
      },
    ],
    metaDescription:
      "Cold email templates for web developers: first emails built on a real bug or slow page you found, a free tech-check offer, a follow-up and subject lines.",
  },
  {
    slug: "seo-consultants",
    plural: "SEO consultants",
    service: "SEO",
    intro:
      "SEO is one of the most cold-emailed services there is, and owners have learned to delete anything that promises 'page one rankings'. The emails that still get answered skip the promise and show one finding the owner can confirm with a single search. Type their main service and town into Google: are they on the map, are their pages indexed, does the result show a sensible title? That kind of checkable observation separates you from the bulk senders straight away. Never guarantee positions or traffic. Explain the issue in plain words, say why it matters for the customers they want, and ask whether it's worth a short look. Local businesses and sites that recently moved platform are usually the clearest openings.",
    idealClients: [
      { type: "Local service businesses in competitive towns", why: "Dentists, solicitors and trades depend on the map results when someone searches for their service nearby." },
      { type: "Ecommerce shops with large catalogues", why: "Duplicate product pages, thin category text and messy filters are common, fixable problems." },
      { type: "Companies that just rebuilt or moved their site", why: "Migrations often lose redirects and rankings, and the owner may not connect the drop to the move." },
      { type: "B2B firms with long sales cycles", why: "Their buyers research for weeks, so useful guides that rank can bring enquiries for years." },
      { type: "Multi-location franchises run locally", why: "Each location needs its own page and profile, and they're often missing or duplicated." },
    ],
    signals: [
      { signal: "They don't appear for their own service and town", check: "Search their service plus their town in a private window and note whether they show in the map pack or on page one." },
      { signal: "Page titles are missing, identical or just say 'Home'", check: "Search 'site:' followed by their domain and read the blue titles Google shows for their pages." },
      { signal: "Their Google Business Profile is thin", check: "Look them up on Google Maps: check for missing hours, no photos, the wrong category or reviews with no replies." },
      { signal: "They recently changed platform or domain", check: "Find an older version on the Wayback Machine, then open a few old URLs from it and see whether they now return an error." },
      { signal: "Their blog stopped or never started", check: "Open the blog or resources page and check the date of the latest post." },
    ],
    templates: [
      {
        name: "The search they don't show up in",
        when: "They're missing from the results for their own service in their own town.",
        subject: "you're missing from the map",
        body:
          "Hi {First name},\n\nI searched '{their service} in {their town}' this morning, and {Company} didn't show in the map results or on the first page. Two competitors with fewer reviews than you did.\n\nFrom a quick look, {the likely reason}. That's often fixable without a new website.\n\nI'm an SEO consultant working with local service firms. Would it help if I explained what I saw in a five-minute screen recording?\n\nIf search isn't a priority for you this year, say so and I'll leave you alone.\n\n{Your name}",
      },
      {
        name: "The free three-point audit",
        when: "An online shop has visible structural problems you can explain in a few lines.",
        subject: "three seo notes for {Company}",
        body:
          "Hi {First name},\n\nI do SEO for online shops, and I looked at {Company} from the outside, the way Google sees it. Three things stood out, the biggest being that {the biggest issue}.\n\nI've put the three points in a short note, each with how to check it yourself and roughly how much effort the fix is. There's no pitch inside, and no ranking promises.\n\nShall I send it?\n\nIf you already have someone on SEO, ignore this, and I hope it's going well.\n\n{Your name}",
      },
      {
        name: "After the site move",
        when: "They launched a new website and old page addresses now lead to errors.",
        subject: "old pages after your redesign",
        body:
          "Hi {First name},\n\nThe new {Company} website looks sharp. I noticed some of your old page addresses, like {an old URL}, now go to an error page instead of the matching new page.\n\nAfter a redesign, broken old links are one of the usual reasons search traffic drops, and redirects are a contained fix if they're done soon.\n\nWould a list of the old addresses that now break be useful to your developer?\n\nIf this is already in hand, no reply needed.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "one more search result for {Company}",
      body:
        "Hi {First name},\n\nSince my last email I checked one more thing: {the second finding}. It's separate from the first issue and quicker to fix.\n\nI'm happy to explain both on a short call or by email, whichever you prefer. If the answer is 'not now', that's completely fine and I'll stop here.\n\n{Your name}",
    },
    subjectLines: [
      "'{their service} in {their town}'",
      "you're missing from the map",
      "three seo notes for {Company}",
      "old pages after your redesign",
      "the titles google shows for you",
      "your google business profile",
      "search results in {their town}",
    ],
    mistakes: [
      "Promising rankings or traffic numbers. No one can guarantee positions, owners know it, and the promise marks you as spam.",
      "Sending an automated audit full of red warnings. A long tool report says you did no thinking; one finding, explained, beats it.",
      "Writing to sites that already rank well, just because they have a contact form. Pick businesses with a visible gap.",
      "Using jargon like 'canonicals' and 'crawl budget' in the first email. Describe what the customer sees: you don't appear when someone searches for you.",
    ],
    faq: [
      {
        q: "Why do SEO cold emails have such a bad reputation?",
        a: "Because so many are automated: 'I noticed your site isn't ranking' sent to thousands of sites without anyone looking. Owners now assume any SEO email is spam. You get past that by naming a search they can type themselves and describing exactly what they'll see. Specific, checkable and modest is the opposite of what they're used to, which is the point.",
      },
      {
        q: "Should I target local businesses or ecommerce?",
        a: "Pick one to start, because the findings and the language differ. Local SEO revolves around the map listing, reviews and town pages, and owners grasp it fast. Ecommerce SEO is about category pages, product duplicates and site structure, with bigger budgets but slower decisions. Choosing one lets you write sharper emails and build examples that match the next prospect.",
      },
      {
        q: "Can I mention a competitor in the email?",
        a: "Yes, carefully. Saying two local competitors appear above them for a search is a fact they can check, and it's often what prompts a reply. Don't name a competitor as your client unless they've agreed, and don't run anyone down. Keep it to what the search results show today, since results change and a stale claim undermines you.",
      },
    ],
    metaDescription:
      "Cold email templates for SEO consultants: first emails built on a search the owner can repeat, a free three-point audit offer, a follow-up and subject lines.",
  },
  {
    slug: "social-media-managers",
    plural: "Social media managers",
    service: "social media management",
    intro:
      "Nearly every small business knows it should do better on social media, which makes the service easy to email about and easy to sound like everyone else. The owner already feels guilty about the account; telling them they post rarely just adds to it. A better first email names something practical you saw: questions under recent posts that nobody answered, a link in the bio that goes to a dead page, a launch announced on the website but never mentioned on Instagram. Offer to take one small job off their plate rather than 'grow your following'. Follower counts and engagement promises put people off. The businesses that reply tend to be busy and already posting a little, not the ones who have never started.",
    idealClients: [
      { type: "Restaurants, bakeries and cafes", why: "They have new things to show every week but rarely the time to photograph, caption and reply." },
      { type: "Gyms, yoga studios and fitness coaches", why: "Class schedules, member stories and offers suit regular posting, and members ask questions in the comments." },
      { type: "Boutique retail and fashion labels", why: "Their customers browse on Instagram and TikTok before buying, so a stale feed looks like a closed shop." },
      { type: "Estate agents and property developers", why: "New listings and sold properties give steady material, and local buyers do follow them." },
      { type: "Clinics and wellness practices", why: "They need a calm, trustworthy presence and often avoid posting because they're unsure what's allowed." },
    ],
    signals: [
      { signal: "Comments and questions go unanswered", check: "Open their last five posts and see whether questions in the comments got a reply." },
      { signal: "Posting stopped or comes in bursts", check: "Scroll the grid and note the gaps between post dates over the last three months." },
      { signal: "The link in bio is broken or out of date", check: "Tap it and see where it goes: a dead page, an expired offer or just the homepage." },
      { signal: "Their website mentions news the feed doesn't", check: "Compare the latest item on their website's news or events page with their recent posts." },
      { signal: "They're hiring a social media or marketing assistant", check: "Search job boards and their own site for a part-time content or social role." },
    ],
    templates: [
      {
        name: "The unanswered comments",
        when: "People are asking real questions under their posts and nobody is replying.",
        subject: "questions on your instagram posts",
        body:
          "Hi {First name},\n\nI was looking at {Company}'s Instagram and noticed a few people asking {the question they asked} under recent posts, and those questions are still open.\n\nI manage social accounts for {their type of business}, and replying within a day is usually the first thing I set up, because people asking about prices or times are often ready to book.\n\nWould it help to have someone handle comments and messages for a month, to see how it goes?\n\nIf you've got it covered, no problem at all, and I won't follow up.\n\n{Your name}",
      },
      {
        name: "Three captions, drafted",
        when: "Their website has news or products their feed has never mentioned.",
        subject: "three captions for {Company}",
        body:
          "Hi {First name},\n\nI manage social media for small food businesses. Your feed shows {what they make} really well, but your website mentions {something from their site} and I couldn't find it anywhere on Instagram.\n\nI drafted three captions about it, in the tone you already use, with a note on the photo each one needs. They're yours to post whether or not we talk.\n\nShall I paste them into a reply?\n\nIf this is the wrong moment, just say so and that's the end of it.\n\n{Your name}",
      },
      {
        name: "The opening nobody's posting about",
        when: "They're opening a new site or launching something and the feed is silent about it.",
        subject: "social for the {their new location} opening",
        body:
          "Hi {First name},\n\nI saw on your website that {Company} is opening {their new location} on {the date}. Your Instagram hasn't mentioned it yet, and an opening is one of the few times people happily share a local business's posts.\n\nI run social media for independent businesses and could plan the run-up: a countdown, behind-the-scenes posts and stories on the day.\n\nIs anyone already planning the social side of the opening?\n\nIf yes, ignore me, and congratulations on the new place.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "an idea for your next post",
      body:
        "Hi {First name},\n\nOne idea I didn't include last time: {a specific post idea}. It uses something you already have, so it needs no extra shoot.\n\nFeel free to use it yourself. If you'd like more help with the account later on, reply any time; otherwise this is my last email.\n\n{Your name}",
    },
    subjectLines: [
      "questions on your instagram posts",
      "three captions for {Company}",
      "social for the {their new location} opening",
      "your link in bio",
      "comments waiting for a reply",
      "who runs the {Company} instagram?",
      "a post idea for this week",
    ],
    mistakes: [
      "Promising followers or viral reach. Owners have been burned by follower-growth services and will lump you in with them.",
      "Pitching by DM from a brand-new account with no posts. If you use DMs at all, send them from an account that shows real work.",
      "Criticising their photos. Owners take them personally; talk about what's missing, like replies or a posting rhythm, not about quality.",
      "Pitching every platform at once. Start with the one where their customers already are, which is usually the one they already post on.",
    ],
    faq: [
      {
        q: "Should I contact them by email or by Instagram DM?",
        a: "Email is usually better for a pitch, because DMs from strangers land in a requests folder many owners never open. Find the address on their website or Google profile. A DM can work as a light second touch after an email, especially for very small businesses where the owner runs the account. Never send the same pitch to both on the same day.",
      },
      {
        q: "How do I show results without a big portfolio?",
        a: "Use what you can show honestly: an account you run for a friend's business, an example of how you'd reply to their comments, or three draft captions written for the prospect. Don't quote follower growth from accounts you didn't run. A small, real sample in their own tone often persuades more than screenshots of big numbers from a different industry.",
      },
      {
        q: "What should I offer as a first paid job?",
        a: "Something small and clearly finished: managing replies for a month, planning content for one launch, or setting up a simple posting calendar with the first two weeks drafted. A defined first job is easier to say yes to than an open-ended retainer, and it shows how you work. If it goes well, the retainer conversation comes naturally.",
      },
    ],
    metaDescription:
      "Cold email templates for social media managers: first emails built on unanswered comments, a stale feed or a launch, plus free caption drafts and a follow-up.",
  },
  {
    slug: "graphic-designers",
    plural: "Graphic designers",
    service: "graphic design",
    intro:
      "Graphic design gets bought in moments: a new menu, an event poster, packaging for a product launch, a trade-show stand. Cold email works best when it lands near one of those moments, or points at a piece of material the business uses every day that is clearly working against it. A pixelated logo in the website header, a menu that's a phone photo of a printed sheet, a price list in four different fonts. Show that you've looked at their actual materials, suggest one concrete improvement, and offer a small sample. Avoid sending your whole portfolio or talking about 'elevating the brand'. Owners respond to things they can picture on their counter, their shelf or their stand.",
    idealClients: [
      { type: "Restaurants and takeaways", why: "Menus, delivery-app images and window posters get updated often and are seen by every customer." },
      { type: "Small food and drink brands", why: "Labels and packaging have to stand out on a crowded shelf and meet printing specs." },
      { type: "Event organisers and venues", why: "Every event needs posters, tickets and social graphics on a deadline, which makes for repeat work." },
      { type: "Schools, nurseries and tuition centres", why: "Prospectuses, admissions flyers and noticeboards come round every term." },
      { type: "Trade-show exhibitors", why: "Banners, stands and leaflets for a single show are a clear project with a fixed printing deadline." },
    ],
    signals: [
      { signal: "The logo looks blurry or stretched", check: "Zoom into the logo in their website header and on their social profile picture." },
      { signal: "The menu or price list is a photo or a scan", check: "Open their menu link or PDF on a phone and check whether the text is selectable and readable without zooming." },
      { signal: "Their materials don't match each other", check: "Compare their shop sign, website, Instagram and any flyer for different logos, colours or fonts." },
      { signal: "They're exhibiting at an upcoming show", check: "Look for their name on the exhibitor list on the event's website, or a stand announcement on their news page." },
      { signal: "A new product or range is on the way", check: "Look for 'coming soon' pages on their shop or launch teasers in their social posts." },
    ],
    templates: [
      {
        name: "The menu you can't read on a phone",
        when: "Their menu or price list is a scan or photo that's hard to read on a small screen.",
        subject: "your menu on a phone",
        body:
          "Hi {First name},\n\nI tried to look at {Company}'s menu on my phone and it opened as {what you saw}, so I had to zoom and scroll sideways to read the prices.\n\nI'm a graphic designer and I lay out menus for independent restaurants, both for print and as a phone-friendly page. It's a small, one-off job.\n\nWould a cleaner version be useful before your next menu change?\n\nIf the current one works fine for you, just say and I'll leave it.\n\n{Your name}",
      },
      {
        name: "A sharper logo file",
        when: "Their logo looks fine in one place but blurs on the website or social profiles.",
        subject: "a sharper version of your logo",
        body:
          "Hi {First name},\n\nI'm a graphic designer. Your logo looks crisp on {where it looks right}, but on your website it's a small image that blurs whenever it's shown larger.\n\nI'd be glad to redraw it as a clean vector file, exactly as it is, so it stays sharp on screens, vans and print. It's a quick job for me, and the file would be yours.\n\nShall I do it and send it over, with no obligation?\n\nIf you'd rather I didn't, that's completely fine.\n\n{Your name}",
      },
      {
        name: "Before the trade show",
        when: "They've just appeared on an exhibitor list for an upcoming event.",
        subject: "stand graphics for {the event}",
        body:
          "Hi {First name},\n\nI saw {Company} on the exhibitor list for {the event}. Congratulations on getting a stand.\n\nI design stands, banners and leaflets for small exhibitors. The artwork usually has to reach the printer a few weeks before the show, and that date tends to arrive sooner than people expect.\n\nHave you got the stand graphics sorted yet?\n\nIf they're already done, ignore this, and I hope the show brings good conversations.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "a rough sketch for {Company}",
      body:
        "Hi {First name},\n\nRather than just ask again, I made a quick sketch of {what you sketched}, to show the direction I meant. It's rough, and it's yours to keep.\n\nIf it's not for you, there's nothing to reply to, and this is my last email about it.\n\n{Your name}",
    },
    subjectLines: [
      "your menu on a phone",
      "a sharper version of your logo",
      "stand graphics for {the event}",
      "the {Company} price list",
      "a rough sketch for you",
      "flyers for the new range",
      "question about your packaging",
    ],
    mistakes: [
      "Sending a huge portfolio PDF. It may not get through, and nobody opens it; link to three pieces that look like what they'd buy.",
      "Redesigning their logo unasked. Owners are attached to it, so offer to clean it up, not replace it, unless they mention a rebrand.",
      "Pitching 'branding' to someone who needs a poster by Friday. Match the size of your offer to the job in front of them.",
      "Ignoring print practicalities. Mentioning bleed, sizes and printer deadlines shows you'll save them a reprint.",
    ],
    faq: [
      {
        q: "How many portfolio pieces should I include?",
        a: "Three at most, chosen to match what the prospect makes. A bakery wants to see menus, labels and window posters, not a tech company's slide deck. Link to them rather than attaching files, so the email stays light. If you don't have relevant pieces yet, one quick sample made for them does more than a big gallery of unrelated work.",
      },
      {
        q: "Is it okay to redesign something of theirs as a sample?",
        a: "Yes, if it's small and offered as a gift. A cleaned-up menu page or a sharper logo file is helpful. A full rebrand they didn't ask for is not, and it can feel presumptuous. Be clear they're free to use it or ignore it, and don't put it in your portfolio without their permission.",
      },
      {
        q: "When is the best time to email event exhibitors?",
        a: "As soon as their name appears on the exhibitor list, which is often months before the show. Print deadlines for stands and banners commonly fall a few weeks before the doors open, and organisers send reminders that make exhibitors start looking for help. Emailing in the final week tends to find them already committed or rushing.",
      },
    ],
    metaDescription:
      "Cold email templates for graphic designers: first emails for a blurry logo, a hard-to-read menu or a trade show stand, plus a free sample offer.",
  },
  {
    slug: "video-editors",
    plural: "Video editors",
    service: "video editing",
    intro:
      "Video editing sells well by cold email because the gap is visible to anyone who presses play. A company uploads a ninety-minute webinar that opens with ten minutes of 'can you hear me?', a podcast goes up as a still image with no clips, a product video has no captions although plenty of people watch on mute. You can point to a timestamp. That precision is what separates your email from the many 'I can edit your videos' messages these businesses already get. Name the video, name the moment, and offer to cut something short from footage they've already published. Keep your showreel to one link. Businesses that record regularly, such as webinars and podcasts, are better prospects than one-off promo projects.",
    idealClients: [
      { type: "B2B companies that run webinars", why: "They record hours of useful talk and usually upload it raw, with no clips or highlights." },
      { type: "Business podcasts", why: "Every episode can become several short clips, and hosts rarely have time to cut them." },
      { type: "Online course and training companies", why: "Lessons need consistent editing, captions and graphics, often on a weekly schedule." },
      { type: "Estate agents and property developers", why: "Walk-through videos need tight editing and music for each listing, so the work repeats." },
      { type: "Marketing agencies without in-house editors", why: "They sell video to their clients and pass the editing to freelancers they trust." },
    ],
    signals: [
      { signal: "Long recordings are uploaded raw", check: "Open a recent webinar or livestream and skip through the first five minutes for dead air or setup chatter." },
      { signal: "There are no captions", check: "Play a video on mute on your phone and see whether any captions appear." },
      { signal: "Podcast episodes go up as a static image", check: "Check their YouTube or LinkedIn for episodes with no moving video and no short clips." },
      { signal: "The audio is hard to follow", check: "Listen to a minute with headphones for echo, hum or one speaker much louder than the other." },
      { signal: "They're hiring a video editor or content producer", check: "Search their careers page or LinkedIn jobs for 'video' or 'editor'." },
    ],
    templates: [
      {
        name: "The timestamp",
        when: "A useful talk or webinar is buried under setup time and loose editing.",
        subject: "the first ten minutes of your webinar",
        body:
          "Hi {First name},\n\nI watched {the video title} on {Company}'s channel. The talk is useful, but the first {number of minutes} minutes are setup and mic checks, and the strongest point, at {the timestamp}, is buried in the middle.\n\nI edit webinars and talks for B2B teams. A tighter version with captions and chapter markers is usually a quick turnaround.\n\nWould you like to see what a cut-down version could look like?\n\nIf video isn't a focus right now, say so and I won't email again.\n\n{Your name}",
      },
      {
        name: "One free clip",
        when: "A podcast episode has a strong moment that would work as a standalone short.",
        subject: "a clip from your {the guest} episode",
        body:
          "Hi {First name},\n\nI'm a video editor working with business podcasts. Your episode with {the guest} has a two-minute answer about {the topic} that would stand on its own as a short clip.\n\nWith your go-ahead, I'd cut it into a captioned vertical video so you can see my style, at no cost. You'd be free to post it or not.\n\nShall I go ahead?\n\nIf you'd rather keep your footage as it is, no problem at all.\n\n{Your name}",
      },
      {
        name: "Launch footage, unused",
        when: "They launched something with a good video that hasn't been cut down for social or ads.",
        subject: "short cuts of your launch video",
        body:
          "Hi {First name},\n\nI saw {Company} launched {their new course or product} this month. The video on your sales page is strong, but there are no short cut-downs of it on your social channels yet.\n\nI edit launch footage into short pieces for ads and social, using the material you already have, so there's no new filming.\n\nIs anyone already working on the launch clips?\n\nIf they're handled, there's no need to reply, and I hope the launch goes well.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "a clip idea from your last upload",
      body:
        "Hi {First name},\n\nOne more thought: your most recent upload, {the video}, has a moment at {the timestamp} that would make a strong opening hook. I can send a 30-second rough cut so you can judge it yourself.\n\nIf now's not the time, that's fine, and this is the last you'll hear from me.\n\n{Your name}",
    },
    subjectLines: [
      "the first ten minutes of your webinar",
      "a clip from your {the guest} episode",
      "captions on your videos",
      "short cuts of your launch video",
      "{the timestamp} in your last talk",
      "editing for your podcast",
      "your webinar recordings",
    ],
    mistakes: [
      "Downloading their footage, editing it and posting it before asking. Offer first; it's their content.",
      "Sending a showreel of music videos to a B2B company. Show edits that look like their kind of video.",
      "Writing 'I can make your videos go viral'. Promise clean, consistent editing on a schedule instead.",
      "Ignoring turnaround. Regular publishers care more about reliable delivery dates than flashy transitions, so say how you handle deadlines.",
    ],
    faq: [
      {
        q: "Can I edit a prospect's video as a sample without asking?",
        a: "Offer first. Cutting a short clip from their published footage and keeping it private is low-risk, but posting it anywhere or using it in your portfolio without permission is not okay. The safest first email describes the clip you'd make and lets them say yes, which also tells you they're interested.",
      },
      {
        q: "Who should I email at a company that runs webinars?",
        a: "Usually the marketing manager or whoever presents the webinars, since they're the person who feels the pain of raw recordings. At very small companies it's the founder. LinkedIn and the webinar landing page often name the host. Avoid the general support address; it rarely reaches anyone with a budget for content.",
      },
      {
        q: "Should I quote a price per video or per month?",
        a: "For one-off projects, a price per finished video with a set number of revisions is easy to understand. For businesses that publish every week, a monthly package for a fixed number of edits is easier for them to budget and steadier for you. Ask how often they record before you suggest either.",
      },
    ],
    metaDescription:
      "Cold email templates for video editors: first emails that point to a timestamp, offer one free clip or follow a launch, plus subject lines and a follow-up.",
  },
  {
    slug: "content-writers",
    plural: "Content writers",
    service: "content writing",
    intro:
      "Content writing is a slow-burn service, and the owner reading your email knows it: a blog post won't bring a customer tomorrow. That's why the best cold emails for content writers don't sell 'more blogs'. They point to a question the business's customers clearly ask, show that the site doesn't answer it, and offer to write that one piece. The questions are public: the FAQ section of a competitor, the 'People also ask' box in Google, the queries in the company's own reviews. Mention a blog that stopped two years ago only as a fact, not as a failure. Offer an outline rather than a finished article, and say who you write for. Knowledge of their field matters more than general writing skill.",
    idealClients: [
      { type: "B2B software companies", why: "They need guides, comparisons and help articles that explain complex products to buyers." },
      { type: "Professional service firms", why: "Accountants, lawyers and consultants win trust by explaining things clearly before anyone calls." },
      { type: "Healthcare and wellness clinics", why: "Patients research symptoms and treatments first, and careful, accurate articles bring them in." },
      { type: "Travel and hospitality businesses", why: "Destination guides and itineraries attract people planning a trip months ahead." },
      { type: "Content and SEO agencies", why: "They often need reliable writers who can handle a niche and a monthly volume." },
    ],
    signals: [
      { signal: "The blog has stopped", check: "Open their blog and note the date of the latest post and how regular the ones before it were." },
      { signal: "Their customers' questions aren't answered on the site", check: "Search their main service in Google, read the 'People also ask' box, and see whether their site covers any of it." },
      { signal: "Existing posts are thin or generic", check: "Read one recent post and ask whether it says anything specific to their business or could sit on any site." },
      { signal: "A competitor publishes useful guides", check: "Look at two competitors' resource pages and compare depth and frequency." },
      { signal: "They're hiring a content writer or marketing generalist", check: "Check their careers page or LinkedIn jobs; a writing test in the listing means they take it seriously." },
    ],
    templates: [
      {
        name: "The unanswered question",
        when: "Google shows a question their customers ask, and none of the answers come from them.",
        subject: "a question your customers search for",
        body:
          "Hi {First name},\n\nWhen I searched '{the question}', Google showed it in the 'People also ask' box, but none of the answers came from {Company}, even though it's exactly what you do.\n\nI write content for {their industry} businesses. A clear, well-sourced guide on that question would also give your sales team something to send people.\n\nWould an outline be useful?\n\nIf content isn't on your list this quarter, just reply 'not now' and I'll leave it.\n\n{Your name}",
      },
      {
        name: "A free outline",
        when: "Their reviews or enquiries show a recurring question the website never covers.",
        subject: "an outline for {Company}",
        body:
          "Hi {First name},\n\nI'm a content writer specialising in {their industry}. Several of your reviews mention customers wondering about {a recurring question}, and it isn't covered anywhere on your website yet.\n\nI've sketched an outline for an article answering it: the headline, the sections and the sources I'd use. It's a page long and yours to keep, whoever writes it.\n\nCan I send it?\n\nIf you've already got a writer, ignore this, no hard feelings.\n\n{Your name}",
      },
      {
        name: "The new service with nothing explaining it",
        when: "They added a service or product and only have a sales page for it.",
        subject: "content for {the new service}",
        body:
          "Hi {First name},\n\nI saw {Company} added {the new service} to its site. The service page is clear, but there's nothing yet that explains {what a first-time buyer needs to know}.\n\nI write explainers and comparison pieces for {their industry} companies, and a launch is usually when those pull the most weight.\n\nIs anyone planning content around the new service?\n\nIf it's covered or not a priority, no reply needed.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "two more questions your customers ask",
      body:
        "Hi {First name},\n\nWhile working on the outline I mentioned, I found two related questions your customers search for: {question one} and {question two}. Together they'd make a small series.\n\nThe list is yours to use either way. If writing help isn't needed, I'll stop here.\n\n{Your name}",
    },
    subjectLines: [
      "a question your customers search for",
      "an outline for {Company}",
      "content for {the new service}",
      "your blog since {the year}",
      "what buyers ask before they call",
      "a guide idea for {Company}",
    ],
    mistakes: [
      "Offering 'four blogs a month' with no topic. Lead with one specific piece and why their customers need it.",
      "Sending writing samples from an unrelated industry. A fintech buyer wants to see that you can explain finance.",
      "Criticising their existing posts by name. The person reading may have written them.",
      "Writing a long cold email. A writer who can't keep a pitch short undercuts their own case.",
    ],
    faq: [
      {
        q: "Should I write a full sample article for a prospect?",
        a: "Usually an outline is enough, and it's what most editors want first anyway. It shows you understand their customers and how you'd structure the piece, without hours of unpaid work. If they reply with interest, a short paid test piece is a fair next step. Keep a couple of published samples in their field ready to link.",
      },
      {
        q: "How do I find topics to mention in my email?",
        a: "Use what their customers already ask. Google's 'People also ask' box, questions in their reviews, threads on Reddit or Quora, and the FAQ pages of their competitors all show real questions. Choose one their site doesn't answer. It gives you a precise, checkable reason to write, rather than a general offer of content.",
      },
      {
        q: "Is it worth specialising in one industry?",
        a: "Usually, yes. Buyers of content worry most about accuracy and tone in their field, and a writer who already knows the vocabulary needs less editing. Specialising also makes your cold emails sharper, because you know what their customers ask. Many writers start broad and narrow down once they see which clients come back.",
      },
    ],
    metaDescription:
      "Cold email templates for content writers: first emails built on a question customers search for, a free outline offer and a new-service angle.",
  },
  {
    slug: "copywriters",
    plural: "Copywriters",
    service: "copywriting",
    intro:
      "Copy is judged in seconds, so your cold email has to show you can write in its first two lines. Skip the introduction about your background. Quote the line on their homepage that does the least work, such as 'Welcome to our website' or 'Solutions for tomorrow', say what a visitor still doesn't know after reading it, and offer one sharper alternative. That turns your email into a sample of your work. Copy problems are easy to find because they're all public: the headline, the product descriptions lifted from the manufacturer, the landing page behind an ad. Be kind about the existing words, since the owner may have written them. Stick to one page and one suggestion; save the full rewrite for when they ask.",
    idealClients: [
      { type: "Ecommerce brands", why: "Product descriptions and category pages affect whether a browser buys, and many use the manufacturer's text." },
      { type: "Coaches, consultants and course sellers", why: "Their sales pages carry the whole pitch, so the words matter more than the design." },
      { type: "SaaS companies", why: "Homepages and onboarding emails have to explain an abstract product to busy people." },
      { type: "Companies running paid ads", why: "Every ad needs a matching landing page, and testing new headlines is ongoing work." },
      { type: "Local businesses with one service page", why: "A single clear page with prices, area and process can do much of a salesperson's job." },
    ],
    signals: [
      { signal: "The homepage headline is vague", check: "Read the first line on their homepage and ask whether a stranger would know what they sell and for whom." },
      { signal: "Product descriptions are copied", check: "Paste a sentence from a product page into Google in quotes and see how many other shops use it." },
      { signal: "Their ad leads to a generic page", check: "Find their ads in Meta's Ad Library, open the destination, and see whether the page keeps the ad's promise." },
      { signal: "The call to action is weak or missing", check: "Scroll their main service page to the end and look for one clear next step." },
      { signal: "They just launched a new offer", check: "Check their newsletter archive, social posts or 'new' section for a launch in the last month." },
    ],
    templates: [
      {
        name: "The headline",
        when: "Their homepage opens with a line that doesn't say who they help or how.",
        subject: "your homepage headline",
        body:
          "Hi {First name},\n\nYour homepage opens with '{their current headline}'. It's friendly, but a visitor who doesn't know {Company} still can't tell that you {what they do} until they scroll.\n\nI'm a copywriter for {their industry} businesses. One option: '{your suggested headline}'. There are other ways to say it; the idea is to name the customer and the result in one line.\n\nWould you like two more versions to compare?\n\nIf you're happy with the current wording, say so and I'll leave it there.\n\n{Your name}",
      },
      {
        name: "Three product descriptions",
        when: "Their product pages reuse the manufacturer's wording.",
        subject: "three product descriptions, free",
        body:
          "Hi {First name},\n\nI write product copy for independent shops. Several of {Company}'s product pages use the same wording as the manufacturer, which also appears on many other stores.\n\nI'd be glad to rewrite three of them for free, in your brand's voice, so you can compare them side by side. You'd keep them either way.\n\nWhich three products sell best? I'll start there.\n\nIf you'd rather not, a quick 'no thanks' is plenty.\n\n{Your name}",
      },
      {
        name: "The new sales page",
        when: "They launched an offer and the page leads with price before the reader knows it's for them.",
        subject: "the {the new offer} sales page",
        body:
          "Hi {First name},\n\nI saw {Company} launched {the new offer} last week. The sales page explains what's included, but the price appears before the page says who it's for or what changes for them.\n\nI write launch pages and emails, and reordering the first screen is often a quick fix rather than a rewrite.\n\nWould a short note on what I'd move be helpful?\n\nIf the page is already doing what you want, ignore me, and congratulations on the launch.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "another headline for {Company}",
      body:
        "Hi {First name},\n\nI kept thinking about your homepage after my last note, and here's another angle: '{a second headline}'. It leans on {the reason customers choose them} rather than the product.\n\nUse it if it helps. If you don't need a copywriter at the moment, I'll take silence as a no and won't write again.\n\n{Your name}",
    },
    subjectLines: [
      "your homepage headline",
      "three product descriptions, free",
      "the {the new offer} sales page",
      "a line for {Company}",
      "what visitors read first",
      "rewording your service page",
    ],
    mistakes: [
      "Writing a weak cold email. Every sentence you send is a sample, so edit it as hard as paid work.",
      "Mocking the current copy. Suggest an alternative instead of pulling theirs apart.",
      "Promising conversion lifts. You don't know their numbers, and made-up uplift figures are an instant red flag.",
      "Rewriting the whole site as a sample. One line or three product descriptions is enough to prove the point.",
    ],
    faq: [
      {
        q: "Should my cold email include a rewritten headline?",
        a: "Yes, if you've studied the page enough to write a fair one. A suggested line shows your skill faster than any portfolio, and it gives the owner something to react to. Present it as one option, not the answer, because you don't know their customers yet. If you can't write a confident alternative, ask a question about their audience instead.",
      },
      {
        q: "How do I find businesses with weak copy?",
        a: "Pick a niche and read their homepages for ten minutes. Vague headlines, copied product descriptions and pages with no clear next step are common and easy to spot. Ad libraries, such as Meta's, show which businesses are paying to send traffic, and those businesses feel the cost of a weak landing page most directly.",
      },
      {
        q: "Are cold emails to businesses legal?",
        a: "In many places, yes, with conditions. Say who you are, give a real way to contact you, include an easy way to opt out, and honour it. Rules differ by country: the UK and EU have GDPR and PECR, the US has CAN-SPAM, and others have their own. Check what applies where your prospects are, and write to business roles rather than personal addresses where you can.",
      },
    ],
    metaDescription:
      "Cold email templates for copywriters: first emails that quote a prospect's headline, offer three free product rewrites or follow a launch, plus a follow-up.",
  },
  {
    slug: "ui-ux-designers",
    plural: "UI/UX designers",
    service: "UI/UX design",
    intro:
      "UI/UX design is bought by people who already suspect their product has friction but rarely know exactly where. App store reviews, support forums and public changelogs tell you more about that friction than the product's own marketing. A good cold email quotes the problem users describe, such as 'I couldn't find where to cancel' or 'sign-up asked for my company size twice', and connects it to a screen you've looked at yourself. Then offer a small, concrete piece: annotated screenshots of one flow, or a short usability note. Write to the founder or product lead, not the general inbox. Avoid design-school language about delight and journeys. Product teams respond to named friction and a clear next step, not to a philosophy.",
    idealClients: [
      { type: "Early-stage SaaS startups", why: "They ship fast with no dedicated designer, and the product gets harder to use with every feature." },
      { type: "Mobile apps with mixed store reviews", why: "Reviews spell out exactly which screens frustrate people." },
      { type: "Fintech and insurance products", why: "Sign-up and verification flows are long by necessity, so every unclear step costs completions." },
      { type: "Internal tools at mid-sized companies", why: "Staff use clunky admin systems all day, and a cleaner interface saves time across a whole team." },
      { type: "Product agencies short on design capacity", why: "They take on more builds than their designers can handle and bring in contractors." },
    ],
    signals: [
      { signal: "Store reviews mention confusion", check: "Read the one- to three-star reviews on the App Store or Google Play and note any screen mentioned more than once." },
      { signal: "Sign-up takes many screens", check: "Walk through their public sign-up as far as you can without entering real personal details, and count the steps." },
      { signal: "The help centre explains basic tasks again and again", check: "Open the help centre and count the articles that only explain where a button or setting lives." },
      { signal: "They're hiring their first product designer", check: "Look at their jobs page, LinkedIn and the startup boards where design roles get posted." },
      { signal: "They just shipped a big feature", check: "Read their changelog or release notes, then the comments on the announcement." },
    ],
    templates: [
      {
        name: "The review pattern",
        when: "Several reviews complain about the same screen, and you found it confusing too.",
        subject: "what your app reviews mention",
        body:
          "Hi {First name},\n\nI read the recent reviews for {Company}'s app, and several mention {the recurring complaint}. I tried the same flow myself, and the {the screen} screen is where I got stuck too.\n\nI'm a UI/UX designer who works with small product teams. I've marked up three screenshots showing where the confusion starts and one way to simplify it.\n\nWould you like me to send them over?\n\nIf design isn't a focus right now, a short no is fine and I won't chase.\n\n{Your name}",
      },
      {
        name: "A free sign-up review",
        when: "Their public sign-up is long or unclear before a new user sees the product.",
        subject: "the {Company} sign-up flow",
        body:
          "Hi {First name},\n\nI design product interfaces for B2B software. I went through {Company}'s public sign-up as a new user would, and it took {number of screens} screens before I saw the product, with {the step that slowed me} as the slowest part.\n\nI'm happy to write up a short review of that flow, with screenshots and a suggested shorter path. It's free, and you can use it with or without me.\n\nWould that be useful?\n\nIf not, just let me know and I'll close the loop.\n\n{Your name}",
      },
      {
        name: "The feature people can't find",
        when: "They released something new and users are asking where it is.",
        subject: "finding {the new feature}",
        body:
          "Hi {First name},\n\nI saw {Company} released {the new feature} this month. It looks like a big step, but in the comments on your announcement, a few users ask where to find it in the app.\n\nThat's a common problem after a launch, and small changes to navigation or an empty state often fix it. I'm a UI/UX designer and can sketch a couple of options.\n\nWould that be helpful while the feature is still new?\n\nIf your team has it covered, please ignore this.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "one more screen in the {Company} app",
      body:
        "Hi {First name},\n\nAfter my last email I looked at one more flow: {the second flow}. The same pattern shows up there, with {the specific problem}.\n\nIf it's useful, I can add it to the screenshots. If not, thanks for reading, and I'll leave it at this.\n\n{Your name}",
    },
    subjectLines: [
      "what your app reviews mention",
      "the {Company} sign-up flow",
      "where users get stuck",
      "finding {the new feature}",
      "three marked-up screenshots",
      "a short ux review for {Company}",
    ],
    mistakes: [
      "Redesigning their whole app as glossy mock-ups. It ignores constraints you don't know and looks like a portfolio piece, not help.",
      "Quoting 'UX best practice' instead of their users. Real reviews and your own walkthrough are far more persuasive.",
      "Emailing the marketing team. Product decisions sit with the founder, product manager or head of design.",
      "Ignoring what's already on their roadmap. Check the changelog first so you don't suggest something they shipped last week.",
    ],
    faq: [
      {
        q: "How do I show UX skills without client case studies?",
        a: "Do the work on a public flow: walk through a real product's sign-up or checkout, record where you got stuck, and propose a simpler version with your reasoning. Two or three of these, written up clearly, show how you think better than polished visuals. For a prospect, the strongest proof is a short review of their own product.",
      },
      {
        q: "Who decides on hiring a UI/UX freelancer at a startup?",
        a: "Usually the founder in the earliest stages, and the head of product or CTO once there's a team. If they're hiring a designer, the job post often says who the role reports to. Write to that person. Copying several people at once can look pushy; one well-chosen recipient is better.",
      },
      {
        q: "Should I sign up for their product to review it?",
        a: "Going through a public sign-up and free plan as an ordinary user is fair, since it's what their customers do. Don't use fake company details to get past a sales gate, and don't contact their support pretending to be a customer. If the product is only shown in demos, review what's public, like the website and store screenshots.",
      },
    ],
    metaDescription:
      "Cold email templates for UI/UX designers: first emails built on app store reviews, a free sign-up review or a new feature launch, plus a follow-up.",
  },
  {
    slug: "app-developers",
    plural: "App developers",
    service: "mobile app development",
    intro:
      "Mobile app development is a large purchase, and few businesses buy one from a cold email alone. What a cold email can do is start the conversation at the right moment, with evidence. The app stores make that easy: you can see when an app was last updated, which devices it supports, and what users complain about in reviews. An app with crash complaints and no update in eighteen months, or an iPhone app with no Android version, is a concrete problem. Be careful with businesses that have no app at all; most don't need one, and telling them they do sounds like a sales pitch. Lead with what's public, suggest a modest first step such as a fix or an audit, and leave the full build for later.",
    idealClients: [
      { type: "Businesses with an app nobody maintains", why: "The original developer left, and crashes and outdated screens pile up in the reviews." },
      { type: "Startups with a web product", why: "Once users ask for a mobile app, they often want a contractor before hiring a team." },
      { type: "Fitness studios and clubs with heavy booking", why: "Members book classes several times a week, which justifies an app more than most businesses." },
      { type: "Logistics and field-service companies", why: "Drivers and technicians need simple apps for jobs, photos and signatures on the move." },
      { type: "Web agencies without mobile developers", why: "They win app projects from existing clients and need a dependable mobile developer to deliver them." },
    ],
    signals: [
      { signal: "The app hasn't been updated in a long time", check: "Open the store listing and look at the 'last updated' date and the version history." },
      { signal: "Reviews mention crashes or login problems", check: "Sort reviews by most recent and look for words like 'crash', 'freeze' or 'can't log in'." },
      { signal: "It's only on one platform", check: "Search both the App Store and Google Play for the business name." },
      { signal: "Customers ask for an app", check: "Search their reviews and social comments for the word 'app' and see whether people request one." },
      { signal: "They're hiring a mobile developer", check: "Check their careers page and LinkedIn jobs for iOS, Android, Flutter or React Native roles." },
    ],
    templates: [
      {
        name: "The stale app",
        when: "Their app hasn't been updated in a long time and recent reviews report problems.",
        subject: "your app's last update",
        body:
          "Hi {First name},\n\nI looked at {Company}'s app on {the store}. The last update was {the date}, and several recent reviews mention {the complaint}, which often starts after a new phone operating system comes out.\n\nI'm a mobile developer and I take on existing apps: fixing what's broken, updating for current devices and getting releases moving again.\n\nIs the app still something you want to keep, or is it being retired?\n\nEither answer helps, and if it's being retired I won't email again.\n\n{Your name}",
      },
      {
        name: "A free app health check",
        when: "The store listing alone shows enough to write a short, useful summary.",
        subject: "a health check for your app",
        body:
          "Hi {First name},\n\nI build and maintain mobile apps for small businesses. From the store listings alone, I can see a few things worth knowing about {Company}'s app, including {the main finding}.\n\nI'd be happy to put those into a one-page health check: what users report, what looks out of date, and which fixes matter most. It costs nothing and doesn't need access to your code.\n\nWould you like a copy?\n\nIf the app isn't a priority, tell me and I'll leave it.\n\n{Your name}",
      },
      {
        name: "The missing second platform",
        when: "They've grown or had news, and customers are asking for the platform they don't support.",
        subject: "android version of {Company}?",
        body:
          "Hi {First name},\n\nI saw {Company} {their recent news}. Your iPhone app is live, but there's no Android version yet, and a few customers in your Google reviews are asking for one.\n\nI'm an app developer, and I help teams add a second platform without rebuilding from scratch where the code allows it.\n\nIs an Android version on your roadmap for this year?\n\nIf it isn't, a short reply saves us both time, and that will be the end of it.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "re: {Company} app reviews",
      body:
        "Hi {First name},\n\nOne extra note since my last email: {the new finding}. I'm mentioning it because store rules on older apps can affect whether new users are shown the app at all.\n\nThat's everything I have. If you'd like help with it at some point, just reply; otherwise I'll stop here.\n\n{Your name}",
    },
    subjectLines: [
      "your app's last update",
      "crash reviews on {Company}",
      "a health check for your app",
      "android version of {Company}?",
      "who looks after your app?",
      "the {the store} listing",
    ],
    mistakes: [
      "Telling a business it needs an app. Most don't, and those that do usually know; focus on apps that exist and struggle, or on clear demand.",
      "Quoting a full build price in the first email. It's too early, and any number without a scope will be wrong.",
      "Saying 'we build any app'. Name the kind of app you've shipped that's closest to theirs.",
      "Proposing a rewrite of a working app. Owners get defensive; offer to fix and extend what they have first.",
    ],
    faq: [
      {
        q: "Should I contact businesses that don't have an app?",
        a: "Only when there's clear demand, such as customers asking for one in reviews, or a booking-heavy business where rivals offer one. Otherwise you're asking them to imagine a problem they don't feel. Businesses with an existing, struggling app are easier prospects: the problem is public, and fixing it is a smaller first step than a new build.",
      },
      {
        q: "What can I learn about an app without the code?",
        a: "Quite a lot. The store listing shows the last update date, version history, supported devices and screenshots. Reviews reveal crashes and confusing screens. Tools like BuiltWith can hint at the stack behind their website. That's enough for a fair first email, as long as you present it as what's visible from outside and not a diagnosis.",
      },
      {
        q: "Can a cold email really lead to an app project?",
        a: "Sometimes, but usually through a smaller job first: a bug fix, an update for new phones, or an audit. Those let the business see how you work before trusting you with a large build. Expect the full project, if it comes, to follow weeks or months of smaller work, and write your first email for the small job.",
      },
    ],
    metaDescription:
      "Cold email templates for app developers: first emails built on store reviews, a stale app or a missing Android version, plus a free health-check offer.",
  },
  {
    slug: "photographers",
    plural: "Photographers",
    service: "commercial photography",
    intro:
      "Commercial photography sells on sight, which helps a cold email: you can point at the image on their website that's letting them down. Stock photos of smiling strangers on a local firm's About page, dark hotel rooms, products shot on a kitchen table, a team page where every headshot has different lighting. Owners often know the photos aren't great; what they lack is a reason to book now. That reason is usually a change: a refit, a new menu, new staff, a product launch. Pair one specific image with one upcoming moment, and suggest a short, defined shoot. Link to a small gallery of work in their sector. Avoid attaching large files, and never edit their images without asking.",
    idealClients: [
      { type: "Restaurants and hotels", why: "Food and room photos are what guests look at first on booking and delivery sites." },
      { type: "Product brands selling online", why: "Every new product needs clean, consistent shots for the shop, marketplaces and ads." },
      { type: "Professional service firms", why: "Partners and staff need matching headshots for the website, proposals and LinkedIn." },
      { type: "Estate agents and architects", why: "Interiors and finished projects have to look their best to win the next instruction." },
      { type: "Manufacturers and industrial firms", why: "They often rely on old or stock images of processes that are genuinely interesting to photograph." },
    ],
    signals: [
      { signal: "They use stock photos", check: "Drag an image from their site into Google reverse image search or TinEye and see whether it appears elsewhere." },
      { signal: "Product photos are inconsistent", check: "Open a category page on their shop and compare backgrounds, lighting and angles across products." },
      { signal: "Team headshots don't match or are missing", check: "Look at the team or About page for different backgrounds, crops or people with no photo." },
      { signal: "They've refitted or moved", check: "Compare the newest customer photos on their Google Maps listing with the photos on their own website." },
      { signal: "A new menu, product or season is coming", check: "Check their social posts and newsletter for launch or reopening announcements." },
    ],
    templates: [
      {
        name: "The stock photo",
        when: "Their homepage or About page uses a stock image that also appears on other sites.",
        subject: "the photo on your homepage",
        body:
          "Hi {First name},\n\nThe main image on {Company}'s homepage is a stock photo; I found the same one on {where else it appears}. Your Google reviews mention {what customers praise}, and none of that shows in the pictures.\n\nI'm a commercial photographer, and a half-day shoot at your premises would give you real images for the site, proposals and social.\n\nWould a short shoot be worth discussing?\n\nIf photography isn't on the list right now, tell me and I won't email again.\n\n{Your name}",
      },
      {
        name: "Free test shots",
        when: "One or more products on their shop are photographed differently from the rest.",
        subject: "three test shots of your {product}",
        body:
          "Hi {First name},\n\nI photograph products for independent brands. On your shop page, the {product} is shot against a different background from the rest of the range, so it looks as if it belongs to another store.\n\nIf you post me one sample, I'll shoot it in a consistent style and send three edited images back, free, along with the product. That way you can judge the quality on your own item.\n\nWould that be useful?\n\nIf not, no worries at all.\n\n{Your name}",
      },
      {
        name: "The refit the website doesn't show",
        when: "They've reopened or moved, and the website still shows the old space.",
        subject: "photos of the new {Company} space",
        body:
          "Hi {First name},\n\nI saw that {Company} has reopened after the refit. The new space looks great in customer photos on Google, but your website still shows the old interior.\n\nI photograph restaurants and hotels, and a space that's just been finished is often the easiest time to shoot it, before everyday wear shows.\n\nHave you got anyone booked to photograph the new space?\n\nIf a photographer is already lined up, ignore this, and congratulations on reopening.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "a few examples from {their sector}",
      body:
        "Hi {First name},\n\nI realised my last email didn't show you anything. Here are three images from a recent shoot for a {similar business}: {link to examples}. Similar size, and similar lighting challenges to your space.\n\nIf it's not the right time, that's okay, and I won't send more.\n\n{Your name}",
    },
    subjectLines: [
      "the photo on your homepage",
      "photos of the new {Company} space",
      "three test shots of your {product}",
      "matching headshots for your team",
      "your shop's product photos",
      "a shoot before {the launch}",
    ],
    mistakes: [
      "Attaching large images. They clog inboxes and trip spam filters; link to a short gallery instead.",
      "Showing weddings to a B2B prospect. Send work from their sector, even if there's less of it.",
      "Editing or 'fixing' their photos and sending them back unasked. It can feel like criticism, and the images aren't yours to edit.",
      "Leaving out practicalities. Owners worry about disruption, so say how long a shoot takes and whether you can work before opening hours.",
    ],
    faq: [
      {
        q: "How do I find businesses using stock photos?",
        a: "Reverse image search is the quickest check: drag an image from their site into Google Images or TinEye and see whether it appears elsewhere. Local service firms, clinics and small manufacturers use stock images often. Check the About and team pages too, where a generic office photo stands out next to a local address.",
      },
      {
        q: "Should I offer a free shoot?",
        a: "A full free shoot is too much, and it sets the wrong expectation about your value. A small, contained sample works better: three shots of one product they send you, or a single headshot of the owner. It lets them judge your work on their own subject, and it costs you an hour rather than a day.",
      },
      {
        q: "Who owns the photos I take for a business?",
        a: "That depends on your agreement and the law where you work. Many photographers keep copyright and license images to the client for agreed uses, while others transfer rights for a higher fee. Put the usage terms in writing before the shoot, including whether you can show the images in your portfolio. If you're unsure, take local advice.",
      },
    ],
    metaDescription:
      "Cold email templates for photographers: first emails built on a stock photo, mismatched product shots or a refit, plus a free test-shot offer.",
  },
  {
    slug: "ppc-specialists",
    plural: "PPC specialists",
    service: "paid ads management",
    intro:
      "Paid ads suit cold email because some of the evidence is public. Meta's Ad Library shows the ads a business is running, Google's Ads Transparency Center shows its search and display ads, and a search for its brand name shows who is bidding on it. You can't see their spend or results, so never claim to know their numbers. What you can see is the creative, the landing page and the mismatch between them: an ad promising a spring discount that lands on a homepage with no offer, or a competitor's ad sitting above their own name. Point to one visible issue, describe the likely effect carefully, and offer to look at the account if they want. Businesses already spending are far better prospects than those who've never run an ad.",
    idealClients: [
      { type: "Ecommerce brands already running Meta ads", why: "They spend every month, so improvements to targeting and creative matter immediately." },
      { type: "Local services bidding on Google", why: "Plumbers, lawyers and clinics pay a lot per click and often send that traffic to a generic homepage." },
      { type: "B2B software companies", why: "Their search campaigns compete with large rivals and need careful keyword and landing page work." },
      { type: "Education and training providers", why: "They advertise around enrolment dates and need campaigns rebuilt for each intake." },
      { type: "Businesses whose competitors bid on their brand", why: "They're losing people who searched for them by name, which is easy to demonstrate." },
    ],
    signals: [
      { signal: "Ads send people to the homepage", check: "Find their ad in Google's Ads Transparency Center and open where it points, rather than clicking the live ad, which costs them money." },
      { signal: "Ad creative is old or repeated", check: "Open their page in Meta's Ad Library and check how long the oldest active ads have been running." },
      { signal: "Competitors appear when you search their brand", check: "Search the business name in a private window and see whose ads show above them." },
      { signal: "The offer in the ad isn't on the landing page", check: "Compare the ad's headline with the first screen of the page it links to." },
      { signal: "They're hiring a paid media or growth role", check: "Check LinkedIn jobs and their careers page for performance marketing positions." },
    ],
    templates: [
      {
        name: "The ad that lands on the homepage",
        when: "Their search ad promises something specific and the destination page doesn't mention it.",
        subject: "where your google ad lands",
        body:
          "Hi {First name},\n\nI searched '{the search term}' and saw {Company}'s ad, which mentions {what the ad promises}. The link goes to your homepage, though, where that offer doesn't appear, so a visitor has to hunt for it.\n\nI manage Google and Meta ads for {their type of business}, and pointing each ad at a page that matches it is usually the first fix I make.\n\nWould it help if I looked at your campaigns with you?\n\nIf someone already handles them, there's no need to reply.\n\n{Your name}",
      },
      {
        name: "A free Ad Library review",
        when: "Their Meta ads have run unchanged for a long time.",
        subject: "your ads in meta's ad library",
        body:
          "Hi {First name},\n\nI run paid social for online shops. I looked at {Company}'s ads in Meta's Ad Library: {number of ads} are active, and the oldest has been running since {the date}, which can mean the same people have seen it many times.\n\nI've noted three creative ideas based on your best-reviewed products. They're short and free to use, whether you work with me or not.\n\nShall I send them?\n\nIf ads aren't a focus right now, a two-word reply is fine.\n\n{Your name}",
      },
      {
        name: "The new intake with no ad",
        when: "They've opened enrolment or launched a season, and a competitor is advertising against them.",
        subject: "search ads for {the new intake}",
        body:
          "Hi {First name},\n\nI saw {Company} has opened enrolment for {the new intake}. When I searched for it, {a competitor} showed an ad above your listing, and I couldn't find an ad of yours for it.\n\nI manage search ads for training providers around intake dates, when people are comparing options side by side.\n\nAre you planning any paid search for this intake?\n\nIf you're not advertising this time, no problem, and I won't keep emailing.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "the search for your own name",
      body:
        "Hi {First name},\n\nOne addition: when I searched '{Company}' today, {what appeared}. People who search your name are already looking for you, so it's worth a glance.\n\nHappy to explain on a call or in an email. If you'd rather not, I'll leave it here.\n\n{Your name}",
    },
    subjectLines: [
      "where your google ad lands",
      "your ads in meta's ad library",
      "someone's bidding on your name",
      "search ads for {the new intake}",
      "three ad ideas for {Company}",
      "the offer in your latest ad",
    ],
    mistakes: [
      "Claiming to know their spend or results. You can see their ads, not their account, and guessed numbers ruin trust.",
      "Clicking their live ads to check them. Each click can cost them money; use the transparency tools instead.",
      "Promising a lower cost per lead before seeing any data. Offer an audit, not an outcome.",
      "Emailing businesses that don't advertise. Persuading someone to start is a much longer sale than improving what they already run.",
    ],
    faq: [
      {
        q: "What can I see about a business's ads without account access?",
        a: "Meta's Ad Library shows active ads on Facebook and Instagram, with start dates and creative. Google's Ads Transparency Center lists search, display and YouTube ads by advertiser. A private-window search shows who bids on their name. You can't see budgets, clicks or conversions, so present what you find as observations and ask questions rather than make claims about performance.",
      },
      {
        q: "Should I ask for access to their ad account in the first email?",
        a: "No. It's a big ask from a stranger, and it can look like a scam. Offer what you can do from public information first. If they reply with interest, suggest a short call where they share their screen, or ask for read-only access later, once they know who you are.",
      },
      {
        q: "How do I price PPC management?",
        a: "Common models are a flat monthly fee, a share of ad spend, or a mix with a minimum. A flat fee is simple to explain to small businesses. Pricing on spend scales with bigger budgets but can look like an incentive to spend more. Whichever you choose, keep the ad spend paid directly by the client to the platform.",
      },
    ],
    metaDescription:
      "Cold email templates for PPC specialists: first emails built on what Meta's Ad Library and Google's ad transparency tools show, plus a follow-up.",
  },
  {
    slug: "email-marketers",
    plural: "Email marketers",
    service: "email marketing",
    intro:
      "Email marketing is one of the few services you can test from the outside like a customer. Sign up to a prospect's newsletter with your own address and see what happens: does a welcome email arrive, does it say anything useful, does anything follow in the next week? Many small shops collect addresses and then send nothing, or send a discount code once and go quiet. That experience, described plainly, makes a stronger opening than any claim about email's value. Keep it about their subscribers, not your tools. Don't quote industry benchmarks you can't source. Suggest one sequence that fits what they sell, usually a welcome series, and ask whether they'd like a draft. Because you're emailing about email, be careful with consent and opt-outs yourself.",
    idealClients: [
      { type: "Online shops on Shopify or WooCommerce", why: "They collect addresses at checkout and in pop-ups, but often have no welcome or follow-up sequence." },
      { type: "Course creators and online educators", why: "Launches depend on email, and a list that's never emailed goes cold before launch day." },
      { type: "Subscription and membership businesses", why: "Onboarding emails decide whether new members stay past the first month." },
      { type: "Restaurants and venues with booking lists", why: "Event and menu news reaches regulars more reliably by email than through social feeds." },
      { type: "B2B companies with a newsletter sign-up", why: "They gather leads from content but rarely keep in touch between first contact and a sales call." },
    ],
    signals: [
      { signal: "No welcome email after signing up", check: "Subscribe with your own address and watch your inbox, including spam, over the next day." },
      { signal: "The newsletter goes out irregularly", check: "Look for an archive link in their footer, or note the dates of the emails you receive over a few weeks." },
      { signal: "Their emails don't display well on a phone", check: "Open one of their emails on your phone and check images, buttons and font size." },
      { signal: "A pop-up offer with nothing after it", check: "Accept the pop-up's discount, then see whether anything besides the code arrives in the following week." },
      { signal: "There's no sign-up form at all", check: "Look in the footer, on the checkout page and on the blog for a way to subscribe." },
    ],
    templates: [
      {
        name: "What happened after I subscribed",
        when: "You joined their list and got a code, then silence.",
        subject: "what i got after subscribing",
        body:
          "Hi {First name},\n\nI signed up to {Company}'s newsletter on {the date} to see what a new subscriber gets. The discount code arrived straight away, but nothing since, so there's no introduction to {what they sell} or why people choose you.\n\nI write and build email sequences for independent shops, and a short welcome series is often the first thing I set up.\n\nWould you like to see what one could look like for you?\n\nIf email isn't something you want to work on, just say, and I'll unsubscribe and leave it.\n\n{Your name}",
      },
      {
        name: "A welcome email, drafted",
        when: "They have a sign-up form but new subscribers receive nothing.",
        subject: "a welcome email for {Company}",
        body:
          "Hi {First name},\n\nI'm an email marketer for food and drink brands. {Company} has a sign-up form, but new subscribers don't get a welcome email at the moment.\n\nI've drafted one for you, using the story on your About page and your three best-reviewed products. It's ready to paste into {their email tool}, and you can use it whether we work together or not.\n\nShall I send it?\n\nIf you'd rather I didn't, a quick no is perfectly fine.\n\n{Your name}",
      },
      {
        name: "Before the launch",
        when: "A launch is coming and their list hasn't heard from them in months.",
        subject: "emails before {the new product} launch",
        body:
          "Hi {First name},\n\nI saw {Company} is launching {the new product} next month. Your newsletter last went out in {the month}, so some subscribers may have forgotten they signed up.\n\nI plan launch emails for small brands. A gentle warm-up before launch day helps the announcement reach people who still remember who you are.\n\nAre you planning emails for the launch?\n\nIf it's all in hand, ignore this, and I hope launch day goes smoothly.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "a subject line for your welcome email",
      body:
        "Hi {First name},\n\nOne more idea after my last email: your welcome email could open with {a specific idea}, which customers mention in your reviews. I've written three subject lines for it below.\n\n{the subject lines}\n\nTake them if they help. That's my last note unless you reply.\n\n{Your name}",
    },
    subjectLines: [
      "what i got after subscribing",
      "a welcome email for {Company}",
      "emails before {the new product} launch",
      "your newsletter sign-up",
      "new subscribers at {Company}",
      "a three-email welcome series",
    ],
    mistakes: [
      "Quoting average open rates or a return per pound spent. Unsourced figures make you look like every other pitch.",
      "Being careless with opt-outs in your own outreach. For an email marketer, that's the first thing a prospect will notice.",
      "Leading with the platform. 'I'm a Klaviyo expert' matters less than 'your new subscribers hear nothing'.",
      "Signing up with a fake address. Use your real one and unsubscribe when you're done, so you can be honest about how you know.",
    ],
    faq: [
      {
        q: "Is it okay to subscribe to a prospect's newsletter to research them?",
        a: "Yes. It's what any customer can do, and it's the clearest way to see their email marketing. Use your real address, mention in your email that you signed up, and unsubscribe afterwards if they're not interested. Don't buy something just to test their post-purchase emails unless you actually want it.",
      },
      {
        q: "What rules apply when I cold email businesses about email marketing?",
        a: "The basics apply to you as much as to them: say who you are, give a real contact, offer a simple unsubscribe, and respect it. Rules vary by country, with GDPR and PECR in the UK and EU and CAN-SPAM in the US, among others. Their own marketing list is a separate matter, usually with stricter consent requirements.",
      },
      {
        q: "Which email tool should I recommend?",
        a: "Use what they already have if it does the job. Many small shops already pay for Klaviyo, Mailchimp or their store's built-in email, and moving platforms is a cost they didn't ask for. You can usually tell which tool they use from the footer of their emails. Recommend a switch only when the current tool clearly can't do what they need.",
      },
    ],
    metaDescription:
      "Cold email templates for email marketers: first emails built on what a new subscriber receives, a drafted welcome email and launch timing, plus subject lines.",
  },
  {
    slug: "branding-agencies",
    plural: "Branding agencies",
    service: "branding",
    intro:
      "Branding is a big, considered purchase, and it's almost never bought because a stranger said the logo looks dated. It's bought when something changes: a merger, a new market, a funding round, a founder stepping back, a product range that has outgrown the original identity. A useful cold email from a branding agency spots that moment and the strain it puts on the current brand: three product lines with three different logos, a company that has expanded to new cities but still calls itself a local family firm, a name that clashes with a rival in a new market. Write to the decision-maker, usually the founder or managing director. Show that you understand the business, not just its visuals, and propose a conversation rather than a rebrand.",
    idealClients: [
      { type: "Companies that just raised funding", why: "Investors and new hires expect a brand that matches the company's ambitions, and there's budget for it." },
      { type: "Firms after a merger or acquisition", why: "Two identities have to become one, often with sensitive decisions about names." },
      { type: "Family businesses passing to a new generation", why: "New leaders often want the brand to reflect where they're taking the company." },
      { type: "Brands entering new countries", why: "Names, colours and messages that worked at home can land differently elsewhere." },
      { type: "Product companies with a growing range", why: "Packaging and sub-brands drift apart as products are added one at a time." },
    ],
    signals: [
      { signal: "Parts of the business look like different companies", check: "Compare the logo and style across their website, packaging, social profiles and any sub-brands." },
      { signal: "They've merged or acquired another company", check: "Search news for their name with 'acquires' or 'merger', then look at both websites." },
      { signal: "They're expanding into new markets", check: "Look for new country pages, international shipping or job ads in other cities." },
      { signal: "Leadership has changed", check: "Check their About page, press releases or LinkedIn for a new CEO or managing director." },
      { signal: "Their positioning has drifted from what they now sell", check: "Read their tagline and About page, then compare it with their newest products or services." },
    ],
    templates: [
      {
        name: "The range that's drifted",
        when: "One product line or sub-brand no longer looks like the rest of the company.",
        subject: "the {product line} range and your brand",
        body:
          "Hi {First name},\n\nI've been looking at {Company} across your website, packaging and Instagram. The {product line} range uses a different logo and colour system from the rest, and on a shelf it would read as another company.\n\nI run a small branding studio. We often help companies bring a range like that back together without starting from scratch.\n\nIs the brand something you're thinking about this year?\n\nIf it's not on the agenda, a short reply is fine and I won't follow up.\n\n{Your name}",
      },
      {
        name: "A brand consistency snapshot",
        when: "Their logo, tagline or colours vary across the places customers see them.",
        subject: "a brand snapshot for {Company}",
        body:
          "Hi {First name},\n\nI'm a brand strategist. I put {Company}'s main touchpoints side by side, from the website to packaging and social, and spotted {number of variations} versions of your logo and two different taglines in use.\n\nI've turned that into a one-page snapshot with the images next to each other. It's handy for an internal conversation, and you're welcome to keep it either way.\n\nWould you like me to send it?\n\nIf now's not right, there's no need to explain; just let me know.\n\n{Your name}",
      },
      {
        name: "After the merger",
        when: "Two companies have joined and both old brands are still live.",
        subject: "{Company} after the merger",
        body:
          "Hi {First name},\n\nCongratulations on {Company}'s {the merger or acquisition}. Both companies' websites are still live under separate names, and I imagine the question of how the brands come together is on someone's list.\n\nWe're a branding agency that works with companies at this stage: naming, identity and how to announce the change to existing customers.\n\nWho is leading the brand decision on your side?\n\nIf it's too early to talk, I understand, and I won't chase.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "how others handled a similar change",
      body:
        "Hi {First name},\n\nAfter my note, I thought an example might be more useful than another pitch. Here's how {a comparable company} handled {the similar change}: {link to the example}. It isn't our work, but it's a good reference for the decisions ahead.\n\nIf branding isn't a focus right now, I'll leave it there.\n\n{Your name}",
    },
    subjectLines: [
      "the {product line} range and your brand",
      "{Company} after the merger",
      "a brand snapshot for {Company}",
      "one brand or two?",
      "your brand in {the new market}",
      "who leads branding at {Company}?",
    ],
    mistakes: [
      "Calling their brand dated. The founder may have designed it; talk about growth and change instead of taste.",
      "Sending speculative logos. A new logo without strategy undermines the case that branding is more than a logo.",
      "Targeting businesses with no trigger. Without a change or visible strain, a rebrand is hard to justify, however nice it would be.",
      "Writing to marketing coordinators. Brand decisions usually sit with the founder, CEO or marketing director.",
    ],
    faq: [
      {
        q: "What makes a business likely to rebrand?",
        a: "Changes that make the old brand feel wrong: a merger or acquisition, a funding round, expansion into new countries, a new leader, or a product range that has outgrown the original identity. Look for those in news, press releases, job ads and new pages on their site. A cold email tied to one of these moments makes sense to the reader.",
      },
      {
        q: "Should I share a speculative design concept?",
        a: "Generally no. Branding work rests on research and strategy, and a concept made without them can look shallow or miss things only the client knows. A consistency snapshot, a short competitor comparison or a list of questions you'd ask is safer, and it shows your thinking. Save visual concepts for a paid discovery phase.",
      },
      {
        q: "How long does a branding project take to sell?",
        a: "Often longer than smaller design work, because several people are usually involved and the budget is significant. A first email may lead to a call months later, when the trigger becomes pressing. Keep a short note of who you contacted and why, and write again only when there's real news, such as the merger completing.",
      },
    ],
    metaDescription:
      "Cold email templates for branding agencies: first emails tied to a merger, a funding round or a range that's outgrown its brand, plus a snapshot offer.",
  },
  {
    slug: "digital-marketing-agencies",
    plural: "Digital marketing agencies",
    service: "digital marketing",
    intro:
      "A digital marketing agency covers many channels, and that's the trap in cold email: listing them all makes the agency sound like everyone else. Prospects don't buy 'digital marketing'; they buy a fix for a gap they can see. Choose one gap from what's public: no tracking on the site, so nobody can tell what's working; ads running while the Google profile shows the wrong hours; a strong product with almost no reviews. Lead with that single observation and suggest the first piece of work that would address it. The broader retainer can come after you've shown you understand their business. Agencies also tend to email too many people at one company, so pick the person who owns growth and write to them alone.",
    idealClients: [
      { type: "Growing local multi-site businesses", why: "Each new site needs local search, reviews and ads coordinated, which overwhelms a small in-house team." },
      { type: "Ecommerce brands past their first year", why: "They've proven the product and need a mix of ads, email and search to grow." },
      { type: "B2B services with a sales team", why: "They need a steady flow of qualified enquiries, and marketing is often one overstretched person." },
      { type: "Healthcare and aesthetics clinics", why: "They compete locally for high-value treatments and need careful, compliant advertising." },
      { type: "Franchise brands", why: "Head office needs consistent marketing that local franchisees can use without starting from scratch." },
    ],
    signals: [
      { signal: "No analytics or ad pixels on the site", check: "Use a browser extension such as Google Tag Assistant or Ghostery to see which analytics and ad tags load." },
      { signal: "Channels contradict each other", check: "Compare opening hours, offers and contact details on their site, Google profile and social pages." },
      { signal: "They advertise but have few reviews", check: "Look up their entries in Meta's Ad Library, then check their Google review count and the date of the latest review." },
      { signal: "A marketing manager role has been open for weeks", check: "Look for marketing roles on LinkedIn or their careers page and note when they were posted." },
      { signal: "They've opened a new branch or launched a new line", check: "Check their news page, press releases and local news sites." },
    ],
    templates: [
      {
        name: "One gap, one fix",
        when: "They're running ads but the site has no visible tracking.",
        subject: "tracking on your instagram ads",
        body:
          "Hi {First name},\n\nI was looking at {Company}'s marketing from the outside. You're running ads on Instagram, but the website doesn't appear to have the Meta pixel or Google Analytics installed, so it's hard to know which ads bring bookings.\n\nWe're a small digital marketing agency, and setting up tracking properly is usually our first job with a new client, before spending anything more.\n\nIs measuring your ads something you'd like help with?\n\nIf you already have it covered in a way I can't see, tell me and I'll stop there.\n\n{Your name}",
      },
      {
        name: "A one-page marketing snapshot",
        when: "Several small gaps show across their channels and one stands out.",
        subject: "a one-page snapshot of {Company}",
        body:
          "Hi {First name},\n\nI'm at {your agency}, a digital marketing agency for {their industry}. I put together a one-page snapshot of {Company}'s online presence: your Google profile, website, ads and social, with the three gaps that look most worth fixing first.\n\nThe most noticeable is {the main gap}. The others are smaller.\n\nCan I send you the page? It's free, and no sales call comes attached unless you ask for one.\n\nIf you'd rather not, a one-line reply is plenty.\n\n{Your name}",
      },
      {
        name: "The new branch",
        when: "They've opened in a new area and the new location isn't showing up in local search.",
        subject: "marketing for the {their new location} branch",
        body:
          "Hi {First name},\n\nI read that {Company} opened in {their new location}. The new branch has a Google profile, but it has {the problem with it}, and when I searched '{their service} {their new location}' it didn't appear yet.\n\nWe help multi-site businesses launch new locations: local search, a launch ad budget and reviews from the first customers.\n\nIs anyone looking after marketing for the new branch?\n\nIf that's taken care of, please disregard this, and I hope the branch has a strong first month.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "a quick win for {Company}",
      body:
        "Hi {First name},\n\nSince I wrote, I noticed {the new observation}. It's a small fix you could make yourselves this week, no agency needed.\n\nI'll leave it there. If you'd ever like a second opinion on your marketing, I'm happy to help.\n\n{Your name}",
    },
    subjectLines: [
      "tracking on your instagram ads",
      "a one-page snapshot of {Company}",
      "marketing for the {their new location} branch",
      "the gap in your google profile",
      "which ads bring your bookings?",
      "{Company}'s online presence",
    ],
    mistakes: [
      "Listing every service you offer. Pick the one that fits their visible gap; the rest can come later.",
      "Emailing five people at the same company. It looks like a campaign, and they will compare notes.",
      "Using 'ROI' and 'growth hacking' in the opener. Describe the problem in their words: 'you can't tell which ads bring bookings'.",
      "Sending a generic audit PDF. Prospects can tell when a report was generated without anyone looking at their business.",
    ],
    faq: [
      {
        q: "Should a digital marketing agency niche down for cold email?",
        a: "It helps a lot. Writing to dental clinics or Shopify fashion brands lets you use their language, spot their usual gaps and show relevant work. A generalist agency can still niche its outreach: choose one industry for a month, write emails for it, and see who replies. You don't have to change your whole website to do that.",
      },
      {
        q: "How many companies should we email each week?",
        a: "Fewer than you might think, if each email is researched. A small agency doing proper checks might write a few dozen good emails a week; hundreds of generic ones tend to hurt your sender reputation and your name. DealInSec can research companies, show dated evidence with sources and draft a first message, but you still review and send each one yourself.",
      },
      {
        q: "Who should we contact at a small business?",
        a: "The owner, in most businesses under twenty people. In bigger companies, the marketing manager or head of growth, if there is one. LinkedIn and the About page usually make this clear. If you can only find a general address, write a short note asking who handles marketing, rather than sending the full pitch to an inbox nobody owns.",
      },
    ],
    metaDescription:
      "Cold email templates for digital marketing agencies: first emails built on one visible gap, like missing tracking or a new branch, plus a snapshot offer.",
  },
  {
    slug: "bookkeepers",
    plural: "Bookkeepers",
    service: "bookkeeping",
    intro:
      "Bookkeeping is a trust purchase. Nobody hands their bank feeds to a stranger because of one email, so a cold email's job is narrower: show you understand where they are, and make a first conversation easy. The best signals are about growth and strain. A business hiring its first accounts assistant, opening a second site, or taking on lots of staff is producing more transactions than the owner can comfortably handle. Public company registers, such as Companies House in the UK, also show incorporation dates and when accounts are due. Mention what you saw factually and without judgment, because finances feel personal. Never hint that you've seen their private numbers. Offer something practical, like a month-end checklist, and keep the jargon out.",
    idealClients: [
      { type: "Growing trades and construction firms", why: "Job costing, subcontractor payments and materials make the books complicated quickly." },
      { type: "Restaurants and cafes", why: "Daily takings, tips, supplier invoices and payroll pile up fast in a business with tight margins." },
      { type: "Ecommerce sellers on several marketplaces", why: "Payouts from different platforms, refunds and fees are tedious to reconcile." },
      { type: "Agencies and consultancies", why: "Project billing, contractor payments and expense claims need regular attention as they grow." },
      { type: "Small charities and community groups", why: "They need tidy records for trustees and funders but often rely on volunteers." },
    ],
    signals: [
      { signal: "They're hiring an accounts or admin assistant", check: "Check their careers page, Indeed or LinkedIn jobs for bookkeeping, accounts or finance admin roles." },
      { signal: "Company filings look late", check: "Where there's a public register, such as Companies House in the UK, look up the company and read the accounts due date." },
      { signal: "They're growing quickly", check: "Look for new locations, several open roles or news of new contracts on their site and LinkedIn." },
      { signal: "They've just started trading", check: "Check the incorporation date on the public register, or look for a 'we're open' announcement." },
      { signal: "They're changing accounting software", check: "Look for job ads or posts that mention moving to Xero, QuickBooks or a similar tool." },
    ],
    templates: [
      {
        name: "The accounts assistant job ad",
        when: "They're advertising a part-time accounts or finance admin role.",
        subject: "your accounts assistant role",
        body:
          "Hi {First name},\n\nI saw {Company} is advertising for a part-time accounts assistant. Congratulations on the growth behind it.\n\nI'm a bookkeeper working with {their industry} businesses, and some clients start with me while they decide whether they need someone in-house. It can cost less than a hire for the same work, and there's no notice period if you change your mind.\n\nWould it be worth comparing the two before you hire?\n\nIf you'd rather keep it in-house, that's a perfectly good choice and I won't email again.\n\n{Your name}",
      },
      {
        name: "A free month-end checklist",
        when: "They've just added a second site or a lot more activity.",
        subject: "a month-end checklist for two sites",
        body:
          "Hi {First name},\n\nI'm a bookkeeper for restaurants and cafes. Since {Company} opened your second site, I thought a simple month-end checklist might help: the reconciliations, supplier statements and payroll checks that tend to slip when there are two sets of takings.\n\nIt's one page, written for owners rather than accountants, and it's yours to keep.\n\nShall I send it over?\n\nIf you already have a bookkeeper you're happy with, ignore this.\n\n{Your name}",
      },
      {
        name: "The newly registered company",
        when: "The company was registered recently and has just gone public with a website or opening.",
        subject: "setting up the books at {Company}",
        body:
          "Hi {First name},\n\nI noticed {Company} was registered on {the date}, and your website is now live. Congratulations on getting started.\n\nI help new businesses set up their books properly from the first month: choosing the software, connecting the bank, and a simple way to keep receipts. That's far easier than untangling a year of records later.\n\nWould a short call about setting things up be useful?\n\nIf an accountant is already handling it, no reply needed.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "the checklist, in case it helps",
      body:
        "Hi {First name},\n\nI didn't want to just repeat myself, so here's the item from that checklist that's easiest to forget: {the tip}. It takes about ten minutes at month end.\n\nIf you're not looking for a bookkeeper, that's fine; I won't write again.\n\n{Your name}",
    },
    subjectLines: [
      "your accounts assistant role",
      "a month-end checklist for two sites",
      "setting up the books at {Company}",
      "bookkeeping before you hire",
      "receipts, payroll and two sites",
      "a question about your bookkeeping",
    ],
    mistakes: [
      "Pointing out overdue filings in a way that sounds like a threat. State it gently, or don't mention it at all.",
      "Asking for access to their accounts in the first email. Trust comes first, and the request may look like phishing.",
      "Using terms like 'accruals' and 'reconciliation' without explanation. Owners hire bookkeepers so they don't have to learn those words.",
      "Writing to settled sole traders who clearly use an accountant already. Look for businesses in transition instead.",
    ],
    faq: [
      {
        q: "Is it okay to mention a company's late filings in a cold email?",
        a: "It's public information, but it's sensitive. If you mention it, keep it short and kind, such as noting the accounts appear to be due and offering help. Never imply penalties or legal trouble you can't be sure of, and remember that an accountant may already be dealing with it. Many bookkeepers prefer to lead with a growth signal instead.",
      },
      {
        q: "What software should I say I work with?",
        a: "Name the one or two you know well, ideally those common among your target clients, such as Xero, QuickBooks or a local alternative. Clients who already use one want to know you won't make them switch. If they don't have software yet, being able to recommend one and set it up is part of what you're offering.",
      },
      {
        q: "How do I get a stranger to trust me with their finances?",
        a: "Show that you're real and careful: a full name, a business address or registration, professional membership if you have one, and a website that explains how you handle data. Ask for nothing sensitive in the first emails. A small, low-risk first step, like a one-off clean-up, lets them see your work before committing.",
      },
    ],
    metaDescription:
      "Cold email templates for bookkeepers: first emails for a business hiring an accounts assistant, opening a second site or newly registered, and a checklist.",
  },
  {
    slug: "virtual-assistants",
    plural: "Virtual assistants",
    service: "virtual assistance",
    intro:
      "Virtual assistance is bought by busy people, which is both the opportunity and the problem: they're the least likely to read a long email. Keep it short and make the help concrete. 'I can take admin off your plate' is too vague to act on. 'Your booking page shows no free slots for three weeks, and I manage calendars for consultants' is something a founder can picture. Good signals are public signs of an owner stretched thin: a contact page warning that replies take a week, a speaking schedule with nobody handling logistics, an administrator role that has been advertised for a month. Say which tasks you'd take, how you'd cover their time zone, and how you keep information confidential. Then offer one small task as a test.",
    idealClients: [
      { type: "Solo consultants and coaches", why: "They sell their time, so every hour of scheduling and invoicing is an hour they can't bill." },
      { type: "Founders of small startups", why: "They juggle investors, hiring and customers, and their inboxes overflow quickly." },
      { type: "Busy speakers and authors", why: "Travel, event logistics and correspondence need someone organised in the background." },
      { type: "Estate agents and brokers", why: "Viewings, paperwork and follow-up calls take hours away from selling." },
      { type: "Small agencies", why: "Project coordination, client onboarding and timesheets are easy to hand over." },
    ],
    signals: [
      { signal: "The contact page warns of slow replies", check: "Read their contact and FAQ pages for a note about response times or a backlog." },
      { signal: "Their booking calendar is full or confusing", check: "Open their booking link and see how far ahead the first free slot is, and whether time zones are clear." },
      { signal: "They speak, travel or host a podcast often", check: "Check their events page, podcast feed or LinkedIn for a busy schedule." },
      { signal: "They're hiring an administrator or office manager", check: "Look on LinkedIn jobs, Indeed or their careers page for admin roles." },
      { signal: "Routine tasks are visibly behind", check: "Look for an 'upcoming events' page listing past events, a newsletter that stopped, or reviews nobody answered." },
    ],
    templates: [
      {
        name: "The full calendar",
        when: "Their public booking link shows no availability for weeks.",
        subject: "your next free call slot",
        body:
          "Hi {First name},\n\nI clicked the booking link on your website, and the first free slot for a discovery call is {the date}, about three weeks away. Some of the people who'd book with you might not wait that long.\n\nI'm a virtual assistant for consultants. I manage calendars, find space for urgent calls and handle the back-and-forth by email.\n\nWould a few hours of calendar help each week be useful?\n\nIf your schedule is full on purpose, I understand completely, and I'll leave it there.\n\n{Your name}",
      },
      {
        name: "One task, done free",
        when: "Small public signs suggest their admin is piling up.",
        subject: "one task, done free",
        body:
          "Hi {First name},\n\nI'm a virtual assistant working with independent consultants. Your events page still lists {the past event} as upcoming, and your last newsletter went out in {the month}, which made me wonder whether admin is stacking up.\n\nIf you send me one task you've been putting off, such as tidying a spreadsheet or drafting replies, I'll do it free so you can see how I work.\n\nWould you like to try that?\n\nIf not, that's absolutely fine.\n\n{Your name}",
      },
      {
        name: "The second venture",
        when: "They've started a new business or project alongside the existing one.",
        subject: "admin for {their new venture}",
        body:
          "Hi {First name},\n\nI saw you've launched {their new venture} alongside {Company}. Running two things at once usually means the admin doubles before the revenue does.\n\nI support founders at that stage with inbox management, scheduling, supplier follow-ups and bookkeeping prep. I work {your working hours}, which overlaps with your mornings.\n\nWould it help to hand some of that over while the new venture finds its feet?\n\nIf you've already got support in place, no need to reply.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "three tasks i could take this week",
      body:
        "Hi {First name},\n\nTo make my offer more concrete, here are three things I could take on next week, based on what's public: {task one}, {task two} and {task three}.\n\nIf none of them would help, that's useful to know too, and this will be my last message.\n\n{Your name}",
    },
    subjectLines: [
      "your next free call slot",
      "one task, done free",
      "admin for {their new venture}",
      "help with your calendar",
      "three tasks for next week",
      "inbox help for {Company}",
    ],
    mistakes: [
      "Offering 'any admin task'. Busy people can't decide what to hand over, so suggest specific tasks.",
      "Hiding where you're based. Say your time zone and working hours up front; it's the first thing they'll wonder about.",
      "Skipping confidentiality. Explain how you'd handle logins and private information before they have to ask.",
      "Writing long emails to people who are short on time. If it doesn't fit on a phone screen, cut it.",
    ],
    faq: [
      {
        q: "How do I reassure clients about access to their accounts?",
        a: "Explain your process before they ask. Use a password manager that lets them share access without revealing passwords, ask for delegated access to inboxes and calendars rather than their own login, and offer to sign a confidentiality agreement. Being specific about these steps shows you take it seriously, which is often what wins over a cautious founder.",
      },
      {
        q: "Should I mention my rates in the first email?",
        a: "Usually not. It's too early, and the right package depends on what they need. You can mention that you work in small monthly blocks of hours, so they know it's flexible. If they reply asking about price, give a clear answer straight away; vagueness about money makes people nervous.",
      },
      {
        q: "Do time zones matter to clients?",
        a: "Yes, and they can work in your favour. An assistant several hours ahead can clear the inbox before a client starts their day. State your working hours in their time zone and how quickly you answer urgent messages. Clients mainly want to know there's a predictable overlap and a clear way to reach you.",
      },
    ],
    metaDescription:
      "Cold email templates for virtual assistants: short first emails built on a full calendar, stacked-up admin or a new venture, plus a free task offer.",
  },
  {
    slug: "translators",
    plural: "Translators",
    service: "translation",
    intro:
      "Translation is easiest to sell by cold email when you can show the gap between where a business sells and the languages it speaks. A shop that ships to Germany with an English-only checkout, a manufacturer exhibiting at a trade fair in Spain with brochures only in English, a site with a language switcher that sends French visitors to half-translated pages. Those are facts the owner can check in a minute. If their site is machine-translated, quote one phrase that reads oddly, kindly and briefly, and explain how a native reader takes it. Say which language pair and subjects you work in, because specialism matters more than the number of languages. Offer a short sample on their own text, and write in the language their team uses.",
    idealClients: [
      { type: "Ecommerce shops shipping abroad", why: "Customers buy more confidently in their own language, especially at checkout and in returns policies." },
      { type: "Manufacturers and exporters", why: "Technical sheets, manuals and safety information need accurate, specialist translation." },
      { type: "Software companies entering new markets", why: "Interface text, help articles and onboarding emails need localising, not just translating." },
      { type: "Law firms and immigration consultants", why: "Documents need careful, sometimes certified, translation for courts and authorities." },
      { type: "Tourism and hospitality businesses", why: "Visitors from abroad book more easily when the site and menus speak their language." },
    ],
    signals: [
      { signal: "Their site is in one language but they ship to or have offices in other countries", check: "Read the shipping page, footer addresses and contact page for other countries." },
      { signal: "Translated pages read like machine translation", check: "If you read the language, open their translated pages and look for literal or inconsistent phrases." },
      { signal: "The language switcher is broken or partial", check: "Switch languages on three different pages and see whether the content actually changes." },
      { signal: "They're exhibiting at an international trade fair", check: "Search the fair's exhibitor list for their name and see which countries the visitors come from." },
      { signal: "They're hiring for a new country", check: "Look for job ads in other countries or languages on LinkedIn and their careers page." },
    ],
    templates: [
      {
        name: "Shipping abroad, English only",
        when: "They sell to a country whose language their site doesn't offer.",
        subject: "selling in {the country}",
        body:
          "Hi {First name},\n\nI noticed {Company} ships to {the country}, but the shop, checkout and returns page are only in English. Buyers who are less confident in English may hesitate on exactly those pages.\n\nI'm a professional {language} translator specialising in ecommerce. Translating your best-selling product pages and the checkout text is often a manageable first step.\n\nAre sales in {the country} something you're working to grow?\n\nIf it's not a priority market, tell me and I'll leave it there.\n\n{Your name}",
      },
      {
        name: "A sample on their own text",
        when: "Their translated pages contain phrases a native speaker would find odd.",
        subject: "a {language} sample for {Company}",
        body:
          "Hi {First name},\n\nI'm a native {language} translator for technical and industrial companies. I read the {language} version of your {product} page, and a few phrases, such as '{the awkward phrase}', read like machine translation to a native speaker.\n\nI'd be happy to translate the first paragraph of that page properly, free, so you can compare the two with a colleague or customer.\n\nWould that be useful?\n\nIf the current translation is serving you well, there's no need to reply.\n\n{Your name}",
      },
      {
        name: "Before the trade fair",
        when: "They're exhibiting abroad and their materials exist in one language only.",
        subject: "materials for {the trade fair}",
        body:
          "Hi {First name},\n\nI saw {Company} is exhibiting at {the trade fair} in {the city}. Your brochure and product sheets online are in English only, and many visitors there are likely to prefer {language}.\n\nI translate sales and technical materials for exhibitors, and I can work to the printer's deadline.\n\nAre you planning translated materials for the stand?\n\nIf it's sorted, or not needed this year, no problem, and I hope the fair goes well for you.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "one more phrase on your {language} pages",
      body:
        "Hi {First name},\n\nOne more example since my last email: on your {page}, '{the phrase}' would usually be read as {what it means to a native reader}, which isn't what you intend.\n\nI won't keep pointing things out. If you'd like a proper review of the page someday, just reply.\n\n{Your name}",
    },
    subjectLines: [
      "your checkout in {language}",
      "a {language} sample for {Company}",
      "materials for {the trade fair}",
      "the {language} version of your site",
      "selling in {the country}",
      "one phrase on your product page",
    ],
    mistakes: [
      "Listing every language you've ever studied. Clients trust a specialist in one or two pairs and a subject area.",
      "Pointing out errors in a language you don't speak natively. You'll lose credibility if a native speaker disagrees.",
      "Mocking a machine translation. The person who chose it may have done their best on a budget; explain the risk instead.",
      "Writing in a language the reader doesn't work in. Check what language their team uses before you write.",
    ],
    faq: [
      {
        q: "Should I email a prospect in their language or in English?",
        a: "In the language their team works in, which isn't always the language of the market you want to help with. A German exporter's marketing manager might prefer German, even when the subject is Spanish translations. Check their website, job ads and LinkedIn posts. If in doubt, a short email in English with one line in their language can work.",
      },
      {
        q: "How do I show quality to someone who can't read the target language?",
        a: "Give them a way to check that doesn't depend on trusting you: suggest they show the sample to a native-speaking customer, colleague or distributor. You can also explain one phrase from their current translation and what a native reader would understand by it. Credentials, such as membership of a professional association, help too.",
      },
      {
        q: "Are certified translations worth offering?",
        a: "If you're qualified and your country allows it, yes, especially for legal, immigration and academic clients, who often need them for official use. What counts as certified varies by country, so state clearly what your certification covers and where it's accepted. For marketing and ecommerce work, subject knowledge matters more than certification.",
      },
    ],
    metaDescription:
      "Cold email templates for translators: first emails for a business that ships abroad in one language, has machine-translated pages or is going to a trade fair.",
  },
  {
    slug: "ai-automation-consultants",
    plural: "AI automation consultants",
    service: "AI automation",
    intro:
      "AI automation is crowded with hype, and many owners have already received emails promising to 'automate everything with AI'. The ones that get answered are modest and concrete. Look for a manual process the business exposes in public: an order form that's a PDF to print and email back, a job ad for data entry, a 'we reply within 48 hours' note on a busy contact page, a support page that answers the same question five ways. Then describe one automation that would remove a specific step, in plain words, without promising headcount savings. Owners care about what changes on Monday morning. Be honest about limits: what still needs a person, what it costs to run, and what happens when it gets something wrong.",
    idealClients: [
      { type: "Service businesses with heavy enquiry volume", why: "Sorting, answering and routing the same questions takes staff hours every day." },
      { type: "Distributors and wholesalers taking orders by email", why: "Orders arrive as PDFs and emails and get typed into a system by hand." },
      { type: "Recruitment agencies", why: "Screening CVs, scheduling interviews and updating candidates involve many repetitive steps." },
      { type: "Accounting and legal practices", why: "Document intake, data extraction and client reminders are repetitive and rule-based." },
      { type: "Ecommerce support teams", why: "Order-status and returns questions repeat endlessly and suit careful, checked automation." },
    ],
    signals: [
      { signal: "They take orders or applications by PDF or email", check: "Look on their ordering, application or 'work with us' page for downloadable forms." },
      { signal: "They're hiring for data entry or order processing", check: "Search their careers page and job boards for data entry, order processing or admin roles." },
      { signal: "The contact page warns of slow replies", check: "Read their contact and FAQ pages for response-time notes or 'due to high demand' messages." },
      { signal: "The same questions appear everywhere", check: "Read their FAQ, reviews and social comments for repeated questions about orders, hours or prices." },
      { signal: "They use tools that connect easily", check: "Run their site through Wappalyzer or BuiltWith for platforms like Shopify or Calendly." },
    ],
    templates: [
      {
        name: "The PDF order form",
        when: "Trade customers order by emailing back a form, and someone retypes it.",
        subject: "the pdf order form on your site",
        body:
          "Hi {First name},\n\nI noticed {Company}'s trade customers order by downloading a PDF form and emailing it back, and your careers page lists an order processing role.\n\nI build automations for wholesalers that read incoming order emails and attachments and enter them into the system for a person to check and approve. Your team still reviews every order; they just stop retyping them.\n\nWould it be worth a short call to see whether that fits how you work?\n\nIf the current process suits you, just say and I won't follow up.\n\n{Your name}",
      },
      {
        name: "A free process map",
        when: "Their website shows a client intake with several manual handovers.",
        subject: "a flowchart of your client intake",
        body:
          "Hi {First name},\n\nI'm an automation consultant. From your website, it looks like a new client at {Company} goes through {the steps you saw} before anyone books a call, with several handovers by email.\n\nI've drawn that as a simple flowchart, marking the two steps that could be automated safely and the ones I'd leave to people. It's one page, and you can keep it.\n\nCan I send it?\n\nIf this isn't something you're exploring, a short 'no thanks' is completely fine.\n\n{Your name}",
      },
      {
        name: "Support after growth",
        when: "They've grown and their support page now warns of slower replies.",
        subject: "support replies at {Company}",
        body:
          "Hi {First name},\n\nI saw {Company} has {their recent growth}, and your support page now says replies take up to {the response time}. That often happens when enquiries grow faster than the team.\n\nI help small support teams draft answers to common questions automatically, with a person approving each reply before it goes out, so the tone and accuracy stay yours.\n\nWould it help to talk through which questions take the most time?\n\nIf you'd rather keep everything manual, that's a fair choice and I'll leave it there.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "what it would cost to run",
      body:
        "Hi {First name},\n\nA question people often have after an email like mine is the running cost. For a setup like the one I described, the main costs are {the tools involved}, and I'd give you a fixed estimate before any work starts.\n\nIf automation isn't for you right now, no problem. This is my last email.\n\n{Your name}",
    },
    subjectLines: [
      "the pdf order form on your site",
      "a flowchart of your client intake",
      "support replies at {Company}",
      "retyping orders by hand",
      "one step i'd automate",
      "the order processing role",
    ],
    mistakes: [
      "Promising to 'replace your team'. Owners worry about their staff and their customers, so talk about removing a tedious step.",
      "Naming models and frameworks. 'GPT agent with RAG' means nothing to a wholesaler; describe what happens to the order email.",
      "Hiding the failure cases. Say what happens when the automation is unsure, and who checks it.",
      "Automating a process before understanding it. Ask how it works today before proposing anything.",
    ],
    faq: [
      {
        q: "How do I avoid sounding like every other AI pitch?",
        a: "Be specific and modest. Name one process you saw on their site, describe one step you'd remove, and say clearly that a person still checks the output. Leave out words like 'revolutionise' and claims about saving a fixed number of hours. Owners who've seen a lot of AI hype tend to trust the consultant who talks about limits.",
      },
      {
        q: "Should I build a demo before emailing?",
        a: "A small one can help, if it uses public information: a flowchart of their intake, or a short screen recording of an automation reading an example order like theirs. Don't feed their customers' data or private documents into any tool without permission. Keep the demo short and mention it in the email instead of attaching it.",
      },
      {
        q: "Can AI tools help me find automation clients?",
        a: "They can speed up the research, as long as a person stays in charge of what's sent. DealInSec, for example, researches companies, checks each one's own website, shows dated evidence with sources and drafts a first message, which you read, edit and send yourself. It doesn't send on its own or guarantee replies, and deciding who to contact is still your call.",
      },
    ],
    metaDescription:
      "Cold email templates for AI automation consultants: modest first emails built on a visible manual process, a free process map and a running-cost follow-up.",
  },
  {
    slug: "it-support",
    plural: "IT support providers",
    service: "IT support and managed services",
    intro:
      "IT support is sold on reliability and trust, so a cold email from a stranger starts at a disadvantage. What helps is pointing at something specific and public that suggests risk or friction, without scaremongering. A company whose staff use personal Gmail addresses, a domain with no DMARC record so anyone can send mail that appears to come from it, an office move announced on LinkedIn, a team that has doubled in a year with no IT role on the payroll. Each can be checked with free tools in a minute. Explain the finding calmly, say what it means for the business, and offer a short, no-obligation review. Never imply they've been hacked, and never test their systems without permission. Established local offices are often the best fit.",
    idealClients: [
      { type: "Professional service firms", why: "Accountants, solicitors and architects hold sensitive client data and can't afford downtime." },
      { type: "Medical and dental practices", why: "Patient systems, imaging and phones all need to work every day, under strict privacy rules." },
      { type: "Growing offices of roughly 10 to 50 people", why: "They've outgrown 'the person who's good with computers' but can't justify a full IT team." },
      { type: "Companies moving or opening offices", why: "Networks, phones, printers and security all have to be ready on a fixed date." },
      { type: "Schools and charities", why: "Tight budgets and many shared devices make reliable, simple support valuable." },
    ],
    signals: [
      { signal: "Staff use personal email addresses", check: "Look at the contact and team pages for Gmail, Outlook.com or Yahoo addresses." },
      { signal: "Their domain has no DMARC or SPF record", check: "Enter their domain in a free DNS checker such as MXToolbox and read the DMARC and SPF results." },
      { signal: "They're moving office", check: "Check LinkedIn posts, their news page and Google Maps for a new address or a 'we're moving' note." },
      { signal: "They've grown without an IT role", check: "Compare their headcount on LinkedIn over time and look for IT jobs on their careers page." },
      { signal: "Their website shows certificate warnings", check: "Load the site and check the padlock and the certificate's expiry date in the browser." },
    ],
    templates: [
      {
        name: "The missing DMARC record",
        when: "A free DNS lookup shows their domain has no DMARC policy.",
        subject: "email security for {Company}",
        body:
          "Hi {First name},\n\nI looked up {Company}'s domain in a free email checker, and it has no DMARC record. In plain terms, that makes it easier for someone to send email that looks like it comes from your firm, for example a fake invoice to a client.\n\nI run a small IT support company for {their industry} practices. Setting this up is usually quick and doesn't interrupt anyone's work.\n\nWould you like me to explain the fix to whoever manages your email?\n\nIf someone's already on it, please ignore this.\n\n{Your name}",
      },
      {
        name: "A free IT health check",
        when: "Several public checks turn up small issues, one of them worth acting on soon.",
        subject: "a one-page it health check",
        body:
          "Hi {First name},\n\nI provide IT support for small offices in {their city}. Using only public information, I put together a short health check for {Company}: your website certificate, email security records and domain renewal date. One item, {the main finding}, is worth looking at soon.\n\nThe summary is one page in plain English, and it's free whether or not you need support.\n\nShall I send it to you or to the person who looks after your IT?\n\nIf you're well covered, no reply needed.\n\n{Your name}",
      },
      {
        name: "Before the office move",
        when: "They've announced a move to new premises in the coming weeks.",
        subject: "the it side of your office move",
        body:
          "Hi {First name},\n\nI saw on LinkedIn that {Company} is moving to {their new office} next month. Congratulations on the bigger space.\n\nOffice moves are where IT tends to go wrong: internet lines can take weeks to install, phone numbers need porting, and printers never quite reconnect. I plan and run moves for offices your size so everyone can work from day one.\n\nHas anyone taken on the IT side of the move yet?\n\nIf it's covered, I'll leave you to it and wish you a smooth move.\n\n{Your name}",
      },
    ],
    followUp: {
      subject: "one more check for {Company}",
      body:
        "Hi {First name},\n\nAfter writing last time, I looked at one more public detail: {the second finding}. It isn't urgent, but it's easy to fix while you're looking at the first.\n\nI won't keep emailing. If you'd like a hand at any point, just reply to this thread.\n\n{Your name}",
    },
    subjectLines: [
      "email security for {Company}",
      "a one-page it health check",
      "the it side of your office move",
      "staff email addresses on your site",
      "your website certificate",
      "it support as you grow",
    ],
    mistakes: [
      "Using fear. Phrases like 'you're about to be hacked' read as a scam and get deleted.",
      "Running scans or login attempts against their systems. Check only what's public, and ask before anything deeper.",
      "Opening with a long list of certifications and vendors. Lead with their problem and put credentials in your signature.",
      "Pitching a full managed contract first. A one-off fix or a move project is an easier yes and shows how you work.",
    ],
    faq: [
      {
        q: "What can I check about a company's IT without permission?",
        a: "Only what's public: their website certificate, DNS records such as SPF and DMARC, which email provider their MX records point to, and anything they post about offices, staff and tools. Avoid port scans, login pages and vulnerability scanners on systems you don't manage, since running them without permission may be illegal where you or they are. If a finding needs deeper testing, ask first.",
      },
      {
        q: "Should I mention a security weakness in a cold email?",
        a: "Yes, if it's public and you explain it calmly, like a missing DMARC record. Don't publish it, don't share it with anyone else, and don't exaggerate the risk. Offer the fix rather than a scare story. If you find something serious, such as exposed data, consider reporting it through their security contact instead of using it as a sales opener.",
      },
      {
        q: "Who should I contact at a firm without an IT person?",
        a: "The managing partner, practice manager or office manager. In small firms, IT usually falls to whoever runs operations, and they feel the pain when things break. The About page or LinkedIn will often show who that is. Keep the email non-technical, since they're unlikely to be an IT specialist.",
      },
    ],
    metaDescription:
      "Cold email templates for IT support providers: calm first emails built on public checks like a missing DMARC record or an office move, and a health check.",
  },
];
