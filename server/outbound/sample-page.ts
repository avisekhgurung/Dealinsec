/**
 * The public sample-pack page (/sample/<token>): a white, document-style sheet of up to five researched businesses,
 * each with the reason to reach out and the proof from its own website. Renders ONLY a frozen SampleSnapshot
 * (shared/sample-pack.ts), which carries no personal names, emails or phone numbers. Everything is escaped.
 */
import { esc, LOGO_SVG, SITE_ORIGIN } from "../tools/layout";
import { FONT_HEAD, FONT_STACK_SANS } from "../fonts";
import type { SampleProspect, SampleSnapshot } from "@shared/sample-pack";

const CTA_URL = `${SITE_ORIGIN}/?utm_source=sample_pack&utm_medium=share&utm_campaign=sample`;

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const STYLE = `
:root{--ink:#14201a;--muted:#55635b;--faint:#7c8981;--line:#e2e7e3;--paper:#fff;--bg:#f4f6f4;--brand:#0c8e7b;--brand-ink:#08665a;--tint:#ecf7f3}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 ${FONT_STACK_SANS};-webkit-font-smoothing:antialiased}
a{color:var(--brand-ink)}
.wrap{max-width:46rem;margin:0 auto;padding:24px 16px 48px}
.top{display:flex;align-items:center;gap:10px;margin-bottom:20px;color:var(--ink);text-decoration:none}
.top .logo{width:28px;height:28px}
.top b{font-size:17px;letter-spacing:-.01em}
.sheet{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:28px 24px}
.for{display:inline-block;margin:0 0 10px;padding:3px 10px;border-radius:999px;background:var(--tint);color:var(--brand-ink);font-size:13px;font-weight:600}
h1{font-size:26px;line-height:1.25;margin:0 0 8px;letter-spacing:-.01em}
.sub{margin:0;color:var(--muted);font-size:15px}
ol.list{list-style:none;margin:24px 0 0;padding:0;counter-reset:n}
.biz{border-top:1px solid var(--line);padding:22px 0 4px;counter-increment:n}
.biz h2{font-size:19px;margin:0;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.biz h2::before{content:counter(n);display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:8px;background:var(--tint);color:var(--brand-ink);font-size:14px;font-weight:700}
.site{font-size:14px;font-weight:400;word-break:break-all}
.meta{margin:6px 0 0;color:var(--faint);font-size:14px}
.k{display:block;margin:14px 0 4px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--faint)}
.why{margin:0;font-size:16px}
ul.proof{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.proof li{border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.proof .t{margin:0;font-weight:600;font-size:15px}
.proof .t span{font-weight:700;color:var(--brand-ink)}
.proof blockquote{margin:6px 0 0;padding:0 0 0 10px;border-left:3px solid var(--line);color:var(--muted);font-size:14px;font-style:italic}
.proof .src{margin:6px 0 0;font-size:13px;color:var(--faint)}
.idea{margin:0;color:var(--muted)}
.idea em{font-style:normal;font-size:12px;color:var(--faint)}
.have{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0;padding:0;list-style:none}
.have li{font-size:13px;padding:4px 10px;border-radius:999px;border:1px dashed #b9c6bf;color:var(--muted)}
.have li.on{border-style:solid;border-color:#a7dccb;background:var(--tint);color:var(--brand-ink)}
.cta{margin-top:28px;padding:20px;border-radius:14px;background:var(--tint);border:1px solid #cfeadf}
.cta h3{margin:0 0 6px;font-size:18px}
.cta p{margin:0 0 12px;color:var(--muted)}
.btn{display:inline-block;padding:10px 16px;border-radius:10px;background:var(--brand);color:#fff;text-decoration:none;font-weight:600}
.foot{margin:18px 4px 0;color:var(--faint);font-size:13px}
@media (max-width:520px){.sheet{padding:20px 16px;border-radius:14px}h1{font-size:22px}.biz h2{font-size:17px}}
@media print{body{background:#fff}.sheet{border:0;padding:0}.cta{display:none}}
`;

function shell(title: string, body: string, description: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:site_name" content="DealInSec"><meta property="og:type" content="article">
${FONT_HEAD}<style>${STYLE}</style></head><body><div class="wrap">
<a class="top" href="${esc(CTA_URL)}">${LOGO_SVG}<b>DealInSec</b></a>
${body}
</div></body></html>`;
}

function prospectHtml(p: SampleProspect): string {
  const meta = [p.industry, p.location].filter(Boolean).map((v) => esc(v)).join(" · ");
  const proof = p.evidence.map((e) => `<li><p class="t"><span>${esc(e.label)}:</span> ${esc(e.text)}</p>${e.quote ? `<blockquote>“${esc(e.quote)}”</blockquote>` : ""}${e.url || e.date ? `<p class="src">${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener nofollow ugc">See it on their site ↗</a>` : ""}${e.url && e.date ? " · " : ""}${e.date ? `seen ${esc(day(e.date))}` : ""}</p>` : ""}</li>`).join("");
  return `<li class="biz">
<h2>${esc(p.name)} <a class="site" href="${esc(p.website)}" target="_blank" rel="noopener nofollow ugc">${esc(p.domain)}</a></h2>
${meta ? `<p class="meta">${meta}</p>` : ""}
${p.reason ? `<span class="k">Why they may need help</span><p class="why">${esc(p.reason)}</p>` : ""}
${proof ? `<span class="k">The proof</span><ul class="proof">${proof}</ul>` : ""}
${p.opportunity ? `<span class="k">What you could offer</span><p class="idea">${esc(p.opportunity)} <em>(a suggestion from the research, not something they said)</em></p>` : ""}
<ul class="have">
<li class="${p.decisionMakerRole ? "on" : ""}">${p.decisionMakerRole ? `✓ Decision maker found: ${esc(p.decisionMakerRole)}` : "Decision maker: not yet found"}</li>
<li class="${p.contactFound ? "on" : ""}">${p.contactFound ? "✓ A way to contact them found" : "Contact: not yet found"}</li>
<li>Name, contact and a ready first message are in the full pack</li>
</ul>
</li>`;
}

export function renderSamplePage(s: SampleSnapshot): string {
  const n = s.prospects.length;
  const by = s.preparedBy ? ` by ${esc(s.preparedBy)}` : "";
  const body = `<main class="sheet">
${s.forWhom ? `<p class="for">Prepared for ${esc(s.forWhom)}</p>` : ""}
<h1>${esc(s.title)}</h1>
<p class="sub">Researched${by} on ${esc(day(s.createdAt))}. Each reason links to the business's own website, so you can check it yourself.</p>
<ol class="list">${s.prospects.map(prospectHtml).join("")}</ol>
<section class="cta">
<h3>Want the names, contacts and a ready message for each?</h3>
<p>Reply to the message this link came in, and ask for the full pack. Or find businesses like these for your own services, every week.</p>
<a class="btn" href="${esc(CTA_URL)}">Find my own clients — free to start</a>
</section>
</main>
<p class="foot">Only people with this link can see this page. Researched with DealInSec from public websites; ${n} ${n === 1 ? "business" : "businesses"}, nothing sent to them.</p>`;
  return shell(s.title, body, `${n} researched ${n === 1 ? "business" : "businesses"}, each with the reason to reach out and proof from its own website.`);
}

export function renderSampleGone(title: string, text: string): string {
  return shell(title, `<main class="sheet"><h1>${esc(title)}</h1><p class="sub">${esc(text)}</p><section class="cta"><h3>Looking for clients?</h3><p>DealInSec finds businesses that need your services, with the proof and a ready first message.</p><a class="btn" href="${esc(CTA_URL)}">See how it works</a></section></main>`, text);
}
