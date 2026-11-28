/**
 * Permanent redirects for public pages retired in the freelancer-only pivot
 * (2026-09-12).
 *
 * These URLs may already be indexed by Google or linked from elsewhere, so
 * each one 301s to its closest surviving page instead of 404ing — the search
 * equity moves with it rather than being thrown away.
 *
 * Registered BEFORE the tool/blog/category pages and the SPA catch-all, so a
 * retired path can never fall through to a param route or the app shell. The
 * paths also stay in vite.config.ts navigateFallbackDenylist: the service
 * worker must never answer them with the SPA shell, or the redirect would
 * never reach the server.
 */
import type { Express } from "express";

// Profession invoice-format pages removed because they target businesses,
// not freelancers. All land on the general freelancer invoice format.
const REMOVED_PROFESSIONS = [
  "digital-marketing-agencies",
  "interior-designers",
  "architects",
  "real-estate-agents",
  "construction-contractors",
  "tour-operators",
  "caterers",
];

export const LEGACY_REDIRECTS: Record<string, string> = {
  "/interior-design-software": "/for-interior-designers",
  // Client work only (21 Nov 2026): the creator / brand-collaboration page goes to the closest surviving audience page.
  "/for-creators": "/for-freelancers",
  // A retired post about RA (running account) bills: the bill generator is the closest match for that search, and a
  // redirect to an unrelated page such as the blog index can be treated by Google as a missing page.
  "/blog/ra-bill-format": "/tools/bill-generator",
  // The old product overview (client finder, AI helpers). The app already sent visitors to "/", but crawlers got a 200
  // page that still described the retired product (SEO audit, 29 Nov 2026).
  "/pitch": "/",
  ...Object.fromEntries(
    REMOVED_PROFESSIONS.map((slug) => [
      `/tools/invoice-format/for-${slug}`,
      "/tools/invoice-format/for-freelancers",
    ]),
  ),
};

export function registerLegacyRedirects(app: Express) {
  for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
    app.get(from, (req, res) => {
      // Carry the query string across so UTM tags survive the hop.
      const q = req.originalUrl.indexOf("?");
      res.redirect(301, q === -1 ? to : to + req.originalUrl.slice(q));
    });
  }
}
