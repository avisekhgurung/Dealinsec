/**
 * What search engines and answer engines read on "/" while the one-link deal is the product
 * (shared/flags.ts CLIENT_FINDER_HIDDEN): the title and description, a crawlable copy of the page inside #root
 * (React replaces it on mount, same as server/landing-seo.ts), the FAQPage data and the SoftwareApplication data.
 * Every word comes from shared/deal-link-copy.ts, the file the visible page reads, so the two never drift.
 */
import { LINK_CREDIT_COPY, LINK_FREE_CREDITS, LINK_PACK_DEFAULTS, packLabel } from "@shared/link-credits";
import { DEAL_LINK_AUDIENCE, DEAL_LINK_DESCRIPTION, DEAL_LINK_FAQ, DEAL_LINK_MADE_FOR, DEAL_LINK_H1, DEAL_LINK_LEAD, DEAL_LINK_STEPS, DEAL_LINK_TITLE } from "@shared/deal-link-copy";
import { PRODUCT_NAME, SUPPORT_EMAIL } from "@shared/product-facts";
import { ORGANIZATION_ID, ORGANIZATION_SAME_AS, SITE_ORIGIN, SOFTWARE_ID } from "./site-head";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const json = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

export function dealLinkSchemas(): string {
  return [
    json({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": SOFTWARE_ID,
      name: PRODUCT_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_ORIGIN}/`,
      description: DEAL_LINK_DESCRIPTION,
      // The price is link credits (shared/link-credits.ts): the first links free, then one-time packs.
      offers: [
        { "@type": "Offer", name: `${LINK_FREE_CREDITS} free links`, price: "0", priceCurrency: "INR", description: `Your first ${LINK_FREE_CREDITS} deal links, no card needed. Quote, signature and advance in one link; UPI advance straight to you; advance and balance invoices.` },
        ...LINK_PACK_DEFAULTS.map((p) => ({ "@type": "Offer", name: packLabel(p.units), price: String(p.priceRupees), priceCurrency: "INR", description: `${packLabel(p.units)}, paid once. Credits never expire. No monthly plan.` })),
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
      description: DEAL_LINK_DESCRIPTION,
      // Who stands behind it (the same facts as the Terms page), for search and AI engines judging who runs the site.
      founder: { "@type": "Person", name: "Avisekh Gurung" },
      address: { "@type": "PostalAddress", addressLocality: "Darjeeling", addressRegion: "West Bengal", postalCode: "734101", addressCountry: "IN" },
      sameAs: [...ORGANIZATION_SAME_AS],
    }),
    json({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, name: PRODUCT_NAME, url: `${SITE_ORIGIN}/`, publisher: { "@id": ORGANIZATION_ID } }),
    json({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: DEAL_LINK_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }),
  ].join("\n    ");
}

/** The markup a crawler reads before React takes over. */
export function dealLinkSeoBody(): string {
  return `<div id="seo-fallback">
<h1>${esc(DEAL_LINK_H1)}</h1>
<p>${esc(DEAL_LINK_LEAD)}</p>
<p>${esc(DEAL_LINK_AUDIENCE)}. Made for ${esc(DEAL_LINK_MADE_FOR.join(", "))}.</p>
<p><a href="/auth?mode=signup&amp;ref=seo">Start free</a></p>
<h2>Client said "OK" on WhatsApp. Then what?</h2>
<p>Most payment problems start before the work starts: nothing in writing, no advance, and endless free changes. DealInSec puts your quote, the client's signature and the advance in one link you send on WhatsApp.</p>
<h2>How it works</h2>
<ol>${DEAL_LINK_STEPS.map((s) => `<li><strong>${esc(s.title)}.</strong> ${esc(s.text)}</li>`).join("")}</ol>
<h2>Money comes to you</h2>
<p>Your client pays you directly, to your UPI ID or your own PayPal, Wise, Stripe or Razorpay link. DealInSec never touches the money and takes no cut. The client signs online and the proof is saved; it is not Aadhaar eSign. The ready terms can be edited and are not legal advice.</p>
<h2>Pricing</h2>
<p>${esc(LINK_CREDIT_COPY.rule)} ${esc(LINK_CREDIT_COPY.free)} ${esc(LINK_CREDIT_COPY.price)} ${esc(LINK_CREDIT_COPY.freeParts)} ${esc(LINK_CREDIT_COPY.noMonthly)} ${esc(LINK_CREDIT_COPY.noCut)}</p>
<h2>Questions</h2>
${DEAL_LINK_FAQ.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n")}
<h2>Free tools</h2>
<p><a href="/tools/quotation-maker">Quotation maker</a> · <a href="/tools/service-agreement-template">Service agreement template</a> · <a href="/tools/gst-invoice-generator">GST invoice generator</a> · <a href="/tools">All free tools</a> · <a href="/blog">Blog</a></p>
</div>`;
}

/** "/" with the one-link title, description, og:url, structured data and crawlable body. */
export function withDealLinkHome(shell: string): string {
  const t = esc(DEAL_LINK_TITLE), d = esc(DEAL_LINK_DESCRIPTION);
  let out = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${d}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${t}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${d}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${t}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${d}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, (m) => `${m}\n    <meta property="og:url" content="${SITE_ORIGIN}/" />`)
    .replace("</head>", `    ${dealLinkSchemas()}\n  </head>`);
  const marker = '<div id="root"></div>';
  if (out.includes(marker)) out = out.replace(marker, `<div id="root">${dealLinkSeoBody()}</div>`);
  return out;
}
