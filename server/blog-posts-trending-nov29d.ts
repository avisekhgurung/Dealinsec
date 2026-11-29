/**
 * Two posts published 29 Nov 2026 (fourth batch). Google Trends India that Sunday was mostly sport and exams; the two
 * usable signals were the 1 December GST change and "andrej karpathy" (2K+, tech, after his Claude Code map post).
 *
 *  - cancel-gst-registration-automatic-1-december-2026: Notification 08/2026-Central Tax of 25 Nov 2026 (CGST Second
 *    Amendment Rules, 2026) substitutes rule 20(5) and 20(6) from 1 Dec 2026: automatic cancellation (REG-38) for any
 *    applicant whose returns are filed on time and dues paid; the ₹2.5 lakh B2B-tax test and the GSTR-10-first option
 *    of Notification 05/2026 are gone. Rule 20 pre-conditions, suspension on filing, revised REG-16 and new rule 21
 *    grounds per TaxGuru's reading of Notification 05/2026 and Circular 257/03/2026-GST. GSTR-10 under section 45
 *    still applies (A2Z Taxcorp's clarification).
 *  - karpathy-claude-code-7-hours-pricing-freelance-developers: The New Stack, 28 Nov 2026: about seven hours,
 *    roughly 45,000 lines, 31 US public data sources, 19 lenses, 524 metro areas, 3,100+ counties, "skip a few states
 *    and territories", half his weekly usage left, verification gap. Karpathy's facts are his account as reported.
 *
 * Same rules as the earlier trending files: reports are called reports, no invented people, no tax advice beyond
 * "ask a CA", DealInSec described only as the one-link copy describes it.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 29 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;
const figure = (src: string, alt: string) =>
  `<figure class="hero-img"><img src="/blog/${src}" alt="${alt}" width="1200" height="675" loading="lazy" /></figure>`;

const SRC = {
  studycafe: ext("https://studycafe.in/cbic-amends-cgst-rules-2017-gst-registration-cancellation-to-become-automatic-from-december-1-2026-427895.html", "StudyCafe on Notification 08/2026-Central Tax"),
  a2z: ext("https://a2ztaxcorp.net/gst-registration-cancellation-made-easier-cbic-notifies-automatic-cancellation-for-all-eligible-taxpayers-from-december-1-2026-%E2%82%B92-5-lakh-threshold-and-prior-gstr-10-filing-condition-removed/", "A2Z Taxcorp on the 25 November notification"),
  taxguru: ext("https://taxguru.in/goods-and-service-tax/gst-registration-overhaul-2026-key-effective-november-december-2026-april-2027.html", "TaxGuru on the 2026 registration rules"),
  tns: ext("https://thenewstack.io/karpathy-claude-code-map/", "The New Stack, 28 Nov 2026"),
};

export function trendingNov29dPosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-29";
  return [
    /* ── Automatic GST cancellation ───────────────────────────────────────── */
    {
      slug: "cancel-gst-registration-automatic-1-december-2026",
      cluster: "business",
      region: "IN",
      related: ["gstr-9-2025-26-do-freelancers-need-to-file", "december-2026-due-dates-freelancers-india", "freelance-invoice-guide"],
      title: "Cancelling GST Registration Is Automatic From 1 December 2026: A Freelancer's Guide",
      metaTitle: "Cancel GST Registration: Automatic From 1 Dec",
      description:
        "From 1 December 2026, the GST portal cancels your registration itself if your returns are filed and dues paid. What changed, who it helps, and the steps.",
      date: D,
      readMins: 6,
      excerpt: "From 1 December 2026, cancelling a GST registration no longer waits for an officer if your returns are filed and your dues are paid. Here is what the new rule says, whether a freelancer should cancel, and the steps to do it cleanly.",
      hero: { src: "/blog/quotation-format-review.webp", alt: "Someone reviewing a printed document at a desk, for a guide to cancelling GST registration", w: 1600, h: 1068 },
      faq: [
        { q: "Is GST registration cancellation automatic from 1 December 2026?", a: "Yes, if you qualify. Under Notification 08/2026-Central Tax, when you apply in FORM GST REG-16, have filed the required returns on time and paid all tax, interest, fees and penalties, the GST portal cancels the registration from the date you asked for and tells you in FORM GST REG-38. No officer has to approve it." },
        { q: "What happens if my returns aren't filed when I apply?", a: "The application goes to a GST officer for examination instead of being cancelled automatically. File every pending return and clear your dues before you apply." },
        { q: "Do I still have to file GSTR-10 after cancellation?", a: "Yes, where it applies. The new rule removes GSTR-10 as a condition for automatic cancellation, but the final return under section 45 of the CGST Act is still required, within three months of the cancellation date or order, whichever is later." },
        { q: "Can a freelancer below ₹20 lakh turnover cancel GST registration?", a: "If you registered voluntarily or are no longer liable to be registered, you can apply to cancel. Most service providers only need GST once turnover crosses ₹20 lakh a year (₹10 lakh in some states). Check with your CA first, especially if your clients claim input tax credit on your invoices." },
        { q: "What was the rule in November 2026?", a: "From 1 November, automatic cancellation needed an extra condition: tax on supplies to registered persons of no more than ₹2.5 lakh in any month, or GSTR-10 filed first. The 1 December change removes both conditions." },
      ],
      body: `<p class="lead">If you registered for GST, stopped needing it and then found that closing it meant months of waiting for an officer, this one is for you. From <b>1 December 2026</b>, the GST portal cancels a registration on its own, as long as your returns are filed on time and your dues are paid. Here is what changed, whether a freelancer should cancel, and how to do it without loose ends.</p>

<div class="answer"><p><b>Quick answer:</b> Under Notification 08/2026-Central Tax of 25 November 2026, from 1 December 2026 a GST registration is cancelled automatically by the portal when you apply in FORM GST REG-16, have filed your returns on time and have paid all dues. It takes effect from the date you ask for and is confirmed in FORM GST REG-38. If anything is pending, the application goes to an officer instead. GSTR-10, the final return, is still due afterwards.</p></div>

${takeaways(
  "From <b>1 December 2026</b>: <b>no officer</b> needed for a clean cancellation.",
  "Conditions: <b>returns filed on time</b> and <b>all dues paid</b>.",
  "November's <b>₹2.5 lakh test</b> and the <b>GSTR-10-first</b> option are gone.",
  "Pending returns or dues? It goes to an <b>officer</b> instead.",
  "<b>GSTR-10</b> is still due within three months after cancellation.",
)}

${figure("gst-cancellation-automatic-dec-2026.svg", "How GST registration cancellation works from 1 December 2026: apply in REG-16, the portal checks that returns are filed on time and dues paid; if yes it cancels automatically from your chosen date and confirms in REG-38; if no the application goes to an officer; GSTR-10 final return is still due within three months")}

<h2>What changed on 1 December</h2>
<p>The GST Council's meeting of 8 October 2026 recommended making voluntary cancellation system-driven, in two phases. The first phase came on 1 November with Notification 05/2026-Central Tax: automatic cancellation, but only if the tax on your supplies to registered businesses never went above ₹2.5 lakh in a month, or if you filed GSTR-10 first. The second phase is Notification 08/2026-Central Tax of 25 November, which replaces rule 20(5) and 20(6) of the CGST Rules from 1 December, as reported by ${SRC.studycafe} and ${SRC.a2z}.</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th></th><th>From 1 November 2026</th><th>From 1 December 2026</th></tr></thead>
<tbody>
<tr><td>Automatic cancellation</td><td>Only with an extra condition</td><td><b>Anyone who meets the basic conditions</b></td></tr>
<tr><td>₹2.5 lakh monthly B2B tax limit</td><td>Applied</td><td><b>Removed</b></td></tr>
<tr><td>GSTR-10 filed first</td><td>An alternative condition</td><td><b>Removed as a condition</b></td></tr>
<tr><td>Returns filed on time, dues paid</td><td>Required</td><td>Still required</td></tr>
<tr><td>Confirmation</td><td>FORM GST REG-38</td><td>FORM GST REG-38</td></tr>
<tr><td>If conditions aren't met</td><td>Officer decides</td><td>Officer decides</td></tr>
</tbody>
</table></div>

<h2>Should a freelancer cancel?</h2>
<p>Most freelancers who provide services only have to register once their aggregate turnover crosses ₹20 lakh a year (₹10 lakh in some states). Plenty registered earlier anyway, because a client asked for a GSTIN, a platform required one, or it felt more professional. If that's you and you're well below the line, cancelling means no more monthly or quarterly returns. Think about three things first:</p>
<ul>
<li><b>Your clients.</b> Business clients who claim input tax credit can't claim it on your invoices once you're unregistered. For them your price effectively goes up by the GST they could have claimed. Ask your biggest clients before you cancel.</li>
<li><b>Your turnover next year.</b> Turnover counts all your supplies, including exports. If you expect to cross the threshold soon, you'd only be registering again.</li>
<li><b>Credit you've claimed.</b> If you claimed input tax credit on a laptop, camera or other equipment you still own, part of it may have to be paid back on cancellation. The revised REG-16 from 1 December has a table for exactly this.</li>
</ul>
<p>If the answer is still yes, this is the easiest it has been to close a registration. Talk to your CA about your own numbers before you apply.</p>

__CTA1__

<h2>How to cancel cleanly: step by step</h2>
<ol>
<li><b>File every pending return.</b> All returns up to the date you want the cancellation to start must be filed. Where GSTR-1 is filed for a period, GSTR-3B for that period must be filed too, according to ${SRC.taxguru}.</li>
<li><b>Pay everything.</b> Tax, interest, late fees and any penalty. Anything unpaid sends the application to an officer.</li>
<li><b>Pick your date.</b> The cancellation takes effect from the date you ask for. Apply within 30 days of the event, for example from when you stopped needing the registration.</li>
<li><b>Apply in REG-16</b> on the GST portal. From 1 December the form also asks about stock and capital goods with credit to reverse, and offers a nil return for the period up to cancellation.</li>
<li><b>Keep filing until it's done.</b> Your registration is suspended while the application is processed, and returns for the remaining period are still due on their normal dates.</li>
<li><b>Look for REG-38.</b> That's the portal's confirmation that your registration is cancelled.</li>
<li><b>File GSTR-10.</b> The final return is still required under section 45, within three months of the cancellation date or order, whichever is later. Missing it brings a late fee.</li>
</ol>

<h2>After you cancel: update your quotes and invoices</h2>
<p>From the cancellation date, you can't charge GST or show a GSTIN on your invoices. Update your quote and invoice template the same day, and tell clients with open deals, so nobody is surprised when the next invoice is smaller.</p>

${h.tpl(1, "Telling a client you're no longer GST-registered", `Hi {Name},

A quick heads-up: my GST registration is cancelled from {date}, so invoices from that date won't include GST or a GSTIN.

For {project}, the advance invoice was {amount with GST}. The balance invoice will be {amount without GST}.

Happy to answer any questions.

{Your name}`, "Send it before your next invoice, especially to business clients who claim input tax credit.")}

<p>DealInSec puts the quote, the agreement and the advance in one link. Your client accepts the quote, signs and pays the advance by UPI straight to you. DealInSec never touches the money. When you tap Advance received, the advance and balance invoices are made for you, so your paperwork for each deal stays together.</p>

__CTA2__

<h2>If you keep your registration</h2>
<p>The same set of rules also narrowed the reasons the department can cancel a registration itself, from 1 November. Two matter most to small filers: <b>six months in a row of missed returns</b> for a monthly filer, or <b>two tax periods</b> for a quarterly filer, and <b>not adding bank account details</b> within 30 days of registration (or before your first GSTR-1). If you're keeping your GSTIN, keep filing, even if it's a nil return.</p>

<h2>The bottom line</h2>
<p>From 1 December 2026, closing a GST registration is a portal job, not an officer's, as long as your returns are filed on time and your dues are paid. If you registered without needing to and you're well under the threshold, it may be worth cancelling, but check with your clients and your CA first, file GSTR-10 afterwards, and take GST off your invoices from the cancellation date.</p>

${sources(SRC.studycafe, SRC.a2z, SRC.taxguru)}
${note("General information, not tax advice. This post is based on Notification 08/2026-Central Tax and Notification 05/2026-Central Tax as summarised by the sources named above. Read the notifications on the CBIC website and ask a chartered accountant about your own case before you apply.")}`
        .replace("__CTA1__", h.cta("Keep every deal's invoices in one place", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },

    /* ── Karpathy's 7-hour build and pricing ──────────────────────────────── */
    {
      slug: "karpathy-claude-code-7-hours-pricing-freelance-developers",
      cluster: "getting-paid",
      region: "IN",
      related: ["scope-creep", "50-percent-advance-payment-terms", "ai-tools-for-freelancers"],
      title: "Karpathy's 7-Hour AI Build: What It Means for Pricing Freelance Dev Work",
      metaTitle: "Karpathy's 7-Hour AI Build: Pricing Dev Work",
      description:
        "Andrej Karpathy had Claude Code write about 45,000 lines in seven hours. What that means when a client asks why your quote isn't cheaper, and how to price.",
      date: D,
      readMins: 7,
      excerpt: "Andrej Karpathy let an AI coding agent build a data-heavy web app in about seven hours. Clients are reading the same headlines. Here is what the story really shows, and how freelance developers can quote so the price holds up.",
      hero: { src: "/blog/best-quotation-software-team.webp", alt: "A small team working together at laptops, for a guide to pricing AI-assisted freelance development", w: 1600, h: 1067 },
      faq: [
        { q: "What did Andrej Karpathy build with Claude Code?", a: "According to The New Stack, a Civilization-style interactive map of the United States built from 31 public data sources, covering more than 3,100 counties, with 19 visual lenses and detail for 524 metro areas. He reported that it took about seven hours and roughly 45,000 lines of code." },
        { q: "Does this mean software should cost much less now?", a: "Writing code is faster, but someone still has to decide what to build, check it's right and support it. In Karpathy's own post, the agent skipped a few states and territories. Checking work like that is where a freelancer's time and judgement go, and it belongs in the price." },
        { q: "Should freelance developers charge by the hour or a fixed price?", a: "With AI tools making the build itself faster, a fixed price for a clearly defined outcome usually protects you better than hourly billing. Spell out what's included, how you'll check it and how many revision rounds there are." },
        { q: "Should I charge clients for AI tool costs?", a: "Either include them in your price or list them as a separate line. Coding agents run on paid plans with usage limits. Karpathy said he had used half his weekly allowance on this one project." },
        { q: "How do I answer a client who says AI could do this in a day?", a: "Agree that AI speeds up the build, then explain what you're actually selling: the right thing built, checked against a clear list, handed over and supported. A quote with those as separate lines makes the point for you." },
      ],
      body: `<p class="lead">This week Andrej Karpathy, the researcher who coined the term "vibe coding", posted that he'd let Claude Code build a data-heavy web app for about seven hours. It wrote roughly 45,000 lines of code. His name has been climbing Google Trends in India since. If you build software for clients, some of them have read the same headline and will ask the obvious question: why does your quote cost what it does?</p>

<div class="answer"><p><b>Quick answer:</b> The story shows that AI agents can write a lot of code fast. It also shows the part they don't do for you: the agent skipped a few states and territories, and it's not clear how long checking the work would take. Price the outcome, not the hours: a fixed price with the build, the checking, the revisions and the handover as separate lines, and an advance before you start.</p></div>

${takeaways(
  "Karpathy reported about <b>seven hours</b> and <b>roughly 45,000 lines</b> of code.",
  "The agent <b>skipped a few states and territories</b>. Checking is still the job.",
  "Quote a <b>fixed price for a defined outcome</b>, not hours.",
  "Put <b>checking, revisions and handover</b> on the quote as their own lines.",
  "Faster builds make <b>an advance before you start</b> more important, not less.",
)}

<h2>What happened</h2>
<p>According to ${SRC.tns}, Karpathy asked Claude Code to fill a Civilization-style game map with real United States data. The agent pulled 31 public data sources, from the Census Bureau to the Energy Information Administration, and put them on one hexagon grid. The result has 19 visual "lenses", detail for 524 metro areas and data for more than 3,100 counties. San Jose got a Campus district because so many of its workers are engineers; GDP became the game's gold.</p>
<p>The same report points to the gaps. In Karpathy's own words, "Claude decided to skip a few states and territories". His post didn't say why, or how much of the data he had checked himself. The New Stack's point: checking a build like this could take longer than making it. He also said he'd used half his weekly Claude usage allowance on it.</p>
<p>Karpathy was a founding member of OpenAI and, as the report notes, joined Anthropic, the company that makes Claude, in May. Treat the timings and line counts as his account of a personal project, not a benchmark.</p>

${figure("ai-build-quote-lines.svg", "A freelance developer's quote for AI-assisted work, with five separate lines: scope and plan, build, checking against an agreed list, two revision rounds, and handover with source code and support; plus an advance before work starts")}

<h2>What clients will take from it, and what's actually true</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>What a client may think</th><th>What the story shows</th></tr></thead>
<tbody>
<tr><td>"AI writes the code, so it's nearly free"</td><td>The code came fast. Deciding what to build and checking it didn't come free</td></tr>
<tr><td>"It'll be done in a day"</td><td>Seven hours of agent time on his own project, with no client to agree the details with</td></tr>
<tr><td>"It'll be complete"</td><td>The agent left out a few states and territories without being asked to</td></tr>
<tr><td>"The tools cost nothing"</td><td>One project used half a week's paid allowance</td></tr>
</tbody>
</table></div>

__CTA1__

<h2>Five ways to quote AI-assisted work</h2>
<h3>1. Price the outcome, not the hours</h3>
<p>If AI makes you twice as fast and you bill by the hour, you've just halved your income. A fixed price for a clearly defined result keeps the benefit of your speed with you. Describe the result in the client's terms: "a booking page that takes payments", not "40 hours of React".</p>

<h3>2. Put checking on the quote</h3>
<p>The skipped states are the best argument you'll get for a separate testing line. Write down how you'll check the work: which pages, which devices, which data, and what "done" means. A client who sees "checking against an agreed list" knows what they're paying for.</p>

<h3>3. Write the coverage into the scope</h3>
<p>If a client needs every state, every product or every language, say so in the scope. If they don't, say what's left out. A clear list of what's in and out is also your best defence against <a href="/blog/scope-creep">scope creep</a>.</p>

<h3>4. Count your tool costs</h3>
<p>Coding agents, hosting and APIs are paid tools with limits. Either build them into your price or show them as a line, but don't absorb them without noticing.</p>

<h3>5. Take an advance before the build</h3>
<p>Faster builds mean the work can be done before the client has finished deciding. An advance before you start makes sure they're committed. <a href="/blog/50-percent-advance-payment-terms">Half up front</a> is common for fixed-price work.</p>

<h2>When a client says "AI could do this in a day"</h2>
${h.tpl(1, "Answering the AI question without dropping your price", `Hi {Name},

You're right that AI tools make the build itself faster, and I use them, which is part of why I can deliver by {date}.

What the quote covers is the part AI doesn't do on its own: agreeing exactly what we're building, checking it against {the list we agreed}, two rounds of changes, and handing over the source code with {support period} of support.

If it helps, I can trim the scope to fit a smaller budget. Happy to talk it through.

{Your name}`, "Send it with the quote itself, so the separate lines do the explaining.")}

<p>DealInSec puts the quote, the agreement and the advance in one link. Your client sees each line of the quote, accepts it, signs and pays the advance by UPI straight to you, before you start. DealInSec never touches the money. When you tap Advance received, the advance and balance invoices are made for you.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Karpathy's seven-hour build is a real sign of how fast AI coding agents have become, and a reminder of what they still leave to people: deciding what's needed and checking it's right. For freelance developers, that's where the price should sit. Quote the outcome, list the checking and the handover, and get the advance before the agent starts typing.</p>

${sources(SRC.tns)}
${note("The details of Karpathy's project are his own account as reported by The New Stack. DealInSec is not affiliated with Anthropic, OpenAI or Andrej Karpathy. This is general business information, not legal or financial advice.")}`
        .replace("__CTA1__", h.cta("Quote the outcome, get the advance", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },
  ];
}
