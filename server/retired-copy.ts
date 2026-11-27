/**
 * Old sentences on the server-rendered public pages (guides, comparisons, free tools; blog posts in retired-blog-copy.ts) that describe the client-finding
 * product and its paid plans. While the one-link deal is the product (shared/flags.ts CLIENT_FINDER_HIDDEN) each one
 * is swapped for a plain, true sentence at render time. Exact phrases only, so nothing else on a page can change;
 * server/retired-copy.test.ts renders every public page and fails if any old phrase is still there.
 *
 * Kept as one list (not edits in a dozen data files) so turning the switch back restores every page as it was.
 */
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { RETIRED_BLOG_PHRASES } from "./retired-blog-copy";

export const RETIRED_PHRASES: readonly [string, string][] = [
  // Prices of plans that are no longer sold.
  [" Pro ₹999/month; free plan, no card.", " Free, no card."],
  [" Pro ₹999/month; free plan.", " Free, no card."],
  [" Free plan; Pro ₹999/month.", " Free, no card."],
  ["Free plan for quotations; Pro ₹999/month", "Free"],
  ["Free plan; Pro ₹999/month", "Free"],
  [">Pro ₹999/month · free plan<", ">Free, no card<"],
  [">Pro ₹999/month<", ">Free, no card<"],
  [" Pro (₹999/month) only adds more AI client research and drafts.", ""],
  [" — one thread per client, ₹999/month.", " — one thread per client, free."],
  ["The free plan needs no card and is open in every country; paid plans can currently be bought in India only.", "It is free, with no card, in every country."],
  ["is open in every country, in 50 currencies. Paid plans can currently be bought in India only.", "is free in every country, in 50 currencies."],
  [": a free plan for quotations with no card, and Pro at ₹999/month.", ": free, with no card."],
  [": a free plan, then Pro at ₹999/month.", ": free, with no card."],
  [", and Pro (₹999/month) adds more AI client research.", "."],
  // Longer phrase first: the shorter one below sits inside it.
  ["Agreements are free on every plan; Pro (₹999/month in India; paid plans can't be bought from other countries yet) adds more AI client research. The free plan needs no card.", "Agreements are free, with no card needed."],
  [" Pro (₹999/month in India; paid plans can't be bought from other countries yet) adds more AI client research.", ""],
  // What the product is.
  [
    "Client Radar prospect research with sources and dates; two AI helpers (Nibo finds and researches clients, Mika writes the first message) who ask before using one of your searches; a leads pipeline with follow-up tasks and a do-not-contact list; AI-drafted first messages you approve and send from your own email; deals and quotations with a client acceptance link;",
    "One link for each deal: your quotation, which the client accepts online;",
  ],
  [
    "DealInSec is an AI client finder for freelancers, consultants and small service agencies, built first for India: describe who you want to work with, and it researches real companies with evidence, shows why they fit and writes a personalised first message that you send yourself.",
    "DealInSec is one link that turns a client's yes into a signed agreement and a paid advance, for freelancers and small businesses in India. The client accepts the quote, signs on their phone and pays the advance straight to the person doing the work, by UPI.",
  ],
];

/** The page with every retired phrase replaced; unchanged while the finding side is the product. */
export function withoutRetiredCopy(html: string): string {
  if (!CLIENT_FINDER_HIDDEN) return html;
  let out = html;
  for (const [from, to] of [...RETIRED_PHRASES, ...RETIRED_BLOG_PHRASES]) out = out.split(from).join(to);
  return out;
}
