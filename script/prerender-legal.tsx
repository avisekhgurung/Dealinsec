/**
 * The four legal pages as plain HTML, rendered once at build time from the same React components the app shows
 * (client/src/pages/legal/*.tsx), so the text a crawler reads is always the text a visitor reads.
 *
 * Why: /terms, /privacy, /cookies and /refund are app pages. Without JavaScript their body was empty, so search
 * engines and AI answer engines (GPTBot, ClaudeBot and PerplexityBot run no JavaScript) could not read the refund
 * terms, the "no auto-renewal" promise or who runs DealInSec (SEO audit, 21 Nov 2026).
 *
 * script/build.ts bundles this file, calls renderLegalPages() and writes dist/prerender/<name>.html; the server
 * (server/static.ts) puts each one inside #root for its path, and React replaces it on mount.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import Terms from "../client/src/pages/legal/terms";
import Privacy from "../client/src/pages/legal/privacy";
import Cookies from "../client/src/pages/legal/cookies";
import Refund from "../client/src/pages/legal/refund";

export const LEGAL_PAGES = { terms: Terms, privacy: Privacy, cookies: Cookies, refund: Refund } as const;

/** Each page's heading and article, without the app header's buttons and icons. */
export function renderLegalPages(): Record<keyof typeof LEGAL_PAGES, string> {
  const out = {} as Record<keyof typeof LEGAL_PAGES, string>;
  for (const [name, Page] of Object.entries(LEGAL_PAGES) as [keyof typeof LEGAL_PAGES, () => JSX.Element][]) {
    const html = renderToStaticMarkup(<Router ssrPath={`/${name}`}><Page /></Router>);
    const h1 = html.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? "";
    const main = html.match(/<main[^>]*>[\s\S]*<\/main>/)?.[0] ?? "";
    if (!h1 || !main || main.replace(/<[^>]+>/g, "").trim().length < 500) throw new Error(`prerender: /${name} rendered without its text`);
    // Buttons (cookie settings) do nothing without the app; the article text is what matters to a reader here.
    out[name] = `${h1}\n${main.replace(/<button[\s\S]*?<\/button>/g, "")}`;
  }
  return out;
}
