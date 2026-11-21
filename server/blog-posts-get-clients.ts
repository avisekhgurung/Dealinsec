/**
 * "How to get clients as a {service}" guides (21 Nov 2026): one blog post per service in
 * server/tools/data/get-clients.ts, in the finding-clients cluster, for any country (no `region`).
 *
 * The Personas playbook from the programmatic-seo skill (github.com/coreyhaines31/marketingskills): each post is
 * written from its own data (who pays well, where to find them, the public signs they need you, a five-step week,
 * how the work is priced, the usual mistakes), and links to the same service's cold email templates, its quotation
 * format where one exists, and the guides that go deeper. The slugs come from data/get-clients-slugs.ts so the
 * cold-email and quotation pages link to exactly these URLs.
 */
import type { BlogPost } from "./blog";
import { GET_CLIENTS_SPECS } from "./tools/data/get-clients";
import { getClientsGuide } from "./tools/data/get-clients-slugs";
import { COLD_EMAIL_SPECS } from "./tools/data/cold-email";
import { PROFESSION_SPECS } from "./tools/programmatic";
import type { GetClientsSpec } from "./tools/data/types";

export interface GetClientsHelpers {
  /** An inline call-to-action block that links to sign-up. */
  cta: (heading: string, sub: string) => string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Rotated so neighbouring guides don't share a cover; all are self-hosted stock photos already used on the blog.
const HEROES = [
  { src: "/blog/make-quotation-online-desk.webp", w: 1600, h: 1067 },
  { src: "/blog/best-quotation-software-team.webp", w: 1600, h: 1067 },
  { src: "/blog/quotation-format-review.webp", w: 1600, h: 1068 },
  { src: "/blog/deal-thread-meeting.webp", w: 1600, h: 1068 },
  { src: "/blog/fake-quotation-check.webp", w: 1600, h: 1068 },
];

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const firstSentence = (s: string) => (s.match(/^.+?[.!?](\s|$)/)?.[0] ?? s).trim();

function body(s: GetClientsSpec, h: GetClientsHelpers): string {
  const hasColdEmail = COLD_EMAIL_SPECS.some((c) => c.slug === s.slug);
  const prof = PROFESSION_SPECS.find((p) => p.slug === s.slug);
  const emailLink = hasColdEmail
    ? `<a href="/tools/cold-email-templates/for-${s.slug}">cold email templates for ${esc(s.plural.toLowerCase())}</a>`
    : `<a href="/tools/cold-email-templates">cold email templates by service</a>`;
  const docs = prof
    ? ` When a client says yes, the <a href="/tools/quotation-format/for-${prof.slug}">${esc(prof.name.toLowerCase())} quotation format</a> and the matching <a href="/tools/invoice-format/for-${prof.slug}">invoice format</a> cover the paperwork.`
    : ` When a client says yes, the free <a href="/tools/quotation-maker">quotation maker</a> and <a href="/tools/service-agreement-template">service agreement template</a> cover the paperwork.`;

  return `<p class="lead">${esc(s.intro)}</p>

<h2>The clients who pay well for ${esc(s.service)}</h2>
<ul>
${s.bestClients.map((c) => `<li><b>${esc(c.type)}.</b> ${esc(c.why)}</li>`).join("\n")}
</ul>

<h2>Where to find them</h2>
<ul>
${s.whereToFind.map((w) => `<li><b>${esc(w.place)}.</b> ${esc(w.how)}</li>`).join("\n")}
</ul>

<h2>Signs a business needs ${esc(s.service)} now</h2>
<p>A business that shows one of these signs has a reason to hear from you this month, not someday. Each can be checked from the outside in about a minute.</p>
<ul>
${s.needSignals.map((n) => `<li><b>${esc(n.signal)}.</b> ${esc(n.check)}</li>`).join("\n")}
</ul>

__CTA__

<h2>A first week you could start on Monday</h2>
<ol>
${s.weekPlan.map((step) => `<li>${esc(step)}</li>`).join("\n")}
</ol>
<p>For the first message itself, use the ${emailLink}: three short emails built on what you noticed, a follow-up and subject lines.${docs}</p>

<h2>How ${esc(s.service)} is usually priced</h2>
<p>${esc(s.pricingNote)}</p>

<h2>Mistakes that keep ${esc(s.plural.toLowerCase())} short of clients</h2>
<ul>
${s.mistakes.map((m) => `<li>${esc(m)}</li>`).join("\n")}
</ul>

<h2>Keep going</h2>
<p>The method behind every page like this one is in <a href="/blog/how-to-research-a-company-before-outreach">how to research a company before outreach</a> and <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>. If you work alone, <a href="/for-freelancers">DealInSec for freelancers</a> shows how Client Radar does the research step for you, with sources, and drafts a first message you send yourself.</p>`.replace(
    "__CTA__",
    h.cta(
      `Find ${s.service} clients who show these signs`,
      "Describe the businesses you want and where. Client Radar researches real companies that fit, with sources shown, and drafts a first message you approve and send yourself. Free plan, no card.",
    ),
  );
}

export function getClientsPosts(h: GetClientsHelpers): BlogPost[] {
  const D = "2026-11-21";
  return GET_CLIENTS_SPECS.map((s, i) => {
    const guide = getClientsGuide(s.slug);
    if (!guide) throw new Error(`get-clients: no guide slug for "${s.slug}" (add it to data/get-clients-slugs.ts)`);
    const html = body(s, h);
    const hero = HEROES[i % HEROES.length];
    const others = GET_CLIENTS_SPECS.filter((x, j) => x.slug !== s.slug && Math.abs(j - i) <= 2).map((x) => getClientsGuide(x.slug)!.slug);
    return {
      slug: guide.slug,
      cluster: "finding-clients",
      related: ["how-to-research-a-company-before-outreach", "personalized-cold-email", ...others].slice(0, 5),
      title: s.h1,
      metaTitle: s.metaTitle,
      description: s.metaDescription,
      date: D,
      readMins: Math.max(4, Math.round(words(html.replace(/<[^>]+>/g, " ")) / 220)),
      excerpt: firstSentence(s.intro),
      hero: { ...hero, alt: `A desk with a laptop and notes, for a guide on how to get clients as ${guide.label.replace(/^How to get clients as /, "")}` },
      faq: s.faq,
      body: html,
    };
  });
}
