/**
 * The <head> of the client-rendered pages, as a crawler receives them.
 *
 * Every SPA route is served from one index.html shell, so without this /terms, /privacy, /cookies, /refund and /pitch
 * all carried the homepage's title, description and canonical (pointing at "/"): duplicate titles, and a canonical
 * that tells Google those pages are the homepage. Each public SPA page now gets its own title, description, canonical
 * and og:url; every other route keeps the bare shell (the app's pages behind sign-in aren't indexed).
 *
 * The homepage's head and structured data are server/deal-link-seo.ts (withDealLinkHome).
 */
import { AUDIENCE_LINE, ONE_LINER, PRICING, PRODUCT_NAME, SUMMARY, SUPPORT_EMAIL } from "@shared/product-facts";

export const SITE_ORIGIN = "https://www.dealinsec.com";
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
/** The one product entity: every page that marks up DealInSec as software points at this id (server/category-pages.ts). */
export const SOFTWARE_ID = `${SITE_ORIGIN}/#software`;

/**
 * The other places on the web that are unambiguously this same organization (schema.org sameAs).
 *
 * Why it exists: without it, search and AI answer engines had nothing tying the site to its other properties, so they
 * reconstructed the entity from whatever third-party listing they found — which is how Google's AI Overview came to
 * describe DealInSec as a "deal-management, quote-to-cash platform" at a price it had already left behind, quoting
 * a directory entry and the
 * repository's old README instead of this site.
 *
 * Rule: every URL here must be a profile that EXISTS and that we control, checked before it is added. An invented or
 * dead profile is worse than none — it teaches the engines that this list is unreliable. Checked 13 Nov 2026:
 * Instagram and the GitHub repository both resolved; on 21 Nov 2026 the repository answered 404 to a signed-out
 * visitor (it is private), so it was taken out — add it back only if it is public again. Deliberately absent: x.com/dealinsec (404 — the handle is not
 * ours), and the LinkedIn company page (LinkedIn answers automated checks with 403, so it could not be confirmed;
 * add it here once it is verified by hand).
 */
export const ORGANIZATION_SAME_AS: readonly string[] = [
  "https://www.instagram.com/dealinsec",
];

import { OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { PRO_INCLUDED_SEATS } from "@shared/permissions";

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const json = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;


export interface PageHead { title: string; description: string; /** "noindex, follow" keeps a page out of search while its links still count. */ robots?: string }

/** The public pages the SPA renders (the rest of the public site is server-rendered with its own head). */
export const SPA_PAGE_HEADS: Readonly<Record<string, PageHead>> = {
  "/terms": { title: "Terms of Service | DealInSec", description: "The terms for using DealInSec: one link for your quote, signed agreement and UPI advance, and our free tools." },
  "/privacy": { title: "Privacy Policy | DealInSec", description: "What DealInSec collects from you and from clients who sign your link, why, who processes it, how long it is kept, and your choices." },
  "/cookies": { title: "Cookie Policy | DealInSec", description: "The cookies DealInSec uses, which are optional, and how to change your choice." },
  "/refund": { title: "Refund Policy | DealInSec", description: "How refunds work for DealInSec link credits: unused packs within 7 days, failed payments, and how to ask." },
};

/** The SPA pages that belong in sitemap.xml: "/" and every public page that isn't noindex. */
export const indexableSpaPaths = (): string[] => ["/", ...Object.entries(SPA_PAGE_HEADS).filter(([, h]) => !h.robots?.includes("noindex")).map(([p]) => p)];

/** The shell with this page's title, description, canonical and og:url in place of the homepage's. */
export function withPageHead(shell: string, path: string, head: PageHead): string {
  const url = `${SITE_ORIGIN}${path}`;
  const t = escapeAttr(head.title), d = escapeAttr(head.description);
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${d}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${t}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${d}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${t}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${d}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />${head.robots ? `\n    <meta name="robots" content="${escapeAttr(head.robots)}" />` : ""}`)
    // What the page is and where it sits, for search and AI engines (these pages had no structured data: SEO audit, 29 Nov 2026).
    .replace("</head>", `    ${json({
      "@context": "https://schema.org", "@type": "WebPage", "@id": `${url}#webpage`, url, name: head.title, description: head.description,
      isPartOf: { "@id": `${SITE_ORIGIN}/#website` }, publisher: { "@id": ORGANIZATION_ID }, inLanguage: "en-IN",
    })}\n    ${json({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` }, { "@type": "ListItem", position: 2, name: head.title.replace(/ \| DealInSec$/, ""), item: url }],
    })}\n  </head>`);
}

/** Links under a prerendered page's text, so a crawler reaching it without the app can go on to the rest of the site. */
export const PRERENDER_NAV = `<nav aria-label="More from DealInSec"><p><a href="/">DealInSec home</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/cookies">Cookies</a> · <a href="/refund">Refunds</a> · <a href="/tools">Free tools</a> · <a href="/blog">Blog</a></p></nav>`;

