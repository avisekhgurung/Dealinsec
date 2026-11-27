/**
 * DealInSec Blog — server-rendered, indexable articles for organic search.
 *
 * Same architecture as the free-tool pages: Express returns complete HTML
 * (registered BEFORE the SPA catch-all in server/index.ts), so crawlers read
 * real content in the initial response. Every new top-level route here must
 * also be in vite.config.ts navigateFallbackDenylist or the installed PWA's
 * service worker will shadow it with the SPA shell.
 *
 * Posts target researched keywords (Ubersuggest, Aug 2026): "quotation
 * format", "quote format", "quotation making", "make quotation online",
 * "make online quotation", "fake quotation". Content rules: India-specific,
 * honest (no invented statistics, hedged legal statements, "not legal
 * advice"), and every post funnels into /tools/quotation-maker + sign-up.
 *
 * Add posts to the POSTS array; index, routes, sitemap and cross-links update
 * automatically. Each post declares a `cluster` (topic group — drives "Keep
 * reading" and the homepage guide list) and, if its body is written for one
 * country, `region: "IN"`; posts with no region are global.
 */
import { fitTitle } from "./seo-title";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { PUBLIC_CTA, PUBLIC_FOOTER_LINE } from "@shared/deal-link-copy";
import { withoutRetiredCopy } from "./retired-copy";
import type { Express } from "express";
import { esc, SITE_ORIGIN, LOGO_SVG, gaSnippet, COOKIE_FOOTER_LINKS, DEFAULT_OG_IMAGE, ogImageTags } from "./tools/layout";
import { ORGANIZATION_ID } from "./site-head";
import { FONT_HEAD, FONT_STACK_SANS } from "./fonts";
import { THEME_BOOT, THEME_VARS_CSS } from "./theme-css";
import { consentBanner } from "@shared/consent-script";
import { PRICING, TAGLINE } from "@shared/product-facts";
import { OUTBOUND_ALLOWANCE_DEFAULTS as OB, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { LEAGUE_ALLOWANCE_DEFAULTS as LG, LEAGUE_WINDOW_DAYS } from "@shared/ai-league";
import { gta6Posts } from "./blog-posts-gta6";
import { marketingPosts } from "./blog-posts-marketing";
import { seoQuestionPosts } from "./blog-posts-seo-questions";
import { getClientsPosts } from "./blog-posts-get-clients";
import { newsPosts } from "./blog-posts-news";
import { trendingPosts } from "./blog-posts-trending";
import { seoBasicsPosts } from "./blog-posts-seo-basics";
import { advancePosts } from "./blog-posts-advance";
import { TOOLS } from "./tools";

// ?ref=, not utm_*: an internal UTM would overwrite the organic session source in GA4.
const SIGNUP = "/auth?mode=signup&ref=blog";

interface Faq {
  q: string;
  a: string;
}

interface HeroImage {
  /** Site-relative path under client/public (e.g. "/blog/x.webp"). */
  src: string;
  alt: string;
  w: number;
  h: number;
}

export type Cluster = "finding-clients" | "getting-paid" | "client-workflow" | "protection" | "business" | "marketing";

export interface BlogPost {
  slug: string;
  /** Topic group. Related posts are chosen from the same cluster first. */
  cluster: Cluster;
  /** Set only when the body is written for one country (e.g. ₹, MSME, GST).
   *  Absent = global. */
  region?: "IN";
  /** ISO date of the last substantive edit; drives dateModified + lastmod. */
  updated?: string;
  /** Slugs shown first under "Keep reading". */
  related?: string[];
  /** Kept online for anyone with the link, but out of search, the sitemap, the blog's lists and llms.txt. */
  noindex?: boolean;
  /** On-page H1. */
  title: string;
  /** <title> tag (keep under ~60 chars before the site name). */
  metaTitle: string;
  description: string;
  /** ISO date, e.g. "2026-08-13". */
  date: string;
  readMins: number;
  /** Card text on /blog. */
  excerpt: string;
  /** Free stock photo (Unsplash License — free for commercial use, no
   *  attribution required), downloaded and SELF-HOSTED so pages have no
   *  external dependency. Doubles as the og:image. */
  hero: HeroImage;
  faq?: Faq[];
  body: string;
}

/* ── Shared shell ──────────────────────────────────────────────────────── */

const STYLES = `<style>
  *,*::before,*::after{box-sizing:border-box}
  /* Light by default; dark only when chosen (server/theme-css.ts). */
  ${THEME_VARS_CSS}

  html{-webkit-text-size-adjust:100%}
  body{margin:0;font-family:${FONT_STACK_SANS};color:var(--ink);background:var(--bg);line-height:1.7;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
  a{color:var(--green);text-decoration:none}
  a:hover{text-decoration:underline}
  .wrap{max-width:1080px;margin:0 auto;padding:0 20px}
  .btn{display:inline-flex;align-items:center;gap:8px;background:var(--green);color:#fff;font-weight:700;padding:12px 22px;border-radius:12px;border:0;cursor:pointer;font-size:15px}
  .btn:hover{background:var(--green-d);text-decoration:none;color:#fff}
  .btn.ghost{background:transparent;color:var(--green);border:1.5px solid var(--line)}
  .btn.ghost:hover{background:var(--card);border-color:var(--green)}
  header.site{position:sticky;top:0;z-index:20;background:hsl(var(--bg-hsl) / .88);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
  header.site .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
  .brand{display:inline-flex;align-items:center;gap:9px;font-family:Inter,"Source Sans 3",sans-serif;font-size:19px;font-weight:800;line-height:1;letter-spacing:-.034em;color:var(--ink)}
  .brand:hover{text-decoration:none}
  .logo{flex-shrink:0;filter:drop-shadow(0 1px 1px rgba(0,0,0,.05))}
  .brand-accent{background:linear-gradient(180deg,#22D892 0%,#0C8E7B 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#10A584}
  .nav{display:none;align-items:center;gap:2px}
  @media(min-width:820px){.nav{display:flex}}
  .nav a{padding:8px 14px;border-radius:10px;font-size:14px;font-weight:600;color:var(--muted)}
  .nav a:hover{color:var(--ink);background:var(--line);text-decoration:none}
  .nav a.active{color:var(--accent-fg);background:var(--accent-bg)}
  footer.site{background:var(--card);border-top:1px solid var(--line);padding:34px 0;color:var(--muted);font-size:14px;margin-top:40px}
  footer.site .links{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:10px}
  .muted{color:var(--muted)}

  /* ── Article — serif body for a relaxed, readable "study" feel ── */
  .crumbs{font-size:13px;color:var(--muted);padding:22px 0 0}
  .crumbs a{color:var(--muted)}
  article{max-width:760px;margin:0 auto;padding:10px 20px 30px}
  article h1{font-size:clamp(28px,4.6vw,40px);font-weight:700;letter-spacing:-.02em;line-height:1.15;margin:14px 0 10px}
  .post-meta{font-size:14px;color:var(--muted);margin-bottom:22px}
  article h2{font-size:clamp(21px,3vw,26px);font-weight:700;letter-spacing:-.01em;margin:38px 0 12px;line-height:1.25}
  article h3{font-size:18px;font-weight:700;margin:26px 0 8px}
  article p,article li{font-family:"Source Serif 4",Georgia,"Times New Roman",serif;font-size:17.5px;line-height:1.85}
  article p{margin:0 0 18px}
  article li{margin-bottom:9px}
  article ol,article ul{padding-left:24px;margin:0 0 18px}
  .lead{font-size:19.5px;color:var(--ink)}
  .hero-img{margin:0 0 26px}
  .hero-img img{width:100%;height:auto;border-radius:16px;display:block;box-shadow:0 4px 18px rgba(16,24,40,.10)}
  .shot{margin:22px 0 26px}
  .shot img{width:auto;max-width:100%;height:auto;margin:0 auto;border-radius:12px;border:1px solid var(--line);display:block;background:var(--card)}
  .shot figcaption{font-size:13.5px;color:var(--muted);margin-top:8px;text-align:center}
  .sample-cap,.cta-inline p,.post-meta{font-family:${FONT_STACK_SANS}}
  .answer{background:var(--accent-bg);border:1px solid var(--accent-line);border-radius:14px;padding:16px 18px;margin:0 0 22px}
  .answer p{margin:0;font-size:16.5px}
  .callout{border-radius:14px;padding:14px 18px;margin:0 0 18px;border:1px solid}
  .callout.tip{background:var(--accent-bg);border-color:var(--accent-line)}
  .callout.warn{background:hsl(38 92% 95%);border-color:hsl(38 70% 80%)}
  .callout p{margin:0}
  .callout b:first-child{display:block;margin-bottom:4px}
  table.cmp{width:100%;border-collapse:collapse;font-size:14.5px;margin:0 0 18px}
  table.cmp th{background:var(--accent-bg);color:var(--accent-fg);text-align:left;padding:9px 10px;border:1px solid var(--accent-line);font-size:13px}
  table.cmp td{padding:9px 10px;border:1px solid var(--card-line);vertical-align:top}
  .tbl-scroll{overflow-x:auto;margin:0 0 18px}
  .tbl-scroll table.cmp{margin:0;min-width:560px}

  /* ── Rendered sample document ── */
  .sample-doc{background:#fff;border:1px solid var(--card-line);border-radius:14px;padding:26px 26px 22px;margin:0 0 8px;box-shadow:0 1px 3px rgba(16,24,40,.07);font-size:13.5px}
  .sample-doc .sd-top{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}
  .sample-doc .sd-kicker{font-size:20px;font-weight:700;letter-spacing:.04em;color:#0E8C5A}
  .sample-doc .sd-biz{font-weight:700;font-size:16px}
  .sample-doc .sd-mut{color:var(--muted);font-size:12.5px}
  .sample-doc .sd-bill{margin:14px 0 10px;padding:10px 12px;background:#F8FAFC;border-radius:10px}
  .sample-doc table{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
  .sample-doc thead th{background:#0E8C5A;color:#fff;padding:7px 9px;text-align:left}
  .sample-doc thead th.r,.sample-doc td.r{text-align:right}
  .sample-doc tbody td{padding:7px 9px;border-bottom:1px solid #EEF2F6}
  .sample-doc tfoot td{padding:6px 9px;text-align:right}
  .sample-doc .sd-total td{font-weight:700;font-size:14.5px;color:#0E8C5A}
  .sample-doc ol{padding-left:18px;margin:6px 0 0;font-size:12.5px;color:#475569}
  .sample-cap{font-size:13px;color:var(--muted);margin:0 0 22px}

  /* ── CTA panel inside articles ── */
  .cta-inline{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:linear-gradient(135deg,var(--green),#0a6e46);border-radius:16px;padding:20px 22px;margin:26px 0}
  .cta-inline b{color:#fff;font-size:17px}
  .cta-inline p{color:#DCFCE7;margin:2px 0 0;font-size:14px}
  .cta-inline .btn{background:#fff;color:var(--green-d);flex:none}
  .cta-inline .btn:hover{background:#F0FDF4}

  /* ── FAQ ── */
  .faq h3{margin-top:20px}
  .faq p{color:var(--muted)}

  /* ── Index cards ── */
  .hero{padding:52px 0 8px;text-align:center}
  .hero h1{font-size:clamp(28px,5vw,42px);font-weight:700;letter-spacing:-.02em;margin:0 0 10px}
  .hero p.sub{font-size:clamp(16px,2.2vw,19px);color:var(--muted);max-width:640px;margin:0 auto}
  .post-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;padding:34px 0 10px}
  .post-card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--card-line);border-radius:16px;overflow:hidden;box-shadow:0 1px 2px rgba(16,24,40,.04);color:var(--ink)}
  .post-card:hover{text-decoration:none;border-color:var(--green);box-shadow:0 4px 14px rgba(16,24,40,.08)}
  .post-card img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:block}
  .post-card .pc-body{display:flex;flex-direction:column;flex:1;padding:20px 22px 22px}
  .post-card h2{font-size:19px;font-weight:700;line-height:1.3;margin:0 0 8px;color:var(--ink)}
  .post-card p{color:var(--muted);font-size:14.5px;margin:0 0 14px;flex:1}
  .post-card .pc-meta{font-size:13px;color:var(--muted)}
  .post-card .go{color:var(--green);font-weight:700;font-size:14px;margin-top:8px}

  /* ── Signup CTA band (the funnel) ── */
  .cta-band{background:linear-gradient(135deg,var(--green),#0a6e46);margin-top:40px}
  .cta-band .wrap{padding:44px 20px;text-align:center}
  .cta-band h2{color:#fff;font-size:clamp(22px,3.5vw,30px);font-weight:700;margin:0 0 8px}
  .cta-band p{color:#DCFCE7;max-width:600px;margin:0 auto 20px;font-size:16px}
  .cta-band .btn{background:#fff;color:var(--green-d)}
  .cta-band .btn:hover{background:#F0FDF4}
  .cta-band .sub-note{display:block;color:#A7F3D0;font-size:13px;margin-top:12px}

  /* ── Related posts ── */
  .related{max-width:760px;margin:0 auto;padding:0 20px 10px}
  .related h2{font-size:20px;font-weight:700;margin:0 0 14px}
  .rel-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  @media(max-width:640px){.rel-grid{grid-template-columns:1fr}}
  .rel-card{background:var(--card);border:1px solid var(--card-line);border-radius:14px;padding:16px;color:var(--ink);font-weight:700;font-size:15px;line-height:1.35}
  .rel-card:hover{text-decoration:none;border-color:var(--green)}
  .rel-card span{display:block;color:var(--muted);font-weight:500;font-size:13px;margin-top:5px}

  /* ── Copy-ready templates (see tpl()) ── */
  .tpl{border:1px solid var(--line);border-radius:12px;margin:20px 0;overflow:hidden;background:var(--card)}
  .tpl-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;background:var(--line);font-family:${FONT_STACK_SANS};font-size:14px}
  .tpl-head b{line-height:1.35}
  .tpl-body{margin:0;padding:14px 16px;white-space:pre-wrap;overflow-wrap:anywhere;font-family:"Source Serif 4",Georgia,serif;font-size:16px;line-height:1.7}
  button.copy{flex-shrink:0;min-height:40px;min-width:76px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font:600 14px ${FONT_STACK_SANS};cursor:pointer}
  button.copy:hover{border-color:var(--green)}
  button.copy.done{background:var(--green);color:#fff;border-color:transparent}
  .tpl-when{font-family:${FONT_STACK_SANS};font-size:13.5px;color:var(--muted);margin:22px 0 -12px}
  .seq{width:100%;border-collapse:collapse;font-family:${FONT_STACK_SANS};font-size:14.5px;margin:0 0 18px}
  .seq th{background:var(--accent-bg);color:var(--accent-fg);text-align:left;padding:9px 10px;border:1px solid var(--accent-line);font-size:13px}
  .seq td{padding:9px 10px;border:1px solid var(--card-line);vertical-align:top}
  .seq-wrap{overflow-x:auto;margin:0 0 18px}
  .seq-wrap .seq{margin:0;min-width:520px}
  /* ── Blog layout v2 (21 Nov 2026): listing, sidebar, pagination, contents ── */
  .mnav{display:flex;gap:6px;overflow-x:auto;padding:0 16px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .mnav::-webkit-scrollbar{display:none}
  .mnav a{flex:none;padding:6px 12px;border-radius:999px;font-size:13.5px;font-weight:600;color:var(--muted);border:1px solid var(--line)}
  .mnav a.active{color:var(--accent-fg);background:var(--accent-bg);border-color:var(--accent-line)}
  .mnav a:hover{text-decoration:none}
  @media(min-width:820px){.mnav{display:none}}
  @media(max-width:819px){header.site{position:static}}
  @media(max-width:480px){header.site .btn{padding:8px 12px;font-size:13px}.brand{font-size:17px}}
  .cat{display:inline-block;position:relative;z-index:2;font-family:${FONT_STACK_SANS};font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--accent-fg);background:var(--accent-bg);padding:3px 8px;border-radius:6px;line-height:1.5}
  .cat:hover{text-decoration:none;filter:brightness(.97)}
  .bl-top{padding:6px 0 0}
  .bl-top .crumbs{padding-top:14px}
  .bl-top h1{font-size:clamp(26px,3.8vw,34px);font-weight:700;letter-spacing:-.02em;margin:8px 0 4px;line-height:1.2}
  .bl-top h1 small{font-size:.5em;color:var(--muted);font-weight:600;letter-spacing:0}
  .bl-top p{margin:0;color:var(--muted);font-size:15.5px;max-width:720px}
  .bl-search{position:relative;margin:16px 0 0;max-width:560px}
  .bl-search .ic{position:absolute;left:13px;top:13px;color:var(--muted);display:flex}
  .bl-search input{width:100%;height:46px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 14px 0 40px;font:500 15px ${FONT_STACK_SANS};-webkit-appearance:none;appearance:none}
  .bl-search input:focus{outline:2px solid var(--green);outline-offset:1px;border-color:transparent}
  .bl-results{position:absolute;z-index:40;left:0;right:0;top:52px;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 32px rgba(16,24,40,.16);max-height:380px;overflow:auto;display:none}
  .bl-results a{display:block;padding:10px 14px;color:var(--ink);font-size:14.5px;font-weight:600;line-height:1.35;border-bottom:1px solid var(--line)}
  .bl-results a:hover,.bl-results a:focus{background:var(--accent-bg);text-decoration:none}
  .bl-results a span{display:block;font-size:12.5px;color:var(--muted);font-weight:500;margin-top:2px}
  .bl-results .none{padding:12px 14px;color:var(--muted);font-size:14px}
  .chips{display:flex;gap:8px;overflow-x:auto;padding:16px 0 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .chips::-webkit-scrollbar{display:none}
  .chip{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--line);font-size:14px;font-weight:600;color:var(--ink);background:var(--card)}
  .chip b{color:var(--muted);font-weight:600;font-size:12.5px}
  .chip:hover{border-color:var(--green);text-decoration:none}
  .chip.on{background:var(--green);border-color:var(--green);color:#fff}
  .chip.on b{color:#DCFCE7}
  .bl-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;padding:18px 0 10px}
  @media(min-width:1000px){.bl-layout{grid-template-columns:minmax(0,1fr) 300px}}
  .sec-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:28px 0 12px}
  .sec-h h2{margin:0;font-size:19px;font-weight:700}
  .sec-h .muted{font-size:13.5px;flex:none}
  .bl-main > .sec-h:first-child{margin-top:4px}
  .feat{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}
  @media(min-width:760px){.feat{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}}
  .feat-main{position:relative;border-radius:16px;overflow:hidden;background:var(--card);border:1px solid var(--card-line);transition:border-color .15s,box-shadow .15s}
  .feat-main:hover{border-color:var(--green);box-shadow:0 8px 24px rgba(16,24,40,.10)}
  .feat-main img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:block}
  .feat-main .fm-body{padding:16px 18px 18px}
  .feat-main h2{font-size:clamp(20px,2.4vw,25px);margin:8px 0 6px;line-height:1.22;font-weight:700}
  .feat-main h2 a{color:var(--ink)}
  .feat-main h2 a::after,.card h3 a::after,.mini h3 a::after{content:"";position:absolute;inset:0;z-index:1}
  .feat-main h2 a:hover,.card h3 a:hover,.mini h3 a:hover{text-decoration:none;color:var(--green)}
  .feat-main p{margin:0 0 8px;color:var(--muted);font-size:15px;line-height:1.55}
  .meta{font-size:12.5px;color:var(--muted)}
  .feat-list{display:flex;flex-direction:column;gap:10px}
  .mini{position:relative;display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;align-items:center;background:var(--card);border:1px solid var(--card-line);border-radius:12px;padding:8px 12px 8px 8px;transition:border-color .15s,transform .15s}
  .mini:hover{border-color:var(--green);transform:translateX(2px)}
  .mini img{width:96px;height:64px;object-fit:cover;border-radius:8px;display:block}
  .mini h3{margin:4px 0 2px;font-size:14.5px;line-height:1.3;font-weight:700}
  .mini h3 a{color:var(--ink)}
  .mini small{color:var(--muted);font-size:12px}
  .mini .cat{font-size:10.5px;padding:2px 6px}
  .cards{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
  .card{position:relative;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--card-line);border-radius:14px;overflow:hidden;transition:transform .15s,box-shadow .15s,border-color .15s}
  .card:hover{transform:translateY(-3px);border-color:var(--green);box-shadow:0 10px 24px rgba(16,24,40,.10)}
  .card img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:block}
  .card .cb{padding:12px 14px 14px;display:flex;flex-direction:column;gap:7px;flex:1}
  .card .cat{align-self:flex-start}
  .card h3{margin:0;font-size:16px;line-height:1.32;font-weight:700}
  .card h3 a{color:var(--ink)}
  .card p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .card .meta{margin-top:auto;padding-top:2px}
  .pager{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:28px 0 6px;font-family:${FONT_STACK_SANS}}
  .pager a,.pager span{min-width:42px;height:42px;display:inline-flex;align-items:center;justify-content:center;padding:0 12px;border-radius:10px;border:1px solid var(--line);font-weight:600;font-size:14.5px;color:var(--ink);background:var(--card)}
  .pager a:hover{border-color:var(--green);color:var(--green);text-decoration:none}
  .pager [aria-current]{background:var(--green);border-color:var(--green);color:#fff}
  .pager .gap{border:0;background:none;min-width:18px;padding:0}
  .pager .dis{opacity:.4}
  .quick{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
  .qcol{background:var(--card);border:1px solid var(--card-line);border-radius:14px;padding:14px 16px}
  .qcol h3{margin:0 0 8px;font-size:15px}
  .qcol ul{margin:0;padding:0;list-style:none}
  .qcol li{padding:6px 0;border-top:1px solid var(--line);font-size:14px;line-height:1.4}
  .qcol li:first-child{border-top:0}
  .qcol li a{color:var(--ink)}
  .qcol li a:hover{color:var(--green)}
  .side{display:flex;flex-direction:column;gap:16px;min-width:0}
  .side-sticky{display:flex;flex-direction:column;gap:16px}
  .wrap.bl-wide,header.site .wrap{max-width:1240px}
  @media(min-width:1080px){.side-sticky{position:sticky;top:84px}}
  .sbox{background:var(--card);border:1px solid var(--card-line);border-radius:14px;padding:16px;font-family:${FONT_STACK_SANS}}
  .sbox h3{margin:0 0 10px;font-size:12.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);font-weight:700}
  .slist{list-style:none;margin:0;padding:0;counter-reset:s}
  .slist li{margin:0;padding:9px 0;border-top:1px solid var(--line);line-height:1.35}
  .slist li:first-child{border-top:0;padding-top:0}
  .slist a{color:var(--ink);font-weight:600;font-size:14.5px}
  .slist a:hover{color:var(--green);text-decoration:none}
  .slist small{display:block;color:var(--muted);font-size:12px;margin-top:3px}
  .slist.num li{position:relative;padding-left:30px}
  .slist.num li::before{counter-increment:s;content:counter(s);position:absolute;left:0;top:9px;width:20px;height:20px;border-radius:6px;background:var(--accent-bg);color:var(--accent-fg);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .slist.num li:first-child::before{top:0}
  .scats,.stools{list-style:none;margin:0;padding:0}
  .scats li a{display:flex;justify-content:space-between;gap:8px;padding:7px 8px;margin:0 -8px;border-radius:8px;color:var(--ink);font-weight:600;font-size:14.5px}
  .scats li a b{color:var(--muted);font-weight:600;font-size:13px}
  .scats li a:hover,.scats li a.on{background:var(--accent-bg);color:var(--accent-fg);text-decoration:none}
  .stools li{padding:6px 0;font-size:14.5px;line-height:1.35}
  .stools li a{color:var(--ink);font-weight:600}
  .stools li a::before{content:"→ ";color:var(--green)}
  .stools li a:hover{color:var(--green);text-decoration:none}
  .sbox .more{display:inline-block;margin-top:8px;font-weight:700;font-size:14px}
  .sbox.scta{background:linear-gradient(135deg,var(--green),#0a6e46);border:0}
  .sbox.scta h3{color:#A7F3D0}
  .sbox.scta .scta-h{color:#fff;font-weight:700;font-size:17px;line-height:1.3;margin:0 0 6px}
  .sbox.scta p{color:#DCFCE7;font-size:14px;line-height:1.5;margin:0 0 12px}
  .sbox.scta .btn{background:#fff;color:var(--green-d);width:100%;justify-content:center}
  .post-layout{max-width:1120px;margin:0 auto;padding:0 20px;display:grid;grid-template-columns:minmax(0,1fr);gap:28px}
  @media(min-width:1080px){.post-layout{grid-template-columns:minmax(0,740px) 300px;justify-content:center;gap:40px}}
  .post-main{min-width:0;max-width:760px;width:100%;margin:0 auto}
  .post-layout .side{padding-top:22px}
  @media(max-width:1079px){.post-layout .side{padding-top:0;padding-bottom:10px}}
  .post-layout article{max-width:none;margin:0;padding:12px 0 24px}
  .post-layout article > .cat{margin-top:6px}
  .post-layout .related{max-width:none;padding:0 0 10px}
  article h2[id]{scroll-margin-top:84px}
  .toc ol{margin:0;padding-left:18px}
  .toc li{font-family:${FONT_STACK_SANS};font-size:14px;margin:0 0 7px;line-height:1.4}
  .toc a{color:var(--ink)}
  .toc a:hover,.toc a.on{color:var(--green);font-weight:700;text-decoration:none}
  .toc-d{max-height:calc(100vh - 300px);overflow:auto}
  details.toc-m{margin:0 0 22px}
  details.toc-m summary{cursor:pointer;font-weight:700;font-size:15px;color:var(--ink);list-style-position:inside}
  details.toc-m[open] summary{margin-bottom:10px}
  @media(min-width:1080px){details.toc-m{display:none}}
  @media(max-width:1079px){.toc-d{display:none}}
  .pn{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:30px 0 0}
  .pn a{display:block;border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);font:600 14.5px/1.35 ${FONT_STACK_SANS};background:var(--card)}
  .pn a:hover{border-color:var(--green);text-decoration:none}
  .pn a small{display:block;color:var(--green);font-weight:700;font-size:12.5px;margin-bottom:4px}
  .pn .next{text-align:right}
  @media(max-width:560px){.pn{grid-template-columns:1fr}.pn .next{text-align:left}}
  .progress{position:fixed;top:0;left:0;height:3px;width:0;background:linear-gradient(90deg,#22D892,var(--green));z-index:60;transition:width .1s linear}
  .rel-card.t{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;align-items:center;padding:10px;font-size:14.5px}
  .rel-card.t img{width:84px;height:56px;object-fit:cover;border-radius:8px;display:block}
  .rel-card.t .rt{display:block;margin:0;color:var(--ink);font-weight:700;font-size:14.5px}
  @media(max-width:640px){
    article p,article li{font-size:16.5px;line-height:1.75}
    .lead{font-size:18px}
    article table.cmp,article table.seq{display:block;overflow-x:auto;-webkit-overflow-scrolling:touch}
    .tbl-scroll table.cmp,.seq-wrap .seq{display:table}
    .cta-inline{padding:16px}
    .cta-inline .btn{width:100%;justify-content:center}
    .callout,.answer{padding:12px 14px}
    .cards{grid-template-columns:1fr}
    .card{display:grid;grid-template-columns:104px minmax(0,1fr);align-items:center;gap:0;padding:10px}
    .card img{width:104px;height:72px;aspect-ratio:auto;border-radius:8px}
    .card .cb{padding:0 0 0 12px;gap:4px}
    .card .cat{font-size:10.5px;padding:2px 6px}
    .card .meta{padding-top:0}
    .feat-main .fm-body{padding:12px 14px 14px}
    .card h3{font-size:15px}
    .card p{display:none}
  }
  article img,article svg,article video,article iframe{max-width:100%}
  article pre{overflow-x:auto}
</style>`;

/**
 * What the reader came for, by the post's cluster (21 Nov 2026). Most visitors from Google land on getting-paid posts
 * (reminder templates, advance terms, overdue invoices): people chasing money, who were offered client-finding. They
 * now get the part of DealInSec that answers their problem (invoices, who hasn't paid, a drafted reminder: free on
 * every plan), and their signup carries that intent into onboarding (`intent=get_paid`, client/src/lib/first-goal.ts).
 */
type CtaIntent = "clients" | "paid" | "paperwork";
const intentFor = (c: Cluster | undefined): CtaIntent => (c === "getting-paid" ? "paid" : c === "client-workflow" || c === "protection" ? "paperwork" : "clients");
const SIGNUP_FOR: Record<CtaIntent, string> = {
  clients: SIGNUP,
  paid: "/auth?mode=signup&ref=blog_paid&intent=get_paid",
  paperwork: "/auth?mode=signup&ref=blog_paperwork&intent=get_paid",
};
const BAND_FOR: Record<CtaIntent, { h: string; p: string; btn: string } | null> = {
  clients: null,
  paid: {
    h: "Know who owes you, without the spreadsheet",
    p: "Raise the invoice, see at a glance who hasn't paid and how late, and get the reminder drafted for you to send yourself. Invoices, quotations and agreements are free on every plan, with no monthly cap. And when you want new clients, Client Radar finds them.",
    btn: "Start free: track your invoices →",
  },
  paperwork: {
    h: "Quote, agree and invoice from one deal",
    p: "Turn each deal into a quotation, an agreement your client signs online and invoices that always match. Free on every plan, with no monthly cap. And when you want new clients, Client Radar finds them.",
    btn: "Start free: make your first quotation →",
  },
};

function header(intent: CtaIntent = "clients"): string {
  return `<header class="site"><div class="wrap">
    <a class="brand" href="/" aria-label="DealInSec home">${LOGO_SVG}<span class="brand-text">Deal<span class="brand-accent">InSec</span></span></a>
    <nav class="nav">
      <a href="/blog" class="active">Blog</a>
      <a href="/">Product</a>
      ${CLIENT_FINDER_HIDDEN ? `<a href="/#how">How it works</a>` : `<a href="/ai-coworkers">AI Helpers</a>`}
      <a href="/tools">Free Tools</a>
      <a href="mailto:support@dealinsec.com">Contact</a>
    </nav>
    <a class="btn" href="${CLIENT_FINDER_HIDDEN ? SIGNUP : SIGNUP_FOR[intent]}" data-cta>${CLIENT_FINDER_HIDDEN ? "Start free →" : "Get started free →"}</a>
  </div>
  <nav class="mnav" aria-label="Site"><a href="/blog" class="active">Blog</a><a href="/">Product</a><a href="/tools">Free Tools</a>${CLIENT_FINDER_HIDDEN ? `<a href="/#how">How it works</a>` : `<a href="/ai-coworkers">AI Helpers</a>`}<a href="/about">About</a></nav>
  </header>`;
}

function footer(): string {
  return `<footer class="site"><div class="wrap">
    <div class="links">
      <a href="/blog">Blog</a>
      <a href="/tools">Free Tools</a>
      <a href="/tools/quotation-maker">Quotation Maker</a>
      <a href="/tools/gst-invoice-generator">GST Invoice Generator</a>
      <a href="/">Product</a>
      <a href="/about">About</a>
      <a href="/terms">Terms</a>
      <a href="/privacy">Privacy</a>
      <a href="/refund">Refund</a>
      ${COOKIE_FOOTER_LINKS}
    </div>
    ${consentBanner()}
    <div class="muted">© 2026 ${CLIENT_FINDER_HIDDEN ? PUBLIC_FOOTER_LINE : "DealInSec — Client Radar, two AI helpers, leads, quotations, agreements signed online and invoices for freelancers, consultants and small agencies."} Articles are general information, not legal or tax advice.</div>
  </div></footer>`;
}

/** Bottom-of-page conversion band — every blog page funnels into the app. */
function ctaBand(intent: CtaIntent = "clients"): string {
  // One box on every post while the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN).
  if (CLIENT_FINDER_HIDDEN) return `<div class="cta-band"><div class="wrap">
    <h2>${esc(PUBLIC_CTA.title)}</h2>
    <p>${esc(PUBLIC_CTA.text)}</p>
    <a class="btn" href="${SIGNUP}" data-cta>${esc(PUBLIC_CTA.button)}</a>
    <span class="sub-note">Free · No card needed · Money comes straight to you</span>
  </div></div>`;
  const b = BAND_FOR[intent];
  if (b) return `<div class="cta-band"><div class="wrap">
    <h2>${esc(b.h)}</h2>
    <p>${esc(b.p)}</p>
    <a class="btn" href="${SIGNUP_FOR[intent]}" data-cta>${esc(b.btn)}</a>
    <span class="sub-note">No card required · Free plan in every country</span>
  </div></div>`;
  return `<div class="cta-band"><div class="wrap">
    <h2>${TAGLINE}</h2>
    <p>DealInSec helps freelancers and small agencies find clients with Client Radar, get help from two AI helpers (Nibo and Mika), and turn each won deal into a quotation, an agreement signed online and invoices that always agree with each other — and shows who hasn't paid.</p>
    <a class="btn" href="${SIGNUP}" data-cta>Get started free →</a>
    <span class="sub-note">No card required · Free plan in every country</span>
  </div></div>`;
}

function shell(o: {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: object[];
  bodyHtml: string;
  ogType?: string;
  ogImage?: HeroImage;
  /** What the reader came for (a post's cluster); the index and other pages keep the general offer. */
  intent?: CtaIntent;
  /** A page kept out of search (its links still count). */
  noindex?: boolean;
}): string {
  const canonical = SITE_ORIGIN + o.canonicalPath;
  const ld = o.jsonLd
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`)
    .join("\n");
  // A post's own picture, or the site's social card for the index and any page without one.
  const ogImg = ogImageTags(o.ogImage ?? DEFAULT_OG_IMAGE);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}" />
<link rel="canonical" href="${canonical}" />
<meta name="robots" content="${o.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}" />
<meta property="og:type" content="${o.ogType || "website"}" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.description)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:site_name" content="DealInSec" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(o.title)}" />
<meta name="twitter:description" content="${esc(o.description)}" />
${ogImg}
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon.ico" sizes="any" />
${FONT_HEAD}
${gaSnippet()}
${THEME_BOOT}
${STYLES}
${ld}
</head>
<body>
${header(o.intent)}
${o.bodyHtml}
${ctaBand(o.intent)}
${footer()}
${o.bodyHtml.includes('class="tpl"') ? COPY_SCRIPT : ""}
</body>
</html>`;
}

/* ── Shared fragments ──────────────────────────────────────────────────── */

const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** A real screen of the app (client/public/blog/<name>.webp, example data only), with a one-line caption. */
function shot(name: string, alt: string, w: number, h: number, caption?: string): string {
  const cap = caption ? `<figcaption>${esc(caption)}</figcaption>` : "";
  return `<figure class="shot"><img src="/blog/${name}.webp" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" />${cap}</figure>`;
}

function ctaInline(heading: string, sub: string, href: string, label: string): string {
  // Every in-article box points at the one link while it is the product (shared/flags.ts CLIENT_FINDER_HIDDEN):
  // the older boxes promote client finding, which is no longer offered.
  if (CLIENT_FINDER_HIDDEN) return `<div class="cta-inline"><div><b>${esc(PUBLIC_CTA.title)}</b><p>${esc(PUBLIC_CTA.text)}</p></div><a class="btn" href="${esc(SIGNUP)}" data-cta>${esc(PUBLIC_CTA.button)}</a></div>`;
  return `<div class="cta-inline"><div><b>${esc(heading)}</b><p>${esc(sub)}</p></div><a class="btn" href="${esc(href)}" data-cta>${esc(label)}</a></div>`;
}

/**
 * A copy-ready template block. `body` is plain text (escaped here); start it
 * with "Subject: …" so one click copies subject and message together.
 * Placeholders are written {Like this} so they are unmistakably fill-ins.
 * Pages containing a .tpl automatically get COPY_SCRIPT (see shell()).
 */
export function tpl(n: number, title: string, body: string, when?: string): string {
  const whenHtml = when ? `<p class="tpl-when">${esc(when)}</p>` : "";
  return `${whenHtml}<div class="tpl"><div class="tpl-head"><b>Template ${n} — ${esc(title)}</b><button class="copy" type="button" aria-label="Copy template ${n}">Copy</button></div><pre class="tpl-body">${esc(body)}</pre></div>`;
}

/** One delegated handler for every .tpl on the page. navigator.clipboard where
 *  the context allows it, otherwise select-and-execCommand; if both fail the
 *  text is left selected and the button says so ("Press Ctrl/Cmd+C"), rather
 *  than silently doing nothing. */
export const COPY_SCRIPT = `<script>(function(){document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button.copy');if(!b)return;var pre=b.closest('.tpl').querySelector('.tpl-body'),t=pre.innerText;function ok(){b.textContent='Copied \u2713';b.classList.add('done');setTimeout(function(){b.textContent='Copy';b.classList.remove('done')},1600)}function hint(){b.textContent='Press Ctrl/Cmd+C';setTimeout(function(){b.textContent='Copy'},2600)}function fb(){var r=document.createRange();r.selectNodeContents(pre);var s=getSelection();s.removeAllRanges();s.addRange(r);var d=false;try{d=document.execCommand('copy')}catch(x){}if(d)ok();else hint()}if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,fb);else fb()})})();</script>`;

/** The rendered sample quotation used by the format + how-to posts. */
const SAMPLE_QUOTE = `<div class="sample-doc" role="img" aria-label="Sample quotation for a freelance website project">
  <div class="sd-top">
    <div>
      <div class="sd-biz">Aarav Mehta — Freelance Web Developer</div>
      <div class="sd-mut">GSTIN: 19AAAPM1234C1ZX</div>
      <div class="sd-mut">Hill Cart Road, Siliguri, West Bengal 734001</div>
    </div>
    <div style="text-align:right">
      <div class="sd-kicker">QUOTATION</div>
      <div># QUO-2026-014</div>
      <div class="sd-mut">Date: 13 Aug 2026</div>
      <div class="sd-mut">Valid until: 12 Sep 2026</div>
    </div>
  </div>
  <div class="sd-bill">
    <div class="sd-mut" style="text-transform:uppercase;letter-spacing:.05em;font-size:11px">Quotation for</div>
    <div style="font-weight:700">Nimbus Learning Pvt Ltd</div>
    <div class="sd-mut">Sevoke Road, Siliguri, West Bengal 734001</div>
  </div>
  <table>
    <thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>
    <tbody>
      <tr><td>Website design — wireframes &amp; final UI (6 pages)</td><td class="r">6</td><td class="r">₹7,500</td><td class="r">₹45,000</td></tr>
      <tr><td>Frontend development &amp; CMS setup</td><td class="r">1</td><td class="r">₹70,000</td><td class="r">₹70,000</td></tr>
      <tr><td>Content upload, basic SEO &amp; launch support</td><td class="r">1</td><td class="r">₹20,000</td><td class="r">₹20,000</td></tr>
    </tbody>
    <tfoot>
      <tr><td colspan="3" class="sd-mut">Subtotal</td><td class="r">₹1,35,000</td></tr>
      <tr><td colspan="3" class="sd-mut">CGST (9%)</td><td class="r">₹12,150</td></tr>
      <tr><td colspan="3" class="sd-mut">SGST (9%)</td><td class="r">₹12,150</td></tr>
      <tr class="sd-total"><td colspan="3">Total</td><td class="r">₹1,59,300</td></tr>
    </tfoot>
  </table>
  <div style="margin-top:8px;font-size:12.5px"><b>Amount in words:</b> One Lakh Fifty-Nine Thousand Three Hundred Rupees Only</div>
  <div style="margin-top:12px">
    <div class="sd-mut" style="text-transform:uppercase;letter-spacing:.05em;font-size:11px;margin-bottom:3px">Terms &amp; conditions</div>
    <ol>
      <li>This quotation is valid for 30 days from the date of issue.</li>
      <li>50% advance payment is required to confirm the project.</li>
      <li>The remaining 50% is due within 7 days of final delivery.</li>
      <li>Prices are exclusive of any work not listed above.</li>
    </ol>
  </div>
</div>
<p class="sample-cap">A sample freelance quotation. You can recreate this exact layout with the <a href="/tools/quotation-maker">free quotation maker</a> — no sign-up needed.</p>`;

/* ── Posts ─────────────────────────────────────────────────────────────── */

const GTA_KEPT_IN_SEARCH = new Set(["gta-6-delays-lesson-in-shipping-quality", "gta-6-price-lesson-in-value-pricing"]);

/** Every post, including the ones kept out of search (their pages still answer). */
export const ALL_POSTS: BlogPost[] = [
  /* ── 1. Quotation format ─────────────────────────────────────────────── */
  {
    slug: "quotation-format",
    cluster: "client-workflow",
    region: "IN",
    related: ["quotation-acceptance-letter-format", "50-percent-advance-payment-terms", "quotation-vs-proposal", "how-to-make-a-quotation-online"],
    title: "Quotation Format: What to Include, With a Free Sample (India)",
    metaTitle: "Quotation Format (India): What to Include + Sample",
    description:
      "The quotation format Indian freelancers use: the 9 fields every quote needs, a filled-in sample, GST treatment and free templates to download as PDF.",
    date: "2026-08-13",
    readMins: 7,
    excerpt:
      "The 9 fields every quotation needs, a filled-in sample you can copy, and how GST fits in — the complete quote format for Indian freelancers.",
    hero: {
      src: "/blog/quotation-format-review.webp",
      alt: "Two people reviewing a printed quotation at a desk with laptops",
      w: 1600,
      h: 1068,
    },
    faq: [
      {
        q: "What is the standard quotation format?",
        a: "A standard quotation shows the seller's business details, a quotation number and date, a validity date, the client's details, an itemised table of work with quantities and rates, taxes such as GST if applicable, the total with the amount in words, terms and conditions, and a signature. The same format works for a quote, an estimate or a proposal cover.",
      },
      {
        q: "Is a quotation format different from an invoice format?",
        a: "Yes. A quotation is an offer sent before the work begins — it proposes a price and terms. An invoice is a bill sent to collect payment for work delivered, and a GST tax invoice has mandatory fields under GST rules. Never send an invoice where a quotation is expected: it looks like a demand for payment.",
      },
      {
        q: "Is a quotation a binding contract in India?",
        a: "Generally, a quotation is an offer, not a contract. A binding agreement is normally formed when the client accepts the offer — which is why quotations carry a validity date and clear terms, and why important projects should move from an accepted quotation to a written, signed agreement. This is general information, not legal advice.",
      },
      {
        q: "Should a quotation include GST?",
        a: "If you are GST-registered, show GST as a separate line so the client sees the final payable amount — most services attract 18%. If you are not registered, do not add GST; you may note 'GST not applicable'. A quotation itself creates no tax liability — tax applies on the invoice you raise later.",
      },
      {
        q: "What is the difference between a quote format and a quotation format?",
        a: "Nothing — 'quote' is simply the shorter word for 'quotation'. Both refer to the same document and use the same format.",
      },
    ],
    body: `
<p class="lead">Your quotation is usually the first document a client sees from you. A clean, complete quotation format signals that you run a professional operation — a messy one invites bargaining and doubt. Here is the exact format Indian freelancers use, field by field, with a filled-in sample you can copy.</p>

<div class="answer"><p><b>Quick answer:</b> a quotation format has 9 parts — your business details, a quotation number, the date, a validity date, the client's details, an itemised work table, GST (if you're registered), the total with amount in words, and your terms &amp; conditions. Scroll down for a sample, or <a href="/tools/quotation-maker">build one free in your browser</a>.</p></div>

<h2>A sample quotation format</h2>
<p>Before the theory, here is what a complete service quotation looks like:</p>
${SAMPLE_QUOTE}

<h2>The 9 fields every quotation format needs</h2>
<ol>
  <li><b>Your business details.</b> Business name, address, phone and email — and your GSTIN if you are registered. This is your letterhead; a logo helps but isn't required.</li>
  <li><b>Quotation number.</b> A simple running series like QUO-2026-014. Numbering makes follow-ups unambiguous ("regarding quotation 014") and looks organised. Don't restart from 001 for every client.</li>
  <li><b>Date of issue.</b> The day you send it — the validity clock starts here.</li>
  <li><b>Validity date.</b> "Valid until 12 Sep 2026" or "valid for 30 days". Without it, a client can accept your January price in December after your costs have risen. This is the single most-skipped field and the one that costs real money.</li>
  <li><b>Client details.</b> The client's legal name and address. If the client is a company, quote to the company, not to the individual you spoke with.</li>
  <li><b>Itemised work table.</b> One row per deliverable: description, quantity, rate, amount. Break the work down — a single row saying "Design work — ₹1,35,000" invites a discount conversation; three specific rows justify the price.</li>
  <li><b>Taxes.</b> If GST-registered, show GST separately (CGST + SGST within your state, IGST across states — most services are 18%). If not registered, leave tax out entirely.</li>
  <li><b>Total and amount in words.</b> The grand total, prominent, with the amount written in words ("One Lakh Fifty-Nine Thousand Three Hundred Rupees Only") — the traditional guard against altered figures.</li>
  <li><b>Terms &amp; conditions.</b> Validity, advance percentage, balance-payment timeline, what's excluded, and how many revisions are included. These terms carry forward into your agreement and invoice, so make sure they don't contradict each other.</li>
</ol>

${ctaInline("Skip the formatting — use the free maker", "Line items, GST, terms and amount-in-words handled for you. Download as PDF, no sign-up.", "/tools/quotation-maker", "Make a quotation →")}

<h2>Quotation format with GST vs without GST</h2>
<p>The same format handles both cases — only the tax block changes:</p>
<div class="tbl-scroll"><table class="cmp">
  <tr><th></th><th>GST-registered business</th><th>Not registered</th></tr>
  <tr><td><b>GSTIN on the quotation</b></td><td>Yes, in the header</td><td>No</td></tr>
  <tr><td><b>Tax lines</b></td><td>CGST + SGST (same state) or IGST (different state), shown separately below the subtotal</td><td>None — optionally note "GST not applicable"</td></tr>
  <tr><td><b>Rate for most services</b></td><td>18%</td><td>—</td></tr>
  <tr><td><b>Tax liability from the quotation</b></td><td>None — tax applies on the invoice, not the quote</td><td>None</td></tr>
</table></div>
<p>Two honest notes: a quotation is not a tax document, so nothing you put on it creates a GST liability by itself; and GST rates vary by service, so check the rate for the work you actually do rather than assuming 18%.</p>

<h2>Word, Excel or an online quotation maker?</h2>
<p>All three produce the same format — they differ in effort and error rate:</p>
<div class="tbl-scroll"><table class="cmp">
  <tr><th>Method</th><th>Good</th><th>Bad</th></tr>
  <tr><td><b>Word / Google Docs</b></td><td>Full layout control</td><td>You compute every total by hand; alignment breaks; amount-in-words is manual</td></tr>
  <tr><td><b>Excel / Sheets</b></td><td>Formulas do the math</td><td>Looks like a spreadsheet unless you invest real formatting time; GST split is easy to get wrong</td></tr>
  <tr><td><b>Online quotation maker</b></td><td>Math, GST split and amount-in-words automatic; clean PDF in minutes</td><td>Less pixel-level control than Word</td></tr>
</table></div>
<p>If you send more than a couple of quotations a month, the maker wins on time alone — and every quotation comes out in the same consistent format, which is half of looking professional. <a href="/blog/how-to-make-a-quotation-online">Here's the full step-by-step</a>.</p>

<h2>Common quotation format mistakes</h2>
<ul>
  <li><b>No validity date</b> — the client accepts months later at last year's price.</li>
  <li><b>Payment terms that contradict each other</b> — "50% advance" in one line, "full payment on delivery" in another. Whatever the client prefers is what they'll claim you meant.</li>
  <li><b>One vague line item</b> — "Website work: ₹80,000" reads as negotiable; six itemised rows read as priced.</li>
  <li><b>Calling it an invoice</b> — a quotation proposes, an invoice demands. Sending an "invoice" before any agreement feels presumptuous and can confuse the client's accounts team.</li>
  <li><b>Different numbers on different documents</b> — the quotation says ₹1,35,000 and the agreement says ₹1,30,000 after a phone-call discount nobody wrote down. Keep every document in the chain consistent.</li>
</ul>

<h2>From quotation to getting paid</h2>
<p>The format above gets you a professional quotation. What happens after acceptance matters more: the quoted scope and amount should flow into a written agreement, and the agreement into the invoice, with no retyping and no drift between documents. That chain — quote → agreement → invoice, all agreeing with each other — is exactly what <a href="/">DealInSec</a> automates for India's freelancers: a free plan with no card for deals and quotations, all free with no monthly cap; Pro (₹999/month) adds AI client research.</p>
`,
  },

  /* ── 2. How to make a quotation online ───────────────────────────────── */
  {
    slug: "how-to-make-a-quotation-online",
    cluster: "client-workflow",
    region: "IN",
    title: "How to Make a Quotation Online — Free, in Under 5 Minutes",
    metaTitle: "How to Make a Quotation Online Free (India, Steps)",
    description:
      "Make a professional quotation online free: a step-by-step guide for Indian freelancers — line items, GST, terms, instant PDF, no sign-up.",
    date: "2026-08-13",
    readMins: 6,
    excerpt:
      "The step-by-step way to make a quotation online — items, GST, terms and a PDF your client takes seriously. Free tool included, no sign-up.",
    hero: {
      src: "/blog/make-quotation-online-desk.webp",
      alt: "Laptop, coffee and a notepad on a desk — making a quotation online",
      w: 1600,
      h: 1067,
    },
    faq: [
      {
        q: "Can I make a quotation online for free?",
        a: "Yes. DealInSec's free quotation maker runs in your browser with no sign-up: add your details, line items, optional GST and terms, and download the finished quotation as a PDF. Everything stays on your device.",
      },
      {
        q: "What details do I need to make a quotation?",
        a: "Your business name and contact details (plus GSTIN if registered), the client's name and address, a description of each piece of work with quantity and rate, your payment terms, and a validity period — 15 to 30 days is typical.",
      },
      {
        q: "What file format should I send a quotation in?",
        a: "PDF. It looks identical on every device, can't be edited casually, and prints cleanly. Avoid sending editable Word or Excel files — and avoid screenshots, which look unprofessional and are hard to read.",
      },
      {
        q: "Should I make a quotation in Word or online?",
        a: "Word gives you layout control but you compute totals, tax and amount-in-words by hand — the classic source of embarrassing math errors. An online maker does the calculations automatically and produces a consistent format every time, which is faster once you send quotations regularly.",
      },
      {
        q: "How should I number my quotations?",
        a: "Use one running series that never restarts, like QUO-2026-001, 002, 003. The year in the prefix keeps the series tidy, and unique numbers make follow-up emails and revisions unambiguous.",
      },
    ],
    body: `
<p class="lead">A client says "send me a quotation" — and suddenly you're fighting Word margins at 11pm. Making a quotation online is faster and comes out cleaner: here is the complete process, using a free tool, from blank page to a PDF in your client's WhatsApp.</p>

<div class="answer"><p><b>Quick answer:</b> open a free online quotation maker, fill in your business and client details, add each piece of work as a line item with a rate, pick GST if you're registered, set the validity and payment terms, and download the PDF. The whole thing takes about five minutes: <a href="/tools/quotation-maker">start here, no sign-up</a>.</p></div>

<h2>Before you start: keep these 5 things handy</h2>
<ul>
  <li>Client's exact name and address (company name if it's a company)</li>
  <li>The work broken into 2–8 items, each with a price</li>
  <li>Your GSTIN, if registered</li>
  <li>Your payment split — e.g. 50% advance, 50% on delivery</li>
  <li>How long the price holds — 15 or 30 days is typical</li>
</ul>

<h2>Step-by-step: making the quotation online</h2>
<ol>
  <li><b>Open the quotation maker.</b> The <a href="/tools/quotation-maker">free DealInSec quotation maker</a> runs entirely in your browser — nothing you type is uploaded, and there's no account wall before the download.</li>
  <li><b>Add your business identity.</b> Name, address, GSTIN if you have one, and a logo if you want the quotation on your letterhead. This is what makes the PDF look like <i>your</i> document.</li>
  <li><b>Number and date it.</b> Use a running series (QUO-2026-014) and today's date, then set the <b>valid-until date</b>. Never skip validity — it's what stops a client accepting your old price after your costs change.</li>
  <li><b>Add the client.</b> Legal name and address. Quoting "Nimbus Learning Pvt Ltd" reads very differently from quoting "Rahul sir".</li>
  <li><b>Itemise the work.</b> One line per deliverable with quantity and rate — the tool totals each row and the subtotal live. Specific rows ("Homepage design — 3 concepts, 2 revisions — ₹18,000") justify your price; one fat row invites haggling.</li>
  <li><b>Handle GST.</b> Registered? Pick your rate — most services are 18% — and the correct split: CGST + SGST for a client in your state, IGST for another state. The tool computes it. Not registered? Choose "No GST" and the quotation stays clean.</li>
  <li><b>Set the terms.</b> Tick the standard terms that apply — validity, advance percentage, balance timeline, revision limits — and add anything project-specific. These same terms should later appear in your agreement, so keep them consistent.</li>
  <li><b>Download the PDF and send it.</b> Check the live preview, then download. Send the PDF by email with a two-line message, or straight on WhatsApp — PDF, not a screenshot.</li>
</ol>
<p>Here's the kind of document you end up with:</p>
${SAMPLE_QUOTE}

${ctaInline("Make yours now — it's free", "Line items, GST split and amount-in-words computed for you. PDF in minutes, no sign-up.", "/tools/quotation-maker", "Open the quotation maker →")}

<h2>After you hit send</h2>
<ul>
  <li><b>Follow up once, politely, before validity expires.</b> "Sharing a reminder that quotation QUO-2026-014 is valid till 12 Sep" is enough.</li>
  <li><b>If they negotiate, revise the document</b> — send QUO-2026-014-R1 with the new figure. Never leave the final price only in a phone call; the document the client accepted is the one that should match your agreement and invoice.</li>
  <li><b>On acceptance, get it in writing</b> — even a one-line email reply ("Approved, please proceed") converts your offer into something you can rely on. For serious projects, move to a signed agreement: our free <a href="/tools/service-agreement-template">service agreement template</a> is the next step, and inside <a href="/">DealInSec</a> the accepted quotation becomes an e-signable agreement and then an invoice with the same figures carried through automatically.</li>
</ul>

<h2>Mistakes that make online quotations look amateur</h2>
<ul>
  <li><b>Screenshot instead of PDF</b> — blurry, unprintable, and it signals improvisation.</li>
  <li><b>Math errors</b> — a subtotal that doesn't match the rows is the fastest way to lose trust. (This is the strongest argument for making the quotation online rather than in Word.)</li>
  <li><b>Missing validity or payment terms</b> — the two fields clients exploit, deliberately or not.</li>
  <li><b>Quoting from a personal email with no business identity</b> — a letterhead PDF from a numbered series reads like a business; a paragraph of prices typed into chat does not.</li>
</ul>

<h2>Related reading</h2>
<p>Not sure what goes <i>into</i> the document? See the full <a href="/blog/quotation-format">quotation format guide</a> — all 9 fields with a sample. And if you've been asked for a "sample" or dummy quotation, read <a href="/blog/fake-quotation">when a sample quotation is fine and when it's fraud</a> first.</p>
`,
  },

  /* ── 3. Fake quotation (honest intent-capture) ───────────────────────── */
  {
    slug: "fake-quotation",
    cluster: "client-workflow",
    region: "IN",
    title: "\u201CFake Quotation\u201D: When a Sample Quote Is Fine — and When It's Fraud",
    metaTitle: "Fake Quotation vs Sample Quotation: What's Legal",
    description:
      "Need a fake or sample quotation? What's legal in India (samples, mock-ups, practice documents), what counts as fraud, and how to spot a fake quote.",
    date: "2026-08-13",
    readMins: 5,
    excerpt:
      "Sample quotations for practice or demos are legal. Fabricated quotations passed off as genuine are fraud. The honest guide to the difference — and how to spot a fake quote you received.",
    hero: {
      src: "/blog/fake-quotation-check.webp",
      alt: "A hand with a pen examining a printed business document",
      w: 1600,
      h: 1068,
    },
    faq: [
      {
        q: "Is making a fake quotation illegal in India?",
        a: "Creating a sample or dummy quotation for practice, teaching or demos is legal. Fabricating a quotation and presenting it as genuine — to claim reimbursement, satisfy a three-quote procurement rule, support an insurance or loan claim, or inflate a project cost — can amount to cheating and forgery offences under Indian criminal law, and will usually also violate your employment or vendor agreements. This is general information, not legal advice.",
      },
      {
        q: "Can I use a dummy quotation for a college project or portfolio?",
        a: "Yes — that's a sample, not a fake. Use clearly fictional business and client names, and label it 'SAMPLE' if there's any chance it could be mistaken for a real offer.",
      },
      {
        q: "My company needs three quotations but I only found one vendor. Can I create the other two?",
        a: "No. Writing quotations yourself in other vendors' names defeats the entire purpose of the three-quote rule and is exactly the fabrication that gets employees dismissed and prosecuted. Ask more vendors for real quotes, or tell procurement you could only source one — most policies have a documented single-vendor exception.",
      },
      {
        q: "How do I check if a quotation sent to me is genuine?",
        a: "Verify the GSTIN on the official GST portal (gst.gov.in → Search Taxpayer), call the business on a number you find independently rather than the one printed on the document, and compare the price against two other market quotes. Mismatched contact details, a GSTIN that doesn't resolve to the business name, and prices far outside market range are the classic red flags.",
      },
    ],
    body: `
<p class="lead">A lot of people search for a "fake quotation" — and most of them don't want to commit a crime. They want a sample to learn the format, a dummy document for a demo or college project, or a realistic placeholder for budgeting. All of that is legal and there are free tools for it. But a fabricated quotation passed off as genuine is fraud, and the line between the two is worth understanding precisely.</p>

<div class="answer"><p><b>Quick answer:</b> a <b>sample</b> quotation (fictional details, used for learning, demos or budgeting) is perfectly legal — <a href="/tools/quotation-maker">make one free here</a>. A <b>fake</b> quotation (a fabricated document presented as a real offer to obtain money or approval) can amount to cheating and forgery under Indian criminal law. The document is the same; the deception is the crime.</p></div>

<h2>The legitimate reasons — and what to use instead</h2>
<ul>
  <li><b>You need to learn the format.</b> See our <a href="/blog/quotation-format">quotation format guide</a> — it includes a complete filled-in sample you can copy.</li>
  <li><b>You need a dummy document</b> — for a college assignment, a software demo, a portfolio mock-up or client training. Make one with fictional names in the <a href="/tools/quotation-maker">free quotation maker</a>; if it could be mistaken for a real offer, put "SAMPLE" in the notes.</li>
  <li><b>You need a realistic price for planning.</b> If you're budgeting a project and want a placeholder number, create an estimate and label it what it is — "internal estimate for budgeting". The moment a made-up document is shown to someone as a real vendor's offer, it stops being planning.</li>
  <li><b>You're a freelancer who needs a professional quote fast.</b> That's not a fake at all — that's just a real quotation, and it takes <a href="/blog/how-to-make-a-quotation-online">five minutes online</a>.</li>
</ul>

<h2>The line you cannot cross</h2>
<p>These are the uses that turn a harmless document into an offence:</p>
<ul>
  <li><b>Reimbursement fraud</b> — submitting an invented or inflated quotation to your employer to claim expenses.</li>
  <li><b>"Cover quotes" in procurement</b> — your company requires three competing quotations, so you write two extra ones in other vendors' names. This is the most common version, it's treated as fabrication of records, and it's the kind of thing internal audits are specifically designed to catch.</li>
  <li><b>Insurance, loan or visa support</b> — fabricating a quotation to inflate a claim or manufacture proof of expenses.</li>
  <li><b>Quoting in someone else's name</b> — creating a document on another business's letterhead without their knowledge, for any purpose.</li>
</ul>
<div class="callout warn"><p><b>Why it isn't worth it:</b> presenting a fabricated document as genuine to obtain money or approval can constitute cheating and forgery offences under Indian criminal law — and even where nobody prosecutes, it's summary-dismissal territory at any employer and permanent blacklisting for a vendor. A GSTIN takes ten seconds to verify online, which is how most fake quotations are actually caught.</p></div>

<h2>How to spot a fake quotation someone sent you</h2>
<p>The more useful skill: checking a quotation you <i>received</i>. Five checks, in order of power:</p>
<ol>
  <li><b>Verify the GSTIN</b> at <b>gst.gov.in → Search Taxpayer</b>. The registered legal name and state must match the letterhead. A missing GSTIN isn't proof of fraud (small vendors may be unregistered), but a GSTIN that doesn't resolve — or resolves to a different business — is a hard stop.</li>
  <li><b>Contact the business independently.</b> Find their number or website yourself and confirm they issued the quotation. Don't rely on the phone number printed on the document — a fabricated quote carries the fabricator's number.</li>
  <li><b>Compare against the market.</b> Get one or two more quotes. A figure dramatically above market (padding a claim) or below it (bait) deserves questions.</li>
  <li><b>Look at the document's hygiene.</b> Real vendors quote from a numbered series with consistent dates, math that adds up, and terms. Round-sum single-line quotations with no number, no validity and no terms are what fabrication typically looks like.</li>
  <li><b>Ask for a revision.</b> Request one item changed. A real vendor sends a revised quotation in minutes; a fabricator has to go manufacture a new document.</li>
</ol>

${ctaInline("Need the real thing?", "Make a genuine, professional quotation in five minutes — line items, GST, terms, instant PDF. Free, no sign-up.", "/tools/quotation-maker", "Make a real quotation →")}

<h2>The honest path is also the faster one</h2>
<p>The irony of the "fake quotation" search is that a real quotation is now easier to produce than a convincing fake. A <a href="/tools/quotation-maker">free online maker</a> gives you a numbered, itemised, GST-correct PDF in minutes — and if the work turns into a project, <a href="/">DealInSec</a> carries that quotation into a written agreement and an invoice that all agree with each other. That paper trail is what protects <i>you</i> when a client disputes scope or payment; it's the opposite of a fake, and it's the reason to get the document right from the first quote.</p>
`,
  },

  /* ── 4. Pillar: what is deal management software ─────────────────────── */
  {
    slug: "what-is-deal-management-software",
    updated: "2026-09-26",
    cluster: "business",
    title: "What Is Deal Management Software? A Plain-English Guide",
    metaTitle: "What Is Deal Management Software? A Plain Guide",
    description:
      "What is deal management software? It runs a client deal after the yes: quotation, agreement, invoice and payment on one thread. How it differs from a CRM.",
    date: "2026-08-17",
    readMins: 7,
    excerpt:
      "It's not a CRM. Deal management software runs the deal after the client says yes — the documents and the money. Here's what it does and who needs it.",
    hero: {
      src: "/blog/deal-management-handshake.webp",
      alt: "Two people shaking hands on a business deal",
      w: 1600,
      h: 1068,
    },
    faq: [
      {
        q: "What is deal management software?",
        a: "Software that manages a client deal from agreed scope to collected payment: generating the quotation, converting acceptance into a signed agreement, raising invoices against that agreement, and tracking payment. Its defining feature is that all the documents in one deal stay consistent with each other.",
      },
      {
        q: "How is deal management software different from a CRM?",
        a: "A CRM manages relationships before the yes — leads, contacts, follow-ups, pipeline forecasting. Deal management software runs the deal after the yes — the documents (quotation, agreement, invoice) and the money. Most freelancers need the second before they need the first: losing a lead hurts, but delivering work without a signed scope and then chasing payment hurts more.",
      },
      {
        q: "Do freelancers need deal management software, or only companies?",
        a: "The problem is per-deal, not per-headcount. A freelancer running four client projects has four quotations, four scopes and four payments to keep straight — the same failure modes as a large firm, just smaller. Free plans (DealInSec's covers the whole deal-to-invoice flow) exist for exactly this stage.",
      },
      {
        q: "Is Excel enough for managing deals?",
        a: "Excel can list your deals; it can't keep a quotation, an agreement and an invoice consistent with each other, record acceptance, or chase payment dates on its own. Up to a couple of deals a month the manual overhead is tolerable — past that, the coordination errors start costing real money. See our honest comparison of quotation software vs Excel.",
      },
    ],
    body: `
<p class="lead">"Deal management software" sounds like enterprise jargon, so here's the plain version: it's the software that runs a client deal <i>after</i> the client says yes — the quotation, the agreement, the invoices and the payment — on one thread, so the documents never contradict each other and nothing falls through the gaps between them.</p>

<div class="answer"><p><b>Quick answer:</b> deal management software takes one deal — client, scope, value — and generates the quotation from it, turns acceptance into a signed agreement, raises invoices bounded by that agreement, and tracks payment. It's not a CRM (that's <i>before</i> the yes); it's the paperwork-and-money layer that CRMs stop at.</p></div>

<h2>The four stages every deal goes through</h2>
<ol>
  <li><b>Quotation.</b> The priced, itemised offer with terms — the document that sets every number that follows. (<a href="/blog/quotation-format">What goes into it.</a>)</li>
  <li><b>Agreement.</b> The accepted offer, in writing, with acceptance recorded — who, when, and on what terms.</li>
  <li><b>Invoicing.</b> Bills raised against the agreement — an advance and a balance, or milestones — that never exceed what was agreed.</li>
  <li><b>Payment.</b> Knowing what's overdue, what's due this week, and what's been delivered but never invoiced at all.</li>
</ol>
<p>Every freelancer already does all four. The question is only whether the four stages agree with each other — and that's precisely what breaks when the quotation is in WhatsApp, the agreement is a Word file in email, and the invoice is made fresh in some generator that never saw either.</p>

<h2>Deal management vs CRM — the line that matters</h2>
<div class="tbl-scroll"><table class="cmp">
  <tr><th></th><th>CRM (HubSpot, Zoho CRM, Pipedrive…)</th><th>Deal management (DealInSec)</th></tr>
  <tr><td><b>Phase</b></td><td>Before the yes — leads, contacts, follow-ups</td><td>After the yes — documents and money</td></tr>
  <tr><td><b>Core object</b></td><td>The relationship</td><td>The deal and its paper trail</td></tr>
  <tr><td><b>Output</b></td><td>A forecast</td><td>A quotation, a signed agreement, invoices, a payment record</td></tr>
  <tr><td><b>Fails when</b></td><td>Leads go cold unworked</td><td>Documents contradict each other; work starts unsigned; payment goes unchased</td></tr>
</table></div>
<p>Big companies run both. A freelancer who has to choose starts where the money actually leaks — and for most, that's not lost leads, it's <a href="/blog/how-to-manage-a-deal-from-quotation-to-invoice">deals that were won and then managed badly</a>.</p>

<h2>What to look for in deal management software</h2>
<ul>
  <li><b>One record, many documents</b> — the quotation, agreement and invoice generated from the same deal, not retyped three times.</li>
  <li><b>Documents that cross-reference</b> — the agreement cites the quotation it came from; the invoice cites the agreement it bills.</li>
  <li><b>Acceptance you can point to</b> — <a href="/e-signature">electronic acceptance with an audit record</a>, not a thumbs-up emoji.</li>
  <li><b>Invoice discipline</b> — consecutive numbering per financial year, and totals bounded by the agreement.</li>
  <li><b>A collectible view</b> — overdue / due this week / signed-but-not-invoiced, without opening a spreadsheet.</li>
  <li><b>Country-aware documents</b> — your currency, date format and tax field on every paper (GSTIN and PAN for India), so nothing looks borrowed from another country.</li>
  <li><b>Your identity on the documents</b> — your name, logo and PAN/GSTIN on the papers a client keeps, not the vendor's branding.</li>
</ul>

${ctaInline("See it on one real deal", "Create the deal, the quotation, the agreement your client signs online and the invoices on the free plan, with no monthly cap and no card.", SIGNUP, "Try DealInSec free →")}

<h2>Who actually needs it</h2>
<p>Freelancers — designers, developers, writers, video editors and photographers, marketers and consultants — anyone who quotes, signs and bills their own clients, so the work follows the quote → agree → deliver → bill arc. If you sell products off a shelf, you need billing/inventory software instead; if your problem is finding clients rather than papering them, you need a CRM first. DealInSec's stack covers the deal side: <a href="/quotation-software">quotation software</a>, <a href="/contract-management">contract management</a>, <a href="/invoice-management">invoice management</a> and <a href="/e-signature">e-signature</a> on one thread. To see how that differs from all-in-one tools with time tracking and accounting, read <a href="/freelance-business-management-software">what freelance business management software covers</a>; to try the first step without an account, use the free <a href="/tools/quotation-maker">quotation maker</a>.</p>
`,
  },

  /* ── 5. Quotation software vs Excel ──────────────────────────────────── */
  {
    slug: "quotation-software-vs-excel",
    cluster: "business",
    region: "IN",
    title: "Quotation Software vs Excel: An Honest Comparison",
    metaTitle: "Quotation Software vs Excel — An Honest Comparison",
    description:
      "Quotation software vs Excel: when Excel is fine, and when it costs you in math errors, lost versions, missed follow-ups and retyping into invoices.",
    date: "2026-08-17",
    readMins: 6,
    excerpt:
      "Excel can absolutely make a quotation. The honest question is what it costs after you hit send — math errors, lost versions, no follow-up, and retyping everything twice.",
    hero: {
      src: "/blog/quotation-software-vs-excel-laptop.webp",
      alt: "Laptop showing an analytics dashboard instead of a spreadsheet",
      w: 1600,
      h: 1140,
    },
    faq: [
      {
        q: "Is Excel good enough for making quotations?",
        a: "For one or two quotations a month, honestly, yes — a well-made template works. The costs appear at volume and after sending: manual totals and GST invite errors, versions multiply, nothing reminds you to follow up, and every accepted quote gets retyped into a contract and invoice. That follow-through is where Excel has no answer.",
      },
      {
        q: "What are the risks of quoting from Excel?",
        a: "The classic four: a subtotal that doesn't match the rows (broken formula, instant credibility loss), sending the wrong version after a negotiation, forgetting follow-up before validity expires, and figures drifting when the quote is retyped into the agreement and invoice. Each is rare per-quote but near-certain across a year of quoting.",
      },
      {
        q: "Is there a free alternative before buying software?",
        a: "Yes — DealInSec's free quotation maker runs in the browser with no sign-up: itemised rows, GST split, amount-in-words and a clean PDF. It replaces the Excel template with zero commitment; the paid app is for when you also want the agreement, invoice and payment tracking on the same thread.",
      },
      {
        q: "Can I import my existing Excel deal list?",
        a: "DealInSec supports CSV import for deals, so an existing Excel pipeline can be brought across rather than retyped.",
      },
    ],
    body: `
<p class="lead">Every freelancer starts by quoting from Excel or Word — and for a while it's genuinely fine. This is an honest comparison, not a scare piece: where Excel holds up, where it quietly costs you money, and what changing actually gets you.</p>

<div class="answer"><p><b>Quick answer:</b> Excel is fine at low volume if you're disciplined. It breaks on the follow-through: totals and GST are computed by hand, versions multiply during negotiation, nothing tracks follow-up or acceptance, and the accepted quote must be retyped into the agreement and invoice — which is where the numbers start disagreeing. Quotation software exists for everything after "send".</p></div>

<h2>Where Excel genuinely holds up</h2>
<ul>
  <li><b>Very low volume</b> — a quote or two a month, one person, no handoffs.</li>
  <li><b>Total layout control</b> — if your quotation is a bespoke design artifact, a document tool gives you pixel control software templates won't.</li>
  <li><b>Zero cost, zero learning</b> — you already know it.</li>
</ul>

<h2>The four ways Excel quoting costs real money</h2>
<ol>
  <li><b>The broken-formula quote.</b> A row gets inserted, the SUM range doesn't stretch, and the client receives a quotation whose total doesn't match its rows. Nothing kills trust faster than wrong arithmetic on a price document — and GST split by hand doubles the chances.</li>
  <li><b>The version shuffle.</b> Negotiation produces Quote_final, Quote_final2, Quote_FINAL_revised. Months later, the client claims the number from one file and you remember another. There is no authoritative record of which version was accepted.</li>
  <li><b>The silent expiry.</b> Excel doesn't know your quotation had a validity date, so nobody follows up before it lapses — or worse, a client "accepts" a stale price and you honour it out of awkwardness.</li>
  <li><b>The retype tax.</b> Every accepted quote is retyped into a contract, then into an invoice. Each retype is a chance for drift — and a quotation that says ₹1,35,000 while the agreement says ₹1,30,000 is a dispute waiting for a trigger. This is the deepest problem: it isn't fixable with a better template, only with <a href="/blog/what-is-deal-management-software">documents generated from one record</a>.</li>
</ol>

<h2>Quotation software vs Excel, side by side</h2>
<div class="tbl-scroll"><table class="cmp">
  <tr><th></th><th>Excel / Word template</th><th>Quotation software</th></tr>
  <tr><td><b>Totals &amp; GST</b></td><td>Manual formulas — yours to break</td><td>Computed, Indian formatting</td></tr>
  <tr><td><b>Numbering</b></td><td>Typed by hand, restarts when you forget</td><td>Automatic series</td></tr>
  <tr><td><b>Versions</b></td><td>Files multiplying in a folder</td><td>Revisions with history; the accepted one is authoritative</td></tr>
  <tr><td><b>Follow-up</b></td><td>Memory</td><td>Outstanding &amp; expiring quotes on a dashboard</td></tr>
  <tr><td><b>After acceptance</b></td><td>Retype into contract, retype into invoice</td><td>Agreement and invoice generated from the quote</td></tr>
  <tr><td><b>Cost</b></td><td>₹0</td><td>₹0 to start (free tool / free plan); ₹999/mo for Pro</td></tr>
</table></div>

${ctaInline("Replace the template first — it's free", "The free quotation maker does rows, GST and amount-in-words with no sign-up. Upgrade to the full thread only if you need it.", "/tools/quotation-maker", "Open the free maker →")}

<h2>The honest migration path</h2>
<p>Don't buy software on day one. Step 1: swap the Excel template for the <a href="/tools/quotation-maker">free quotation maker</a> — same five minutes, no math errors, no account. Step 2: when a quote turns into a real project, put that one deal into <a href="/">DealInSec</a>: the quotation is free, and the agreement and invoice carry on from it, free on every plan. If the thread saves you one retype and one awkward "which version?" conversation, you'll know whether Pro is worth it. If it doesn't — keep the free tool and lose nothing.</p>
`,
  },

  /* ── 6. Best quotation software India (buyer's guide) ────────────────── */
  {
    slug: "best-quotation-software-india",
    cluster: "business",
    region: "IN",
    title: "Best Quotation Software for Small Businesses in India: A Buyer's Guide",
    metaTitle: "Best Quotation Software for Small Businesses in India",
    description:
      "Best quotation software in India for small businesses: a 7-point checklist (GST, numbering, PDF quality), plus Zoho, Refrens, Vyapar and DealInSec.",
    date: "2026-08-17",
    readMins: 8,
    excerpt:
      "Not a fake top-10 list — a 7-point checklist for choosing quotation software in India, an honest look at the landscape, and a way to test your shortlist for free.",
    hero: {
      src: "/blog/best-quotation-software-team.webp",
      alt: "Two colleagues celebrating over paperwork and a laptop",
      w: 1600,
      h: 1067,
    },
    faq: [
      {
        q: "Which is the best quotation software for a small business in India?",
        a: "The one that fits how you work — there's no universal winner. Product-and-inventory businesses lean toward billing suites like Vyapar; freelancers wanting free invoicing often use Refrens; Zoho Invoice suits businesses already inside Zoho's ecosystem; and freelancers who need the quotation to become an agreement and then invoices on one thread are what DealInSec is built for. Test against the checklist in this guide.",
      },
      {
        q: "Is there completely free quotation software?",
        a: "Yes. DealInSec's free quotation maker needs no account at all, and the app's free plan covers deals, quotations, agreements, invoices and payment tracking with no monthly cap and no card. Several competitors also offer free tiers — check what each caps (documents, users, or features).",
      },
      {
        q: "Should quotation software handle GST?",
        a: "It should let you show GST on the quotation so the client sees the final payable amount — but remember a quotation is not a tax document; the tax event is the invoice. For GST tax invoices with CGST/SGST/IGST computed, DealInSec's free GST invoice generator handles it without a sign-up.",
      },
      {
        q: "What matters more — the quotation itself or what happens after?",
        a: "After. Most tools produce a similar-looking PDF. The differences that cost or save money are downstream: whether acceptance is recorded, whether the agreement and invoice inherit the quote's figures automatically, and whether anything reminds you to follow up and collect. Choose on the follow-through, not the template gallery.",
      },
    ],
    body: `
<p class="lead">Most "best quotation software" articles are a top-10 list of screenshots. This is a buyer's guide instead: the seven things that actually separate quotation tools for an Indian small business, an honest sketch of the landscape — including where our own product is <i>not</i> the right pick — and a way to test your shortlist in an afternoon for free.</p>

<div class="answer"><p><b>Quick answer:</b> judge quotation software on the follow-through, not the PDF. Any tool makes a decent-looking quote; the money is in what happens after — recorded acceptance, an agreement and invoice that inherit the figures, and follow-up you don't have to remember. For India's freelancers, that thread is exactly what <a href="/quotation-software">DealInSec</a> is; for inventory billing or pure accounting, other tools fit better.</p></div>

<h2>The 7-point checklist for choosing quotation software</h2>
<ol>
  <li><b>Indian documents by default.</b> ₹1,35,000-style formatting, amount in words, GST shown correctly (CGST/SGST vs IGST), PAN and GSTIN on the letterhead. If the tool was built for US invoicing, you'll fight it forever.</li>
  <li><b>Real numbering.</b> Automatic series that don't restart or duplicate — the thing clients, accountants and courts use to refer to your documents.</li>
  <li><b>A PDF you'd be proud to send.</b> Itemised table, terms, totals, clean typography — on your identity, not the vendor's branding.</li>
  <li><b>What happens after acceptance.</b> The big one. Does the accepted quote become an agreement? Does the agreement produce the invoices? Or do you retype everything into a different tool and hope the numbers stay aligned?</li>
  <li><b>Follow-up built in.</b> Outstanding quotes, expiring validity, unpaid invoices — visible without opening each document.</li>
  <li><b>Rupee-priced, small-business-sized.</b> Per-user dollar pricing gets absurd for a one-person Indian business. Look for flat plans in ₹ — DealInSec's Pro is ₹999/month.</li>
  <li><b>A free way to test.</b> A free tier or a no-card trial — you should never pay to find out a tool doesn't fit.</li>
</ol>

<h2>The landscape, honestly</h2>
<p>Four names come up constantly for Indian small businesses, and they're genuinely different tools:</p>
<div class="tbl-scroll"><table class="cmp">
  <tr><th>Tool</th><th>What it is</th><th>Natural fit</th></tr>
  <tr><td><b>Vyapar</b></td><td>GST billing &amp; accounting app with estimates/quotations alongside inventory and ledgers</td><td>Product businesses and shops that live in billing + stock</td></tr>
  <tr><td><b>Zoho Invoice</b></td><td>Invoicing product with estimates, part of the wider Zoho suite</td><td>Businesses already inside the Zoho ecosystem</td></tr>
  <tr><td><b>Refrens</b></td><td>Invoicing and quotation platform with a strong free tier, popular with freelancers</td><td>Freelancers who mainly need documents sent fast</td></tr>
  <tr><td><b>DealInSec</b></td><td>Deal management for freelancers — quotation → e-signed agreement → invoice → payment tracking on one thread</td><td>Freelancers who quote, sign and bill their own clients</td></tr>
</table></div>
<p class="muted" style="font-size:14px">Descriptions kept to what each product plainly is — evaluate current features and pricing on their own sites; they all evolve.</p>

<h2>Where DealInSec is the right pick — and where it isn't</h2>
<ul>
  <li><b>Right pick:</b> your work follows quote → agree → deliver → bill, and your pain is documents drifting apart, unsigned work starting anyway, and payments going unchased. That thread is the product. (<a href="/blog/what-is-deal-management-software">More on deal management.</a>)</li>
  <li><b>Wrong pick:</b> you sell inventory (you need stock-aware billing — the Vyapar shape), you need full double-entry accounting (that's an accounting package), or you only ever need one quote a year (use our <a href="/tools/quotation-maker">free maker</a> and pay nobody).</li>
</ul>

${ctaInline("Test it on one real deal", "Start free, no card: create the deal, its quotation, the agreement and the invoice, and judge it on your own client. All of that is free.", SIGNUP, "Start free →")}

<h2>How to run the test</h2>
<ol>
  <li>Pick one real, current deal — not a dummy.</li>
  <li>Make its quotation in each shortlisted tool. Time it, and look at the PDF a client would receive.</li>
  <li>Simulate acceptance: how does the quote become an agreement? Where does acceptance get recorded?</li>
  <li>Raise the advance invoice. Did the figures carry, or did you retype?</li>
  <li>Check the dashboard: does the tool know this deal's next action, or do you?</li>
</ol>
<p>Whichever tool needs the least retyping and remembers the most on your behalf — that's your answer, whoever makes it.</p>
`,
  },

  /* ── 7. Quotation vs proposal ────────────────────────────────────────── */
  {
    slug: "quotation-vs-proposal",
    updated: "2026-09-26",
    cluster: "client-workflow",
    title: "Quotation vs Proposal: What's the Difference, and When to Send Which",
    metaTitle: "Quotation vs Proposal — The Difference, With Examples",
    description:
      "Quotation vs proposal: what each contains, when clients expect which, how estimates fit in, and how one well-built document can do both jobs.",
    date: "2026-08-17",
    readMins: 5,
    excerpt:
      "A quotation states the price; a proposal argues the approach. In scoped service work they converge into one document — here's when to send which, and why the difference stops mattering after acceptance.",
    hero: {
      src: "/blog/quotation-vs-proposal-discussion.webp",
      alt: "Two people discussing work across laptops at a table",
      w: 1600,
      h: 1067,
    },
    faq: [
      {
        q: "What is the difference between a quotation and a proposal?",
        a: "A quotation is a priced offer: itemised work, rates, taxes, terms and validity. A proposal wraps a recommended approach around the price — context, methodology, timeline — and argues why you're the right choice. For scoped service work the two converge: a quotation with well-written deliverables and notes reads as a proposal.",
      },
      {
        q: "Which should I send — a quotation or a proposal?",
        a: "Match the client's language and the deal's uncertainty. If they asked 'send me a quote', they want the number and terms — don't bury them in a deck. If the scope itself is undecided or you're competing on approach, send a proposal whose final section IS the quotation, so acceptance is unambiguous.",
      },
      {
        q: "Where does an estimate fit in?",
        a: "An estimate is a non-final ballpark given before the scope is firm — useful for budgeting, not for acceptance. The clean sequence is estimate (rough) → quotation/proposal (firm offer with validity) → agreement (accepted terms). Label estimates clearly so nobody treats a ballpark as a commitment.",
      },
      {
        q: "Is a proposal binding once the client accepts?",
        a: "Acceptance of a clear offer is generally how a contract forms, whichever word is on the document — which is why the priced section needs precise scope, terms and validity. For meaningful projects, move acceptance into a written, signed agreement rather than relying on an email 'looks good'. This is general information, not legal advice.",
      },
    ],
    body: `
<p class="lead">Clients use the words interchangeably; tools and templates treat them as different species. The truth for a freelancer is simpler: a <b>quotation states the price</b>, a <b>proposal argues the approach</b> — and for scoped service work, the winning document is usually both at once.</p>

<div class="answer"><p><b>Quick answer:</b> quotation = itemised price + terms + validity (the offer). Proposal = the same offer wrapped in context — the problem, your approach, timeline, why you. If the client said "send a quote", lead with the number. If you're competing on approach, send the proposal — but end it with a real quotation section so there's something precise to accept.</p></div>

<h2>Quotation vs proposal, side by side</h2>
<div class="tbl-scroll"><table class="cmp">
  <tr><th></th><th>Quotation</th><th>Proposal</th></tr>
  <tr><td><b>Core job</b></td><td>State the price precisely</td><td>Sell the approach, then state the price</td></tr>
  <tr><td><b>Length</b></td><td>1–2 pages</td><td>2–10 pages</td></tr>
  <tr><td><b>Contains</b></td><td>Line items, rates, GST, total, terms, validity</td><td>Context, methodology, timeline, credentials — plus everything a quotation contains</td></tr>
  <tr><td><b>Client asked…</b></td><td>"What will it cost?"</td><td>"How would you do this — and what will it cost?"</td></tr>
  <tr><td><b>Common in</b></td><td>Design, development, writing, video — most freelance work</td><td>Consulting and competitive pitches</td></tr>
</table></div>
<p>India note: "quotation" is by far the dominant word in Indian client work — designers, developers and consultants are asked for quotations daily, proposals mostly in competitive consulting pitches. When in doubt, say quotation and nobody blinks.</p>

<h2>One document, both jobs</h2>
<p>The practical move is to stop choosing. Build your <a href="/blog/quotation-format">quotation properly</a> — itemised deliverables, notes that explain approach where it matters, terms and validity — and it functions as a compact proposal. In <a href="/proposal-management">DealInSec</a>, deliverable rows carry notes precisely so the "why this scope" narrative lives inside the priced document rather than in a separate deck the client skims once and loses. For where quotations sit in the wider freelance toolkit, see <a href="/freelance-business-management-software">freelance business management software</a>.</p>

<h2>The difference stops mattering after acceptance</h2>
<p>Whichever word was on the document, acceptance is the moment it must become precise: agreed scope, agreed amount, agreed terms, in writing. That's the real chain — offer (quotation or proposal) → <a href="/contract-management">agreement</a> → <a href="/invoice-management">invoices</a> — and it's why the document you send should be built for conversion, not just persuasion. A beautiful proposal that ends in vague pricing produces a vague agreement and a disputed invoice.</p>

${ctaInline("Send one document that does both", "Itemised scope with notes, terms, validity — then acceptance becomes an agreement and invoices on the same thread.", "/tools/quotation-maker", "Build it free →")}
`,
  },

  /* ── 8. How to manage a deal from quotation to invoice ───────────────── */
  {
    slug: "how-to-manage-a-deal-from-quotation-to-invoice",
    updated: "2026-09-26",
    cluster: "client-workflow",
    title: "How to Manage a Deal From Quotation to Invoice (Without Dropping It)",
    metaTitle: "Manage a Deal From Quotation to Invoice: Step by Step",
    description:
      "How to manage a deal from quotation to invoice: the six steps, the three points where freelance deals get dropped, and how to run it by hand or in software.",
    date: "2026-08-17",
    readMins: 7,
    excerpt:
      "Deals aren't lost at the quote — they're dropped in the gaps between documents. The six steps from quotation to collected payment, and the three drop points to guard.",
    hero: {
      src: "/blog/deal-thread-meeting.webp",
      alt: "Two people discussing a project over a laptop",
      w: 1600,
      h: 1067,
    },
    faq: [
      {
        q: "What are the stages of a client deal?",
        a: "Six, in practice: record the deal (client, scope, value); send the quotation with validity; follow up before it expires; convert acceptance into a written agreement; invoice against the agreement (advance and balance, or milestones); and track payment until closed. Most losses happen between stages, not within them.",
      },
      {
        q: "When should I send the invoice?",
        a: "The advance invoice immediately on signing — before work starts, per your agreed split (50% advance is a common default). The balance invoice on delivery, with its due date printed. Invoicing late signals that paying late is fine.",
      },
      {
        q: "How do I stop work starting before the agreement is signed?",
        a: "Make the advance the trigger: the agreement states work begins on advance receipt, and the advance invoice goes out with the signed agreement. It converts an awkward conversation into a standard process the client expects.",
      },
      {
        q: "Can I manage all this without software?",
        a: "Yes, with discipline: one folder per deal, a numbering convention, calendar reminders for validity and due dates, and a weekly review of every open deal. That system genuinely works — its weakness is that it depends on you never skipping the ritual. Software's job is making the thread automatic instead of virtuous.",
      },
    ],
    body: `
<p class="lead">Service deals are rarely lost at the quotation — they're dropped in the gaps between documents: the quote nobody followed up, the project that started on a WhatsApp "ok", the delivery that took three weeks to get invoiced. Here's the whole thread, step by step, with the drop points marked.</p>

<div class="answer"><p><b>Quick answer:</b> record the deal → quotation with validity → follow up before expiry → convert acceptance into a signed agreement → invoice the advance on signing and the balance on delivery → track payment to closed. Guard the three gaps: after sending the quote, between "yes" and signature, and after delivery.</p></div>

<h2>The six steps from quotation to invoice</h2>
<ol>
  <li><b>Record the deal first.</b> Client, scope as deliverable line items, value, dates — one record that every document will be generated from. This is the step that makes consistency possible; skip it and you'll be retyping forever.</li>
  <li><b>Send the quotation — with a validity date.</b> Itemised, numbered, terms included (<a href="/blog/quotation-format">the full format</a>). Validity is your follow-up deadline, not decoration.</li>
  <li><b>Follow up once before expiry.</b> One polite reminder citing the quotation number, a few days before validity ends. Revisions get a new version — never a phone-call discount that lives nowhere.</li>
  <li><b>⚠ Convert the yes into a signed agreement.</b> The most dropped step in freelance work: verbal approval feels like momentum, so work starts unsigned. The agreement should inherit the quotation's figures and be <a href="/e-signature">accepted electronically with a record</a> — and the advance invoice rides along with it.</li>
  <li><b>Invoice on the agreed split.</b> Advance on signing — work starts on receipt. Balance on delivery, due date printed, never exceeding the agreement's value. Consecutive numbering (INV-2627-0001…) so the series survives an audit.</li>
  <li><b>Track to closed.</b> A weekly look at three lists: overdue, due this week, and delivered-but-not-invoiced. The third list is where honest businesses quietly bleed.</li>
</ol>

<h2>The three drop points</h2>
<ul>
  <li><b>After the quote goes out.</b> No reminder exists, validity lapses, deal evaporates. Fix: follow-up is scheduled the moment the quote is sent.</li>
  <li><b>Between "yes" and signature.</b> Work starts on goodwill; scope disputes arrive later with no signed reference. Fix: advance-on-signing makes the signature the natural gate.</li>
  <li><b>After delivery.</b> The work is done, everyone relaxes, the invoice goes out late — or never. Fix: the balance invoice is prepared with the agreement, so delivery only needs a send.</li>
</ul>

${ctaInline("Run the thread automatically", "DealInSec generates each document from the deal record and shows you what needs action — quotation to collected payment.", SIGNUP, "Start free — no card →")}

<h2>Manual vs software, honestly</h2>
<p>The manual version of this system works: a folder per deal, a numbering convention, calendar reminders, a weekly review. Its cost isn't money — it's that every step depends on your discipline on a busy week, and the documents still can't check each other for drift. <a href="/blog/what-is-deal-management-software">Deal management software</a> exists to make the thread structural instead of virtuous: documents generated from one record can't disagree, and the dashboard remembers the follow-ups you'd otherwise carry in your head. Start manual — the free <a href="/tools/quotation-maker">quotation maker</a> and <a href="/tools/service-agreement-template">freelance contract template</a> need no account — and switch the day a dropped deal costs you more than a month of the software. <a href="/freelance-business-management-software">What freelance business management software covers</a> explains where a deal tool fits beside time tracking and accounting.</p>
`,
  },

  {
    slug: "msme-payment-rule-45-days-samadhaan",
    cluster: "getting-paid",
    region: "IN",
    title: "The MSME 45-Day Payment Rule and Samadhaan: How Delayed-Payment Claims Work",
    metaTitle: "MSME 45-Day Payment Rule & Samadhaan: Practical Guide",
    description: "The MSME 45-day payment rule for Indian freelancers: compound interest on late payments, and how to file on MSME Samadhaan with the right documents.",
    date: "2026-08-27",
    readMins: 7,
    excerpt: "Clients sitting on your invoices? Here's how the 45-day rule, compound interest, and MSME Samadhaan work — and the paperwork a claim stands on.",
    hero: {"src":"/blog/quotation-format-review.webp","alt":"Reviewing business documents and invoices at a desk","w":1600,"h":1068},
    faq: [
      {
            "q": "What is the MSME 45-day payment rule?",
            "a": "Under the MSMED Act 2006, buyers are generally required to pay registered MSMEs within the agreed credit period, capped at 45 days. The cap generally applies even where the agreed terms are longer. How it applies to your specific contracts is a question for your CA or lawyer."
      },
      {
            "q": "What interest applies on delayed payments to MSMEs?",
            "a": "Under the MSMED Act 2006, delayed payments to registered MSMEs generally accrue compound interest at three times the bank rate notified by the RBI. The point of the provision is to make delay expensive for the buyer. Ask a CA to compute what a specific delay adds up to in your case."
      },
      {
            "q": "What documents do I need to file on MSME Samadhaan?",
            "a": "The portal is for Udyam-registered businesses, so your Udyam registration comes first. Beyond that, a claim needs documentation: your invoices and proof of delivery or completed work. A written work order or signed agreement makes the file much stronger."
      },
      {
            "q": "Do WhatsApp deals count as contracts for a delayed-payment claim?",
            "a": "Electronic contracts are generally recognised under Section 10A of the IT Act 2000, but proving agreed scope and price from scattered chat messages is much harder than pointing to one signed document. Get even a simple e-signed scope agreement before starting work. When in doubt, ask a lawyer what evidence your situation needs."
      }
],
    body: "<p class=\"lead\">The work shipped weeks ago. The invoice went out on time. And the client has gone quiet — again. If you freelance in India, you know this script by heart: the polite follow-ups, the \"payment is in process\" replies, and the quiet stress of paying your own rent and EMIs while your money sits in someone else's account.</p>\n\n<div class=\"answer\"><p><b>Quick answer:</b> Under the MSMED Act 2006, buyers are generally required to pay registered MSMEs within the agreed credit period, capped at 45 days. Delayed payments generally accrue compound interest at three times the RBI-notified bank rate. If you are Udyam-registered, you can file a delayed-payment claim on the MSME Samadhaan portal — but the claim stands on documentation: your Udyam registration, proper invoices, and proof that the work was delivered.</p></div>\n\n<h2>What the MSME 45-day payment rule actually says</h2>\n<p>The MSMED Act 2006 generally requires buyers to pay registered MSMEs within the period agreed between you and the client — and that agreed period is capped at 45 days. The cap generally applies even if your client's standard terms say 60 or 90 days.</p>\n<p>Two things matter here. First, the word <i>registered</i>: these protections are generally tied to being a registered MSME, so Udyam registration is the entry ticket. If you haven't registered, that's the first fix, and it costs you nothing but an afternoon.</p>\n<p>Second, delay has a price. Under the same Act, delayed payments to registered MSMEs generally accrue compound interest at three times the bank rate notified by the RBI. On a pending ₹1,35,000, that meter is not a rounding error — compound interest at that rate adds up in a way that gets a buyer's accounts team's attention.</p>\n<p>How these provisions apply to your particular contracts and clients depends on facts only you have — run your situation past a CA or lawyer before you rely on them.</p>\n\n<h2>MSME Samadhaan: where delayed-payment claims go</h2>\n<p>MSME Samadhaan is the government portal where Udyam-registered businesses can file claims for delayed payments. You don't need a lawyer to open the portal, and filing itself is not the hard part.</p>\n<p>The hard part is the file. A claim needs documentation: your Udyam registration, the invoices you're claiming against, and proof of delivery or completed work. The portal can't chase money you can't document — the strength of your paperwork is, in practice, the strength of your claim.</p>\n<p>Resolution takes time and effort, and filing is no guarantee that the money arrives, so treat Samadhaan as the serious step it is — and get a CA or lawyer to look at your file before you submit it.</p>\n\n<h2>The playbook before you file</h2>\n<p>Don't jump straight to the portal. Work through this sequence first, in writing:</p>\n<ol>\n<li><b>Send a written reminder, on email.</b> Cite the invoice number, invoice date, amount, and the agreed due date. WhatsApp follow-ups get forwarded and forgotten; a dated email becomes part of your record.</li>\n<li><b>Attach a statement of account.</b> Every invoice raised, every payment received, the balance outstanding. This kills the \"we'll check and revert\" loop, because there is nothing left to check.</li>\n<li><b>Mention the Act and the portal — once, calmly.</b> One line is enough: you're a Udyam-registered MSME, dues to registered MSMEs generally attract compound interest under the MSMED Act 2006, and you'd prefer to settle this directly before considering a claim on MSME Samadhaan.</li>\n</ol>\n<p>That third step changes who reads your email. A plain follow-up reads as noise; a written notice naming the Act tends to reach the client's accounts or compliance people, who understand what an interest liability means for their books. It is no guarantee that the money arrives — but it costs you nothing except one careful email.</p>\n<p>Keep copies of everything you send. If you do end up filing, this trail goes straight into your claim.</p>\n\n<h2>Why claims fall apart on paperwork</h2>\n<p>A claim has to show three simple things: the deal existed, you billed for it, and you delivered. This is exactly where freelancers commonly struggle:</p>\n<ul>\n<li><b>No written scope or work order.</b> The deal was closed on a call, the terms live across forty WhatsApp messages, and nothing was signed. Electronic contracts are generally recognised under Section 10A of the IT Act 2000 — so even a simple e-signed document counts — but you have to actually have one. A one-page signed scope, built from a <a href=\"/tools/service-agreement-template\">service agreement template</a>, beats a hundred chat screenshots.</li>\n<li><b>Unnumbered or inconsistent invoices.</b> Invoices without serial numbers or dates, or with amounts that don't match the quote, are easy to dispute. A clean, sequential trail in a <a href=\"/tools/gst-invoice-generator\">proper GST invoice format</a> makes your claim boring to verify — which is exactly what you want.</li>\n<li><b>No proof of delivery or completion.</b> For services this is the killer. No handover email, no client sign-off, no \"approved, please raise invoice\" message. Get written acceptance for every milestone, even if it's a one-line email.</li>\n</ul>\n<p>Trying to recreate these documents after the relationship has soured is close to impossible. The client who isn't paying you is not going to sign your backdated work order.</p>\n\n<h2>Keep every deal filing-ready from day one</h2>\n<p>You don't build a Samadhaan file when payment is 60 days late. You build it without thinking, on day one, by running every deal through the same four steps:</p>\n<ol>\n<li>A <a href=\"/blog/quotation-format\">quotation that states scope, price, and payment terms</a> — not a number typed into chat.</li>\n<li>Written acceptance: an e-signed agreement, or at minimum an email approval of that quotation.</li>\n<li>A numbered invoice that traces back to the same quote.</li>\n<li>A dated record of every reminder sent and every part-payment received.</li>\n</ol>\n<p>This is the thread DealInSec is built around — quotation, e-signed agreement, invoice, and payment tracking on one deal thread, with a Protection Check that flags risky or missing terms before you send. But the habit matters more than any tool: whatever you use, keep those four documents connected, so that on the day a client goes quiet, your file already exists.</p>\n\n__CTA__\n\n<p>One last note: everything above is general information, not legal advice. Whether the MSMED Act's provisions apply to a specific buyer, contract, or invoice depends on your facts — before you cite the Act in a notice or file on MSME Samadhaan, spend an hour with your CA or a lawyer. It's the cheapest step in the entire process.</p>".replace("__CTA__", ctaInline("Keep every deal filing-ready", "Quotation, agreement and numbered invoices on one thread — the paper trail a claim needs.", SIGNUP, "Start free — no card →")),
  },

  {
    slug: "client-not-paying",
    cluster: "getting-paid",
    region: "IN",
    updated: "2026-09-26",
    related: ["overdue-invoice-email", "payment-reminder-email", "msme-payment-rule-45-days-samadhaan", "advance-payment-terms"],
    title: "Client Not Paying? The Playbook for Indian Freelancers",
    metaTitle: "Client Not Paying in India? A Practical Playbook",
    description: "A client isn't paying? A staged playbook for Indian freelancers: written demand, proof of agreement, MSME Samadhaan and legal options, plus prevention.",
    date: "2026-08-27",
    readMins: 6,
    excerpt: "The staged playbook when a client refuses to pay: one written demand, proof of agreement, escalation options, and prevention for the next project.",
    hero: {"src":"/blog/deal-thread-meeting.webp","alt":"A tense discussion about a project around a laptop","w":1600,"h":1067},
    faq: [
      {
            "q": "What should I do first when a client is not paying?",
            "a": "Send one clear written demand by email: the invoice number, the exact amount, the date the work was delivered, the original due date, and a fresh deadline (7 days is common). Keep the tone firm and boring, not angry. This single email creates the written record that every later step — from a legal notice to an MSME Samadhaan claim — is built on."
      },
      {
            "q": "Can a WhatsApp message count as proof of an agreement?",
            "a": "Generally, yes, it can help. Electronic contracts are recognised in India under Section 10A of the IT Act 2000, so a clear \"yes, go ahead\" on WhatsApp against a written quotation is commonly treated as evidence that a deal existed. A signed quotation or agreement is stronger, though. For how much weight your particular trail carries, check with a lawyer."
      },
      {
            "q": "What is MSME Samadhaan and can I use it?",
            "a": "MSME Samadhaan is a government portal where Udyam-registered businesses can file delayed-payment claims against buyers. The MSMED Act 2006 generally requires buyers to pay registered MSMEs within the agreed period, capped at 45 days, and delayed payments accrue compound interest at three times the RBI notified bank rate under that Act. You'll need documentation — your Udyam registration, invoices, and proof of delivery or work done. Talk to a CA or lawyer before filing to confirm it fits your case."
      },
      {
            "q": "How do I prevent clients from not paying in future?",
            "a": "Take a 50% advance before starting — it filters out non-payers before they cost you anything. Put the scope and revision limits in writing on a proper quotation, get an explicit written \"yes\", and send numbered invoices with clear due dates. Clients pay faster when everything about the deal looks organised and deliberate."
      }
],
    body: "<div class=\"callout tip\"><p><b>Not in India?</b> This playbook is for Indian freelancers (MSME Samadhaan, Udyam, rupee amounts). For email templates by how late the invoice is, see <a href=\"/blog/overdue-invoice-email\">Overdue Invoice Email Templates</a>; for UK clients, the <a href=\"/tools/uk-late-payment-calculator\">UK late payment calculator</a>.</p></div>\n\n<p class=\"lead\">The work is delivered. The invoice went out weeks ago. And the client who used to reply in minutes has gone quiet. Whether it's ₹15,000 or ₹1,35,000, an unpaid invoice is the most stressful moment in freelancing — because it's not just money, it's your month.</p>\n\n<div class=\"answer\"><p><b>Quick answer:</b> Send one clear written demand — email the invoice number, exact amount, original due date, and a fresh payment deadline. Line up your proof of the agreement: a signed quotation is strongest, but even a WhatsApp \"yes, go ahead\" helps. If payment still doesn't come, escalate — MSME Samadhaan if you're Udyam-registered, a legal notice through a lawyer, or the ordinary courts for smaller disputes. Then fix prevention: 50% advance, scope in writing, numbered invoices.</p></div>\n\n<h2>Step 1: Send one clear written demand — not ten angry follow-ups</h2>\n<p>When a client goes silent, the instinct is to keep pinging them on WhatsApp. Resist it. Ten scattered \"any update?\" messages are easy to ignore and create a messy record. One firm, complete email is hard to ignore and creates a clean one.</p>\n<p>Your demand email should contain:</p>\n<ul>\n<li>The invoice number and the exact amount (for example: \"Invoice [INV-001] for ₹[amount]\")</li>\n<li>The date the work was delivered</li>\n<li>The original due date, and how many days it is now overdue</li>\n<li>A new, specific deadline — 7 days is common</li>\n<li>Your payment details, so there is zero friction if they decide to pay</li>\n</ul>\n<p>Keep the tone professional and almost boring. You're not venting; you're building a record. Every escalation option later depends on being able to show that you asked clearly, in writing, and gave them a fair chance to pay. If finding that calm tone is hard when you're this angry, DealInSec drafts payment reminders in English or Hinglish — you review the wording and send it yourself.</p>\n\n<h2>Step 2: Line up your proof of the original agreement</h2>\n<p>Before you escalate anywhere, gather what shows a deal actually existed. Put it all in one folder now, while it's easy to find:</p>\n<ul>\n<li><b>Strongest:</b> a signed quotation or service agreement stating the scope and price</li>\n<li><b>Good:</b> an email where the client approved your quotation</li>\n<li><b>Still useful:</b> a WhatsApp \"yes, go ahead\" or \"approved\" replying to your quotation or price message</li>\n<li><b>Delivery proof:</b> the emails or messages where you sent files, links, or the finished work</li>\n<li>The invoice itself, and any part-payments already received</li>\n</ul>\n<p>Electronic contracts are generally recognised in India under Section 10A of the IT Act 2000, which is why even chat approvals commonly carry weight as evidence that both sides agreed. A signed document is still much stronger than a chat thread. For how solid your specific trail is, ask a lawyer — don't guess.</p>\n\n<h2>Step 3: If they still don't pay — your escalation options</h2>\n<p>The deadline in your demand email passes. Now you escalate, and the right route depends on your situation.</p>\n<ol>\n<li><b>MSME Samadhaan (if you're Udyam-registered).</b> The MSMED Act 2006 generally requires buyers to pay registered MSMEs within the agreed period, capped at 45 days. Delayed payments to registered MSMEs accrue compound interest at three times the RBI notified bank rate under that Act — which changes the maths for a buyer sitting on your invoice. The MSME Samadhaan portal lets Udyam-registered businesses file delayed-payment claims, and you'll need documentation: your Udyam registration, invoices, and proof of delivery or work done. If you're not registered yet, registering is generally worth doing for every future project.</li>\n<li><b>A legal notice through a lawyer.</b> A formal notice on a lawyer's letterhead often moves a client who has been ignoring you for months. It signals that not paying now has a cost.</li>\n<li><b>The courts, for smaller disputes.</b> For smaller amounts, the ordinary courts are generally the route. Procedures, costs, and timelines vary a lot by case and by state.</li>\n</ol>\n<p>None of this is legal advice. Before you file anything anywhere, talk to a CA or lawyer about your specific facts — the right move depends on the amount, your registration status, and what proof you hold.</p>\n\n<h2>Do the maths before you fight</h2>\n<p>This part is uncomfortable but important. Your goal is money, not victory. Before escalating, weigh the unpaid amount against the time, fees, and energy a fight will take — and against the client work you could do instead.</p>\n<p>Sometimes accepting a partial settlement now is the better business decision than chasing the full amount for a year. Sometimes the amount is large enough, and your paper trail strong enough, that escalating is clearly right. Decide your walk-away number deliberately instead of letting exhaustion decide it for you. And whatever you choose: stop doing new work for a client who hasn't paid for the old work. More effort will not fix a payment problem.</p>\n\n<h2>Prevention: make the next invoice boringly easy to pay</h2>\n<p>Almost every payment fight starts long before the invoice — in a vague scope, a verbal \"yes\", or work that began with zero money down. The fixes are simple:</p>\n<ul>\n<li><b>Take a 50% advance before starting.</b> A client who won't pay half upfront was probably never going to pay in full. This one habit filters them out before they cost you anything.</li>\n<li><b>Put the scope in writing.</b> Send a proper written quotation — a <a href=\"/tools/quotation-maker\">free quotation maker</a> takes minutes, and a clear <a href=\"/blog/quotation-format\">quotation format</a> leaves no room for \"but I thought that was included\".</li>\n<li><b>Cap revisions.</b> State it plainly: \"2 rounds of revisions included.\" Unlimited revisions are how projects — and payments — drag forever.</li>\n<li><b>Use a signed agreement for bigger projects.</b> For larger amounts, get a signature on a <a href=\"/tools/service-agreement-template\">service agreement</a>, not just a chat approval.</li>\n<li><b>Number your invoices and put a due date on every one.</b> \"Please pay soon\" is not a due date. \"Due by 15 September\" is.</li>\n</ul>\n<p>If you want a second pair of eyes, DealInSec's Protection Check flags risky or missing terms — like no advance or no revision limit — before you send a deal.</p>\n<p>You can't control every client. But you can make sure the next non-payer meets a paper trail instead of a shrug.</p>\n\n__CTA__".replace("__CTA__", ctaInline("Start the next deal with a paper trail", "Scope, e-signed agreement and numbered invoices in writing from day one — and drafted follow-ups you review and send. Free plan; Pro ₹999/month.", SIGNUP, "Start free — no card →")),
  },

  {
    slug: "payment-reminder-message-to-client",
    cluster: "getting-paid",
    region: "IN",
    updated: "2026-09-26",
    related: ["payment-reminder-email", "reminder-email-templates", "overdue-invoice-email", "client-not-paying"],
    title: "Payment Reminder Messages to Clients: 10 Templates That Work in India",
    metaTitle: "Payment Reminder Message to Client: India Templates",
    description: "Payment reminder messages to send a client: 10 copy-paste templates for Indian freelancers, from gentle nudges to final notices, in Hinglish and on WhatsApp.",
    date: "2026-08-27",
    readMins: 7,
    excerpt: "10 copy-paste payment reminder templates in escalating tone — gentle, firm, final notice — plus Hinglish and WhatsApp versions, and the rules of good chasing.",
    hero: {"src":"/blog/fake-quotation-check.webp","alt":"Writing a payment reminder by hand over documents","w":1600,"h":1068},
    faq: [
      {
            "q": "How do I politely remind a client about payment?",
            "a": "Name the invoice number, the amount, and the due date, then ask for a specific payment date. Keep it warm but direct — one clear line like \"Could you confirm when invoice [INV-001] for ₹[amount] will be processed?\" works better than a paragraph of hedging. And don't apologise for asking; it's your money, not a favour."
      },
      {
            "q": "How many payment reminders should I send before escalating?",
            "a": "A common rhythm is four: a gentle note on day 1 overdue, a follow-up around day 3–4, a firm message at day 7 asking for a specific date, and a final notice around day 14–21 that names your next steps. After that, more reminders lose power — switch to a call, pause ongoing work, or take formal steps. Keep every message in writing so you have a record."
      },
      {
            "q": "Is WhatsApp or email better for payment reminders?",
            "a": "Use whichever channel your client actually responds on — for many Indian businesses that means WhatsApp for the quick nudge and email for the formal record. The key rule is one channel at a time: send, wait a working day or two, then follow up. For a final notice, email is generally the safer choice because it timestamps your paper trail."
      },
      {
            "q": "What can I do if a client ignores every payment reminder?",
            "a": "If you are a Udyam-registered MSME, the MSMED Act 2006 generally requires buyers to pay within the agreed period, capped at 45 days, and delayed payments can accrue compound interest at three times the RBI-notified bank rate. Udyam-registered businesses can commonly file a delayed-payment claim on the MSME Samadhaan portal with documentation such as the Udyam registration, invoices, and proof of delivery or work. Before escalating formally, talk to a CA or lawyer about your specific case."
      }
],
    body: "<div class=\"callout tip\"><p><b>Sending by email, or outside India?</b> This guide is written for Indian freelancers — ₹ amounts, WhatsApp and Hinglish versions. For email-first templates that work in any country, see <a href=\"/blog/payment-reminder-email\">Payment Reminder Email Templates for Freelancers</a> and <a href=\"/blog/reminder-email-templates\">Reminder Email Templates: 15+ Polite Examples</a>.</p></div>\n\n<p class=\"lead\">You did the work, you raised the invoice, and now you're typing and deleting the same message for the fourth time — how do you ask for your own money without sounding rude or desperate? A ₹1,35,000 invoice doesn't stop being yours just because the client went quiet. Here are 10 copy-paste payment reminder messages, from gentle nudge to final notice, so chasing takes 30 seconds instead of 20 minutes of agonising.</p>\n\n<div class=\"answer\"><p><b>Quick answer:</b> A payment reminder message to a client should name the invoice number, the amount, and the due date, then ask for a specific payment date — politely, but without apologising. Start gentle on day 1 overdue, follow up around day 3, get firm at day 7, and send a final notice that states your next steps. Copy-paste templates for each stage, including Hinglish and WhatsApp versions, are below.</p></div>\n\n<h2>The rules of good chasing</h2>\n<p>Templates only work if the chasing behind them is disciplined. Six rules cover most of it:</p>\n<ul>\n<li><b>Always cite invoice number, amount, and due date.</b> \"Please clear the pending payment\" gives the client room to act confused. \"[INV-001], ₹[amount], due [due date]\" gives them nothing to hide behind.</li>\n<li><b>One channel at a time.</b> Send the reminder, wait a working day or two, then follow up. Emailing, WhatsApping, and calling within the same hour looks panicked and splits the conversation across threads.</li>\n<li><b>Never apologise for asking.</b> \"Sorry to bother you\" turns money you're owed into a favour you're requesting. Drop it from every message.</li>\n<li><b>Ask for a date, not a vibe.</b> \"Please pay as soon as possible\" gets you \"sure, soon\". \"Can you confirm payment by [date]?\" gets you a commitment you can follow up on.</li>\n<li><b>Keep the relationship door open.</b> Be firm about the money and warm towards the person. Most late payers are disorganised, not dishonest — and many will hire you again.</li>\n<li><b>Keep it in writing.</b> Calls are fine for pressure, but confirm whatever was agreed in a message afterwards. If things ever escalate, your paper trail is your case.</li>\n</ul>\n<p>One upstream fix before any template: a lot of delays start with a sloppy or incomplete invoice. If yours go out with missing GST details or unclear line items, fix that first — a free <a href=\"/tools/gst-invoice-generator\">GST invoice generator</a> gets the format and tax maths right, no signup needed.</p>\n\n<h2>Gentle reminders: due date to day 4</h2>\n<p>At this stage, assume good faith. The invoice slipped through, the accounts person was on leave, the approval is stuck. Your only job is to surface it politely and get a date.</p>\n\n<p><b>Template 1 — The courtesy heads-up</b><br><em>When to use: 1–2 days before the due date, especially with new clients or larger invoices.</em></p>\n<p>\"Hi [Name], a quick heads-up that invoice [INV-001] for ₹[amount] is due on [due date]. Payment details are on the invoice — let me know if you need anything from my side. Thanks, [Your Name]\"</p>\n\n<p><b>Template 2 — Day 1 overdue: the gentle nudge</b><br><em>When to use: the first working day after the due date, when this is the first miss.</em></p>\n<p>\"Hi [Name], hope you're doing well. Invoice [INV-001] for ₹[amount] was due on [due date] and hasn't come through yet. Could you check and confirm when it will be processed? Happy to resend the invoice if that helps. Thanks, [Your Name]\"</p>\n\n<p><b>Template 3 — Day 3–4: the follow-up</b><br><em>When to use: when the first reminder got silence or a vague \"will check\".</em></p>\n<p>\"Hi [Name], following up on invoice [INV-001] for ₹[amount], due on [due date] — it's now [X] days overdue. Could you share a payment date by end of day? If there's any issue with the invoice itself, tell me and I'll sort it out right away. Regards, [Your Name]\"</p>\n\n<h2>Firm reminders: a week overdue and beyond</h2>\n<p>From day 7, the tone changes. Still professional, still no anger — but you stop asking whether they'll pay and start asking exactly when. Note that \"as per our agreed terms\" only carries weight if you actually have written terms; more on fixing that at the end.</p>\n\n<p><b>Template 4 — Day 7: firm and specific</b><br><em>When to use: a week overdue with no committed date. This is the workhorse of payment follow-up messages.</em></p>\n<p>\"Hi [Name], invoice [INV-001] for ₹[amount] is now [X] days past its due date of [due date]. As per our agreed terms, I need this cleared by [date]. Please confirm the transfer today, or share a specific date I can count on. Regards, [Your Name]\"</p>\n\n<p><b>Template 5 — The pause-work notice</b><br><em>When to use: ongoing projects where you have leverage — and only if you're genuinely prepared to pause.</em></p>\n<p>\"Hi [Name], I want to keep [project] moving, but invoice [INV-001] for ₹[amount] has been pending since [due date]. I'll have to pause work from [date] until it's cleared. Please let me know today how you'd like to proceed. Regards, [Your Name]\"</p>\n\n<p><b>Template 6 — The part-payment offer</b><br><em>When to use: when the client admits a cash crunch and you'd rather recover in parts than fight for the whole.</em></p>\n<p>\"Hi [Name], I understand cash flow can get tight. On invoice [INV-001] for ₹[amount], due [due date], could we agree on ₹[part amount] by [date] and the balance by [date]? Please confirm in writing and I'll note it against the invoice. Regards, [Your Name]\"</p>\n\n<h2>Final notice, Hinglish, and WhatsApp versions</h2>\n<p><b>Template 7 — The final notice</b><br><em>When to use: after three or more ignored reminders — and only if you're ready to follow through on what it says.</em></p>\n<p>\"Dear [Name], despite reminders on [date] and [date], invoice [INV-001] for ₹[amount], due on [due date], remains unpaid. Please treat this as a final notice. If payment is not received by [date], I will have to stop all work, apply the late-payment terms in our agreement, and look at formal recovery options. I'd much rather settle this simply — please call me today. Regards, [Your Name]\"</p>\n\n<p><b>Template 8 — Hinglish, gentle</b><br><em>When to use: relationship clients where formal English reads as cold or distant.</em></p>\n<p>\"Hi [Name] ji, ek chhota sa reminder — invoice [INV-001], amount ₹[amount], due date [due date] thi. Payment abhi tak receive nahi hua. Please check karke bata dijiye kab tak ho jayega. Thank you!\"</p>\n\n<p><b>Template 9 — Hinglish, firm</b><br><em>When to use: when your politeness in Hinglish is being read as flexibility.</em></p>\n<p>\"[Name] ji, invoice [INV-001] ka payment — ₹[amount] — ab [X] din se pending hai. Kaam time par deliver ho gaya tha, ab payment ka pakka date chahiye. Please aaj hi confirm kar dijiye, uske baad hi agla kaam start ho payega.\"</p>\n\n<p><b>Template 10 — WhatsApp-style short</b><br><em>When to use: a quick outstanding-payment reminder on WhatsApp, where long messages get skimmed. If it's ignored, follow with a call.</em></p>\n<p>\"Hi [Name], quick reminder: invoice [INV-001] for ₹[amount] was due on [due date]. Can you confirm the payment date? Thanks!\"</p>\n\n<p>If you'd rather not draft these yourself at 11 pm: DealInSec can draft payment reminders in English or Hinglish, tied to the invoice on your deal thread — you review the message and send it yourself. And if you're a one-person business doing all the chasing solo, see <a href=\"/freelancer-invoice-software\">invoice software for freelancers</a>.</p>\n\n__CTA__\n\n<h2>When reminders stop working</h2>\n<p>If even the final notice sinks without a reply, your wording is no longer the problem. A few options generally available to Indian freelancers:</p>\n<ul>\n<li><b>Stop the bleeding.</b> Pause ongoing work and hold future deliverables. Don't extend fresh credit to someone who hasn't paid for the last lot.</li>\n<li><b>Use MSME protections if you're registered.</b> The MSMED Act 2006 generally requires buyers to pay registered MSMEs within the agreed period, capped at 45 days, and delayed payments can accrue compound interest at three times the RBI-notified bank rate. Udyam-registered businesses can commonly file a delayed-payment claim on the MSME Samadhaan portal — you'll need documentation such as your Udyam registration, the invoices, and proof of delivery or work. This is exactly where the paper trail from rule six earns its keep.</li>\n<li><b>Send a formal demand.</b> A demand letter from a lawyer often moves clients who ignored ten polite messages.</li>\n</ul>\n<p>Every situation is different — before you escalate formally, talk to a CA or lawyer about your specific case.</p>\n<p>And for the next client: most payment fights are lost at the start, not the end. Agree payment terms in writing before the work begins — a <a href=\"/tools/service-agreement-template\">service agreement template</a> with clear due dates and late-payment terms makes every reminder above easier to send, because you're no longer asking for a favour. You're quoting a document you both signed.</p>".replace("__CTA__", ctaInline("Let the Copilot draft the reminder", "English or Hinglish, with the real invoice number — you review and press send.", SIGNUP, "Try it free →")),
  },

  {
    slug: "advance-payment-terms",
    cluster: "getting-paid",
    region: "IN",
    related: ["advance-payment-request-message", "50-percent-advance-payment-terms", "payment-reminder-email", "client-not-paying"],
    title: "Advance Payment Terms: How to Ask for Advance Without Losing the Deal",
    metaTitle: "Advance Payment Terms: How to Ask for 50% Advance",
    description: "How to set advance payment terms as an Indian freelancer: the 50/50 split, exact quotation wording, and scripts for clients who resist paying advance.",
    date: "2026-08-27",
    readMins: 6,
    excerpt: "The 50/50 split, exact wording for your quotation, and what to say when a client says \"we've never paid advance\" — without losing the deal.",
    hero: {"src":"/blog/deal-management-handshake.webp","alt":"Two people agreeing on deal terms with a handshake","w":1600,"h":1068},
    faq: [
      {
            "q": "Is 50% advance payment normal in India?",
            "a": "Yes. For freelance work — design, development, writing, video, consulting — 50% advance and 50% on delivery is the most common structure. Larger or longer projects often split further, like 40/40/20 tied to milestones. If a client acts like advance is unusual, they are negotiating, not stating a market fact."
      },
      {
            "q": "How do I ask for advance payment without sounding desperate?",
            "a": "Don't ask in conversation — state it in writing on the quotation as a standard term, like GST or delivery time. A line such as 'Work begins on receipt of 50% advance' frames it as how you operate, not a favour you are requesting. Terms printed on paper get argued with far less than terms spoken on a call."
      },
      {
            "q": "What should I do if a client refuses to pay any advance?",
            "a": "Negotiate the structure, not the existence of advance. Offer a smaller advance (25–30%) or a milestone split like 40/40/20 instead of dropping to zero. A client who will not commit any money before you commit your time is telling you how the final payment will go — treat that as a risk signal, not a challenge to overcome."
      },
      {
            "q": "Can I start work on a verbal yes from the client?",
            "a": "It's risky. Get written acceptance first — even a short WhatsApp confirmation of the amount and terms is better than nothing, and an e-signed agreement is better still. Electronic contracts are generally recognised in India under Section 10A of the IT Act 2000, but for anything high-value or already in dispute, talk to a lawyer about your specific situation."
      }
],
    body: "<p class=\"lead\">The client said \"looks good, start karo\" on a call. You started. Three weeks later the work is delivered, the invoice is sent — and now you're the one following up, again, for money you already earned. Almost every payment chase starts the same way: no advance, no written terms, work done on trust.</p>\n\n<div class=\"answer\"><p><b>Quick answer:</b> Ask for 50% advance before you start, in writing, on the quotation itself. One line does the job: \"Work begins on receipt of 50% advance; balance payable within 7 days of delivery.\" Serious clients pay it without drama. Clients who refuse any advance were always going to be a collection problem — better to find out before you've done the work.</p></div>\n\n<h2>Why advance matters more than your rate</h2>\n\n<p>An advance does two things at once, and neither is really about the money.</p>\n\n<p><b>It transfers risk.</b> Without an advance, you carry 100% of the project risk: your hours, your tools, the weeks you blocked for them — all spent before the client has committed a rupee. A 50% advance splits that risk roughly down the middle. On a ₹1,20,000 project, ₹60,000 upfront means that even in the worst case, you're not working the first half for free.</p>\n\n<p><b>It filters seriousness.</b> A client who pays ₹60,000 before work starts has decided. A client who says \"start now, payment ho jayega\" has decided nothing — you're just the cheapest way for them to keep their options open. The advance is the difference between a confirmed order and a conversation.</p>\n\n<p>There's a third, quieter benefit: a client who has paid an advance responds to your messages. The dynamic of the whole project changes when their money is already in.</p>\n\n<h2>The standard 50/50 — and the common variants</h2>\n\n<p>For most freelance work in India, <b>50% advance, 50% on delivery</b> is the default, and you should treat it as yours too. It's simple, clients recognise it, and it needs no explanation.</p>\n\n<p>Two variants are worth knowing:</p>\n\n<ul>\n<li><b>40/40/20 for longer projects.</b> 40% advance, 40% at a named milestone (design approval, first draft, first cut delivered), 20% on final delivery. This works well when the project runs 2–3 months and a 50% advance feels heavy for the client — you still never work more than one stage ahead of the money.</li>\n<li><b>Monthly advance for retainers.</b> Ongoing work — social media, content, site maintenance — should be billed in advance for the month, not after it. Otherwise every month you're financing your client's business with your own working capital.</li>\n</ul>\n\n<p>What all three structures share: <b>you are never owed more than one instalment at any point.</b> That's the real rule. Pick whichever split gets you there for your kind of work.</p>\n\n<h2>Exact lines to put on your quotation</h2>\n\n<p>Advance terms belong on the quotation — not in a follow-up message after the client says yes. (If your quotation doesn't have a terms section yet, see <a href=\"/blog/quotation-format\">what a proper quotation format includes</a>.) Copy and adapt these:</p>\n\n<ol>\n<li><b>The basic 50/50:</b> \"Work begins on receipt of <b>[50]% advance (₹[60,000])</b> against this quotation. The balance <b>[50]%</b> is payable within <b>[7] days</b> of delivery, against the final invoice.\"</li>\n<li><b>Milestone split:</b> \"Payment schedule: <b>[40]%</b> advance to confirm the order, <b>[40]%</b> on <b>[design approval]</b>, <b>[20]%</b> on final delivery. Each stage begins on receipt of the corresponding payment.\"</li>\n<li><b>Retainer:</b> \"Monthly fees of <b>₹[35,000]</b> are payable in advance, by the <b>[5th]</b> of each month. Work for the month is paused if payment is not received by the <b>[10th]</b>.\"</li>\n<li><b>Validity + confirmation:</b> \"This quotation is valid for <b>[15] days</b>. The order is confirmed only on receipt of the advance; dates and delivery timelines are counted from the advance date, not the date of verbal confirmation.\"</li>\n</ol>\n\n<p>That last line quietly fixes the most common fight — clients who say yes verbally in March, pay in May, and still expect the March deadline.</p>\n\n<p>You can put these terms on a clean, professional quotation in a few minutes with the free <a href=\"/tools/quotation-maker\">quotation maker</a> — no signup needed.</p>\n\n__CTA__\n\n<h2>When the client says \"we've never paid advance\"</h2>\n\n<p>You'll hear this. Sometimes it's true, usually it's an opening move. Either way, don't respond by dropping the advance — respond by restructuring it.</p>\n\n<ul>\n<li><b>Reframe what the advance is:</b> \"The advance is what confirms your slot in our schedule. Without it, I can't block those dates in my calendar for you.\" This makes it about commitment, not distrust.</li>\n<li><b>Reduce, don't remove:</b> \"I understand — for a first project together, we can do 30% to start instead of 50, with the balance on delivery.\" A smaller advance still transfers risk and still filters seriousness. Zero does neither.</li>\n<li><b>Offer milestones instead:</b> \"If 50% upfront is difficult, we can do 40/40/20 — you're never paying for work you haven't seen.\" Larger companies with approval processes often accept this readily.</li>\n<li><b>Never trade advance for a discount in the same breath.</b> \"No advance and 10% off\" is two losses stacked. Negotiate one thing at a time.</li>\n</ul>\n\n<p>And if the client won't commit <em>any</em> money before you commit your time? That's not a negotiation problem, it's information. The way a client behaves before the deal is the best preview of how they'll behave at invoice time.</p>\n\n<h2>The verbal-yes trap</h2>\n\n<p>The most expensive words in Indian freelancing are \"haan haan, start kar do.\" Work started on a verbal yes has no agreed scope, no agreed price on record, and no agreed payment terms — so when the dispute comes, it's your memory against theirs.</p>\n\n<p>Before any work starts, get three things in writing: the amount, the payment split, and what exactly is included. A WhatsApp message confirming these is far better than nothing. A signed quotation or a simple <a href=\"/tools/service-agreement-template\">service agreement</a> is better still — electronic contracts are generally recognised in India under Section 10A of the IT Act 2000, so an e-signed document isn't a lesser document. For high-value projects or anything already heading towards a dispute, have a lawyer look at your specific case.</p>\n\n<p>This is also where a second pair of eyes helps: DealInSec's Protection Check reads your deal before you send it and flags missing or risky terms — no advance clause, no payment deadline, no scope line — the exact gaps that turn into payment chases later.</p>\n\n<p>The advance is not an awkward ask. It's the line between running a business and giving interest-free loans to strangers. Put it on the quotation, hold it politely, and let it do the filtering for you.</p>\n\n<p><b>Ready-to-use wording:</b> <a href=\"/blog/advance-payment-request-message\">10 messages to ask for advance payment</a> on WhatsApp and email, <a href=\"/blog/50-percent-advance-payment-terms\">50% advance payment terms and conditions</a> for your quote and agreement, and a free <a href=\"/tools/upi-payment-link-generator\">UPI payment link and QR generator</a> to collect it.</p>".replace("__CTA__", ctaInline("Put the advance in writing today", "The free quotation maker bakes advance terms into a professional quote — no sign-up.", "/tools/quotation-maker", "Make a quotation →")),
  },
  /* ══ Getting-paid cluster — the reminder-email entry point (global) ══════ */

  {
    slug: "reminder-email-templates",
    cluster: "getting-paid",
    related: ["payment-reminder-email", "overdue-invoice-email", "payment-reminder-message-to-client", "client-not-paying"],
    title: "Reminder Email Templates: 15+ Polite Payment & Follow-Up Examples",
    metaTitle: "Reminder Email Templates: 15+ Polite Examples to Copy",
    description:
      "Reminder email templates to copy: 15+ polite examples for freelancers, from gentle nudges and follow-ups to payment and invoice reminders, with subject lines.",
    date: "2026-09-26",
    readMins: 9,
    excerpt:
      "16 copy-ready reminder emails — gentle, professional, follow-up and payment — plus subject lines, a timing guide and the mistakes that make reminders backfire.",
    hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop, notepad and coffee on a desk, ready to write a follow-up email", w: 1600, h: 1067 },
    faq: [
      {
        q: "How do I write a polite reminder email?",
        a: "Say what you are waiting for, say what you need and by when, and make the next step one easy action. Keep it to a few lines, reply in the same email thread, and assume good faith in the first message. Name specifics — the invoice number, the deliverable, the date — instead of writing 'just checking in'.",
      },
      {
        q: "How long should I wait before sending a reminder email?",
        a: "A common rhythm is two to three working days for a reply to a proposal or quote, the next working day for missing information that blocks your work, and the day before or the day after the due date for an invoice. These are habits, not rules — adjust for the client, the urgency and what your agreement says.",
      },
      {
        q: "How many reminder emails are too many?",
        a: "Three well-spaced emails is a sensible ceiling for one request: a gentle one, a firmer one with a date, and a final one that says what happens next. After that another email rarely adds anything — change channel (a call), pause the work if your agreement allows it, or close the loop politely.",
      },
      {
        q: "Is 'gentle reminder' a good phrase to use?",
        a: "It is common, but in some workplaces it reads as passive-aggressive. 'Quick follow-up', 'checking in on' or a plain subject line naming the item usually sounds friendlier and gets the same result. The template's tone matters more than the two words.",
      },
      {
        q: "Should I send a reminder email or call instead?",
        a: "Start with email: it leaves a dated record and lets the client answer when convenient. Call when the request is urgent, when two emails have gone unanswered, or when money is involved and you suspect the email is not being read. Follow a call with a short email confirming what was agreed.",
      },
    ],
    body: `<p class="lead">You need a reply, a decision, a file or a payment — and you are staring at a blank email trying not to sound pushy. This page has 16 reminder emails you can copy in one click, from a two-line nudge to a final notice, plus the timing and tone that make them work.</p>

<div class="answer"><p><b>Quick answer:</b> A good reminder email is short, specific and easy to answer. Name what you are waiting for, say what you need and by when, and reduce the reply to one action. Send the first after a fair wait (two to three working days for a reply; the day around the due date for an invoice), keep it warm, and send no more than two more before you change channel or stop. Every template below has a Copy button — replace the {Placeholders} and send.</p></div>

<h2>What a reminder email is — and when to send one</h2>
<p>A reminder email is a short follow-up that brings an unanswered request back to the top of someone's inbox. Freelancers send them constantly, because so much of the work depends on other people acting on time. The usual triggers:</p>
<ul>
<li><b>A quote or proposal</b> with no reply.</li>
<li><b>Feedback or approval</b> you need before the next stage.</li>
<li><b>Missing files, access or information</b> that is blocking your work.</li>
<li><b>An unsigned agreement</b> when you are ready to start.</li>
<li><b>An invoice</b> that is about to fall due or already has.</li>
</ul>

<h2>How to write a polite reminder in five rules</h2>
<ol>
<li><b>Say what and by when.</b> "Could you confirm the homepage design by Thursday?" beats "any update?"</li>
<li><b>One ask per email.</b> Two requests get one answer at best.</li>
<li><b>Reply in the same thread.</b> The client sees the history, and so does anyone they forward it to.</li>
<li><b>Assume good faith, then get more specific.</b> The first reminder is a nudge; only later ones need a firmer edge.</li>
<li><b>Make it easy to act.</b> Attach the invoice, link the agreement, put the deadline in the subject.</li>
</ol>

<h2>Subject lines you can use</h2>
<ul>
<li>Quick follow-up on {Topic}</li>
<li>Re: {Original subject}</li>
<li>Checking in: {Project}</li>
<li>{Project} — one decision needed by {Date}</li>
<li>Waiting on {Item} to keep {Project} on schedule</li>
<li>Feedback needed on {Deliverable} by {Date}</li>
<li>Your quotation is valid until {Date}</li>
<li>Reminder: invoice {Invoice #} due {Date}</li>
<li>Invoice {Invoice #} — payment reminder</li>
<li>Second reminder: invoice {Invoice #} is {X} days overdue</li>
<li>Final reminder: invoice {Invoice #}</li>
<li>Should I close this out?</li>
</ul>

<h2>Short and gentle reminder emails</h2>
<p>For a first follow-up, or when the relationship is warm and the stakes are low.</p>
${tpl(1, "Gentle nudge", "Subject: Quick follow-up on {Project or topic}\n\nHi {Client name},\n\nI wanted to follow up on {topic}. Could you let me know where things stand, or if there is anything you need from me to move forward?\n\nThanks so much,\n{Your name}", "When to use: a first follow-up after a few working days of silence.")}
${tpl(2, "Bring it back to the top", "Subject: Re: {Original subject}\n\nHi {Client name},\n\nBringing this back to the top of your inbox in case it got buried. A quick yes, no or \"need more time\" is all I need to plan my week.\n\nBest,\n{Your name}", "When to use: the second gentle message, when the first got no reply.")}
${tpl(3, "Two-line version", "Subject: {Topic} — quick check-in\n\nHi {Client name}, any update on {topic}? Happy to jump on a five-minute call if that is easier.\n\n{Your name}", "When to use: mobile-friendly, for clients who reply quickly to short messages.")}

<h2>Professional and formal reminder emails</h2>
<p>When you are writing to a larger company, a new client, or anyone who expects a more formal register.</p>
${tpl(4, "Formal reminder with a deadline", "Subject: Reminder: {Item} — response requested by {Date}\n\nDear {Client name},\n\nThis is a reminder that {item} is awaiting your response. To keep to the agreed schedule, I would appreciate your reply by {Date}.\n\nPlease let me know if anything is unclear or if you would like to discuss it.\n\nKind regards,\n{Your name}", "When to use: approvals, sign-offs and decisions tied to a schedule.")}
${tpl(5, "Quote validity reminder", "Subject: Your quotation {Quote number} is valid until {Date}\n\nHi {Client name},\n\nA reminder that quotation {Quote number} for {Project} ({Amount}) is valid until {Date}. If you would like to go ahead, reply to confirm and I will send the agreement so we can lock in the start date. If the scope or budget has changed, tell me and I will revise it.\n\nBest,\n{Your name}", "When to use: a quote that has gone quiet — the deadline gives the client a reason to answer.")}

<h2>Follow-up emails after no response</h2>
<p>When a gentle reminder has not worked, do not repeat it word for word — change something.</p>
${tpl(6, "Second follow-up with a clear ask", "Subject: Following up: {Topic}\n\nHi {Client name},\n\nI have not heard back on {topic}, so I want to make it easy: all I need is {the decision or item} by {Date}. If timing has changed on your side, just say so and we will adjust.\n\nThanks,\n{Your name}", "When to use: the second or third message — it narrows the ask to one thing.")}
${tpl(7, "Closing the loop", "Subject: Should I close this out?\n\nHi {Client name},\n\nI have reached out a few times about {topic} without a reply, so I will assume the timing is not right and pause on my side. If that changes, reply here and I will pick it back up — my availability for {slot or dates} stays open until {Date}.\n\nAll the best,\n{Your name}", "When to use: the last message in a sequence. It is polite, final and often gets the reply the earlier ones did not.")}

<h2>Payment and invoice reminder emails</h2>
<p>These five cover an invoice from just before the due date to a final notice. For a deeper guide see <a href="/blog/payment-reminder-email">payment reminder emails for freelancers</a> and <a href="/blog/overdue-invoice-email">overdue invoice emails</a>.</p>
${tpl(8, "Heads-up before the due date", "Subject: Invoice {Invoice #} — due {Due date}\n\nHi {Client name},\n\nA friendly heads-up that invoice {Invoice #} for {Amount} is due on {Due date}. Payment details are on the invoice — tell me if you need it re-sent or made out differently.\n\nThanks,\n{Your name}", "When to use: one to three days before the due date, especially with new clients or large invoices.")}
${tpl(9, "First reminder, day after the due date", "Subject: Invoice {Invoice #} — payment reminder\n\nHi {Client name},\n\nInvoice {Invoice #} for {Amount} was due on {Due date} and I do not see the payment yet. It may already be on its way, so I have attached a copy in case it helps. Could you confirm when it will be paid?\n\nThank you,\n{Your name}", "When to use: the first working day after the due date.")}
${tpl(10, "Second reminder, about a week late", "Subject: Second reminder: invoice {Invoice #} is {X} days overdue\n\nHi {Client name},\n\nFollowing up on invoice {Invoice #} for {Amount}, originally due on {Due date} and now {X} days overdue. Please confirm the payment date by {Date}. If there is a problem with the invoice itself, tell me and I will fix it straight away.\n\nRegards,\n{Your name}", "When to use: when the first reminder got silence or a vague \"will check\".")}
${tpl(11, "Final notice", "Subject: Final reminder: invoice {Invoice #} — payment needed by {Date}\n\nDear {Client name},\n\nDespite my earlier reminders on {Date 1} and {Date 2}, invoice {Invoice #} for {Amount} (due {Due date}) remains unpaid. Please arrange payment by {Date}. If I have not heard from you by then, I will need to pause work on {Project} and consider the next steps available to me.\n\nI would much rather sort this out directly — please reply or call me today.\n\nRegards,\n{Your name}", "When to use: after two or more ignored reminders. Only mention pausing work if your agreement or payment terms allow it, and only if you are prepared to do it.")}
${tpl(12, "Part-payment offer", "Subject: Invoice {Invoice #} — proposed payment plan\n\nHi {Client name},\n\nI understand cash flow can be tight. To help, I can accept {Amount 1} by {Date 1} and the remaining {Amount 2} by {Date 2} for invoice {Invoice #}. Please confirm by reply and I will note it against the invoice.\n\nRegards,\n{Your name}", "When to use: when the client admits a cash-flow problem and you would rather recover in parts than fight for the whole.")}

${ctaInline("Fill these in automatically", "The free Payment Reminder Email Generator writes the subject and message from your invoice details and the days overdue — no sign-up.", "/tools/payment-reminder-email-generator", "Open the generator →")}

<h2>Reminder emails for freelancers' day-to-day work</h2>
<p>Most reminders a freelancer sends are not about money. These four keep projects moving.</p>
${tpl(13, "Waiting for feedback on a deliverable", "Subject: Feedback needed on {Deliverable} by {Date}\n\nHi {Client name},\n\nI sent {deliverable} on {Date sent} and I am waiting on your feedback before I can start the next stage. If I have your comments by {Date}, we stay on track for the {delivery date} delivery. Rough notes are fine — I will take it from there.\n\nThanks,\n{Your name}", "When to use: a review stage is holding up the schedule.")}
${tpl(14, "Missing materials are blocking the work", "Subject: Waiting on {Materials} to continue {Project}\n\nHi {Client name},\n\nTo continue with {project} I still need {files, access or information}. Work is on hold until I have it, and each day it is outstanding moves the delivery date by a day. Could you send it by {Date}?\n\nThanks,\n{Your name}", "When to use: the next working day after a missed handover — it links the delay to the deadline without blame.")}
${tpl(15, "Agreement not signed yet", "Subject: {Project} agreement — waiting on your signature\n\nHi {Client name},\n\nI am ready to start {project} as soon as the agreement is signed. It is here: {link or attachment}, and signing takes a couple of minutes. My start date depends on getting it back by {Date}.\n\nBest,\n{Your name}", "When to use: a quote was accepted verbally but nothing is signed. Do not start work on a verbal yes.")}
${tpl(16, "Confirming a scope change in writing", "Subject: Confirming scope for {Request}\n\nHi {Client name},\n\nBefore I start: {request} is outside the scope in our agreement. I can do it for {Amount} and {X} extra days. Please reply \"approved\" and I will schedule it.\n\nBest,\n{Your name}", "When to use: a client asks for extra work mid-project. A written yes protects both sides.")}

<h2>How long to wait between reminders</h2>
<p>These are common rhythms, not rules. Adjust for the client, the urgency and what your agreement says.</p>
<div class="seq-wrap"><table class="seq">
<tr><th>Situation</th><th>First reminder</th><th>Second</th><th>Then</th></tr>
<tr><td>Quote or proposal sent</td><td>2–3 working days</td><td>4–5 working days later</td><td>Close the loop politely (template 7)</td></tr>
<tr><td>Feedback or approval needed</td><td>2 working days</td><td>3 days later</td><td>Say how the delay moves the schedule</td></tr>
<tr><td>Missing files or information</td><td>Next working day</td><td>2–3 days later</td><td>Pause the work and reset the deadline</td></tr>
<tr><td>Invoice</td><td>Around the due date</td><td>About 7 days overdue</td><td>Final notice at 14–21 days; then follow your agreement</td></tr>
</table></div>

<h2>Common mistakes that make reminders backfire</h2>
<ul>
<li><b>Apologising for asking.</b> "Sorry to bother you" turns something you are owed into a favour.</li>
<li><b>Vague asks.</b> "Let me know" gives the client nothing to do; a date and an action do.</li>
<li><b>Changing channel every time.</b> Email, then WhatsApp, then a call inside an hour looks panicked and splits the record.</li>
<li><b>Threats you will not carry out.</b> A final notice that promises to pause work must be followed by pausing work.</li>
<li><b>Sending from a new thread.</b> Reply to the original so the history travels with the message.</li>
<li><b>Never following up at all.</b> Silence is usually disorganisation, not refusal.</li>
</ul>

<h2>When to escalate</h2>
<p>Three emails without an answer means the email is no longer the problem. Call. Confirm what you agree by email afterwards. If money is involved and your agreement allows it, pause the work until the invoice is settled. For overdue invoices in particular, read <a href="/blog/overdue-invoice-email">overdue invoice email templates</a>; if your client is a UK business, the <a href="/tools/uk-late-payment-calculator">UK late payment calculator</a> works out the statutory interest and compensation that may apply; in India, see <a href="/blog/client-not-paying">the client-not-paying playbook</a>. Rules on interest and recovery differ by country and contract — check yours, or ask a professional, before you rely on any of it.</p>

<h2>Stop retyping the same follow-ups</h2>
<p>If you send these often, the fix is upstream: keep the deal, the invoice and the follow-up on one record, so the amount, due date and days overdue are already in front of you. That is what <a href="/freelance-business-management-software">DealInSec</a> is built around — quotation, e-signed agreement, invoice and payment tracking on one thread per client. For overdue invoices, Copilot can draft a reminder from the real invoice (number, amount, due date, days overdue). It only drafts: you review it and send it from your own email, and DealInSec never contacts your client for you.</p>`,
  },

  {
    slug: "payment-reminder-email",
    cluster: "getting-paid",
    related: ["overdue-invoice-email", "reminder-email-templates", "payment-reminder-message-to-client", "client-not-paying"],
    title: "Payment Reminder Email Templates for Freelancers",
    metaTitle: "Payment Reminder Email Templates for Freelancers",
    description:
      "Payment reminder email templates for freelancers: before the due date, first and second reminders and a final notice, with timing, tone and subject lines.",
    date: "2026-09-26",
    readMins: 7,
    excerpt:
      "A four-stage payment reminder ladder with seven copy-ready emails, subject lines, and a tone guide for asking a client for money without straining the relationship.",
    hero: { src: "/blog/quotation-format-review.webp", alt: "Two people reviewing documents at a desk with laptops", w: 1600, h: 1068 },
    faq: [
      {
        q: "How do I politely remind a client about payment?",
        a: "Name the invoice number, the amount and the due date, then ask for a specific payment date. Keep it warm and direct — one clear line such as 'Could you confirm when invoice {Invoice #} will be paid?' works better than a paragraph of hedging. Attach the invoice again so there is nothing to look for.",
      },
      {
        q: "When should I send the first payment reminder?",
        a: "Many freelancers send a short heads-up one to three days before the due date and the first real reminder the working day after it. If your invoice terms say something different — for example payment on receipt — follow those. What matters is that the client hears from you before the invoice gets old.",
      },
      {
        q: "Can I charge a late fee on an overdue invoice?",
        a: "Only if your signed agreement or invoice terms say so, and the rules on interest and fees differ by country. Do not introduce a late fee in a reminder that was not in your terms. If your client is a UK business, the statutory rules can apply even without a clause — the UK late payment calculator on this site explains them.",
      },
      {
        q: "What if the client ignores every payment reminder?",
        a: "Change the approach rather than sending a fifth email: call, confirm the outcome in writing, and — if your agreement allows it — pause work. Formal steps such as a demand letter or a claim depend on your country and the amount, so speak to a professional before you take them.",
      },
      {
        q: "Should I send payment reminders by email or by chat?",
        a: "Use email for anything you may need to point to later — it is dated and complete. A chat message is fine for a friendly nudge, but follow it with an email for a second reminder and above. Keep to one channel at a time so the conversation is not split.",
      },
    ],
    body: `<p class="lead">You did the work and sent the invoice — now asking for the money feels awkward. It does not have to. A payment reminder is a routine business email, and the ones below are built to be polite, specific and hard to misread.</p>

<div class="answer"><p><b>Quick answer:</b> A payment reminder email should name the invoice number, the amount and the due date, attach the invoice again, and ask for a payment date. Send a friendly heads-up around the due date, a first reminder the day after, a firmer one about a week later and a final notice at two to three weeks — each with a little more edge and always in writing. Seven templates with Copy buttons are below.</p></div>

<h2>Before you send: check three things</h2>
<ul>
<li><b>The invoice is right.</b> Number, amount, currency, due date and payment details — a wrong detail is the easiest excuse to delay. If the invoice only states a term, the <a href="/tools/invoice-due-date-calculator">invoice due date calculator</a> gives the date.</li>
<li><b>The client actually received it.</b> A spam-filtered invoice looks exactly like an ignored one. Ask if you are unsure.</li>
<li><b>Your terms say what you are about to say.</b> A late fee, a work pause or a deadline is only fair game if your agreement or invoice terms include it.</li>
</ul>

<h2>The four-stage reminder ladder</h2>
<p>A common rhythm — adjust it to the client and to what your agreement says.</p>
<div class="seq-wrap"><table class="seq">
<tr><th>Stage</th><th>Timing</th><th>Tone</th><th>Goal</th></tr>
<tr><td>1. Heads-up</td><td>1–3 days before the due date</td><td>Friendly</td><td>Confirm receipt; prevent a slip</td></tr>
<tr><td>2. First reminder</td><td>Day after the due date</td><td>Warm</td><td>Get a payment date</td></tr>
<tr><td>3. Second reminder</td><td>About 7 days overdue</td><td>Firm</td><td>Get a commitment; offer to fix any problem</td></tr>
<tr><td>4. Final notice</td><td>14–21 days overdue</td><td>Formal</td><td>State what happens next, per your agreement</td></tr>
</table></div>

<h2>Payment reminder email templates</h2>
${tpl(1, "Heads-up before the due date", "Subject: Invoice {Invoice #} — due on {Due date}\n\nHi {Client name},\n\nJust a note that invoice {Invoice #} ({Amount}) is due on {Due date}. It is attached again for convenience, with payment details at the bottom. If anything needs changing before you pay, let me know.\n\nThanks,\n{Your name}", "Stage 1 — friendly, no pressure.")}
${tpl(2, "First reminder", "Subject: Payment reminder: invoice {Invoice #}\n\nHi {Client name},\n\nI have not yet received payment for invoice {Invoice #} ({Amount}), which was due on {Due date}. Could you let me know when I can expect it? I have attached the invoice again in case it is easier to find.\n\nThank you,\n{Your name}", "Stage 2 — the day after the due date.")}
${tpl(3, "Firm reminder with a date", "Subject: Invoice {Invoice #} — {X} days overdue\n\nHi {Client name},\n\nInvoice {Invoice #} for {Amount} is now {X} days past its due date of {Due date}. Please confirm by {Date} that payment has been sent, or tell me the date I can count on. If there is any issue with the invoice, I would like to resolve it today.\n\nRegards,\n{Your name}", "Stage 3 — the workhorse. It asks for a date, not a promise.")}
${tpl(4, "Final notice", "Subject: Final notice: invoice {Invoice #} ({Amount})\n\nDear {Client name},\n\nI have written on {Date 1} and {Date 2} about invoice {Invoice #} for {Amount}, due on {Due date}, and it remains unpaid. Please pay by {Date}. If I do not receive payment or hear from you by then, I will pause work on {Project} and take the further steps available to me under our agreement.\n\nI would prefer to settle this directly — please call or reply today.\n\nRegards,\n{Your name}", "Stage 4 — only reference steps your agreement supports, and only if you will follow through.")}
${tpl(5, "After a phone call", "Subject: Following our call — invoice {Invoice #}\n\nHi {Client name},\n\nThank you for speaking with me today. To confirm what we agreed: invoice {Invoice #} for {Amount} will be paid by {Date} by {payment method}. I will treat the invoice as settled once it arrives. If anything changes, please tell me before that date.\n\nThanks,\n{Your name}", "Use after any call — it turns a spoken promise into a written one.")}
${tpl(6, "Late fee reminder (only if it is in your terms)", "Subject: Invoice {Invoice #} — late payment terms\n\nHi {Client name},\n\nInvoice {Invoice #} for {Amount} was due on {Due date}. As set out in section {Number} of our agreement, late payments carry {your stated fee or interest}. I would rather not apply it — if payment reaches me by {Date}, I will not.\n\nRegards,\n{Your name}", "Only send if the fee is in your signed agreement or invoice terms. Rules on interest and fees differ by country.")}
${tpl(7, "Recurring or retainer invoice", "Subject: {Month} retainer invoice {Invoice #} — payment due\n\nHi {Client name},\n\nThe {month} retainer invoice ({Invoice #}, {Amount}) was due on {Due date}. As it is billed in advance, I will start the month's work once payment arrives. Could you confirm when it is being processed?\n\nThanks,\n{Your name}", "For work billed monthly in advance, where the payment gates the next period.")}

${ctaInline("Generate one from your invoice details", "Enter the invoice number, amount, due date and tone — the free generator writes the subject and message and works out the days overdue.", "/tools/payment-reminder-email-generator", "Try the generator →")}

<h2>Subject lines for payment reminders</h2>
<ul>
<li>Invoice {Invoice #} — due on {Due date}</li>
<li>Payment reminder: invoice {Invoice #}</li>
<li>Invoice {Invoice #} — {X} days overdue</li>
<li>Second reminder: invoice {Invoice #} ({Amount})</li>
<li>Final notice: invoice {Invoice #}</li>
<li>Following our call — invoice {Invoice #}</li>
</ul>
<p>Put the invoice number in every subject. It makes the email findable on your side and on theirs — the accounts team searches by number, not by your name.</p>

<h2>Firm but warm: a short tone guide</h2>
<div class="seq-wrap"><table class="seq">
<tr><th>Instead of</th><th>Write</th></tr>
<tr><td>"Sorry to bother you, just wondering about the invoice…"</td><td>"Invoice {Invoice #} for {Amount} was due on {Due date}. Could you confirm the payment date?"</td></tr>
<tr><td>"Please pay ASAP."</td><td>"Please confirm payment by {Date}."</td></tr>
<tr><td>"This is unacceptable."</td><td>"I would like to resolve this today — is anything holding it up?"</td></tr>
<tr><td>"Pay now or else."</td><td>"If I do not hear by {Date}, I will pause work as our agreement provides."</td></tr>
</table></div>
<p>Be firm about the money and warm towards the person. Most late payers are disorganised rather than unwilling, and many will hire you again.</p>

<h2>Track invoices instead of remembering them</h2>
<p>Reminder emails are easy to write and easy to forget to send. The reliable fix is to have the due date in front of you. In <a href="/freelance-business-management-software">DealInSec</a>, invoices are tracked from sent to paid, so you can see what is paid, pending and overdue without a spreadsheet. For an overdue invoice, Copilot can draft a payment reminder from the real invoice — number, amount, due date, days overdue — in a tone you choose. It only drafts: you review it and send it yourself, and DealInSec does not process your client's payment or contact them on your behalf.</p>

<h2>Writing from India, or reminding on WhatsApp?</h2>
<p>This page is email-first and works in any country. If you are an Indian freelancer chasing by WhatsApp, with rupee amounts and Hinglish versions, use <a href="/blog/payment-reminder-message-to-client">payment reminder messages for India</a>. Once the invoice is properly overdue, continue with <a href="/blog/overdue-invoice-email">overdue invoice email templates</a>, and for the wider set of reminders — feedback, missing files, unsigned agreements — see <a href="/blog/reminder-email-templates">reminder email templates</a>.</p>`,
  },

  {
    slug: "overdue-invoice-email",
    cluster: "getting-paid",
    related: ["payment-reminder-email", "how-to-follow-up-on-unpaid-invoice", "reminder-email-templates", "client-not-paying", "msme-payment-rule-45-days-samadhaan"],
    title: "Overdue Invoice Email Templates: Polite Follow-Up Examples",
    metaTitle: "Overdue Invoice Email Templates: Polite Follow-Ups",
    description:
      "Overdue invoice email templates by how late the payment is, from 7 to 60+ days, plus what to attach, when late fees apply and what to do when emails fail.",
    date: "2026-09-26",
    readMins: 8,
    excerpt:
      "Six overdue invoice emails by age — a week, a month, two months and 'the client says they never got it' — with what to attach and when to stop emailing.",
    hero: { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A laptop on a desk showing a dashboard of charts and figures", w: 1600, h: 1140 },
    faq: [
      {
        q: "What is a polite way to say an invoice is overdue?",
        a: "State it as a fact and ask a question: 'Invoice {Invoice #} for {Amount} was due on {Due date} and I do not see the payment. Could you confirm when it will be paid?' Naming the invoice, the amount and the date is polite because it gives the client everything they need to act.",
      },
      {
        q: "How long after the due date should I send an overdue invoice email?",
        a: "The working day after the due date is common, then a firmer email about a week later. The right gap depends on your agreement and the client. Do not wait weeks before the first email — the longer an invoice sits, the lower it falls on someone's list.",
      },
      {
        q: "Should I charge a late fee or interest?",
        a: "Only if your signed agreement or invoice terms provide for it, or if the law in your country gives you a right to it. In the UK, statutory interest and fixed compensation can apply to business debts; in India, dues to registered MSMEs have their own rules. Elsewhere, check local rules or ask a professional. Do not add a fee your terms do not mention.",
      },
      {
        q: "Can I stop work if an invoice is overdue?",
        a: "Often you can if your agreement says so, and it is a strong lever because it stops your exposure growing. If your agreement is silent, be careful: pausing unilaterally can create its own dispute. Check the payment terms first, tell the client in writing before you pause, and only pause if you are prepared to.",
      },
      {
        q: "What if the client says they never received the invoice?",
        a: "Resend it straight away, from the same thread, with a new date for payment that is realistic — for example seven days from now — and ask them to confirm receipt. Keep the original due date on the record: the invoice was issued when you sent it, but a short grace period keeps the relationship intact.",
      },
    ],
    body: `<p class="lead">The due date has passed and nothing has arrived. You are wondering how firm to be, what to attach and whether to mention consequences. The templates below are organised by how late the invoice is, because the right tone at seven days is wrong at sixty.</p>

<div class="answer"><p><b>Quick answer:</b> An overdue invoice email should name the invoice number, the amount and the original due date, attach the invoice, and ask for a specific payment date. Keep the first ones warm, get firmer as the invoice ages, and only mention late fees, a work pause or next steps if your agreement supports them. Six templates by age, with Copy buttons, follow.</p></div>

<h2>Overdue, late, unpaid: are they the same?</h2>
<p>In everyday use, yes — but the words differ slightly. <b>Overdue</b> means the due date has passed. <b>Unpaid</b> means no payment has arrived, which can also be true before the due date. <b>Late payment</b> is usually the phrase used when interest or compensation is discussed. In an email, use the plainest one: name the invoice and the due date and let the facts speak. If the invoice gives only a term such as Net 30, the <a href="/tools/invoice-due-date-calculator">invoice due date calculator</a> shows the exact due date.</p>

<h2>Overdue invoice email templates, by age</h2>
${tpl(1, "1–7 days overdue: light touch", "Subject: Invoice {Invoice #} — payment reminder\n\nHi {Client name},\n\nInvoice {Invoice #} for {Amount} was due on {Due date} and I do not see the payment yet. It may already be on its way — I have attached a copy in case it helps. Could you confirm when it will be paid?\n\nThank you,\n{Your name}", "Assume good faith: an approval is often stuck, not refused.")}
${tpl(2, "8–30 days overdue: firm, with a date", "Subject: Invoice {Invoice #} is {X} days overdue — payment date needed\n\nHi {Client name},\n\nFollowing up on invoice {Invoice #} for {Amount}, due on {Due date} and now {X} days overdue. Please confirm by {Date} that payment has been sent, or tell me the date I can rely on. If something is holding it up on your side, I would like to help resolve it today.\n\nRegards,\n{Your name}", "The workhorse. It stops asking whether and starts asking when.")}
${tpl(3, "31–60 days overdue: formal, statement attached", "Subject: Overdue: invoice {Invoice #} ({Amount}) — statement attached\n\nDear {Client name},\n\nInvoice {Invoice #} for {Amount} was due on {Due date} and is now {X} days overdue. I have attached the invoice and a statement of what is outstanding.\n\nPlease confirm payment by {Date}. I would welcome a call to resolve this — I am available on {times}. If it would help, I am open to agreeing a short payment plan in writing.\n\nRegards,\n{Your name}", "Attach a statement so there is nothing left to \"check and revert\" on.")}
${tpl(4, "60+ days overdue: final notice", "Subject: Final notice: invoice {Invoice #} ({Amount}) — payment required by {Date}\n\nDear {Client name},\n\nDespite reminders on {Date 1}, {Date 2} and {Date 3}, invoice {Invoice #} for {Amount}, due on {Due date}, remains unpaid. Please pay in full by {Date}.\n\nIf payment is not received by then, I will pause work on {Project} as provided in our agreement and consider the further steps open to me. I would much prefer to settle this directly — please contact me today.\n\nRegards,\n{Your name}", "Only mention a work pause or further steps if your agreement supports them and you will follow through.")}
${tpl(5, "\"We never received the invoice\"", "Subject: Re-sending invoice {Invoice #} — new due date {Date}\n\nHi {Client name},\n\nThank you for letting me know. I am re-sending invoice {Invoice #} for {Amount}, attached again, with payment details at the bottom. Could you please confirm you have received it, and pay by {Date}?\n\nThanks,\n{Your name}", "Resend from the same thread, ask for a confirmation of receipt, and give a realistic new date.")}
${tpl(6, "\"Payment is on its way\" — and it is not", "Subject: Invoice {Invoice #} — following up on your payment date\n\nHi {Client name},\n\nThank you for confirming that payment for invoice {Invoice #} ({Amount}) would arrive by {Promised date}. I have not yet received it. Could you send the transfer reference or tell me the new date? I will note it against the invoice.\n\nRegards,\n{Your name}", "Holds the client to the date they gave you, without accusing them of anything.")}

${ctaInline("Skip the blank page", "Choose friendly, firm or final and the free generator drafts the email from your invoice number, amount and due date.", "/tools/payment-reminder-email-generator", "Open the generator →")}

<h2>What to attach or include</h2>
<ul>
<li><b>The original invoice</b> as a PDF — never make them search.</li>
<li><b>A statement of account</b> if more than one invoice is outstanding.</li>
<li><b>Payment details</b> in the body as well as on the invoice.</li>
<li><b>A reference to the agreement or quotation</b> that set the amount and terms.</li>
<li><b>Proof of delivery or approval</b> if the client disputes the work: the approval email, the sign-off, the handover.</li>
</ul>

<h2>Late fees and interest: only if they apply</h2>
<p>Whether you can add interest or a fixed fee depends on two things: what your signed agreement or invoice terms say, and what the law in your country allows. If the fee is in your terms, quote the section and say it will be waived if payment arrives by a date — it usually speeds things up. If it is not in your terms, do not invent one in a reminder. Some jurisdictions give a right to statutory interest without any clause: for UK business customers, the <a href="/tools/uk-late-payment-calculator">UK late payment calculator</a> shows what may be claimable; in India, dues to registered MSMEs are covered by their own rules, explained in the <a href="/blog/client-not-paying">client-not-paying playbook</a>. Everywhere else, check your local rules or ask a professional. This is general information, not legal advice.</p>

<h2>What not to write</h2>
<ul>
<li>Threats you will not carry out — a "final notice" is followed by action or it teaches the client to ignore your next one.</li>
<li>Anger, sarcasm or a public complaint. You are building a record someone else may read.</li>
<li>Several asks in one email. Ask for the payment date and nothing else.</li>
<li>Legal language you cannot back up. "I will take legal action" is a serious statement; say only what you are prepared and entitled to do.</li>
<li>Apologies. "Sorry to chase" turns your money into a favour.</li>
</ul>

<h2>When emails stop working</h2>
<p>If a final notice gets no reply, the wording is no longer the problem. Options, roughly in order: call and confirm in writing what you agreed; pause work if your agreement allows it and you have told the client; send a formal demand — often through a lawyer or a service in your country; and weigh the amount against the time, the cost and the client work you could be doing instead. Sometimes taking a part-payment now beats chasing the whole for a year. The right route depends on your country, your contract and the amount, so get advice before you take formal steps.</p>

<h2>Make the next invoice easier to collect</h2>
<p>Most overdue invoices trace back to something missing at the start: no written scope, no deposit, no due date the client accepted. Put payment terms in writing before you begin — a <a href="/tools/service-agreement-template">service agreement</a> with clear due dates does that, and the <a href="/tools/quotation-maker">quotation maker</a> puts the terms on the quote. If you want the whole trail — quotation, e-signed agreement, invoice and the overdue status — on one record, that is what <a href="/freelance-business-management-software">DealInSec</a> is for. For the reminders that come earlier in the process, see <a href="/blog/payment-reminder-email">payment reminder email templates</a> and <a href="/blog/reminder-email-templates">reminder email templates</a>.</p>`,
  },

  /* ══ Getting paid — follow-up, invoicing, payment terms ═════════════════ */

  {
    slug: "how-to-follow-up-on-unpaid-invoice",
    cluster: "getting-paid",
    related: ["overdue-invoice-email", "payment-reminder-email", "freelance-payment-terms", "client-not-paying"],
    title: "How to Follow Up on an Unpaid Invoice Without Losing the Client",
    metaTitle: "How to Follow Up on an Unpaid Invoice (Step by Step)",
    description:
      "A step-by-step process for following up on an unpaid invoice: what to send and when, how to keep the client, when to stop work, and when to stop emailing.",
    date: "2026-09-26",
    readMins: 7,
    excerpt: "The process behind the templates: a day-by-day follow-up sequence, when to change channel, when to pause work and how to keep the relationship intact.",
    hero: { src: "/blog/deal-thread-meeting.webp", alt: "A tense discussion about a project around a laptop", w: 1600, h: 1067 },
    faq: [
      { q: "How soon should I follow up on an unpaid invoice?", a: "The working day after the due date is common, with a heads-up a day or two before for new clients or large invoices. The exact timing matters less than doing it consistently: an invoice that sits for weeks quietly drops down someone's list." },
      { q: "How do I follow up without damaging the relationship?", a: "Be specific and calm: name the invoice, the amount and the due date, ask for a payment date, and assume good faith at first. Firmness comes from clarity and consistency, not from tone. Most late payers are disorganised rather than unwilling." },
      { q: "Should I follow up by phone or email?", a: "Email first, because it is dated and complete. Call when two emails have gone unanswered or the amount is large, and confirm the outcome by email straight afterwards so the record is in writing." },
      { q: "When should I stop work for non-payment?", a: "When your agreement or payment terms allow it, you have told the client in writing, and you are prepared to do it. Pausing without that basis can create a dispute of its own, so check your terms first." },
    ],
    body: `<p class="lead">The invoice is late and you are weighing two fears: that chasing will annoy the client, and that not chasing will cost you the money. The way through is a process you can run without emotion — the same steps, on the same schedule, every time.</p>

<div class="answer"><p><b>Quick answer:</b> Follow up on the working day after the due date with a short email naming the invoice, the amount and the date, and ask for a payment date. Send a firmer email about a week later, call if it goes quiet, and send a final notice at two to three weeks that says what you will do next. Confirm every call in writing, and only pause work if your agreement allows it.</p></div>

<h2>Step 0: make sure the invoice is collectable</h2>
<p>Before chasing, check the basics: the invoice went to the right person, the amount and currency are right, the due date is on it, the payment details are correct, and it matches the quotation or agreement. Many "late" invoices are stuck on a wrong email address or a purchase-order number the client's accounts team needed.</p>

<h2>The follow-up sequence</h2>
<div class="seq-wrap"><table class="seq">
<tr><th>When</th><th>Action</th><th>Goal</th></tr>
<tr><td>1–3 days before due</td><td>Short heads-up (optional)</td><td>Confirm it arrived; prevent a slip</td></tr>
<tr><td>Day after due</td><td>Friendly email, invoice re-attached</td><td>Get a payment date</td></tr>
<tr><td>~7 days overdue</td><td>Firmer email with a reply-by date</td><td>Commitment or the reason for delay</td></tr>
<tr><td>~10–14 days overdue</td><td>Phone call, then confirm in writing</td><td>A spoken promise, made written</td></tr>
<tr><td>~14–21 days overdue</td><td>Final notice stating next steps</td><td>Payment, or a documented decision to escalate</td></tr>
</table></div>
<p>These are common rhythms, not rules. Copy-ready wording for each stage is in <a href="/blog/payment-reminder-email">payment reminder email templates</a> and <a href="/blog/overdue-invoice-email">overdue invoice email templates</a>, or generate one with the <a href="/tools/payment-reminder-email-generator">payment reminder email generator</a>. If you need to chase something other than money — missing files, feedback, an unsigned agreement — the <a href="/blog/reminder-email-templates">polite reminder email</a> examples cover those too.</p>

<h2>Keep the client while you chase</h2>
<ul>
<li><b>Separate the person from the invoice.</b> Stay friendly in tone and exact about the money.</li>
<li><b>Make paying easy.</b> Re-attach the invoice, restate the payment details, and offer to reissue it in a different name or format.</li>
<li><b>Offer a way out.</b> A part-payment or a short payment plan, in writing, often recovers more than an argument would.</li>
<li><b>Keep delivering only as far as your terms allow.</b> Continuing to work for free tells the client the invoice is optional.</li>
<li><b>Write down every promise.</b> "I will pay on Friday" is only useful if you can point to it.</li>
</ul>

<h2>When to pause work</h2>
<p>Pausing work is the strongest lever most freelancers have, and the easiest to misuse. It works best when your agreement says work stops if an invoice is unpaid past a date, the client has been told in writing, and you will really do it. If your agreement is silent, a calm message explaining the delivery date will move is safer than an ultimatum. Check your payment terms, and see <a href="/blog/freelance-payment-terms">what to include in freelance payment terms</a> so the next agreement covers it.</p>

<h2>When to stop emailing</h2>
<p>Three emails and a call without a real answer means the channel is exhausted. What comes next depends on your country, your contract and the amount: a formal demand letter, a collections service, or a small-claims process. Weigh the cost and time against the sum, and speak to a professional before you take formal steps. If your client is a UK business, the <a href="/tools/uk-late-payment-calculator">UK late payment calculator</a> shows the statutory interest and compensation that may apply; if you work in India, see <a href="/blog/client-not-paying">the client-not-paying playbook</a>. This is general information, not legal advice.</p>

${ctaInline("Don't rely on remembering", "DealInSec tracks each invoice from sent to paid and shows what is overdue. Copilot drafts the reminder from the real invoice; you review and send it.", SIGNUP, "Try it free →")}

<h2>Fewer follow-ups next time</h2>
<p>Most chasing traces back to something missing at the start: no written scope, no deposit, no due date the client accepted. Fix those upstream with a signed <a href="/tools/service-agreement-template">agreement</a>, a <a href="/tools/quotation-maker">quotation</a> that states the payment terms, and one record that keeps quote, agreement and invoice consistent — that is what <a href="/freelance-business-management-software">DealInSec</a> is built for.</p>`,
  },

  {
    slug: "freelance-invoice-guide",
    cluster: "getting-paid",
    related: ["freelance-payment-terms", "payment-reminder-email", "overdue-invoice-email", "how-to-follow-up-on-unpaid-invoice"],
    title: "Freelance Invoicing Guide: How to Invoice Clients and Get Paid",
    metaTitle: "Freelance Invoicing Guide: How to Invoice a Client",
    description:
      "Freelance invoice guide: how to invoice a client as a freelancer, what to include, when to send it, payment terms, deposits and how to get paid on time.",
    date: "2026-09-26",
    readMins: 8,
    excerpt: "What a freelance invoice must include, when to send it, how to set due dates and deposits, and the habits that get invoices paid on time.",
    hero: { src: "/blog/quotation-format-review.webp", alt: "Two people reviewing documents at a desk with laptops", w: 1600, h: 1068 },
    faq: [
      { q: "What should a freelance invoice include?", a: "Your name or business and contact details, the client's details, a unique invoice number, the issue date and due date, a description of the work with quantities and rates, the total in the agreed currency, payment instructions, and any tax information your country requires. Reference the quotation or agreement it belongs to." },
      { q: "When should I send an invoice?", a: "As soon as the invoiceable event happens: on the deposit date, when a milestone is approved, or on delivery — whichever your agreement says. Sending late delays payment by exactly as long." },
      { q: "What payment terms should I put on a freelance invoice?", a: "State a due date, not just 'net 30'. Common choices are payment on receipt for small jobs, 7 to 14 days for projects, and 30 days for larger companies that insist on it. Match what your agreement says." },
      { q: "Do I need to charge tax on a freelance invoice?", a: "It depends on your country, your registration status and where your client is. This guide does not give tax advice: check your local rules or ask an accountant. Only add tax to an invoice if you know it applies." },
    ],
    body: `<p class="lead">A freelance invoice is the last document in a deal and the one that turns work into money. A clear one gets paid faster; a vague one gets questions. Here is what to put on it, when to send it, and how to set it up so you rarely have to chase.</p>

<div class="answer"><p><b>Quick answer:</b> Send an invoice with a unique number, both parties' details, a clear description of the work, the total in the agreed currency, an explicit due date and payment instructions — as soon as the invoiceable event happens. Tie it to the agreement so the amount is never a surprise, and follow up on the day after it falls due.</p></div>

<h2>What a freelance invoice should include</h2>
<ul>
<li><b>Your details:</b> name or business name and contact information, plus any registration number your country requires.</li>
<li><b>Client details:</b> the legal name to bill and where to send it, plus a purchase-order number if they use one.</li>
<li><b>A unique invoice number.</b> Sequential numbers make invoices easy to find and prove.</li>
<li><b>Dates:</b> the issue date and an explicit due date.</li>
<li><b>Description of the work:</b> line items with quantity and rate, matching the quotation.</li>
<li><b>The total,</b> in the currency you agreed, and any deposit already paid.</li>
<li><b>Payment instructions:</b> bank details or your accepted methods, and a reference to quote.</li>
<li><b>Tax information</b> only where it applies to you. Rules differ by country; this is a question for local rules or an accountant.</li>
<li><b>A reference to the agreement or quotation</b> the invoice belongs to.</li>
</ul>
<p>You can build one in minutes with the free <a href="/tools/bill-generator">invoice generator</a>, in your own currency and with your country's date format.</p>

<h2>When to send it</h2>
<p>Invoice the moment the event in your agreement occurs — the deposit date, an approved milestone, delivery — not at the end of the month. If your agreement doesn't say, agree it before starting; see <a href="/blog/freelance-payment-terms">freelance payment terms</a>.</p>

<h2>Deposits, milestones and final invoices</h2>
<p>Splitting a project into invoices reduces risk for both sides. A common structure is a deposit before work starts and the balance on delivery; longer projects add a milestone in the middle. Whatever you choose, invoice each stage against the agreement so the total never exceeds what was agreed — DealInSec enforces that ceiling by drawing invoices from the agreement. <a href="/freelance-business-management-software">What freelance business management software covers</a> compares that approach with all-in-one tools.</p>

<h2>Due dates and payment terms</h2>
<p>Put a date on the invoice, not only "net 30". A specific due date is easier to act on and to follow up; the <a href="/tools/invoice-due-date-calculator">invoice due date calculator</a> works it out from the invoice date and the term. Small jobs are often due on receipt, projects in 7 to 14 days, and larger organisations may require 30 days or longer; choose what your agreement supports and be consistent. Mention late fees only if your terms provide for them.</p>

<h2>How to get invoices paid on time</h2>
<ul>
<li>Send it to the person who approves payment, not just the person who hired you.</li>
<li>Make it easy: attach the PDF, restate the payment details, quote a reference.</li>
<li>Agree terms in writing before you start.</li>
<li>Send a friendly heads-up before the due date for new clients or large invoices.</li>
<li>Follow up the working day after it falls due, every time. See <a href="/blog/how-to-follow-up-on-unpaid-invoice">how to follow up on an unpaid invoice</a>.</li>
</ul>

${ctaInline("Invoices drawn from the agreement", "In DealInSec the invoice comes from the signed agreement, so the amounts match and you can see what is paid, pending and overdue.", SIGNUP, "Start free →")}

<h2>Common invoicing mistakes</h2>
<ul>
<li>No due date, or a due date that differs from the agreement.</li>
<li>Invoices that don't match the quotation, inviting a dispute.</li>
<li>Missing payment instructions, so the client has to ask.</li>
<li>Waiting weeks to send it after the work is done.</li>
<li>Skipping the follow-up because it feels awkward. Reminders are routine: see <a href="/blog/payment-reminder-email">payment reminder email templates</a>, and the <a href="/blog/reminder-email-templates">reminder email examples</a> for the five rules that keep a reminder polite but firm.</li>
</ul>`,
  },

  {
    slug: "freelance-payment-terms",
    cluster: "getting-paid",
    related: ["50-percent-advance-payment-terms", "freelance-invoice-guide", "advance-payment-terms", "freelance-contract-terms", "how-to-follow-up-on-unpaid-invoice"],
    title: "Freelance Payment Terms: What to Include in Your Client Agreement",
    metaTitle: "Freelance Payment Terms: What to Put in an Agreement",
    description:
      "Freelance payment terms explained: deposits, milestones, due dates, late fees, currency and payment methods, with sample clauses to adapt. Not legal advice.",
    date: "2026-09-26",
    readMins: 9,
    excerpt: "Deposits, milestones, due dates, late fees and currency: what to put in your freelance payment terms, with sample clauses to adapt.",
    hero: { src: "/blog/deal-management-handshake.webp", alt: "Two people agreeing on deal terms with a handshake", w: 1600, h: 1068 },
    faq: [
      { q: "What does Net 30 mean on an invoice?", a: "Net 30 means the full amount is due 30 calendar days after the invoice date, weekends included. Net 15 and Net 60 work the same way with 15 or 60 days. Write the actual due date on the invoice as well, so there is no doubt about which day the count starts from." },
      { q: "What are freelance payment terms?", a: "The written rules for how and when you are paid: the total fee, any deposit, the schedule of instalments, when each invoice is due, accepted payment methods, currency, and what happens if payment is late. They belong in the agreement and on the quotation." },
      { q: "How much deposit should a freelancer ask for?", a: "Many freelancers ask for a deposit before starting, commonly somewhere between 25% and 50% of the fee for a project. It is a convention, not a rule; what matters is that you are never owed much more than one instalment at any point." },
      { q: "Can I charge a late fee on a freelance invoice?", a: "Only if your signed agreement provides for it or the law in your country gives you a right to it, and rules differ by country. State the fee clearly in the agreement before work starts. This is general information, not legal advice." },
      { q: "Should payment terms be in the contract or on the invoice?", a: "Both, and they must match. The agreement is where both sides accept the terms; the invoice restates the due date and payment details so nobody has to search for them." },
    ],
    body: `<p class="lead">Almost every payment problem is a payment-terms problem in disguise: nothing written, or something written vaguely. Clear terms turn "when will I be paid?" into a date on a document both sides signed.</p>

<div class="answer"><p><b>Quick answer:</b> Put five things in writing before work starts: the total fee and currency, the deposit and schedule of instalments, the due date for each invoice, how you accept payment, and what happens if payment is late. Repeat them on the quotation, the agreement and each invoice so they never disagree.</p></div>

<h2>What freelance payment terms should cover</h2>
<ol>
<li><b>The fee and currency.</b> A total or rate, and the currency it is in — especially with international clients.</li>
<li><b>Deposit.</b> Whether one is required, how much, and that work starts on receipt.</li>
<li><b>Schedule.</b> Instalments tied to events (deposit, milestone, delivery) rather than vague dates.</li>
<li><b>Due date.</b> How many days after each invoice, or on receipt.</li>
<li><b>Payment methods and who pays fees.</b> Bank transfer, card or a platform, and who covers transfer charges.</li>
<li><b>Late payment.</b> A reminder process and, if you use one, a late fee or a right to pause work.</li>
<li><b>Expenses and extras.</b> Whether expenses are reimbursed and how out-of-scope work is priced.</li>
<li><b>Cancellation.</b> What is owed if the client stops the project.</li>
</ol>

<h2>What Net 30, Net 15 and "due on receipt" mean</h2>
<p>These short labels describe when an invoice must be paid. "Net" means the full amount; the number is how many calendar days the client has, counted from the invoice date unless your agreement says otherwise.</p>
<div class="seq-wrap"><table class="seq">
<tr><th>Term</th><th>What it means</th><th>Often used for</th></tr>
<tr><td>Due on receipt</td><td>Payable as soon as the invoice arrives</td><td>Deposits and small jobs</td></tr>
<tr><td>Net 7 / Net 14</td><td>Due 7 or 14 calendar days after the invoice date</td><td>Freelance project instalments</td></tr>
<tr><td>Net 15</td><td>Due 15 calendar days after the invoice date</td><td>Smaller clients and projects</td></tr>
<tr><td>Net 30</td><td>Due 30 calendar days after the invoice date</td><td>Larger companies with monthly payment runs</td></tr>
<tr><td>Net 60 / Net 90</td><td>Due 60 or 90 calendar days after the invoice date</td><td>Some large organisations; long waits for a freelancer</td></tr>
</table></div>
<p>Two habits avoid most confusion: write the actual due date on the invoice, not only the label, and agree the term in writing before work starts. The <a href="/tools/invoice-due-date-calculator">invoice due date calculator</a> turns a term such as Net 30 into that date. Longer terms mean you finance the client's project for longer, which is one reason deposits exist. In some countries the law also limits or sets payment periods for business customers, so check local rules.</p>

<h2>Deposits, milestones and final payment</h2>
<p>The principle is simple: you should never be owed much more than one instalment. A deposit before you start, a payment at a milestone on longer projects, and the balance on delivery achieves that. For monthly retainers, bill in advance for the month. The exact percentages are a convention; choose ones your client accepts and your risk can bear.</p>

<h2>Sample clauses to adapt</h2>
<p>These are starting points, not legal advice. Adjust them to your situation and have a lawyer review anything high-value.</p>
${tpl(1, "Fee and deposit", "The total fee for the Services is {Amount} ({Currency}). A deposit of {Percentage}% ({Deposit amount}) is due before work begins, and work starts on receipt of the deposit. The balance is invoiced on delivery.")}
${tpl(2, "Milestone schedule", "Payment is made in {Number} instalments: {X}% on signature, {Y}% on approval of {Milestone}, and {Z}% on final delivery. Each instalment is invoiced when its milestone is reached and is due within {Days} days of the invoice date.")}
${tpl(3, "Due date and methods", "Invoices are due within {Days} days of the invoice date. Payment may be made by {Methods}. The Client is responsible for any bank or platform charges on their side, so the amount received equals the invoiced amount.")}
${tpl(4, "Late payment (only if you will use it)", "If an invoice is not paid by its due date, the Provider may charge {Fee or interest} as permitted by applicable law and may pause work until the overdue amount is paid, after giving written notice.")}
<p>Where you charge interest or fees, the rules differ by country: UK business customers can have statutory rights, see the <a href="/tools/uk-late-payment-calculator">UK late payment calculator</a>; India has separate rules for registered MSMEs, covered in <a href="/blog/client-not-paying">this playbook</a>. Elsewhere, check local rules.</p>

<h2>Where to put them</h2>
<p>State the terms on the quotation so the client sees them before saying yes, repeat them in the signed agreement, and restate the due date on every invoice. You can generate the agreement with the free <a href="/tools/service-agreement-template">freelance contract template</a>. For a closer look at deposits, including India examples, see <a href="/blog/advance-payment-terms">advance payment terms</a>. To keep the same terms consistent from quotation to invoice, see <a href="/freelance-business-management-software">what freelance business management software covers</a>.</p>

${ctaInline("Terms that match at every step", "DealInSec carries the terms from the quotation into the agreement and the invoice, and its Protection Check flags a missing advance or payment deadline before you send.", SIGNUP, "Try it free →")}

<h2>Common mistakes</h2>
<ul>
<li>Agreeing payment on a call and never writing it down.</li>
<li>Starting work with no deposit and no written schedule.</li>
<li>Terms that differ between the quote, the agreement and the invoice.</li>
<li>Late fees that appear for the first time in a reminder.</li>
<li>Ignoring currency and transfer fees on international projects.</li>
</ul>`,
  },

  /* ══ Protection cluster ═════════════════════════════════════════════════ */

  {
    slug: "scope-creep",
    cluster: "protection",
    related: ["revision-limits", "freelance-contract-terms", "freelance-payment-terms", "quotation-vs-proposal"],
    title: "Scope Creep for Freelancers: How to Prevent It and What to Say When It Happens",
    metaTitle: "Scope Creep for Freelancers: Prevent It & Respond",
    description:
      "What scope creep is, how to prevent it with a written scope and change process, and copy-ready emails for when a client asks for more than was agreed.",
    date: "2026-09-26",
    readMins: 7,
    excerpt: "Prevent scope creep with a written scope and a change process, and use these emails when a client asks for something that wasn't agreed.",
    hero: { src: "/blog/deal-thread-meeting.webp", alt: "A tense discussion about a project around a laptop", w: 1600, h: 1067 },
    faq: [
      { q: "What is scope creep?", a: "Scope creep is work that grows beyond what was originally agreed — extra pages, extra revisions, extra deliverables — without a matching change in price or time. It is usually a series of small requests rather than one big one." },
      { q: "How do I prevent scope creep as a freelancer?", a: "Write the scope down before starting: deliverables, exclusions, revision limits and timeline. Agree a change process so extra requests are quoted and approved in writing, and refer back to the agreement when a request arrives." },
      { q: "How do I tell a client something is out of scope without upsetting them?", a: "Be matter-of-fact and offer a path: confirm what the agreement covers, say the new request is outside it, and give a price and timeline for doing it. Clients usually respond to clarity better than to silence followed by resentment." },
      { q: "Should I charge for small extras?", a: "That is a judgement call. A one-off goodwill gesture can be fine if you say it is one; a pattern of unpaid extras teaches the client that the scope has no edge. Whatever you choose, say it in writing." },
    ],
    body: `<p class="lead">Scope creep rarely arrives as a big demand. It arrives as "one more thing" — a small extra page, a quick tweak, a slightly different version — until the project you priced is not the project you are doing. Prevention is mostly writing, and the rest is a habit.</p>

<div class="answer"><p><b>Quick answer:</b> Prevent scope creep by putting the deliverables, exclusions, revision limit and timeline in writing before you start, and by agreeing that extra requests are quoted and approved in writing. When a request arrives, restate what was agreed, say the new item is outside it, and give a price and timeline.</p></div>

<h2>Where scope creep comes from</h2>
<ul>
<li><b>A vague scope.</b> "A website" or "some designs" means different things to each side.</li>
<li><b>Unlimited revisions.</b> Without a limit, feedback never ends. See <a href="/blog/revision-limits">revision limits</a>.</li>
<li><b>No exclusions.</b> If the agreement says what is included but not what is not, everything unlisted feels negotiable.</li>
<li><b>Verbal additions.</b> "Sure, quick change" on a call, with nothing written.</li>
<li><b>New stakeholders.</b> Someone joins mid-project with a different idea of the goal.</li>
</ul>

<h2>How to prevent it</h2>
<ol>
<li><b>Write the scope.</b> List the deliverables specifically and say what is excluded.</li>
<li><b>Set a revision limit</b> and define what counts as a round.</li>
<li><b>Agree a change process:</b> requests outside the scope are quoted for cost and time, and start only when approved in writing.</li>
<li><b>Tie payment to stages,</b> so a stage is not "done" until it is approved and paid.</li>
<li><b>Refer back to the document</b> whenever a request arrives, calmly and quickly.</li>
</ol>
<p>A signed <a href="/tools/service-agreement-template">agreement</a> makes all of this easier to hold to; see <a href="/blog/freelance-contract-terms">the clauses that matter</a>. Before you send, DealInSec's Protection Check reads your terms and flags risky or missing wording — unlimited revisions, no advance, no payment deadline — and suggests lines to add. Nothing is added unless you approve it. To see what a client's request leaves out before you agree to it, paste it into the free <a href="/tools/deal-risk-checker">deal risk checker</a>. For how this fits into running a whole deal, see <a href="/freelance-business-management-software">freelance business management software</a>.</p>

<h2>What to say when it happens</h2>
${tpl(1, "A request outside the agreed scope", "Subject: Adding {Request} to {Project}\n\nHi {Client name},\n\nThanks for the idea. Our agreement covers {agreed deliverables}; {request} is outside that scope. I can add it for {Amount} and about {X} extra days. If you would like to go ahead, reply \"approved\" and I will schedule it. If not, I will continue with the current scope on the agreed timeline.\n\nBest,\n{Your name}", "Use when a client asks for something the agreement doesn't cover.")}
${tpl(2, "A small extra you are happy to include once", "Subject: Re: {Request}\n\nHi {Client name},\n\nHappy to include {request} this time as a courtesy. Going forward, extras beyond the agreed scope will be quoted separately so we both stay clear on time and cost.\n\nBest,\n{Your name}", "Only if you mean it — it sets a precedent, so say it is a one-off.")}
${tpl(3, "Revision limit reached", "Subject: Revisions on {Deliverable}\n\nHi {Client name},\n\nWe have completed the {X} rounds of revisions included in the agreement. Further changes can be done at {rate or amount} per round, or I can wrap up the current version. Which would you prefer?\n\nBest,\n{Your name}", "Use when feedback keeps coming after the included rounds.")}

<h2>Handling it without souring the relationship</h2>
<p>Most scope creep is not bad faith — clients don't know where the edges are. Stay friendly, be specific about what is covered, and offer a way to get the extra. If you handle the first instance well, the rest usually follow the pattern.</p>

${ctaInline("Put the scope in writing first", "Generate a freelance agreement with scope, revisions and cancellation — free, no sign-up — or run the whole deal in DealInSec.", "/tools/service-agreement-template", "Open the template →")}`,
  },

  {
    slug: "revision-limits",
    cluster: "protection",
    related: ["scope-creep", "freelance-contract-terms", "freelance-payment-terms"],
    title: "Freelance Revision Limits: How Many Rounds to Include and How to Word It",
    metaTitle: "Freelance Revision Limits: Policy & Sample Wording",
    description:
      "Freelance revision limits: how many rounds to include, what counts as a revision, what to charge beyond the limit, and sample wording for your agreement.",
    date: "2026-09-26",
    readMins: 6,
    excerpt: "How many revision rounds to include, what counts as a round, what to charge for extras, and sample clauses for your agreement and quotation.",
    hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A laptop, notepad and coffee on a desk, ready to write a follow-up email", w: 1600, h: 1067 },
    faq: [
      { q: "How many revisions should a freelancer include?", a: "Two rounds is a common convention for design and writing work, and some projects justify one or three. What matters is that the number is written down and the client knows what counts as a round." },
      { q: "What counts as a revision?", a: "Define it: typically one consolidated set of feedback from the client on a delivered draft. Sending feedback in pieces, or asking for a different direction, are different things and should be stated as such." },
      { q: "What should I charge for extra revisions?", a: "Either an hourly rate or a fixed price per additional round, stated in the agreement so it is not a negotiation when it happens. Whatever you choose, tell the client before starting the extra round." },
      { q: "Should the revision limit be on the quote or the contract?", a: "Both. The quote sets the expectation before the client says yes; the agreement makes it a term. Keep the wording identical." },
    ],
    body: `<p class="lead">Unlimited revisions are the quietest way to lose money on a project. A written revision limit turns "just one more change" into a clear choice: pay for another round, or accept the work as it stands.</p>

<div class="answer"><p><b>Quick answer:</b> State the number of included revision rounds (two is common), define a round as one consolidated set of feedback, say what extra rounds cost, and put the same wording on the quotation and in the agreement. When the limit is reached, offer a paid round or wrap up.</p></div>

<h2>How many rounds to include</h2>
<p>There is no correct number, only a documented one. Two rounds is a widely used convention for creative work: enough for the client to react and refine, not enough to drift. Complex or subjective work may justify three; small fixed-scope work may need only one. Price the project knowing how many rounds you are including.</p>

<h2>Define what counts as a round</h2>
<ul>
<li><b>One round = one consolidated set of feedback</b> on a delivered draft, from a single point of contact.</li>
<li><b>Fixes to your mistakes</b> (typos, missing items) are not counted as rounds.</li>
<li><b>A change of direction</b> is a new scope item, not a revision.</li>
<li><b>Feedback arriving in pieces</b> counts as one round only when consolidated.</li>
</ul>

<h2>What to charge beyond the limit</h2>
<p>Choose a rate or a fixed price per extra round, and write it down. It removes the awkward negotiation later, and it is easier for the client to accept a rule they agreed to than a surprise.</p>

<h2>Sample wording</h2>
${tpl(1, "For the quotation", "This quotation includes up to {Number} rounds of revisions. Additional rounds are charged at {Rate or price}.")}
${tpl(2, "For the agreement", "The fee includes up to {Number} rounds of revisions. A round is a single consolidated set of written feedback on a delivered draft. Corrections of the Provider's errors are not counted. Requests for changes to the agreed scope, or further rounds, are quoted separately and begin only when approved in writing.")}
<p>You can add this clause with the free <a href="/tools/service-agreement-template">freelance contract template</a> and the <a href="/tools/quotation-maker">quotation maker</a>. DealInSec's Protection Check flags a missing revision limit before you send the deal, and the free <a href="/tools/deal-risk-checker">deal risk checker</a> shows whether a client's message mentions revisions at all; <a href="/freelance-business-management-software">what freelance business management software covers</a> explains the rest of the workflow.</p>

<h2>When a client goes past the limit</h2>
<p>Use a short, friendly message that restates the agreement and gives a choice — there is a ready-made template for it in <a href="/blog/scope-creep">the scope creep guide</a>. Keep the tone the same as the rest of the project; the goal is to enforce the rule without making it personal.</p>

${ctaInline("Catch it before you send", "DealInSec's Protection Check reads your terms and flags unlimited revisions or a missing limit — nothing is changed unless you approve it.", SIGNUP, "Try it free →")}`,
  },

  {
    slug: "freelance-contract-terms",
    cluster: "protection",
    related: ["freelance-payment-terms", "scope-creep", "revision-limits", "advance-payment-terms"],
    title: "Freelance Contract Terms: 10 Clauses That Protect You",
    metaTitle: "Freelance Contract Terms: 10 Clauses That Protect You",
    description:
      "The freelance contract terms that matter most: scope, payment, revisions, cancellation, ownership and confidentiality, explained plainly. Not legal advice.",
    date: "2026-09-26",
    readMins: 8,
    excerpt: "Ten clauses every freelance contract should cover, in plain English, with what each one protects and where to get a template.",
    hero: { src: "/blog/deal-management-handshake.webp", alt: "Two people agreeing on deal terms with a handshake", w: 1600, h: 1068 },
    faq: [
      { q: "What should a freelance contract include?", a: "The parties, the scope and deliverables, the timeline, fees and payment terms, revisions, cancellation, ownership of the work, confidentiality, liability limits and governing law, plus signatures. Each protects a specific risk." },
      { q: "Do I need a lawyer for a freelance contract?", a: "A clear template covers most routine projects, but for high-value or unusual work a lawyer's review is worthwhile. Legal requirements differ by country. This page is general information, not legal advice." },
      { q: "Is an electronically signed contract valid?", a: "Electronic signatures are recognised in many countries, but the rules and their effect vary. DealInSec records electronic acceptance with an audit record — who signed, when and with which signature — and is not a certified digital signature. Check what your situation requires." },
      { q: "When does ownership of the work transfer?", a: "Commonly on full payment. Many freelancers state that ownership of the final deliverables passes to the client on payment in full, and that they keep the right to show the work in a portfolio unless agreed otherwise." },
    ],
    body: `<p class="lead">A freelance contract is not paperwork for its own sake. Each clause answers a question that otherwise gets answered in the middle of a disagreement: what exactly am I delivering, when do I get paid, what happens if we stop, and who owns the result?</p>

<div class="answer"><p><b>Quick answer:</b> A solid freelance contract names the parties, defines the scope and deliverables, sets the timeline and payment terms, limits revisions, says what happens on cancellation, addresses ownership and confidentiality, and states governing law, with signatures from both sides. This page explains each in plain English; it is general information, not legal advice.</p></div>

<h2>The ten freelance contract terms</h2>
<ol>
<li><b>Parties and services.</b> Who is contracting with whom, and a specific description of the work and deliverables. The scope is your first defence against <a href="/blog/scope-creep">scope creep</a>.</li>
<li><b>Timeline.</b> Start date, milestones and delivery date, and what happens if the client delays feedback or materials.</li>
<li><b>Fees and payment terms.</b> Total or rate, deposit, schedule, due dates and currency. See <a href="/blog/freelance-payment-terms">freelance payment terms</a>.</li>
<li><b>Revisions.</b> The number of included rounds and what counts as one. See <a href="/blog/revision-limits">revision limits</a>.</li>
<li><b>Change requests.</b> Work outside the scope is quoted and approved in writing before it starts.</li>
<li><b>Cancellation.</b> What is owed if either side ends the project — commonly the deposit is non-refundable and work already delivered remains payable.</li>
<li><b>Ownership and portfolio rights.</b> Often: ownership of the final work passes on full payment, and the freelancer may show it in a portfolio unless agreed otherwise.</li>
<li><b>Confidentiality.</b> Each side keeps the other's non-public information private.</li>
<li><b>Liability.</b> A reasonable limit on what you can be liable for. This is a clause where a lawyer's review is especially useful.</li>
<li><b>Governing law and disputes.</b> Which country's law applies and how disagreements are handled. It matters more with international clients.</li>
</ol>

<h2>Get it signed before you start</h2>
<p>A contract only protects you if it exists before the work does. Send it with the quotation, get it signed, and start on the deposit. Working on a verbal yes leaves you with a memory of what was agreed instead of a document. The free <a href="/tools/service-agreement-template">freelance contract template</a> covers these clauses in your country's format and downloads as a PDF. In DealInSec, the accepted quotation becomes the agreement, and your client signs online through a link without creating an account — see <a href="/freelance-business-management-software">what freelance business management software covers</a> for the full quotation-to-payment workflow.</p>

<h2>What an electronic signature is and isn't</h2>
<p>Electronic signatures are recognised in many countries, but the legal effect depends on the country and the document. In DealInSec the agreement records electronic acceptance with an audit record — who signed, when and with which signature. It is not a certified digital signature, and it is not legal advice; for high-value or unusual work, have a lawyer review the terms.</p>

${ctaInline("Run the deal, not just the document", "Quotation, e-signed agreement, invoice and payment status on one record — with a Protection Check on your terms before you send.", SIGNUP, "Try it free →")}

<h2>Before you send: a quick check</h2>
<p>If you are still deciding whether to accept the work, the free <a href="/tools/deal-risk-checker">deal risk checker</a> reads the client's message and lists which of these points it leaves open.</p>
<ul>
<li>Is every deliverable listed, and is there something excluded?</li>
<li>Is there a revision limit and a change process?</li>
<li>Are the deposit, schedule and due dates written down?</li>
<li>Does the cancellation clause say what is owed?</li>
<li>Do the quotation, agreement and invoice agree with each other?</li>
</ul>`,
  },

  /* ══ Finding-clients cluster — written for India ═════════════════════════ */
  {
    slug: "how-to-find-clients-as-a-freelancer-in-india",
    cluster: "finding-clients",
    region: "IN",
    related: ["find-international-clients-from-india", "how-to-research-a-company-before-outreach", "personalized-cold-email"],
    title: "How to Find Clients as a Freelancer in India: A System, Not Luck",
    metaTitle: "How to Find Clients as a Freelancer in India (2026)",
    description:
      "How to find clients as a freelancer in India: decide who you serve, prospect every week, research companies first, and send outreach worth a reply.",
    date: "2026-11-12",
    readMins: 8,
    excerpt:
      "Referrals dry up and marketplaces race to the bottom. Here is a repeatable weekly system for finding clients: a sharp client profile, researched prospects and outreach you'd reply to yourself.",
    hero: { src: "/blog/make-quotation-online-desk.webp", alt: "A freelancer working through a client list at a desk with a laptop", w: 1600, h: 1067 },
    faq: [
      {
        q: "What is the best way for a freelancer in India to find clients?",
        a: "There is no single channel that works for everyone. What works is a system: a written ideal-client profile, a weekly block of time spent finding and researching companies that fit it, and short, personalised outreach that names something true about each company. Referrals, marketplaces and content can all feed that system, but none of them replaces it.",
      },
      {
        q: "Are freelance marketplaces like Upwork and Fiverr worth it in India?",
        a: "They can bring early work, but you compete on price with the whole world, the platform owns the client relationship, and a profile change or algorithm shift can empty your pipeline overnight. Treat marketplaces as one channel, never the only one, and build direct client relationships alongside them.",
      },
      {
        q: "How many outreach messages should I send a week?",
        a: "Fewer, better-researched messages beat volume. Ten messages that each name something specific and true about the company will usually do more than a hundred copies of the same template — and they protect your name and your email domain. Consistency matters more than quantity: a fixed weekly block you never skip.",
      },
      {
        q: "Can AI find clients for me automatically?",
        a: "AI can do the slow parts — searching, reading company websites, spotting recent signals and drafting a first message — but no honest tool can guarantee you clients, and the sending and the relationship stay yours. DealInSec, for example, researches companies against your profile with sources shown, and you approve and send every message yourself.",
      },
    ],
    body: `<p class="lead">Every freelancer in India knows the cycle. A referral lands, the next two months are full, and prospecting stops — then the project ends, the pipeline is empty, and the scramble starts again. The problem is not your skill or your portfolio. It is that finding clients was never made a system.</p>

<div class="answer"><p><b>Quick answer:</b> Write down exactly who you serve and what you fix for them. Block two hours a week, every week, to find and research companies that fit that profile. Before you write to anyone, learn one true, recent thing about their business. Send short, specific messages from your own email, and track every lead and follow-up in one place so nothing goes quiet by accident.</p></div>

<h2>Step 1: Decide who you serve — in writing</h2>
<p>"I build websites" or "I do digital marketing" is a skill, not a market. A client profile is: <i>"D2C brands in India doing their first serious e-commerce push"</i> or <i>"clinics and diagnostics labs in Tier-2 cities whose booking still runs on phone calls"</i>. Write down the industry, the size, the geography and the problem you fix. Everything downstream — where you look, what you say, what you charge — gets easier when this is specific.</p>
<p>A useful test: could someone else read your profile and point at a company you'd want? If not, it is still too vague.</p>

<h2>Step 2: Make prospecting a weekly habit, not an emergency</h2>
<p>The feast-and-famine cycle comes from prospecting only when you're hungry. The fix is boring: a recurring block — say Tuesday morning, two hours — in which you only find, research and contact potential clients. Not portfolio polishing, not course-watching. The block runs even when you're busy, because the clients you contact this month are the invoices of the month after next.</p>

<h2>Step 3: Research before you write — every single time</h2>
<p>The difference between outreach that gets replies and outreach that gets ignored is almost always research. Before you contact a company, know: what they sell, who they sell to, and one <b>recent, dated</b> reason your message makes sense now — a new product, hiring for a role near your service, a site that doesn't match the size of the business, a review pattern, an expansion announcement.</p>
<p>Doing this by hand takes 15–30 minutes per company, which is exactly why most freelancers skip it — and why outreach gets a bad name. This is the part AI genuinely helps with: <a href="/">DealInSec's Client Radar</a> takes your client profile, searches the web or lists local businesses in a city, reads each company's own website and shows dated signals with their sources, so you spend your time on the companies worth writing to. It labels guesses as guesses, and it doesn't promise that every company has findable contact details — no honest tool can. The full method is in <a href="/blog/how-to-research-a-company-before-outreach">how to research a company before outreach</a>.</p>

<h2>Step 4: Send messages you would reply to yourself</h2>
<p>A good first message is short, names the true thing you found, connects it to a problem you solve, and asks a small question. It does not open with your life story, attach a 12-page portfolio or ask for a call in the first line. Write it, read it as if you were the founder receiving it, then send it from your own email or WhatsApp — a message from you beats a message from a tool. The craft is covered in <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.</p>

<h2>Step 5: Track leads like invoices, not like memories</h2>
<p>Most freelance pipelines die of forgetfulness, not rejection. A prospect says "ask me next month" and nobody asks. Keep every lead in one place with a stage, a next step and a follow-up date — a notebook works at five leads; a <a href="/crm-for-freelancers">simple CRM</a> works at fifty. The rule that matters: no lead without a written next step.</p>

<h2>Where the usual channels fit</h2>
<ul>
<li><b>Referrals</b> are the best clients and the worst strategy — accept them gratefully, never depend on them.</li>
<li><b>Marketplaces</b> (Upwork, Fiverr, Freelancer) can bring early work, but you rent the client relationship and compete on price. One channel among several, never the foundation. More in <a href="/blog/how-to-find-web-development-clients">finding web development clients</a>.</li>
<li><b>Content and LinkedIn</b> compound slowly and are worth doing — but "post and pray" is not a pipeline. Content warms up the people your outreach reaches.</li>
<li><b>Direct outreach</b> is the only channel you fully control: who you contact, when, and at what price point. That is why it is worth doing well.</li>
</ul>

<h2>Going beyond India</h2>
<p>Nothing in this system is India-only: the same profile-research-outreach loop works for US, UK, Australian or Gulf clients, with billing in their currency. The specifics — time zones, pricing, payment rails and proof — are in <a href="/blog/find-international-clients-from-india">how to find international clients from India</a>.</p>

__CTA__

<p>None of this guarantees a client — nothing honest does. What a system guarantees is that your pipeline stops depending on luck: every week, a few more right-fit companies know you exist, for reasons specific to them.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Let AI do the slow parts",
        `Describe your ideal client once; Client Radar researches companies with sources shown, and you approve and send every message yourself. Free plan, no card; paid plans from ₹${PRICING.starterMonthlyInr}/month in India.`,
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "find-international-clients-from-india",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-find-clients-as-a-freelancer-in-india", "personalized-cold-email", "how-to-research-a-company-before-outreach"],
    title: "How to Find International Clients From India (Without a Marketplace)",
    metaTitle: "Find International Clients From India: A Guide",
    description:
      "How to find international clients from India without a marketplace: US, UK, Australian and Gulf clients. Positioning, research, time zones and pricing.",
    date: "2026-11-12",
    readMins: 7,
    excerpt:
      "International clients pay better and plan longer — and you don't need a marketplace to reach them. Positioning, researched outreach, time zones, pricing and proof, step by step.",
    hero: { src: "/blog/deal-management-handshake.webp", alt: "Two people agreeing on deal terms with a handshake", w: 1600, h: 1068 },
    faq: [
      {
        q: "Can an Indian freelancer work with US or UK clients directly?",
        a: "Yes. Indian freelancers and agencies routinely bill overseas clients directly; payments commonly arrive through wire transfer or services built for international payouts, and your invoice is raised in the client's currency. Ask a CA about the export-of-services paperwork (such as FIRC/FIRA records and GST treatment) that applies to your situation.",
      },
      {
        q: "How do I find international clients without Upwork?",
        a: "The same way you find Indian ones, aimed abroad: define which overseas businesses you serve, research specific companies until you know one recent true thing about each, and write short, personalised messages. Communities, content and referrals help; researched direct outreach is the channel you control.",
      },
      {
        q: "What should Indian freelancers charge international clients?",
        a: "Price against the client's local alternatives, not against Indian rates. A US agency quoting the same work at several times your price is your real comparison. Quote in the client's currency, state payment terms in writing, and take an advance — distance makes written terms more important, not less.",
      },
      {
        q: "Do international clients trust Indian freelancers?",
        a: "The hesitation is rarely about nationality and mostly about risk: will communication be clear, will deadlines hold, is the work real? You answer it with specifics — a relevant portfolio, a researched first message that shows you understood their business, clear written terms, and responsiveness in their working hours overlap.",
      },
    ],
    body: `<p class="lead">The maths is simple: a client in Austin or Manchester often pays three to five times what the same work earns in India. The reach is simple too — your email arrives in Texas as fast as in Thane. What's usually missing is not talent; it is a deliberate way of being found, or finding them, that doesn't route through a marketplace taking twenty per cent.</p>

<div class="answer"><p><b>Quick answer:</b> Pick one overseas market and one kind of business you serve. Research specific companies there until you can name a recent, true reason to write. Send short, personalised messages in their business hours, with proof of relevant work. Quote in their currency with written terms and an advance, and keep the export-of-services paperwork your CA tells you to keep.</p></div>

<h2>Pick a market, not "abroad"</h2>
<p>"International clients" is not a target. <i>"Independent e-commerce brands in the UK"</i> or <i>"US real-estate agencies with outdated listing sites"</i> is. One market means one time zone to learn, one business culture to read, one set of portfolio pieces to lead with. You can add a second market after the first one works.</p>

<h2>Research works the same across an ocean</h2>
<p>An international prospect gets more cold email than an Indian one, so researched specificity matters more, not less. The one-true-recent-thing rule holds: a hiring post, a product launch, a site that undersells the business. Doing this across time zones and unfamiliar markets is where tools earn their keep — <a href="/">Client Radar</a> searches whichever countries you choose (the US, the UK, Canada, Australia, the UAE and others), reads each company's website against your profile and shows dated signals with sources. You still decide who is worth your time, and contact details aren't always findable — plan for a mixed bag of email, LinkedIn and contact forms. The craft of the message itself is in <a href="/blog/personalized-cold-email">how to write a personalised cold email</a>.</p>

<h2>Respect the clock and the inbox</h2>
<ul>
<li><b>Send in their morning,</b> not yours. A message landing at 3 a.m. local time is page two of the inbox by breakfast.</li>
<li><b>Name your overlap.</b> "I'm available until 7 p.m. IST, which is your 9:30 a.m.–1:30 p.m. ET" answers the unasked question about collaboration.</li>
<li><b>Write plainly.</b> Short sentences, no jargon, no over-formality. "Respected Sir" reads as spam in the US; a clear, direct note reads as competence.</li>
</ul>

<h2>Price against their alternatives, not your costs</h2>
<p>The client's comparison is their local agency quote, not your rent. Undercutting local rates by 30–50% while staying far above Indian rates is common positioning: cheap enough to be attractive, expensive enough to be taken seriously. Quote in their currency, put scope and payment terms in writing, and take an advance before starting — a <a href="/tools/service-agreement-template">simple service agreement</a> and a clear <a href="/blog/freelance-payment-terms">payment-terms structure</a> matter more when your client is nine time zones away. On the Indian side, ask a CA about export-of-services treatment, foreign-inward-remittance records and GST — it is routine paperwork, but it is yours to keep.</p>

<h2>Proof beats promises</h2>
<p>An overseas client who has never met you buys evidence: two or three portfolio pieces aimed at their industry, a specific first message that shows you read their site, and terms that look professional. One strong case study in their market is worth ten generic ones. If you don't have one yet, your first international project can be priced to win it — deliberately, once.</p>

<h2>Keep the pipeline in one place</h2>
<p>International sales cycles run longer: a reply this week, a call next month, a project next quarter. That only works if every lead has a stage, a next step and a follow-up date you'll actually see — the discipline from <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">the client-finding system</a>, applied with more patience. DealInSec keeps leads, follow-ups and the facts you learned about each company on one record, and drafts follow-ups you approve and send yourself.</p>

__CTA__`.replace(
      "__CTA__",
      ctaInline(
        "Research overseas prospects with evidence",
        "Choose the country, describe the client; Client Radar reads each company's site and shows dated signals with sources. You approve and send everything yourself.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "how-to-find-web-development-clients",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-find-clients-as-a-freelancer-in-india", "find-international-clients-from-india", "how-to-research-a-company-before-outreach"],
    title: "How to Find Web Development Clients (Beyond Upwork and Referrals)",
    metaTitle: "How to Find Web Development Clients in India",
    description:
      "How to find web development clients in India: businesses with visible website problems, growth signals, local firms and outreach that names what you saw.",
    date: "2026-11-12",
    readMins: 7,
    excerpt:
      "The web's advantage for web developers: a prospect's main problem is publicly visible. How to spot businesses that need development work, and reach them without bidding wars.",
    hero: { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A developer comparing websites on a laptop", w: 1600, h: 1140 },
    faq: [
      {
        q: "How do web developers find clients without Upwork?",
        a: "By going direct: identify businesses whose web presence visibly lags their business — an outdated site, no mobile experience, a growing company with a template page — research them enough to write a specific first message, and send it yourself. Local businesses, niche industries and companies showing growth signals are the usual starting points.",
      },
      {
        q: "How do I know if a business needs a new website?",
        a: "You don't, until they tell you — treat what you observe as a reason to start a conversation, not a diagnosis. A dated design, slow pages or a missing mobile layout are signals worth raising; the business may also have a rebuild underway or reasons you can't see. Messages that ask beat messages that lecture.",
      },
      {
        q: "Should web developers niche down to one industry?",
        a: "It usually pays. 'Websites for diagnostics labs' or 'e-commerce builds for D2C food brands' makes your portfolio, your outreach and your referrals compound in one direction, and lets you charge for industry understanding, not just code. You can serve clients outside the niche while you build it.",
      },
      {
        q: "What growth signals suggest a company might invest in development work?",
        a: "Hiring (especially sales, support or marketing roles), new funding, new locations, product launches and expanding service pages are all dated, public signals that a business is investing. None guarantees a project — they tell you who is moving, which is who is worth writing to first.",
      },
    ],
    body: `<p class="lead">When you look for web development clients, you have an unfair advantage most developers never use: your prospect's problem is on public display. A restaurant's unreadable menu page, a growing exporter's 2019-era template, a clinic whose booking is a phone number — you can see the work from the street. The question is only how to turn what you can see into conversations, without racing to the bottom on a bidding platform.</p>

<div class="answer"><p><b>Quick answer:</b> Decide which businesses you build for. Look where their web problems are visible: local businesses in your city, niche industries you understand, and companies showing growth signals like hiring or expansion. Research each one — the site, the business, one recent dated fact — then send a short message that names what you noticed and asks, rather than lectures. Keep every lead with a follow-up date.</p></div>

<h2>Why marketplaces keep you poor</h2>
<p>Upwork and Fiverr solve distribution and take the client relationship in exchange. You compete with the lowest global bid, the platform owns the history and the reviews, and a ranking change can empty next month. Fine as one channel for early work; corrosive as the whole business. The developers who escape the ₹15,000-website trap are the ones a client found directly — or who found the client directly.</p>

<h2>Three places to find web development clients</h2>
<h3>1. Local businesses in your city</h3>
<p>Dentists, gyms, CA firms, boutique hotels, coaching centres — businesses that live on local customers and whose web presence often trails the business badly. Walk Google Maps for a category and an area and look at the listed websites: some don't match the size of the business, some are unusable on a phone. (A listing with no website link only means the listing shows none — say "I couldn't find it from your listing", never "you have no website".) <a href="/find-local-clients">DealInSec's local mode</a> lists businesses in a city from Google Maps and researches the listed websites you choose, with the same honesty rule built in.</p>
<h3>2. A niche you understand</h3>
<p>Pick an industry where you've built once and liked it. Study ten sites in that industry and you'll see the same three problems repeat — which becomes your pitch, your portfolio page and your referral engine. Specialists get the "who do you know" calls; generalists get the bidding invites.</p>
<h3>3. Companies that are moving</h3>
<p>A company hiring salespeople, opening a second city or launching a product is investing — and investing companies fix their web presence. These signals are public and dated: job posts, announcements, new pages. This is exactly the kind of searching-and-reading that <a href="/">Client Radar</a> automates against your client profile, with each signal shown with its source and date, so your Tuesday prospecting block starts from researched companies instead of a blank search bar.</p>

<h2>The message: name what you saw, then ask</h2>
<p>Developers' cold messages fail in two standard ways: the generic blast ("we provide best web development services") and the unsolicited audit ("your website has 14 problems"). The first is spam; the second insults someone's past decisions. What works is one observation plus one question:</p>
<p><i>"Saw you're hiring two more physios at the Baner branch — congrats. Noticed the booking still runs through calls; is online booking something you've considered as the team grows? I build exactly this for clinics — happy to share two examples if useful."</i></p>
<p>Specific, short, respectful of what you don't know. The full structure is in <a href="/blog/personalized-cold-email">the personalised cold email guide</a>.</p>

<h2>From reply to project, without drift</h2>
<p>A warm reply becomes a scoped project only if the next steps are managed: a clear quotation, a revision limit, an advance, a signed agreement for bigger builds — the unglamorous machinery in <a href="/blog/freelance-contract-terms">freelance contract terms</a> and the <a href="/tools/quotation-maker">free quotation maker</a>. And every "maybe next quarter" goes into the pipeline with a date, because next quarter actually comes.</p>

__CTA__`.replace(
      "__CTA__",
      ctaInline(
        "Find businesses worth building for",
        "Describe your ideal client; Client Radar finds and researches companies — or lists local businesses in your city — with evidence shown. You approve and send every message.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "how-to-research-a-company-before-outreach",
    cluster: "finding-clients",
    region: "IN",
    related: ["personalized-cold-email", "how-to-find-clients-as-a-freelancer-in-india", "find-international-clients-from-india"],
    title: "How to Research a Company Before Outreach (in 15 Minutes or With AI)",
    metaTitle: "How to Research a Company Before Outreach",
    description:
      "How to research a company before outreach in 15 minutes: what to read on their site, which recent signals matter, who decides, and what AI can and can't do.",
    date: "2026-11-12",
    readMins: 6,
    excerpt:
      "Research is what separates outreach from spam. The 15-minute routine: the company's own site, one dated signal, the right person — and where AI honestly speeds it up.",
    hero: { src: "/blog/quotation-format-review.webp", alt: "Reviewing business documents and notes at a desk", w: 1600, h: 1068 },
    faq: [
      {
        q: "What should I research about a company before contacting them?",
        a: "Four things: what they sell and to whom (their own website says this best), roughly how big they are, one recent dated signal that makes contact timely — hiring, a launch, an expansion — and who the right person to write to is. If you can't find a current reason to write, the message can wait.",
      },
      {
        q: "How long should pre-outreach research take?",
        a: "About 10–15 minutes per company by hand, once you have a routine — enough to write one specific paragraph. Spending an hour is usually procrastination; spending zero minutes is spam. AI research tools compress the reading part to minutes, but you should still glance at the source before you trust a claim.",
      },
      {
        q: "How do I find the decision maker at a small company?",
        a: "At companies under about 50 people, the founder or a named director is usually the right start — check the site's about and team pages and the company's LinkedIn. Public contact details aren't always available for the exact person; writing to a general address while naming the person you hope reaches it is a fair fallback.",
      },
      {
        q: "Can AI do company research for me?",
        a: "AI can read a company's website against your profile, pull out recent dated signals and draft a first message far faster than you can by hand. What it cannot honestly do is guarantee accuracy without sources or guarantee contact details exist. Prefer tools that show where each fact came from and label inferences — and read the evidence before you hit send.",
      },
    ],
    body: `<p class="lead">Everyone says "personalise your outreach". Almost nobody says what that means in practice, so freelancers bolt a first name onto a template and call it personal. Real personalisation is downstream of research — and research is a routine, not a talent. Here is the 15-minute version, and what an AI tool changes about it.</p>

<div class="answer"><p><b>Quick answer:</b> Read the company's own website first: what they sell, to whom, and how they talk about it. Find one recent, dated signal — hiring, a launch, new locations — that makes your message timely. Identify the likely decision maker. Write down what you actually observed, separately from what you're guessing. That's enough to write one honest, specific paragraph.</p></div>

<h2>Minutes 0–6: the company's own website</h2>
<p>Skip third-party summaries and read the source. The homepage tells you how they position themselves; the services or product pages tell you what they actually sell; the about page gives size, age and names; a careers page is a live feed of what they're investing in. You're answering two questions: <i>is this a company my service fits?</i> and <i>what would I say that shows I looked?</i></p>

<h2>Minutes 6–10: one dated signal</h2>
<p>The difference between "you might need marketing" and "you opened a Pune office last month" is the difference between noise and relevance. Signals worth hunting: job postings (what roles, how many), product or feature launches, new branches, press mentions, a blog that went active or dead, event appearances. Date matters — a two-year-old funding round is not a reason to write today. One good signal beats five vague ones, and it becomes the first line of your message.</p>

<h2>Minutes 10–13: the person</h2>
<p>Small company: founder or director, usually named on the site or LinkedIn. Mid-size: the function head your service touches — marketing lead for a marketing service, operations for automation. Be honest with yourself about what you found: a personal email verified nowhere is a guess, and guessed emails bounce and burn domains. A general inbox with the right name in the first line is often the realistic route, and a contact form is better than a fabricated address.</p>

<h2>Minutes 13–15: facts vs guesses</h2>
<p>Write two lists. <b>Observed:</b> "hiring 3 support executives (careers page, dated this month)", "site not mobile-friendly (checked)". <b>Inferred:</b> "growing support team may mean repetitive tickets". Your message may use both — but only if the inference is framed as a question, not an accusation. Mixing the lists is how outreach ends up confidently wrong, which is worse than generic.</p>

<h2>What an AI researcher changes — and what it can't</h2>
<p>The routine above is exactly what <a href="/">DealInSec's Client Radar</a> runs at scale: describe your ideal client, and it searches, reads each company's own website, scores the fit, extracts dated signals with their sources and names decision makers where they're public. The honest limits don't disappear: findings carry sources so you can check them, inferences are labelled as inferences, unknowns are shown as unknowns, and contact details simply aren't always available. AI compresses the fifteen minutes to a review; it doesn't remove your judgement — the two minutes you spend reading the evidence before approving a message is the step that keeps your outreach true.</p>

<h2>Then write the message</h2>
<p>Research earns its value only when the message uses it: observed fact, connection to your service, small question. The structure, with examples, is in <a href="/blog/personalized-cold-email">how to write a personalised cold email</a> — and the weekly system this routine slots into is in <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">how to find clients as a freelancer</a>.</p>

__CTA__`.replace(
      "__CTA__",
      ctaInline(
        "Research with sources, not vibes",
        "Client Radar reads each company's own website, shows dated signals with sources and labels inferences — so your 15 minutes becomes a review, not a hunt.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "personalized-cold-email",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-research-a-company-before-outreach", "how-to-find-clients-as-a-freelancer-in-india", "find-international-clients-from-india"],
    title: "How to Write a Personalized Cold Email That Gets Replies",
    metaTitle: "How to Write a Personalized Cold Email (+ Examples)",
    description:
      "How to write a personalized cold email that gets replies: one observed fact, one link to your service and a small ask, with examples and mistakes to avoid.",
    date: "2026-11-12",
    readMins: 7,
    excerpt:
      "Personalisation is not a first-name token. The four-line structure that earns replies — observation, relevance, proof, small ask — with real examples and the follow-up that isn't a nag.",
    hero: { src: "/blog/fake-quotation-check.webp", alt: "Writing a message draft by hand over documents", w: 1600, h: 1068 },
    faq: [
      {
        q: "What makes a cold email personalized?",
        a: "One specific, true, recent observation about the recipient's business that could not be pasted into any other email — a hiring post, a launch, something on their site — connected to the problem you solve. A first-name token and 'I love what you're doing' are not personalisation; everyone can tell.",
      },
      {
        q: "How long should a cold email be?",
        a: "Under 120 words, usually four to six sentences: the observation, why you're writing, one line of proof, a small ask. It should read comfortably on a phone screen without scrolling. Everything else — pricing, process, your history — belongs in the conversation the email starts, not the email.",
      },
      {
        q: "How many follow-ups should I send, and when?",
        a: "Two or three, spaced several days apart, each adding something new — a relevant example, a different angle — never 'just bumping this'. If there's no reply after that, move on gracefully; a polite break-up note sometimes gets the reply the reminders didn't. Always honour an opt-out immediately.",
      },
      {
        q: "Can AI write my cold emails?",
        a: "AI can draft a solid first version from researched facts — that's what DealInSec's Mika does, drafting only from what was verified about each company, for you to edit, approve and send yourself. What AI shouldn't do is invent claims about the prospect or send anything without you; a wrong 'personalised' fact is worse than a generic email.",
      },
    ],
    body: `<p class="lead">Cold email has a bad name because most of it deserves one: "Dear Sir, we provide best quality services" sent to ten thousand addresses. Yet a short, researched note from one professional to another — about something true and current in the recipient's business — reliably starts conversations. The difference is not luck or copywriting magic. It is structure plus research.</p>

<div class="answer"><p><b>Quick answer:</b> Four parts, under 120 words. <b>Observation:</b> one dated, true fact about their business. <b>Relevance:</b> one sentence connecting it to a problem you solve. <b>Proof:</b> one line showing you've done it before. <b>Ask:</b> a small question, not a meeting demand. Send it from your own email, follow up twice with something new each time, and stop when asked.</p></div>

<h2>The personalized cold email structure, line by line</h2>
<p><b>1. The observation.</b> The first sentence proves you looked: "Saw you're hiring three support executives for the Pune warehouse" or "Noticed your new Shopify store launched last week." It must be specific enough that the email could not be sent to anyone else. This is why <a href="/blog/how-to-research-a-company-before-outreach">research comes before writing</a> — without it there is nothing honest to say.</p>
<p><b>2. The relevance.</b> One sentence from their fact to your service: "Teams at that stage usually start drowning in repeated status questions — that's the problem I automate." Frame inferences as possibilities, not diagnoses; "you probably struggle with X" lands as presumptuous when X is wrong.</p>
<p><b>3. The proof.</b> One line, concrete: "I built this for two logistics firms last year — happy to share what changed." No logos you don't have, no numbers you can't back. If you're early and the honest proof is thin, a relevant idea can stand in: "two specific things I'd look at first".</p>
<p><b>4. The small ask.</b> "Worth a look?" or "Should I send the two examples?" — a question answerable in one word beats "do you have 30 minutes for a call this week". The email's job is a reply, not a contract.</p>

<h2>An example, assembled</h2>
<p><i>Subject: the Baner branch + online booking</i></p>
<p><i>Hi Dr. Mehta — congrats on the second branch in Baner (saw the announcement last week). Clinics usually hit a wall around then: the front desk can't hold two locations' bookings on phone calls alone. I build booking systems for exactly this — did it for two Pune clinics last year. Worth sending a 2-minute example of how it works? — Priya</i></p>
<p>Fifty-nine words. An observed fact, a plausible problem offered without arrogance, modest proof, a one-word-answerable ask.</p>

<h2>What kills replies</h2>
<ul>
<li><b>Length.</b> Anything that needs scrolling on a phone gets saved for later, forever.</li>
<li><b>Fake familiarity.</b> "I've been following your journey for years" from a stranger reads exactly as it is.</li>
<li><b>The unsolicited audit.</b> Fourteen things wrong with their website insults whoever built it — often the reader.</li>
<li><b>Invented facts.</b> One wrong "personalised" claim and the whole email is spam with extra steps. Draft only from what you verified.</li>
<li><b>Attachment soup.</b> A PDF portfolio on first contact triggers filters and suspicion alike. Links, later, when asked.</li>
</ul>

<h2>Follow-ups that aren't nagging</h2>
<p>Most replies come from a follow-up, but "just bumping this to the top of your inbox" adds nothing. Each follow-up earns its place with new value: a relevant example, a short answer to a likely objection, a different angle on the same observation. Two or three, days apart, then a graceful close. Keep a do-not-contact list and honour it without exception — your sender reputation and your name outlast any single campaign.</p>
<p>For the wording itself, including what to say when there has been no response at all, see <a href="/blog/reminder-email-templates">how to write a reminder email</a> that doesn't read as a nudge.</p>

<h2>Where AI fits honestly</h2>
<p>In DealInSec, <a href="/ai-coworkers">Mika drafts the first message</a> from the facts Client Radar verified about each company — the observation and relevance lines come from real sources, not imagination — and nothing sends until you've edited and approved the exact text and sent it from your own email or WhatsApp. The system around the sending — who to write to, and what happens after a reply — is in <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">the client-finding system</a>.</p>

__CTA__`.replace(
      "__CTA__",
      ctaInline(
        "Drafts from verified facts, sent by you",
        "Mika drafts outreach from what was actually verified about each company. You edit, approve and send every message yourself — nothing goes out on its own.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "how-digital-marketing-agencies-get-clients",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-research-a-company-before-outreach", "personalized-cold-email", "how-to-find-clients-as-a-freelancer-in-india"],
    title: "How Small Digital Marketing Agencies Get Clients (When Referrals Slow Down)",
    metaTitle: "How Digital Marketing Agencies Get Clients in India",
    description:
      "How digital marketing agencies get clients when referrals slow down: niche positioning, businesses that invest, researched outreach and a team pipeline.",
    date: "2026-11-12",
    readMins: 7,
    excerpt:
      "An agency that only grows on referrals doesn't control its growth. Positioning, buying signals, outreach the founder doesn't have to write alone, and a pipeline with owners and dates.",
    hero: { src: "/blog/best-quotation-software-team.webp", alt: "A small agency team working together around a table", w: 1600, h: 1067 },
    faq: [
      {
        q: "How do small marketing agencies find new clients?",
        a: "The reliable pattern: a clear niche or service positioning, a steady weekly volume of researched outreach to businesses showing buying signals (hiring, launches, ad activity, expansion), content that supports the outreach, and disciplined follow-up on a shared pipeline. Referrals then compound on top instead of carrying everything.",
      },
      {
        q: "What buying signals suggest a business will pay for marketing?",
        a: "Signals that the business is investing in growth: hiring sales or marketing roles, launching products or locations, running ads inconsistently, a site or content presence visibly behind competitors of the same size. Each is public and dated. None guarantees a deal — they rank who is worth researching first.",
      },
      {
        q: "Should an agency niche down to one industry?",
        a: "Positioning beats generality for small agencies. 'Performance marketing for D2C food brands' wins against 'full-service digital marketing' because the case studies, the outreach and the referrals all compound in one market. You can still take opportunistic work outside the niche while the niche builds.",
      },
      {
        q: "How can a small agency do outreach without a dedicated sales team?",
        a: "Make it a shared weekly ritual with numbers attached: a fixed research-and-outreach block, a target of researched (not blasted) messages, one owner per lead, and follow-up dates nobody has to remember. AI research tools compress the per-company work from twenty minutes to a review, which is what makes founder-led sales sustainable at 2–10 people.",
      },
    ],
    body: `<p class="lead">Most small agencies are born from referrals — a first client, their friend, their friend's vendor. It works until it doesn't: one lost retainer, a quiet quarter, and the founder is doing sales panic instead of sales. An agency that wants to control its growth needs what it sells its clients: a pipeline it owns.</p>

<div class="answer"><p><b>Quick answer:</b> Position narrowly enough that the right client recognises themselves. Hunt businesses showing dated buying signals — hiring, launches, visible under-investment in marketing. Research each one before anyone writes, send founder-signed personalised outreach at a steady weekly rhythm, and run every lead on one shared pipeline with an owner and a follow-up date.</p></div>

<h2>Positioning: be findable for something</h2>
<p>"Full-service digital marketing agency" is a category, not a reason to choose you. "SEO for clinics and hospitals", "performance marketing for D2C brands doing ₹1–10 crore" — that specificity writes your outreach for you, makes two case studies feel like authority, and tells referrers exactly who to send. The narrower promise also survives procurement: a founder comparing three generic agencies compares prices; one comparing a specialist against generalists compares fit.</p>

<h2>Find businesses that are already investing</h2>
<p>The best marketing prospect isn't the business with the worst marketing — it's the one that is <i>moving</i>: hiring its first sales lead, opening a second city, launching on a marketplace, running ads that start and stop. Movement means budget and urgency. These signals are public and dated: careers pages, announcements, new store pages. Doing this scan manually across a city or an industry is a day's work per week — which is why it usually doesn't happen. <a href="/">Client Radar</a> runs it from a written ideal-client profile: it searches, reads each company's own site, scores fit against your profile and shows each signal with its source and date, and your team picks who deserves a message. For agencies serving local businesses, <a href="/find-local-clients">the local mode</a> starts from Google Maps listings in a chosen city.</p>

<h2>Outreach the founder doesn't carry alone</h2>
<p>Founder-signed messages convert best; founder-written-everything doesn't scale past month two. The division that works at 2–10 people: a teammate (or an AI helper) assembles the research and the draft; the founder edits for voice, approves and sends. In DealInSec that's what the two <a href="/ai-coworkers">AI helpers</a> do — Nibo researches companies against the profile and saves qualified ones with evidence, Mika drafts the first message from verified facts only, and a person always approves and sends from the agency's own email or WhatsApp. The message structure itself — observation, relevance, proof, small ask — is in <a href="/blog/personalized-cold-email">the personalised cold email guide</a>, and it matters doubly for an agency: your outreach <i>is</i> your portfolio.</p>

<h2>Content supports outreach; it doesn't replace it</h2>
<p>A small agency's content works best as armour for its outreach: the case study your message links to, the teardown that makes a prospect trust the audit call, the LinkedIn presence that makes the founder's name searchable. Posting into the void and waiting is a strategy for year three, not quarter one. Pair every content piece with the question "which prospect conversation does this help?"</p>

<h2>One pipeline, owners and dates</h2>
<p>Agency leads die in DMs and memory. The fix is the same discipline you'd sell a client: every lead on one board with a stage, an owner and a next follow-up date; replies and facts recorded on the lead, not in someone's head; a weekly fifteen-minute review of what's overdue. DealInSec's <a href="/crm-for-freelancers">pipeline</a> does this with stages and follow-up dates on every lead — and Pro includes seats for the team, so the pipeline is shared, not forwarded.</p>

__CTA__

<p>None of this is glamorous, and that is rather the point: an agency that acquires clients on a system can decline bad-fit work, price with a spine and grow on purpose. The agencies stuck at referral mercy can't.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Give your agency its own pipeline",
        `Client Radar finds and researches businesses showing real buying signals; your team approves and sends every message. Free plan; Pro ₹${PRICING.proMonthlyInr}/month with team seats.`,
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "best-freelancing-sites-in-india",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-find-clients-as-a-freelancer-in-india", "find-international-clients-from-india", "how-to-find-web-development-clients"],
    title: "Best Freelancing Sites in India (2026) — and What None of Them Give You",
    metaTitle: "Best Freelancing Sites in India (2026), Compared",
    description:
      "Best freelancing sites in India for 2026: Upwork, Fiverr, Freelancer, Truelancer and Toptal compared, who each suits, and why to build your own pipeline too.",
    date: "2026-11-16",
    readMins: 8,
    excerpt:
      "Upwork, Fiverr, Truelancer, Toptal — which one is worth your time? An honest comparison for Indian freelancers, and the part every list leaves out: the pipeline you own.",
    hero: { src: "/blog/best-quotation-software-team.webp", alt: "A small team of Indian freelancers comparing freelancing platforms around a table", w: 1600, h: 1067 },
    faq: [
      {
        q: "Which freelancing site is best for beginners in India?",
        a: "Fiverr and Truelancer have the lowest barrier to a first order because clients buy pre-packaged gigs; Upwork tends to reward a track record, so it gets easier after your first few reviews. There is no site that is best for everyone — pick one, complete a few small projects well, and use the reviews as portfolio proof everywhere else.",
      },
      {
        q: "Are freelancing sites free to use?",
        a: "Creating a profile is free on the major platforms, but all of them earn from fees — a commission on what you bill, paid bids or 'connects', or both, and the exact rates change over time. Before relying on any platform, read its current fee page and work the fee into your price.",
      },
      {
        q: "Which freelancing site pays the highest?",
        a: "Vetted networks like Toptal list the highest rates but accept only a small fraction of applicants. On open marketplaces the rate depends far more on your positioning, niche and reviews than on the site. The highest-paying 'platform' for most experienced freelancers is direct clients, where no commission is deducted at all.",
      },
      {
        q: "Can I get freelance work without any freelancing site?",
        a: "Yes — through referrals, LinkedIn, communities and researched direct outreach. It is slower to start than a marketplace but compounds: the clients are yours, there is no commission, and repeat work and referrals build on each other. Most established freelancers end up with a mix that leans direct.",
      },
    ],
    body: `<p class="lead">Every list of "best freelancing sites" reads the same: ten platforms, ten affiliate links, no mention of the catch. Here is the honest version for Indian freelancers — which sites are worth your time at which stage, and the one thing none of them will ever give you: a pipeline you own.</p>

<div class="answer"><p><b>Quick answer:</b> Start on one marketplace that fits your stage — gig-style sites for a fast first order, Upwork for bigger projects once you have reviews, vetted networks if you clear their bar. Treat the fees as a cost of early proof, not a permanent tax: from day one, also build direct channels (LinkedIn, referrals, researched outreach), because the platform owns every client it sends you.</p></div>

<h2>The best freelancing sites in India, honestly compared</h2>
<div class="tbl-scroll"><table class="cmp">
<tr><th>Site</th><th>Best for</th><th>The honest catch</th></tr>
<tr><td><b>Upwork</b></td><td>Substantial projects and long-term contracts, strong for international clients</td><td>New profiles fight for visibility; bids cost connects; commission on everything you bill</td></tr>
<tr><td><b>Fiverr</b></td><td>Productised "gigs" with a clear deliverable; fastest route to a first order</td><td>Price pressure is brutal at the entry level; the platform's cut is significant — check the current fee page</td></tr>
<tr><td><b>Freelancer.com</b></td><td>Volume of posted projects across many categories</td><td>Heavy bidding competition; fee structure rewards paid memberships</td></tr>
<tr><td><b>Truelancer</b></td><td>Indian clients and INR budgets; low barrier to entry</td><td>Budgets skew small; good for proof, hard to build a premium rate on</td></tr>
<tr><td><b>Guru / PeoplePerHour</b></td><td>A second profile once one marketplace works for you</td><td>Smaller project flow than the big two; same commission logic</td></tr>
<tr><td><b>Toptal and vetted networks</b></td><td>Experienced developers, designers and finance talent who clear the screening</td><td>Acceptance is rare; you work under the network's brand, not your own</td></tr>
<tr><td><b>LinkedIn (not a marketplace)</b></td><td>Being found, and finding clients directly — no commission, no bidding</td><td>Needs consistent effort for months, not a profile you set and forget</td></tr>
</table></div>
<p>Fees and policies on every platform change — before you commit, read the current pricing page of the site itself rather than any blog post, this one included.</p>

<h2>What every marketplace takes in exchange</h2>
<figure class="hero-img"><img src="/blog/marketplace-vs-own-pipeline.svg" alt="Comparison diagram: a freelance marketplace profile versus your own client pipeline — platform owns the clients and charges fees, while your own pipeline compounds through referrals and repeat work" width="1200" height="675" loading="lazy" /></figure>
<p>A marketplace rents you demand. In exchange: the client relationship belongs to the platform, you compete on price with the whole world, a commission comes off every invoice, and an algorithm or policy change can empty your pipeline overnight — none of which is a scandal, it is simply the deal. The mistake is not using marketplaces; it is using <i>only</i> marketplaces for years.</p>

<h2>A stage-wise way to choose</h2>
<ol>
<li><b>No reviews yet:</b> one gig-style platform, three small projects priced to win, delivered obsessively well. The goal is proof, not profit.</li>
<li><b>Some proof:</b> move the weight to Upwork-style project work, raise rates, and say no to clients who only shop on price.</li>
<li><b>Established:</b> marketplaces become one channel of several. Direct outreach, LinkedIn and referrals carry the premium work — that shift is the whole subject of <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">how to find clients as a freelancer in India</a>.</li>
</ol>

<h2>The part no list tells you: build the pipeline alongside</h2>
<p>The freelancers who escape the bidding treadmill all do the same boring thing: while marketplace work pays the bills, they spend a fixed weekly block building direct channels — a client profile in writing, researched outreach to companies that fit it, and every lead tracked with a next step. Marketplace reviews become portfolio proof for direct clients; direct clients become referrals; the platform fee stops being a life sentence. For reaching clients abroad without a marketplace, see <a href="/blog/find-international-clients-from-india">finding international clients from India</a>.</p>

__CTA__

<p>No platform — and no tool — can guarantee you clients. What you can control is how many right-fit companies hear from you each week, and whether the relationship that follows belongs to you or to a marketplace.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Build the pipeline you own",
        `Describe your ideal client once; Client Radar finds and researches companies that fit, with sources shown, and you approve every message. Free plan, no card; paid plans from ₹${PRICING.starterMonthlyInr}/month in India.`,
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "how-to-get-clients-on-linkedin",
    cluster: "finding-clients",
    region: "IN",
    related: ["how-to-find-clients-as-a-freelancer-in-india", "personalized-cold-email", "how-to-research-a-company-before-outreach"],
    title: "How to Get Clients on LinkedIn: A Working System for Freelancers",
    metaTitle: "How to Get Clients on LinkedIn (Freelancer's System)",
    description:
      "How to get clients on LinkedIn as a freelancer: a profile that says who you help, posts from real work, useful comments and short, researched DMs.",
    date: "2026-11-16",
    readMins: 7,
    excerpt:
      "You don't need to go viral. A profile that says who you help, two posts a week from real work, useful comments and short researched DMs — the full loop, with templates.",
    hero: { src: "/blog/quotation-software-vs-excel-laptop.webp", alt: "A freelancer's laptop on a desk showing profile and engagement charts", w: 1600, h: 1140 },
    faq: [
      {
        q: "How do freelancers get clients from LinkedIn?",
        a: "Rarely from one viral post, usually from a loop: a profile headline that names who you help, regular posts drawn from real client work, genuinely useful comments where your clients already read, and short personalised messages to right-fit people. Each part makes the others work — the posts warm up the people your messages reach.",
      },
      {
        q: "Should I use LinkedIn automation tools to send connection requests?",
        a: "Mass automation violates LinkedIn's terms and risks your account, and recipients can tell. Twenty researched, personal messages a week beat five hundred automated ones — and your account stays yours. Tools are fine for finding and researching who to write to; the sending should be you.",
      },
      {
        q: "Do I need LinkedIn Premium or Sales Navigator to find clients?",
        a: "No. A sharp free profile, consistent posting and personalised outreach work without Premium. Sales Navigator helps once you are doing serious volume of prospecting and know exactly who you target; it does not fix a vague profile or generic messages.",
      },
      {
        q: "How long does it take to get clients from LinkedIn?",
        a: "Treat the first two to three months as planting season: the profile, the posting habit and the commenting build familiarity before they build enquiries. Freelancers who quit after two weeks of posting conclude LinkedIn doesn't work; the ones who hold the weekly rhythm are the ones the DMs eventually warm up for.",
      },
    ],
    body: `<p class="lead">LinkedIn advice usually comes in two useless flavours: "post daily and manifest clients" and "blast 100 connection requests a day". The first is slow hope, the second gets your account restricted. What works is smaller and more boring — a loop of four habits that make each other stronger.</p>

<div class="answer"><p><b>Quick answer:</b> Rewrite your headline to name who you help and with what. Post two or three times a week from real client work — problems, decisions, numbers you can share. Spend ten minutes a day leaving genuinely useful comments where your clients already read. Then send a handful of short, researched DMs a week to right-fit people. No automation, no pitch in the first line.</p></div>

<figure class="hero-img"><img src="/blog/linkedin-client-loop.svg" alt="Four-step LinkedIn client system for freelancers: profile that says who you help, posts from real work, useful comments, and short researched direct messages" width="1200" height="675" loading="lazy" /></figure>

<h2>1. A profile that works while you sleep</h2>
<p>Your headline is not your job title; it is your filter. <i>"Web developer"</i> attracts recruiters. <i>"I build e-commerce sites for D2C brands that outgrew Shopify templates"</i> attracts clients. The About section answers three questions in plain language: who you help, what changes for them, and what proof you have. End it with one way to reach you. If you can't write this sharply, the problem is upstream — see <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">defining who you serve</a>.</p>

<h2>2. Posts from the work, not about the hustle</h2>
<p>You are not trying to become an influencer; you are trying to be <i>recognisable to a few hundred right people</i>. The easiest honest content is the work itself: a problem a client had and the decision you made, a before/after you're allowed to share, a mistake that cost you and what you changed. Two or three posts a week, written like you talk. Engagement from strangers matters less than this: when you later DM a founder, they've seen your name saying something sensible.</p>

<h2>3. Comments where your clients already read</h2>
<p>Find the ten people your ideal clients actually follow — industry voices, founders, communities — and leave comments that add something: a nuance, an example, a respectful disagreement. Ten minutes a day. It is the highest-leverage underrated habit on the platform, because you borrow an audience you don't have yet.</p>

<h2>4. DMs that don't smell like a pitch</h2>
<p>The message that works on LinkedIn is the same one that works in <a href="/blog/personalized-cold-email">cold email</a>: short, specific, anchored on one true recent thing about <i>them</i>, ending in a small question. The research is the hard part — knowing what they posted, launched or are hiring for before you write. That part is exactly what <a href="/">DealInSec's Client Radar</a> speeds up: it researches companies against your client profile and shows dated signals with sources, and you write and send the message yourself, from your own account.</p>
${tpl(
  1,
  "Connection request (300 characters)",
  `Hi {Name} — saw {true recent thing, e.g. your post on hiring a growth marketer / the new collection launch}. I work with {their kind of company} on {the problem you fix}, so your take on {topic} was useful. Happy to connect.`,
  "When you have one true thing to mention. No pitch here — the pitch comes later, if at all.",
)}
${tpl(
  2,
  "First DM after connecting (not a pitch)",
  `Thanks for connecting, {Name}.

One thing I noticed: {specific observation about their business — site, product, recent announcement}. {One sentence on why it matters / what it usually costs businesses like theirs.}

I {what you do} for {their kind of company} — if it's ever useful I'm happy to share what I'd look at first. Either way, good luck with {the thing they're building}.`,
  "Days after connecting, only if the observation is real. The ask is almost nothing — that's why it gets replies.",
)}

__CTA__

<p>None of this is fast, and anyone who promises "clients in 7 days from LinkedIn" is selling you something. What the loop guarantees is compounding: every week, a few hundred more of the right people know what you fix — and the DMs stop being cold.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Research before you DM",
        "Client Radar reads a company's site and recent signals against your profile, with sources shown — so every LinkedIn message has one true thing to say. You send it yourself.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "cold-email-templates-for-freelancers",
    cluster: "finding-clients",
    region: "IN",
    related: ["personalized-cold-email", "how-to-research-a-company-before-outreach", "how-to-find-clients-as-a-freelancer-in-india"],
    title: "5 Cold Email Templates for Freelancers (That Don't Sound Like Spam)",
    metaTitle: "Cold Email Templates for Freelancers (Copy-Ready)",
    description:
      "5 cold email templates for freelancers: first touch, follow-up, local business, re-engagement and referral ask, plus the research rule that makes them work.",
    date: "2026-11-16",
    readMins: 7,
    excerpt:
      "Templates don't get replies — the one true, researched line you put inside them does. Five copy-ready cold emails for freelancers, each built around that line.",
    hero: { src: "/blog/fake-quotation-check.webp", alt: "A freelancer writing a cold email draft by hand over printed research notes", w: 1600, h: 1068 },
    faq: [
      {
        q: "Do cold email templates actually work for freelancers?",
        a: "A template alone doesn't — recipients have seen every generic opener. What works is the structure of a good template filled with one specific, true, recent observation about the company you're writing to. The template saves you from a blank page; the research is what earns the reply.",
      },
      {
        q: "How many cold emails should a freelancer send per day?",
        a: "Fewer than you think. Five to ten researched emails a day, sent from your own address, consistently, beats a hundred blasted copies — and protects your email domain's reputation. Volume senders also run into spam filters and, for bulk commercial mail, legal requirements that personal 1-to-1 outreach doesn't.",
      },
      {
        q: "What subject line works best for cold emails?",
        a: "Short, specific and honest — a fragment about their business ('your checkout on mobile', 'the Pune clinic listings') outperforms anything clever or salesy. Never fake a reply ('Re:') or familiarity; it reads as a trick within two lines and burns the relationship.",
      },
      {
        q: "Should I attach my portfolio to a cold email?",
        a: "Not on the first touch. Attachments from strangers trigger spam filters and suspicion. Link one relevant piece of work at most, and make the email itself the proof: if your message shows you understood their business, that says more than a 12-page PDF.",
      },
    ],
    body: `<p class="lead">Here is the truth about every cold email template on the internet, including these: the template is the skeleton, and skeletons don't get replies. The one researched, true, recent line you put inside it does. Copy these freely — but the blanks are the work.</p>

<div class="answer"><p><b>Quick answer:</b> A working cold email has four parts: a specific subject about <i>their</i> business, one true recent observation, one sentence on what you do with believable proof, and a question a busy person can answer in ten seconds. Send few, researched and personal, from your own address — and follow up once, politely, with something new to say.</p></div>

<figure class="hero-img"><img src="/blog/cold-email-anatomy.svg" alt="Anatomy of a cold email that gets replies: specific subject line, one true recent observation, believable proof, and a small ask instead of a call request" width="1200" height="675" loading="lazy" /></figure>

<h2>The rule that makes any cold email template work</h2>
<p>Before each email, find <b>one true, recent, dated thing</b> about the company: a launch, a hiring post, a slow mobile site, a review pattern, an expansion. If you can't find one, don't write — move to the next company. The full method is in <a href="/blog/how-to-research-a-company-before-outreach">how to research a company before outreach</a>, and the craft behind every line below is in <a href="/blog/personalized-cold-email">the personalised cold email guide</a>.</p>
${tpl(
  1,
  "First touch — the observation opener",
  `Subject: {their thing — e.g. the new Diwali collection page}

Hi {Name},

Saw {true recent thing — "you launched X last week" / "you're hiring a Y"}. {One sentence on what that usually means for a business like theirs.}

I {what you do, one line} for {their kind of company} — {one believable proof point, e.g. "recent work cut page load roughly in half for a similar store"}.

Worth a quick look at {the specific thing} before {a real deadline they have — festive season, the launch, the hire}?

{Your name}
{One link: site or one relevant work sample}`,
  "The workhorse. Every blank must be true — no invented numbers, no fake familiarity.",
)}
${tpl(
  2,
  "Follow-up — new information, not a nudge",
  `Subject: Re: {original subject}

Hi {Name},

Following up once on my note about {the thing}. Since then {something new and true: "I noticed the category pages have the same issue" / "you posted about X"} — {one line on why it matters}.

If this isn't a priority right now, a one-word "later" is a perfectly good reply and I'll leave it there.

{Your name}`,
  "3–5 days later, once. A follow-up with nothing new to say is just a nudge — find the new thing first.",
)}
${tpl(
  3,
  "Local business — the walk-past email",
  `Subject: {Their shop/clinic/studio} on Google

Hi {Name},

I was looking at {their business} online — {true observation: "the listing shows old timings" / "there's no way to book without calling" / "the site doesn't come up for {what locals would search}"}. For a {their kind of business} in {city}, that usually means {the cost, one honest line}.

I help local businesses fix exactly this. If it's useful, I can send over the two or three things I'd change first — no charge to look.

{Your name}, {your locality/city}`,
  "For local service businesses. Being from the same city is itself a trust signal — use it.",
)}
${tpl(
  4,
  "Re-engagement — the lead that went quiet",
  `Subject: {project name} — parking this?

Hi {Name},

We spoke in {month} about {the project}. I'm planning the next few weeks, so wanted to ask honestly: is this still on your list, or should I close the file for now?

Either answer is genuinely fine — I'd just rather know than keep guessing.

{Your name}`,
  "For leads that stopped replying. The permission to say no is exactly what gets the reply.",
)}
${tpl(
  5,
  "Referral ask — to a past client",
  `Subject: a small ask

Hi {Name},

{Something true and warm about the project you did together — "the store's still the fastest one I've built".}

I'm making room for {one or two} new {kind of project} this quarter. If anyone in your circle is wrestling with {the problem you fix}, I'd be grateful for an intro — and happy to look at their situation first so you're not vouching blind.

Either way — good to see {their business} doing well.

{Your name}`,
  "The highest-converting 'cold' email is the warm one. Send a few of these before writing to strangers.",
)}

<h2>Sending it right</h2>
<ul>
<li><b>From your own address,</b> one at a time. Bulk tools and bought lists put you in spam folders and, depending on how you send, under bulk-mail rules that 1-to-1 outreach avoids.</li>
<li><b>Track every send</b> with a next step and a date — the money is almost always in the follow-up, and memory is not a system. That discipline is covered in <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">the client-finding system</a>.</li>
<li><b>Stop at two touches</b> if there's no reply. A third email rarely changes the outcome; the next researched company will.</li>
</ul>

__CTA__

<p>No template guarantees replies — anyone who promises a reply rate is guessing with confidence. What you control is the research in the first line and the consistency of the habit. The templates just make sure the rest of the email doesn't get in the way.</p>`.replace(
      "__CTA__",
      ctaInline(
        "The research, done for you — the sending, yours",
        "Client Radar finds companies that fit your profile and shows dated signals with sources; drafts cite the evidence, and you edit, approve and send every email yourself.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "how-much-to-charge-as-a-freelancer-in-india",
    cluster: "business",
    region: "IN",
    related: ["freelance-payment-terms", "advance-payment-terms", "quotation-format"],
    title: "How Much to Charge as a Freelancer in India: A Pricing Method, Not a Magic Number",
    metaTitle: "How Much to Charge as a Freelancer in India",
    description:
      "How much to charge as a freelancer in India: find your cost floor, read your market, price the project not the hours, and raise rates safely. Worked example.",
    date: "2026-11-16",
    readMins: 8,
    excerpt:
      "Nobody can tell you 'the' freelance rate — but you can calculate your floor, read your market and climb the pricing ladder. The method, with a worked example.",
    hero: { src: "/blog/deal-management-handshake.webp", alt: "A freelancer and client agreeing on a project price with a handshake", w: 1600, h: 1068 },
    faq: [
      {
        q: "What is a good hourly rate for a freelancer in India?",
        a: "There is no single honest number — rates vary enormously by skill, niche, experience and client type, and any article quoting 'the average' is guessing. What you can calculate is your own floor: the monthly income you need, divided by the hours you can realistically bill (usually only half of the hours you work). Charge below that floor and you are paying to work.",
      },
      {
        q: "Should Indian freelancers charge per hour or per project?",
        a: "Per project, in most cases. Hourly pricing caps your income, punishes you for being fast, and makes clients watch the clock instead of the outcome. A fixed project price against a written scope — with an advance, and revision limits — is better for both sides once you can estimate your work.",
      },
      {
        q: "How do I raise my freelance rates without losing clients?",
        a: "Raise them on new clients first: simply quote the new rate — new clients have no anchor. For existing clients, give notice one project ahead, tie the change to a date, and keep it matter-of-fact. Some price-shoppers will leave; that is the filter working, not the strategy failing.",
      },
      {
        q: "Should I show my prices publicly?",
        a: "For productised services with a fixed scope, public pricing filters out mismatched enquiries and saves everyone time. For custom project work, 'projects typically start at ₹X' sets a floor without boxing you in. Fully hidden pricing invites the clients who only shop on price to waste your week.",
      },
    ],
    body: `<p class="lead">"How much should I charge?" is the most-asked and worst-answered question in Indian freelancing, because the honest answer is a method, not a number. Anyone quoting you "the market rate" without knowing your niche, city, clients and proof is guessing. Here is the method.</p>

<div class="answer"><p><b>Quick answer:</b> Calculate your floor — the monthly income you need divided by your realistically billable hours. Read your market from real quotes clients get, not from rate-card articles. Then price per project against a written scope, with an advance, and move up the ladder: hourly → project → value-based, raising rates with every strong result you can prove.</p></div>

<h2>Step 1: Know your floor</h2>
<p>Add up what a month of your life actually costs — rent, food, internet, software, taxes, savings — and what you want to earn above that. Divide by your <b>billable</b> hours, which for most freelancers is barely half the hours worked; the rest goes to finding clients, calls, revisions and admin. The result is your floor, and it is almost always higher than beginners expect. An illustration (yours will differ): needing ₹60,000 a month across roughly 80 billable hours puts the floor at ₹750/hour — quote a 40-hour project below ₹30,000 and the shortfall comes out of your life.</p>

<h2>Step 2: Read the market you're actually in</h2>
<p>Skip "average freelancer salary" articles. Your market is the handful of real alternatives your specific clients compare you against: what agencies quote them, what other freelancers at your level charge, what the problem costs them unfixed. You learn it by asking — clients you trust, peers in communities — and by losing a few quotes and asking why. A freelancer serving funded startups and one serving local shops are in different markets with different ceilings, whatever the averages say.</p>

<h2>Step 3: Climb the ladder</h2>
<figure class="hero-img"><img src="/blog/freelance-pricing-ladder.svg" alt="Freelance pricing ladder diagram: from hourly billing to fixed per-project pricing to value-based pricing and retainers, pricing the outcome more and the hours less at each step" width="1200" height="675" loading="lazy" /></figure>
<p><b>Hourly</b> is where most people start and should not stay: it caps income at the clock and punishes speed. <b>Per project</b> is the workhorse — a fixed price against a written scope, which forces the conversation that prevents most disputes. <b>Value-based and retainers</b> come when you can connect your work to the client's money: pricing a store rebuild against the sales it unlocks, or a monthly retainer for ongoing work. Each step needs tighter scope discipline — <a href="/blog/scope-creep">scope creep</a> and <a href="/blog/revision-limits">revision limits</a> are the guardrails.</p>

<h2>Step 4: Protect the price in writing</h2>
<p>A price is only as strong as its paper. Quote formally (a <a href="/blog/quotation-format">proper quotation</a>, not a WhatsApp number), take an <a href="/blog/advance-payment-terms">advance before starting</a> — 30–50% is common — and put <a href="/blog/freelance-payment-terms">payment terms</a> in every agreement. Clients take a documented price more seriously than a chat message, and so will you.</p>

<h2>Raising rates: the part everyone postpones</h2>
<p>Quote new clients the new rate — they have no anchor, and their reaction is free market research. Tell existing clients one project ahead: <i>"From January, my project rates are increasing; everything currently agreed stays as quoted."</i> Expect to lose the clients who chose you only on price. That is not a failure; it is the roster upgrading itself. If you never lose a quote on price, you are priced too low.</p>

__CTA__

<p>One number nobody can give you is "what you're worth" — but a floor you've calculated, a market you've read and terms you've written add up to the next best thing: a price you can say out loud without flinching.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Quote it properly, get paid on time",
        "Quotations, agreements and invoices are free on every DealInSec plan — professional paper for the price you worked out, from first quote to final payment.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  {
    slug: "ai-tools-for-freelancers",
    cluster: "business",
    region: "IN",
    related: ["how-to-find-clients-as-a-freelancer-in-india", "personalized-cold-email", "best-freelancing-sites-in-india"],
    title: "AI Tools for Freelancers in India: What Actually Saves Time in 2026",
    metaTitle: "Best AI Tools for Freelancers in India (2026)",
    description:
      "The best AI tools for freelancers in India in 2026, by job: writing, design, meetings, admin and finding clients. What each one really does and how to choose.",
    date: "2026-11-16",
    readMins: 7,
    excerpt:
      "Every tool now says 'AI-powered'. Here's what each category genuinely does for a freelancer — writing, design, meetings, admin, finding clients — and the claims to ignore.",
    hero: { src: "/blog/deal-thread-meeting.webp", alt: "A freelancer working with AI tools on a laptop during a client discussion", w: 1600, h: 1067 },
    faq: [
      {
        q: "Which AI tools should a freelancer in India start with?",
        a: "Start with one general assistant (ChatGPT, Claude or Gemini all have free tiers) and use it daily for drafts, summaries and thinking — that alone covers most of the gain. Add specialised tools only when a specific task hurts: design, meeting notes, or client-finding. Five subscriptions used shallowly beat none, but one used deeply beats five.",
      },
      {
        q: "Will clients mind if I use AI in my work?",
        a: "Clients pay for outcomes and judgment, not keystrokes. What damages trust is hiding it or shipping unreviewed AI output as finished work. The working rule: use AI for drafts, speed and research; put your own review, taste and accountability on everything that leaves your desk — and be straightforward if a client asks.",
      },
      {
        q: "Can AI find clients for me automatically?",
        a: "No tool can honestly promise clients. What AI genuinely does is compress the slow parts of client-finding: searching for companies that fit your profile, reading their websites, spotting recent signals and drafting a researched first message. Choosing who to contact, sending, and the relationship itself stay human — be suspicious of any tool claiming otherwise.",
      },
      {
        q: "Are free AI tools enough for freelance work?",
        a: "For many freelancers, yes, for a long time. The free tiers of the major assistants, design tools and meeting transcribers are genuinely capable. Upgrade a tool when you hit its limits weekly, not because a video said so — the subscription graveyard is where freelance margins go to die.",
      },
    ],
    body: `<p class="lead">Every tool on the internet added "AI-powered" to its homepage, which makes an honest question hard to answer: what does AI <i>actually</i> change in a freelancer's week? Here's the category-by-category answer — including what no tool in any category can honestly promise.</p>

<div class="answer"><p><b>Quick answer:</b> One general AI assistant, used daily, delivers most of the gain — drafts, summaries, research, thinking. Add a design tool, a meeting transcriber or a client-finding tool only when that specific task eats your hours. Judge every tool by one test: does it save time on something you already do every week? And ignore any tool that promises clients or income — none can.</p></div>

<figure class="hero-img"><img src="/blog/ai-freelance-workflow.svg" alt="Diagram of where AI helps a freelancer find clients: AI speeds up finding companies and researching them with sources, while drafting approval, sending and the client relationship stay with the freelancer" width="1200" height="675" loading="lazy" /></figure>

<h2>Writing and thinking: the general assistants</h2>
<p>ChatGPT, Claude and Gemini are the Swiss-army knives: proposal drafts, email rewrites, summarising a client's 40-page brief, explaining an unfamiliar industry before a call, debugging, brainstorming. All have capable free tiers. The craft is in <i>how</i> you use them — give context, iterate, and never ship a first draft unreviewed. For client-facing writing, the rule from <a href="/blog/personalized-cold-email">the cold email guide</a> holds doubly: AI drafts, you make it true.</p>

<h2>Design and content: good enough became good</h2>
<p>Canva's AI features, image generators and short-video tools have put passable design in everyone's hands — which means "passable" is no longer a service clients pay much for. If design is your trade, these are accelerators for the repetitive layer while your taste stays the product. If it isn't, they cover your own marketing: a portfolio, proposals and LinkedIn posts that don't look homemade.</p>

<h2>Meetings and admin: the quiet wins</h2>
<p>Meeting transcribers that turn client calls into notes and action items kill the "what did we agree?" dispute before it starts — pair one with written confirmations and your <a href="/blog/freelance-contract-terms">contract terms</a>. Assistants inside email and calendars tighten the admin hours that never show up on an invoice. Unglamorous, and often the best minutes-saved-per-rupee in the stack.</p>

<h2>Finding clients: where AI meets the pipeline</h2>
<p>The slowest part of freelancing was never the work — it is finding the next client: hours of searching, reading company sites, and writing messages that mostly go unanswered. This is the category <a href="/">DealInSec</a> is built for: you describe your ideal client once, Client Radar searches and reads companies against that profile and shows dated signals with sources, and drafts cite the evidence found. You approve and send everything yourself, from your own email — because the honest boundary of the whole category is that <b>AI compresses the search and the research; it cannot and should not replace the relationship</b>. The system it plugs into is <a href="/blog/how-to-find-clients-as-a-freelancer-in-india">the client-finding system</a>.</p>

<h2>How to choose without drowning</h2>
<ul>
<li><b>One tool per real weekly pain.</b> Not one per YouTube recommendation.</li>
<li><b>Free tier first.</b> Upgrade when you hit the limit weekly, not before.</li>
<li><b>Check the claims.</b> "Saves you time on X" is checkable in a trial; "gets you clients / 10x your income" is not — treat it as the warning label it is.</li>
<li><b>Mind the data.</b> Client work is confidential; check what a tool stores and trains on before pasting a client's business into it.</li>
</ul>

__CTA__

<p>The freelancers winning with AI in 2026 aren't the ones with the most subscriptions — they're the ones who automated the slow parts of the same old fundamentals: find the right clients, do good work, get paid properly.</p>`.replace(
      "__CTA__",
      ctaInline(
        "AI help for the slowest part",
        `Nibo finds and researches, and Mika writes the first message, against your ideal-client profile — with sources shown, and you sending every message yourself. Free plan, no card; paid plans from ₹${PRICING.starterMonthlyInr}/month in India.`,
        SIGNUP,
        "Start free →",
      ),
    ),
  },

  /* ── Product guides for beginners (16 Nov 2026): real screens of the app, example data only ─────────────── */

  {
    slug: "how-to-use-dealinsec-beginner-guide",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-16",
    related: ["client-research-with-client-radar", "freelance-lead-pipeline-beginners", "outreach-with-dealinsec-approve-and-send", "how-to-find-clients-as-a-freelancer-in-india"],
    title: "How to Use DealInSec as a Beginner Freelancer: From Sign-Up to Your First Client",
    metaTitle: "How to Use DealInSec: Beginner's Guide (2026)",
    description:
      "How to use DealInSec as a beginner: sign up free, describe your ideal client, let Client Radar research companies, send your first message and track the lead.",
    date: "2026-11-16",
    readMins: 9,
    excerpt:
      "New to DealInSec? Here is the whole loop with real screens: describe who you want, review the companies Client Radar finds, approve a message, send it from your own email, and turn the yes into a quotation, agreement and invoice, free.",
    hero: { src: "/blog/app-radar-search.webp", alt: "DealInSec Client Radar: the six-step strip and the search box asking who you want as clients", w: 1600, h: 631 },
    faq: [
      {
        q: "Do I need a credit card to start using DealInSec?",
        a: "No. The free plan is permanent and needs no card. It includes 1 Client Radar search, 3 companies researched in full and 3 AI drafts every 30 days, the lead pipeline, and the whole deal-to-invoice flow with no monthly cap.",
      },
      {
        q: "How long does it take to get the first result?",
        a: "About ten minutes from sign-up: two minutes to describe who you want, a few minutes while Client Radar researches companies, and the rest reading the evidence and approving a first message. Replies, of course, take as long as clients take.",
      },
      {
        q: "Does DealInSec send the messages for me?",
        a: "No. It drafts, you read it, and you send it. Once you connect your own email with an app password in Settings, an email goes out from your own address when you press Send; WhatsApp, LinkedIn and the other channels you send from those apps yourself. Nothing is ever sent without you.",
      },
      {
        q: "Is DealInSec only for freelancers in India?",
        a: "It is built first for India (rupee pricing, UPI, GST-aware documents) but Client Radar searches companies anywhere, and the free plan is open in every country.",
      },
    ],
    body: `<p class="lead">If you have never used a client-finding tool before, DealInSec is built so the first hour makes sense without a manual. This guide walks the whole loop once, with the real screens: sign up, describe who you want, review what Client Radar finds, approve a message, send it yourself, and turn a yes into a deal.</p>

<div class="answer"><p><b>Quick answer:</b> create a free account, type who you want as clients in plain words, run one Client Radar search, save the companies whose evidence convinces you as leads, read the first message Mika drafts, and send it from your own email. From there the Leads page tells you what to do next, every day.</p></div>

<h2>Step 1: Create a free account (2 minutes)</h2>
<p>Go to the sign-up page and use Google or an email address. There is no card step, no trial clock and nothing to cancel later: the free plan is permanent.</p>
${"__SHOT_SIGNUP__"}
<p>Right after sign-up, DealInSec asks what you want to do first and what kind of work you do. Answer honestly rather than aspirationally; this sets the wording of your documents and the first screen you see. You can change it any time in Settings.</p>
${"__SHOT_ONBOARDING__"}

<h2>Step 2: Know your way around Home</h2>
<p>Home is a to-do list, not a dashboard. The left side says what needs you today: follow-ups due, approved messages waiting to be sent, new leads to review. The right side has the three starting points and shows how much of your plan's allowance is left.</p>
${"__SHOT_HOME__"}

<h2>Step 3: Describe who you want as clients</h2>
<p>Open <b>Client Radar</b> and type it the way you would say it to a friend: <i>dentists in Siliguri</i>, <i>SEO agencies in the US with 5 to 30 people</i>, <i>cafes in Pune without a website</i>. Local shops in a city are looked up on Google Maps; companies anywhere are found on the web. Before anything runs, DealInSec reads the profile back to you and you confirm it, so a search never starts on a misunderstanding.</p>
<p>The line under the search box tells you what a search costs you: the free plan includes ${OB.free.monthlySearches} search every ${OUTBOUND_WINDOW_DAYS} days, with ${OB.free.monthlyProspects} companies researched in full. A search that stops before it searches the web is not counted. <a href="/blog/client-research-with-client-radar">How the research works</a> is its own guide.</p>

<h2>Step 4: Review the prospects, not just the list</h2>
<p>Every company a search found appears under Prospects with the evidence behind it: a fit score against your profile, dated reasons to reach out with their source, named decision makers where the company publishes them, and a readiness label. Nothing on this page contacts anyone.</p>
${"__SHOT_PROSPECTS__"}
<p>Open the ones that look right, read the evidence, and save the convincing ones to Leads. Reject the rest with a reason; rejected companies do not come back in later searches.</p>

<h2>Step 5: Work the Leads page</h2>
<p>Leads is your pipeline: New, Researching, Qualified, Contacted, Replied, Meeting, Proposal, Won. Follow-ups that are due sit at the top, and your ideal-client line is always visible so you can see whether the pipeline still matches it.</p>
${"__SHOT_LEADS__"}
<p>Each lead has one <b>next best action</b> at the top of its page, a stage bar, and a score out of 100 with the unknown points shown rather than hidden. You never have to decide what to do next from memory. The pipeline is covered in <a href="/blog/freelance-lead-pipeline-beginners">leads for beginners</a>.</p>
${"__SHOT_NEXT_STEP__"}

<h2>Step 6: Approve the message, send it yourself</h2>
<p>Press <b>Write outreach</b> on a lead and Mika, the AI helper who writes, writes a first message only from facts that were verified about that company. Read it beside the evidence, edit it, approve it. Then send it from your own email app (one click opens it with the email filled in), or copy it to WhatsApp, LinkedIn, Instagram, X or Messenger, and press <b>I sent it</b>. A follow-up reminder is created; DealInSec never sends a follow-up by itself.</p>
${"__SHOT_SEND__"}
<p>Why the extra click? Because a message from your own address, in your own name, gets replies that a message from a tool does not, and because your email reputation stays yours. The whole approach is in <a href="/blog/outreach-with-dealinsec-approve-and-send">outreach without spam</a>.</p>

<h2>Step 7: Turn the yes into a deal, free</h2>
<p>When a lead says yes, press <b>Mark won and create deal</b>. The deal holds the quotation your client accepts online, the agreement they sign online, the invoices and what has been paid. This half of DealInSec is free on every plan with no monthly cap, including the free one.</p>
${"__SHOT_DEALS__"}

<h2>What to do every week after that</h2>
<ol>
<li>Open Home and clear the Today list: follow-ups, approved messages, new leads.</li>
<li>Run one or two searches with a slightly different wording and compare what comes back.</li>
<li>Reject leads honestly so the pipeline stays real. A pipeline of 9 true leads beats 90 maybes.</li>
<li>When the allowance runs out, either wait for it to free up, take Starter (₹${PRICING.starterMonthlyInr} a month, up to ${OB.starter.monthlyProspects} researched client leads) or Pro (₹${PRICING.proMonthlyInr} a month, up to ${OB.pro.monthlyProspects} researched client leads and ${OB.pro.monthlyDrafts} drafts every ${OUTBOUND_WINDOW_DAYS} days), or buy a one-time top-up pack for just the next few searches.</li>
</ol>

__CTA__

<p>None of this promises a client, and DealInSec never will. What it promises is that every week a few more right-fit companies hear from you, for reasons specific to them, and that nothing you started goes quiet by accident.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Start the loop today",
        `Free plan, no card: ${OB.free.monthlySearches} Client Radar search and ${OB.free.monthlyDrafts} AI drafts every ${OUTBOUND_WINDOW_DAYS} days, the lead pipeline, and the deal-to-invoice flow with no cap.`,
        SIGNUP,
        "Create a free account →",
      ),
    )
      .replace("__SHOT_SIGNUP__", shot("app-signup", "DealInSec sign-up page beside the three steps: find clients, win deals, get paid", 1600, 1000, "Sign-up: Google or email, no card."))
      .replace("__SHOT_ONBOARDING__", shot("app-onboarding", "Onboarding question: what would you like to do first, with find new clients selected", 1600, 1000, "The first question sets your starting screen."))
      .replace("__SHOT_HOME__", shot("app-home-start", "Home's Start here panel: find clients, ask Nibo or Mika, create a client deal, and the plan allowance", 805, 840, "Home: three starting points and what is left of your allowance."))
      .replace("__SHOT_PROSPECTS__", shot("app-radar-prospects", "Prospects counts: companies found, ready in your workspace, needing evidence, with a named decision maker", 1600, 200, "Prospects: every company a search found, with its status."))
      .replace("__SHOT_LEADS__", shot("app-leads-pipeline", "Leads page: pipeline stages from New to Lost with counts, and the ideal-client line", 1600, 375, "Leads: the pipeline, with your ideal client always in view."))
      .replace("__SHOT_NEXT_STEP__", shot("app-lead-next-step", "A lead's next best action, its stage bar from New to Won, and the Mark won and create deal button", 1600, 602, "Every lead has one next best action."))
      .replace("__SHOT_SEND__", shot("app-outreach-send", "Send it yourself panel: copy or open in the email app, I sent it, and the follow-up reminder", 678, 774, "You press send; DealInSec records it."))
      .replace("__SHOT_DEALS__", shot("app-deals-empty", "Deals page with the Create deal button", 1600, 1000, "Deals: quotation, agreement, invoice. Free on every plan.")),
  },

  {
    slug: "client-research-with-client-radar",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-16",
    related: ["how-to-use-dealinsec-beginner-guide", "how-to-research-a-company-before-outreach", "freelance-lead-pipeline-beginners", "ai-tools-for-freelancers"],
    title: "Client Research for Freelancers: How Client Radar Finds Companies That Need You",
    metaTitle: "Client Research With Client Radar: How It Works",
    description:
      "Client research with Client Radar: how a search reads each company's own website, finds dated reasons to reach out with sources, and labels guesses plainly.",
    date: "2026-11-16",
    readMins: 8,
    excerpt:
      "A Client Radar search is not a list download. It searches the web for companies that fit you, reads each one's website, finds dated reasons to write now, and shows the source of every fact. Here is what it does, what it refuses to guess, and where it stops.",
    hero: { src: "/blog/app-radar-results.webp", alt: "Client Radar results: plan allowance, and how many companies found were real, fitting and ready to contact", w: 1600, h: 662 },
    faq: [
      {
        q: "Where does Client Radar get its companies from?",
        a: "From web search against the profile you confirmed, and from Google Maps for local businesses in a city. It is not a contact database: it finds companies live, then reads their own websites. Contact details appear only where a company publishes them or a connected data provider returns them.",
      },
      {
        q: "What is a 'dated reason to reach out'?",
        a: "Something recent and specific the company itself published or that was reported about it: a new product, a hiring post, an expansion, a steady run of blog posts on a topic you serve. Each one carries its date and source, so you can judge whether it is still true before you mention it.",
      },
      {
        q: "Why does a search find fewer than ten companies?",
        a: "Because a search keeps only companies that pass its checks: a real, reachable website and a fit with your profile. Ten slots are the ceiling, not a promise. A search that finds four good companies is doing its job.",
      },
      {
        q: "How many searches do I get?",
        a: "The free plan includes 1 every 30 days and Pro 20, each up to 10 companies, with at most 5 a day. A search that stops before searching the web is not counted. Top-up packs add one-time searches when the allowance is used up.",
      },
    ],
    body: `<p class="lead">Most "lead generation" tools hand you a spreadsheet of names and leave the hard part, knowing why you should write to any of them, to you. Client Radar does the research first and the list second. This guide shows what a search does step by step, what it refuses to invent, and how to read what comes back.</p>

<div class="answer"><p><b>Quick answer:</b> you describe who you want, confirm the profile DealInSec reads back, and a search looks for companies that match, opens each company's own website, extracts what it does and who runs it, looks for recent dated signals, scores the fit, and shows every fact with its source and date. Guesses are labelled as guesses. You decide who becomes a lead.</p></div>

<h2>The six steps of a search</h2>
<p>The strip at the top of Client Radar is the whole method: describe who you want, confirm the profile, research, review prospects, add to Leads and prepare a first message, approve and send from your own email. Each search walks those steps and stops wherever you tell it to.</p>
${"__SHOT_SEARCH__"}

<h3>1. Describe, then confirm</h3>
<p>Write it the way you would say it. "D2C skincare brands in Bengaluru doing their first serious e-commerce push" is a profile; "I do web design" is not. DealInSec turns your sentence into a structured profile (industry, size, geography, the problem you fix) and shows it to you. Nothing runs until you confirm it, so a vague sentence costs you a correction, not a search.</p>

<h3>2. Find candidates</h3>
<p>For companies anywhere, the search queries the web with several phrasings of your profile and collects candidate companies. For local businesses in a city (dentists in Siliguri, coaching institutes in Kota), it lists matching businesses from Google Maps with their address, phone, website if listed and a link to the listing. Those listings are shown for that search and not stored; you choose which websites to research.</p>

<h3>3. Read each company's own website</h3>
<p>This is the step that separates research from a list. For every candidate, Client Radar opens the company's site and reads what it sells, who it sells to, its size signals, its team or founder pages, and recent posts. A company with no real, reachable website is set aside rather than padded out.</p>

<h3>4. Look for a dated reason to write now</h3>
<p>Good outreach says why now. The search looks for recent, dated events: a product launch, a hiring post for a role near your service, an expansion, a publishing pattern. Each one carries its date and its source link. An undated signal is shown as undated, not dressed up as news.</p>

<h3>5. Find the decision maker, honestly</h3>
<p>Where the company publishes a founder, CEO or head of the relevant function, the search names them with the page it found them on. Where it does not, the field stays empty. Email addresses are shown when they are on the company's site or a connected contact provider returns them; DealInSec never generates an address by pattern-guessing and calls it verified.</p>

<h3>6. Score and label</h3>
<p>Each company gets a fit score against your profile and a readiness label: ready, needs evidence or review, excluded. Anything inferred (a likely pain, a possible opportunity) is marked as a guess. You can see how many points of the score are unknown rather than being shown a confident number built on air.</p>

<h2>Reading the results</h2>
<p>The Results tab is the honest scoreboard of your searches: how many companies were found, how many had a real reachable website, how many fit, how many are ready to contact, and who you can actually reach.</p>
${"__SHOT_RESULTS__"}
<p>Read those bars as a funnel, not a failure. If few companies fit, your profile may be too wide or the phrasing may be pulling in the wrong kind of business; change one word and search again. If many fit but few are ready, the evidence is thin and a deeper research pass on the best ones is the next step.</p>

<h2>What Client Radar will not do</h2>
<ul>
<li><b>It does not guarantee contacts.</b> Some markets publish little. A company with no public way in is still shown, with that fact visible.</li>
<li><b>It does not invent intent.</b> "Publishes a lot of blog posts" is a signal, not proof that they want to buy anything.</li>
<li><b>It does not keep Google Maps listings.</b> Local results exist for that search; you save what you want as a lead under the name you give it.</li>
<li><b>It does not search without limits.</b> Searches are counted over a rolling ${OUTBOUND_WINDOW_DAYS} days (free ${OB.free.monthlySearches}, Pro ${OB.pro.monthlySearches}), at most five a day, because each one really reads the web and costs real money to run.</li>
</ul>

<h2>How to get more from each search</h2>
<ol>
<li><b>One market per search.</b> "Digital marketing agencies in the US with 5 to 30 people" beats "agencies".</li>
<li><b>Save the profile.</b> A saved ideal client can be reused with one click and tells the drafting step how to describe you.</li>
<li><b>Reject with a reason.</b> Rejected companies never come back, and the reason sharpens the next search.</li>
<li><b>Export when you want a spreadsheet.</b> Every prospect, with its evidence, exports to CSV. The research is yours.</li>
</ol>

__CTA__

<p>The manual version of this, 15 to 30 minutes per company, is exactly why most freelancers skip research and why cold outreach has a bad name. Doing it properly for ten companies at once is the whole point.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Run your first search",
        `Describe who you want in one sentence. Free plan: ${OB.free.monthlySearches} search every ${OUTBOUND_WINDOW_DAYS} days with ${OB.free.monthlyProspects} companies researched in full, sources shown.`,
        SIGNUP,
        "Start free →",
      ),
    )
      .replace("__SHOT_SEARCH__", shot("app-radar-search", "Client Radar's search box with example prompts, saved ideal client button, and the allowance line", 1600, 631, "Type it the way you would say it; the profile is read back before anything runs."))
      .replace("__SHOT_RESULTS__", shot("app-radar-results", "Results: found, real reachable website, fits what you asked for, ready to contact, and who you can reach", 1600, 662, "Results: the funnel from found to reachable, in numbers.")),
  },

  {
    slug: "freelance-lead-pipeline-beginners",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-16",
    related: ["how-to-use-dealinsec-beginner-guide", "outreach-with-dealinsec-approve-and-send", "client-research-with-client-radar", "how-to-find-clients-as-a-freelancer-in-india"],
    title: "Leads for Beginners: Turn Research Into a Pipeline You Actually Work",
    metaTitle: "Freelance Lead Pipeline for Beginners (DealInSec)",
    description:
      "A freelance lead pipeline for beginners: the eight stages on DealInSec's Leads page, the next action on every lead, the lead score and follow-up dates.",
    date: "2026-11-16",
    readMins: 7,
    excerpt:
      "A lead is a company you decided to pursue. This guide explains the stages from New to Won, why every lead shows one next action, how the score is built, and how to keep the list honest so it keeps producing.",
    hero: { src: "/blog/app-leads-pipeline.webp", alt: "DealInSec Leads page: pipeline stages with counts, and the ideal-client line", w: 1600, h: 375 },
    faq: [
      {
        q: "What is the difference between a prospect and a lead in DealInSec?",
        a: "A prospect is a company a search found; nothing happens to it. A lead is a prospect you chose to pursue, or added by hand or by import. Leads have a stage, a next step and follow-up reminders; prospects do not.",
      },
      {
        q: "What do the lead stages mean?",
        a: "New (just added), Researching (you are checking the evidence), Qualified (it fits and is worth writing to), Contacted (your first message went out), Replied, Meeting, Proposal, Won. Lost sits beside them for the ones that said no or went quiet.",
      },
      {
        q: "Can I delete a lead?",
        a: "Yes. A deleted lead leaves the pipeline and its counts but is kept, so it can be restored later from the deleted view. Rejecting a prospect with a reason is the better move when the company simply does not fit; rejected companies are not shown again.",
      },
      {
        q: "Does DealInSec follow up with leads automatically?",
        a: "No. Follow-ups are reminders for you, due on a date. The message, the channel and the send are yours.",
      },
    ],
    body: `<p class="lead">Most freelance pipelines do not die of rejection. They die of forgetting: a prospect said "ask me next month", and nobody asked. The Leads page exists so that never happens, and so that at any moment you know the one thing to do next.</p>

<div class="answer"><p><b>Quick answer:</b> save only companies whose evidence convinced you, move each lead through eight stages, do the next best action shown at the top of its page, finish follow-ups on the day they are due, and mark the no's as Lost. The rule: no lead without a written next step.</p></div>

<h2>The pipeline at a glance</h2>
${"__SHOT_PIPELINE__"}
<p>The strip shows every stage with its count, and the bar above it shows the mix. Under it, your ideal-client line stays visible so you can see whether what you are chasing still matches what you set out to find. Below that come the follow-ups due, then the list.</p>

<h2>The eight stages, and when to move</h2>
<ol>
<li><b>New.</b> Just saved from Client Radar, imported, or added by hand. Do not write yet.</li>
<li><b>Researching.</b> You are reading the facts tab: what they do, who runs it, the dated signals and their sources.</li>
<li><b>Qualified.</b> It fits, there is a reason to write now, and you know who to write to. This is the only stage from which a first message should go.</li>
<li><b>Contacted.</b> Your message went out, from your own address, and you marked it sent. A follow-up reminder was created.</li>
<li><b>Replied.</b> Any reply at all. DealInSec never reads your inbox: when they reply, press "They replied" or paste the reply on the message page, and the lead moves here.</li>
<li><b>Meeting.</b> A call or a visit is agreed.</li>
<li><b>Proposal.</b> You sent a quotation. In DealInSec that happens through <b>Mark won and create deal</b> or through a deal you start from the lead.</li>
<li><b>Won.</b> They said yes. <b>Lost</b> is beside the stages for the no's; use it without shame, a clean Lost column is what makes the rest of the numbers true.</li>
</ol>

<h2>One next action, always</h2>
${"__SHOT_NEXT_STEP__"}
<p>The top of every lead page says what to do now: send the approved message, finish the follow-up, review new evidence, move the stage. You never have to work out the next step from memory or scroll a timeline. Under it, the stage bar and the move buttons; under those, the score.</p>

<h2>How the score is built</h2>
<p>Each lead has a score out of 100 made of parts: company fit against your profile, need or pain (what the evidence suggests they struggle with), buying signal (recent activity, labelled as activity, not intent), reachability and timing. The part that matters most for a beginner is the line beside it: how many of the 100 points are <i>unknown</i>. A 44 with 25 points unknown is a different lead from a 44 with everything checked. The score tells you where to look, not whom to love.</p>

<h2>Follow-ups: reminders, not robots</h2>
<p>Marking a message sent creates a follow-up with a due date. Due and overdue follow-ups appear at the top of Leads and in your Today list on Home. When the day comes, open the lead, read what you said last time, and write the follow-up yourself or ask Mika for a draft that refers to the first message. DealInSec never sends a follow-up on its own, and never will.</p>

<h2>Keeping the list honest</h2>
<ul>
<li><b>Reject prospects with a reason</b> before they become leads. The reason is remembered and the company is not shown again.</li>
<li><b>Mark Lost early.</b> Silence after two polite follow-ups is a no for now. Lost leads can be reopened if they come back.</li>
<li><b>Delete only mistakes.</b> A deleted lead leaves the pipeline but is kept and can be restored from the deleted view.</li>
<li><b>Edit the ideal client, not the leads,</b> when you notice the pipeline drifting. The line at the top of Leads is the thing to fix.</li>
</ul>

<h2>From lead to deal</h2>
<p>When a lead says yes, press <b>Mark won and create deal</b>. The deal is where the quotation, the online-signed agreement and the invoices live, and it is free on every plan with no cap. The lead keeps its history, so a year later you can still see what you found, what you wrote and what they said.</p>

__CTA__

<p>A pipeline of nine real leads with next steps beats a spreadsheet of ninety names. Start small, keep it true, and let the Today list run your mornings.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Build a pipeline you can trust",
        "Leads with a next step, follow-up reminders and a score that shows what it does not know. Free plan, no card.",
        SIGNUP,
        "Start free →",
      ),
    )
      .replace("__SHOT_PIPELINE__", shot("app-leads-pipeline", "Leads page header with the pipeline stages New, Researching, Qualified, Contacted, Replied, Meeting, Proposal, Won, Lost", 1600, 375, "The pipeline, the mix, and your ideal client in one view."))
      .replace("__SHOT_NEXT_STEP__", shot("app-lead-next-step", "A lead's next best action card with the stage bar and the Mark won and create deal button", 1600, 602, "The top of every lead: do this next.")),
  },

  {
    slug: "outreach-with-dealinsec-approve-and-send",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-16",
    related: ["personalized-cold-email", "cold-email-templates-for-freelancers", "how-to-use-dealinsec-beginner-guide", "freelance-lead-pipeline-beginners"],
    title: "Outreach Without Spam: How DealInSec Drafts, You Approve, You Send",
    metaTitle: "Outreach in DealInSec: AI Drafts, You Approve and Send",
    description:
      "Outreach in DealInSec without spam: AI drafts from verified facts, you approve every word, and you send it yourself from your own email, WhatsApp or LinkedIn.",
    date: "2026-11-16",
    readMins: 8,
    excerpt:
      "DealInSec never sends a message you did not approve, and never sends from an address that is not yours. Here is the drafting, approval and sending flow across six channels, and why the extra click gets more replies.",
    hero: { src: "/blog/app-outreach-counts.webp", alt: "Your outreach in DealInSec: leads ready, drafts ready, sent, replies, follow-ups due, interested, meetings", w: 1600, h: 506 },
    faq: [
      {
        q: "Which channels can I reach a lead on?",
        a: "Email, WhatsApp, LinkedIn, Instagram, X and Messenger. Every channel gets its own draft in the right length and tone. Email can go out from your own address once you connect it with an app password; the others you copy into the app you already use.",
      },
      {
        q: "What does the AI use to write the message?",
        a: "Only what was verified about the company: facts from its own website, dated signals with sources, and the ideal-client profile you saved in Settings for how to describe you. If the evidence is too thin, the draft says so instead of inventing a reason.",
      },
      {
        q: "Can DealInSec see whether my email was opened?",
        a: "No. DealInSec never reads your inbox or your other apps, so it only knows what you tell it: when they reply, press \"They replied\" or paste the reply on the message page. Opens and deliveries are not tracked.",
      },
      {
        q: "Is there an unsubscribe link?",
        a: "Emails you send with the Send button carry a signed unsubscribe link and the standard one-click unsubscribe headers. A person who opts out goes on your do-not-contact list, which is checked before anything is drafted.",
      },
    ],
    body: `<p class="lead">Cold outreach has a bad name because most of it is a template sprayed at a list by a tool. DealInSec is built the other way round: the research comes first, the draft is written from it, you approve the exact words, and the message leaves from your own account. This guide walks that flow.</p>

<div class="answer"><p><b>Quick answer:</b> open a qualified lead, press Write outreach, pick the channel, read the draft beside its evidence, edit it, approve it, then send it from your own email or messaging app and press "I sent it". A follow-up reminder is created. Nothing is sent by DealInSec on its own, ever.</p></div>

<h2>Six channels, one record</h2>
${"__SHOT_CHANNELS__"}
<p>Each lead's outreach page has a tab per channel. A WhatsApp draft is short and plain; a LinkedIn note fits the connection-request limit; an email has a subject line. Whichever you use, it is recorded on the same lead, so the timeline stays in one place.</p>

<h2>What goes into a draft</h2>
<p>Mika, the helper who writes, is given three things: the facts verified about the company (from its own website, with dates and sources), the ideal-client profile you saved in Settings (which is the only place a draft is allowed to describe you from), and your do-not-contact list. The draft names one true, recent thing about them, connects it to a problem you fix, and asks a small question. It does not attach a portfolio, open with your life story or ask for a call in the first line.</p>
<p>If the evidence is thin, the draft panel tells you before you spend a draft: no email found, nothing verified yet, or the allowance for AI drafts used up. You can always write your own message instead, which never counts against the allowance.</p>

<h2>Approve means approve</h2>
<p>A draft is a draft until you press Approve. Editing an approved message moves it back to draft, and you approve it again. The whole point is that the words that leave are the words you read. The "Improve" button rewrites in place and does not count as a new draft.</p>

<h2>Sending from your own account</h2>
${"__SHOT_SEND__"}
<p>For email, "Email app" opens your mail client with the address, subject and message filled in; you press send there. "Copy" puts the text on your clipboard for WhatsApp, LinkedIn or anything else. Then press <b>I sent it</b>, and the lead moves to Contacted with a follow-up reminder due in a few days.</p>
<p>In Settings → Email you can connect your own address with an app password (Gmail, Zoho or a business mailbox). Then a message you have read gets a Send button and goes out from your address, one email per press. DealInSec never reads your inbox, so when someone replies you press "They replied" or paste the reply on the message page.</p>

<h2>Why the extra click gets more replies</h2>
<ul>
<li>A founder replies to a person, not to a sending platform. Your address, your name, your signature.</li>
<li>Your domain's reputation stays yours. Nothing is blasted; nothing is batch-sent from a shared server.</li>
<li>Reading every message once more before sending catches the one wrong fact that would have cost the reply.</li>
</ul>

<h2>Follow-ups and campaigns</h2>
<p>Follow-ups are written for you. After an email you sent with the Send button, a short follow-up is written after 3 working days and one more 5 working days later; each waits for you to read it and press Send or Skip, and "They replied" stops them. Anyone who opts out goes on your do-not-contact list and is never drafted to again.</p>

<h2>The honest counts</h2>
<p>Your outreach page counts leads ready, drafts ready, sent, replies, follow-ups due, interested and meetings. On channels you send from yourself, DealInSec can only count what you record, and the page says so. There are no open rates to chase, because there are no tracking pixels in your messages.</p>

__CTA__

<p>Fewer, researched, personally sent messages beat volume every time, and they keep your name worth something. The tool's job is to make the good way the easy way.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Draft from evidence, send as yourself",
        `Free plan: ${OB.free.monthlyDrafts} AI drafts every ${OUTBOUND_WINDOW_DAYS} days across six channels; Pro ${OB.pro.monthlyDrafts}. Your own message never counts.`,
        SIGNUP,
        "Start free →",
      ),
    )
      .replace("__SHOT_CHANNELS__", shot("app-channels", "Channel tabs on a lead's outreach page: Email (approved), WhatsApp, LinkedIn, Instagram, X, Messenger", 1600, 76, "One draft per channel, in the right length."))
      .replace("__SHOT_SEND__", shot("app-outreach-send", "Send it yourself: copy or open in the email app, then I sent it; follow-ups are reminders only", 678, 774, "Approved, not sent: the message waits for you.")),
  },

  {
    slug: "ai-team-nibo-mika-zee-beginners-guide",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-20",
    related: ["how-to-use-dealinsec-beginner-guide", "ai-tools-for-freelancers", "client-research-with-client-radar", "outreach-with-dealinsec-approve-and-send"],
    title: "Nibo and Mika: What DealInSec's Two AI Helpers Actually Do for a Freelancer",
    metaTitle: "Nibo and Mika in DealInSec: The Two AI Helpers Explained",
    description:
      "DealInSec's two AI helpers explained: Nibo, the Lead Finder, researches clients, and Mika, the Message Writer, drafts a first message that you send yourself.",
    date: "2026-11-16",
    readMins: 5,
    excerpt:
      "Two helpers with clear jobs: Nibo finds clients, Mika writes the message. They ask before using one of your searches, and never send, pay or sign. Here is how to use them.",
    hero: { src: "/blog/app-nibo-chat.webp", alt: "Chat with Nibo, DealInSec's Lead Finder, offering example tasks such as finding dental clinics in Siliguri", w: 1600, h: 1000 },
    faq: [
      {
        q: "Do I have to use Nibo and Mika, or can I just use Client Radar and Leads?",
        a: "You can ignore them entirely. Client Radar and Leads work on their own. Nibo and Mika are the conversational way to do the same things: ask Nibo for a search in a sentence, ask Mika to write the first message.",
      },
      {
        q: "What can they never do?",
        a: "Send a message, pay anything, sign anything, delete your records, or spend your allowance without asking. A search that uses your allowance comes to you for a yes first.",
      },
      {
        q: "How many helper tasks do I get?",
        a: `The free plan includes ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days and Pro ${LG.pro.monthlyRuns}. A chat that only answers a question is cheap; a task that runs a search also uses a Client Radar search from your plan.`,
      },
      {
        q: "Is there a third helper, Zee?",
        a: "Not any more. In November 2026 DealInSec was made simpler: Zee's daily briefings, voice calls, team huddles and scheduled tasks were taken out, so the product is two helpers and one job, which is getting you clients.",
      },
    ],
    body: `<p class="lead">If "AI helpers" sounds like marketing, here is the plain version. DealInSec has two, each with one job, and the only reason they exist is so a freelancer can say what they want in a sentence instead of learning a tool.</p>

<div class="answer"><p><b>Quick answer:</b> Nibo, the Lead Finder, finds potential clients and researches them, saving the qualified ones to Leads with evidence. Mika, the Message Writer, writes one first message for each lead from verified facts. You read it, copy it or open it in Gmail or WhatsApp, and send it yourself. They ask before using one of your searches, and never send, pay or sign.</p></div>

<h2>Nibo, the Lead Finder</h2>
<p>Tell Nibo who you want in plain words: <i>find ten dental clinics in Siliguri that could use a better website</i>. Nibo runs a Client Radar search (it uses one search from your plan, and tells you so before it starts), reads the companies' websites, and saves the ones that fit to Leads with the evidence attached. It can also start from a saved client profile, so a repeat search is one message.</p>
${"__SHOT_NIBO__"}

<h2>Mika, the Message Writer</h2>
<p>Mika writes the first message. Every draft is built only from what was verified about that company and from the ideal-client profile you saved in Settings, which is the one place Mika is allowed to describe you from. Open the lead, press <b>Write message</b>, read the draft and change anything you like. Then press <b>Copy message</b>, or open it in Gmail or WhatsApp with the text filled in. Nothing leaves until you send it yourself.</p>

<h2>What "asks first" means</h2>
<p>Anything that spends your allowance shows up as a question before it happens, with the cost in plain words. Nibo will tell you "this will use 1 of your searches" and wait for your yes.</p>

<h2>What they never do</h2>
<ul>
<li>Send an email, a WhatsApp message or anything else.</li>
<li>Pay, refund, sign or accept anything.</li>
<li>Delete records or edit your documents.</li>
<li>Promise a client. A helper that finds four fitting companies will say four, not ten.</li>
</ul>

<h2>How to use them in your first week</h2>
<ol>
<li>Day 1: ask Nibo for one search in your own words. Read what it saved to Leads and why.</li>
<li>Day 2: pick two qualified leads and press Write message on each. Edit, copy, and send from your own email or WhatsApp.</li>
<li>After that: repeat with a new search whenever you want more clients. That is the whole habit.</li>
</ol>
<p>The allowances are the same ones the rest of the app uses: ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days on the free plan, ${LG.pro.monthlyRuns} on Pro, with Nibo's searches drawn from your Client Radar allowance.</p>

__CTA__

<p>The two of them are not a replacement for you. They are the slow parts, done in the background, so your time goes on reading evidence and talking to clients.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Say it in a sentence",
        `Nibo finds, Mika writes. Free plan: ${LG.free.monthlyRuns} helper tasks every ${LEAGUE_WINDOW_DAYS} days, and nothing is ever sent for you.`,
        SIGNUP,
        "Meet Nibo and Mika →",
      ),
    ).replace("__SHOT_NIBO__", shot("app-nibo-chat", "Chat with Nibo, the Lead Finder, offering example tasks such as finding dental clinics in Siliguri", 1600, 1000, "Nibo: say who you want; the search runs with your approval.")),
  },

  {
    slug: "what-makes-dealinsec-different",
    cluster: "finding-clients",
    region: "IN",
    updated: "2026-11-16",
    related: ["how-to-use-dealinsec-beginner-guide", "best-freelancing-sites-in-india", "ai-tools-for-freelancers", "what-is-deal-management-software"],
    title: "DealInSec vs Lead Databases, Marketplaces and Big CRMs: What Is Actually Different",
    metaTitle: "What Makes DealInSec Different From Other Tools",
    description:
      "What makes DealInSec different from lead databases, freelance marketplaces, sales CRMs and chatbots, and when one of those is the better choice for you.",
    date: "2026-11-16",
    readMins: 8,
    excerpt:
      "Not a contact database, not a marketplace, not a CRM for a 40-person sales team. DealInSec researches companies with sources, drafts for your approval, and gives you the quotation-to-invoice flow free. Here is where it is different and where other tools win.",
    hero: { src: "/blog/app-landing.webp", alt: "DealInSec landing page: Find clients. Win deals. Get paid., beside a real Client Radar screen with example data", w: 1600, h: 1000 },
    faq: [
      {
        q: "Is DealInSec a database of contacts like Apollo or Lusha?",
        a: "No. Those sell access to a stored list of people and emails. DealInSec finds companies live against your profile, reads their own websites, and shows contact details only where the company publishes them or a connected provider returns them. It gives you reasons and evidence, not a list.",
      },
      {
        q: "Is DealInSec a freelance marketplace?",
        a: "No. It does not list jobs or take a commission. It helps you find and contact clients directly, so the relationship, the price and the record are yours.",
      },
      {
        q: "How is it different from HubSpot or Zoho CRM?",
        a: "Those are built for sales teams managing a pipeline they already have. DealInSec starts earlier (finding the companies and the reason to write) and ends later (the signed agreement and the invoice), for one person or a team, at ₹999 a month in India with a permanent free plan.",
      },
      {
        q: "Why not just use ChatGPT to write cold emails?",
        a: "You can, and the words may be fine. What a chatbot cannot do is research the company with sources and dates, remember which facts were verified, keep the lead's history, remind you to follow up, and turn the yes into a quotation and invoice. DealInSec's drafts are written only from verified facts, and the whole loop is one record.",
      },
    ],
    body: `<p class="lead">Every tool in this space claims to "find clients with AI". Before you pay for any of them, including this one, it helps to know what category each one is really in. Here is where DealInSec sits beside the four kinds of tool a freelancer in India usually compares it with, and where each of those is the better choice.</p>

<div class="answer"><p><b>Quick answer:</b> DealInSec is research first, list second: it finds companies live against your profile, reads their websites, shows every fact with its source and date, drafts outreach only from verified facts for you to approve and send yourself, keeps the lead's history, and gives you the quotation, online-signed agreement and invoice free. It is for freelancers, consultants and agencies of one to ten people, priced in rupees, with a permanent free plan, two paid plans and one-time top-up packs.</p></div>

<h2>1. Against a contact database (Apollo, Lusha, Snov and the like)</h2>
<p>A database sells you stored people: names, titles, emails, phone numbers, filtered by industry and size. It is fast and wide, and if your job is to send thousands of emails a month to a defined title, it is the right tool.</p>
<p>DealInSec does the opposite job. It starts from <i>who you want</i>, finds companies live, reads each one's own website, and looks for a dated reason to write now. Contact details appear only where the company publishes them or a connected provider returns them, and an inferred address is never called verified. You get fewer names and a reason for each. For a freelancer sending ten researched messages a week, that is the right trade; for a sales team sending ten thousand, it is not.</p>

<h2>2. Against a marketplace (Upwork, Fiverr, Freelancer)</h2>
<p>A marketplace brings the clients to a page and takes a cut. For early work and a first portfolio it can be the fastest start. The costs are the ones every Indian freelancer knows: price competition with the whole world, a client relationship the platform owns, and a pipeline that can empty when a ranking changes.</p>
<p>DealInSec is for the direct route: you choose the companies, you write, you own the relationship and the price. It does not list jobs and takes no commission. The honest version of this comparison is that most freelancers do both for a while, and move their weight toward direct clients as the pipeline fills. More in <a href="/blog/best-freelancing-sites-in-india">best freelancing sites in India</a>.</p>

<h2>3. Against a sales CRM (HubSpot, Zoho, Pipedrive)</h2>
<p>A CRM assumes the leads already exist and manages the team working them: pipelines, sequences, dashboards, seats. For a company with a sales team, those are excellent and DealInSec is not trying to replace them.</p>
<p>For one person or a small studio, a CRM starts too late and stops too early. DealInSec starts with finding the companies and the reason to write, and continues past the yes into the <a href="/blog/how-to-manage-a-deal-from-quotation-to-invoice">quotation, the online-signed agreement and the invoice</a>, which are free on every plan with no monthly cap. One record runs from "found" to "paid". Pro includes up to three team members (Agency ten), with the Owner creating each role's permissions, and it is deliberately not built for forty seats.</p>

<h2>4. Against a chatbot (ChatGPT, Gemini, Claude)</h2>
<p>A chatbot writes a good cold email if you give it good facts. Most people do not have the facts, which is why chatbot cold emails sound the same. DealInSec's drafts are written only from what was verified about the company, with the sources attached, by a coworker that will refuse to invent a reason. Then it remembers the draft, the approval, the send, the follow-up and the reply on one lead, and nothing is sent until you approve it. The words are the easy part; the research and the record are the product.</p>

<h2>Pricing that matches a freelancer's month</h2>
${"__SHOT_PRICING__"}
<ul>
<li><b>Free, permanently:</b> ${OB.free.monthlySearches} Client Radar search and ${OB.free.monthlyDrafts} AI drafts every ${OUTBOUND_WINDOW_DAYS} days, ${LG.free.monthlyRuns} helper tasks, the lead pipeline, local search on Google Maps, and the entire deal-to-invoice flow with no cap. No card, in every country.</li>
<li><b>Starter, ₹${PRICING.starterMonthlyInr} a month in India:</b> up to ${OB.starter.monthlyProspects} researched client leads, ${OB.starter.monthlyDrafts} drafts and ${LG.starter.monthlyRuns} helper tasks, for one person.</li>
<li><b>Pro, ₹${PRICING.proMonthlyInr} a month in India:</b> up to ${OB.pro.monthlyProspects} researched client leads, ${OB.pro.monthlyDrafts} drafts, ${LG.pro.monthlyRuns} helper tasks, up to three team members. One payment for one month through Razorpay (UPI, cards, netbanking), no auto-debit, nothing to cancel.</li>
<li><b>top-up packs:</b> one-time credits of extra searches or drafts for the month you need more. They never renew, they add capacity to the same features, and they unlock nothing else. A month that runs short does not force a bigger plan; a top-up covers it.</li>
<li><b>Agency, ₹${PRICING.agencyMonthlyInr.toLocaleString("en-IN")} a month in India:</b> up to ${OB.agency.monthlyProspects} researched client leads, ${OB.agency.monthlyDrafts} drafts and up to ten team members, for teams that prospect every week.</li>
</ul>
${"__SHOT_CREDITS__"}

<h2>What DealInSec is honest about</h2>
<ul>
<li>It does not guarantee clients, replies or meetings. No tool can.</li>
<li>It does not promise contact details. Some markets publish little; the page says so.</li>
<li>It never sends a message you did not approve, and never from an address that is not yours.</li>
<li>Gmail content is never sent to an AI model.</li>
<li>In-app invoices are not GST tax invoices, and the online signature is electronic acceptance with an audit record, not a certified digital signature.</li>
</ul>

<h2>Who should use something else</h2>
<p>A sales team of ten or more should take a real CRM and a database. A freelancer who only needs invoices should take an invoicing app, although the deal-to-invoice flow here is free if they ever want the rest. Someone who wants a tool to blast a list should look elsewhere; DealInSec is built so that is not possible.</p>

__CTA__

<p>The category, in one line: client-finding software for people who sell their own services, where the research is shown, the sending is yours, and the paperwork is free.</p>`.replace(
      "__CTA__",
      ctaInline(
        "See it on your own ideal client",
        `Free plan, no card. Paid plans from ₹${PRICING.starterMonthlyInr}/month in India when you want more; top-up packs for the months in between.`,
        SIGNUP,
        "Start free →",
      ),
    )
      .replace("__SHOT_PRICING__", shot("app-pricing", "DealInSec pricing page: a permanent free plan and paid plans priced in researched leads", 1600, 1000, "Start free. Upgrade when you need more. "))
      .replace("__SHOT_CREDITS__", shot("app-credits", "Credits and usage page: searches and drafts included in the plan, and top-up pack sizes with prices", 1600, 1000, "Credits & usage: what the plan includes and the packs beside it.")),
  },
  {
    slug: "bulk-outreach-is-killing-your-freelance-reputation",
    cluster: "finding-clients",
    region: "IN",
    related: ["personalized-cold-email", "cold-email-templates-for-freelancers", "how-to-get-clients-on-linkedin"],
    title: "Bulk Outreach and Automation Are Quietly Killing Freelancer Reputations",
    metaTitle: "How Bulk Outreach Kills a Freelancer's Reputation",
    description:
      "Bulk outreach and automation are hurting freelancer reputations: what mailbox providers, LinkedIn and clients now do about mass messages, and what works.",
    date: "2026-11-17",
    readMins: 9,
    excerpt:
      "The blast gets more messages out; it does not get more messages read. How spam complaints burn your domain, why LinkedIn bans the tools outright, and what identical AI proposals are doing to marketplaces.",
    hero: { src: "/blog/deal-thread-meeting.webp", alt: "A tense discussion around a laptop about automated outreach gone wrong", w: 1600, h: 1067 },
    faq: [
      {
        q: "Is cold email automation illegal or against the rules?",
        a: "Sending bulk unsolicited commercial email runs into real rules: large mailbox providers now require authenticated sending and one-click unsubscribe for bulk senders and tolerate only a tiny spam-complaint rate, and many countries regulate commercial email. Personal, one-to-one outreach to a relevant business is a different activity — but the moment software sends thousands of copies for you, you are a bulk sender, with a bulk sender's obligations and risks.",
      },
      {
        q: "Can LinkedIn ban my account for using automation tools?",
        a: "Yes. LinkedIn's own help pages say third-party software or extensions that scrape or automate activity are not allowed, and accounts caught using them face temporary or permanent restriction. Every 'safe limits' guide is published by a tool vendor, not by LinkedIn — the only setting LinkedIn calls safe is not using such tools at all.",
      },
      {
        q: "Why do my emails go to spam even when I write them myself?",
        a: "Spam filtering follows the domain and address, not the individual message. If your address or domain has a history of bulk sending, complaints or missing authentication (SPF, DKIM, DMARC), today's honestly written email inherits that history. That is the quiet cost of past blasting: it taxes every future message, including proposals and invoices.",
      },
      {
        q: "Does using AI to write outreach hurt reply rates?",
        a: "Used as a blaster, yes: surveys in 2026 report most professionals say they can spot templated, AI-sounding outreach and ignore or report it, and marketplace clients describe discarding batches of near-identical AI proposals. Used as a researcher and first-drafter — with a human reading, editing and approving each message — AI is just a faster pen. The dividing line is not AI; it is whether a person stands behind each send.",
      },
    ],
    body: `<p class="lead">Somewhere right now, a freelancer is paying a monthly fee for a tool that is destroying their business. It sends hundreds of "personalised" messages a day, and every one of them teaches another prospect, another spam filter and another platform that this person's name can be safely ignored. The pitch was reach. The product is a burned reputation — and unlike a campaign, a reputation does not reset next month.</p>

<div class="answer"><p><b>Quick answer:</b> Automated bulk outreach now fails on every layer at once: mailbox providers punish the sending domain when complaints pass a fraction of a per cent, LinkedIn prohibits automation tools outright and restricts accounts that use them, clients say they can spot templated AI messages and ignore them, and marketplaces are drowning in identical proposals. The sustainable alternative is fewer, researched, human-approved messages — volume you can stand behind with your own name.</p></div>

<h2>The inbox arms race nobody wins</h2>
<p>AI made writing a thousand outreach messages nearly free, so a flood of them arrived — and recipients adapted within months. A 2026 industry survey reported that about two-thirds of professionals say they can spot AI-written outreach and simply ignore it; several outreach platforms report cold-email reply rates sliding year after year as templated volume grows. Treat the exact numbers cautiously — most come from vendors — but the direction is not in dispute, and you can verify it in your own inbox: how many "Hope you're doing well, I came across your profile" messages did <i>you</i> answer this month?</p>
<p>Here is the part that matters for a freelancer: when a prospect decides a message is automated noise, the judgment does not attach to the tool. It attaches to the name at the bottom — yours.</p>

<figure class="hero-img"><img src="/blog/volume-trap.svg" alt="Diagram of the volume trap: a thousand automated messages lead to spam complaints, a burned email domain and even invoices landing in spam, while ten researched messages a week lead to replies, referrals and a reputation that compounds" width="1200" height="675" loading="lazy" /></figure>

<h2>Your domain remembers what you did last quarter</h2>
<p>Since 2024, the big mailbox providers have enforced published rules for bulk senders: authenticated mail (SPF, DKIM and DMARC), a working one-click unsubscribe, and — the sharp edge — a spam-complaint rate kept under roughly 0.3%, with well under that recommended. Three complaints per thousand messages. A blasted list of scraped addresses crosses that line casually, and the penalty is not applied to the campaign; it is applied to the <b>domain</b>.</p>
<p>For a freelancer this is far worse than it sounds, because you send everything from one address: the cold blast on Monday and the proposal on Wednesday and the invoice on Friday. Burn the domain's reputation with volume, and the client who <i>wants</i> to pay you is digging your invoice out of their spam folder. Deliverability people describe recovery in weeks or months of careful sending — not days. The maths of blasting assumes replies are the only outcome that matters; the real ledger includes every future email you will ever send.</p>

<h2>LinkedIn: the landlord prohibits it, whatever the tools promise</h2>
<p>Every LinkedIn automation tool publishes a "safe daily limits" guide. LinkedIn's own help centre publishes something shorter: third-party software and browser extensions that scrape or automate activity on the site are not allowed, and accounts using them face restriction — temporary or permanent. There is no officially safe setting for a prohibited activity; there are only tools that have not been caught yet, holding your professional identity as the collateral. For a freelancer whose profile is their storefront, portfolio and network in one place, "the account survived so far" is a remarkable thing to gamble.</p>
<p>The unautomatable version — a sharp profile, posts from real work, genuine comments, a handful of researched DMs — is slower and entirely yours to keep. It is laid out in <a href="/blog/how-to-get-clients-on-linkedin">how to get clients on LinkedIn</a>.</p>

<h2>Marketplaces: when every proposal is the same proposal</h2>
<p>Ask anyone who has posted a job on a freelance marketplace recently: batches of near-identical, AI-written proposals arrive within minutes, generic praise and all. Upwork's own advice pages now warn that over-reliance on AI drafting is a growing reason clients discard applications, and some clients have taken to planting trap instructions in job posts to catch proposal bots. Whatever volume once bought on a marketplace, it now buys membership in the pile that gets deleted unread — while the one proposal that quotes the actual brief reads like a signal flare.</p>

<h2>Reputation compounds — in both directions</h2>
<p>Freelancing runs on a small-world economy, and in India's service niches the world is smaller still: founders know founders, agency owners share WhatsApp groups, and "don't bother, it's a bot" travels as fast as a referral. Direct outreach done carelessly is not a neutral miss — it is a public signature on low-effort work, sent to the exact audience you wanted to impress. The same mechanism that makes referrals compound makes blast-damage compound. You cannot buy the reputation back; you can only outwork the memory, slowly.</p>

<h2>What works instead: volume you can stand behind</h2>
<p>None of this means outreach is dead — it means <i>unaccountable</i> outreach is dead. The version that still works is the one that always worked, now easier to do well:</p>
<ul>
<li><b>Research before writing, every time.</b> One true, recent, dated reason to contact this company — or you don't. The method is in <a href="/blog/how-to-research-a-company-before-outreach">how to research a company before outreach</a>.</li>
<li><b>Few and specific beats many and identical.</b> Ten researched messages a week, tracked with follow-up dates, out-earn a thousand blasts without touching your complaint rate — the templates in <a href="/blog/cold-email-templates-for-freelancers">the cold email templates guide</a> are built for exactly this pace.</li>
<li><b>A human approves every send.</b> AI is excellent at the slow parts — finding companies, reading their sites, drafting from evidence. The send button should still be yours, from your own address, one message at a time.</li>
<li><b>Respect the exit.</b> Honour a "no" permanently, keep a suppression list, and never make someone hunt for how to make you stop.</li>
</ul>
<p>This is, openly, the thesis DealInSec is built on: <a href="/">Client Radar</a> researches companies against your profile with sources and dates shown, drafts cite that evidence, allowances cap volume at a researched pace rather than a blasted one — and nothing sends unless you press send. Not because restraint is charming, but because the maths above says restraint is what still gets read.</p>

__CTA__

<p>The tools that promise scale are spending your reputation to hit their numbers. Spend it yourself, carefully, on messages you would sign in person — because you do.</p>`.replace(
      "__CTA__",
      ctaInline(
        "Outreach your name can survive",
        "Client Radar finds and researches right-fit companies with evidence shown; you approve and send every message yourself, at a pace your domain and reputation can carry.",
        SIGNUP,
        "Start free →",
      ),
    ),
  },
  // 20 Nov 2026: the GTA VI launch posts and the marketing / SEO / GEO cluster live in their own files.
  // (Later in the array = shown first on /blog for the same date, so the launch posts lead.)
  ...marketingPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") }),
  // 21 Nov 2026: "how much does SEO cost" and "can I do SEO myself", from the "how to rank my website" questions.
  ...seoQuestionPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") }),
  // 21 Nov 2026: "how to get clients as a ..." guides, one per service (server/tools/data/get-clients.ts).
  ...getClientsPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") }),
  ...newsPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") }),
  // SEO audit, 21 Nov 2026: twelve posts about one game were a fifth of the blog and mostly off its subject. The two
  // that teach a freelancing lesson with substance stay in search; the others stay online but are kept out of it.
  ...gta6Posts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") })
    .map((p) => (GTA_KEPT_IN_SEARCH.has(p.slug) ? p : { ...p, noindex: true }))
    .reverse(),
  // 21 Nov 2026: time-sensitive posts (core update, Black Friday, 15 Dec advance tax, year-end budgets).
  ...trendingPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →"), tpl }),
  // 21 Nov 2026: PPC vs SEO, the 80/20 rule and SEO scores (the rest of the "how to rank my website" question map).
  ...seoBasicsPosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →") }),
  // 26 Nov 2026: the copy-ready "get the advance" guides for the one-link product.
  ...advancePosts({ cta: (heading, sub) => ctaInline(heading, sub, SIGNUP, "Start free →"), tpl }),
];

/** Posts about DealInSec's client-finding features. While the one-link deal is the product (shared/flags.ts
 *  CLIENT_FINDER_HIDDEN) they send readers to the homepage (302: the switch can be turned back) and leave every list,
 *  the sitemap and llms.txt. General "how to get clients" advice stays: it is still true. */
export const RETIRED_PRODUCT_POSTS: ReadonlySet<string> = new Set([
  "ai-team-nibo-mika-zee-beginners-guide", "how-to-use-dealinsec-beginner-guide", "client-research-with-client-radar",
  "outreach-with-dealinsec-approve-and-send", "what-makes-dealinsec-different", "freelance-lead-pipeline-beginners",
]);
const retired = (slug: string) => CLIENT_FINDER_HIDDEN && RETIRED_PRODUCT_POSTS.has(slug);
const LISTED_SLUGS = new Set(ALL_POSTS.filter((p) => !p.noindex && !retired(p.slug)).map((p) => p.slug));
/** The posts that are listed and indexed: the blog's lists, the sitemap, related posts and llms.txt read this. Their
 *  "Keep reading" picks never point at a post kept out of search. */
export const POSTS: BlogPost[] = ALL_POSTS.filter((p) => !p.noindex && !retired(p.slug)).map((p) => (p.related ? { ...p, related: p.related.filter((s) => LISTED_SLUGS.has(s)) } : p));

/* ── Rendering ─────────────────────────────────────────────────────────── */

/** Cap on "Keep reading" cards: explicit related first, then same cluster,
 *  then the rest — six good next steps beat a link to every post. */
const RELATED_MAX = 6;

export function relatedSlugs(current: string): string[] {
  const self = ALL_POSTS.find((p) => p.slug === current);
  if (!self) return [];
  const bySlug = new Map(POSTS.map((p) => [p.slug, p]));
  const ordered = [
    ...(self.related ?? []).filter((s) => bySlug.has(s)),
    ...POSTS.filter((p) => p.cluster === self.cluster).map((p) => p.slug),
    ...POSTS.map((p) => p.slug),
  ];
  return Array.from(new Set(ordered)).filter((s) => s !== current).slice(0, RELATED_MAX);
}

function relatedPosts(current: string): string {
  const cards = relatedSlugs(current)
    .map((slug) => POSTS.find((p) => p.slug === slug)!)
    .map(
      (p) =>
        `<a class="rel-card t" href="/blog/${esc(p.slug)}"><img src="${esc(p.hero.src)}" alt="" width="84" height="56" loading="lazy" /><span class="rt">${esc(p.title)}<span>${esc(CLUSTER_LABEL[p.cluster])} · ${p.readMins} min read</span></span></a>`,
    )
    .join("");
  return `<section class="related"><h2>Keep reading</h2><div class="rel-grid">${cards}</div></section>`;
}

const CLUSTER_LABEL: Record<Cluster, string> = {
  "finding-clients": "Finding clients",
  "getting-paid": "Getting paid",
  "client-workflow": "Client workflow",
  protection: "Protecting your work",
  business: "Running the business",
  marketing: "Marketing, SEO and GEO",
};

/** One line under each category's heading on /blog/category/<cluster>. */
const CLUSTER_BLURB: Record<Cluster, string> = {
  "finding-clients": "Where clients come from, how to research a company before you write, and outreach that gets replies.",
  "getting-paid": "Reminder emails, overdue invoices, advance payments and what to do when a client doesn't pay.",
  "client-workflow": "Quotations, proposals and running a deal from the first quote to the final invoice.",
  protection: "Scope creep, revision limits, contract terms and keeping client work safe.",
  business: "Pricing, tax dates, offers and the habits that keep a freelance business healthy.",
  marketing: "SEO, GEO and AI answers, content and the marketing numbers worth tracking.",
};

/** Grouped link list for the homepage's crawler fallback (server/landing-seo.ts),
 *  generated from POSTS so a new post can never be missing from it. Posts
 *  written for one country sit under their own heading. */
export function guidesHtml(): string {
  const link = (p: BlogPost) => `<a href="/blog/${esc(p.slug)}">${esc(p.title)}</a>`;
  const groups = (Object.keys(CLUSTER_LABEL) as Cluster[])
    .map((c) => {
      const items = POSTS.filter((p) => p.cluster === c && !p.region);
      return items.length ? `<li><strong>${esc(CLUSTER_LABEL[c])}:</strong> ${items.map(link).join(" · ")}</li>` : "";
    })
    .filter(Boolean);
  const india = POSTS.filter((p) => p.region === "IN");
  if (india.length) groups.push(`<li><strong>Written for India:</strong> ${india.map(link).join(" · ")}</li>`);
  return `<ul>${groups.join("")}</ul>`;
}

/** A post's own signup links (written as SIGNUP, raw or escaped) carry the post's intent too. */
function retargetSignup(html: string, intent: CtaIntent): string {
  const to = SIGNUP_FOR[intent];
  return html.split(`href="${SIGNUP}"`).join(`href="${to}"`).split(`href="${esc(SIGNUP)}"`).join(`href="${esc(to)}"`);
}

/* ── Blog navigation: order, categories, sidebar (21 Nov 2026 redesign) ─── */

const PER_PAGE = 12;
const CLUSTERS = Object.keys(CLUSTER_LABEL) as Cluster[];

/** Newest first; on the same day the post added last (further down the array) comes first. */
const ORDERED: BlogPost[] = POSTS.map((p, i) => ({ p, i }))
  .sort((a, b) => b.p.date.localeCompare(a.p.date) || b.i - a.i)
  .map(({ p }) => p);

/** Hand-picked evergreen guides people search for most; shown in every sidebar. */
const POPULAR = [
  "reminder-email-templates",
  "payment-reminder-email",
  "how-to-find-clients-as-a-freelancer-in-india",
  "cold-email-templates-for-freelancers",
  "overdue-invoice-email",
  "quotation-format",
  "how-much-to-charge-as-a-freelancer-in-india",
  "how-to-follow-up-on-unpaid-invoice",
  "freelance-contract-terms",
  "scope-creep",
];

/** A page written for everyone links only to other global guides (outside "Keep reading"); an India page links to both. */
const fits = (reader: BlogPost | null, p: BlogPost) => !reader || !!reader.region || !p.region;

const catPath = (c: Cluster) => `/blog/category/${c}`;
const pagePath = (base: string, n: number) => (n <= 1 ? base : `${base === "/blog" ? "/blog" : base}/page/${n}`);

const SEARCH_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

function sideList(title: string, posts: BlogPost[], numbered = false): string {
  if (!posts.length) return "";
  const items = posts
    .map((p) => `<li><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a><small>${esc(CLUSTER_LABEL[p.cluster])} · ${p.readMins} min</small></li>`)
    .join("");
  return `<div class="sbox"><h3>${esc(title)}</h3><ol class="slist${numbered ? " num" : ""}">${items}</ol></div>`;
}

function sideCategories(active?: Cluster): string {
  const rows = CLUSTERS.map((c) => {
    const n = POSTS.filter((p) => p.cluster === c).length;
    return `<li><a href="${catPath(c)}"${c === active ? ' class="on"' : ""}>${esc(CLUSTER_LABEL[c])}<b>${n}</b></a></li>`;
  }).join("");
  return `<div class="sbox"><h3>Categories</h3><ul class="scats">${rows}</ul></div>`;
}

function sideTools(globalOnly: boolean): string {
  const tools = TOOLS.filter((t) => !globalOnly || !t.country).slice(0, 7);
  const rows = tools.map((t) => `<li><a href="${esc(t.path)}">${esc(t.title)}</a></li>`).join("");
  return `<div class="sbox"><h3>Free tools, no sign-up</h3><ul class="stools">${rows}</ul><a class="more" href="/tools">All free tools →</a></div>`;
}

function sideCta(intent: CtaIntent): string {
  if (CLIENT_FINDER_HIDDEN) return `<div class="sbox scta"><h3>DealInSec</h3><p class="scta-h">${esc(PUBLIC_CTA.title)}</p><p>${esc(PUBLIC_CTA.text)}</p><a class="btn" href="${SIGNUP}" data-cta>${esc(PUBLIC_CTA.button)}</a></div>`;
  const b = BAND_FOR[intent];
  const h = b ? b.h : "Find clients who fit you";
  const p = b
    ? "Free on every plan, with no monthly cap. No card needed."
    : "Client Radar researches real companies with sources shown. You send every message yourself. Free plan, no card.";
  return `<div class="sbox scta"><h3>DealInSec</h3><p class="scta-h">${esc(h)}</p><p>${esc(p)}</p><a class="btn" href="${SIGNUP_FOR[intent]}" data-cta>Start free →</a></div>`;
}

function popularFor(reader: BlogPost | null, n: number): BlogPost[] {
  const bySlug = new Map(POSTS.map((p) => [p.slug, p]));
  const picks = POPULAR.map((s) => bySlug.get(s)).filter((p): p is BlogPost => !!p && fits(reader, p) && p.slug !== reader?.slug);
  return picks.slice(0, n);
}

/** Search box data: title, slug, category. Built once. */
const SEARCH_DATA = JSON.stringify(ORDERED.map((p) => [p.title, p.slug, CLUSTER_LABEL[p.cluster], p.excerpt])).replace(/</g, "\\u003c");

// String.raw keeps the regex backslashes intact (a plain template literal would drop them).
const SEARCH_JS = String.raw`(function(){var d=window.__BLOG_INDEX||[];var i=document.getElementById('bl-q'),r=document.getElementById('bl-r');if(!i||!r)return;
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hide(){r.style.display='none'}
i.addEventListener('input',function(){var q=i.value.trim().toLowerCase();if(q.length<2){hide();r.innerHTML='';return}
var w=q.split(/\s+/);function has(t){t=t.toLowerCase();return w.every(function(x){return t.indexOf(x)>-1})}
var m=d.filter(function(p){return has(p[0]+' '+p[2])}).concat(d.filter(function(p){return !has(p[0]+' '+p[2])&&has(p[0]+' '+p[2]+' '+(p[3]||''))})).slice(0,8);
r.innerHTML=m.length?m.map(function(p){var u='/blog/'+p[1];return '<a href="'+u+'">'+e(p[0])+'<span>'+e(p[2])+'</span></a>'}).join(''):'<div class="none">No guides match that. Try a shorter word.</div>';r.style.display='block'});
i.addEventListener('keydown',function(ev){if(ev.key==='Escape'){hide();i.blur()}if(ev.key==='Enter'){var a=r.querySelector('a');if(a){window.location.href=a.getAttribute('href')}}});
document.addEventListener('click',function(ev){if(!r.contains(ev.target)&&ev.target!==i)hide()})})();`;

const READ_JS = String.raw`(function(){var b=document.getElementById('rp');var hs=[].slice.call(document.querySelectorAll('article h2[id]'));var ls=[].slice.call(document.querySelectorAll('.toc-d a'));var t=false;
function f(){t=false;var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;if(b)b.style.width=(max>0?Math.min(100,(window.pageYOffset||h.scrollTop)/max*100):0)+'%';var cur='';for(var i=0;i<hs.length;i++){if(hs[i].getBoundingClientRect().top<130)cur=hs[i].id}for(var j=0;j<ls.length;j++){ls[j].className=ls[j].getAttribute('href')==='#'+cur?'on':''}}
window.addEventListener('scroll',function(){if(!t){t=true;window.requestAnimationFrame(f)}},{passive:true});f()})();`;

function searchBox(): string {
  return `<div class="bl-search"><span class="ic">${SEARCH_ICON}</span><input id="bl-q" type="search" placeholder="Search ${POSTS.length} guides…" aria-label="Search the blog" autocomplete="off" /><div id="bl-r" class="bl-results" role="listbox"></div></div>
<script>window.__BLOG_INDEX=${SEARCH_DATA};</script><script>${SEARCH_JS}</script>`;
}

function chips(active?: Cluster): string {
  const all = `<a class="chip${active ? "" : " on"}" href="/blog">All<b>${POSTS.length}</b></a>`;
  const rest = CLUSTERS.map((c) => {
    const n = POSTS.filter((p) => p.cluster === c).length;
    return `<a class="chip${c === active ? " on" : ""}" href="${catPath(c)}">${esc(CLUSTER_LABEL[c])}<b>${n}</b></a>`;
  }).join("");
  return `<nav class="chips" aria-label="Blog categories">${all}${rest}</nav>`;
}

function card(p: BlogPost, eager = false): string {
  return `<div class="card">
  <img src="${esc(p.hero.src)}" alt="${esc(p.hero.alt)}" width="${p.hero.w}" height="${p.hero.h}"${eager ? "" : ' loading="lazy"'} />
  <div class="cb">
    <a class="cat" href="${catPath(p.cluster)}">${esc(CLUSTER_LABEL[p.cluster])}</a>
    <h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
    <p>${esc(p.excerpt)}</p>
    <div class="meta">${fmtDate(p.date)} · ${p.readMins} min read${p.region === "IN" ? " · India" : ""}</div>
  </div>
</div>`;
}

function mini(p: BlogPost): string {
  return `<div class="mini"><img src="${esc(p.hero.src)}" alt="" width="96" height="64" loading="lazy" /><div><a class="cat" href="${catPath(p.cluster)}">${esc(CLUSTER_LABEL[p.cluster])}</a><h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3><small>${p.readMins} min read</small></div></div>`;
}

function featured(posts: BlogPost[]): string {
  const [lead, ...rest] = posts;
  return `<section class="feat" aria-label="Latest">
  <div class="feat-main">
    <img src="${esc(lead.hero.src)}" alt="${esc(lead.hero.alt)}" width="${lead.hero.w}" height="${lead.hero.h}" fetchpriority="high" />
    <div class="fm-body">
      <a class="cat" href="${catPath(lead.cluster)}">${esc(CLUSTER_LABEL[lead.cluster])}</a>
      <h2><a href="/blog/${esc(lead.slug)}">${esc(lead.title)}</a></h2>
      <p>${esc(lead.excerpt)}</p>
      <div class="meta">${fmtDate(lead.date)} · ${lead.readMins} min read</div>
    </div>
  </div>
  <div class="feat-list">${rest.map(mini).join("")}</div>
</section>`;
}

/** Numbered pages with ellipses: 1 … 4 5 6 … 12. Every link is a real, registered path. */
function pager(base: string, page: number, pages: number): string {
  if (pages <= 1) return "";
  const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = Array.from(nums).sort((a, b) => a - b);
  const parts: string[] = [];
  parts.push(page > 1 ? `<a href="${pagePath(base, page - 1)}" rel="prev">← Prev</a>` : `<span class="dis">← Prev</span>`);
  sorted.forEach((n, idx) => {
    if (idx > 0 && n - sorted[idx - 1] > 1) parts.push(`<span class="gap">…</span>`);
    parts.push(n === page ? `<span aria-current="page">${n}</span>` : `<a href="${pagePath(base, n)}">${n}</a>`);
  });
  parts.push(page < pages ? `<a href="${pagePath(base, page + 1)}" rel="next">Next →</a>` : `<span class="dis">Next →</span>`);
  return `<nav class="pager" aria-label="Pages">${parts.join("")}</nav>`;
}

function listingPage(o: { cluster?: Cluster; page: number }): string {
  const all = o.cluster ? ORDERED.filter((p) => p.cluster === o.cluster) : ORDERED;
  const base = o.cluster ? catPath(o.cluster) : "/blog";
  const showFeatured = !o.cluster && o.page === 1;
  const featuredPosts = showFeatured ? all.slice(0, 5) : [];
  // The blog's own pages always count after the five featured posts, on page 1 or not, so every page agrees on how
  // many pages there are (listingRoutes registers them the same way). It only lined up before by luck of the count.
  const pool = o.cluster ? all : all.slice(5);
  const pages = Math.max(1, Math.ceil(pool.length / PER_PAGE));
  const items = pool.slice((o.page - 1) * PER_PAGE, o.page * PER_PAGE);
  const label = o.cluster ? CLUSTER_LABEL[o.cluster] : "";
  const pageNote = o.page > 1 ? ` (page ${o.page} of ${pages})` : "";

  const top = `<div class="bl-top"><div class="wrap bl-wide">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${o.cluster ? `<a href="/blog">Blog</a> › ${esc(label)}` : "Blog"}</nav>
  <h1>${o.cluster ? esc(label) : `The DealInSec <span style="color:var(--green)">Blog</span>`}${o.page > 1 ? ` <small>page ${o.page}</small>` : ""}</h1>
  <p>${o.cluster ? esc(CLUSTER_BLURB[o.cluster]) : "Guides on finding clients, outreach that gets replies, quotations, invoices and getting paid, for freelancers and small agencies. Guides written for one country say so."}</p>
  ${searchBox()}
  ${chips(o.cluster)}
</div></div>`;

  const quick = !o.cluster && o.page === 1
    ? CLUSTERS.map((c) => {
        const ps = ORDERED.filter((p) => p.cluster === c).slice(0, 3);
        return `<div class="qcol"><h3><a href="${catPath(c)}">${esc(CLUSTER_LABEL[c])} →</a></h3><ul>${ps.map((p) => `<li><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></li>`).join("")}</ul></div>`;
      }).join("")
    : "";

  const main = `<div class="bl-main">
  ${showFeatured ? featured(featuredPosts) : ""}
  <div class="sec-h"><h2>${o.cluster ? `All ${esc(label.toLowerCase())} guides` : showFeatured ? "More guides" : "All guides"}${pageNote}</h2><span class="muted">${all.length} guides</span></div>
  <div class="cards">${items.map((p, i) => card(p, !showFeatured && i < 3)).join("")}</div>
  ${pager(base, o.page, pages)}
  ${quick ? `<div class="sec-h"><h2>Browse by topic</h2></div><div class="quick">${quick}</div>` : ""}
</div>`;

  const side = `<aside class="side" aria-label="More from the blog">
  ${sideCta("clients")}
  ${sideList("Most read guides", popularFor(null, 7), true)}
  ${sideCategories(o.cluster)}
  ${sideTools(false)}
</aside>`;

  const body = `${top}<div class="wrap bl-wide"><div class="bl-layout">${main}${side}</div></div>`;
  const path = pagePath(base, o.page);
  const title = o.cluster
    ? fitTitle(`${label}: Guides for Freelancers${o.page > 1 ? ` (Page ${o.page})` : ""} | DealInSec Blog`, `${label}: Guides${o.page > 1 ? ` (Page ${o.page})` : ""} | DealInSec`)
    : o.page > 1
      ? `Blog, Page ${o.page}: Guides for Freelancers | DealInSec`
      : "Blog: Find Clients, Quotations & Getting Paid | DealInSec";
  const description = o.cluster
    ? `${CLUSTER_BLURB[o.cluster]} ${all.length} guides for freelancers and small agencies.${o.page > 1 ? ` Page ${o.page}.` : ""}`
    : `Practical guides for freelancers and small agencies: finding clients, cold email, quotations, invoices and getting paid.${o.page > 1 ? ` Page ${o.page} of ${pages}.` : ""}`;

  const listed = showFeatured ? [...featuredPosts, ...items] : items;
  return shell({
    title,
    description,
    canonicalPath: path,
    jsonLd: [
      o.cluster || o.page > 1
        ? {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            url: SITE_ORIGIN + path,
            isPartOf: { "@type": "Blog", name: "DealInSec Blog", url: SITE_ORIGIN + "/blog" },
            hasPart: listed.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE_ORIGIN}/blog/${p.slug}`, datePublished: p.date })),
          }
        : {
            "@context": "https://schema.org",
            "@type": "Blog",
            name: "DealInSec Blog",
            url: SITE_ORIGIN + "/blog",
            description: "Guides on finding clients, quotations, agreements, invoicing and getting paid, for freelancers.",
            blogPost: POSTS.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE_ORIGIN}/blog/${p.slug}`, datePublished: p.date })),
          },
      ...(o.cluster
        ? [
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
                { "@type": "ListItem", position: 2, name: "Blog", item: SITE_ORIGIN + "/blog" },
                { "@type": "ListItem", position: 3, name: label, item: SITE_ORIGIN + catPath(o.cluster) },
              ],
            },
          ]
        : []),
    ],
    bodyHtml: body,
  });
}

/** Gives every plain <h2> an id (for the contents list) and returns the headings. */
function withHeadingIds(html: string): { html: string; toc: { id: string; text: string }[] } {
  const toc: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").trim();
    let id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
    while (used.has(id)) id += "-2";
    used.add(id);
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

function postPage(p: BlogPost): string {
  const url = `${SITE_ORIGIN}/blog/${p.slug}`;
  const intent = intentFor(p.cluster);
  const jsonLd: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      url,
      image: [SITE_ORIGIN + p.hero.src],
      articleSection: CLUSTER_LABEL[p.cluster],
      author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: "DealInSec", url: SITE_ORIGIN },
      // The same organization the homepage describes (server/site-head.ts), with the logo Google asks a publisher for.
      publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: "DealInSec", url: SITE_ORIGIN, logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/apple-touch-icon.png` } },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: SITE_ORIGIN + "/blog" },
        { "@type": "ListItem", position: 3, name: CLUSTER_LABEL[p.cluster], item: SITE_ORIGIN + catPath(p.cluster) },
        { "@type": "ListItem", position: 4, name: p.title, item: url },
      ],
    },
  ];
  if (p.faq?.length) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  const faqHtml = p.faq?.length
    ? `<h2>Frequently asked questions</h2><div class="faq">${p.faq
        .map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`)
        .join("")}</div>`
    : "";

  const { html: articleHtml, toc } = withHeadingIds(`${intent === "clients" ? p.body : retargetSignup(p.body, intent)}\n${faqHtml}`);
  const tocList = toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join("");

  // Previous / next in the reader's own stream (a global page never steps into an India-only guide).
  const stream = ORDERED.filter((x) => fits(p, x));
  const at = stream.findIndex((x) => x.slug === p.slug);
  const newer = at > 0 ? stream[at - 1] : null;
  const older = at >= 0 && at < stream.length - 1 ? stream[at + 1] : null;
  const pn =
    newer || older
      ? `<nav class="pn" aria-label="More guides">${older ? `<a href="/blog/${esc(older.slug)}"><small>← Previous guide</small>${esc(older.title)}</a>` : "<span></span>"}${newer ? `<a class="next" href="/blog/${esc(newer.slug)}"><small>Next guide →</small>${esc(newer.title)}</a>` : ""}</nav>`
      : "";

  const sameCat = ORDERED.filter((x) => x.cluster === p.cluster && x.slug !== p.slug && fits(p, x)).slice(0, 5);
  const side = `<aside class="side" aria-label="More from the blog">
  ${sideList(`More in ${CLUSTER_LABEL[p.cluster]}`, sameCat)}
  ${sideList("Most read guides", popularFor(p, 5), true)}
  ${sideTools(!p.region)}
  <div class="side-sticky">
    ${toc.length > 2 ? `<div class="sbox toc toc-d"><h3>On this page</h3><ol>${tocList}</ol></div>` : ""}
    ${sideCta(intent)}
  </div>
</aside>`;

  const body = `<div id="rp" class="progress" aria-hidden="true"></div>
<div class="post-layout">
<div class="post-main">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/blog">Blog</a> › <a href="${catPath(p.cluster)}">${esc(CLUSTER_LABEL[p.cluster])}</a></nav>
<article>
  <a class="cat" href="${catPath(p.cluster)}">${esc(CLUSTER_LABEL[p.cluster])}</a>
  <h1>${esc(p.title)}</h1>
  <div class="post-meta">By the <a href="/about">DealInSec team</a> · Published <time datetime="${p.date}">${fmtDate(p.date)}</time>${p.updated && p.updated !== p.date ? ` · Updated <time datetime="${p.updated}">${fmtDate(p.updated)}</time>` : ""} · ${p.readMins} min read</div>
  <figure class="hero-img"><img src="${esc(p.hero.src)}" alt="${esc(p.hero.alt)}" width="${p.hero.w}" height="${p.hero.h}" fetchpriority="high" /></figure>
  ${toc.length > 2 ? `<details class="sbox toc toc-m"><summary>On this page (${toc.length} sections)</summary><ol>${tocList}</ol></details>` : ""}
  ${articleHtml}
  ${pn}
</article>
${relatedPosts(p.slug)}
</div>
${side}
</div>
<script>${READ_JS}</script>`;

  return shell({
    intent,
    title: fitTitle(`${p.metaTitle} | DealInSec Blog`, `${p.metaTitle} | DealInSec`),
    description: p.description,
    canonicalPath: `/blog/${p.slug}`,
    jsonLd,
    bodyHtml: body,
    ogType: "article",
    ogImage: p.hero,
    noindex: p.noindex,
  });
}

/* ── Public wiring ─────────────────────────────────────────────────────── */

/** Every listing path: /blog, /blog/page/N, /blog/category/<c>, /blog/category/<c>/page/N. */
function listingRoutes(): { path: string; cluster?: Cluster; page: number }[] {
  const out: { path: string; cluster?: Cluster; page: number }[] = [];
  const homePool = Math.max(0, ORDERED.length - 5);
  const homePages = Math.max(1, Math.ceil(homePool / PER_PAGE));
  for (let n = 1; n <= homePages; n++) out.push({ path: pagePath("/blog", n), page: n });
  for (const c of CLUSTERS) {
    const count = POSTS.filter((p) => p.cluster === c).length;
    if (!count) continue;
    const pages = Math.max(1, Math.ceil(count / PER_PAGE));
    for (let n = 1; n <= pages; n++) out.push({ path: pagePath(catPath(c), n), cluster: c, page: n });
  }
  return out;
}

export function blogSitemapPaths(): { loc: string; lastmod?: string }[] {
  const newest = POSTS.map((p) => p.updated ?? p.date).sort().pop();
  const catNewest = (c: Cluster) =>
    POSTS.filter((p) => p.cluster === c)
      .map((p) => p.updated ?? p.date)
      .sort()
      .pop();
  return [
    { loc: "/blog", lastmod: newest },
    ...CLUSTERS.filter((c) => POSTS.some((p) => p.cluster === c)).map((c) => ({ loc: catPath(c), lastmod: catNewest(c) })),
    ...POSTS.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: p.updated ?? p.date })),
  ];
}

export function registerBlogPages(app: Express) {
  for (const r of listingRoutes()) {
    app.get(r.path, (_req, res) => res.type("html").send(listingPage({ cluster: r.cluster, page: r.page })));
  }
  for (const p of ALL_POSTS) {
    if (retired(p.slug)) { app.get(`/blog/${p.slug}`, (_req, res) => res.redirect(302, "/")); continue; }
    app.get(`/blog/${p.slug}`, (_req, res) => res.type("html").send(withoutRetiredCopy(postPage(p))));
  }
}
