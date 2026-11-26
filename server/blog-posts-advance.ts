/**
 * Three "get the advance" guides, 26 Nov 2026, for the one-link product (quote → sign → advance by UPI). Each targets a
 * family of searches seen in Google India autocomplete that day:
 *
 *  - advance-payment-request-message: "how to ask for advance payment professionally (in message / from client
 *    sample / email)", "advance payment letter format", "how to ask client for advance payment politely".
 *  - 50-percent-advance-payment-terms: "50 advance payment terms and conditions (sample)", "50 advance payment 50
 *    after delivery", "50 advance payment quotation sample", "advance payment agreement format".
 *  - quotation-acceptance-letter-format: "quotation acceptance letter (format / email / sample / signature)".
 *
 * advance-payment-terms (blog.ts) stays the pillar on WHY and HOW MUCH; these three are the copy-ready wording. Simple
 * words for Indian freelancers. No statistics, no legal advice, and DealInSec is described only as it works: it never
 * collects or holds client money, and its signature is electronic acceptance with an audit record, not Aadhaar eSign.
 */
import type { BlogPost } from "./blog";
import type { TrendingHelpers } from "./blog-posts-trending";

const takeaways = (...items: string[]) =>
  `<div class="callout tip"><p><b>Key takeaways</b></p><ul style="margin:6px 0 0">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;

export function advancePosts(h: TrendingHelpers): BlogPost[] {
  const D = "2026-11-26";
  const oneLinkCta = () =>
    h.cta(
      "Send the quote, signature and advance in one link",
      "Your client opens one link on WhatsApp, taps Accept, signs and pays the advance by UPI, straight to you. Free, no card needed.",
    );
  return [
    /* ── How to ask for advance payment ─────────────────────────────────── */
    {
      slug: "advance-payment-request-message",
      cluster: "getting-paid",
      region: "IN",
      related: ["advance-payment-terms", "50-percent-advance-payment-terms", "payment-reminder-message-to-client"],
      title: "How to Ask for Advance Payment Professionally: 10 Messages for WhatsApp and Email",
      metaTitle: "How to Ask for Advance Payment: 10 Message Samples",
      description:
        "Polite, clear messages to ask a client for advance payment on WhatsApp or email, plus an advance payment letter format. Copy, change the details and send.",
      date: D,
      readMins: 7,
      excerpt: "Asking for an advance feels awkward only when the words are wrong. Here are 10 short messages for WhatsApp and email, for every moment from the first quote to a client who goes quiet, plus a simple letter format.",
      hero: { src: "/blog/deal-thread-meeting.webp", alt: "A freelancer and a client talking over a laptop, agreeing on the advance before work starts", w: 1600, h: 1067 },
      faq: [
        { q: "How do I ask a client for advance payment politely?", a: "Make it part of how you work, not a special request. Say it once, plainly, with the amount and what happens next: \"To book your slot I take 50% in advance, which is ₹15,000. Once it's in, I start on Monday.\" Don't apologise for it and don't explain your finances." },
        { q: "When should I ask for the advance?", a: "In the quote itself, before any work starts. If the advance is written in the quote the client accepts, the reminder later is just following what was agreed. Asking after you have started is much harder." },
        { q: "How much advance should a freelancer ask for?", a: "50% is the most common for small projects in India. For bigger or longer work, 30% to start plus milestones also works. For very small jobs, or a new client you don't know, full payment in advance is fair." },
        { q: "What if the client refuses to pay any advance?", a: "Offer a smaller first step rather than free work: a paid first milestone, a smaller advance, or a short paid trial. If they refuse every option, that tells you how the final payment will go." },
        { q: "Should I start work after the client sends a payment screenshot?", a: "Wait until the money shows in your bank account or UPI app. Screenshots can be edited and payments can fail after the screenshot was taken." },
      ],
      body: `<p class="lead">Most freelancers don't lose money because clients are bad. They lose it because work started before any money came in. Asking for an advance is normal, and clients who pay their bills expect it. The trick is to ask early, once, in plain words. Below are 10 messages you can copy for each moment, from the first quote to a client who has gone quiet.</p>

<div class="answer"><p><b>Quick answer:</b> ask for the advance in your quote, before work starts. Give the exact amount, how to pay and what happens after: "To start, I take 50% in advance (₹15,000). You can pay by UPI to yourname@okaxis. I'll start the work as soon as it reaches me." Keep it short, don't apologise, and start only when the money is in your account.</p></div>

${takeaways(
  "Put the advance <b>in the quote</b>, not in a message after work starts.",
  "Always say <b>the amount in rupees</b>, not only the percentage.",
  "Make paying easy: <b>UPI ID, QR code or a payment link</b> in the same message.",
  "Start work when the money is <b>in your account</b>, not when you see a screenshot.",
)}

<h2 id="the-rules">Four rules for asking</h2>
<ol>
  <li><b>Ask before the work, not after.</b> "I start after the advance" is easy to say on day one and very hard on day ten.</li>
  <li><b>Say the number.</b> "50% advance" makes the client work it out. "₹15,000 advance (50% of ₹30,000)" doesn't.</li>
  <li><b>Say what happens next.</b> "I'll start on Monday once it's in" turns the advance into a booking, not a demand.</li>
  <li><b>Don't explain or apologise.</b> You don't need a reason. "This is how I work with all clients" is enough.</li>
</ol>

<h2 id="whatsapp-messages">Advance payment messages for WhatsApp</h2>

${h.tpl(1, "With the quote", `Hi Rahul, thanks for the call! Here's the quote for the website: ₹30,000 in total.

To start, I take 50% in advance: ₹15,000. The balance ₹15,000 is due on delivery.

You can pay by UPI to priya@okaxis. I'll start as soon as it reaches me, and the first draft will be ready in 7 days.`, "Send it with your quote, so the advance is part of the deal from the start.")}

${h.tpl(2, "Client said yes", `Great, happy to work on this with you! 🙏

To book your slot, please pay the advance of ₹15,000 by UPI to priya@okaxis (or scan the QR I'm sending).

I'll start on Monday once it's in.`, "The moment they say yes. This is the most important message: send it the same day.")}

${h.tpl(3, "Short and direct", `Hi Rahul, sharing the payment details for the advance:

Amount: ₹15,000 (50%)
UPI ID: priya@okaxis
Name: Priya Sharma

Work starts once it's received. Thanks!`)}

${h.tpl(4, "Friendly reminder, advance not paid yet", `Hi Rahul, just checking on the advance of ₹15,000 for the website. I've kept Monday free to start on it.

If it's easier, here's the UPI ID again: priya@okaxis. Let me know if anything is unclear in the quote.`, "Two or three days after they said yes and nothing has come.")}

${h.tpl(5, "Client wants you to start first", `I understand! I follow the same process with every client: 50% to start and 50% on delivery. It keeps both of us safe and lets me block time for your project.

If ₹15,000 is too much right now, I can split it: ₹9,000 to start and the rest on delivery. Shall I go ahead with that?`, "When the client asks you to start without an advance. Offer a smaller step, not free work.")}

${h.tpl(6, "Slot is about to go", `Hi Rahul, quick update: I can hold the start date of 2 December till Friday. After that I'll have to give the slot to the next project.

The advance is ₹15,000 by UPI to priya@okaxis. Happy to start once it's in.`, "Only if it's true. A real deadline is fair; a fake one damages trust.")}

${h.tpl(7, "Payment received", `Received the ₹15,000 advance, thank you! 🙏

Starting today. You'll get the first draft by 9 December. I'll send the invoice for the advance shortly.`, "Thank them, confirm the date, and send the advance invoice. It builds trust for the final payment.")}

<h2 id="email-messages">Advance payment request by email</h2>

${h.tpl(8, "Email with the quote", `Subject: Quote for website design – advance to start

Hi Rahul,

Thank you for your time today. Please find the quote for the website attached.

Total: ₹30,000
Advance to start: ₹15,000 (50%)
Balance: ₹15,000 on delivery

You can pay the advance by UPI to priya@okaxis or by bank transfer to the account in the quote. I'll start on the next working day after it's received, and the first draft will be ready within 7 days.

Please reply to this email to confirm, and let me know if you have any questions.

Regards,
Priya Sharma`)}

${h.tpl(9, "Email reminder", `Subject: Advance for website design – start date

Hi Rahul,

A quick reminder about the advance of ₹15,000 for the website project. Once it's received, I'll start the work and share the first draft within 7 days.

Payment details:
UPI: priya@okaxis
Bank: details in the attached quote

Please let me know if you need a proforma invoice for your accounts.

Regards,
Priya`)}

<h2 id="advance-payment-letter-format">Advance payment letter format</h2>
<p>Some companies need a formal letter or a proforma invoice before they can release an advance. Keep it to one page:</p>

${h.tpl(10, "Advance payment request letter", `[Your name / business name]
[Address, phone, email]
[GSTIN, if registered]

Date: 26 November 2026

To,
[Client name]
[Company name and address]

Subject: Request for advance payment – [project name]

Dear [Name],

As per our quotation no. [Q-104] dated [date], accepted on [date], I request an advance payment of ₹15,000 (Rupees Fifteen Thousand only), which is 50% of the total project value of ₹30,000.

The work will start on receipt of the advance. The balance of ₹15,000 will be due within 7 days of delivery.

Payment details:
Account name: [name]
Bank and branch: [bank]
Account number: [number]
IFSC: [code]
UPI ID: [yourname@bank]

Thank you.

Yours sincerely,
[Name]
[Signature]`)}

<p>If the client's company needs a document for its accounts, send a <a href="/tools/proforma-invoice-generator">proforma invoice</a> with the letter. After the money arrives, send a proper tax invoice for the advance.</p>

${oneLinkCta()}

<h2 id="make-it-easy-to-pay">Make it easy to pay</h2>
<p>The more steps between "yes" and "paid", the more clients stop halfway. Put everything in one message: the amount, your UPI ID and a QR code. The free <a href="/tools/upi-payment-link-generator">UPI payment link generator</a> makes the link, the QR and the WhatsApp message for you.</p>
<p>Even better is one link that does it all. With <a href="/">DealInSec</a>, the client opens your quote, taps Accept, signs the agreement and pays the advance by UPI on the same page. The money goes straight to your account; DealInSec never touches it.</p>

<h2 id="when-they-dont-pay">When the client still doesn't pay</h2>
<p>If a client agrees but never pays the advance, don't start "just a little". Send message 4, then message 6 if there is a real deadline. If they still go quiet, let the slot go and move on politely. A client who won't pay ₹15,000 to start rarely pays ₹30,000 at the end. For what to agree in writing about the advance, see <a href="/blog/50-percent-advance-payment-terms">50% advance payment terms</a>, and for the reasons behind the advance, <a href="/blog/advance-payment-terms">how to ask for advance without losing the deal</a>.</p>
<p class="muted" style="font-size:13.5px">This guide is general information, not legal or tax advice.</p>`,
    },

    /* ── 50% advance payment terms ───────────────────────────────────────── */
    {
      slug: "50-percent-advance-payment-terms",
      cluster: "getting-paid",
      region: "IN",
      related: ["advance-payment-terms", "advance-payment-request-message", "freelance-payment-terms"],
      title: "50% Advance Payment Terms and Conditions: Samples for Quotes, Agreements and Invoices",
      metaTitle: "50% Advance Payment Terms and Conditions (Samples)",
      description:
        "Ready-to-use 50% advance payment terms for your quotation, agreement and invoice: 50% advance and 50% on delivery, milestones, refunds and late payment. Simple samples for India.",
      date: D,
      readMins: 7,
      excerpt: "\"50% advance, 50% on delivery\" is the most common payment term for freelance work in India. Here is exactly how to write it in your quote, your agreement and your invoice, with samples for refunds, delays and changes.",
      hero: { src: "/blog/make-quotation-online-desk.webp", alt: "Writing payment terms on a quotation at a desk", w: 1600, h: 1067 },
      faq: [
        { q: "What does 50% advance payment mean?", a: "The client pays half the total price before work starts, and the other half when the work is delivered. On a ₹40,000 project, that is ₹20,000 to start and ₹20,000 on delivery." },
        { q: "Is a 50% advance normal in India?", a: "Yes, for freelance and small agency work it is very common, especially for design, websites, video and photography. Bigger or longer projects often use a smaller advance plus milestone payments." },
        { q: "Is the advance refundable?", a: "Only if your terms say so. A common fair rule: if the client cancels before work starts, refund the advance minus any costs; once work has started, the advance covers the work done and is not refunded. Write your rule down before the client pays." },
        { q: "Should I charge GST on the advance?", a: "If you are registered for GST, tax generally applies when you receive an advance for services, so issue an invoice or receipt for it. Rules can change and depend on your case, so check with your CA." },
        { q: "What if the client wants to pay the balance after 30 days?", a: "You can agree to it, but write the exact due date, such as \"balance within 30 days of delivery\", and say when you hand over final files. Many freelancers hand over final files only after full payment." },
      ],
      body: `<p class="lead">"50% advance, 50% on delivery" is the most common payment term for freelance work in India. It is fair to both sides: you don't work for free, and the client doesn't pay for work they haven't seen. But the term only protects you if it is written clearly, in the quote the client accepts. Here are samples you can copy.</p>

<div class="answer"><p><b>Quick answer:</b> write it like this: <i>"50% of the total (₹20,000) is payable in advance to start the work. The balance 50% (₹20,000) is payable within 7 days of delivery. Work starts after the advance is received. Final files are shared after full payment."</i> Put it in your quotation, repeat it in the agreement, and send an invoice for each part.</p></div>

${takeaways(
  "Write the <b>amounts in rupees</b>, not just \"50%\".",
  "Say <b>when work starts</b>: after the advance is received.",
  "Give the balance <b>a due date</b>, like \"within 7 days of delivery\".",
  "Say what happens on <b>cancellation, delay and extra changes</b>.",
)}

<h2 id="the-basic-term">The basic 50/50 term</h2>
${h.tpl(1, "50% advance, 50% on delivery", `Payment terms
1. Total project fee: ₹40,000.
2. 50% advance (₹20,000) is payable to start the work. Work starts after the advance is received.
3. The balance 50% (₹20,000) is payable within 7 days of delivery.
4. Final files are shared after full payment.`, "The short version. Put it at the bottom of your quotation.")}

<h2 id="variants">Common variants</h2>
${h.tpl(2, "50% advance, 50% before final files", `1. 50% advance (₹20,000) to start the work.
2. A preview (watermarked or low resolution) is shared for approval.
3. The balance 50% (₹20,000) is payable after approval. Final files are shared once it is received.`, "Good for design, video and photography, where the files are the product.")}

${h.tpl(3, "Milestones for bigger projects", `1. 30% advance (₹30,000) to start the work.
2. 40% (₹40,000) on approval of the design / first version.
3. 30% (₹30,000) on final delivery, before handover.
Each part is due within 7 days of its milestone. Work on the next milestone starts after the previous payment.`, "For projects over a month long, or above about ₹1 lakh.")}

${h.tpl(4, "Full advance for small jobs", `100% payment in advance. The work starts after payment is received.`, "For small jobs, rush jobs and new clients you don't know.")}

<h2 id="protect-yourself">Terms that protect the advance</h2>
${h.tpl(5, "Cancellation and refund", `Cancellation
- If the client cancels before work starts, the advance is refunded minus any costs already paid (such as stock images, fonts or travel).
- If the client cancels after work starts, the advance is not refunded. Work done beyond the advance is charged at the agreed rate.`)}

${h.tpl(6, "Client delays", `If the client does not send content, feedback or approvals for more than 15 days, the project is put on hold. Restarting may move the delivery date. If the project is on hold for more than 60 days, the work done is invoiced and the project is closed.`)}

${h.tpl(7, "Changes and extra work", `The fee includes 2 rounds of changes. More changes, or work not listed in this quote, are charged extra at ₹[rate] per hour / as quoted separately, and will be confirmed before starting.`)}

${h.tpl(8, "Late payment", `If the balance is not paid within 7 days of delivery, interest of 1.5% per month may be charged on the unpaid amount, within the limits of the law.`, "If you are registered as an MSME (Udyam), you may have extra rights for business clients. See our MSME 45-day rule guide.")}

<p>For the MSME rule, read <a href="/blog/msme-payment-rule-45-days-samadhaan">the MSME 45-day payment rule</a>. For how to word your other terms, see <a href="/blog/freelance-payment-terms">freelance payment terms</a> and <a href="/blog/freelance-contract-terms">10 contract clauses that protect you</a>.</p>

${oneLinkCta()}

<h2 id="where-to-write-it">Where to write it</h2>
<ul>
  <li><b>In the quotation.</b> This is the most important place. When the client accepts a quote that says "50% advance to start", the advance is part of the deal. The free <a href="/tools/quotation-maker">quotation maker</a> has a terms box for this.</li>
  <li><b>In the agreement.</b> Repeat the same words. If they differ from the quote, clients pick the one they like. A free <a href="/tools/service-agreement-template">service agreement template</a> has a payment section.</li>
  <li><b>On the invoices.</b> Send one invoice for the advance and one for the balance. Each should say which part it is: "Advance (50%) for website project as per quotation Q-104".</li>
</ul>
<p>DealInSec does all three from one deal: the quote, the agreement the client signs and both invoices use the same numbers, so nothing can drift. The client accepts, signs and pays the advance by UPI on one link.</p>

<h2 id="advance-invoice">Sample advance payment invoice line</h2>
${h.tpl(9, "Invoice for the advance", `Invoice no: INV-2026-041
Date: 26 November 2026
Bill to: [Client name and address]

Description: Advance payment (50%) for website design, as per quotation Q-104 dated 20 November 2026
Amount: ₹20,000
[GST, if registered]
Total: ₹20,000

Status: Paid on 26 November 2026 by UPI`, "Send it after the advance reaches you. Then send the balance invoice on delivery.")}

<h2 id="asking-for-it">Asking for it</h2>
<p>Once the terms are written, asking is easy: you're only following the quote. For copy-ready messages, see <a href="/blog/advance-payment-request-message">how to ask for advance payment professionally</a>. To collect it by UPI with a QR code, use the free <a href="/tools/upi-payment-link-generator">UPI payment link generator</a>.</p>
<p class="muted" style="font-size:13.5px">These samples are general information, not legal or tax advice. For large contracts, ask a lawyer or CA to check your terms.</p>`,
    },

    /* ── Quotation acceptance letter ─────────────────────────────────────── */
    {
      slug: "quotation-acceptance-letter-format",
      cluster: "client-workflow",
      region: "IN",
      related: ["quotation-format", "quotation-vs-proposal", "50-percent-advance-payment-terms"],
      title: "Quotation Acceptance Letter Format: Sample Letter, Email and Online Acceptance",
      metaTitle: "Quotation Acceptance Letter Format (Samples)",
      description:
        "How a client accepts a quotation: a quotation acceptance letter format, an email sample, a short WhatsApp reply, and how online acceptance with a signature works. Simple samples for India.",
      date: D,
      readMins: 6,
      excerpt: "A \"yes\" on a phone call is easy to forget. A quotation acceptance letter, email or online acceptance puts it in writing. Here are samples for each, and what the acceptance should include.",
      hero: { src: "/blog/quotation-vs-proposal-discussion.webp", alt: "A client and a freelancer going over a quotation before accepting it", w: 1600, h: 1067 },
      faq: [
        { q: "What is a quotation acceptance letter?", a: "A short letter or email in which the client confirms they accept your quotation: the quote number, the amount, the scope and the payment terms. It turns a spoken yes into a written one." },
        { q: "Who writes the quotation acceptance letter?", a: "The client sends it, but it is fine for you to send them a ready format to fill in or reply to. Many freelancers now use online acceptance instead: the client taps Accept on the quote and signs." },
        { q: "Is a WhatsApp \"OK\" enough to accept a quotation?", a: "It is better than nothing, but a one-word reply rarely says which quote, which amount or which terms. Ask the client to confirm the quote number and amount in their reply, or use a written or online acceptance." },
        { q: "Is an accepted quotation a contract?", a: "In India, an offer that is accepted can form a contract under the Indian Contract Act, 1872, but whether a particular quotation is binding depends on its terms. For anything large, a signed agreement is safer. This is general information, not legal advice." },
        { q: "Can a client accept a quotation online with a signature?", a: "Yes. Online acceptance tools record who accepted, when and what they accepted. DealInSec records electronic acceptance with an audit trail; this is not the same as an Aadhaar eSign or a certificate-based digital signature." },
      ],
      body: `<p class="lead">A client saying "yes, go ahead" on a call feels like a deal. Two weeks later, when the work is done, "yes" can turn into "I thought it included the logo too" or "we never agreed to 50% advance". A written acceptance of your quotation stops that. Here are samples for a formal letter, an email, a WhatsApp reply and online acceptance.</p>

<div class="answer"><p><b>Quick answer:</b> a quotation acceptance letter says: <i>"We accept your quotation no. Q-104 dated 20 November 2026 for website design at ₹30,000, on the terms in the quotation, including 50% advance."</i> It names the quote number, date, work, amount and terms, and is signed by someone who can approve the spend. An email or online acceptance with the same details works too.</p></div>

${takeaways(
  "Acceptance must name <b>the quote number, the amount and the terms</b>.",
  "It should come from <b>someone who can approve the payment</b>.",
  "\"OK\" on WhatsApp is weak; ask for the <b>quote number and amount</b> in the reply.",
  "Online acceptance records <b>who, when and what</b> automatically.",
)}

<h2 id="what-to-include">What a quotation acceptance should include</h2>
<ol>
  <li><b>The quotation number and date</b>, so there is no doubt which version they accepted.</li>
  <li><b>The work</b>, in a line or by referring to the quote.</li>
  <li><b>The total amount</b>, and GST if any.</li>
  <li><b>The payment terms</b>, especially the advance.</li>
  <li><b>The start or delivery date</b>, if agreed.</li>
  <li><b>Name, role and signature</b> of the person accepting, and the date.</li>
</ol>

<h2 id="letter-format">Quotation acceptance letter format</h2>
${h.tpl(1, "Formal letter", `[Client company letterhead]

Date: 22 November 2026

To,
Priya Sharma
Priya Designs
[Address]

Subject: Acceptance of quotation no. Q-104 dated 20 November 2026

Dear Ms Sharma,

We are pleased to accept your quotation no. Q-104 dated 20 November 2026 for the design and development of our company website, for a total of ₹30,000 (Rupees Thirty Thousand only) plus GST as applicable.

We agree to the terms in the quotation, including:
- 50% advance (₹15,000) before the work starts
- Balance 50% (₹15,000) within 7 days of delivery
- 2 rounds of changes included
- Delivery within 21 days of the advance

Please go ahead with the work. The advance will be paid by [date].

Yours sincerely,
[Name]
[Designation]
[Company name]
[Signature and stamp]`, "Bigger companies often send this on their letterhead. You can send them this format to fill in.")}

<h2 id="email-format">Quotation acceptance email sample</h2>
${h.tpl(2, "Email from the client", `Subject: Accepted – Quotation Q-104 for website design

Hi Priya,

We accept your quotation Q-104 dated 20 November 2026 for the website design at ₹30,000, on the terms in the quote, including 50% advance to start and the balance within 7 days of delivery.

We'll pay the advance of ₹15,000 by Friday. Please go ahead.

Regards,
Rahul Mehta
Founder, Mehta Foods`)}

${h.tpl(3, "Your reply confirming it", `Hi Rahul,

Thank you for confirming! I've noted the acceptance of quotation Q-104 (₹30,000).

Once the advance of ₹15,000 is received, I'll start, and you'll get the first draft within 7 days.

UPI: priya@okaxis | Bank details are in the quote.

Regards,
Priya`, "Always reply. It closes the loop and repeats the advance.")}

<h2 id="whatsapp">On WhatsApp</h2>
<p>Most small clients in India will say yes on WhatsApp. Make that yes count by asking them to confirm the details, not just "ok":</p>
${h.tpl(4, "Asking for a clear yes", `Great! Just to confirm, you're OK with quote Q-104: website design for ₹30,000, 50% advance (₹15,000) to start and the rest on delivery? Reply "Yes, confirmed" and I'll share the payment details.`)}

${h.cta("Let the client accept, sign and pay in one link", "Send your quote as one link on WhatsApp. The client taps Accept, signs and pays the advance by UPI, and you get a record of who accepted what, and when. Free, no card needed.")}

<h2 id="online-acceptance">Online quotation acceptance with signature</h2>
<p>Letters and emails work, but they depend on the client writing them correctly. Online acceptance does it for them. The client opens your quote as a link, reads it, taps Accept and signs, and the system records who accepted, what version and when.</p>
<p>That is how <a href="/">DealInSec</a> works: one link for the quote, the client's signature and the advance by UPI. The signature is an electronic acceptance with an audit record of who signed and when. It is not an Aadhaar eSign or a certificate-based digital signature, which some government and legal documents need. For most freelance projects, a clear record of who agreed to what is what matters when there is a dispute.</p>

<h2 id="after-acceptance">After the client accepts</h2>
<ol>
  <li><b>Ask for the advance the same day.</b> Copy-ready messages are in <a href="/blog/advance-payment-request-message">how to ask for advance payment</a>.</li>
  <li><b>Send an agreement</b> for bigger work, with the same terms as the quote. See <a href="/blog/freelance-contract-terms">contract terms that protect you</a>.</li>
  <li><b>Start when the advance is in your account</b>, not when you see a screenshot.</li>
</ol>
<p>Need the quote itself first? Start with the <a href="/blog/quotation-format">quotation format guide</a> or the free <a href="/tools/quotation-maker">quotation maker</a>.</p>
<p class="muted" style="font-size:13.5px">This guide is general information, not legal advice.</p>`,
    },
  ];
}
