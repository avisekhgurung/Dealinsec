/**
 * Ready-made deals for the quick "New deal" (client/src/pages/new-deal.tsx): what's delivered, how long it takes,
 * how many revisions, the advance, and what's NOT included. Each one becomes an ordinary deal: deliverables, the
 * standard terms, and plain-English custom terms that print on the quotation and the agreement the client signs.
 *
 * These are general-purpose wording, not legal advice; the new-deal page says so and every line stays editable.
 */
import type { DealType } from "./deal-type-options";
import { advanceFor } from "./deal-link";
import { formatMoney } from "./money";

export interface TemplateDeliverable { platform: string; contentType: string; quantity: number; frequency: string }

/** The picker's sections, in the order they show. */
export const TEMPLATE_GROUPS = [
  { id: "online", label: "Online and design" },
  { id: "media", label: "Photo, video and events" },
  { id: "home", label: "Home and repairs" },
  { id: "more", label: "Business and more" },
] as const;
export type TemplateGroup = (typeof TEMPLATE_GROUPS)[number]["id"];

export interface DealTemplate {
  id: string;
  label: string;
  group: TemplateGroup;
  /** One line for the picker. */
  blurb: string;
  dealType: DealType;
  /** shared/engagement.ts SERVICE_GROUPS id. */
  serviceCategory: string | null;
  titleHint: string;
  deliverables: TemplateDeliverable[];
  days: number;
  revisions: number;
  advancePercent: number;
  notIncluded: string;
}

/**
 * The project name when the person leaves it empty: "<work> for <client>". Never the card's titleHint, which is an
 * example with another business's name in it (27 Nov 2026 audit: a blank name put "Logo for Chai Point" on the quote,
 * agreement and WhatsApp message of a different client).
 */
const TITLE_WORK: Record<string, string> = {
  app: "App", custom: "Work", makeup: "Makeup", decor: "Decor", ac: "AC work", renovation: "Renovation", carpentry: "Carpentry", welding: "Welding work",
  tax: "Tax filing", tuition: "Tuition", printing: "Printing", reels: "Reels", wedding: "Wedding photo and video",
};
export function defaultDealTitle(tpl: Pick<DealTemplate, "id" | "label"> | null | undefined, client: string): string {
  const work = tpl ? TITLE_WORK[tpl.id] ?? tpl.label : "Work";
  const who = client.trim();
  if (who) return `${work} for ${who}`;
  return work === "Work" ? "Project" : work;
}

export const DEAL_TEMPLATES: readonly DealTemplate[] = [
  {
    id: "website", group: "online", label: "Website", blurb: "Design and build a website",
    dealType: "Development", serviceCategory: "web_design_dev", titleHint: "Website for Asha Clinic",
    deliverables: [
      { platform: "Website", contentType: "Design and build, up to 5 pages", quantity: 1, frequency: "One-time" },
      { platform: "Website", contentType: "Mobile-friendly setup and launch", quantity: 1, frequency: "One-time" },
    ],
    days: 21, revisions: 2, advancePercent: 50,
    notIncluded: "domain and hosting fees, paid themes or plugins, and writing the content or taking photos",
  },
  {
    id: "logo", group: "online", label: "Logo", blurb: "Logo designs and final files",
    dealType: "Design", serviceCategory: "brand_identity", titleHint: "Logo for Chai Point",
    deliverables: [
      { platform: "Branding", contentType: "Logo concepts", quantity: 3, frequency: "One-time" },
      { platform: "Branding", contentType: "Final logo files (PNG, SVG, PDF)", quantity: 1, frequency: "One-time" },
    ],
    days: 10, revisions: 2, advancePercent: 50,
    notIncluded: "a full brand guideline book, printing, and social media templates",
  },
  {
    id: "video", group: "media", label: "Video editing", blurb: "Edit the client's video",
    dealType: "Video & Photo", serviceCategory: "video_production", titleHint: "Product video edit",
    deliverables: [
      { platform: "Video", contentType: "Edited video, up to 3 minutes", quantity: 1, frequency: "One-time" },
    ],
    days: 7, revisions: 2, advancePercent: 50,
    notIncluded: "shooting, stock footage or music licences, and voice-over",
  },
  {
    id: "social", group: "online", label: "Social media", blurb: "Monthly posts, designed and posted",
    dealType: "Marketing", serviceCategory: "social_media", titleHint: "Instagram management, January",
    deliverables: [
      { platform: "Social media", contentType: "Posts designed and published", quantity: 12, frequency: "Per month" },
      { platform: "Social media", contentType: "Monthly report", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 1, advancePercent: 50,
    notIncluded: "the paid ads budget, photo or video shoots, and replying to messages or comments",
  },
  {
    id: "reels", group: "media", label: "Reels & short videos", blurb: "Shoot and edit reels for a brand",
    dealType: "Video & Photo", serviceCategory: "video_production", titleHint: "Instagram reels for Chai Point, March",
    deliverables: [
      { platform: "Video", contentType: "Reels shot and edited, up to 60 seconds", quantity: 8, frequency: "Per month" },
      { platform: "Video", contentType: "Captions and hashtags for each reel", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 1, advancePercent: 50,
    notIncluded: "actors or models, location fees, paid music, and posting or running ads",
  },
  {
    id: "shoot", group: "media", label: "Video shoot", blurb: "Ad, brand or YouTube video, shot and edited",
    dealType: "Video & Photo", serviceCategory: "photo_video", titleHint: "Brand video for Asha Clinic",
    deliverables: [
      { platform: "Video", contentType: "Shoot, up to 4 hours, with camera and lights", quantity: 1, frequency: "One-time" },
      { platform: "Video", contentType: "Edited video, up to 2 minutes", quantity: 1, frequency: "One-time" },
    ],
    days: 10, revisions: 2, advancePercent: 50,
    notIncluded: "actors or models, location and travel fees, drone shots, and paid music",
  },
  {
    id: "photography", group: "media", label: "Photography", blurb: "Event or shoot, with edited photos",
    dealType: "Video & Photo", serviceCategory: "photo_video", titleHint: "Wedding photography, 12 Feb",
    deliverables: [
      { platform: "Photography", contentType: "Event coverage, up to 6 hours", quantity: 1, frequency: "Per event" },
      { platform: "Photography", contentType: "Edited photos in an online gallery", quantity: 150, frequency: "One-time" },
    ],
    days: 14, revisions: 1, advancePercent: 30,
    notIncluded: "travel outside the city, printed albums, and extra hours",
  },
  {
    id: "wedding", group: "media", label: "Wedding photo & video", blurb: "Wedding day photos and a highlight film",
    dealType: "Video & Photo", serviceCategory: "photo_video", titleHint: "Wedding of Priya and Rahul, 12 Feb",
    deliverables: [
      { platform: "Photography", contentType: "Photo and video coverage on the wedding day, up to 10 hours", quantity: 1, frequency: "Per event" },
      { platform: "Photography", contentType: "Edited photos in an online gallery", quantity: 500, frequency: "One-time" },
      { platform: "Video", contentType: "Highlight film, 3 to 5 minutes", quantity: 1, frequency: "One-time" },
    ],
    days: 45, revisions: 1, advancePercent: 30,
    notIncluded: "printed albums, drone shots, extra days, and travel or stay outside the city",
  },
  {
    id: "makeup", group: "media", label: "Makeup artist", blurb: "Bridal, party or shoot makeup",
    dealType: "Custom", serviceCategory: null, titleHint: "Bridal makeup for Priya, 12 Feb",
    deliverables: [
      { platform: "Service", contentType: "Bridal makeup and hairstyling on the day", quantity: 1, frequency: "Per event" },
      { platform: "Service", contentType: "Trial session before the day", quantity: 1, frequency: "One-time" },
    ],
    days: 30, revisions: 1, advancePercent: 30,
    notIncluded: "outfits and jewellery, makeup for family or guests, and travel outside the city",
  },
  {
    id: "decor", group: "media", label: "Event & decor", blurb: "Birthdays, weddings, launches and parties",
    dealType: "Custom", serviceCategory: null, titleHint: "Birthday decor for Aarav, 5 Jan",
    deliverables: [
      { platform: "Service", contentType: "Venue decor: flowers, lights and backdrop", quantity: 1, frequency: "Per event" },
      { platform: "Service", contentType: "Setup before the event and removal after", quantity: 1, frequency: "Per event" },
    ],
    days: 14, revisions: 1, advancePercent: 50,
    notIncluded: "venue booking, food and drinks, sound or DJ, and permission fees",
  },
  {
    id: "catering", group: "media", label: "Catering", blurb: "Food for weddings, parties and offices",
    dealType: "Custom", serviceCategory: null, titleHint: "Catering for Sharma family function",
    deliverables: [
      { platform: "Service", contentType: "Plates, as per the agreed menu", quantity: 100, frequency: "Per event" },
      { platform: "Service", contentType: "Cooking, serving staff and cleanup on the day", quantity: 1, frequency: "Per event" },
    ],
    days: 14, revisions: 1, advancePercent: 50,
    notIncluded: "plates over the agreed count (charged per plate), the venue, and decor",
  },
  {
    id: "interior", group: "home", label: "Interior design", blurb: "Design for a home, shop or office",
    dealType: "Design", serviceCategory: null, titleHint: "Interior design for 3BHK, Sharma home",
    deliverables: [
      { platform: "Interior", contentType: "Site visit and measurements", quantity: 1, frequency: "One-time" },
      { platform: "Interior", contentType: "2D layout and 3D views, per room", quantity: 3, frequency: "One-time" },
      { platform: "Interior", contentType: "Material and colour list", quantity: 1, frequency: "One-time" },
    ],
    days: 30, revisions: 2, advancePercent: 40,
    notIncluded: "furniture, materials, civil and contractor work",
  },
  {
    id: "plumbing", group: "home", label: "Plumbing", blurb: "Fittings, leaks, bathroom and kitchen work",
    dealType: "Custom", serviceCategory: null, titleHint: "Bathroom plumbing, Sharma home",
    deliverables: [
      { platform: "Service", contentType: "Plumbing work as discussed on the site visit", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "30-day warranty on our work (not on parts)", quantity: 1, frequency: "One-time" },
    ],
    days: 2, revisions: 0, advancePercent: 30,
    notIncluded: "pipes, taps and other materials (charged at actual cost), and breaking or repairing tiles or walls",
  },
  {
    id: "electrical", group: "home", label: "Electrical work", blurb: "Wiring, fittings, switchboards and repairs",
    dealType: "Custom", serviceCategory: null, titleHint: "Wiring for new shop, Gupta Stores",
    deliverables: [
      { platform: "Service", contentType: "Electrical work as discussed on the site visit", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "30-day warranty on our work (not on parts)", quantity: 1, frequency: "One-time" },
    ],
    days: 2, revisions: 0, advancePercent: 30,
    notIncluded: "wires, switches, lights and other materials (charged at actual cost), and wall repair or painting after the work",
  },
  {
    id: "painting", group: "home", label: "Painting", blurb: "Home, office or shop painting",
    dealType: "Custom", serviceCategory: null, titleHint: "2BHK painting, Sharma home",
    deliverables: [
      { platform: "Service", contentType: "Wall preparation and putty", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Painting, 2 coats, in the agreed colours", quantity: 1, frequency: "One-time" },
    ],
    days: 7, revisions: 0, advancePercent: 40,
    notIncluded: "paint and materials (unless the price says so), moving heavy furniture, and fixing cracks or damp walls",
  },
  {
    id: "carpentry", group: "home", label: "Carpentry & furniture", blurb: "Wardrobes, kitchens, beds and repairs",
    dealType: "Custom", serviceCategory: null, titleHint: "Wardrobe and TV unit, Sharma home",
    deliverables: [
      { platform: "Service", contentType: "Furniture made as per the agreed design and size", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Fitting at the site", quantity: 1, frequency: "One-time" },
    ],
    days: 21, revisions: 1, advancePercent: 50,
    notIncluded: "hinges, handles and other hardware (unless the price says so), electrical or civil work, and polish or paint",
  },
  {
    id: "ac", group: "home", label: "AC & appliance repair", blurb: "AC service, installation and repairs",
    dealType: "Custom", serviceCategory: null, titleHint: "AC service, Gupta Stores",
    deliverables: [
      { platform: "Service", contentType: "Service or repair as discussed", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "30-day warranty on our work (not on parts)", quantity: 1, frequency: "One-time" },
    ],
    days: 1, revisions: 0, advancePercent: 30,
    notIncluded: "spare parts and gas refill (charged at actual cost), extra copper pipe, and stands or brackets",
  },
  {
    id: "welding", group: "home", label: "Welding & fabrication", blurb: "Grills, gates, sheds and railings",
    dealType: "Custom", serviceCategory: null, titleHint: "Window grills, Sharma home",
    deliverables: [
      { platform: "Service", contentType: "Made as per the agreed design and size", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Fitting at the site, with one coat of primer", quantity: 1, frequency: "One-time" },
    ],
    days: 10, revisions: 0, advancePercent: 50,
    notIncluded: "final paint (unless the price says so), civil work to fix it in place, and extra work not on the design",
  },
  {
    id: "renovation", group: "home", label: "Renovation & civil work", blurb: "Tiles, walls, bathrooms, waterproofing",
    dealType: "Custom", serviceCategory: null, titleHint: "Kitchen renovation, Sharma home",
    deliverables: [
      { platform: "Service", contentType: "Work as per the agreed drawing and list", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Clearing debris after the work", quantity: 1, frequency: "One-time" },
    ],
    days: 45, revisions: 0, advancePercent: 30,
    notIncluded: "materials (unless the price says so), society or city permissions, and plumbing or electrical work",
  },
  {
    id: "writing", group: "online", label: "Content writing", blurb: "Blog posts, website copy or articles",
    dealType: "Writing", serviceCategory: "content_production", titleHint: "Blog posts for Green Leaf Cafe",
    deliverables: [
      { platform: "Writing", contentType: "Blog posts, about 1,000 words each", quantity: 4, frequency: "One-time" },
    ],
    days: 14, revisions: 2, advancePercent: 50,
    notIncluded: "photos or design, uploading to the website, and paid research tools",
  },
  {
    id: "app", group: "online", label: "App / software", blurb: "Build an app or software tool",
    dealType: "Development", serviceCategory: "software_dev", titleHint: "Booking app for FitZone Gym",
    deliverables: [
      { platform: "Software", contentType: "App built to the agreed feature list", quantity: 1, frequency: "One-time" },
      { platform: "Software", contentType: "Testing and launch", quantity: 1, frequency: "One-time" },
    ],
    days: 45, revisions: 2, advancePercent: 50,
    notIncluded: "app store, server and paid tool fees, features not on the agreed list, and support after launch",
  },
  {
    id: "ads", group: "online", label: "Marketing & ads", blurb: "Google or Meta ads, run for a month",
    dealType: "Marketing", serviceCategory: "paid_ads", titleHint: "Google ads for Sharma Dental, March",
    deliverables: [
      { platform: "Ads", contentType: "Ad campaigns set up and managed", quantity: 1, frequency: "Per month" },
      { platform: "Ads", contentType: "Monthly results report", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 1, advancePercent: 50,
    notIncluded: "the ad budget paid to Google or Meta, photo or video shoots, and website changes",
  },
  {
    id: "tax", group: "more", label: "Tax & accounts", blurb: "GST, income tax filing and bookkeeping",
    dealType: "Consulting", serviceCategory: null, titleHint: "ITR filing for Rahul Mehta, 2026-27",
    deliverables: [
      { platform: "Service", contentType: "Income tax return (ITR) filed", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Tax working and filing receipt shared", quantity: 1, frequency: "One-time" },
    ],
    days: 7, revisions: 0, advancePercent: 50,
    notIncluded: "government fees, late fees or penalties, and replying to tax notices",
  },
  {
    id: "tuition", group: "more", label: "Tuition & coaching", blurb: "Classes, courses and coaching",
    dealType: "Custom", serviceCategory: "training", titleHint: "Maths tuition for Aarav, April",
    deliverables: [
      { platform: "Service", contentType: "Classes, 1 hour each", quantity: 12, frequency: "Per month" },
      { platform: "Service", contentType: "Notes and practice tests", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 0, advancePercent: 100,
    notIncluded: "books, exam fees, and extra classes outside the agreed time",
  },
  {
    id: "printing", group: "more", label: "Printing & signs", blurb: "Banners, boards, visiting cards",
    dealType: "Design", serviceCategory: null, titleHint: "Shop board for Gupta Stores",
    deliverables: [
      { platform: "Service", contentType: "Design and printing in the agreed size and count", quantity: 1, frequency: "One-time" },
      { platform: "Service", contentType: "Fitting at the site", quantity: 1, frequency: "One-time" },
    ],
    days: 5, revisions: 1, advancePercent: 50,
    notIncluded: "permission fees for boards or hoardings, and changes after the design is approved",
  },
  {
    id: "custom", group: "more", label: "Any other work", blurb: "Anything else. Start blank",
    dealType: "Custom", serviceCategory: null, titleHint: "What you'll do for the client",
    deliverables: [{ platform: "Service", contentType: "", quantity: 1, frequency: "One-time" }],
    days: 14, revisions: 2, advancePercent: 50,
    notIncluded: "",
  },
];

export const templateById = (id: string | null | undefined) => DEAL_TEMPLATES.find((t) => t.id === id) ?? null;

/** What the person chose on the Price step; the terms are written from these. */
export interface TermInputs {
  advancePercent: number; revisions: number; notIncluded: string; balanceDays?: number;
  /** The price, so the payment lines say the real amounts (what the client pays), not only a percentage that
   *  rounding can make untrue: 25% of ₹10 is ₹2.50, collected as ₹3. Without it the lines use percentages. */
  totalMinor?: number; currency?: string; locale?: string;
}

/** One term line. `key` is stable for the auto-written lines, so a hand edit survives going back and forth. */
export interface DealTerm { key: string; text: string }

/**
 * The validity term is a STANDARD term (shared/schema-values.ts STANDARD_TERMS "validity_30"), because it belongs on
 * the quotation only, never on the signed agreement. This text must equal that label (guarded by a test).
 */
export const VALIDITY_TERM_ID = "validity_30";
export const VALIDITY_TERM_TEXT = "This quotation is valid for 30 days from the date of issue.";

/** Days the client has to pay the balance after getting the work: the ready terms say it, and the balance invoice
 *  made at "Work delivered" (server/dealLink.ts) is due this many days later, so the two never disagree. */
export const BALANCE_DUE_DAYS = 7;

/** The balance windows a person can pick on a new deal (29 Nov 2026). Different work has different payment cycles. */
export const BALANCE_DAY_CHOICES = [3, 7, 15, 30] as const;

/**
 * The days the TERMS give the client to pay after getting the work, read back from the payment line itself
 * ("… within 15 days of getting the work."), so the balance invoice is always due when the signed terms say.
 * No such line (older or hand-written terms): BALANCE_DUE_DAYS.
 */
export function balanceDaysFromTerms(customTerms: string | null | undefined): number {
  const m = (customTerms ?? "").match(/within (\d{1,3}) days of getting the work/);
  const n = m ? parseInt(m[1], 10) : NaN;
  return Number.isFinite(n) && n >= 1 && n <= 365 ? n : BALANCE_DUE_DAYS;
}

/** Lines whose words depend on the price or advance: a hand edit to them is dropped when either changes. */
export const MONEY_TERM_KEYS: readonly string[] = ["advance", "balance", "cancel"];

/**
 * The ready terms for a quick deal, in short, plain sentences, in the order they print. Everything the client
 * agrees to is here (the quotation shows the validity line too), so the person sees all of it before sending.
 */
export function defaultDealTerms(p: TermInputs): DealTerm[] {
  const pct = Math.max(0, Math.min(100, Math.round(p.advancePercent)));
  const days = p.balanceDays ?? BALANCE_DUE_DAYS;
  const t: DealTerm[] = [];
  // The amounts exactly as the link collects them (shared/deal-link.ts advanceFor), when the price is known.
  const total = p.totalMinor && p.totalMinor > 0 && p.currency ? p.totalMinor : 0;
  const money = (m: number) => formatMoney(m, p.currency!, p.locale ?? "en-IN");
  const adv = total && pct > 0 && pct < 100 ? advanceFor(total, pct, p.currency!) : null;
  // The percentage is printed only when it is exactly what the amount is, so the two can never disagree.
  const exact = adv ? adv.advanceMinor * 100 === total * pct : false;
  if (pct >= 100) t.push({ key: "advance", text: total ? `The client pays the full price, ${money(total)}, before work starts.` : "The client pays the full price before work starts." });
  else if (pct > 0) {
    if (adv) {
      t.push({ key: "advance", text: `The client pays ${money(adv.advanceMinor)} advance${exact ? ` (${pct}%)` : ""} first. Work starts after this is paid.` });
      t.push({ key: "balance", text: `The client pays the other ${money(adv.balanceMinor)} within ${days} days of getting the work.` });
    } else {
      t.push({ key: "advance", text: `The client pays ${pct}% advance first. Work starts after this is paid.` });
      t.push({ key: "balance", text: `The client pays the other ${100 - pct}% within ${days} days of getting the work.` });
    }
  } else t.push({ key: "advance", text: total ? `The client pays the full price, ${money(total)}, within ${days} days of getting the work.` : `The client pays the full price within ${days} days of getting the work.` });
  const r = Math.max(0, Math.round(p.revisions));
  t.push({ key: "changes", text: r === 0
    ? "Changes are not included. Any change is quoted separately."
    : `${r} ${r === 1 ? "round of changes is" : "rounds of changes are"} free. More changes or new work are quoted separately.` });
  // An acceptance step, so the work can't stay "not approved" forever (28 Nov 2026 audit: every ready deal got
  // "No acceptance step" from the Protection Check). Same window as the balance.
  t.push({ key: "acceptance", text: `The work is accepted if the client asks for no changes within ${days} days of getting it.` });
  const ni = p.notIncluded.trim().replace(/\.$/, "");
  if (ni) t.push({ key: "not_included", text: `Not included: ${ni}.` });
  // The cancel line names only money the client has actually paid by then: with no advance there is none to keep.
  t.push({ key: "cancel", text: pct >= 100
    ? "If the client cancels after work starts, the amount paid is not returned."
    : pct > 0
      ? "If the client cancels after work starts, the advance is not returned."
      : "If the client cancels after work starts, the client pays for the work done until then." });
  // No late FEE by default (founder, 27 Nov 2026): clients dislike it. Work pausing still protects the
  // freelancer; a person who wants a fee adds it with "+ Add a term".
  t.push({ key: "late", text: "If a payment is late, work pauses until it is paid." });
  t.push({ key: "ownership", text: "The final work belongs to the client after full payment." });
  t.push({ key: "validity", text: VALIDITY_TERM_TEXT });
  return t;
}

/** The person's changes to the ready terms on the "Check and send" step. */
export interface TermEdits {
  /** key -> the person's own wording */
  edited: Record<string, string>;
  /** keys taken out */
  removed: string[];
  /** terms the person added, printed after the ready ones */
  added: DealTerm[];
}
export const NO_TERM_EDITS: TermEdits = { edited: {}, removed: [], added: [] };

/** The terms as they will print: the ready ones with the person's edits and removals, then the added ones. */
export function applyTermEdits(base: DealTerm[], e: TermEdits): DealTerm[] {
  const out: DealTerm[] = [];
  for (const b of base) {
    if (e.removed.includes(b.key)) continue;
    const text = (e.edited[b.key] ?? b.text).trim();
    if (text) out.push({ key: b.key, text });
  }
  for (const a of e.added) if (!e.removed.includes(a.key) && a.text.trim()) out.push({ key: a.key, text: a.text.trim() });
  return out;
}

/**
 * What the deal stores. The untouched validity line goes in as the standard term (quotation only); every other line,
 * the validity line too once reworded, is a custom term, one per line.
 */
export function buildDealTerms(p: TermInputs, e: TermEdits = NO_TERM_EDITS): { standardTermIds: string[]; customTerms: string } {
  const lines = applyTermEdits(defaultDealTerms(p), e);
  const standardTermIds: string[] = [];
  const custom: string[] = [];
  for (const l of lines) {
    if (l.key === "validity" && l.text === VALIDITY_TERM_TEXT) standardTermIds.push(VALIDITY_TERM_ID);
    else custom.push(l.text.replace(/\s*\n\s*/g, " "));
  }
  return { standardTermIds, customTerms: custom.join("\n") };
}

/** YYYY-MM-DD, `days` from `from`, in local calendar terms. */
export function addDaysIso(fromIso: string, days: number): string {
  const [y, m, d] = fromIso.split("-").map(Number);
  const t = new Date(Date.UTC(y, (m || 1) - 1, d || 1) + days * 86_400_000);
  return t.toISOString().slice(0, 10);
}

/**
 * A deal edited after it was made (dealEditable, shared/deal-link.ts): its ready payment lines name amounts ("The
 * client pays ₹6,000 advance (50%) first"), so a new price or advance would leave them saying the old money. Every
 * line that is still EXACTLY the ready wording for the old price and advance is rewritten for the new ones; a line the
 * person wrote or changed themselves is left as it is. Returns the terms unchanged when nothing matches.
 */
export function refreshMoneyTerms(
  customTerms: string | null | undefined,
  before: { totalMinor: number; advancePercent: number },
  after: { totalMinor: number; advancePercent: number },
  money: { currency: string; locale: string },
): string | null | undefined {
  if (!customTerms || (before.totalMinor === after.totalMinor && before.advancePercent === after.advancePercent)) return customTerms;
  // Keep the deal's own balance window (3, 7, 15 or 30 days) when the amounts are rewritten.
  const balanceDays = balanceDaysFromTerms(customTerms);
  const lines = (p: { totalMinor: number; advancePercent: number }) =>
    defaultDealTerms({ advancePercent: p.advancePercent, revisions: 0, notIncluded: "", totalMinor: p.totalMinor, currency: money.currency, locale: money.locale, balanceDays })
      .filter((t) => MONEY_TERM_KEYS.includes(t.key));
  const old = lines(before);
  const next = new Map(lines(after).map((t) => [t.key, t.text] as const));
  const used = new Set<string>();
  const out: string[] = [];
  for (const line of customTerms.split("\n")) {
    const hit = old.find((t) => t.text === line.trim());
    if (!hit) { out.push(line); continue; }
    used.add(hit.key);
    const text = next.get(hit.key);
    if (text) out.push(text);
  }
  // A line the new advance needs and the old didn't have (no advance → 50% adds the balance line): after its partner.
  for (const t of lines(after)) {
    if (used.has(t.key) || out.includes(t.text) || !used.size) continue;
    const at = out.indexOf(next.get("advance") ?? "");
    out.splice(at >= 0 ? at + 1 : out.length, 0, t.text);
  }
  return out.join("\n");
}
