/**
 * Two posts published 29 Nov 2026, chosen from the day's top business and tech headlines in India (the founder's
 * Google "today top ranking news" page) and kept only where the reader could plausibly need DealInSec as it is now:
 * one link where a client accepts a quote, signs and pays the advance by UPI (shared/deal-link-copy.ts).
 *
 *  - IBM ending US visa and green card sponsorship for most IBM Consulting roles (Business Standard, 26 Nov, citing
 *    Bloomberg): people moving back to India who want to work independently for Indian clients
 *  - Microsoft's voluntary exit offer to about 60,000 staff, India included (Newsweek), and the Microsoft 365 outage of
 *    12-14 Nov: taking the offer to freelance, and not running client work on one inbox
 *
 * Left out: politics (delimitation, West Bengal), the Zoho founder's divorce, world news and sport.
 *
 * Same rules as the earlier trending files: reports are called reports, nothing is presented as confirmed without a
 * source that says so, no invented people, no legal or tax advice beyond "ask a professional". DealInSec is described
 * only as the one-link copy describes it: the client pays the freelancer directly and DealInSec never touches the money.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 29 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;

const SRC = {
  bsIbm: ext("https://www.business-standard.com/immigration/ibm-ends-us-visa-sponsorship-india-workers-face-80-pay-cut-or-job-loss-126112600191_1.html", "Business Standard, 26 Nov 2026"),
  newsweek: ext("https://www.newsweek.com/microsofts-outage-cut-quarter-workforce-12709759", "Newsweek, 13 Nov 2026"),
  yahoo: ext("https://finance.yahoo.com/markets/article/microsoft-says-ai-didnt-break-outlook--its-own-network-upgrade-did-133858185.html", "Yahoo Finance, 14 Nov 2026"),
};

export function trendingNov29Posts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-29";
  return [
    /* ── IBM visa sponsorship ─────────────────────────────────────────────── */
    {
      slug: "ibm-h1b-sponsorship-ends-moving-back-to-india-freelance",
      cluster: "business",
      region: "IN",
      related: ["sap-layoffs-freelance-sap-consultant-india", "50-percent-advance-payment-terms", "advance-payment-request-message"],
      title: "IBM Ends H-1B Sponsorship: Moving Back to India and Working for Yourself",
      metaTitle: "IBM Ends H-1B Sponsorship: Moving Back to Freelance",
      description:
        "IBM is ending US visa and green card sponsorship for most consulting roles. What was reported, and how to freelance for clients in India if you return.",
      date: D,
      readMins: 7,
      excerpt: "IBM is ending US visa and green card sponsorship for most IBM Consulting roles, with staff asked to move abroad or leave by the end of the year. If you are coming back to India, here is a careful way to start working for clients on your own.",
      hero: { src: "/blog/deal-thread-meeting.webp", alt: "People talking over a laptop at a table, for a guide to freelancing after moving back to India", w: 1600, h: 1067 },
      faq: [
        { q: "Has IBM ended H-1B sponsorship?", a: "For most positions in IBM Consulting, according to Bloomberg as reported by Business Standard on 26 November 2026. Affected employees can move to an IBM role outside the US or leave by the end of the year. It is not reported as a company-wide end to sponsorship." },
        { q: "What do IBM employees who don't relocate get?", a: "Business Standard reports three months' severance, with 31 December as the last working day, for employees who don't accept a role outside the US." },
        { q: "Is the 80% pay cut figure official?", a: "No. It comes from an IBM employee's post on the workplace forum Blind, quoted by Business Standard. IBM has not published such a figure." },
        { q: "Can I freelance in India right after returning from the US?", a: "Generally yes, once you are no longer bound by your employment contract. Check its non-compete, confidentiality and notice terms, and ask a chartered accountant about your tax residency in the year you return, because it changes how income is taxed." },
        { q: "How do I make sure a new client in India pays?", a: "Agree the scope and price in writing and take an advance before you start. A 30% to 50% advance is common for new clients." },
      ],
      body: `<p class="lead">IBM is ending US visa and green card sponsorship for most roles in IBM Consulting, its largest division, and the story is one of India's top business headlines this week. Many affected employees are Indian, and most of the jobs IBM is offering outside the US are in India. If you are weighing a move back, here is what was reported, and a careful way to start working for clients on your own.</p>

<div class="answer"><p><b>Quick answer:</b> According to Bloomberg, as reported by Business Standard on 26 November 2026, IBM Consulting employees on US sponsorship can move to an IBM role outside the US or leave by the end of the year, with three months' severance for those who leave. Most of the open roles listed outside the US were in India. If you would rather work for yourself after returning, check your contract, sort out tax residency with a CA, start with one clear offer, and take an advance from every new client.</p></div>

${takeaways(
  "Reported: <b>most IBM Consulting roles</b> lose US visa and green card sponsorship.",
  "Choice: <b>an IBM role abroad, or leave by 31 December</b> with three months' severance.",
  "The <b>80% pay cut</b> is one employee's estimate, not an IBM figure.",
  "Before freelancing: check your <b>contract</b> and your <b>tax residency</b>.",
  "In India, <b>agree it in writing and take an advance</b>.",
)}

<h2>What was reported</h2>
<p>According to ${SRC.bsIbm}, citing Bloomberg and a document shared with managers:</p>
<ul>
<li>IBM is ending US visa and green card sponsorship for <b>most positions in IBM Consulting</b>, which employs more than 150,000 people.</li>
<li>Affected employees can <b>move to an IBM role outside the US or leave</b> the company by the end of the year.</li>
<li>Those who don't accept an overseas role get <b>three months' severance</b>, with 31 December as the last working day.</li>
<li>H-1B holders have reportedly been given <b>three weeks to decide</b>, according to employees' posts on the anonymous forum Blind.</li>
<li>On 19 November, IBM's careers site listed 1,278 consulting vacancies outside the US, and <b>1,125 of them were in India</b>.</li>
</ul>
<p>One employee wrote on Blind that moving to India could mean an estimated 80% pay cut. That is a personal estimate, not a figure from IBM. The report also notes wider pressure on US work visas, including the $100,000 fee on new H-1B petitions announced in September 2025, which has faced legal challenges.</p>

__CTA1__

<h2>Three paths if you come back</h2>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Path</th><th>Good for</th><th>Watch out for</th></tr></thead>
<tbody>
<tr><td><b>Take the IBM role in India</b></td><td>Steady income while you settle back</td><td>Local pay scales. Ask for the offer in writing before you decide</td></tr>
<tr><td><b>Join another company in India</b></td><td>People who want a team and a salary</td><td>Hiring takes time, so keep savings for a few months</td></tr>
<tr><td><b>Work for yourself</b></td><td>Experienced consultants with a network</td><td>Irregular income at first. Advances and written terms matter</td></tr>
</tbody>
</table></div>
<p>These aren't either-or. Many people take a job and build a few freelance clients on the side once their contract allows it.</p>

<h2>Before you take your first client in India</h2>
<ol>
<li><b>Read your exit terms.</b> Severance letters and employment contracts can include non-compete, non-solicitation and confidentiality clauses. Don't approach IBM's clients or use its material without checking.</li>
<li><b>Sort out tax residency.</b> The year you return can be a mixed one, and your residency status changes how Indian and foreign income is taxed. A chartered accountant can work it out from your travel dates.</li>
<li><b>Set up to be paid in India.</b> An Indian bank account and a UPI ID are enough to take payments from Indian clients. If your yearly turnover from services crosses the GST threshold, ₹20 lakh in most states and lower in some, you'll need GST registration.</li>
<li><b>Make one clear offer.</b> "SAP support for mid-sized manufacturers" or "cloud cost reviews for startups" is easier to buy than "IT consultant".</li>
<li><b>Start with people who know you.</b> Former colleagues now at Indian firms, and companies you worked with, are the quickest first clients.</li>
</ol>

<h2>Getting paid by clients in India</h2>
<p>Indian clients, especially small and mid-sized ones, are used to paying by UPI or bank transfer, and to being asked for an advance. Put it in the quote, next to the scope and price: "50% on acceptance, balance on delivery." <a href="/blog/50-percent-advance-payment-terms">50% advance payment terms</a> has wording you can copy, and <a href="/blog/advance-payment-request-message">this advance request message</a> works on WhatsApp.</p>

${h.tpl(1, "Telling your network you're available", `Hi {Name},

I'm moving back to India in {month} and will be taking independent {your field} work.

If your team needs help with {one specific thing}, I can start with a small, fixed-price piece of work so you can see how I work.

Happy to talk whenever suits you.

{Your name}`, "Send it one person at a time. Naming a small, specific piece of work gets more replies than a general announcement.")}

<p>DealInSec turns the quote, the agreement and the advance into one link. Your client opens it on their phone, accepts the quote, signs and pays the advance by UPI straight to you. DealInSec never touches the money. When you tap Advance received, the invoices are made for you.</p>

__CTA2__

<h2>The bottom line</h2>
<p>IBM is reported to be ending US sponsorship for most IBM Consulting roles, with a choice between a role abroad and leaving by 31 December. If you come back to India and want to work for yourself, check your exit terms, sort out tax residency, make one clear offer to people who know you, and take an advance before you start.</p>

${sources(SRC.bsIbm)}
${note("General information, not legal, tax or immigration advice. The IBM details are as reported by Business Standard, citing Bloomberg and employees' posts. IBM had not published a statement on them that we could read. Check your own terms with a lawyer and your tax position with a chartered accountant. DealInSec is not affiliated with IBM.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start work", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },

    /* ── Microsoft buyout and outage ──────────────────────────────────────── */
    {
      slug: "microsoft-buyout-india-freelancing-outlook-outage",
      cluster: "business",
      region: "IN",
      related: ["sap-layoffs-freelance-sap-consultant-india", "freelance-payment-terms", "advance-payment-request-message"],
      title: "Microsoft's Buyout Offer Reaches India: Should You Take It to Freelance?",
      metaTitle: "Microsoft Buyout in India: Take It to Freelance?",
      description:
        "Microsoft offered voluntary exits to about 60,000 staff, India included. What was offered, what to check before you take it, and how to start freelancing.",
      date: D,
      readMins: 7,
      excerpt: "Microsoft offered voluntary exits to about 60,000 employees in October, including in India, and then had a long Microsoft 365 outage in November. If you're weighing the offer to work for yourself, here is what was reported and what to check first.",
      hero: { src: "/blog/best-quotation-software-team.webp", alt: "A small team working together around a table, for a guide to freelancing after a voluntary exit offer", w: 1600, h: 1067 },
      faq: [
        { q: "Is Microsoft's buyout offer open in India?", a: "Newsweek reported that the voluntary exit offer, announced on 26 October 2026, covers selected divisions in the US, the UK, Canada and India, for staff at vice-president level and below. Check the terms in your own offer letter." },
        { q: "Is the Microsoft buyout a layoff?", a: "No. It is a voluntary offer, and Microsoft has stressed it does not mean 60,000 people will leave. Reports say those who accept leave on 31 December." },
        { q: "Did the buyouts cause the Microsoft 365 outage?", a: "There's no evidence of that. Microsoft blamed an issue from an earlier network capacity upgrade and said it was not a cyberattack. It has not linked the outage to staffing." },
        { q: "Was email lost in the Microsoft 365 outage?", a: "Reports say email was delayed, not lost: Microsoft extended its email timeout to 48 hours so messages queued instead of bouncing." },
        { q: "What should I check before accepting a voluntary exit to freelance?", a: "The payout and its tax treatment, any non-compete or confidentiality terms, health cover after you leave, and whether you have three to six months of expenses saved plus a first client lined up." },
      ],
      body: `<p class="lead">Microsoft is in India's top tech headlines for two reasons: a voluntary exit offer to about 60,000 employees, India included, and a Microsoft 365 outage that left Outlook and Teams patchy for many users worldwide in mid-November. If you are a Microsoft employee in India thinking about taking the offer to work for yourself, or a freelancer whose client work runs on one inbox, here is what was reported and what to do.</p>

<div class="answer"><p><b>Quick answer:</b> On 26 October 2026 Microsoft offered voluntary exits to about 60,000 staff at vice-president level and below in selected divisions in the US, the UK, Canada and India, Newsweek reported. Those who accept reportedly leave on 31 December. Before taking it to freelance, check the payout's tax, your exit terms and your savings, and line up a first client. And after the outage, don't let one inbox be the only place your quotes and payments live.</p></div>

${takeaways(
  "Voluntary offer to <b>about 60,000</b> staff, <b>India included</b>.",
  "It is <b>not a layoff</b>. Those who accept reportedly leave on <b>31 December</b>.",
  "The November outage <b>delayed email, didn't lose it</b>, reports say.",
  "Before you accept: <b>tax, exit terms, savings and a first client</b>.",
  "Keep client work in <b>more than one channel</b>.",
)}

<h2>What Microsoft offered</h2>
<p>According to ${SRC.newsweek}:</p>
<ul>
<li>The voluntary exit offer was announced on <b>26 October 2026</b> and went to roughly <b>60,000 employees</b>, about 27% of the workforce.</li>
<li>It covers staff at <b>vice-president level and below</b> in selected divisions, including AI experiences, Copilot, finance, human resources, Xbox, and Windows + Devices.</li>
<li>It applies in <b>the US, the UK, Canada and India</b>, with packages similar to Microsoft's standard severance.</li>
<li>Microsoft has stressed that the offer <b>does not mean 60,000 people are being laid off</b>.</li>
</ul>
<p>${SRC.yahoo} reports that those who accept leave on 31 December. We found no acceptance deadline in the reports. Your own offer letter is the only reliable source for that.</p>

<h2>The outage, briefly</h2>
<p>From about midday US Eastern time on Thursday 12 November, Outlook, Exchange Online, Teams and Copilot were disrupted for many users worldwide. Microsoft said the issue came from "an earlier network capacity upgrade", and said it was not a cyberattack, as ${SRC.yahoo} and ${SRC.newsweek} reported. Email was delayed rather than lost: Microsoft extended its email timeout to 48 hours, so messages queued instead of bouncing. Newsweek said airlines in India reported disruptions too. There's no evidence the buyouts caused the outage, and Microsoft hasn't linked the two.</p>

__CTA1__

<h2>Should you take the offer to freelance?</h2>
<p>Only you can decide, but these questions settle most of it:</p>
<ol>
<li><b>What will you actually receive after tax?</b> Ask a chartered accountant how the payout is taxed in your case before you sign.</li>
<li><b>What do the exit terms forbid?</b> Read the non-compete, non-solicitation and confidentiality clauses. Some limit who you can work for, and for how long.</li>
<li><b>Can you cover three to six months?</b> New freelancers rarely earn steadily in the first months. Count rent, EMIs and health cover, which usually ends with the job.</li>
<li><b>Do you have a first client?</b> One paying client lined up before your last day makes everything easier. Former colleagues and partners are the usual first buyers.</li>
<li><b>Is your offer specific?</b> "Power BI dashboards for retailers" sells faster than "freelance developer".</li>
</ol>

<h2>The outage lesson for freelancers</h2>
<p>If your quotes, approvals and payment reminders only live in one inbox, a day-long outage stops your business. Three simple habits help:</p>
<ul>
<li><b>Keep a second channel.</b> Have each client's phone number and agree that WhatsApp is fine for urgent work.</li>
<li><b>Keep your own copies.</b> Save signed quotes, agreements and invoices as PDFs outside your mailbox.</li>
<li><b>Don't let payment depend on one email.</b> A link your client can open from WhatsApp or email still works when one of them is down.</li>
</ul>

${h.tpl(1, "First message to a former colleague", `Hi {Name},

I've decided to go independent from {month}, focusing on {one specific service}.

If your team needs {one specific piece of work}, I can start with a small, fixed-price project so you can see how I work.

Happy to share details.

{Your name}`, "Send it one person at a time, and only once your exit terms allow it.")}

<p>When a client says yes, DealInSec puts the quote, the agreement and the advance in one link you can send on WhatsApp or email. Your client accepts, signs and pays the advance by UPI straight to you. DealInSec never touches the money. <a href="/blog/freelance-payment-terms">Freelance payment terms</a> has the wording to agree first.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Microsoft's voluntary exit offer reaches India, and those who accept reportedly leave on 31 December. If you're thinking of taking it to freelance, check the payout's tax, your exit terms, your savings and your first client before you sign. And whatever you decide, keep client work in more than one channel.</p>

${sources(SRC.newsweek, SRC.yahoo)}
${note("General information, not legal, tax or career advice. The offer and outage details are as reported by the outlets above. Your own offer letter and Microsoft's notices are the reliable sources. Check your terms with a lawyer and your tax with a chartered accountant. DealInSec is not affiliated with Microsoft.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start work", ""))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "")),
    },
  ];
}
