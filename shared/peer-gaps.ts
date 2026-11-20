/**
 * Competitor-gap search (20 Nov 2026): the businesses in ONE local search ("dentists in Pune") compared on what their own
 * home pages show, so a gap reads against its neighbours: "10 of the 14 dentist websites in this search show a way to
 * book online; this one's home page doesn't." Pure: the server reads the pages, this decides what is worth saying.
 *
 * What it may say, and why that is honest:
 *   - Only features shared/site-signals.ts can observe, judged the same way (the same markup reader, the same gap rules),
 *     so a "behind most here" note can never disagree with the business's own website check.
 *   - A business is compared only on what could be judged on ITS page and on enough of the others: a page whose words
 *     aren't in its HTML is left out of the content features, and online booking is judged only for a business whose own
 *     title or heading says it takes appointments.
 *   - "Most" means a real majority: at least PEER_MIN_HAVE businesses show the feature AND at least half of those judged.
 *     The count always includes the business itself ("10 of 14"), so the numbers are exactly what was checked.
 *   - Never a judgement of the business, never a cost, and never another business's name: only counts.
 *
 * Google's terms (shared/local-discovery.ts): the listings themselves are never stored. Kept are aggregate counts per
 * feature for the search (no business, address or website in them), and, for a business the person chose to research,
 * that count beside its own website gap.
 */
import { CONTENT_WORDS, isPlaceholderTitle, siteSignals, type SiteMarkupView, type SiteSignalKind } from "./site-signals";

export const PEER_FEATURES = ["booking", "whatsapp", "enquiry", "reviews", "social", "google_listing", "tracking", "mobile"] as const;
export type PeerFeature = (typeof PEER_FEATURES)[number];

/** The website gap each feature is the absence of. */
export const FEATURE_GAP: Record<PeerFeature, SiteSignalKind> = {
  booking: "no_booking", whatsapp: "no_whatsapp", enquiry: "no_enquiry_form", reviews: "no_testimonials",
  social: "no_social_links", google_listing: "weak_search_listing", tracking: "no_analytics", mobile: "no_viewport",
};
export const GAP_FEATURE: Partial<Record<SiteSignalKind, PeerFeature>> = Object.fromEntries(Object.entries(FEATURE_GAP).map(([f, g]) => [g, f])) as Partial<Record<SiteSignalKind, PeerFeature>>;

/** What having it looks like, in the words a business owner uses ("show …"). */
export const FEATURE_LABEL: Record<PeerFeature, string> = {
  booking: "a way to book online", whatsapp: "a WhatsApp link", enquiry: "an enquiry form or contact page", reviews: "reviews or testimonials",
  social: "links to their social media", google_listing: "a proper description for Google", tracking: "visitor tracking", mobile: "a layout built for phones",
};

/** A feature is "what most here have" only with at least this many businesses showing it… */
export const PEER_MIN_HAVE = 3;
/** …and at least this share of those it could be judged for. */
export const PEER_MIN_SHARE = 0.5;
/** Fewer readable websites than this and no comparison is offered at all. */
export const PEER_MIN_SITES = 4;

/**
 * Whether this page shows the feature: true, false, or null when it can't be judged from this page. Mirrors
 * siteSignals: a page "lacks" a feature exactly when its own website check would report that gap.
 */
export function featureOf(m: SiteMarkupView, f: PeerFeature, now: Date): boolean | null {
  const content = (m.words ?? 0) >= CONTENT_WORDS;
  const gap = () => !siteSignals(m, now).some((s) => s.signal === FEATURE_GAP[f]);
  switch (f) {
    case "booking": return content && m.appointmentBusiness === true && m.booking !== undefined ? gap() : null;
    case "whatsapp": return content && m.phoneLink === true && m.whatsapp !== undefined ? gap() : null;
    case "enquiry": return content && m.enquiryForm !== undefined && m.contactLink !== undefined ? gap() : null;
    case "reviews": return content && m.testimonials !== undefined ? gap() : null;
    case "social": return content && m.socialLinks !== undefined ? gap() : null;
    case "google_listing": return m.title !== undefined && m.metaDescription !== undefined ? m.metaDescription && !isPlaceholderTitle(m.title) : null;
    case "tracking": return m.analytics !== undefined ? m.analytics : null;
    case "mobile": return m.viewport;
  }
}

export interface PeerCount { have: number; of: number }
/** One business behind most of its neighbours on one feature. */
export interface PeerGap { feature: PeerFeature; gap: SiteSignalKind; have: number; of: number }
export interface PeerComparison {
  /** Websites that could be read at all. */
  readable: number;
  /** Per feature, over the businesses it could be judged for (each business counted once, itself included). */
  features: Partial<Record<PeerFeature, PeerCount>>;
  /** Per business id (a place ID), what most of the others show and it doesn't. */
  gaps: Record<string, PeerGap[]>;
}

/** Whether a count says "most here have it". */
export const isMajority = (c: PeerCount | undefined): c is PeerCount => !!c && c.have >= PEER_MIN_HAVE && c.of > 0 && c.have / c.of >= PEER_MIN_SHARE;

/** Compares the businesses of one search. `markup` is null for a website that couldn't be read. */
export function comparePeers(sites: { id: string; markup: SiteMarkupView | null }[], now: Date): PeerComparison {
  const read = sites.filter((s): s is { id: string; markup: SiteMarkupView } => !!s.markup);
  const out: PeerComparison = { readable: read.length, features: {}, gaps: {} };
  if (read.length < PEER_MIN_SITES) return out;
  const judged = new Map<PeerFeature, Map<string, boolean>>();
  for (const f of PEER_FEATURES) {
    const m = new Map<string, boolean>();
    for (const s of read) { const v = featureOf(s.markup, f, now); if (v !== null) m.set(s.id, v); }
    if (m.size >= PEER_MIN_SITES) {
      judged.set(f, m);
      out.features[f] = { have: Array.from(m.values()).filter(Boolean).length, of: m.size };
    }
  }
  for (const s of read) {
    const mine: PeerGap[] = [];
    for (const [f, m] of Array.from(judged.entries())) {
      const c = out.features[f];
      if (m.get(s.id) === false && isMajority(c)) mine.push({ feature: f, gap: FEATURE_GAP[f], have: c.have, of: c.of });
    }
    if (mine.length) out.gaps[s.id] = mine;
  }
  return out;
}

/**
 * A listing's "website" is often not the business's own: a Facebook or Instagram page, a link tree, or a profile on a
 * directory or booking platform. Its home page says nothing about the business, so it is never compared.
 */
const NOT_OWN_SITE = /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|linkedin\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|wa\.me|whatsapp\.com|linktr\.ee|linkin\.bio|bio\.link|beacons\.ai|google\.com|business\.site|g\.page|goo\.gl|practo\.com|justdial\.com|sulekha\.com|indiamart\.com|tradeindia\.com|zomato\.com|swiggy\.com|eazydiner\.com|magicpin\.in|dineout\.co\.in|tripadvisor\.[a-z.]+|booking\.com|makemytrip\.com|goibibo\.com|airbnb\.[a-z.]+|fresha\.com|booksy\.com|urbancompany\.com|lybrate\.com|healthplix\.com|docplanner\.[a-z.]+|yelp\.[a-z.]+|wix\.com|blogspot\.com|wordpress\.com)$/i;
export const isOwnWebsite = (host: string) => !!host && host.includes(".") && !NOT_OWN_SITE.test(host.toLowerCase().replace(/^www\./, ""));

/** Listings in the same search that list a website at all: shown, never stored (it is a count of Google's listings). */
export function listedWebsites(results: { website: string | null }[]): PeerCount {
  return { have: results.filter((r) => !!r.website).length, of: results.length };
}

/** The search's own words ("dentists in Pune"), cleaned for a sentence. */
const searchWords = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 80);

/**
 * The sentence added to a researched business's own website gap: the count, the search it came from, and nothing
 * else. Example: "10 of the 14 websites checked in the same Google Maps search (dentists in Pune) show a way to book
 * online."
 */
export function peerLine(f: PeerFeature, c: PeerCount, search: string): string {
  return `${c.have} of the ${c.of} websites checked in the same Google Maps search (${searchWords(search)}) show ${FEATURE_LABEL[f]}.`;
}

/** What is kept for a local search once its websites were compared: counts only, no business in them. */
export interface PeerSummary { search: string; at: string; readable: number; features: Partial<Record<PeerFeature, PeerCount>> }

/** A stored summary read back from a run's counters (jsonb), or null when it isn't one. Never trusts its shape. */
export function readPeerSummary(x: unknown): PeerSummary | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.search !== "string" || typeof o.readable !== "number" || !o.features || typeof o.features !== "object") return null;
  const features: Partial<Record<PeerFeature, PeerCount>> = {};
  for (const f of PEER_FEATURES) {
    const c = (o.features as Record<string, unknown>)[f] as { have?: unknown; of?: unknown } | undefined;
    if (c && Number.isInteger(c.have) && Number.isInteger(c.of) && (c.of as number) > 0 && (c.have as number) >= 0 && (c.have as number) <= (c.of as number)) features[f] = { have: c.have as number, of: c.of as number };
  }
  return { search: o.search, at: typeof o.at === "string" ? o.at : "", readable: o.readable, features };
}
