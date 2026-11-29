import express, { type Express, type Response } from "express";
import fs from "fs";
import path from "path";
import { PRERENDER_NAV, SPA_PAGE_HEADS, withPageHead } from "./site-head";
import { withDealLinkHome } from "./deal-link-seo";
import { withLandingPreloads } from "./landing-preload";
import { precompressed } from "./precompressed";
import { SSR_PATH_PREFIXES } from "@shared/ssr-paths";
import { clientLink, linkPreviewText, plausibleToken, withLinkPreview, type LinkPreviewFacts, type LinkPreviewLookup } from "./link-preview";

/**
 * Something built from a file, kept in memory and rebuilt when the file on disk changes.
 *
 * Why: a deploy uploads a new build while the old server is still running. The old page names script files by their
 * content hash, and an upload may remove those. A server that only read the page at boot would keep handing out the
 * old page, every fresh visit would ask for a script that is gone, and the site would be blank until the restart
 * (10 Nov 2026: about five minutes). Reading the page again when it changes means the page and the scripts on disk
 * always belong to the same build, whenever the restart comes.
 *
 * The file is looked at (one stat) at most once every `everyMs`. If it is missing or half-written at that moment, or
 * `build` throws on it, the last good value keeps being served and it is looked at again next time.
 */
export function freshFromFile<T>(file: string, build: (text: string) => T, opts: { everyMs?: number; now?: () => number } = {}): () => T {
  const everyMs = opts.everyMs ?? 1000, now = opts.now ?? Date.now;
  const stamp = () => { const st = fs.statSync(file); return `${st.mtimeMs}:${st.size}`; };
  let seen = stamp();
  let value = build(fs.readFileSync(file, "utf-8")); // at boot a missing page is fatal, as it always was
  let checkedAt = now();
  return () => {
    const t = now();
    if (t - checkedAt < everyMs) return value;
    checkedAt = t;
    try {
      const s = stamp();
      if (s !== seen) {
        const text = fs.readFileSync(file, "utf-8");
        if (text.trim()) { value = build(text); seen = s; } // an empty file is one caught mid-write: look again next time
      }
    } catch { /* gone or unreadable for a moment: keep the last good page */ }
    return value;
  };
}

/** The prerendered fragment for a path ("/terms" → <dir>/terms.html), or null when there is none. */
function readPrerendered(dir: string, urlPath: string): string | null {
  const name = urlPath.replace(/^\//, "");
  if (!/^[a-z-]+$/.test(name)) return null;
  try { const t = fs.readFileSync(path.join(dir, `${name}.html`), "utf-8"); return t.trim() ? t : null; } catch { return null; }
}

/** Files with names that last across builds: fonts, pictures, icons, videos, documents. */
const STATIC_MEDIA = /\.(woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|pdf)$/i;
/** Sections the server renders in full: an address under them that reached the app is one that doesn't exist. */
const SERVER_ONLY_SECTION = /^\/(blog|tools)\/./;
/** Prefixes whose last segment is a signed token from a link, never a file, whatever characters it holds. */
const TOKEN_ROUTES = /^\/(d|s|q|invite|sample|unsubscribe)\//;

/**
 * The first part of every address the app answers (client/src/App.tsx, signed in or out, including the client-finder
 * routes that only redirect while it is switched off), the signed links from emails and documents, and the
 * server-rendered sections (shared/ssr-paths.ts), which normally answer before the app ever sees them. Kept broad on
 * purpose: an address under any of these is left at 200, because the app may still have a page there.
 * Add a section here when you add a top-level <Route> to App.tsx, or its address will say 404.
 */
const APP_SECTIONS: ReadonlySet<string> = new Set([
  // signed out
  "auth", "forgot-password", "reset-password", "pitch", "terms", "privacy", "cookies", "refund", "invite",
  // signed in
  "onboarding", "dashboard", "agent", "ai-league", "start", "outbound", "leads", "deals", "quotations", "contracts",
  "invoices", "brand-invoices", "profile", "settings", "wallet", "admin", "pricing",
  // a client's private links and other signed links (no account needed)
  "d", "s", "q", "sample", "unsubscribe", "u", "uploads", "files",
  ...SSR_PATH_PREFIXES,
]);

/**
 * An address no page answers: its first part is none of the app's sections. It still gets the app (which shows its
 * own "not found" screen), but with a 404, so a mistyped or retired address is not a soft 404 copy of the homepage.
 */
export function unknownAppPath(url: string): boolean {
  if (url === "/" || url === "/index.html") return false;
  const first = url.split("/")[1]?.toLowerCase() ?? "";
  return !APP_SECTIONS.has(first);
}

/**
 * An address that names a file (its last part has an extension, or it is under /.well-known/) and that no file
 * answered: the build does not have it. App screens never have an extension; "/index.html" is the home page.
 */
export function missingFile(url: string): boolean {
  if (url.startsWith("/.well-known/")) return true;
  if (url === "/index.html" || TOKEN_ROUTES.test(url)) return false;
  const last = url.slice(url.lastIndexOf("/") + 1);
  return /\.[a-z0-9]{2,5}$/i.test(last);
}

/**
 * A page's crawlable text inside the shell's #root (React replaces it on mount), for the app pages that have one: the
 * legal pages, prerendered at build time (script/prerender-legal.tsx → dist/prerender/<name>.html). Without the file
 * (a dev server, an older build) the page is the shell as before.
 */
export function withPrerendered(html: string, fragment: string | null): string {
  const marker = '<div id="root"></div>';
  return fragment && html.includes(marker) ? html.replace(marker, `<div id="root"><div id="seo-fallback">${fragment}${PRERENDER_NAV}</div></div>`) : html;
}

export interface ServeStaticOptions {
  /** Reads who a client's link (/d/, /q/, /s/) is from, for its link preview (server/link-preview.ts). Without it, or
   *  when it fails or is slow, the preview is the generic one: never the homepage's advert. */
  linkPreview?: LinkPreviewLookup;
}

/** How long a link preview may wait for its lookup before the generic preview is sent instead. */
const LINK_PREVIEW_WAIT_MS = 1500;

export function serveStatic(app: Express, distPath: string = path.resolve(__dirname, "public"), prerenderDir: string = path.resolve(distPath, "..", "prerender"), opts: ServeStaticOptions = {}) {
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  // Hashed assets cache forever; everything that DECIDES freshness (sw.js,
  // the manifest, index.html) must never be cached, or devices keep serving
  // yesterday's build no matter what we deploy.
  // Fonts, pictures, icons and the demo videos keep their names across builds, so they can't be cached forever like
  // the hashed files, but nor should every page view ask for each of them again (they were all max-age=0 until the
  // 21 Nov 2026 SEO audit). A day fresh, then served from cache while the browser checks in the background.
  const cacheHeaders = (res: Response, filePath: string) => {
    if (filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else if (/\.(js|json|webmanifest|html)$/.test(filePath)) {
      res.setHeader("Cache-Control", "no-cache");
    } else if (STATIC_MEDIA.test(filePath)) {
      res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
    }
  };
  // The squeezed copy the build left beside a script or style file, for a browser that can read it (precompressed.ts);
  // everything else, and every browser that cannot, gets the file itself from the ordinary handler below.
  app.use(precompressed(distPath, cacheHeaders));
  // dotfiles "ignore" spelled out: Express's unset default hides dot-FILES but still serves files inside a dot-FOLDER,
  // so /.vite/manifest.json (the build map, with this computer's folder names in it) was public on 30 Nov 2026.
  app.use(express.static(distPath, { index: false, dotfiles: "ignore", setHeaders: cacheHeaders }));

  const indexPath = path.resolve(distPath, "index.html");
  // Built at boot, and again whenever index.html changes on disk (freshFromFile): the marketing routes get a crawlable
  // copy of the page inside #root (React replaces it on mount), every other route gets the bare shell. See landing-seo.ts.
  // The public SPA pages each get their own title, description and canonical (site-head.ts).
  const pages = freshFromFile(indexPath, (shell) => ({
    shell,
    // The one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN): "/" carries its own title,
    // description, structured data and crawlable copy (server/deal-link-seo.ts).
    // …and preloads its lazy chunks so they download alongside the main script (landing-preload.ts).
    landingHtml: withLandingPreloads(withDealLinkHome(shell), distPath),
    pageHtml: new Map(Object.entries(SPA_PAGE_HEADS).map(([p, head]) => [p, withPrerendered(withPageHead(shell, p, head), readPrerendered(prerenderDir, p))])),
  }));
  const CRAWLABLE = new Set(["/", "/index.html"]);

  app.use("*", async (req, res) => {
    const url = req.originalUrl.split("?")[0].replace(/\/+$/, "") || "/";
    res.setHeader("Cache-Control", "no-cache");
    // A build file that isn't there is "not found", never the page: a script tag handed HTML with a 200 fails
    // silently and leaves a blank screen, where a 404 is at least an honest answer the browser can act on.
    if (url === "/assets" || url.startsWith("/assets/")) { res.setHeader("X-Robots-Tag", "noindex, nofollow"); return res.status(404).type("text").send("Not found"); }
    // The same for any other file that isn't there (a picture, a video, /.well-known/…): a 200 page in its place is a
    // "soft 404" to a search engine and a broken image to a browser.
    if (missingFile(url)) { res.setHeader("X-Robots-Tag", "noindex, nofollow"); return res.status(404).type("text").send("Not found"); }
    // An API address the server doesn't have (retired endpoints Google still remembers, typos) is a JSON 404 like
    // every other API answer, never the app's page with a 200.
    if (url === "/api" || url.startsWith("/api/")) { res.setHeader("X-Robots-Tag", "noindex, nofollow"); return res.status(404).json({ message: "Not found" }); }
    const { shell, landingHtml, pageHtml } = pages();
    // Everything else here is the app (dashboards, settings, auth), a client's private document link (/q/…, signing
    // links) or a mistyped URL: all of them get the homepage's shell, so they are kept out of search rather than
    // indexed as copies of the homepage. Public marketing pages are server-rendered elsewhere with their own head.
    if (!CRAWLABLE.has(url) && !pageHtml.has(url)) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    // A client's private link: the preview a chat app shows says who it is from and what it is for, nothing more.
    const link = clientLink(url);
    if (link) {
      let facts: LinkPreviewFacts | null = null;
      if (opts.linkPreview && plausibleToken(link.token)) {
        try {
          facts = await Promise.race([
            opts.linkPreview(link.kind, link.token),
            new Promise<null>((r) => setTimeout(() => r(null), LINK_PREVIEW_WAIT_MS).unref?.()),
          ]);
        } catch { facts = null; }
      }
      return res.type("html").send(withLinkPreview(shell, linkPreviewText(link.kind, facts)));
    }
    // A guide or a tool address the server doesn't have is a page that doesn't exist (the app has none under these),
    // so it says 404 while still showing the app's own "not found" screen.
    if (SERVER_ONLY_SECTION.test(url)) res.status(404);
    // Any other address outside the app's sections is a page that doesn't exist either: the same 404 with the app.
    else if (unknownAppPath(url) && !pageHtml.has(url)) res.status(404);
    res.type("html").send(CRAWLABLE.has(url) ? landingHtml : pageHtml.get(url) ?? shell);
  });
}
