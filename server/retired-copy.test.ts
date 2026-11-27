import { describe, expect, it, vi } from "vitest";
vi.mock("@shared/flags", async (orig) => ({ ...(await orig() as object), CLIENT_FINDER_HIDDEN: true }));
import { registerCategoryPages, FINDING_ONLY_PATHS } from "./category-pages";
import { registerComparisonPages } from "./comparison-pages";
import { registerToolPages } from "./tools";
import { registerBlogPages, RETIRED_PRODUCT_POSTS, POSTS } from "./blog";
import { RETIRED_BLOG_PHRASES } from "./retired-blog-copy";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

/** Every server-rendered public page, as a visitor or crawler gets it. */
function render() {
  const routes = new Map<string, any>();
  const app: any = { get: (p: string, h: any) => routes.set(p, h) };
  registerCategoryPages(app); registerComparisonPages(app); registerToolPages(app); registerBlogPages(app);
  const pages = new Map<string, { body: string; redirect: string | null }>();
  for (const [p, h] of routes) {
    let body = ""; let redirect: string | null = null;
    const res: any = { type: () => res, setHeader: () => res, status: () => res, redirect: (_c: number, to: string) => { redirect = to; }, send: (b: string) => { body = b; return res; } };
    h({ params: {}, query: {} }, res, () => {});
    pages.set(p, { body, redirect });
  }
  return pages;
}

describe("public pages while the one-link deal is the product", () => {
  const pages = render();

  it("pages only about finding clients send visitors to the homepage", () => {
    for (const p of FINDING_ONLY_PATHS) expect(pages.get(p)?.redirect, p).toBe("/");
    for (const slug of RETIRED_PRODUCT_POSTS) {
      expect(pages.get(`/blog/${slug}`)?.redirect, slug).toBe("/");
      expect(POSTS.some((x) => x.slug === slug), slug).toBe(false);
    }
  });

  it("guides, comparisons and free tools no longer sell client finding or its plans", () => {
    // 27 Nov 2026 audit added the last five: /about's "paid plans, from ₹299 a month", its FAQ's "paid Pro plan" and
    // "researches companies", and the comparison table's "signing link (Pro)" all passed the older list.
    const OLD = /Client Radar|Nibo|Mika\b|AI client finder|AI client research|researched (?:client )?leads|₹999\/month|₹999 a month|₹2,999|₹299\/month|Pro \(₹999|[Pp]aid plans can currently be bought|₹299 a month|[Pp]aid plans, from|paid Pro plan|DealInSec[^.]{0,40}research(?:es)? companies|researches companies (?:for you )?to contact|signing link \(Pro\)/;
    const bad: string[] = [];
    for (const [p, { body, redirect }] of pages) {
      if (redirect || p.startsWith("/blog")) continue;
      const m = body.match(OLD);
      if (m) bad.push(`${p}: ${body.slice(Math.max(0, m.index! - 60), m.index! + 60)}`);
    }
    expect(bad).toEqual([]);
  });

  it("the pages the audit found are really checked", () => {
    for (const p of ["/about", "/bonsai-vs-dealinsec", "/bonsai-alternatives", "/tools/cold-email-templates/for-ai-automation-consultants", "/tools/cold-email-templates/for-digital-marketing-agencies"]) {
      expect(pages.get(p)?.body?.length ?? 0, p).toBeGreaterThan(1000);
    }
  });

  it("every page's sign-up box is the one-link box", () => {
    for (const p of ["/tools/quotation-maker", "/for-freelancers", "/bonsai-alternatives", "/blog"]) {
      expect(pages.get(p)?.body, p).toContain("Get the advance before you start work.");
    }
  });

  it("blog posts no longer sell client finding, its helpers or its plans", () => {
    const OLD = /Client Radar|Nibo|Mika\b|\bZee\b|AI client finder|AI client research|researched leads|₹999|₹2,999|DealInSec (?:can )?(?:research|list|show)s? (?:local |small )?(?:companies|businesses)|have DealInSec research|DealInSec keeps (?:your )?leads/;
    const bad: string[] = [];
    for (const [p, { body, redirect }] of pages) {
      if (redirect || !p.startsWith("/blog")) continue;
      const m = body.match(OLD);
      if (m) bad.push(`${p}: ${body.slice(Math.max(0, m.index! - 80), m.index! + 80)}`);
    }
    expect(bad).toEqual([]);
  });

  it("no blog page links to a page that now redirects", () => {
    const gone = new Set([...FINDING_ONLY_PATHS, ...[...RETIRED_PRODUCT_POSTS].map((s) => `/blog/${s}`)]);
    const bad: string[] = [];
    for (const [p, { body, redirect }] of pages) {
      if (redirect || !p.startsWith("/blog")) continue;
      for (const m of body.matchAll(/href="([^"#?]+)/g)) if (gone.has(m[1])) bad.push(`${p} -> ${m[1]}`);
    }
    expect(bad).toEqual([]);
  });

  it("every blog swap still matches the post it was written for (a post edit can't bring old words back unseen)", () => {
    const dirs = [__dirname, join(__dirname, "tools", "data")];
    const source = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".ts") && !f.includes(".test.") && !f.startsWith("retired-")).map((f) => readFileSync(join(d, f), "utf8"))).join("\n");
    const stale = RETIRED_BLOG_PHRASES.map(([from]) => from).filter((from) => !source.includes(from));
    expect(stale).toEqual([]);
  });
});
