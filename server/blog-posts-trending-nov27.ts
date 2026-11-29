/**
 * Two posts published 27 Nov 2026, chosen from Google Trends India (past 48 hours and 7 days; business, technology and
 * jobs lists, read at 18:55 IST) and kept only where the searcher could plausibly need DealInSec as it is now: one link
 * where a client accepts a quote, signs and pays the advance (shared/deal-link-copy.ts).
 *
 *  - "employees' provident fund organisation" (10K+, with "employees provident fund organisation upi payment"): PF
 *    withdrawal through UPI, targeted for the end of December 2026 (Business Standard, 25 Nov, citing officials)
 *  - "sap" / "sap layoffs" (10K+): Bloomberg's 26-27 Nov report that SAP is weighing at least 10,000 job cuts, and how
 *    an SAP consultant in India can start freelancing safely
 *
 * Left out: Black Friday (we already have a 2026 post), gold and share prices, exam results.
 *
 * Same rules as the earlier trending files: reported plans are called reported, nothing is presented as decided
 * without an official notice, no forecasts, no invented people. DealInSec is described only as the one-link copy
 * describes it: the client pays the freelancer directly and DealInSec never touches the money.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 27 Nov 2026.</p>`;
const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
const note = (text: string) => `<p class="muted" style="font-size:13.5px">${text}</p>`;

const SRC = {
  bsUpi: ext("https://www.business-standard.com/finance/news/epfo-mulls-minimum-upi-withdrawals-of-1-000-eyes-december-end-rollout-126112501157_1.html", "Business Standard, 25 Nov 2026"),
  kotak: ext("https://www.kotakneo.com/news/personal-finance/epfo-upi-pf-withdrawal-launch-december-2026-withdrawal-limit-epfo-3-0/", "Kotak Neo, 24 Nov 2026"),
  openPress: ext("https://theopenpress.in/article/epf-upi-withdrawals-december-epfo-3-0", "The Open Press, 24 Nov 2026"),
  ani2025: ext("https://www.tribuneindia.com/news/business/from-may-end-withdraw-your-pf-through-upi-atm-labour-secretary", "ANI via The Tribune, 25 Mar 2025"),
  passbook: ext("https://passbook.epfindia.gov.in/", "EPFO member passbook"),
  bloomberg: ext("https://bworldonline.com/bloomberg/2026/11/27/797239/sap-weighs-cutting-at-least-10000-positions-in-ai-restructuring/", "Bloomberg via BusinessWorld, 27 Nov 2026"),
};

export function trendingNov27Posts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-27";
  return [
    /* ── PF through UPI ───────────────────────────────────────────────────── */
    {
      slug: "pf-withdrawal-through-upi-epfo-december-2026",
      cluster: "business",
      region: "IN",
      related: ["epfo-changes-pf-after-leaving-job-to-freelance", "advance-payment-terms", "upi-charges-for-freelancers-0-4-percent-mdr"],
      title: "PF Withdrawal Through UPI: When EPFO Plans to Start It, and What to Do Now",
      metaTitle: "PF Withdrawal Through UPI: When It Starts, What to Do",
      description:
        "EPFO is aiming to let members withdraw PF through UPI by the end of December 2026. What is planned, what isn't decided, and how to get your account ready.",
      date: D,
      readMins: 6,
      excerpt: "EPFO wants members to withdraw PF through UPI by the end of December, according to officials quoted by Business Standard. It isn't live yet and the details aren't final. What is planned, and what to fix in your account now.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop and papers on a desk, for a guide to PF withdrawal through UPI", w: 1600, h: 1067 },
      faq: [
        { q: "Can I withdraw PF through UPI now?", a: "Not yet, as far as we could find on 27 November 2026. EPFO is targeting the end of December 2026, according to officials quoted by Business Standard, but nothing has been officially launched. Until then, file claims the usual way on the EPFO member portal or the UMANG app." },
        { q: "What is the minimum PF withdrawal through UPI?", a: "EPFO is considering a minimum of 1,000 rupees per UPI withdrawal, according to Business Standard. That is under consideration, not decided." },
        { q: "Will the withdrawal rules change with UPI?", a: "No. Business Standard reports that withdrawals through UPI will follow the existing withdrawal rules. UPI changes how the money reaches you, not how much you can take or when." },
        { q: "Do I need to share my UPI PIN to receive PF money?", a: "Never. You don't enter a UPI PIN to receive money. Anyone asking for your PIN, an OTP or a screen share to 'release' your PF is trying to cheat you." },
        { q: "What should I do before the UPI option starts?", a: "Check that your UAN is active, your Aadhaar, PAN and bank account are linked and match your name, and every employer's deposits show in your passbook. Most delayed claims come from these mismatches." },
      ],
      body: `<p class="lead">Searches for EPFO and "UPI payment" rose this week, because EPFO is getting ready to let members withdraw PF through UPI. Officials say the end of December. EPFO has missed a UPI date before, and the details aren't final. Here is what is planned and what to get ready now.</p>

<div class="answer"><p><b>Quick answer:</b> PF withdrawal through UPI isn't live yet. EPFO is targeting the end of December 2026 and is considering a ₹1,000 minimum per withdrawal, according to officials quoted by Business Standard on 25 November. The existing withdrawal rules still apply. Get ready by checking your UAN, KYC and bank details, and never share a UPI PIN or OTP to "receive" PF money.</p></div>

${takeaways(
  "<b>Not live yet.</b> The target is the end of December 2026.",
  "A <b>₹1,000 minimum</b> per UPI withdrawal is being considered.",
  "<b>Same withdrawal rules</b>. UPI only changes how the money reaches you.",
  "Fix your <b>KYC and bank details</b> now. Mismatches delay claims.",
  "<b>No PIN to receive money.</b> Anyone asking for one is a scammer.",
)}

<h2>What EPFO is planning</h2>
<p>According to ${SRC.bsUpi}, citing officials aware of the matter:</p>
<ul>
<li><b>Target:</b> the facility is aimed for launch by the end of December 2026.</li>
<li><b>Minimum:</b> EPFO is considering ₹1,000 as the smallest UPI withdrawal, so that many small claims don't overload its processing.</li>
<li><b>Rules:</b> members will be able to withdraw part of their PF, subject to the existing withdrawal rules.</li>
<li><b>Readiness:</b> the technology is ready and two rounds of testing are done. Glitches remain in the move to EPFO's new software platform, CITES 2.0, and are being fixed first.</li>
</ul>
<p>${SRC.kotak} reports that the facility would connect a member's UAN with UPI, and only for bank accounts that are verified and linked to the EPFO account. It also says balances may be shown through the BHIM app. Neither detail has been officially announced, so treat them as reported.</p>

<h2>Why to treat the date with care</h2>
<p>This isn't the first UPI date. In March 2025 the Labour Secretary said members would be able to withdraw through UPI and ATMs by the end of May or June 2025, as ${SRC.ani2025} reported. That date passed. The wider EPFO upgrade, called EPFO 3.0, is now reported for February 2027 by ${SRC.kotak} and ${SRC.openPress}. Plan as if the UPI option might come a little later than December.</p>

__CTA1__

<h2>What to get ready now</h2>
<p>Whatever the launch date, the same checks decide whether your claim goes through:</p>
<ol>
<li><b>Activate your UAN</b> and keep the password handy.</li>
<li><b>Match your KYC.</b> Aadhaar, PAN and bank account must carry the same name and date of birth as your EPFO record.</li>
<li><b>Link the bank account you'll use.</b> Reports say UPI withdrawals will go only to verified, linked accounts.</li>
<li><b>Open your passbook.</b> The ${SRC.passbook} shows each employer's deposits. Missing months are easier to fix before you claim.</li>
<li><b>Merge old PF accounts</b> under one UAN if you have had several employers.</li>
</ol>

<h2>Watch out for PF scams</h2>
<p>New payment features attract fake "helpers". Remember three rules:</p>
<ul>
<li>You <b>never enter a UPI PIN to receive money</b>. A PIN is only for paying.</li>
<li>No real EPFO official will ask for an OTP, a screen share or a "processing fee" to release your PF.</li>
<li>Use only EPFO's own website, the UMANG app or your own UPI app once the option goes live.</li>
</ul>

<h2>If you've left a job to freelance</h2>
<p>Faster access to PF is useful, but it is still retirement money. <a href="/blog/epfo-changes-pf-after-leaving-job-to-freelance">Our guide to PF after leaving a job</a> covers what the November board decisions change, and why PF should be your last source of runway, not your first.</p>
<p>The steadier source is your own work: ask every new client for an advance before you start. <a href="/blog/advance-payment-terms">How to ask for an advance</a> has the wording, and <a href="/blog/advance-payment-request-message">this advance request message</a> is ready to send.</p>
<p>DealInSec makes that one step. You send your client one link. They accept your quote, sign and pay the advance by UPI, straight to you. DealInSec never touches the money and takes no cut.</p>

__CTA2__

<h2>The bottom line</h2>
<p>PF withdrawal through UPI is planned for the end of December 2026, with a ₹1,000 minimum under consideration and the same withdrawal rules as today. It isn't live yet, and an earlier date was missed. Fix your UAN, KYC and bank details now, and never share a PIN or OTP to receive money.</p>

${sources(SRC.bsUpi, SRC.kotak, SRC.openPress, SRC.ani2025, SRC.passbook)}
${note("General information, not tax, legal or financial advice. The plans above are as reported by the outlets listed, citing officials. EPFO had not announced the facility officially by 27 November 2026. Check EPFO's website before you rely on any date or limit. DealInSec is not affiliated with EPFO.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start work", "Send your client one link. They accept your quote, sign and pay the advance by UPI. Money comes straight to you. First 5 links free, no card needed."))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "Make your quote in two minutes and send it on WhatsApp. Your client needs no app or login. First 5 links free, no card needed.")),
    },

    /* ── SAP layoffs ──────────────────────────────────────────────────────── */
    {
      slug: "sap-layoffs-freelance-sap-consultant-india",
      cluster: "business",
      region: "IN",
      related: ["laid-off-from-tech-first-freelance-client", "50-percent-advance-payment-terms", "freelance-payment-terms"],
      title: "SAP Layoffs 2026: How to Start Freelancing as an SAP Consultant in India",
      metaTitle: "SAP Layoffs: Start Freelancing as an SAP Consultant",
      description:
        "Bloomberg reports SAP is weighing at least 10,000 job cuts. What is known, what isn't, and how an SAP consultant in India can start freelancing safely.",
      date: D,
      readMins: 7,
      excerpt: "SAP is preparing a plan to cut at least 10,000 roles, Bloomberg reports, though nothing is final. If you work in the SAP world in India, here is what is known, and a careful way to start taking freelance work.",
      hero: { src: "/blog/quotation-vs-proposal-discussion.webp", alt: "A client and a consultant going over a quotation, for a guide to freelancing as an SAP consultant", w: 1600, h: 1067 },
      faq: [
        { q: "Is SAP laying off employees in India?", a: "Nothing India-specific has been reported. Bloomberg reported on 26 November 2026 that SAP is preparing a plan to cut at least 10,000 positions worldwide, with the number not final and subject to labour negotiations. SAP declined to say whether cuts are planned." },
        { q: "When could SAP announce job cuts?", a: "Bloomberg notes that SAP has historically announced big restructurings in late January, alongside its full-year results. That is a pattern, not an announced date." },
        { q: "Can an SAP consultant freelance in India?", a: "Yes. Companies and SAP partners hire independent consultants for support, small changes, upgrades and short project roles. Check your current employment contract first for notice, moonlighting and non-compete terms." },
        { q: "Do I need GST registration as a freelance SAP consultant?", a: "Generally once your yearly turnover from services crosses the GST threshold, which is 20 lakh rupees in most states and lower in some. Some clients ask for it earlier. Ask a chartered accountant about your case." },
        { q: "Should I take an advance from company clients?", a: "Yes, for a new client. A part-payment before you start, written into the agreement, protects you if the project is cancelled or delayed. Many companies accept it when the terms are clear." },
      ],
      body: `<p class="lead">"SAP layoffs" jumped in Indian searches after Bloomberg reported that SAP is planning to cut at least 10,000 roles. India is one of SAP's biggest bases, and thousands more work for SAP partners. If you are an SAP consultant wondering what's next, here is what is actually known, and a careful way to start taking freelance work.</p>

<div class="answer"><p><b>Quick answer:</b> Bloomberg reports SAP is preparing to cut at least 10,000 positions, at least 9% of its workforce, as part of an AI-first restructuring. The number isn't final, and SAP declined to comment on cuts. Nothing India-specific has been reported. If you want a freelance option, check your employment contract first, then start small: one module, one clear offer, a written agreement and an advance before you start.</p></div>

${takeaways(
  "Reported: <b>at least 10,000 roles</b>, not final, no India figure.",
  "SAP has often announced restructurings in <b>late January</b>.",
  "Check your <b>contract</b> for notice, moonlighting and non-compete terms first.",
  "Freelance SAP work is usually <b>support, small changes and short projects</b>.",
  "Always <b>write the scope down and take an advance</b>.",
)}

<h2>What Bloomberg reported</h2>
<p>According to ${SRC.bloomberg}, citing people familiar with the matter:</p>
<ul>
<li>SAP is preparing a plan to eliminate <b>at least 10,000 positions</b>, affecting at least 9% of its global workforce.</li>
<li>The total <b>hasn't been finalised</b> and may change after labour negotiations.</li>
<li>All departments have been asked to find areas for cuts, with <b>product, engineering and sales</b> in particular focus.</li>
<li>SAP said it "continuously reviews its organization to ensure it remains aligned with its strategy and customer needs", and declined to comment on whether cuts are planned.</li>
</ul>
<p>Some context from the same report: SAP has historically announced major restructurings in late January with its full-year results. Its 2024 programme affected around 10,000 positions and was handled mainly through voluntary departures and retraining. In Germany, its largest base, an employment guarantee runs through 2028. SAP employs more than 110,000 people worldwide. The report gives no figure for India.</p>
<p>So nothing is decided, and nobody outside SAP knows who will be affected. If you work at SAP or a partner, there's no need to panic, but it's a sensible moment to build an option of your own.</p>

__CTA1__

<h2>What freelance SAP work looks like</h2>
<p>Independent SAP consultants usually get work in a few shapes:</p>
<div class="tbl-scroll"><table class="cmp">
<thead><tr><th>Type of work</th><th>Who buys it</th><th>How to price it</th></tr></thead>
<tbody>
<tr><td><b>Support retainer</b> for a module you know well</td><td>Mid-sized companies running SAP without a big in-house team</td><td>A fixed monthly fee for an agreed number of hours</td></tr>
<tr><td><b>Small changes</b>: a report, a form, an interface fix</td><td>Companies and SAP partners with a backlog</td><td>A fixed price per piece of work, with a clear list of what's included</td></tr>
<tr><td><b>Short project roles</b> in an upgrade or rollout</td><td>SAP partners and system integrators who need an extra hand</td><td>A day or monthly rate for a fixed period</td></tr>
<tr><td><b>Training and handholding</b> for users after go-live</td><td>Companies that just went live</td><td>Per session or per batch</td></tr>
</tbody>
</table></div>
<p>The first clients usually come from people who already know your work: former managers, colleagues who moved to partners, and companies you supported. One clear message to each beats a generic profile on a job site.</p>

<h2>Five things to check before your first freelance project</h2>
<ol>
<li><b>Your current contract.</b> If you're still employed, read the notice, moonlighting, conflict-of-interest and non-compete terms. Don't take work from your employer's clients without clearing it.</li>
<li><b>Confidential material.</b> Never reuse your employer's documents, code or client data. Build your own templates.</li>
<li><b>Tax.</b> Company clients may deduct TDS from your fee, which you claim back when you file. GST registration is generally needed once your yearly turnover from services crosses ₹20 lakh in most states, lower in some. A chartered accountant can set this up in a day.</li>
<li><b>Scope in writing.</b> SAP work grows quietly: "just one more field" becomes a week. List what's included and what counts as a change.</li>
<li><b>An advance.</b> New company clients can take 45 days or more to pay an invoice. A part-payment before you start protects you if the project slips or is cancelled. <a href="/blog/50-percent-advance-payment-terms">50% advance payment terms</a> has wording you can adapt.</li>
</ol>

${h.tpl(1, "A message to a former colleague or client", `Hi {Name},

I'm now taking independent SAP {module} work, alongside {or: after} my time at {company}.

If your team needs help with {support / small changes / an upgrade}, I can start with a small, fixed-price piece, for example {one specific task}, so you can see how I work.

Happy to share details if useful.

{Your name}`, "Send it one person at a time, and name a real, small task. It is easier to say yes to one piece of work than to a consultant in general.")}

<h2>Getting the first advance without awkwardness</h2>
<p>Put the advance in the quote, not in a follow-up message. "50% on acceptance, balance on delivery" reads as normal business when it is written next to the scope and price. <a href="/blog/freelance-payment-terms">Freelance payment terms</a> covers the rest of the wording.</p>
<p>DealInSec turns that into one link. Your client opens it, accepts the quote, signs online and pays the advance by UPI or through your own payment link, straight to you. DealInSec never touches the money. Once you confirm the advance, both invoices are made for you.</p>

__CTA2__

<h2>The bottom line</h2>
<p>Bloomberg reports SAP is weighing at least 10,000 job cuts, but nothing is final and no India figure has been reported. If you want an option of your own, check your contract, start with one module and one small, fixed offer, write the scope down, and take an advance before you start.</p>

${sources(SRC.bloomberg)}
${note("General information, not legal, tax or career advice. The SAP plans are as reported by Bloomberg, citing unnamed people. SAP has not confirmed any job cuts. Check your employment contract with a lawyer and your tax setup with a chartered accountant. DealInSec is not affiliated with SAP.")}`
        .replace("__CTA1__", h.cta("Get the advance before you start work", "Send your client one link. They accept your quote, sign and pay the advance. Money comes straight to you. First 5 links free, no card needed."))
        .replace("__CTA2__", h.cta("Quote, sign and advance in one link", "Make your quote in two minutes and send it on WhatsApp or email. Your client needs no app or login. First 5 links free, no card needed.")),
    },
  ];
}
