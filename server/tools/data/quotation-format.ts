/**
 * "{Profession} quotation format" pages (India), one per PROFESSION_SPECS slug, in the same order.
 * Only the quoting-specific content lives here; SAC code, GST rate and sample line items come from
 * server/tools/programmatic.ts. Every field is written for its own profession (see types.ts for the rules).
 */
import type { QuotationSpec } from "./types";

export const QUOTATION_SPECS: QuotationSpec[] = [
  {
    slug: "photographers",
    intro:
      "Couples and families rarely choose a wedding photographer on price alone, but they do line up two or three quotes side by side. What they compare is coverage: how many days and functions, how many shooters, whether candid and traditional are both in, and when the edited photos arrive. Write those down before any number. Then fix the dates and cities, because a booking is only real once the date is held against an advance. Most arguments after a wedding are about things the quote never mentioned: the album, the drone, travel to a second city, or how many photos get edited. A quote that names each of these, with its own line and price, is easier to say yes to and much harder to argue with later.",
    scopeIncludes: [
      "Each function covered (haldi, mehendi, sangeet, wedding, reception) with its date, venue and hours",
      "Number of photographers and videographers on each day, and who shoots candid versus traditional",
      "Number of edited photos delivered, and how the full unedited set is shared",
      "Highlight film and full-length video, with their expected running time",
      "Album details: number of sheets, size, cover type and number of copies",
      "Delivery timeline for the online gallery, the film and the printed album",
    ],
    exclusions: [
      "Travel, stay and food for the team when a function is outside your city",
      "Extra albums, parent albums, frames and canvas prints",
      "Drone coverage unless listed, and any venue permission it needs",
      "Extra hours beyond the agreed coverage on any function",
      "A hard drive for raw footage, which the client supplies or pays for",
    ],
    advanceNorm:
      "Many photographers hold a date only against a booking advance, with a second payment on the wedding day and the balance before the album and final film are handed over. Say plainly whether the advance is refundable if the date is cancelled.",
    validityDays: 15,
    validityWhy:
      "Wedding dates in season get booked fast, so a short validity lets you release the date if the couple goes quiet.",
    revisionsNote:
      "Say how many rounds of changes the couple gets on the album layout and the film edit, and that re-editing a function from scratch is charged as new work.",
    faq: [
      {
        q: "Should a wedding photography quote give one package price or a price per function?",
        a: "Give both if you can. A package total is easy to compare, but a per-function breakdown shows the couple what they are paying for and lets them drop the sangeet or add a pre-wedding shoot without a fresh negotiation. It also protects you if one function is postponed, because you already have a price for each day written down.",
      },
      {
        q: "How do I quote for a wedding in another city?",
        a: "Quote your coverage fee as usual, then add travel and stay as separate lines, either as a fixed amount or at actuals with receipts. Name who books the train or flight tickets and the hotel, and how many of your team travel. Couples often assume travel is included when it is not mentioned, so silence on this point usually becomes your cost.",
      },
      {
        q: "Is the quotation the same as the booking confirmation?",
        a: "Not quite. The quotation is your offer: coverage, deliverables, price and terms. The booking is confirmed when the couple accepts it in writing and pays the advance. Keep the accepted quote, the advance receipt and any WhatsApp message where they agreed, since together they show what was promised if questions come up months later at delivery.",
      },
    ],
    metaDescription:
      "Photography quotation format for India: list functions, shooters, edited photos, album and travel, take a date-blocking advance and avoid delivery disputes.",
  },
  {
    slug: "graphic-designers",
    intro:
      "Design clients in India often ask for a logo 'quickly' and only later discover they wanted a whole brand. A good quote stops that drift before it starts. Before you price, ask what the work is for: a new shop board, a packaging launch, an Instagram page. Then write the deliverables as a list the client can tick: how many concepts, how many revision rounds, which file formats, and who owns the final artwork. Clients compare designers on portfolio first and then on what the quote promises, so a short, exact scope looks more professional than a long one. Price add-ons such as extra concepts or print adaptations upfront, so the client sees the cost of asking for more before they ask.",
    scopeIncludes: [
      "Number of initial concepts and how many directions will be developed further",
      "Revision rounds included at each stage, concept and final",
      "Final file formats: editable source files, print-ready PDF, PNG and SVG",
      "Usage rights, and when ownership of the final artwork passes to the client",
      "Sizes and adaptations covered, for example one brochure size or three social formats",
    ],
    exclusions: [
      "Stock photos, paid fonts and illustration licences bought for the project",
      "Printing, proof prints and coordination with the printer",
      "Copywriting, translation or content the client is expected to supply",
      "New concepts after a direction has been approved",
    ],
    advanceNorm:
      "Designers commonly ask for part of the fee before the first concept and the rest before releasing final source files. For a monthly creative retainer, the month is usually paid at the start.",
    validityDays: 30,
    validityWhy:
      "Design briefs often sit with a business owner or partner for a few weeks, and a month gives them time without leaving your price open forever.",
    revisionsNote:
      "Define a revision as changes to an approved concept, such as colour, text or layout tweaks, and treat a request for a fresh idea as a new concept at the add-on rate.",
    faq: [
      {
        q: "Should I hand over source files as part of the quoted price?",
        a: "Decide and write it down, because this is one of the most common arguments in design work. Some designers include open files in the fee, others price them separately or release them only after full payment. Either is fine if the quote says so. Clients who plan to make edits in-house later usually want source files, so ask early.",
      },
      {
        q: "How do I quote when the client cannot explain what they want?",
        a: "Offer a small paid discovery step first: a short call, a mood board and one rough direction, priced on its own. Once the client reacts to something real, you can quote the full project with far more confidence. This also filters out buyers who only want free ideas to pass on to a cheaper designer.",
      },
      {
        q: "Do I quote a logo and a brand kit as separate items?",
        a: "Yes, list them separately even if you offer them together. A logo is one mark with its variations. A brand kit adds colours, typography, usage rules and sample applications. Separate lines show the client what the bigger package adds, and let them start with the logo now and come back for the rest later without reopening the price.",
      },
    ],
    metaDescription:
      "Graphic design quotation format for India: concepts, revision rounds, file formats, usage rights and add-on prices, so a logo does not become a free brand.",
  },
  {
    slug: "web-developers",
    intro:
      "A website quote is where most scope creep is born. The client says 'a simple site like that one', and three months later you are building a login system. So start by writing down pages, features and integrations in plain words, and say what the client must supply: content, images, logins and payment gateway accounts. Clients usually compare developers on timeline and on what happens after launch, so name the milestones and the support window. Separate the build from the yearly costs. Domain, hosting, paid plugins and maintenance recur, and a client who thought they were paying once will feel misled. If the brief is still fuzzy, quote a short discovery phase first and price the build after it.",
    scopeIncludes: [
      "Pages and templates to be built, listed by name",
      "Features and integrations, such as contact forms, a payment gateway or WhatsApp chat",
      "Browsers and devices you will test on before handover",
      "Milestones, and what the client approves at each one",
      "A free bug-fix window after launch, with its length in days",
      "Handover: admin access, source code and a short training call",
    ],
    exclusions: [
      "Domain, hosting, SSL, paid themes, plugins and third-party API charges",
      "Writing content, sourcing photos or entering products for the client",
      "Features not listed, which are quoted separately as change requests",
      "Maintenance and updates after the bug-fix window, unless a maintenance plan is added",
      "Delays caused when content or approvals from the client arrive late",
    ],
    advanceNorm:
      "Many developers split the fee into milestones: an advance to start, a payment when the design or a working build is approved, and the balance before going live or handing over code.",
    validityDays: 30,
    validityWhy:
      "Website decisions often need a partner's or manager's approval, and tool and plugin costs can change within a few weeks.",
    revisionsNote:
      "Allow a set number of design revision rounds before development starts, and treat any new page, feature or change in logic after sign-off as a change request with its own price and date.",
    faq: [
      {
        q: "Should I quote a website at a fixed price or by the hour?",
        a: "A fixed price suits a clear brief with a known page and feature list, and clients in India usually prefer it. Hourly or daily billing suits open-ended work like a custom app or ongoing fixes. A common middle path is a fixed price for the defined build plus an hourly rate for anything added later, both written on the same quote.",
      },
      {
        q: "How do I stop the client from adding features after the quote is accepted?",
        a: "You cannot stop them asking, but you can make each addition visible. List every feature in the quote, and add a line saying anything else is a change request with its own price and timeline. When a new request arrives, send a short revised quote before doing the work. Clients accept this far more easily when it was agreed at the start.",
      },
      {
        q: "Do I include hosting and domain in my website quote?",
        a: "Show them, but as separate lines from your build fee, and say whether you buy them or the client does. Ideally the domain and hosting sit in the client's own name and account, so they are not stuck if you part ways. Mention that these renew every year, so the client is not surprised by the second-year bill.",
      },
    ],
    metaDescription:
      "Web development quotation format for India: pages, features, milestones, bug-fix window and yearly costs listed, so the build price stays the build price.",
  },
  {
    slug: "content-writers",
    intro:
      "Writing is easy to quote badly because clients think in 'articles' and writers think in words, research and rounds of edits. Before you put a price down, find out who the reader is, what each piece must achieve, and who approves it. Then quote in the unit that matches the job: per article for blogs, per page for website copy, per word for long documents, and a monthly fee for steady work. State a word range, not a single figure, and say whether research, keyword targeting, images and uploading are included. Clients comparing writers often pick the one whose quote shows they understood the brief, so repeat the topic and audience back to them in the scope.",
    scopeIncludes: [
      "Number of pieces, the word range for each, and the topic or page list",
      "Research depth, and whether interviews or subject-matter input are needed",
      "SEO elements covered, such as a target keyword, meta title and headings",
      "Rounds of edits per piece and the turnaround time for each round",
      "Delivery format: Google Doc, Word file or uploaded straight to the CMS",
    ],
    exclusions: [
      "Stock images, graphics and design work for the page",
      "Uploading, formatting or publishing on the website, unless listed",
      "Rewrites after the brief, angle or target keyword changes",
      "Guaranteed search rankings or traffic, which no writer controls",
    ],
    advanceNorm:
      "For one-off projects, writers commonly take part of the fee before starting and the rest on delivery of the final drafts. A monthly retainer is usually paid at the start of the month it covers.",
    validityDays: 14,
    validityWhy:
      "Content plans move with a client's launch or campaign dates, so a two-week validity stops your slot and rate being held open while their calendar shifts.",
    revisionsNote:
      "Include one or two rounds of edits within the original brief, and quote a change of topic, audience or keyword as a fresh piece rather than a revision.",
    faq: [
      {
        q: "Should I quote per word or per article?",
        a: "Per article is simpler for clients and works well for blogs of a known length. Per word suits long documents, reports, or projects where the final length is unclear. Whichever you pick, give a word range. Without one, a 'blog post' can quietly grow from a short read into a long guide at the same price.",
      },
      {
        q: "Does the quote need to promise SEO results?",
        a: "No, and it should not. You can promise what you control: keyword use, structure, headings, internal links and a meta description. Rankings depend on the site, the competition and time, so a line saying results are not guaranteed protects both sides. Clients who push hard for guarantees are often the ones who later dispute the bill.",
      },
      {
        q: "How do I quote a monthly content retainer?",
        a: "Fix the number of pieces, their word ranges and the delivery rhythm, such as two blogs every week. Say what happens to unused pieces at month end, whether they roll over or lapse, and how much notice either side gives to stop. A retainer with clear limits gives you steady income without becoming an open-ended writing job.",
      },
    ],
    metaDescription:
      "Content writing quotation format for India: pieces, word ranges, research, SEO, edit rounds and delivery, with no promise of rankings you cannot control.",
  },
  {
    slug: "consultants",
    intro:
      "Clients buy consulting on trust, but they approve it on paper, and that paper is usually your proposal or quote. Before pricing, agree on the problem in the client's own words and what a good outcome looks like. Then decide the engagement shape: a fixed-fee project with defined outputs, a monthly retainer with a set number of days or calls, or hourly advisory time. Write the deliverables as outputs, such as a diagnostic report or a workshop, rather than as effort. Name the people the client must make available and the data you need from them, because missing access is what stretches most engagements. A senior buyer comparing consultants looks for clarity on outcomes, timeline and who will actually do the work.",
    scopeIncludes: [
      "The problem statement and objectives agreed with the client",
      "Deliverables, such as a diagnostic report, roadmap, workshop or board deck",
      "Who from your side works on the engagement, and their role",
      "Number of meetings, site visits or advisory days included",
      "Timeline with review points where the client gives feedback",
    ],
    exclusions: [
      "Implementation of the recommendations, unless quoted as a separate phase",
      "Travel, stay and site-visit costs outside your city, billed at actuals",
      "Paid data, research reports, software licences or survey costs",
      "Extra workshops or meetings beyond the agreed number",
    ],
    advanceNorm:
      "Consultants commonly take an advance to start a project and bill the rest against milestones such as the diagnostic or the final report. Retainers are usually invoiced at the start of each month.",
    validityDays: 30,
    validityWhy:
      "Consulting decisions often pass through a founder, a board or a finance head, and a month allows for that without locking your calendar indefinitely.",
    revisionsNote:
      "Allow one review round on each written deliverable, and treat a change in the questions the engagement must answer as a new scope with a revised fee.",
    faq: [
      {
        q: "Should my quote be a full proposal or a one-page quotation?",
        a: "For a new client or a large engagement, a short proposal that restates the problem, approach and outcomes, followed by a clear fee table, works best. For a repeat client or a small advisory piece, a one-page quotation with scope, fee and terms is enough. Either way, the price and what it covers must be easy to find.",
      },
      {
        q: "How do I quote when the client asks for 'a few calls' of advice?",
        a: "Turn it into something countable. Offer a set number of calls or hours over a fixed period, priced as a block, with a rate for extra time. Say how quickly you reply between calls and whether written notes are included. Loose advisory work without limits is where consultants most often give away time for free.",
      },
      {
        q: "Can I quote a success fee or a fee linked to results?",
        a: "You can, but write the measure precisely: what counts as success, how it is checked, by when, and what you are paid if it is not met. Many consultants keep a base fee that covers their time and add a smaller result-linked portion. Vague success terms tend to turn into arguments when the time comes to pay.",
      },
    ],
    metaDescription:
      "Consulting quotation format for India: problem, deliverables, team, meetings, milestones and exclusions, for fixed-fee projects, retainers and advice.",
  },
  {
    slug: "video-editors",
    intro:
      "A video editing quote lives or dies on two numbers: how much raw footage you receive and how long the finished video will be. Ask for both before you price. Then ask about style. A talking-head YouTube edit, a fast Instagram reel and a cinematic wedding film take very different amounts of time, even at the same length. Clients compare editors on turnaround and on sample work, so say when the first cut arrives and how quickly you turn feedback around. Name who supplies music, fonts and stock clips, and whether the price assumes clean, organised footage. Footage that arrives as a jumble on a shared drive can double the sorting time before editing even starts.",
    scopeIncludes: [
      "Finished length or number of videos, and the aspect ratios delivered",
      "Raw footage volume the price assumes, in hours or gigabytes",
      "Edit elements covered: cuts, colour correction, sound clean-up, captions and basic titles",
      "Rounds of feedback on the first cut and the final cut",
      "Turnaround for the first cut and for each round of changes",
      "Export formats and resolution for each platform",
    ],
    exclusions: [
      "Licensed music, stock footage and paid fonts or templates",
      "Custom motion graphics or animation beyond basic titles",
      "Shooting, reshoots or voice-over recording",
      "Project files and raw backups, unless agreed in the quote",
    ],
    advanceNorm:
      "Editors commonly collect a share of the fee when footage is handed over, and the balance before the final full-resolution export is shared. For regular reels or YouTube work, a monthly batch is often paid upfront.",
    validityDays: 14,
    validityWhy:
      "Editing slots fill up around product launches and wedding season, so two weeks keeps your queue honest.",
    revisionsNote:
      "Count a revision as one round of notes on the current cut, and treat a new structure, a fresh music choice after approval, or added footage as new editing time.",
    faq: [
      {
        q: "Should I quote per finished minute or per project?",
        a: "Per finished minute works for long, repeatable formats like YouTube episodes or corporate videos with a steady style. Per project suits wedding films, ads and anything with heavy grading or graphics, where the time does not scale neatly with length. For short-form clients, a per-reel price or a monthly pack of reels is usually clearest.",
      },
      {
        q: "Who should pay for music licences?",
        a: "Say so in the quote. Either the client buys the track and sends it, or you buy it and add it as a separate line. Copyrighted songs used without a licence can get a video muted or taken down on YouTube and Instagram, so it is worth explaining this to clients who ask for a popular track.",
      },
      {
        q: "Do I give the client the project file?",
        a: "Many editors do not include project files by default, because they hold your working method, presets and organisation. If a client wants them, for example to make changes in-house, price that as an add-on and say which software version they open in. Writing this into the quote avoids an awkward request after the final payment.",
      },
    ],
    metaDescription:
      "Video editing quotation format for India: footage volume, finished length, edit elements, feedback rounds, turnaround and music licences, agreed upfront.",
  },
  {
    slug: "social-media-managers",
    intro:
      "Social media work is bought monthly, so your quote is really a description of one month. Spell out what that month contains: platforms, number of posts and reels, stories, community replies and the report at the end. Clients compare managers mostly on how much content they get for the fee, which pushes some people to promise volume they cannot keep. Promise what you can deliver well. Next, separate your management fee from ad spend, because the client's money paid to Meta or Google is not your fee and should never look like it. Say who shoots the photos and videos, how approvals work and how fast you reply to comments. Finally, set a minimum term and a notice period.",
    scopeIncludes: [
      "Platforms managed, and the number of posts, reels and stories each month",
      "A content calendar shared ahead of each month for approval",
      "Community management: the hours in which you reply to comments and messages",
      "A monthly report with the measures you will track",
      "Ad campaign setup and optimisation, if part of the fee",
    ],
    exclusions: [
      "Ad spend, which the client pays directly to the platform",
      "Photo or video shoots, models, props and location costs",
      "Influencer fees and paid collaborations",
      "Crisis handling or extra posts outside the monthly plan",
      "Promised follower counts, reach or sales",
    ],
    advanceNorm:
      "Social media managers commonly ask for each month's fee before that month starts, with any extra reels or one-off posts billed at the end of the month.",
    validityDays: 15,
    validityWhy:
      "A monthly plan has to start on a fixed date, and if the client takes longer than two weeks to decide, the first month's calendar needs redoing.",
    revisionsNote:
      "Allow one round of changes on the monthly calendar and one on each creative, and count a post that is scrapped after approval as an extra post.",
    faq: [
      {
        q: "Should ad spend appear on my quotation?",
        a: "Show it as a separate, suggested budget, clearly marked as paid by the client to the platform, and keep your management fee on its own line. If you pay for ads on your card and recover the cost, say so and agree how receipts will be shared. Mixing the two makes your fee look larger than it is.",
      },
      {
        q: "What minimum term should I quote?",
        a: "Many managers ask for a minimum of a few months, because the first month goes into setting up, learning the brand's voice and testing formats. Write the minimum term, the notice period to stop, and what happens to content already planned. A client who knows the terms upfront is less likely to leave after one quiet month.",
      },
      {
        q: "How do I quote when the client wants me to shoot content too?",
        a: "Price shooting as its own line, by shoot day or per batch of reels, separate from management. Mention travel, props, and whether the client provides products and people on camera. Bundling shoots into the monthly fee without limits is a common way to end up working weekends for the same money.",
      },
    ],
    metaDescription:
      "Social media management quotation format for India: platforms, posts and reels, community hours, reports, and ad spend kept apart from your monthly fee.",
  },
  {
    slug: "freelancers",
    intro:
      "Whatever you sell, a freelance quote answers the questions a careful client will ask: what exactly will I get, by when, for how much, and what happens if things change? Answer them in that order. Start with a short line restating the client's goal, so they can see you listened. List deliverables as things they can check, not hours they cannot. Give a delivery date that depends on clear inputs, such as 'ten working days after we receive your content'. Then put the price, the advance and the terms for extra work. Clients who have never hired a freelancer before often worry about being left halfway, so a simple milestone plan can matter more to them than a small difference in price.",
    scopeIncludes: [
      "A one-line summary of the client's goal, in their words",
      "Deliverables listed as items the client can check off",
      "Delivery dates tied to when the client sends inputs",
      "What the client must provide: access, content and a feedback contact",
      "An hourly or day rate for any work outside the listed scope",
    ],
    exclusions: [
      "Software, subscriptions, assets or licences bought for the project",
      "Work requested after delivery that was not on the list",
      "Rush delivery, unless the surcharge is accepted in advance",
      "Delays caused by late inputs or slow feedback from the client",
    ],
    advanceNorm:
      "Many freelancers ask for an advance before starting and the balance on delivery, or split larger projects into two or three milestones so neither side carries all the risk.",
    validityDays: 15,
    validityWhy:
      "Your calendar changes as other work comes in, so a fortnight's validity protects your schedule while giving the client time to decide.",
    revisionsNote:
      "Name how many rounds of changes are included and what one round means, and say that new requirements are priced at your hourly or project rate.",
    faq: [
      {
        q: "How detailed should a freelance quotation be?",
        a: "Detailed enough that a stranger could read it and know what you will deliver. For a small job, one page with scope, price, dates and terms is plenty. For larger work, add milestones and what the client provides at each stage. If a line could be read two ways, rewrite it, because the client will read it the way that suits them.",
      },
      {
        q: "Should I send a quote before or after a call with the client?",
        a: "After, almost always. A short call lets you ask about budget, deadline, decision-makers and what went wrong with the last freelancer they hired. Your quote can then answer those concerns directly. Quotes sent cold from a two-line message tend to miss the real need, and the client ends up comparing you on price alone.",
      },
      {
        q: "What do I do if the client asks for a discount?",
        a: "Offer to reduce scope rather than your rate. Remove a deliverable, extend the timeline or trim revisions, and send a revised quote showing the new total. This keeps your rate intact for future work and shows the client that price follows scope. If you do give a discount, write it as a visible line so it does not become the new normal.",
      },
    ],
    metaDescription:
      "Freelance quotation format for India: client goal, checkable deliverables, dates tied to inputs, advance, extra-work rate and terms, for any service you sell.",
  },
  {
    slug: "event-planners",
    intro:
      "An event quote has to hold two kinds of money: your planning fee and the vendor costs you manage for the client. Keep them apart. Clients compare planners on the total, and a quote that mixes decor, catering and your fee into one figure makes you look expensive and makes changes hard to price. Start with the basics: date, venue, guest count, and the functions or sessions involved. Then list what you coordinate and what you supply yourself. Vendor prices change with the season and the final guest count, so mark estimates as estimates and say how actuals will be settled. Finally, write the cancellation and postponement terms, because they matter most when nobody wants to talk about them.",
    scopeIncludes: [
      "Event date, venue, guest count, and each function or session covered",
      "Your planning and coordination fee as a separate line",
      "Vendors you will source and manage, listed by category",
      "On-site team size and their hours on the event day",
      "Planning milestones: venue lock, decor approval and final run sheet",
    ],
    exclusions: [
      "Venue rent, catering, decor, sound and other vendor costs, unless listed",
      "Guest travel, stay and hospitality",
      "Permissions and licences for music and late hours",
      "Changes after the final guest count or run sheet is agreed",
      "Damage at the venue caused by guests",
    ],
    advanceNorm:
      "Event planners commonly take an advance to block the date and start booking vendors, a second payment close to the event, and the balance on the day or soon after. Vendor costs are often paid upfront by the client or billed at actuals.",
    validityDays: 7,
    validityWhy:
      "Venues and vendors hold dates for only a short time, so the quote should expire quickly or the prices behind it may no longer be available.",
    revisionsNote:
      "Allow changes to the decor theme and run sheet up to a stated date before the event, and price later changes, including a higher guest count, at the vendor's rate plus your fee.",
    faq: [
      {
        q: "Should vendor costs be in my quotation or quoted by vendors directly?",
        a: "Either works, but the quote must say which. If vendors bill the client directly, list them as estimates and show only your fee as yours. If you collect money and pay vendors, show each cost line and say whether you add a margin. Clients are far more relaxed when they can see exactly where their money goes.",
      },
      {
        q: "How do I write cancellation terms in an event quote?",
        a: "Tie them to dates. Say what part of the advance is kept if the event is cancelled before vendors are booked, and what happens once vendor payments are made. Postponement terms should say whether the advance moves to a new date and for how long. Clear dates prevent arguments when emotions are running high.",
      },
      {
        q: "How do I handle a guest count that keeps changing?",
        a: "Quote on a stated guest count and give a per-head rate for catering, seating and favours above or below it. Set a date after which the count is final for billing. Most vendors work the same way, so this lets you pass changes through without absorbing the difference yourself.",
      },
    ],
    metaDescription:
      "Event planning quotation format for India: date, venue, guest count, your fee apart from vendor costs, milestones and cancellation terms for every event.",
  },
  {
    slug: "tutors",
    intro:
      "Parents rarely ask a tutor for a formal quotation, but sending one sets the tone for the whole year. It answers the questions that cause friction later: how many sessions a month, how long each lasts, what happens when the child is ill or the tutor is away, and when fees are due. Decide first whether you charge per month or per session. Monthly fees are simpler for steady classes, while per-session pricing suits exam revision and irregular schedules. Mention the subject, class or exam, and whether teaching happens at home, at your place or online. For coaching batches, state the batch size and the course length. A clear notice period protects both you and the family when plans change mid-term.",
    scopeIncludes: [
      "Subject, class or exam, and the board or syllabus followed",
      "Sessions per week, the length of each, and the mode: home, centre or online",
      "Batch size for group classes",
      "Tests, homework checking and progress updates for parents",
      "Course length, or the months the fee covers",
    ],
    exclusions: [
      "Textbooks, printed notes and test series, unless listed",
      "Extra sessions before exams beyond the regular schedule",
      "Travel to the student's home outside a stated area",
      "Make-up classes for sessions the student missed without notice",
    ],
    advanceNorm:
      "Tutors commonly collect the monthly fee at the start of each month, and coaching centres often take a one-time admission fee with the first instalment.",
    validityDays: 15,
    validityWhy:
      "Batches fill and timetables are set around the start of term, so a short validity lets you offer the slot to another student if a family delays.",
    revisionsNote:
      "Say how timing changes are handled, such as a day's notice for a free reschedule, and that a session missed without notice still counts.",
    faq: [
      {
        q: "Should I charge per month or per session?",
        a: "Monthly fees suit regular weekly classes, because families can budget and you get steady income. Per-session fees suit short-term exam help, irregular schedules, or adults who learn when they have time. Some tutors offer a monthly package with a set number of sessions and charge per session for anything extra. Write whichever you choose on the quote.",
      },
      {
        q: "What notice period should a tutor ask for?",
        a: "Many tutors ask for a few weeks' notice, or the next month's fee, if a family stops classes. Without it, you can lose a month's income with no time to fill the slot. Put the notice period on the quote and repeat it when the family joins, so it does not come as a surprise later.",
      },
      {
        q: "Do I include study material in the fee?",
        a: "Decide and say so clearly. If you prepare your own notes or worksheets, you can include them or charge a one-time material fee. If students must buy textbooks or a test series, name them on the quote so parents can plan for that cost. Hidden material charges in the middle of term are a common reason parents feel misled.",
      },
    ],
    metaDescription:
      "Tuition and coaching quotation format for India: subject, sessions per week, mode, batch size, monthly or per-session fees, notice period and study material.",
  },
  {
    slug: "chartered-accountants",
    intro:
      "A CA's quotation, often sent as a fee proposal or engagement letter, works best when it is built around filings and outputs, not time. Small businesses usually compare firms on the monthly fee and what it covers, so list each compliance task with its frequency: GST returns, TDS returns, bookkeeping, income tax returns, audit. Then ask about volume, because a business with a handful of invoices a month and one with thousands are very different jobs. Say what the client sends, in what form, and by which date each month, since late data is the most common reason deadlines slip. Keep government fees, late fees and penalties outside your professional fee, and say so plainly on the quote.",
    scopeIncludes: [
      "Each return or filing covered, with its frequency: monthly, quarterly or yearly",
      "The bookkeeping volume the fee assumes, such as invoices or transactions per month",
      "Reconciliations included, such as bank, input tax credit and vendor ledgers",
      "Number of notices or departmental queries handled within the fee",
      "Data the client must send, its format and the monthly cut-off date",
    ],
    exclusions: [
      "Government fees, challans, late fees, interest and penalties",
      "Representation before tax authorities or appeals, unless listed",
      "Clearing a backlog of earlier years' accounts or returns",
      "New registrations, licences or company formation work",
    ],
    advanceNorm:
      "Monthly compliance work is commonly billed each month or quarter, while audits and one-time projects often take an advance at engagement and the balance on the signed report.",
    validityDays: 30,
    validityWhy:
      "A fee proposal is usually tied to a financial year or a filing season, and a month gives the client time to compare firms before the next due date.",
    revisionsNote:
      "State that a rise in transaction volume, a new registration or an added entity will change the fee, and that you will send a revised quote before taking on the extra work.",
    faq: [
      {
        q: "Should a CA quote a fixed monthly fee or charge per filing?",
        a: "Many small businesses prefer a fixed monthly fee, because it is predictable and covers the routine returns. Per-filing prices suit clients who need only an annual return or occasional work. A practical mix is a monthly fee for recurring compliance and separate prices for audits, notices and one-time projects, all listed on the same quote.",
      },
      {
        q: "How do I quote for a client with years of pending work?",
        a: "Quote the backlog separately from regular compliance. List the years and filings to be cleared, the records you need, and a realistic order of work. Government late fees and interest for those years belong to the client and should be marked as excluded. Once the backlog is cleared, the regular monthly fee begins.",
      },
      {
        q: "Does the quotation need to mention response time for notices?",
        a: "It helps. Say how many notices or queries are covered within the fee, how soon you will respond after the client forwards one, and when a notice becomes separately billed work, such as one that needs a personal hearing. Clients often assume every notice is included, and that assumption is a frequent cause of fee disputes.",
      },
    ],
    metaDescription:
      "CA quotation format for India: each return and filing with its frequency, volume assumptions, client data deadlines, and government fees kept outside the fee.",
  },
  {
    slug: "lawyers",
    intro:
      "Legal clients usually reach an advocate through a referral, and the first real conversation is about fees. A clear fee quote or engagement letter makes that conversation easier. Decide the fee structure first: per appearance, a lump sum for the whole matter, per stage, hourly for advisory work, or a monthly retainer. Litigation is hard to predict, so quoting per hearing or per stage is often fairer to both sides than a single figure. Name the matter, the forum and what the fee covers, such as drafting, filing and appearances. Court fees, stamp duty, clerkage, typing, travel and other out-of-pocket costs should sit outside the professional fee and be billed at actuals. Keep the quote factual, with no promises about outcomes.",
    scopeIncludes: [
      "The matter, the parties, and the court, tribunal or forum",
      "Fee structure: per appearance, per stage, lump sum, hourly or retainer",
      "Work covered, such as drafting, filing, appearances and client meetings",
      "Who will appear, and when a senior counsel will be briefed",
      "How often the client receives updates on hearing dates and orders",
    ],
    exclusions: [
      "Court fees, stamp duty, notary and filing charges",
      "Clerkage, typing, photocopying, courier and travel, billed at actuals",
      "Fees of senior counsel or other advocates briefed on the matter",
      "Appeals, revisions or connected matters, which need a fresh quote",
    ],
    advanceNorm:
      "Advocates commonly ask for an advance on engagement, with the rest of the fee due by stage or on hearing dates, and a separate deposit for expected court fees and expenses.",
    validityDays: 15,
    validityWhy:
      "Limitation periods and hearing dates do not wait, so a short validity nudges the client to decide while the estimate still matches the stage of the matter.",
    revisionsNote:
      "Note that drafts include a set number of rounds of client comments, and that a change in instructions or facts after filing may change the fee for the stages ahead.",
    faq: [
      {
        q: "Should I quote a lump sum or a fee per appearance?",
        a: "A lump sum suits matters with a predictable path, like drafting a contract or sending a simple notice. Per appearance or per stage suits litigation, where adjournments can multiply hearings. Some advocates combine both: a fixed fee for drafting and filing, then a set fee per effective hearing. Say what counts as an appearance, including adjourned dates.",
      },
      {
        q: "Can a lawyer advertise prices or send quotations to strangers?",
        a: "Bar Council rules restrict advocates from advertising or soliciting work, so most practices grow through referrals and existing clients. Sending a fee quote to someone who has approached you about a specific matter is a normal part of being engaged. If you are unsure where the line sits for your practice, check the current rules or ask your Bar Council.",
      },
      {
        q: "How should out-of-pocket expenses appear on a legal quote?",
        a: "List the kinds of expenses you expect, such as court fees, stamp duty, clerkage, certified copies, courier and travel, and say they are billed at actuals with receipts. You can ask for an expense deposit upfront and settle it against actual costs. Keeping these apart from your professional fee makes the fee itself easier to compare.",
      },
    ],
    metaDescription:
      "Legal fee quotation format for India: matter, forum, fee per appearance or lump sum, who appears, and court fees and expenses billed at actuals.",
  },
  {
    slug: "translators",
    intro:
      "Translation buyers in India range from an individual needing one certified certificate to an agency with long technical manuals, and each needs a different quote. Start with the source file: language pair, word count, subject and format. A scanned PDF or a handwritten document takes more work than an editable Word file, so say what your price assumes. Clients compare translators on rate, but they also care about turnaround and whether the work will be accepted by an embassy, court or university. If certification, a declaration or notarisation is needed, list it as its own item. For interpretation, quote by half day or full day, and name the event, location and language direction.",
    scopeIncludes: [
      "Language pair and direction, such as English into Marathi",
      "Word count or page count of the source, and how it was counted",
      "Subject area, such as legal, medical or technical, and any glossary to follow",
      "Turnaround time and delivery format",
      "Certification or a translator's declaration, if required",
    ],
    exclusions: [
      "Notarisation, apostille or embassy attestation fees",
      "Typing out scanned or handwritten text before translation",
      "Desktop publishing to match the original layout",
      "Changes to the source document after the quote is accepted",
      "Interpreter travel and stay outside the city",
    ],
    advanceNorm:
      "For new and overseas clients, translators often take an advance on larger jobs and the balance on delivery, while regular agency work is usually paid on a set cycle after invoicing.",
    validityDays: 15,
    validityWhy:
      "Deadlines for visa, court or university submissions are usually close, and a short validity keeps your turnaround promise realistic.",
    revisionsNote:
      "Include one round of corrections for genuine errors or terminology preferences, and quote rewording for style or changes in the source text as new work.",
    faq: [
      {
        q: "How do I quote when the client sends a scanned document?",
        a: "Count the words by hand or with a reliable tool after a quick look at the scan, and say that the price is based on that count. Mention that unclear or handwritten text may need extra time, and price typing or layout work separately. If the file is very poor, ask for a clearer copy before quoting.",
      },
      {
        q: "Should certified translations be priced differently?",
        a: "Yes, because certification adds responsibility and often extra steps, such as a signed declaration, a stamp or an affidavit. Price it per page or per document on its own line, and say whether you arrange notarisation or the client does. Ask who will receive the document, since requirements differ between embassies, courts and universities.",
      },
      {
        q: "How do I quote an interpretation assignment?",
        a: "Quote by half day or full day, with a rate for overtime. Name the event type, venue, language pair, and whether it is consecutive or simultaneous. Ask for briefing material in advance, and say that travel, stay and equipment are extra unless included. For long sessions, many interpreters ask for a second interpreter to share the work.",
      },
    ],
    metaDescription:
      "Translation quotation format for India: language pair, word count, subject, turnaround, certification, and extras like notarisation, typing and layout.",
  },
  {
    slug: "makeup-artists",
    intro:
      "Brides usually shortlist makeup artists on Instagram and then ask for a price over WhatsApp. Turn that chat into a clear written quote. Start with the date, the venue and the number of looks: haldi, mehendi, wedding, reception. For each look, say the type of makeup, whether hairstyling and draping are included, and roughly how long it takes. Then cover the trial: is it paid, and is the fee adjusted if she books? Family members and guests are often added later, so give a per-person price upfront. Travel to the venue, an early-morning start and outstation stay are where most disagreements begin, so put each on its own line. Finally, write what happens to the booking advance if the date changes.",
    scopeIncludes: [
      "Each look with its function and date, such as the reception evening",
      "Makeup type for each look, such as HD or airbrush",
      "Hairstyling, saree or dupatta draping, and lashes, if included",
      "Reporting time at the venue and roughly how long each look takes",
      "Trial session terms, and whether its fee is adjusted on booking",
    ],
    exclusions: [
      "Travel to the venue, and stay for outstation weddings",
      "Hair extensions, accessories and jewellery setting",
      "Family members or guests not listed in the quote",
      "An early-morning charge for starts before a stated time",
      "Touch-ups during a long function, unless the artist stays on",
    ],
    advanceNorm:
      "Makeup artists commonly ask for a booking advance to hold the date, with the balance on or before the event day, and many ask for full payment upfront for outstation bookings.",
    validityDays: 7,
    validityWhy:
      "Wedding-season dates book quickly, and a week's validity lets you free the date for another bride if this one does not confirm.",
    revisionsNote:
      "Note that small changes to the look on the day are fine, but a change of makeup type or an extra look after booking is charged at the listed rate.",
    faq: [
      {
        q: "Should the trial session be free?",
        a: "Many artists charge for trials, because they take time and products. A common approach is to charge for the trial and adjust that amount against the final fee if the bride books. Write this clearly on the quote, along with where the trial happens and how many looks it covers, so expectations are set before anyone arrives.",
      },
      {
        q: "How do I quote for family members and guests?",
        a: "Give a per-person rate for each type of look, such as party makeup or simple hair, and say how many people your team can handle in the time available. If the family adds people on the day, the quote already shows the price. It also helps you decide whether to bring an assistant along.",
      },
      {
        q: "What should the quote say if the wedding date changes?",
        a: "Say whether the advance can move to a new date, within what period, and what happens if you are already booked on that date. Many artists keep the advance as non-refundable on cancellation but allow one date change with notice. Writing it down avoids hard conversations with a stressed family later.",
      },
    ],
    metaDescription:
      "Makeup artist quotation format for India: each look and function, makeup type, hair and draping, trial terms, guest rates, travel and date-change rules.",
  },
  {
    slug: "fitness-trainers",
    intro:
      "People hiring a personal trainer want to know three things before paying: how often they will train, what results to expect, and what happens if they miss a session. Your quote should answer the first and third plainly and stay careful on the second. Start with the format, whether in person at a gym, at home, in a park or online, and the session length. Then set out packages: a block of sessions or a monthly plan, with how long it stays valid. Say whether a diet plan, an assessment or progress checks are included. Ask about injuries and health conditions before quoting, and note if a doctor's clearance is needed. Gym entry fees are usually not yours to cover, so say so.",
    scopeIncludes: [
      "Number of sessions, session length, and how many weeks the package lasts",
      "Training location: gym, client's home, outdoors or online",
      "A starting assessment and regular progress check-ins",
      "Diet or nutrition guidance, if included, and how often it is updated",
      "Rules for cancelling and rescheduling a session",
    ],
    exclusions: [
      "Gym membership or day-entry fees at the client's gym",
      "Supplements, equipment or wearables",
      "Medical advice, or physiotherapy for injuries",
      "Sessions missed without notice, which count as used",
    ],
    advanceNorm:
      "Trainers commonly take the full package fee before the first session, while single sessions are usually paid on the day.",
    validityDays: 7,
    validityWhy:
      "Training slots, especially early mornings and evenings, are limited and get taken quickly, so a short validity keeps your schedule clear.",
    revisionsNote:
      "Say that the plan is adjusted as the client progresses at no extra cost, but that switching from gym sessions to home visits or adding a second person changes the price.",
    faq: [
      {
        q: "Should my quote promise weight loss or other results?",
        a: "Avoid it. Results depend on diet, sleep, health and consistency outside your sessions. You can describe the goal you will work towards and how progress will be measured, such as monthly check-ins. Promising a number of kilos sets you up for a dispute and can mislead the client about what training alone can do.",
      },
      {
        q: "How long should a session package stay valid?",
        a: "Give it a fixed expiry, such as a set number of weeks for a block of sessions, so clients do not stretch twelve sessions across six months. Say whether you will extend it for illness or travel with notice. A clear validity period also helps you plan your weekly slots.",
      },
      {
        q: "Do I need a health form before quoting?",
        a: "It is a good habit. A short health and injury questionnaire tells you whether the client needs a modified plan or a doctor's clearance first. Mention on the quote that training begins after this form is completed. It protects the client, and it shows you take their safety seriously.",
      },
    ],
    metaDescription:
      "Personal trainer quotation format for India: sessions, location, package validity, assessment, diet guidance, cancellation rules and what is not covered.",
  },
  {
    slug: "astrologers",
    intro:
      "Astrology clients often decide quickly, so a short, clear quote helps them say yes without a long back-and-forth. Name the service exactly: a kundli reading with a written report, kundli matching for a couple, a muhurat for an event, or a consultation call. For each, state what you need from the client, such as the date, time and place of birth for every person involved. Say how the result is delivered, whether by call, written report, PDF or voice note, and how soon. Clients sometimes expect follow-up questions to be free, so state how many are included and for how long. If you recommend gemstones or remedies, keep any products apart from the consultation fee, and never pressure the client to buy them.",
    scopeIncludes: [
      "The exact service, such as kundli analysis, matching or muhurat selection",
      "Birth details needed for each person, and who provides them",
      "Delivery format: call, written report, PDF or voice note",
      "Length of the consultation call and the language used",
      "Follow-up questions included, and the period they cover",
    ],
    exclusions: [
      "Gemstones, yantras or other products, priced separately if offered",
      "Puja, havan or other rituals and the costs of performing them",
      "Readings for additional family members",
      "Travel for in-person visits or attending an event",
    ],
    advanceNorm:
      "Consultations and reports are commonly paid in full before the session or report, while larger event or family bookings may take part upfront and the rest on delivery.",
    validityDays: 7,
    validityWhy:
      "Muhurat and event dates are time-sensitive, so a quote that sits for weeks may no longer fit the dates the client needs.",
    revisionsNote:
      "Say that questions on the same chart within the follow-up period are included, but a new question about another person or event is a separate reading.",
    faq: [
      {
        q: "Should I quote a fixed price or per minute for calls?",
        a: "A fixed price for a set length, such as a forty-five-minute call, is easier for clients to accept than per-minute billing. It also gives you time to prepare the chart properly. If a call runs over, quote a rate for extra time in advance. Per-minute pricing is more common on apps than in direct bookings.",
      },
      {
        q: "How do I quote for gemstones or remedies?",
        a: "Keep them separate from your reading fee. List the recommendation in the report, and if you also sell the stone or item, give its price, weight and source on its own quote. Clients trust advice more when they can see it is not tied to a sale. Never make a reading conditional on buying a product.",
      },
      {
        q: "What should I say about predictions in a quote?",
        a: "Describe the service, not a guaranteed outcome. A line saying the reading is guidance based on your method, and not a substitute for medical, legal or financial advice, sets fair expectations from the start. It also protects you if a client later argues that a prediction did not come true.",
      },
    ],
    metaDescription:
      "Astrology quotation format for India: kundli, matching, muhurat or call, birth details, delivery format, follow-ups, and products kept apart from fees.",
  },
  {
    slug: "dj-services",
    intro:
      "DJ bookings are won or lost on the date, so the quote should arrive fast and be easy to accept. Start with the event: type, date, venue, indoor or outdoor, and expected crowd size, because these decide the sound system you need. Then state the set length and when your clock starts, from setup or from the first song. Equipment is where quotes get confusing, so list speakers, console, lights and effects by item instead of writing 'full setup'. Say how long setup takes, what power supply you need, and who arranges the generator. Mention that music late at night may need local permission or venue approval, and that the client or venue arranges it. Overtime should have its own hourly price.",
    scopeIncludes: [
      "Event type, date, venue, indoor or outdoor, and expected crowd",
      "Set length, start time, and when overtime begins",
      "Sound system, console, lights and effects, listed item by item",
      "Setup and sound-check time before guests arrive",
      "Song requests and a playlist call before the event",
    ],
    exclusions: [
      "Generator, power supply and extension cabling at the venue",
      "Permissions or licences for music and late-night sound",
      "Stage, truss or dance floor, unless listed",
      "Travel and stay for outstation events",
      "Damage to equipment caused by guests",
    ],
    advanceNorm:
      "DJs commonly take a booking advance to block the date, with the balance due on or before the event day and overtime settled at the end of the night.",
    validityDays: 7,
    validityWhy:
      "Wedding and weekend dates are booked weeks ahead, so a week's validity means you can offer the night to another host if this client goes silent.",
    revisionsNote:
      "Note that playlist changes are welcome until a set date before the event, but adding equipment or extra hours after booking changes the price.",
    faq: [
      {
        q: "How do I quote overtime for a DJ set?",
        a: "Give an hourly or half-hourly rate for time beyond the agreed set, and say who can approve it on the night, such as the host or the event planner. Collect overtime at the end of the event or add it to the balance. Without a written rate, overtime often turns into a free favour.",
      },
      {
        q: "Should I list each piece of equipment?",
        a: "Yes. Clients compare quotes from different DJs, and 'complete sound setup' can mean very different things. Listing speakers, subwoofers, console, lights and effects lets the client compare fairly and stops arguments if something they expected is missing. It also helps the venue plan for power and space.",
      },
      {
        q: "Who arranges permission for loud music at night?",
        a: "Usually the client or the venue, not the DJ. Many cities restrict amplified music after a certain hour, and venues often have their own limits. Say in the quote that permissions are the client's responsibility, that you will follow venue and police instructions on the night, and how stopping early affects the fee.",
      },
    ],
    metaDescription:
      "DJ quotation format for India: event, venue, crowd, set length, overtime rate, itemised sound and lights, and who arranges power and late-night permissions.",
  },
  {
    slug: "voice-over-artists",
    intro:
      "Voice-over clients usually send a script and ask 'how much?', but the answer depends on more than word count. Ask where the audio will be used and for how long, because a regional radio spot, a national TV ad and an internal training module carry very different usage value. Then confirm the finished length, the language and accent, and whether you record from your own studio or attend theirs. Clients compare artists on voice samples first, then on turnaround and rights. Keep the recording fee and the usage rights as separate lines, so a later extension of the campaign is easy to price. Say whether the audio comes edited and cleaned or raw, and in which file formats.",
    scopeIncludes: [
      "Script length or finished duration, and the language and accent",
      "Recording location: your home studio or the client's studio",
      "Editing, noise clean-up and the file formats delivered",
      "Usage rights: medium, region and period of use",
      "Rounds of retakes included for delivery or pronunciation",
    ],
    exclusions: [
      "Studio hire when recording at a client-booked studio",
      "Script changes after recording, which need fresh takes",
      "Usage beyond the stated medium, region or period",
      "Music, sound design and syncing to video",
    ],
    advanceNorm:
      "Voice-over artists commonly ask for part of the fee upfront to book the recording slot and the balance on delivery of approved audio, though agencies often pay on their own cycle after invoicing.",
    validityDays: 14,
    validityWhy:
      "Campaign timelines shift often, and two weeks keeps the recording slot and the usage price in line with your current calendar.",
    revisionsNote:
      "Include retakes for your own errors and minor tone changes, and price pickups caused by script edits or a new direction from the client as additional recording.",
    faq: [
      {
        q: "Why should usage rights be a separate line?",
        a: "Because the same thirty seconds of audio is worth more on national television for a year than in a company's internal video. Separating the recording fee from usage lets you price each job fairly, and gives you a clean basis for charging when the client extends the campaign or adds new platforms.",
      },
      {
        q: "How do I quote for a long e-learning or audiobook project?",
        a: "Quote per finished minute or per finished hour, not per hour in the booth, since editing and retakes add time. Ask for the full script or a reliable word count first, and a list of difficult terms. Say how pronunciation lists are handled and how many pickup sessions are included before extra recording is charged.",
      },
      {
        q: "What if the client asks me to record at their studio?",
        a: "Quote your session fee for the time you are booked, including travel to the studio, and keep usage rights separate as usual. Ask who directs the session and who edits the audio, since that changes what you deliver. If the session runs past the booked time, say which rate applies.",
      },
    ],
    metaDescription:
      "Voice-over quotation format for India: script length, language, recording location, editing, retakes, and usage rights by medium, region and period.",
  },
];
