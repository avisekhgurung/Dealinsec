/**
 * Two programmatic page sets under /tools (21 Nov 2026), each with a hub:
 *
 *  - /tools/cold-email-templates             hub
 *    /tools/cold-email-templates/for-<slug>  "Cold email templates for {plural}": three first emails, a follow-up,
 *                                            subject lines and the public signs a business needs the service
 *  - /tools/quotation-format                 hub
 *    /tools/quotation-format/for-<slug>      "{Profession} quotation format": the invoice-format professions'
 *                                            SAC/GST/sample items, plus what to include, exclude and agree up front;
 *                                            one click seeds the free quotation maker
 *
 * The third set, "how to get clients as a ...", is a group of blog guides (server/blog-posts-get-clients.ts).
 *
 * The data lives in server/tools/data/*.ts and is written per page; programmatic-sets.test.ts checks that no
 * page is a copy of another with a word swapped (the reason Google demotes "scaled content").
 */
import { fitTitle } from "../seo-title";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";
import type { Express } from "express";
import { renderToolPage, SITE_ORIGIN, esc } from "./layout";
import { PROFESSION_SPECS, type ProfessionSpec } from "./programmatic";
import { COLD_EMAIL_SPECS } from "./data/cold-email";
import { QUOTATION_SPECS } from "./data/quotation-format";
import { getClientsGuide } from "./data/get-clients-slugs";
import type { ColdEmailSpec, QuotationSpec } from "./data/types";

export const COLD_EMAIL_HUB = "/tools/cold-email-templates";
export const QUOTATION_HUB = "/tools/quotation-format";
export const coldEmailPath = (slug: string) => `${COLD_EMAIL_HUB}/for-${slug}`;
export const quotationPath = (slug: string) => `${QUOTATION_HUB}/for-${slug}`;

const INVOICE_FORMAT = (slug: string) => `/tools/invoice-format/for-${slug}`;
const SIGNUP = (ref: string) => `/auth?mode=signup&amp;ref=${ref}&amp;intent=find_clients`;

const STYLE = `<style>
  .pg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-top:14px}
  .pg-item{padding:14px 16px;border:1px solid var(--card-line);border-radius:14px;background:var(--card)}
  .pg-item b{display:block;margin-bottom:4px}
  .pg-item p{margin:0;font-size:14.5px;color:var(--muted)}
  .em-card{border:1px solid var(--card-line);border-radius:16px;background:var(--card);padding:16px 18px;margin:0 0 14px}
  .em-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px}
  .em-head b{font-size:16px}
  .em-when{margin:4px 0 0;font-size:14px;color:var(--muted)}
  .em-subj{margin:12px 0 0;font-size:14.5px}
  .em-body{white-space:pre-wrap;font:inherit;font-size:15px;line-height:1.6;margin:10px 0 0;padding:12px 14px;border-radius:12px;background:var(--accent-bg);border:1px solid var(--accent-line);overflow-wrap:anywhere}
  .em-copy{flex:0 0 auto;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid var(--accent-line);background:var(--card);color:var(--green-d);font-weight:700;cursor:pointer}
  .two-col{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  @media(max-width:640px){.two-col{grid-template-columns:1fr}}
  .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:16px}
  @media(max-width:640px){.kv{grid-template-columns:1fr}}
  .kv>div{display:flex;flex-direction:column;gap:2px;padding:12px 14px;background:var(--accent-bg);border:1px solid var(--accent-line);border-radius:12px}
  .kv .k{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700}
  .kv .v{font-size:20px;font-weight:800;color:var(--green-d)}
  .kv .kd{font-size:12px;color:var(--muted)}
  table.samp{width:100%;border-collapse:collapse;font-size:14px;min-width:420px}
  table.samp th{text-align:left;padding:8px 10px;border-bottom:2px solid var(--line);font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
  table.samp td{padding:9px 10px;border-bottom:1px solid var(--card-line)}
  table.samp tr:last-child td{border-bottom:none}
  ul.tight{margin:8px 0 0;padding-left:20px}
  ul.tight li{margin:6px 0}
</style>`;

// Copies the template's subject and body as plain text. No storage, no network.
const COPY_SCRIPT = `<script>(function(){document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var c=document.getElementById(b.getAttribute('data-copy'));if(!c)return;var t=c.innerText;var done=function(){var o=b.textContent;b.textContent='Copied';setTimeout(function(){b.textContent=o;},1600);};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){});}else{var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');done();}catch(e){}document.body.removeChild(a);}});});})();</script>`;

const faqHtml = (faq: { q: string; a: string }[]) => faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n");
const faqLd = (faq: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});
const crumbs = (items: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_ORIGIN + path })),
});
const linkGrid = (title: string, links: [string, string][]) =>
  links.length
    ? `<section class="no-print"><div class="wrap">
    <h2 style="font-size:18px;font-weight:800;margin:0 0 14px">${esc(title)}</h2>
    <div class="rt-grid">${links.map(([href, label]) => `<a class="rt-card" href="${esc(href)}"><span class="rt-label">${esc(label)}</span><span class="rt-go" aria-hidden="true">→</span></a>`).join("")}</div>
  </div></section>`
    : "";

/* ── Cold email templates ─────────────────────────────────────────────── */

const professionBySlug = new Map(PROFESSION_SPECS.map((p) => [p.slug, p]));

function emailCard(id: string, name: string, when: string | null, subject: string, body: string): string {
  return `<div class="em-card">
      <div class="em-head"><div style="min-width:0;flex:1 1 220px"><b>${esc(name)}</b>${when ? `<p class="em-when">${esc(when)}</p>` : ""}</div>
      <button class="em-copy" type="button" data-copy="${id}">Copy email</button></div>
      <div id="${id}"><p class="em-subj"><b>Subject:</b> ${esc(subject)}</p><div class="em-body">${esc(body)}</div></div>
    </div>`;
}

function coldEmailPage(s: ColdEmailSpec): string {
  const path = coldEmailPath(s.slug);
  const title = fitTitle(`Cold Email Templates for ${s.plural} (+ Follow-Up) | DealInSec`, `Cold Email Templates for ${s.plural} | DealInSec`);
  const guide = getClientsGuide(s.slug);
  const prof = professionBySlug.get(s.slug);

  const more: [string, string][] = [];
  if (guide) more.push([`/blog/${guide.slug}`, guide.label]);
  if (prof) more.push([quotationPath(s.slug), `${prof.name} quotation format`]);
  more.push(["/blog/personalized-cold-email", "How to write a personalised cold email"]);
  more.push(["/blog/cold-email-templates-for-freelancers", "5 cold email templates for any freelancer"]);

  const body = `
  <div class="hero"><div class="wrap">
    <h1>Cold Email Templates for ${esc(s.plural)}</h1>
    <p class="sub">Three short first emails for ${esc(s.service)}, a follow-up that adds something new, subject lines, and the public signs that a business may need you. Free to copy, no sign-up.</p>
    <div class="chips"><span class="chip">Free to copy</span><span class="chip">3 emails + a follow-up</span><span class="chip">Works in any country</span></div>
  </div></div>

  <section><div class="wrap"><div class="card"><p style="margin:0">${esc(s.intro)}</p></div></div></section>

  <section><div class="wrap">
    <h2>Who buys ${esc(s.service)}</h2>
    <div class="pg-grid">${s.idealClients.map((c) => `<div class="pg-item"><b>${esc(c.type)}</b><p>${esc(c.why)}</p></div>`).join("")}</div>
  </div></section>

  <section><div class="wrap">
    <h2>Signs a business may need ${esc(s.service)}</h2>
    <p class="muted" style="margin-top:-6px">Each one is public and takes about a minute to check. Mention the one you actually found; it is what makes the email worth answering.</p>
    <div class="pg-grid">${s.signals.map((x) => `<div class="pg-item"><b>${esc(x.signal)}</b><p>${esc(x.check)}</p></div>`).join("")}</div>
  </div></section>

  <section id="templates"><div class="wrap">
    <h2>Three first emails for ${esc(s.service)}</h2>
    <p class="muted" style="margin-top:-6px">Replace everything in {curly brackets}. Send each one by hand, to one person, about one thing you noticed.</p>
    ${s.templates.map((t, i) => emailCard(`em-${i + 1}`, `${i + 1}. ${t.name}`, t.when, t.subject, t.body)).join("\n")}
  </div></section>

  <section><div class="wrap">
    <h2>The follow-up</h2>
    <p class="muted" style="margin-top:-6px">Send it once, four to seven days later, and only if it adds something. If there's still no reply, stop.</p>
    ${emailCard("em-follow", "Follow-up", null, s.followUp.subject, s.followUp.body)}
  </div></section>

  <section><div class="wrap two-col">
    <div class="card"><h2 style="margin-top:0">Subject lines</h2><ul class="tight">${s.subjectLines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
    <div class="card"><h2 style="margin-top:0">Mistakes to avoid</h2><ul class="tight">${s.mistakes.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
  </div></section>

  <section><div class="wrap">
    <div class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px" data-testid="cold-email-signup">
      <div style="min-width:0;flex:1 1 320px">
        ${CLIENT_FINDER_HIDDEN ? `<b>Client replied yes? Get the advance first.</b>
        <p class="muted" style="margin:6px 0 0">Send one link. Your client accepts your quote, signs and pays the advance by UPI. Money comes straight to you. Free, no card.</p>
      </div>
      <a class="btn" href="${SIGNUP("tool_cold_email")}" data-cta>Start free →</a>` : `<b>Find businesses that show these signs</b>
        <p class="muted" style="margin:6px 0 0">Describe the clients you want and where. DealInSec's Client Radar researches real companies that fit, checks each one's own website, shows what it found with sources, and drafts a first email for you to read, edit and send yourself. Free plan, no card.</p>
      </div>
      <a class="btn" href="${SIGNUP("tool_cold_email")}" data-cta>Find ${esc(s.service)} clients free →</a>`}
    </div>
  </div></section>

  ${linkGrid("Keep going", more)}
  ${linkGrid("Cold email templates for other services", COLD_EMAIL_SPECS.filter((x) => x.slug !== s.slug).map((x) => [coldEmailPath(x.slug), `For ${x.plural.toLowerCase()}`] as [string, string]))}

  <section id="faq"><div class="wrap faq">
    <h2>Cold emails for ${esc(s.service)}: questions</h2>
    ${faqHtml(s.faq)}
  </div></section>`;

  return renderToolPage({
    title,
    description: s.metaDescription,
    canonicalPath: path,
    jsonLd: [
      { "@context": "https://schema.org", "@type": "WebPage", name: title, url: SITE_ORIGIN + path, description: s.metaDescription },
      faqLd(s.faq),
      crumbs([["Free Tools", "/tools"], ["Cold email templates", COLD_EMAIL_HUB], [`For ${s.plural.toLowerCase()}`, path]]),
    ],
    headExtra: STYLE,
    bodyHtml: body,
    bodyEndScripts: COPY_SCRIPT,
  });
}

const COLD_HUB_FAQ = [
  { q: "Is cold email still worth doing for a freelancer?", a: "It can be, when it is few and specific: a handful of emails a week, each about something real you noticed on that business's site or listing, sent from your own address. It stops working when it becomes a mass mailing with a name swapped in. The templates here are built for the first kind." },
  { q: "Is it legal to send cold emails?", a: "In many countries it is, with conditions, and the rules differ. In general: say who you are, write to a business address about a relevant service, and make it easy to say no or opt out. The UK and EU (PECR and GDPR) and the US (CAN-SPAM) each have their own rules, so check the ones where you and your client are." },
  { q: "How many follow-ups should I send?", a: "One is usually enough, four to seven days later, and only if it adds something new: a quick idea, a relevant example, an answer to an obvious question. If there is still no reply, stop. Silence is an answer, and a polite exit keeps the door open for later." },
];

function coldEmailHub(): string {
  const title = "Cold Email Templates by Service: Free Examples | DealInSec";
  const description = "Free cold email templates for 20 services, from web design and SEO to bookkeeping and translation: three first emails, a follow-up and subject lines for each.";
  const body = `
  <div class="hero"><div class="wrap">
    <h1>Cold Email Templates by Service</h1>
    <p class="sub">Pick what you sell. Each page has three first emails, a follow-up, subject lines and the public signs that a business may need you, written for that service. Free to copy, no sign-up.</p>
    <div class="chips"><span class="chip">${COLD_EMAIL_SPECS.length} services</span><span class="chip">Free to copy</span><span class="chip">Works in any country</span></div>
  </div></div>
  <section><div class="wrap">
    <h2>Choose your service</h2>
    <div class="rt-grid">${COLD_EMAIL_SPECS.map((s) => `<a class="rt-card" href="${coldEmailPath(s.slug)}"><span class="rt-label">Cold emails for ${esc(s.plural.toLowerCase())}</span><span class="rt-go" aria-hidden="true">→</span></a>`).join("")}</div>
  </div></section>
  <section><div class="wrap"><div class="card">
    <h2 style="margin-top:0">What every good cold email has</h2>
    <ul class="tight">
      <li><b>One real observation</b> about that business, which they can check in a second.</li>
      <li><b>One small question</b>, not a sales pitch or a meeting request.</li>
      <li><b>Your name and who you are</b>, from your own email address.</li>
      <li><b>An easy way to say no</b>, so a reply costs them nothing.</li>
    </ul>
    <p class="muted" style="margin-bottom:0">The longer version is in <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>, and five templates that work for any service are in <a href="/blog/cold-email-templates-for-freelancers">cold email templates for freelancers</a>.</p>
  </div></div></section>
  <section id="faq"><div class="wrap faq">
    <h2>Questions about cold email</h2>
    ${faqHtml(COLD_HUB_FAQ)}
  </div></section>`;
  return renderToolPage({
    title,
    description,
    canonicalPath: COLD_EMAIL_HUB,
    jsonLd: [
      { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: SITE_ORIGIN + COLD_EMAIL_HUB, description },
      faqLd(COLD_HUB_FAQ),
      crumbs([["Free Tools", "/tools"], ["Cold email templates", COLD_EMAIL_HUB]]),
    ],
    headExtra: STYLE,
    bodyHtml: body,
  });
}

/* ── Quotation formats ────────────────────────────────────────────────── */

const inr = (n: number) => "₹" + Number(n || 0).toLocaleString("en-IN");

function quotationPage(q: QuotationSpec, p: ProfessionSpec): string {
  const path = quotationPath(q.slug);
  const title = fitTitle(`${p.name} Quotation Format: Free Sample with GST | DealInSec`, `${p.name} Quotation Format: Free GST Sample | DealInSec`, `${p.name} Quotation Format (GST Sample) | DealInSec`);
  const lower = p.name.toLowerCase();
  const terms = `Advance: ${q.advanceNorm}\nValidity: this quotation is valid for ${q.validityDays} days from its date.\nRevisions: ${q.revisionsNote}\nNot included: ${q.exclusions.join("; ")}.`;
  // Merges into the quotation maker's own saved draft: only the line items, tax and notes change.
  const seed = JSON.stringify({ items: p.sampleItems.map((it) => ({ desc: it.desc, qty: 1, rate: it.typicalRate })), gstRate: String(p.gstRate), taxType: "cgst_sgst", notes: terms });
  const script = `<script>(function(){var b=document.getElementById('make-quote');if(b)b.addEventListener('click',function(){try{var k='dis_quote_v1',cur=JSON.parse(localStorage.getItem(k)||'null')||{},s=${seed.replace(/</g, "\\u003c")};for(var x in s)cur[x]=s[x];if(!cur.country){cur.country='IN';cur.currency='INR';}localStorage.setItem(k,JSON.stringify(cur));}catch(e){}window.location.href='/tools/quotation-maker';});})();</script>`;
  const guide = getClientsGuide(q.slug);
  const coldEmail = COLD_EMAIL_SPECS.some((s) => s.slug === q.slug);
  const more: [string, string][] = [[INVOICE_FORMAT(q.slug), `${p.name} invoice format (after the work)`], ["/tools/service-agreement-template", "Service agreement template"], ["/blog/quotation-format", "Quotation format: what to include"]];
  if (coldEmail) more.push([coldEmailPath(q.slug), `Cold emails for ${lower} clients`]);
  if (guide) more.push([`/blog/${guide.slug}`, guide.label]);

  const body = `
  <div class="hero"><div class="wrap">
    <h1>${esc(p.name)} Quotation Format</h1>
    <p class="sub">A quotation format for ${esc(p.who)} in India: what to include, what to leave out in writing, the advance and validity to state, and the line items clients expect. Fill it in and download a PDF, free and no sign-up.</p>
    <div class="chips"><span class="chip">100% free</span><span class="chip">No sign-up</span><span class="chip">SAC ${esc(p.sacCode)}</span><span class="chip">Valid ${q.validityDays} days</span></div>
  </div></div>

  <section><div class="wrap"><div class="card">
    <p style="margin:0">${esc(q.intro)}</p>
    <div class="kv">
      <div><span class="k">SAC code</span><span class="v">${esc(p.sacCode)}</span><span class="kd">${esc(p.sacDescription)}</span></div>
      <div><span class="k">GST rate</span><span class="v">${esc(String(p.gstRate))}%</span><span class="kd">Shown separately, if you are registered</span></div>
      <div><span class="k">Quote valid for</span><span class="v">${q.validityDays} days</span><span class="kd">${esc(q.validityWhy)}</span></div>
    </div>
  </div></div></section>

  <section><div class="wrap two-col">
    <div class="card"><h2 style="margin-top:0">What the quote should include</h2><ul class="tight">${q.scopeIncludes.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
    <div class="card"><h2 style="margin-top:0">What to state as not included</h2><ul class="tight">${q.exclusions.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
  </div></section>

  <section><div class="wrap">
    <h2>Typical line items for ${esc(lower)}</h2>
    <div class="card" style="overflow-x:auto">
      <table class="samp"><thead><tr><th>Item / service</th><th>Billed</th><th style="text-align:right">Typical rate</th></tr></thead>
      <tbody>${p.sampleItems.map((it) => `<tr><td>${esc(it.desc)}</td><td>${esc(it.unit)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${inr(it.typicalRate)}</td></tr>`).join("")}</tbody></table>
      <p class="muted" style="font-size:12.5px;margin-top:10px">Indicative market rates. Set your own.</p>
    </div>
    <div style="text-align:center;margin-top:22px">
      <button class="btn" id="make-quote" type="button">Create a ${esc(p.name)} quotation free →</button>
      <p class="muted" style="font-size:12.5px;margin-top:8px">Opens the free quotation maker with these line items and the terms below filled in. Change anything, add your details, and download the PDF.</p>
    </div>
  </div></section>

  <section><div class="wrap"><div class="card">
    <h2 style="margin-top:0">Terms to put on a ${esc(lower)} quote</h2>
    <ul class="tight">
      <li><b>Advance:</b> ${esc(q.advanceNorm)}</li>
      <li><b>Validity:</b> ${q.validityDays} days. ${esc(q.validityWhy)}</li>
      <li><b>Revisions and changes:</b> ${esc(q.revisionsNote)}</li>
    </ul>
    <p class="muted" style="margin-bottom:0">A quotation is an offer, not a tax invoice. Once the client accepts, put the scope in a <a href="/tools/service-agreement-template">service agreement</a>, and raise the invoice when the work, or a stage of it, is done.</p>
  </div></div></section>

  <section><div class="wrap">
    <div class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px" data-testid="quotation-format-signup">
      <div style="min-width:0;flex:1 1 320px">
        <b>Quote, agree and invoice in one place</b>
        <p class="muted" style="margin:6px 0 0">In DealInSec a quotation your client accepts online becomes the agreement they sign online, then the invoices and payment tracking. Free on every plan, with no monthly cap and no card.</p>
      </div>
      <a class="btn" href="/auth?mode=signup&amp;ref=tool_quotation_format&amp;intent=get_paid" data-cta>Start free →</a>
    </div>
  </div></section>

  ${linkGrid("Keep going", more)}
  ${linkGrid("Quotation format by profession", QUOTATION_SPECS.filter((x) => x.slug !== q.slug).map((x) => [quotationPath(x.slug), `${professionBySlug.get(x.slug)!.name} quotation format`] as [string, string]))}

  <section id="faq"><div class="wrap faq">
    <h2>${esc(p.name)} quotation: questions</h2>
    ${faqHtml(q.faq)}
  </div></section>`;

  return renderToolPage({
    title,
    description: q.metaDescription,
    canonicalPath: path,
    jsonLd: [
      { "@context": "https://schema.org", "@type": "WebPage", name: title, url: SITE_ORIGIN + path, description: q.metaDescription },
      faqLd(q.faq),
      crumbs([["Free Tools", "/tools"], ["Quotation formats", QUOTATION_HUB], [`${p.name} quotation format`, path]]),
    ],
    headExtra: STYLE,
    bodyHtml: body,
    bodyEndScripts: script,
  });
}

const QUOTE_HUB_FAQ = [
  { q: "What is the difference between a quotation and an invoice?", a: "A quotation comes before the work: it offers a scope and a price, usually for a limited time, and the client accepts it or not. An invoice comes after the work, or a stage of it, and asks for payment. A quotation is not a tax invoice, even when it shows GST." },
  { q: "Should a quotation show GST?", a: "If you are registered for GST, show the tax separately on the quote so the client sees the full amount they will pay. If you are not registered, do not add GST. Each profession page shows the usual SAC code and rate for that work." },
  { q: "How long should a quotation be valid?", a: "Long enough for the client to decide, short enough that your prices and availability still hold. It differs by profession: dates-driven work such as events is often quoted for a short period, ongoing services for longer. Each page suggests a validity and says why." },
];

function quotationHub(): string {
  const title = "Quotation Format by Profession: Free GST Samples | DealInSec";
  const description = "Free quotation formats for 18 professions in India, from photographers and web developers to CAs and makeup artists, with scope, exclusions, validity and GST.";
  const body = `
  <div class="hero"><div class="wrap">
    <h1>Quotation Format by Profession</h1>
    <p class="sub">Pick your profession for a quotation format built around how that work is bought in India: what to include, what to exclude in writing, the advance and validity to state, and typical line items. Free, no sign-up.</p>
    <div class="chips"><span class="chip">${QUOTATION_SPECS.length} professions</span><span class="chip">GST-ready</span><span class="chip">Free PDF</span></div>
  </div></div>
  <section><div class="wrap">
    <h2>Choose your profession</h2>
    <div class="rt-grid">${QUOTATION_SPECS.map((q) => `<a class="rt-card" href="${quotationPath(q.slug)}"><span class="rt-label">${esc(professionBySlug.get(q.slug)!.name)} quotation format</span><span class="rt-go" aria-hidden="true">→</span></a>`).join("")}</div>
  </div></section>
  <section><div class="wrap"><div class="card">
    <h2 style="margin-top:0">Not sure what goes on a quotation?</h2>
    <p style="margin-bottom:0">The general guide is <a href="/blog/quotation-format">quotation format: what to include</a>. To make one now, open the free <a href="/tools/quotation-maker">quotation maker</a> or download a <a href="/tools/quotation-templates">quotation template</a>. When the work is done, the <a href="/tools/invoice-format/for-freelancers">invoice formats by profession</a> take over.</p>
  </div></div></section>
  <section id="faq"><div class="wrap faq">
    <h2>Questions about quotations</h2>
    ${faqHtml(QUOTE_HUB_FAQ)}
  </div></section>`;
  return renderToolPage({
    title,
    description,
    canonicalPath: QUOTATION_HUB,
    jsonLd: [
      { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: SITE_ORIGIN + QUOTATION_HUB, description },
      faqLd(QUOTE_HUB_FAQ),
      crumbs([["Free Tools", "/tools"], ["Quotation formats", QUOTATION_HUB]]),
    ],
    headExtra: STYLE,
    bodyHtml: body,
  });
}

/* ── Wiring ───────────────────────────────────────────────────────────── */

function quotationPairs(): [QuotationSpec, ProfessionSpec][] {
  return QUOTATION_SPECS.map((q) => {
    const p = professionBySlug.get(q.slug);
    if (!p) throw new Error(`quotation-format: no PROFESSION_SPECS entry for "${q.slug}"`);
    return [q, p];
  });
}

/** Every path these sets serve, hubs first, for the sitemap. */
export function programmaticSetPaths(): string[] {
  return [COLD_EMAIL_HUB, ...COLD_EMAIL_SPECS.map((s) => coldEmailPath(s.slug)), QUOTATION_HUB, ...QUOTATION_SPECS.map((q) => quotationPath(q.slug))];
}

/** Register the hubs and pages (before the SPA catch-all). Pages are rendered once, at registration. */
export function registerProgrammaticSets(app: Express) {
  const pages = new Map<string, string>([[COLD_EMAIL_HUB, coldEmailHub()], [QUOTATION_HUB, quotationHub()]]);
  for (const s of COLD_EMAIL_SPECS) pages.set(coldEmailPath(s.slug), coldEmailPage(s));
  for (const [q, p] of quotationPairs()) pages.set(quotationPath(q.slug), quotationPage(q, p));
  pages.forEach((html, path) => app.get(path, (_req, res) => res.type("html").send(html)));
}
