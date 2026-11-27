/**
 * The <head> of the client-rendered pages, as a crawler receives them.
 *
 * Every SPA route is served from one index.html shell, so without this /terms, /privacy, /cookies, /refund and /pitch
 * all carried the homepage's title, description and canonical (pointing at "/"): duplicate titles, and a canonical
 * that tells Google those pages are the homepage. Each public SPA page now gets its own title, description, canonical
 * and og:url; every other route keeps the bare shell (the app's pages behind sign-in aren't indexed).
 *
 * The homepage's structured data is generated here from shared/product-facts.ts (what it is, who it's for, the plans
 * that can actually be bought), so it can't drift from the product the way a hand-written copy in index.html did.
 * Only prices that can be charged today appear as Offers, and the paid ones carry eligibleRegion India.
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
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const json = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

/** SoftwareApplication, Organization and WebSite for the homepage. */
export function homeSchemas(): string {
  const india = { "@type": "Country", name: "India" };
  return [
    json({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": SOFTWARE_ID,
      name: PRODUCT_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_ORIGIN}/`,
      description: `${ONE_LINER} For ${AUDIENCE_LINE}. ${SUMMARY}`,
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD", description: `${OB.free.monthlySearches} Client Radar search every ${OUTBOUND_WINDOW_DAYS} days with ${OB.free.monthlyProspects} companies researched in full, the leads pipeline, and the whole deal-to-invoice flow — deals, quotations, agreements signed online, invoices and payment tracking — with no monthly cap. Available in every country.` },
        { "@type": "Offer", name: "Starter Monthly", price: String(PRICING.starterMonthlyInr), priceCurrency: "INR", eligibleRegion: india, description: `For one person: up to ${OB.starter.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days and ${OB.starter.monthlyDrafts} AI outreach drafts. The deal-to-invoice flow is free on every plan. Paid monthly in India; it does not renew automatically.` },
        { "@type": "Offer", name: "Pro Monthly", price: String(PRICING.proMonthlyInr), priceCurrency: "INR", eligibleRegion: india, description: `Up to ${OB.pro.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days, ${OB.pro.monthlyDrafts} AI outreach drafts and ${PRO_INCLUDED_SEATS} team members. The deal-to-invoice flow is free on every plan. Paid monthly in India; it does not renew automatically.` },
        { "@type": "Offer", name: "Agency Monthly", price: String(PRICING.agencyMonthlyInr), priceCurrency: "INR", eligibleRegion: india, description: `Up to ${OB.agency.monthlyProspects} researched client leads every ${OUTBOUND_WINDOW_DAYS} days, ${OB.agency.monthlyDrafts} AI outreach drafts and 10 team members. Paid monthly in India; it does not renew automatically.` },
      ],
      publisher: { "@id": ORGANIZATION_ID },
    }),
    json({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: PRODUCT_NAME,
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/apple-touch-icon.png`,
      email: SUPPORT_EMAIL,
      description: ONE_LINER,
      sameAs: [...ORGANIZATION_SAME_AS],
    }),
    json({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, name: PRODUCT_NAME, url: `${SITE_ORIGIN}/`, publisher: { "@id": ORGANIZATION_ID } }),
  ].join("\n    ");
}

export interface PageHead { title: string; description: string; /** "noindex, follow" keeps a page out of search while its links still count. */ robots?: string }

/** The public pages the SPA renders (the rest of the public site is server-rendered with its own head). */
export const SPA_PAGE_HEADS: Readonly<Record<string, PageHead>> = {
  "/pitch": {
    title: "DealInSec product overview: find clients, win deals, get paid",
    description: "A one-page overview of DealInSec: Client Radar to find clients, two AI helpers (Nibo and Mika), leads, deals, quotations, agreements signed online, invoices and payment follow-ups.",
    // A printable sales overview with illustrative figures, not a page to rank: kept out of search and the sitemap.
    robots: "noindex, follow",
  },
  "/terms": { title: "Terms of Service | DealInSec", description: CLIENT_FINDER_HIDDEN ? "The terms for using DealInSec: one link for your quote, signed agreement and UPI advance, and our free tools." : "The terms that govern your use of DealInSec, its plans and its free tools." },
  "/privacy": { title: "Privacy Policy | DealInSec", description: CLIENT_FINDER_HIDDEN ? "What DealInSec collects from you and from clients who sign your link, why, who processes it, how long it is kept, and your choices." : "What DealInSec collects, why, who processes it, how long it is kept, and your choices, including the email address you connect for sending and analytics consent." },
  "/cookies": { title: "Cookie Policy | DealInSec", description: "The cookies DealInSec uses, which are optional, and how to change your choice." },
  "/refund": { title: "Refund Policy | DealInSec", description: CLIENT_FINDER_HIDDEN ? "DealInSec is free and sells no paid plan now. How refunds work for a plan bought earlier, and how to ask." : "When DealInSec refunds a plan payment, how to ask within 7 days, and how long a refund takes to reach your account." },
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
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />${head.robots ? `\n    <meta name="robots" content="${escapeAttr(head.robots)}" />` : ""}`);
}

/** The homepage: its own og:url and the generated structured data. */
export function withHomeHead(shell: string): string {
  return shell
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, (m) => `${m}\n    <meta property="og:url" content="${SITE_ORIGIN}/" />`)
    .replace("</head>", `    ${homeSchemas()}\n  </head>`);
}
