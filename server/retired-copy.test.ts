import { describe, expect, it, vi } from "vitest";
import { registerCategoryPages, FINDING_ONLY_PATHS } from "./category-pages";
import { registerComparisonPages } from "./comparison-pages";
import { registerToolPages } from "./tools";
import { registerBlogPages, RETIRED_PRODUCT_POSTS, POSTS } from "./blog";
import { RETIRED_BLOG_PHRASES } from "./retired-blog-copy";
import { DESCRIPTION_MAX, TITLE_MAX } from "./seo-title";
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

  it("never says just \"Free\": the honest line is \"First 5 links free\" (29 Nov 2026)", () => {
    // Link credits: 5 free, then ₹19 a link. A bare "Free, no card" reads as free for ever. Fine when the same
    // sentence names the free links ("Your first 5 links are free, no card needed") or a free tool ("no sign-up").
    const VAGUE = /\b(?:[Ss]tart free|[Ff]ree)(?:,| and)? (?:with )?no card|DealInSec is free(?! for now)|\(free, no card\)/g;
    const bad = new Set<string>();
    for (const [p, { body, redirect }] of pages) {
      if (redirect) continue;
      const text = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      for (const m of text.matchAll(VAGUE)) {
        const before = text.slice(Math.max(0, m.index! - 70), m.index!);
        if (/\d+ (?:free )?(?:deal )?links?(?: are| is)? $|links? (?:are |is )?$|first \d+[^.]*$/i.test(before)) continue;
        bad.add(`${p}: …${text.slice(Math.max(0, m.index! - 60), m.index! + 30)}…`);
      }
    }
    expect([...bad]).toEqual([]);
  });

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

  it("no page says DealInSec has a free plan, a Pro plan or 'every plan' (it has link credits only)", () => {
    // Other products' plans (Indy's free plan, Bonsai's Pro, Mailchimp's free plan) are facts about them and stay.
    const OLD = /DealInSec(?:'|&#39;)s free plan|Free plan ·|>Free plan|Free plan in every country|[Ff]ree on every plan|start on the free plan|starts on a free plan|The free plan (?:covers|needs|, which)|the free plan covers|app(?:'|&#39;)s free plan|Is there a free plan\?|whether Pro is worth|Free is ₹0/;
    const bad: string[] = [];
    for (const [p, { body, redirect }] of pages) {
      if (redirect) continue;
      const m = body.match(OLD);
      if (m) bad.push(`${p}: ${body.slice(Math.max(0, m.index! - 60), m.index! + 60)}`);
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

  it("every page's title and description fit in a search result (65 and 160 characters; audit 27 Nov 2026)", () => {
    const dec = (x: string) => x.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    const long: string[] = [];
    const titles = new Map<string, string>();
    for (const [p, { body, redirect }] of pages) {
      if (redirect || p.includes(":") || !body.includes("<title>")) continue;
      const title = dec(body.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
      const desc = dec(body.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
      if (Array.from(title).length > TITLE_MAX) long.push(`${p} title ${Array.from(title).length}: ${title}`);
      if (Array.from(desc).length > DESCRIPTION_MAX) long.push(`${p} description ${Array.from(desc).length}: ${desc}`);
      if (titles.has(title)) long.push(`${p} has the same title as ${titles.get(title)}`);
      titles.set(title, p);
    }
    expect(long).toEqual([]);
  });

  it("the legal pages say what the one-link product does with a client's data, and nothing about switched-off features", () => {
    const src = (f: string) => readFileSync(join(__dirname, "..", "client", "src", "pages", "legal", f), "utf8");
    const privacy = src("privacy.tsx"), terms = src("terms.tsx"), refund = src("refund.tsx");
    // The section for people who open and sign a link, and the payment details the freelancer saves.
    expect(privacy).toContain("If You Opened or Signed a DealInSec Link");
    expect(privacy).toMatch(/UPI transaction ID \(UTR\)/);
    expect(privacy).toMatch(/UPI ID, payee name and payment link/);
    // Hosting is said once and truly: the Mumbai server, and which providers work from other countries.
    expect(privacy).toContain("Our server and database are in Mumbai, India.");
    for (const f of [privacy, terms, refund]) expect(f).toContain("Last updated: 28 November 2026");
    // Clients have no profile; "brands" is old wording.
    expect(terms).toContain("who signs on your link without an account");
    expect(terms).toContain("between you and your clients");
    // The price is link credits (shared/link-credits.ts): the refund page covers packs, not plans.
    expect(refund).toContain("one credit makes one new deal link");
    expect(refund).toContain("Credit pack bought, and none of its credits used");
    expect(terms).toContain("DealInSec is priced in link credits.");
  });

  it("every blog swap still matches the post it was written for (a post edit can't bring old words back unseen)", () => {
    const dirs = [__dirname, join(__dirname, "tools", "data")];
    const source = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".ts") && !f.includes(".test.") && !f.startsWith("retired-")).map((f) => readFileSync(join(d, f), "utf8"))).join("\n");
    const stale = RETIRED_BLOG_PHRASES.map(([from]) => from).filter((from) => !source.includes(from));
    expect(stale).toEqual([]);
  });
});
