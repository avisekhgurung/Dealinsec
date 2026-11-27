/**
 * Regression tests for the server-rendered SEO surface (blog, category pages,
 * free tools, and the homepage crawler fallback).
 *
 * Every registry is driven through a stub Express app, so what is asserted is
 * the HTML a crawler would actually receive — not the data structures behind it.
 * Pure logic: nothing here touches the database or the network.
 */
import { THEME_BOOT } from "./theme-css";
import { describe, expect, it, vi } from "vitest";
// The finding-first public pages and llms.txt are pinned here; deal-link-seo.test.ts pins the one-link versions.
vi.mock("@shared/flags", async (orig) => ({ ...(await orig() as object), CLIENT_FINDER_HIDDEN: false }));
import { ARCHIVE_COPY } from "@shared/flags";
import fs from "fs";
import path from "path";
import { SSR_PATH_PATTERN, swNavigationMatcher } from "@shared/ssr-paths";
import { GA_MEASUREMENT_ID, esc, gaSnippet } from "./tools/layout";
import { consentBanner, consentScript } from "@shared/consent-script";
import { ALL_POSTS, COPY_SCRIPT, POSTS, blogSitemapPaths, guidesHtml, registerBlogPages, relatedSlugs, tpl } from "./blog";
import { PRICING_PAGE, registerPricingPage } from "./pricing-page";
import { PAGES, registerCategoryPages } from "./category-pages";
import { LEGACY_REDIRECTS } from "./legacy-redirects";
import { COMPARISON_PAGES, VENDORS, registerComparisonPages, comparisonSitemapPaths } from "./comparison-pages";
import { TOOLS, registerToolPages, toolSitemapPaths } from "./tools";
import { CORE_JS as DUE_DATE_CORE_JS, EXAMPLE_INVOICE_DATE, FAQ as DUE_DATE_FAQ } from "./tools/invoice-due-date";
import { EXAMPLES as DEAL_RISK_EXAMPLES, FAQ as DEAL_RISK_FAQ } from "./tools/deal-risk";
import { injectLandingSeo, landingSeoBody } from "./landing-seo";
import { AUDIENCE_DESCRIPTIONS, COMPARISON_DESCRIPTIONS, TOOL_DESCRIPTIONS, llmsTxt } from "./llms";
import { categorySitemapPaths } from "./category-pages";
import { ORGANIZATION_SAME_AS } from "./site-head";

type Handler = (req: unknown, res: any) => void;

/** Registers every SSR route on a stub app and renders each once. */
function renderAll() {
  const routes = new Map<string, Handler>();
  const duplicates: string[] = [];
  const app: any = {
    get: (p: string, h: Handler) => {
      if (routes.has(p)) duplicates.push(p);
      routes.set(p, h);
    },
  };
  registerBlogPages(app);
  registerCategoryPages(app);
  registerComparisonPages(app);
  registerPricingPage(app);
  registerToolPages(app);

  const pages = new Map<string, string>();
  for (const [p, h] of routes) {
    let body = "";
    const res: any = {
      type: () => res,
      setHeader: () => res,
      send: (b: string) => {
        body = b;
        return res;
      },
    };
    h({}, res);
    pages.set(p, body);
  }
  return { pages, duplicates };
}

const { pages, duplicates } = renderAll();
const htmlPages = [...pages].filter(([p]) => !p.endsWith(".js"));

const STATIC_PATHS = new Set(["/", "/auth", "/pricing", "/terms", "/privacy", "/cookies", "/refund", "/pitch"]);

const stripJsonLd = (html: string) => html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");

function jsonLdBlocks(html: string): any[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
}

describe("route registry", () => {
  it("registers no path twice across blog, category and tool pages", () => {
    expect(duplicates).toEqual([]);
  });

  it("every server-rendered path is covered by the service-worker exclusion pattern", () => {
    const missing = [...pages.keys()].filter((p) => !SSR_PATH_PATTERN.test(p));
    expect(missing).toEqual([]);
  });

  it("the service worker's page-cache matcher is self-contained and agrees with the pattern", () => {
    // It is serialised with toString() into sw.js; a closure reference (e.g. to
    // SSR_PATH_PATTERN) would be a ReferenceError there on every navigation.
    const src = swNavigationMatcher.toString();
    expect(src).not.toContain("SSR_PATH_PATTERN");
    const standalone = new Function(`return (${src})`)();
    const nav = (pathname: string) => standalone({ request: { mode: "navigate" }, url: { pathname } });
    for (const p of pages.keys()) expect(nav(p), p).toBe(false); // SSR pages are never handled by the SPA cache
    for (const p of ["/", "/dashboard", "/auth", "/deals/12"]) expect(nav(p), p).toBe(true);
    expect(standalone({ request: { mode: "cors" }, url: { pathname: "/dashboard" } })).toBe(false);
  });

  it("blog slugs are unique and URL-safe", () => {
    const slugs = POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("internal links", () => {
  it("every same-site href on every server-rendered page resolves", () => {
    const known = new Set([...pages.keys(), ...STATIC_PATHS]);
    const broken: string[] = [];
    for (const [page, html] of htmlPages) {
      for (const m of stripJsonLd(html).matchAll(/href="(\/[^"]*)"/g)) {
        const target = m[1].replace(/&amp;/g, "&").split("#")[0].split("?")[0];
        if (target === "" || known.has(target) || target.startsWith("/templates/")) continue;
        // Static files served from client/public (favicons, blog images…).
        if (fs.existsSync(path.join(process.cwd(), "client/public", target))) continue;
        broken.push(`${page} -> ${m[1]}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("downloadable template files that pages link to exist", () => {
    const files = new Set<string>();
    for (const [, html] of htmlPages) for (const m of html.matchAll(/href="(\/templates\/[^"]+)"/g)) files.add(m[1]);
    for (const f of files) expect(fs.existsSync(path.join(process.cwd(), "client/public", f)), f).toBe(true);
  });
});

describe("no stale or misleading claims", () => {
  it("no page promises international checkout is 'opening soon'", () => {
    const hits = htmlPages.filter(([, h]) => /opening soon/i.test(stripJsonLd(h))).map(([p]) => p);
    expect(hits).toEqual([]);
    expect(landingSeoBody()).not.toMatch(/opening soon/i);
  });

  it("no page carries an internal utm_ tag (it would overwrite the organic source in GA4)", () => {
    const hits = htmlPages.filter(([, h]) => /utm_(source|medium|campaign)/.test(h)).map(([p]) => p);
    expect(hits).toEqual([]);
    expect(landingSeoBody()).not.toMatch(/utm_(source|medium)/);
  });

  it("global pages carry no India-only framing", () => {
    const globalBlog = POSTS.filter((p) => !p.region).map((p) => `/blog/${p.slug}`);
    const globalCategory = [...PAGES, ...COMPARISON_PAGES].filter((p) => p.region === "global").map((p) => p.path);
    const offenders: string[] = [];
    for (const path of [...globalBlog, ...globalCategory]) {
      // Framing, not mention: a global article may point to the India guide or
      // name India as one of several jurisdictions, but must not be written *for*
      // India. "Keep reading" cards may also link to guides labelled for India.
      const html = stripJsonLd(pages.get(path) ?? "").replace(/<section class="related">[\s\S]*?<\/section>/, "");
      if (/India's freelancers|Made for India|Indian freelancers|Indian clients|for Indian |India-ready/.test(html)) offenders.push(path);
    }
    expect(offenders).toEqual([]);
  });

  it("global category pages advertise only the free plan, never an INR price", () => {
    for (const p of [...PAGES, ...COMPARISON_PAGES].filter((x) => x.region === "global")) {
      const ld = jsonLdBlocks(pages.get(p.path)!).find((b) => b["@type"] === "SoftwareApplication");
      for (const o of ld.offers) expect(o.priceCurrency).not.toBe("INR");
    }
  });
});

describe("structured data matches visible content", () => {
  it("every FAQPage question in the JSON-LD is visible on the page", () => {
    const problems: string[] = [];
    for (const [page, html] of htmlPages) {
      const visible = stripJsonLd(html);
      for (const block of jsonLdBlocks(html)) {
        if (block["@type"] !== "FAQPage") continue;
        for (const q of block.mainEntity) {
          if (!visible.includes(esc(q.name)) && !visible.includes(q.name)) problems.push(`${page}: ${q.name}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("dateModified is the post's updated date, falling back to its published date", () => {
    for (const p of POSTS) {
      const ld = jsonLdBlocks(pages.get(`/blog/${p.slug}`)!).find((b) => b["@type"] === "BlogPosting");
      expect(ld.datePublished).toBe(p.date);
      expect(ld.dateModified).toBe(p.updated ?? p.date);
    }
  });
});

describe("analytics", () => {
  it("the SPA carries exactly the shared consent script, so both sides gate GA the same way", () => {
    const spa = fs.readFileSync(path.join(process.cwd(), "client/index.html"), "utf8");
    expect(spa).toContain(consentScript("spa"));
    expect(consentScript("spa")).toContain(`'${GA_MEASUREMENT_ID}'`);
  });

  it("option a: no page loads Google Analytics before consent (no static gtag script anywhere)", () => {
    const spa = fs.readFileSync(path.join(process.cwd(), "client/index.html"), "utf8");
    const staticTag = /<script[^>]+src=["']https:\/\/www\.googletagmanager\.com/;
    expect(spa).not.toMatch(staticTag);
    for (const [page, html] of htmlPages) expect(html, page).not.toMatch(staticTag);
  });

  it("every server-rendered page has the consent banner once and a way back to the choice", () => {
    for (const [page, html] of htmlPages) {
      // The archived copy never loads Analytics, so it shows no banner (shared/flags.ts ARCHIVE_COPY).
      expect(html.split('id="dis-consent"').length - 1, page).toBe(ARCHIVE_COPY ? 0 : 1);
      expect(html, page).toContain("data-consent-open");
      expect(html, page).toContain('href="/cookies"');
    }
  });

  it("the injected scripts are syntactically valid JavaScript", () => {
    // A TS template literal silently turns "\/" into "/", which once produced a
    // malformed regex that only threw in the browser. Compile, don't execute.
    for (const snippet of [gaSnippet(), COPY_SCRIPT, ...(consentBanner().match(/<script>[\s\S]*?<\/script>/g) ?? [])]) {
      const js = snippet.replace(/^<script>/, "").replace(/<\/script>$/, "");
      expect(() => new Function(js)).not.toThrow();
    }
    // …and every inline <script> on every page.
    const bad: string[] = [];
    for (const [page, html] of htmlPages) {
      for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
        try {
          new Function(m[1]);
        } catch (e: any) {
          bad.push(`${page}: ${e.message}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("the GA click filter matches product links and ignores tool-to-tool navigation", () => {
    const m = gaSnippet().match(/\/\^[^/]*\/\.test\(u\)/) || gaSnippet().match(/if\(a\.hasAttribute\('data-cta'\)\|\|(\/.*?\/)\.test\(u\)\)/);
    const re = new RegExp(m![1].slice(1, -1));
    expect(re.test("/auth?mode=signup")).toBe(true);
    expect(re.test("/pricing")).toBe(true);
    expect(re.test("/?ref=tools")).toBe(true);
    expect(re.test("/tools/quotation-maker")).toBe(false);
    expect(re.test("/blog/x")).toBe(false);
  });

  it("every server-rendered page loads GA4 exactly once and never on localhost", () => {
    for (const [page, html] of htmlPages) {
      expect(html.split(gaSnippet()).length - 1, page).toBe(1);
    }
    expect(gaSnippet()).toContain("location.hostname");
    // Archive branch: GA loads only on dealinsec.com itself, so neither localhost nor the free archived copy reports to it.
    expect(gaSnippet()).toContain("function local(){return !/(^|\\.)dealinsec\\.com$/.test(location.hostname)}");
    // Unlike the SPA snippet, this one must let the automatic page_view fire.
    expect(gaSnippet()).not.toContain("send_page_view");
  });
});

describe("copy-ready templates", () => {
  it("tpl() escapes markup in the template text", () => {
    const html = tpl(1, "Test <b>", "Subject: Hi\n\n<script>alert(1)</script> {Client name}");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Template 1 — Test &lt;b&gt;");
  });

  it("the copy script ships on exactly the pages that have a template block", () => {
    for (const [page, html] of htmlPages) {
      const hasTpl = html.includes('class="tpl"');
      expect(html.includes(COPY_SCRIPT), page).toBe(hasTpl);
    }
  });
});

describe("blog topic graph", () => {
  it("'Keep reading' never lists the post itself, never exceeds six, and only links real posts", () => {
    const slugs = new Set(POSTS.map((p) => p.slug));
    for (const p of POSTS) {
      const rel = relatedSlugs(p.slug);
      expect(rel).not.toContain(p.slug);
      expect(rel.length).toBeLessThanOrEqual(6);
      for (const s of rel) expect(slugs.has(s), `${p.slug} -> ${s}`).toBe(true);
    }
  });

  it("explicit related slugs come first and all exist", () => {
    const slugs = new Set(POSTS.map((p) => p.slug));
    for (const p of POSTS) {
      for (const s of p.related ?? []) expect(slugs.has(s), `${p.slug}.related -> ${s}`).toBe(true);
      const rel = relatedSlugs(p.slug);
      const explicit = (p.related ?? []).slice(0, rel.length);
      expect(rel.slice(0, explicit.length)).toEqual(explicit);
    }
  });

  it("the homepage guide list links every post exactly once", () => {
    const html = guidesHtml();
    for (const p of POSTS) expect(html.split(`href="/blog/${p.slug}"`).length - 1, p.slug).toBe(1);
    const landing = landingSeoBody();
    for (const p of POSTS) expect(landing).toContain(`/blog/${p.slug}`);
  });

  it("sitemap lastmod values are real ISO dates", () => {
    for (const e of blogSitemapPaths()) expect(e.lastmod ?? "").toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("comparison pages", () => {
  it("are all global, registered, and carry a real last-reviewed date", () => {
    for (const p of COMPARISON_PAGES) {
      expect(p.region).toBe("global");
      expect(pages.has(p.path), p.path).toBe(true);
      expect(p.updated ?? "").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const e of comparisonSitemapPaths()) expect(e.lastmod ?? "").toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("every page that shows a vendor's pricing also prints when it was reviewed, and links its own pricing page", () => {
    for (const v of VENDORS) {
      expect(v.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(v.pricingUrl).toMatch(/^https:\/\//);
      const shown = COMPARISON_PAGES.filter((p) => pages.get(p.path)!.includes(`href="${v.pricingUrl}"`));
      expect(shown.length, `${v.name} is not shown on any page`).toBeGreaterThan(0);
      for (const p of shown) {
        expect(pages.get(p.path), `${p.path} shows ${v.name} without a review date`).toContain(`datetime="${v.reviewedOn}"`);
      }
    }
  });

  it("state DealInSec's real limits and the payment availability plainly", () => {
    for (const path of ["/bonsai-alternatives", "/bonsai-vs-dealinsec", "/freelance-business-management-software"]) {
      const text = stripJsonLd(pages.get(path)!);
      expect(text, path).toMatch(/can currently be bought in India only|bought in India only/);
      expect(text, path).toMatch(/time tracking/i);
    }
  });

  it("never claim to be the best", () => {
    for (const p of COMPARISON_PAGES) {
      // Ignore CSS, and the searcher's own wording in the FAQ question ("What is
      // the best alternative to Bonsai?") whose answer declines to rank anyone.
      const text = stripJsonLd(pages.get(p.path)!)
        .replace(/<style>[\s\S]*?<\/style>/g, "")
        .replace(/What is the best alternative to Bonsai\?/g, "");
      expect(text, p.path).not.toMatch(/\bthe best\b|#1\b|number one/i);
    }
  });
});

describe("entity and AEO surface", () => {
  const ORIGIN = "https://www.dealinsec.com";

  it("every URL listed in /llms.txt is a real page", () => {
    const known = new Set([...pages.keys(), ...STATIC_PATHS]);
    const txt = llmsTxt(ORIGIN);
    const urls = [...txt.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(30);
    // A homepage section ("/#pricing") is the homepage; landing-copy.test.ts checks the section ids exist.
    const bad = urls.filter((u) => !u.startsWith(ORIGIN) || !known.has(u.slice(ORIGIN.length).replace(/#[\w-]+$/, "")));
    expect(bad).toEqual([]);
    // Every post, tool and comparison page is listed.
    for (const p of POSTS) expect(txt, p.slug).toContain(`${ORIGIN}/blog/${p.slug})`);
  });

  it("every tool and comparison page in /llms.txt has its own factual description", () => {
    const tools = TOOLS.map((t) => t.slug);
    const comparisons = COMPARISON_PAGES.map((p) => p.path).filter(
      (p) => p !== "/about" && p !== "/freelance-business-management-software",
    );
    expect(tools.filter((s) => !TOOL_DESCRIPTIONS[s])).toEqual([]);
    expect(comparisons.filter((p) => !COMPARISON_DESCRIPTIONS[p])).toEqual([]);
    // No stale entries for tools or pages that no longer exist.
    expect(Object.keys(TOOL_DESCRIPTIONS).filter((s) => !tools.includes(s))).toEqual([]);
    expect(Object.keys(COMPARISON_DESCRIPTIONS).filter((p) => !comparisons.includes(p))).toEqual([]);
  });

  it("/about names the founder as an Organization entity, with no invented profiles", () => {
    const html = pages.get("/about")!;
    expect(html).toBeTruthy();
    const org = jsonLdBlocks(html).find((b) => b["@type"] === "Organization");
    expect(org.founder.name).toBe("Avisekh Gurung");
    expect(jsonLdBlocks(html).some((b) => b["@type"] === "AboutPage")).toBe(true);
    // sameAs consolidates the entity so answer engines stop rebuilding it from stale directory listings. Every URL
    // must be a profile that exists and is ours (see ORGANIZATION_SAME_AS): no bare domains, no placeholders, and
    // not x.com/dealinsec, which 404s and is not our handle.
    expect(org.sameAs).toEqual([...ORGANIZATION_SAME_AS]);
    for (const url of org.sameAs) {
      expect(url, url).toMatch(/^https:\/\/[a-z0-9.-]+\/[\w./-]+$/);
      expect(url, url).not.toMatch(/x\.com|twitter\.com/);
    }
  });

  it("no page links to a placeholder social profile", () => {
    const hits = htmlPages
      .filter(([, h]) => /href="https:\/\/(twitter\.com|x\.com|www\.linkedin\.com|www\.facebook\.com|www\.instagram\.com)\/?"/.test(h))
      .map(([p]) => p);
    expect(hits).toEqual([]);
  });

  it("a post shows an Updated date only when it was substantively edited after publishing", () => {
    for (const p of POSTS) {
      const html = pages.get(`/blog/${p.slug}`)!;
      const shows = /· Updated <time/.test(html);
      expect(shows, p.slug).toBe(Boolean(p.updated && p.updated !== p.date));
    }
  });

  it("every global post links, in its own body, to a free tool, a commercial page and another guide", () => {
    // Global posts point at global commercial pages (the India category pages are
    // written for Indian readers), and /about is not a commercial page.
    const commercial = new Set(
      [...PAGES, ...COMPARISON_PAGES].filter((p) => p.region === "global" && p.path !== "/about").map((p) => p.path),
    );
    const problems: string[] = [];
    for (const p of POSTS.filter((x) => !x.region)) {
      const hrefs = [...p.body.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]);
      if (!hrefs.some((h) => h.startsWith("/tools/"))) problems.push(`${p.slug}: no free tool`);
      if (!hrefs.some((h) => commercial.has(h))) problems.push(`${p.slug}: no commercial page`);
      if (!hrefs.some((h) => h.startsWith("/blog/") && h !== `/blog/${p.slug}`)) problems.push(`${p.slug}: no other guide`);
    }
    expect(problems).toEqual([]);
  });

  it("the pillar links down to every global guide", () => {
    const html = pages.get("/freelance-business-management-software")!;
    const missing = POSTS.filter((p) => !p.region && !html.includes(`href="/blog/${p.slug}"`)).map((p) => p.slug);
    expect(missing).toEqual([]);
  });
});

describe("invoice due date calculator page", () => {
  const PATH = "/tools/invoice-due-date-calculator";
  const html = pages.get(PATH) ?? "";
  const visible = stripJsonLd(html);

  it("is registered, in the sitemap, and not served by the SPA shell", () => {
    expect(html.length).toBeGreaterThan(1000);
    expect(toolSitemapPaths()).toContain(PATH);
    expect(SSR_PATH_PATTERN.test(PATH)).toBe(true);
  });

  it("has one H1, its own canonical, title and meta description, and the calculator markup", () => {
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(html).toContain(`<link rel="canonical" href="https://www.dealinsec.com${PATH}" />`);
    expect(html).toMatch(/<title>Invoice Due Date Calculator — Net 15, Net 30, Net 45 &amp; Net 60 \| DealInSec<\/title>/);
    expect(html).toMatch(/<meta name="description" content="Calculate an invoice due date from the invoice date and payment terms/);
    for (const id of ["dd-date", "dd-due", "dd-reset", "dd-explain"]) expect(html, id).toContain(`id="${id}"`);
    for (const v of ["0", "7", "15", "30", "45", "60"]) expect(html).toContain(`name="terms" value="${v}"`);
    expect(html).toContain('value="next-business-day"');
  });

  it("marks up only what is visible: FAQ questions and answers match exactly", () => {
    const ld = jsonLdBlocks(html);
    expect(ld.map((b) => b["@type"]).sort()).toEqual(["BreadcrumbList", "FAQPage", "SoftwareApplication"]);
    const faq = ld.find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toEqual(DUE_DATE_FAQ.map((f) => f.q));
    expect(faq.mainEntity.map((q: any) => q.acceptedAnswer.text)).toEqual(DUE_DATE_FAQ.map((f) => f.a));
    for (const f of DUE_DATE_FAQ) {
      expect(visible).toContain(`<summary>${esc(f.q)}</summary>`);
      expect(visible).toContain(`<p>${esc(f.a)}</p>`);
    }
  });

  it("the dates written in the prose agree with the calculator", () => {
    const { ddCalc } = new Function(`${DUE_DATE_CORE_JS}; return { ddCalc: ddCalc };`)();
    const due = (days: number) => ddCalc(EXAMPLE_INVOICE_DATE, days, "keep").due;
    expect(EXAMPLE_INVOICE_DATE).toBe("2026-10-01");
    expect(due(15)).toBe("2026-10-16");
    expect(visible).toContain("on Net 15 terms is due on 16 October 2026");
    expect(due(30)).toBe("2026-10-31");
    expect(visible).toContain("on Net 30 terms is due on 31 October 2026");
    expect(visible).toContain("the due date is 31 October 2026"); // FAQ
    expect(due(45)).toBe("2026-11-15");
    expect(visible).toContain("on Net 45 terms is due on 15 November 2026");
  });

  it("never presents a weekend or payment rule as law", () => {
    const text = visible.replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/legally (required|mandatory|binding)|required by law|by law/i);
  });

  it("links to the payment-terms and reminder resources", () => {
    for (const href of [
      "/blog/freelance-payment-terms",
      "/blog/payment-reminder-email",
      "/blog/overdue-invoice-email",
      "/tools/payment-reminder-email-generator",
    ]) {
      expect(visible, href).toContain(`href="${href}"`);
    }
  });

  it("is linked in context from the pages about due dates and reminders", () => {
    for (const from of [
      "/blog/freelance-payment-terms",
      "/blog/freelance-invoice-guide",
      "/blog/payment-reminder-email",
      "/blog/overdue-invoice-email",
      "/tools/payment-reminder-email-generator",
    ]) {
      // Outside the shared tool navigation, which links every tool anyway.
      const main = (pages.get(from) ?? "").match(/<main>([\s\S]*?)<\/main>|<article[\s\S]*?<\/article>/)?.[0] ?? "";
      expect(main, from).toContain(`href="${PATH}"`);
    }
  });

  it("has one product CTA, tracked by the existing seo_cta_click rule, that says reminders are drafted not sent", () => {
    expect(visible).not.toContain('class="cta-band"');
    expect(visible).toContain('href="/auth?mode=signup&ref=tool_due_date&intent=get_paid" data-cta');
    expect(visible).toMatch(/It only drafts: you review the reminder and send it yourself/);
  });
});


describe("deal risk checker page", () => {
  const PATH = "/tools/deal-risk-checker";
  const html = pages.get(PATH) ?? "";
  const visible = stripJsonLd(html);
  const text = visible.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");

  it("is registered, in the sitemap, and not served by the SPA shell", () => {
    expect(html.length).toBeGreaterThan(1000);
    expect(toolSitemapPaths()).toContain(PATH);
    expect(SSR_PATH_PATTERN.test(PATH)).toBe(true);
  });

  it("has one H1, its own canonical, title and description, and the tool markup", () => {
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(html).toContain(`<link rel="canonical" href="https://www.dealinsec.com${PATH}" />`);
    expect(html).toMatch(/<title>Deal Risk Checker: Check a Client&#39;s Message \| DealInSec<\/title>|<title>Deal Risk Checker: Check a Client's Message \| DealInSec<\/title>/);
    expect(html).toMatch(/<meta name="description" content="Paste a client request or a brand offer/);
    for (const id of ["dr-text", "dr-run", "dr-result", "dr-summary", "dr-missing", "dr-findings", "dr-questions", "dr-copy", "dr-ai-run", "dr-cta"]) {
      expect(html, id).toContain(`id="${id}"`);
    }
    expect(html).toContain('name="kind" value="client"');
    expect(html).toContain('name="kind" value="brand"');
  });

  it("marks up only what is visible: FAQ questions and answers match exactly", () => {
    const ld = jsonLdBlocks(html);
    expect(ld.map((b) => b["@type"]).sort()).toEqual(["BreadcrumbList", "FAQPage", "SoftwareApplication"]);
    const faq = ld.find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toEqual(DEAL_RISK_FAQ.map((f) => f.q));
    expect(faq.mainEntity.map((q: any) => q.acceptedAnswer.text)).toEqual(DEAL_RISK_FAQ.map((f) => f.a));
    for (const f of DEAL_RISK_FAQ) {
      expect(visible).toContain(`<summary>${esc(f.q)}</summary>`);
      expect(visible).toContain(`<p>${esc(f.a)}</p>`);
    }
  });

  it("offers the two examples from the brief", () => {
    for (const e of DEAL_RISK_EXAMPLES) expect(html).toContain(`data-text="${esc(e.text)}"`);
    expect(DEAL_RISK_EXAMPLES.map((e) => e.kind)).toEqual(["client", "brand"]);
  });

  it("says plainly what it is not and where the message goes", () => {
    expect(text).toMatch(/not legal advice/i);
    expect(text).toMatch(/nothing you paste is saved/i);
    expect(text).toMatch(/sends the message to an AI service/i);
    // "not a guarantee of anything" is the hedge we want; only a claim is banned.
    expect(text).toMatch(/not a guarantee/i);
    expect(text).not.toMatch(/legally (required|mandatory|binding)|(?<!not an? )guarantee[ds]?|\bcompliant\b/i);
  });

  it("keeps no draft: the page never writes the pasted message to storage", () => {
    // sessionStorage is used for the sign-up handoff only (the AI draft and the work type),
    // never for the message text. The page's own code never touches localStorage; the shared consent script (tested
    // in shared/consent-script.test.ts) stores only the analytics choice there, and the shared theme script
    // (server/theme-css.ts) only READS the person's Light / Dark choice: it writes nothing.
    expect(html).toContain(THEME_BOOT);
    expect(THEME_BOOT).not.toMatch(/setItem|sessionStorage/);
    const own = html.replace(gaSnippet(), "").replace(consentBanner(), "").replace(THEME_BOOT, "");
    expect(own).not.toMatch(/localStorage/);
    expect([...gaSnippet().matchAll(/localStorage\.setItem\(([^,]+),/g)].map((m) => m[1])).toEqual(["KEY"]);
    const stores = [...html.matchAll(/(?:sessionStorage)\.setItem\('([^']+)'/g)].map((m) => m[1]);
    expect(stores.sort()).toEqual(["dis_audience_intent", "dis_deal_prefill"]);
  });

  it("has one product CTA, tracked by the seo_cta_click rule, and no shared CTA band", () => {
    expect(visible).not.toContain('class="cta-band"');
    expect(visible).toContain('href="/auth?mode=signup&ref=tool_deal_risk" data-cta');
  });

  it("links to the documents, terms guides and the audience pages it belongs with", () => {
    for (const href of [
      "/tools/quotation-maker",
      "/tools/service-agreement-template",
      "/blog/freelance-payment-terms",
      "/tools/invoice-due-date-calculator",
      "/blog/scope-creep",
      "/blog/revision-limits",
      "/blog/freelance-contract-terms",
    ]) {
      expect(visible, href).toContain(`href="${href}"`);
    }
  });

  it("is linked in context from the guides about scope, revisions and contracts", () => {
    for (const from of ["/blog/scope-creep", "/blog/revision-limits", "/blog/freelance-contract-terms", "/for-freelancers"]) {
      const main = (pages.get(from) ?? "").match(/<main>([\s\S]*?)<\/main>|<article[\s\S]*?<\/article>/)?.[0] ?? "";
      expect(main, from).toContain(`href="${PATH}"`);
    }
  });

  it("appears in the tool switcher, the tools hub and llms.txt", () => {
    expect(pages.get("/tools/quotation-maker")).toContain(`href="${PATH}"`);
    expect(pages.get("/tools")).toContain(`href="${PATH}"`);
    expect(llmsTxt("https://www.dealinsec.com")).toContain(`https://www.dealinsec.com${PATH}`);
    expect(TOOL_DESCRIPTIONS["deal-risk-checker"]).toMatch(/pasted client request or brand offer/);
  });
});

describe("audience pages: /for-freelancers (the creator page 301s here since 21 Nov 2026: client work only)", () => {
  const PATHS = ["/for-freelancers"];
  const mainOf = (p: string) => (pages.get(p) ?? "").match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "";
  const textOf = (p: string) => stripJsonLd(mainOf(p)).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").toLowerCase();

  it("are registered, global, in the sitemap and matched by the SSR pattern", () => {
    for (const p of PATHS) {
      expect(pages.get(p)?.length, p).toBeGreaterThan(1000);
      expect(categorySitemapPaths(), p).toContain(p);
      expect(SSR_PATH_PATTERN.test(p), p).toBe(true);
      expect(PAGES.find((x) => x.path === p)?.region, p).toBe("global");
    }
  });

  it("have one H1, their own canonical, title, description and a FAQ that matches its markup", () => {
    for (const p of PATHS) {
      const html = pages.get(p) ?? "";
      const page = PAGES.find((x) => x.path === p)!;
      expect(html.match(/<h1[\s>]/g)?.length, p).toBe(1);
      expect(html, p).toContain(`<link rel="canonical" href="https://www.dealinsec.com${p}" />`);
      expect(html, p).toContain(`<title>${esc(page.metaTitle)} | DealInSec</title>`);
      expect(page.description.length, `${p} description`).toBeLessThan(200);
      const faq = jsonLdBlocks(html).find((b) => b["@type"] === "FAQPage");
      expect(faq.mainEntity.map((q: any) => q.name), p).toEqual(page.faq.map((f) => f.q));
    }
  });

  it("the creator page is gone: not registered, not in the sitemap, and permanently redirected to /for-freelancers", () => {
    expect(pages.has("/for-creators")).toBe(false);
    expect(categorySitemapPaths()).not.toContain("/for-creators");
    expect(PAGES.find((x) => x.path === "/for-creators")).toBeUndefined();
    expect(LEGACY_REDIRECTS["/for-creators"]).toBe("/for-freelancers");
  });

  it("speaks to client work, and offers nothing for brand deals", () => {
    const freelancers = textOf("/for-freelancers");
    for (const term of ["scope", "deposit", "revision", "milestone"]) expect(freelancers, term).toContain(term);
    expect(freelancers).not.toMatch(/usage rights|brand collaboration|for creators/);
  });

  it("say what DealInSec does not do, that it is not legal advice, and that unknowns stay unspecified", () => {
    for (const p of PATHS) {
      const t = textOf(p);
      expect(t, p).toContain("not legal advice");
      expect(t, p).toMatch(/doesn.t collect payment|does not collect payments?|doesn.t do/);
      expect(t, p).toContain("not specified");
      expect(t, p).toMatch(/free plan/);
    }
  });

  it("make no legal, guarantee or payment promise and quote no price", () => {
    for (const p of PATHS) {
      const t = textOf(p);
      expect(t, p).not.toMatch(/legally binding|(?<!not an? )guarantee[ds]?|will pay you|you will get paid|100% safe|fully protected/);
    }
    // Example figures in the illustrative deals are allowed; a plan price is not.
    for (const p of PATHS) {
      expect(mainOf(p), p).not.toMatch(/per month|\/month|\/year|a month or/i);
    }
  });

  it("link to the checker, each other, the pillar and real tools, and never to an India page", () => {
    expect(mainOf("/for-freelancers")).not.toContain('href="/for-creators"');
    for (const p of PATHS) {
      const m = mainOf(p);
      expect(m, p).toContain('href="/tools/deal-risk-checker"');
      expect(m, p).toContain('href="/tools/quotation-maker"');
      for (const india of ["/freelancer-invoice-software", "/refrens-alternative", "/vyapar-alternative", "/tools/gst-"]) {
        expect(m, `${p} -> ${india}`).not.toContain(`href="${india}`);
      }
    }
  });

  it("are listed in llms.txt with a factual description, and linked from the footer and header", () => {
    const llms = llmsTxt("https://www.dealinsec.com");
    for (const p of PATHS) {
      expect(llms).toContain(`https://www.dealinsec.com${p}`);
      expect(AUDIENCE_DESCRIPTIONS[p]).toBeTruthy();
      expect(pages.get("/quotation-software"), p).toContain(`href="${p}"`);
    }
  });

  it("relate only to global pages, so an India-framed page never appears on them", () => {
    for (const p of PATHS) {
      // Only the related-pages grid: the shared footer legitimately links every category page.
      const grid = (pages.get(p) ?? "").match(/The rest of the thread<\/h2>\s*<div class="rel-grid">([\s\S]*?)<\/div>\s*<\/div><\/section>/)?.[1] ?? "";
      expect(grid, p).toContain('class="rel-card"');
      for (const india of ["/refrens-alternative", "/vyapar-alternative", "/quotation-software", "/e-signature", "/freelancer-invoice-software"]) {
        expect(grid, `${p} -> ${india}`).not.toContain(`href="${india}"`);
      }
    }
  });
});

describe("homepage crawler fallback: small agencies first, freelancers and creators kept", () => {
  const body = landingSeoBody();

  it("leads with the brand promise, freelancers, consultants and small agencies, and the whole workflow to payment tracking", () => {
    expect(body).toContain("<h1>Find clients. Win deals. Get paid.</h1>");
    expect(body.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(body).toContain("AI researches and drafts; you approve every message and send it yourself, and nothing is sent automatically.");
    for (const step of ["Describe who you want; AI researches", "Approve the first message and send it", "Track replies, next steps and follow-ups", "When you win the work, the paperwork follows"]) expect(body, step).toContain(step);
    for (const kind of ["Freelance web developers", "Designers and creatives", "Digital marketers and SEO consultants", "Independent consultants", "web development and software services, digital marketing, SEO and growth, AI automation"]) expect(body, kind).toContain(kind);
    // An inference is never presented as a verified need, and no outcome is promised.
    expect(body).toMatch(/Inferences are labelled as possible opportunities, not facts/);
    expect(body).toMatch(/doesn't guarantee clients, replies or meetings/);
  });

  it("states the AI research allowances the server enforces, the price and the checkout terms", async () => {
    const { OUTBOUND_ALLOWANCE_DEFAULTS: OB } = await import("@shared/outbound-plans");
    // Plans are sold in researched leads since 20 Nov 2026: the free search and its researched companies, then leads.
    expect(body).toContain(`${OB.free.monthlySearches} Client Radar search every 30 days with ${OB.free.monthlyProspects} companies researched in full`);
    expect(body).toContain(`up to ${OB.pro.monthlyProspects} researched client leads and ${OB.pro.monthlyDrafts} AI outreach drafts every 30 days`);
    expect(body).toContain(`up to ${OB.agency.monthlyProspects} researched leads`);
    const { PRICING } = await import("@shared/product-facts");
    expect(body).toContain(`₹${PRICING.proMonthlyInr} a month`);
    expect(body).toContain(`₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")} a month`);
    expect(body).toMatch(/at most 5 a day/);
    expect(body).toMatch(/no auto-debit|no auto-renewal/);
    expect(body).toContain(`₹${PRICING.starterMonthlyInr} a month`);
    // Superseded prices must never be printed, even to refute them (₹199 was Pro before 12 Nov 2026). ₹299 was Pro's until
    // 20 Nov and is Starter's price since 22 Nov: it may only ever stand beside Starter.
    expect(body).not.toMatch(/a month or a year|Pro Annual|₹199/);
  });

  it("links the freelancer page and the checker, and no longer the creator page (21 Nov 2026: client work only)", () => {
    for (const href of ["/for-freelancers", "/tools/deal-risk-checker"]) expect(body, href).toContain(`href="${href}"`);
    expect(body).not.toContain('href="/for-creators"');
    expect(body).not.toMatch(/brand deals|brand collaborations|I work with brands/i);
  });

  it("answers the solo-freelancer question without claiming a marketplace", () => {
    expect(body).toContain("Can a solo freelancer use DealInSec?");
    expect(body).toMatch(/It is not a marketplace/);
  });

  it("is honest about outreach, payments, signatures and US checkout", () => {
    expect(body).toMatch(/Nothing is ever sent without your approval, and DealInSec never contacts anyone on its own/);
    expect(body).toMatch(/does not process them/);
    expect(body).toMatch(/isn't a certified digital signature/);
    expect(body).toMatch(/paid plans can't be bought from the US yet/);
    expect(body).toMatch(/one email per press/);
    expect(body).toMatch(/never sends anything you haven't approved and never reads your inbox/);
    expect(body).not.toMatch(/limited early access/);
    // no claims the product can't back
    expect(body).not.toMatch(/GST-ready|automatically sends|unified inbox|syncs your inbox|collects? (client )?payments/i);
  });

  it("links the public pricing page (server-rendered for signed-out visitors since 21 Nov 2026)", () => {
    expect(body).toContain('href="/pricing"');
  });
});

describe("the tools hub", () => {
  const html = pages.get("/tools") ?? "";

  it("groups the tools: protection first, then documents, then country tools", () => {
    const i = (needle: string) => html.indexOf(needle);
    expect(i("Deal &amp; protection")).toBeGreaterThan(-1);
    expect(i("Deal &amp; protection")).toBeLessThan(i("Quotes, agreements &amp; invoices"));
    expect(i("Built on one country's rules")).toBeGreaterThan(-1);
    expect(i("Quotes, agreements &amp; invoices")).toBeLessThan(i("Built on one country's rules"));
    expect(html.indexOf("/tools/deal-risk-checker")).toBeLessThan(html.indexOf("/tools/quotation-maker"));
  });

  it("is addressed to freelancers, agencies and consultants (the tools serve every audience; creators are no longer the headline)", () => {
    expect(html).toMatch(/Free tools for<br \/><span class="accent">freelancers, agencies &amp; consultants<\/span>/);
    expect(html).toContain("Who are the tools for?");
  });
});

describe("SEO audit, 21 Nov 2026: retired facts stay gone and every page is shareable", () => {
  const visible = (html: string) => stripJsonLd(html).replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ");
  it("no public page says AI Team, a deal cap, one Pro plan, scheduled searches or a connected-Gmail reply match", () => {
    const retired = /\bAI Team\b|your AI team|AI coworkers\b|four deals a month|one Pro plan|run those searches on a schedule|Where Gmail is connected|small agencies and creators/i;
    const offenders = htmlPages.filter(([, html]) => retired.test(visible(html))).map(([p, html]) => `${p}: ${visible(html).match(retired)?.[0]}`);
    expect(offenders).toEqual([]);
  });
  it("the legal pages name no retired feature: no Deal Credits, voice calls, Zee, Agent mode or Copilot", () => {
    const dir = path.resolve(__dirname, "../client/src/pages/legal");
    const retired = /Deal Credits?|voice calls?|\bZee\b|Agent mode|Copilot/i;
    const offenders = fs.readdirSync(dir).filter((f) => f.endsWith(".tsx"))
      .map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8").match(retired)?.[0]] as const)
      .filter(([, hit]) => hit).map(([f, hit]) => `${f}: ${hit}`);
    expect(offenders).toEqual([]);
  });
  it("every page has a social image, 1200 wide where it is the site's card", () => {
    const missing = htmlPages.filter(([, html]) => !/<meta property="og:image" content="https:\/\/www\.dealinsec\.com\//.test(html) || !/<meta name="twitter:image"/.test(html)).map(([p]) => p);
    expect(missing).toEqual([]);
  });
  it("DealInSec is ONE software entity: every page that marks it up uses the homepage's id, URL and description", async () => {
    const { ONE_LINER } = await import("@shared/product-facts");
    for (const [path, html] of htmlPages) for (const ld of jsonLdBlocks(html)) {
      if (ld["@type"] !== "SoftwareApplication" || ld.name !== "DealInSec") continue;
      expect([path, ld["@id"], ld.url, ld.description]).toEqual([path, "https://www.dealinsec.com/#software", "https://www.dealinsec.com/", ONE_LINER]);
    }
  });
  it("/pricing is a real page for signed-out visitors: all four prices, the homepage's own plan FAQ, indexable", async () => {
    const { PRICING } = await import("@shared/product-facts");
    const { LANDING_FAQS } = await import("@shared/landing-faqs");
    const html = pages.get("/pricing") ?? "";
    const text = visible(html);
    for (const price of ["₹0", `₹${PRICING.starterMonthlyInr}`, `₹${PRICING.proMonthlyInr}`, `₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")}`]) expect(text, price).toContain(price);
    expect(html).toContain('<link rel="canonical" href="https://www.dealinsec.com/pricing"');
    expect(html).not.toMatch(/name="robots" content="noindex/);
    for (const f of PRICING_PAGE.faq) expect(LANDING_FAQS.some((x) => x.q === f.q && x.a === f.a), f.q).toBe(true);
    expect(SSR_PATH_PATTERN.test("/pricing")).toBe(true);
  });
  it("/pricing steps aside for a signed-in person, so the app's own pricing page answers", () => {
    let route: any = null;
    registerPricingPage({ get: (p: string, h: unknown) => { if (p === "/pricing") route = h; } } as any);
    const run = (req: unknown) => { let nextCalled = false, sent = false; route(req, { type: () => ({ send: () => { sent = true; } }) }, () => { nextCalled = true; }); return [nextCalled, sent]; };
    expect(run({ session: { userId: "u1" } })).toEqual([true, false]);
    expect(run({ session: {} })).toEqual([false, true]);
  });
  it("GTA posts: two stay in search; the other ten stay online but out of the sitemap, the lists and llms.txt", async () => {
    const gta = ALL_POSTS.filter((p) => p.slug.includes("gta-6"));
    const kept = gta.filter((p) => !p.noindex).map((p) => p.slug).sort();
    expect(kept).toEqual(["gta-6-delays-lesson-in-shipping-quality", "gta-6-price-lesson-in-value-pricing"]);
    const hidden = gta.filter((p) => p.noindex);
    expect(hidden.length).toBe(gta.length - 2);
    const sitemap = blogSitemapPaths().map((e) => e.loc);
    const { llmsTxt } = await import("./llms");
    const llms = llmsTxt("https://www.dealinsec.com");
    for (const p of hidden) {
      const page = pages.get(`/blog/${p.slug}`) ?? "";
      expect(page, p.slug).toContain('<meta name="robots" content="noindex,follow" />');
      expect(sitemap, p.slug).not.toContain(`/blog/${p.slug}`);
      expect(POSTS.some((x) => x.slug === p.slug), p.slug).toBe(false);
      expect(llms, p.slug).not.toContain(`/blog/${p.slug})`);
      expect((pages.get("/blog") ?? "").includes(`href="/blog/${p.slug}"`), p.slug).toBe(false);
    }
    for (const slug of kept) expect(pages.get(`/blog/${slug}`), slug).toContain('content="index,follow,max-image-preview:large"');
  });
  it("the Agency plan is named wherever an agency reads the price", () => {
    for (const path of ["/for-digital-marketing-agencies", "/for-web-development-agencies", "/for-software-agencies", "/ai-coworkers"]) {
      expect(visible(pages.get(path) ?? ""), path).toMatch(/Agency(?: is| \()? ?₹2,999/);
    }
  });
});

describe("one subscription at one price, on every public page (India launch, Oct 2026)", () => {
  it("every DealInSec plan price is Starter, Pro or Agency at the charged monthly price; no annual plan, no Deal Boost, no separate AI or CRM plan", async () => {
    const { PRICING } = await import("@shared/product-facts");
    for (const [path, html] of htmlPages) {
      const text = html.replace(/<[^>]+>/g, " ");
      // A "Pro … ₹N" is Pro's price, unless the sentence names Agency between them (then it is Agency's). This is also what
      // keeps ₹299 (Pro's price until 20 Nov 2026, Starter's since 22 Nov) from being printed as Pro's.
      for (const m of text.matchAll(/\bPro\b([^.₹]{0,40})₹\s?([\d,]+)/g)) {
        const price = Number(m[2].replace(/,/g, ""));
        expect(price, `${path}: ${m[0]}`).toBe(/Agency/.test(m[1]) ? PRICING.agencyMonthlyInr : PRICING.proMonthlyInr);
      }
      for (const m of text.matchAll(/\bStarter\b([^.₹]{0,40})₹\s?([\d,]+)/g)) if (!/\b(Pro|Agency)\b/.test(m[1])) expect(Number(m[2].replace(/,/g, "")), `${path}: ${m[0]}`).toBe(PRICING.starterMonthlyInr);
      // ₹199 is a superseded Pro price: never printed, even to refute it. ₹299 is Starter's, so it needs Starter or "plans from" before it.
      for (const m of text.matchAll(/.{0,60}₹\s?299\b/g)) expect(m[0], path).toMatch(/Starter|[Pp](aid )?plans?,? (\()?from|[Pp]aid plans/);
      expect(text, path).not.toMatch(/Pro Annual|₹\s?199\b|Deal Boost|separate (Client Radar|CRM) (plan|subscription) (is|costs)/);
      for (const ld of jsonLdBlocks(html)) for (const o of [ld.offers ?? []].flat()) if (o.priceCurrency === "INR" && Number(o.price) > 0) expect([PRICING.starterMonthlyInr, PRICING.proMonthlyInr, PRICING.agencyMonthlyInr], `${path}: ${o.name}`).toContain(Number(o.price));
    }
  });
});

describe("/find-local-clients: local business search, for India", () => {
  const P = "/find-local-clients";
  const html = () => pages.get(P) ?? "";
  const text = () => stripJsonLd((html().match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "")).replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").toLowerCase();

  it("is registered as an India page, in the sitemap, matched by the SSR pattern and listed in llms.txt", () => {
    expect(html().length).toBeGreaterThan(1000);
    expect(PAGES.find((x) => x.path === P)?.region).toBe("IN");
    expect(categorySitemapPaths()).toContain(P);
    expect(SSR_PATH_PATTERN.test(P)).toBe(true);
    expect(llmsTxt("https://www.dealinsec.com")).toContain(`https://www.dealinsec.com${P}`);
    expect(AUDIENCE_DESCRIPTIONS[P]).toMatch(/not kept/);
  });

  it("has one H1, its own canonical, and a FAQ that matches its markup", () => {
    const page = PAGES.find((x) => x.path === P)!;
    expect(html().match(/<h1[\s>]/g)?.length).toBe(1);
    expect(html()).toContain(`<link rel="canonical" href="https://www.dealinsec.com${P}" />`);
    expect(page.description.length).toBeLessThan(200);
    const faq = jsonLdBlocks(html()).find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toEqual(page.faq.map((f) => f.q));
  });

  it("says where listings come from and that they aren't kept, and makes no promise about need or results", () => {
    const t = text();
    expect(t).toContain("google maps");
    expect(t).toMatch(/not copied into dealinsec/);
    expect(t).toMatch(/not a business directory/);
    expect(t).toMatch(/doesn.t mean they need one/);
    expect(t).not.toMatch(/(?<!doesn.t |not )guarantee[ds]? (clients|replies|leads)|verified (phone|email|contact)s?(?! )|the best\b|#1\b/);
    expect(t).toMatch(/doesn.t guarantee clients/);
  });
});

describe("/crm-for-freelancers: a simple CRM for Indian freelancers", () => {
  const P = "/crm-for-freelancers";
  const html = () => pages.get(P) ?? "";
  const text = () => stripJsonLd((html().match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "")).replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").toLowerCase();

  it("is registered as an India page, in the sitemap, matched by the SSR pattern, listed in llms.txt and linked from the homepage copy", () => {
    expect(html().length).toBeGreaterThan(1000);
    expect(PAGES.find((x) => x.path === P)?.region).toBe("IN");
    expect(categorySitemapPaths()).toContain(P);
    expect(SSR_PATH_PATTERN.test(P)).toBe(true);
    expect(llmsTxt("https://www.dealinsec.com")).toContain(`https://www.dealinsec.com${P}`);
    expect(landingSeoBody()).toContain(`href="${P}"`);
  });

  it("has one H1, its own canonical, and a FAQ that matches its markup", () => {
    const page = PAGES.find((x) => x.path === P)!;
    expect(html().match(/<h1[\s>]/g)?.length).toBe(1);
    expect(html()).toContain(`<link rel="canonical" href="https://www.dealinsec.com${P}" />`);
    expect(page.description.length).toBeLessThan(200);
    const faq = jsonLdBlocks(html()).find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toEqual(page.faq.map((f) => f.q));
  });

  it("says what it doesn't do: no client directory, no sending on its own, no inbox reading", () => {
    const t = text();
    expect(t).toMatch(/no separate client directory/);
    expect(t).toMatch(/doesn.t send emails or whatsapp messages for you on its own/);
    expect(t).toMatch(/only when you press send/);
    expect(t).toMatch(/doesn.t read your inbox/);
    expect(t).not.toMatch(/limited early access/);
    expect(t).not.toMatch(/(?<!doesn.t |not )guarantee[ds]? (clients|replies|leads)|sends? (follow-ups|reminders) automatically|gst-ready/);
  });
});

describe("/ai-coworkers: Nibo, Mika and Zee, for India", () => {
  const P = "/ai-coworkers";
  const html = () => pages.get(P) ?? "";
  const text = () => stripJsonLd((html().match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "")).replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").toLowerCase();

  it("is registered as an India page, in the sitemap, matched by the SSR pattern, listed in llms.txt and linked from the homepage copy", () => {
    expect(html().length).toBeGreaterThan(1000);
    expect(PAGES.find((x) => x.path === P)?.region).toBe("IN");
    expect(categorySitemapPaths()).toContain(P);
    expect(SSR_PATH_PATTERN.test(P)).toBe(true);
    expect(llmsTxt("https://www.dealinsec.com")).toContain(`https://www.dealinsec.com${P}`);
    expect(landingSeoBody()).toContain(`href="${P}"`);
  });

  it("has one H1, its own canonical, and a FAQ that matches its markup", () => {
    const page = PAGES.find((x) => x.path === P)!;
    expect(html().match(/<h1[\s>]/g)?.length).toBe(1);
    expect(html()).toContain(`<link rel="canonical" href="https://www.dealinsec.com${P}" />`);
    expect(page.description.length).toBeLessThan(200);
    const faq = jsonLdBlocks(html()).find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toEqual(page.faq.map((f) => f.q));
  });

  it("the homepage's crawler copy and FAQ structured data introduce the AI team (what search and AI engines read)", () => {
    const body = landingSeoBody();
    expect(body).toContain("<h2>Nibo and Mika: the Lead Finder and the Message Writer</h2>");
    // Two helpers since 20 Nov 2026 (shared/flags.ts AI_TEAM_TRIMMED): their own section names no third one.
    const section = body.slice(body.indexOf("<h2>Nibo and Mika"), body.indexOf("<h2>", body.indexOf("<h2>Nibo and Mika") + 4));
    expect(section).not.toMatch(/\bZee\b|Business Buddy|three AI coworkers/);
    expect(section).toContain('href="/ai-coworkers"');
    expect(body).toMatch(/never send, pay or sign anything/);
    const page = injectLandingSeo('<html><head></head><body><div id="root"></div></body></html>');
    const faq = jsonLdBlocks(page).find((b) => b["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: any) => q.name)).toContain("What do Nibo and Mika do?");
  });

  it("states the plan limits the product enforces, and that coworkers draft but never send", async () => {
    const { leagueAllowance } = await import("./ai-league/limits");
    const t = text();
    expect(t).toContain(`${leagueAllowance("free").monthlyRuns}`);
    expect(t).toContain(`${leagueAllowance("pro").monthlyRuns}`);
    expect(t).toMatch(/nothing is sent/);
    expect(t).toMatch(/send it yourself/);
    expect(t).toMatch(/don.t guarantee clients/);
    expect(t).not.toMatch(/(?<!don.t |not )guarantee[ds]? (clients|replies|leads|payments)|(?<!don.t )sends? (the |your )?(emails?|messages?) for you|the best\b|#1\b|autonomous/);
  });
});

describe("no trial is offered anywhere public", () => {
  // DealInSec is Free + Pro: new accounts start on the free plan. Competitors' own trials (Bonsai, Indy…) are facts
  // about them and stay in the comparison tables.
  const OFFER = /\b\d+-day (pro |free )?trial|\bfree trial\b|start (your |the )?(free )?trial/i;
  const ABOUT_COMPETITORS = /Bonsai offers a 7-day free trial rather than a free plan\.?/g;
  it("in every server-rendered page, llms.txt and the homepage crawler copy", () => {
    for (const [path, html] of htmlPages) {
      const text = stripJsonLd(html).replace(/<[^>]+>/g, " ").replace(ABOUT_COMPETITORS, "");
      expect(text, path).not.toMatch(OFFER);
    }
    expect(llmsTxt("https://www.dealinsec.com")).not.toMatch(OFFER);
    expect(landingSeoBody()).not.toMatch(OFFER);
  });
});

describe("the signup offer matches what the reader came for (21 Nov 2026)", () => {
  const { pages: all } = renderAll();
  const signups = (html: string) => Array.from(html.matchAll(/href="(\/auth\?[^"]+)"/g)).map((m) => m[1].replace(/&amp;/g, "&"));
  it("a getting-paid post offers the invoices side, and every signup on it carries intent=get_paid", () => {
    const html = all.get("/blog/reminder-email-templates")!;
    expect(html).toContain("Know who owes you, without the spreadsheet");
    expect(html).toContain("Start free: track your invoices");
    const links = signups(html);
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(l).toBe("/auth?mode=signup&ref=blog_paid&intent=get_paid");
  });
  it("a quotation or agreement post offers the paperwork side", () => {
    const p = POSTS.find((x) => x.cluster === "client-workflow")!;
    const html = all.get(`/blog/${p.slug}`)!;
    expect(html).toContain("Quote, agree and invoice from one deal");
    for (const l of signups(html)) expect(l).toBe("/auth?mode=signup&ref=blog_paperwork&intent=get_paid");
  });
  it("a finding-clients post keeps the client-finding offer, with no intent", () => {
    const html = all.get("/blog/find-international-clients-from-india")!;
    expect(html).not.toContain("Know who owes you");
    for (const l of signups(html)) expect(l).toBe("/auth?mode=signup&ref=blog");
  });
  it("the invoice-format pages offer a free account to keep invoices, beside the free tool", () => {
    const html = all.get("/tools/invoice-format/for-chartered-accountants")!;
    expect(html).toContain('data-testid="invoice-format-signup"');
    expect(signups(html)).toContain("/auth?mode=signup&ref=tool_invoice_format&intent=get_paid");
    expect(html).toContain("Create a CA &amp; Accounting invoice free"); // the free tool stays the main button
  });
  it("the offers promise nothing DealInSec doesn't do: it drafts the reminder, the person sends it", () => {
    const html = all.get("/blog/reminder-email-templates")!;
    expect(html).toMatch(/drafted for you to send yourself/);
    expect(html).not.toMatch(/DealInSec (sends|collects)/);
  });
});
