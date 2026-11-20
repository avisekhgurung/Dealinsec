/**
 * Posts tied to a news event outside the GTA VI set (server/blog-posts-gta6.ts). Same rules: every fact names who
 * reported it, anything still disputed is said to be disputed, no company's artwork or logos are used, and each post
 * says DealInSec is not affiliated with the company in the news.
 */
import type { BlogPost } from "./blog";
import type { PostHelpers } from "./blog-posts-gta6";

const ext = (href: string, label: string) => `<a href="${href}" rel="nofollow noopener">${label}</a>`;
const sources = (...s: string[]) => `<p class="muted" style="font-size:14px"><b>Sources:</b> ${s.join(" · ")}. Checked on 20 Nov 2026.</p>`;

export function newsPosts(h: PostHelpers): BlogPost[] {
  const cta = h.cta(
    "Keep your client work in one safe place",
    "Leads, follow-up dates, quotations, agreements and invoices live in DealInSec, not only in your inbox. Free plan, no card.",
  );
  return [
    {
      slug: "microsoft-365-outage-november-2026-lessons-for-freelancers",
      cluster: "protection",
      region: "IN",
      related: ["gta-6-leak-lesson-protect-client-work", "best-freelancing-sites-in-india", "how-to-follow-up-on-unpaid-invoice"],
      title: "Microsoft's Email Went Down for About a Day: 7 Things Freelancers Should Do Before the Next Outage",
      metaTitle: "Microsoft 365 Outage (Nov 2026): Lessons for Freelancers",
      description:
        "On 12 November 2026, Outlook and other Microsoft 365 services went down for many businesses for around a day. What happened, what Microsoft said caused it, and seven simple steps so an outage never stops a freelancer's work.",
      date: "2026-11-20",
      readMins: 6,
      excerpt: "One old bug and one shared gateway took email away from businesses around the world. What happened in plain words, and seven cheap habits that keep your work moving when a tool you depend on stops.",
      hero: { src: "/blog/render-blueprint-city.jpg", alt: "Original wireframe illustration of connected buildings lit from one source, for an article about the November 2026 Microsoft 365 outage", w: 1600, h: 900 },
      faq: [
        { q: "What caused the Microsoft 365 outage in November 2026?", a: "According to reports of Microsoft's preliminary review, an old, hidden bug from a mid-2026 update to its network gateway servers was the trigger. Traffic from another service had been moved onto the gateway that also served email, and email could not switch away from it. Reports say it was not a cyberattack. Microsoft's final review was still to come when this was written." },
        { q: "Were emails lost during the Microsoft outage?", a: "Reports say most emails were delayed, not lost. Messages sent to Microsoft 365 addresses waited in a queue and were delivered as the service recovered. If something important has still not arrived, ask the sender to send it again." },
      ],
      body: `<p class="lead">On the evening of 12 November 2026, Indian time, Outlook stopped working for a huge number of businesses. Email would not send or arrive. Teams and other Microsoft 365 services had trouble too. For many companies it lasted most of a day, and full recovery took longer. One of the largest technology companies in the world could not quickly fix its own email.</p>

<div class="answer"><p><b>Quick answer:</b> The outage began around 16:20 UTC on 12 November 2026 and the worst of it lasted about a day, with recovery running into 14 November. Microsoft apologised. Its early review, as reported, pointed to an old hidden bug in its gateway servers, made worse because email depended on one shared gateway. For freelancers the lesson is to find your own "single points of failure" and add a second option for each.</p></div>

<h2>What happened, in plain words</h2>
<ul>
<li><b>12 November, about 9:50 pm IST:</b> Outlook and Exchange Online start failing. Teams, SharePoint and other services are affected.</li>
<li><b>Through 13 November:</b> the main outage continues. Different reports measure it differently, from about 16 hours of the worst disruption to nearly 24 hours, and some count longer including the slow recovery.</li>
<li><b>13 to 14 November:</b> service returns in stages. Microsoft says delivery is improving and warns of on-and-off problems.</li>
<li><b>Email:</b> mostly delayed, not lost. Messages waited in a queue.</li>
</ul>

<h2>Why could they not fix it quickly?</h2>
<p>According to reports of Microsoft's preliminary review:</p>
<ol>
<li><b>A hidden bug had been sitting there for months,</b> inside an update made to gateway servers in mid-2026. A gateway is the front door that traffic passes through.</li>
<li><b>Extra load arrived on one door.</b> Hours before the outage, traffic from another service had been moved onto the same gateway that served email.</li>
<li><b>Email had no other door.</b> It could not switch away from that gateway, so when it struggled, email went with it.</li>
</ol>
<p>Reports say it was not a cyberattack. Microsoft has promised a full review, and details may change when it is published.</p>
<p>Engineers have a name for this: a <b>single point of failure</b>. One part that everything else depends on, with no spare.</p>

<h2>Your own single points of failure</h2>
<p>You are not running servers, but you have the same weakness in smaller form. Ask yourself:</p>
<ul>
<li>If my email stopped today, could I still reach my clients?</li>
<li>If my laptop died, where are my files?</li>
<li>If my marketplace account were suspended, where would work come from?</li>
<li>If my biggest client left, how much income would be left?</li>
</ul>

<h2>Seven things to do this week</h2>
<ol>
<li><b>Save a second contact for every client.</b> A phone or WhatsApp number, kept somewhere that is not your inbox.</li>
<li><b>Keep important documents outside email.</b> Download the PDF of every quotation, agreement and invoice into a backed-up folder.</li>
<li><b>Check the status page before you panic.</b> When a tool misbehaves, look at its official status page first, such as ${ext("https://status.cloud.microsoft", "Microsoft's service status page")}. If it is their problem, stop fixing your own computer.</li>
<li><b>Tell clients early.</b> A short message on another channel turns a problem into a sign of care. An example is below.</li>
<li><b>Do not resend the same email five times.</b> In an outage, mail is usually queued. Send once, then use the second channel.</li>
<li><b>Follow up on money by another route.</b> If an invoice or reminder was sent during an outage, assume it may have been missed. See <a href="/blog/how-to-follow-up-on-unpaid-invoice">how to follow up on an unpaid invoice</a>.</li>
<li><b>Do not let one platform own your income.</b> A marketplace or a single client is also a single point of failure. Build your own pipeline beside it. See <a href="/blog/best-freelancing-sites-in-india">freelancing sites and your own pipeline</a>.</li>
</ol>

<h2>The message to send during an outage</h2>
<div class="callout tip"><p><b>Example</b>"Hi Rohan, email is down for many people today because of a Microsoft outage, so I am messaging here. Your draft is ready. I can send it on WhatsApp now, or by email once it is back. Which do you prefer?"</p></div>
<p>It is short, it blames nobody, and the work keeps moving.</p>

<h2>Where DealInSec fits, honestly</h2>
<p>DealInSec keeps your leads, follow-up dates, quotations, agreements and invoices in one place that is not your inbox, so an email outage does not hide what is due today. But we are software too, and any software can have a bad day. So the same rule applies to us: download the PDFs of documents that matter and keep your clients' phone numbers somewhere safe.</p>

__CTA__

${sources(
  ext("https://www.cnbc.com/2026/11/12/microsoft-outage-outlook-aws-google.html", "CNBC"),
  ext("https://www.macrumors.com/2026/11/13/major-microsoft-365-outage-continues/", "MacRumors"),
  ext("https://office-watch.com/2026/microsoft-365-outage-explained/", "Office Watch"),
  ext("https://webhosting.today/2026/11/16/microsoft-points-to-a-latent-bug-behind-its-day-long-outlook-outage/", "webhosting.today"),
)}
<p class="muted" style="font-size:13.5px">Microsoft, Outlook and Microsoft 365 are trademarks of Microsoft Corporation. DealInSec is not affiliated with, sponsored by or endorsed by Microsoft. Reports of the cause are based on a preliminary review and may change.</p>`.replace("__CTA__", cta),
    },
  ];
}
