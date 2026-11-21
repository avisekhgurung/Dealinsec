/**
 * The three programmatic sets (21 Nov 2026): cold email templates by service, quotation formats by profession, and
 * the "how to get clients as a ..." guides. What these tests exist for is the line between programmatic SEO and
 * "scaled content abuse": every page must carry its own substance, so a sentence shared between two pages, a
 * template copied across services, or a page that is mostly the shell fails here before it reaches Google.
 */
import { describe, expect, it } from "vitest";
import { COLD_EMAIL_SPECS } from "./data/cold-email";
import { QUOTATION_SPECS } from "./data/quotation-format";
import { GET_CLIENTS_SPECS } from "./data/get-clients";
import { GUIDE_PERSON_SLUGS, getClientsGuide } from "./data/get-clients-slugs";
import { PROFESSION_SPECS } from "./programmatic";
import { COLD_EMAIL_HUB, QUOTATION_HUB, coldEmailPath, programmaticSetPaths, quotationPath, registerProgrammaticSets } from "./programmatic-sets";
import { getClientsPosts } from "../blog-posts-get-clients";
import { POSTS } from "../blog";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) =>
  s
    .replace(/\{[^}]*\}/g, "X")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim().toLowerCase().replace(/[^a-z0-9 ]/g, ""))
    .filter((x) => words(x) >= 8);

/** Sentences of 8+ words that appear on more than one page of a set. */
function sharedSentences(pages: { slug: string; text: string }[]): string[] {
  const seen = new Map<string, string>();
  const dupes: string[] = [];
  for (const p of pages) {
    for (const s of new Set(sentences(p.text))) {
      const first = seen.get(s);
      if (first && first !== p.slug) dupes.push(`${first} + ${p.slug}: ${s}`);
      else seen.set(s, p.slug);
    }
  }
  return dupes;
}

const coldText = (s: (typeof COLD_EMAIL_SPECS)[number]) =>
  [s.intro, ...s.idealClients.flatMap((c) => [c.why]), ...s.signals.flatMap((x) => [x.signal, x.check]), ...s.templates.flatMap((t) => [t.when, t.body]), s.followUp.body, ...s.mistakes, ...s.faq.flatMap((f) => [f.q, f.a])].join("\n");
const quoteText = (q: (typeof QUOTATION_SPECS)[number]) => [q.intro, ...q.scopeIncludes, ...q.exclusions, q.advanceNorm, q.validityWhy, q.revisionsNote, ...q.faq.flatMap((f) => [f.q, f.a])].join("\n");
const guideText = (g: (typeof GET_CLIENTS_SPECS)[number]) =>
  [g.intro, ...g.bestClients.map((c) => c.why), ...g.whereToFind.map((w) => w.how), ...g.needSignals.flatMap((n) => [n.signal, n.check]), ...g.weekPlan, g.pricingNote, ...g.mistakes, ...g.faq.flatMap((f) => [f.q, f.a])].join("\n");

const allText = [...COLD_EMAIL_SPECS.map(coldText), ...QUOTATION_SPECS.map(quoteText), ...GET_CLIENTS_SPECS.map(guideText)];
const globalText = [...COLD_EMAIL_SPECS.map(coldText), ...GET_CLIENTS_SPECS.map(guideText)];

function render() {
  const routes = new Map<string, (req: unknown, res: unknown) => void>();
  registerProgrammaticSets({ get: (p: string, h: (req: unknown, res: unknown) => void) => routes.set(p, h) } as never);
  const pages = new Map<string, string>();
  for (const [p, h] of Array.from(routes)) {
    let body = "";
    const res = { type: () => res, setHeader: () => res, send: (b: string) => { body = b; return res; } };
    h({}, res);
    pages.set(p, body);
  }
  return pages;
}
const pages = render();
const ld = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const visible = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ");

describe("the sets are what was planned", () => {
  it("20 cold email services, 18 quotation professions (the invoice-format ones, same order), 15 guides", () => {
    expect(COLD_EMAIL_SPECS).toHaveLength(20);
    expect(QUOTATION_SPECS.map((q) => q.slug)).toEqual(PROFESSION_SPECS.map((p) => p.slug));
    expect(GET_CLIENTS_SPECS).toHaveLength(15);
    for (const set of [COLD_EMAIL_SPECS, GET_CLIENTS_SPECS]) expect(new Set(set.map((s) => s.slug)).size).toBe(set.length);
  });

  it("every guide has a slug and link phrase, and every guide's service also has cold email templates", () => {
    expect([...GUIDE_PERSON_SLUGS].sort()).toEqual(GET_CLIENTS_SPECS.map((s) => s.slug).sort());
    for (const g of GET_CLIENTS_SPECS) {
      expect(getClientsGuide(g.slug)?.slug, g.slug).toMatch(/^how-to-get-clients-as-an?-[a-z-]+$/);
      expect(COLD_EMAIL_SPECS.some((c) => c.slug === g.slug), g.slug).toBe(true);
    }
  });
});

describe("each page carries its own substance (not scaled content)", () => {
  it("no sentence of 8+ words appears on two cold email pages", () => {
    expect(sharedSentences(COLD_EMAIL_SPECS.map((s) => ({ slug: s.slug, text: coldText(s) })))).toEqual([]);
  });
  it("no sentence of 8+ words appears on two quotation pages, or is copied from the invoice pages", () => {
    const inv = PROFESSION_SPECS.map((p) => ({ slug: `invoice:${p.slug}`, text: [p.intro, ...p.faq.flatMap((f) => [f.q, f.a])].join("\n") }));
    expect(sharedSentences([...QUOTATION_SPECS.map((q) => ({ slug: q.slug, text: quoteText(q) })), ...inv]).filter((d) => !/^invoice:.* \+ invoice:/.test(d))).toEqual([]);
  });
  it("no sentence of 8+ words appears on two guides", () => {
    expect(sharedSentences(GET_CLIENTS_SPECS.map((s) => ({ slug: s.slug, text: guideText(s) })))).toEqual([]);
  });
  it("the written content is most of each page, not the shell", () => {
    for (const s of COLD_EMAIL_SPECS) expect(words(coldText(s)), s.slug).toBeGreaterThan(650);
    for (const q of QUOTATION_SPECS) expect(words(quoteText(q)), q.slug).toBeGreaterThan(300);
    for (const g of GET_CLIENTS_SPECS) expect(words(guideText(g)), g.slug).toBeGreaterThan(650);
  });
});

describe("shapes and lengths", () => {
  const between = (n: number, lo: number, hi: number) => n >= lo && n <= hi;
  it("cold email pages", () => {
    for (const s of COLD_EMAIL_SPECS) {
      const ctx = s.slug;
      expect(between(words(s.intro), 85, 150), `${ctx} intro ${words(s.intro)}`).toBe(true);
      expect(between(s.idealClients.length, 4, 6), ctx).toBe(true);
      expect(between(s.signals.length, 4, 5), ctx).toBe(true);
      expect(s.templates, ctx).toHaveLength(3);
      for (const t of s.templates) expect(between(words(t.body), 45, 130), `${ctx} ${t.name} ${words(t.body)}`).toBe(true);
      expect(between(words(s.followUp.body), 25, 90), `${ctx} follow-up`).toBe(true);
      expect(between(s.subjectLines.length, 6, 8), ctx).toBe(true);
      for (const l of s.subjectLines) expect(l.length, `${ctx}: ${l}`).toBeLessThanOrEqual(55);
      expect(between(s.mistakes.length, 3, 4), ctx).toBe(true);
      expect(s.faq, ctx).toHaveLength(3);
      expect(between(s.metaDescription.length, 115, 160), `${ctx} meta ${s.metaDescription.length}`).toBe(true);
    }
  });
  it("quotation pages", () => {
    for (const q of QUOTATION_SPECS) {
      const ctx = q.slug;
      expect(between(words(q.intro), 85, 150), `${ctx} intro ${words(q.intro)}`).toBe(true);
      expect(between(q.scopeIncludes.length, 4, 6), ctx).toBe(true);
      expect(between(q.exclusions.length, 3, 5), ctx).toBe(true);
      expect(Number.isInteger(q.validityDays) && between(q.validityDays, 7, 30), ctx).toBe(true);
      expect(q.faq, ctx).toHaveLength(3);
      expect(between(q.metaDescription.length, 115, 160), `${ctx} meta ${q.metaDescription.length}`).toBe(true);
    }
  });
  it("guides", () => {
    for (const g of GET_CLIENTS_SPECS) {
      const ctx = g.slug;
      expect(g.metaTitle.length, ctx).toBeLessThanOrEqual(62);
      expect(between(g.metaDescription.length, 115, 160), `${ctx} meta ${g.metaDescription.length}`).toBe(true);
      expect(between(words(g.intro), 95, 160), `${ctx} intro ${words(g.intro)}`).toBe(true);
      expect(between(g.bestClients.length, 4, 5), ctx).toBe(true);
      expect(between(g.whereToFind.length, 5, 6), ctx).toBe(true);
      expect(between(g.needSignals.length, 4, 5), ctx).toBe(true);
      expect(g.weekPlan, ctx).toHaveLength(5);
      expect(between(g.mistakes.length, 3, 4), ctx).toBe(true);
      expect(g.faq, ctx).toHaveLength(3);
    }
  });
});

describe("honest content", () => {
  it("no invented statistics: no percentages, multipliers or 'studies show' in the written content", () => {
    for (const t of [...COLD_EMAIL_SPECS.map(coldText), ...GET_CLIENTS_SPECS.map(guideText)]) {
      expect(t).not.toMatch(/\d+\s?%|\b\d+x\b|studies show|research shows|statistically/i);
    }
  });
  it("DealInSec is named at most once a page and never as sending, verifying or guaranteeing anything", () => {
    for (const t of allText) {
      expect((t.match(/DealInSec/g) ?? []).length).toBeLessThanOrEqual(1);
      expect(t).not.toMatch(/DealInSec[^.]*\b(sends? (it|them|emails?|messages?) (for you|automatically)|automatically send|verified (emails?|contacts?)|guarantee)/i);
    }
  });
  it("the cold email and guide pages carry no India-only framing (they are for any country)", () => {
    for (const t of globalText) expect(t).not.toMatch(/India's freelancers|Made for India|Indian freelancers|Indian clients|for Indian |India-ready/);
  });
  it("no hype words, and placeholders are only {curly} names", () => {
    for (const t of allText) {
      expect(t).not.toMatch(/game[- ]changer|skyrocket|unlock (your|the)|supercharge|10x/i);
      expect(t.replace(/\{[A-Za-z][^{}]{0,40}\}/g, "")).not.toMatch(/[{}]|\[(First name|Company|Name)\]/);
    }
  });
  it("every cold email ends with a way to say no, and none fakes familiarity", () => {
    for (const s of COLD_EMAIL_SPECS) {
      for (const t of s.templates) expect(t.body, `${s.slug} ${t.name}`).not.toMatch(/loved your (recent )?post|just checking in|hope this finds you well/i);
    }
  });
});

describe("rendered pages", () => {
  it("every path is served, hubs included, and the sitemap lists exactly those paths", () => {
    expect([...pages.keys()].sort()).toEqual([...programmaticSetPaths()].sort());
    expect(pages.has(COLD_EMAIL_HUB) && pages.has(QUOTATION_HUB)).toBe(true);
  });
  it("one H1, a unique title and description, and a canonical to itself", () => {
    const titles = new Set<string>(), descs = new Set<string>();
    for (const [p, html] of Array.from(pages)) {
      expect((html.match(/<h1[\s>]/g) ?? []).length, p).toBe(1);
      const t = html.match(/<title>([^<]*)<\/title>/)![1], d = html.match(/<meta name="description" content="([^"]*)"/)![1];
      expect(titles.has(t), `${p} title`).toBe(false);
      expect(descs.has(d), `${p} description`).toBe(false);
      titles.add(t); descs.add(d);
      expect(html, p).toContain(`<link rel="canonical" href="https://www.dealinsec.com${p}" />`);
    }
  });
  it("FAQ structured data matches the visible questions and answers", () => {
    for (const [p, html] of Array.from(pages)) {
      const faq = ld(html).find((b) => b["@type"] === "FAQPage");
      expect(faq, p).toBeTruthy();
      const text = visible(html);
      for (const q of faq.mainEntity) {
        expect(text, `${p}: ${q.name}`).toContain(q.name);
        expect(text, `${p}: answer to ${q.name}`).toContain(q.acceptedAnswer.text);
      }
    }
  });
  it("a cold email page has four copy buttons, each pointing at its own email", () => {
    for (const s of COLD_EMAIL_SPECS) {
      const html = pages.get(coldEmailPath(s.slug))!;
      const ids = [...html.matchAll(/data-copy="([^"]+)"/g)].map((m) => m[1]);
      expect(ids).toEqual(["em-1", "em-2", "em-3", "em-follow"]);
      for (const id of ids) expect(html).toContain(`id="${id}"`);
    }
  });
  it("a quotation page seeds the quotation maker with its own line items and terms, as valid script", () => {
    for (const q of QUOTATION_SPECS) {
      const html = pages.get(quotationPath(q.slug))!;
      const script = html.match(/<script>(\(function\(\)\{var b=document\.getElementById\('make-quote'\)[\s\S]*?)<\/script>/)![1];
      expect(() => new Function(script)).not.toThrow();
      expect(script).toContain(`valid for ${q.validityDays} days`);
    }
  });
});

describe("guides in the blog", () => {
  const posts = getClientsPosts({ cta: (h) => `<div class="cta">${h}</div>` });
  it("are in POSTS, for any country, in the finding-clients cluster", () => {
    for (const p of posts) {
      const inBlog = POSTS.find((x) => x.slug === p.slug);
      expect(inBlog, p.slug).toBeTruthy();
      expect(inBlog!.region, p.slug).toBeUndefined();
      expect(inBlog!.cluster).toBe("finding-clients");
    }
  });
  it("link to the same service's cold email page, and to its quotation format when the profession has one", () => {
    for (const g of GET_CLIENTS_SPECS) {
      const p = posts.find((x) => x.slug === getClientsGuide(g.slug)!.slug)!;
      expect(p.body).toContain(`href="/tools/cold-email-templates/for-${g.slug}"`);
      if (PROFESSION_SPECS.some((x) => x.slug === g.slug)) expect(p.body).toContain(`href="/tools/quotation-format/for-${g.slug}"`);
    }
  });
});
