
import { RETIRED_BLOG_PHRASES } from "./retired-blog-copy";
import { LINK_CREDIT_PRICE_INR, LINK_FIVE_PACK, LINK_FREE_CREDITS } from "@shared/link-credits";

const N = LINK_FREE_CREDITS;
const PRICE = `₹${LINK_CREDIT_PRICE_INR} a link, or ₹${LINK_FIVE_PACK.priceRupees} for ${LINK_FIVE_PACK.units}`;

export const RETIRED_PHRASES: readonly [string, string][] = [
  // Prices of plans that are no longer sold.
  [" Pro ₹999/month; free plan, no card.", ` First ${N} links free, no card.`],
  [" Pro ₹999/month; free plan.", ` First ${N} links free, no card.`],
  [" Free plan; Pro ₹999/month.", ` First ${N} links free, no card.`],
  ["Free plan for quotations; Pro ₹999/month", `First ${N} links free, then ₹${LINK_CREDIT_PRICE_INR} a link`],
  ["Free plan; Pro ₹999/month", `First ${N} links free, then ₹${LINK_CREDIT_PRICE_INR} a link`],
  [">Pro ₹999/month · free plan<", `>First ${N} links free<`],
  [">Pro ₹999/month<", ">No card needed<"],
  [" Pro (₹999/month) only adds more AI client research and drafts.", ""],
  [" — one thread per client, ₹999/month.", ` — one thread per client, first ${N} links free.`],
  ["The free plan needs no card and is open in every country; paid plans can currently be bought in India only.", `First ${N} links free, with no card, in every country.`],
  ["is open in every country, in 50 currencies. Paid plans can currently be bought in India only.", `works in every country, in 50 currencies, and your first ${N} links are free.`],
  [": a free plan for quotations with no card, and Pro at ₹999/month.", `: first ${N} links free, with no card.`],
  [": a free plan, then Pro at ₹999/month.", `: first ${N} links free, with no card.`],
  [", and Pro (₹999/month) adds more AI client research.", "."],
  // Longer phrase first: the shorter one below sits inside it.
  ["Agreements are free on every plan; Pro (₹999/month in India; paid plans can't be bought from other countries yet) adds more AI client research. The free plan needs no card.", `The agreement comes with each deal link, and your first ${N} links are free.`],
  [" Pro (₹999/month in India; paid plans can't be bought from other countries yet) adds more AI client research.", ""],
  // "Free plan" and "every plan": there are no plans now, only link credits (shared/link-credits.ts). 29 Nov 2026.
  ["Free on every plan, with no monthly cap and no card.", `Your first ${N} links are free, with no card. No monthly plan.`],
  ["Free plan · no card", `${N} free links · no card`],
  ["Free plan · no monthly cap", `${N} free links · no monthly plan`],
  [">Free plan in every country<", ">Works in every country<"],
  [">Free plan<", `>${N} free links<`],
  ["Free plan in every country, no card.", "Works in every country. No card needed."],
  ["Is there a free plan?", "Is it free to start?"],
  [
    "The free plan covers deals, quotations, invoices, agreements and payment tracking, with no card, so you can run real client work before deciding.",
    `Yes. Your first ${N} deal links are free, with no card, so you can run real client work before deciding. After that it is ${PRICE}.`,
  ],
  [
    "DealInSec has a free plan with no card that covers the whole job — deals, quotations, agreements, invoices and payment tracking, with no monthly cap — plus",
    `DealInSec has no monthly plan: your first ${N} deal links are free, with no card, then ${PRICE} — plus`,
  ],
  ["Yes — start on the free plan and run one live client deal", `Yes — use one of your ${N} free links and run one live client deal`],
  [
    "every new DealInSec account starts on a free plan (no card) covering deals and their quotations with no monthly cap.",
    `every new DealInSec account gets ${N} free deal links, with no card.`,
  ],
  [
    // Matches the text AFTER the "is open in every country" swap above (the swaps run in order).
    `Yes. The free plan, which covers deals, quotations, agreements, invoices and payment tracking with no monthly cap and needs no card, works in every country, in 50 currencies, and your first ${N} links are free.`,
    `Yes. It works in every country, in 50 currencies, and your first ${N} links are free, with no card needed.`,
  ],
  [
    "The free plan covers all of it — quotations, e-signed agreements, invoices and payment tracking — with no monthly cap and no card.",
    `Your first ${N} deal links are free, with no card, and there is no monthly plan.`,
  ],
  ["the free plan covers all of it, with no monthly cap.", `your first ${N} deal links are free, with no card.`],
  [
    "Free is ₹0, and it covers the whole job: deals, quotations, e-signed agreements, invoices and payment tracking, with no monthly cap. The free plan needs no card.",
    `Your first ${N} deal links are free, with no card. After that it is ${PRICE}, with no monthly plan.`,
  ],
  [
    "Free is ₹0 and covers deals, quotations, e-signed agreements, invoices and payment tracking. No card needed,",
    `Your first ${N} deal links are free, with no card. After that it is ${PRICE},`,
  ],
  [
    "DealInSec's free plan covers deals, quotations, agreements and invoices with no monthly cap",
    `DealInSec has no monthly plan: the first ${N} deal links are free, then ₹${LINK_CREDIT_PRICE_INR} a link`,
  ],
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
  
  let out = html;
  for (const [from, to] of [...RETIRED_PHRASES, ...RETIRED_BLOG_PHRASES]) out = out.split(from).join(to);
  return out;
}
