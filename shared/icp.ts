/**
 * The ideal customer profile for ONE prospecting run, and how a company is judged against it. Pure: no model, no
 * network. A model may propose the structured ICP from the person's sentence (server/outbound/prompts.ts), but this
 * module decides what is valid, and a plain-rules fallback parses the same sentence when the model fails. The person
 * sees the result and confirms it before anything is spent.
 */
import { z } from "zod";
import { sanitizeQuery } from "./discovery";
import { EMPTY_IDEAL_CLIENT, US_STATE_CODE, assessFit, locationMatches, normText, parseHeadcount, sizeSignal, textMatches, verdictFrom, type FitResult, type FitSignal, type IdealClient } from "./fit";
/** Re-exported: the headcount parser lives with the fit rules it feeds (shared/fit.ts), so both fit checks read a size the same way. */
export { parseHeadcount };
import { SEGMENTS, opportunityPhrasings } from "./opportunity-queries";
import { bigCompanyIn, classifyHiring, knownBigApplies, outsideHelpIn } from "./opportunity-signals";
import { REQUIREMENT_KEYS, WANTED_SIGNALS } from "./profile-keys";

export const MAX_QUANTITY = 50;
export const DEFAULT_QUANTITY = 20;

const text = (max: number) => z.string().trim().min(1).max(max);
const list = (n: number, max: number) => z.array(text(max)).max(n).transform((xs) => Array.from(new Set(xs.map((x) => x.replace(/\s+/g, " ").trim()))));

export const icpSchema = z.object({
  /** What kind of company, in the person's words ("digital marketing agency"). */
  industry: text(80),
  /** Other words such a company uses for itself ("performance marketing", "SEO agency"). */
  keywords: list(8, 60).default([]),
  /** ISO 3166-1 alpha-2 codes. */
  countries: z.array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/)).max(5).default([]).transform((xs) => Array.from(new Set(xs))),
  /** Regions or cities, free text ("California", "Bay Area"). */
  locations: list(5, 60).default([]),
  employeeMin: z.number().int().min(1).max(1_000_000).nullable().default(null),
  employeeMax: z.number().int().min(1).max(1_000_000).nullable().default(null),
  /** Who THEY serve ("SaaS companies"). */
  targetMarket: list(5, 60).default([]),
  /** Who to contact there, most relevant first. */
  roles: list(6, 60).default([]),
  exclusions: list(10, 60).default([]),
  quantity: z.number().int().min(1).max(MAX_QUANTITY).default(DEFAULT_QUANTITY),
  /** What the PERSON sells ("web development"): fills opportunity-led searches (shared/opportunity-queries.ts). Empty = exactly the searches of before. */
  services: list(6, 60).default([]),
  /** Who they sell to, chosen as a one-click preset; null = none chosen. */
  segment: z.enum(SEGMENTS).nullable().default(null),
  /**
   * From a saved client profile (shared/acquisition-profile.ts), all optional so a typed request, a preset and every
   * search stored before profiles existed are exactly what they were: which buying signals the person cares about,
   * what a company must have, and which profile the search started from. They are READ when a company is shown
   * (profileMatch); they never change what is searched, the score, or "Ready".
   */
  signals: z.array(z.enum(WANTED_SIGNALS)).max(WANTED_SIGNALS.length).optional(),
  requirements: z.array(z.enum(REQUIREMENT_KEYS)).max(REQUIREMENT_KEYS.length).optional(),
  profile: z.object({ id: z.number().int().positive(), name: z.string().trim().min(1).max(80) }).optional(),
}).refine((x) => x.employeeMin === null || x.employeeMax === null || x.employeeMin <= x.employeeMax, { message: "The smallest company size must not be bigger than the largest." });
export type Icp = z.infer<typeof icpSchema>;

/** Country names a person types, to ISO codes. Only these are recognised by the rules; the model may add others (validated as codes). */
export const COUNTRIES: Record<string, string> = {
  "us": "US", "usa": "US", "u.s.": "US", "u.s.a.": "US", "united states": "US", "america": "US", "american": "US",
  "uk": "GB", "u.k.": "GB", "united kingdom": "GB", "britain": "GB", "great britain": "GB", "england": "GB", "british": "GB",
  "india": "IN", "indian": "IN", "canada": "CA", "canadian": "CA", "australia": "AU", "australian": "AU", "germany": "DE", "german": "DE",
  "france": "FR", "french": "FR", "spain": "ES", "netherlands": "NL", "dutch": "NL", "ireland": "IE", "singapore": "SG", "uae": "AE",
  "united arab emirates": "AE", "dubai": "AE", "abu dhabi": "AE", "new zealand": "NZ", "south africa": "ZA", "portugal": "PT", "italy": "IT", "sweden": "SE", "brazil": "BR", "mexico": "MX", "japan": "JP",
};
export const COUNTRY_NAME: Record<string, string> = {
  US: "United States", GB: "United Kingdom", IN: "India", CA: "Canada", AU: "Australia", DE: "Germany", FR: "France", ES: "Spain", NL: "Netherlands",
  IE: "Ireland", SG: "Singapore", AE: "United Arab Emirates", NZ: "New Zealand", ZA: "South Africa", PT: "Portugal", IT: "Italy", SE: "Sweden", BR: "Brazil", MX: "Mexico", JP: "Japan",
};
export const countryLabel = (code: string) => COUNTRY_NAME[code] ?? code;

export const DEFAULT_ROLES = ["Founder", "CEO", "Owner", "Managing Director", "Head of Growth", "Head of Sales"];

/**
 * The plain-rules reading of a request such as "Find 30 US digital marketing agencies with 5-30 employees that serve
 * SaaS companies". It only takes what the words say; anything it can't read is left empty for the person to fill in.
 */
export function parseIcpFallback(request: string): Icp | null {
  const raw = String(request ?? "").replace(/\s+/g, " ").trim().slice(0, 500);
  if (raw.length < 3) return null;
  let s = ` ${raw} `;
  const lower = s.toLowerCase();

  const qty = lower.match(/\b(?:find|get|show|give me|list)?\s*(\d{1,3})\s+(?!employees|people|staff|years?|days?)[a-z]/);
  const quantity = qty ? Math.min(MAX_QUANTITY, Math.max(1, Number(qty[1]))) : DEFAULT_QUANTITY;

  const size = lower.match(/(\d{1,6})\s*(?:-|–|—|to)\s*(\d{1,6})\s*(?:employees|people|staff|person|team members)/)
    ?? lower.match(/(?:under|fewer than|less than|up to)\s*(\d{1,6})\s*(?:employees|people|staff)/);
  let employeeMin: number | null = null, employeeMax: number | null = null;
  if (size && size.length === 3) { employeeMin = Number(size[1]); employeeMax = Number(size[2]); }
  else if (size) { employeeMax = Number(size[1]); }
  if (employeeMin !== null && employeeMax !== null && employeeMin > employeeMax) [employeeMin, employeeMax] = [employeeMax, employeeMin];

  const countries: string[] = [];
  for (const [name, code] of Object.entries(COUNTRIES).sort((a, b) => b[0].length - a[0].length)) {
    // "us" is also a word ("agencies like us"): only the capitalised "US" names the country.
    const re = name === "us" ? /(^|[^A-Za-z.])US(?=$|[^A-Za-z])/ : new RegExp(`(^|[^a-z.])${name.replace(/\./g, "\\.")}(?=$|[^a-z])`, "i");
    if (re.test(s)) { countries.push(code); s = s.replace(re, "$1 "); }
  }

  const market = s.match(/\b(?:that serve|that work with|which serve|serving|working with|who serve|who work with|focused on|specialising in|specializing in|for)\s+([a-z0-9][a-z0-9 &/+.-]{1,60}?)(?:\s+(?:companies|businesses|clients|brands|startups|firms))?(?=$|[,.;]|\s+(?:in|with|that|and)\s)/i);
  const targetMarket = market ? [market[1].trim().replace(/\s+(companies|businesses|clients|brands|firms)$/i, "")].filter((x) => x.length >= 2) : [];

  // The industry: what is left of the head of the sentence, before "with", "that", "serving"...
  let head = s.replace(/^\s*(?:please\s+)?(?:find|get|show|give me|list|search for|look for)\s+(?:me\s+)?/i, " ")
    .replace(/^\s*\d{1,3}\s+/, " ")
    .split(/\s(?:with|that|which|who|serving|working|focused|specialising|specializing|for|in|based|having)\s/i)[0];
  head = head.replace(/\b(companies|businesses)\b/gi, " ").replace(/[^A-Za-z0-9\u00C0-\uFFFF &/+-]/g, " ").replace(/\s+/g, " ").trim();
  const industry = singular(head).slice(0, 80);
  if (industry.length < 3) return null;

  const parsed = icpSchema.safeParse({ industry, keywords: [], countries, locations: [], employeeMin, employeeMax, targetMarket, roles: DEFAULT_ROLES, exclusions: [], quantity });
  return parsed.success ? parsed.data : null;
}

/** "digital marketing agencies" -> "digital marketing agency". Only the last word, and only the plain English endings. */
export function singular(phrase: string): string {
  const words = phrase.split(" ");
  const last = words.pop() ?? "";
  const one = /ies$/i.test(last) ? last.replace(/ies$/i, "y") : /(ss|us)$/i.test(last) ? last : /(ches|shes|xes)$/i.test(last) ? last.replace(/es$/i, "") : /s$/i.test(last) ? last.replace(/s$/i, "") : last;
  return [...words, one].join(" ").trim();
}

/** Validates whatever the model proposed; anything invalid is dropped field by field, and missing fields come from the rules. */
export function mergeIcp(modelOutput: unknown, fallback: Icp | null): Icp | null {
  const m = (modelOutput && typeof modelOutput === "object" ? modelOutput : {}) as Record<string, unknown>;
  const base = icpSchema.innerType().shape;
  // A model field counts only when it is PRESENT and valid and says something: a missing or empty answer never overrides what the rules read.
  const pick = <K extends keyof Icp>(k: K, schema: z.ZodTypeAny): Icp[K] | undefined => {
    const raw = m[k as string];
    if (raw === undefined || raw === null || (Array.isArray(raw) && raw.length === 0)) return undefined;
    const r = schema.safeParse(raw);
    return r.success ? (r.data as Icp[K]) : undefined;
  };
  const industry = pick("industry", base.industry) ?? fallback?.industry;
  if (!industry) return null;
  const merged = {
    industry,
    keywords: pick("keywords", base.keywords) ?? fallback?.keywords ?? [],
    countries: pick("countries", base.countries) ?? fallback?.countries ?? [],
    locations: pick("locations", base.locations) ?? fallback?.locations ?? [],
    employeeMin: pick("employeeMin", base.employeeMin) ?? fallback?.employeeMin ?? null,
    employeeMax: pick("employeeMax", base.employeeMax) ?? fallback?.employeeMax ?? null,
    targetMarket: pick("targetMarket", base.targetMarket) ?? fallback?.targetMarket ?? [],
    roles: pick("roles", base.roles) ?? fallback?.roles ?? DEFAULT_ROLES,
    exclusions: pick("exclusions", base.exclusions) ?? fallback?.exclusions ?? [],
    // The NUMBER the person asked for is read by the rules when they found one; a model never raises it.
    quantity: Math.min(fallback?.quantity ?? MAX_QUANTITY, pick("quantity", base.quantity) ?? fallback?.quantity ?? DEFAULT_QUANTITY),
    services: pick("services", base.services) ?? fallback?.services ?? [],
    // The segment is the person's one-click choice in the UI, never a model's guess.
    segment: fallback?.segment ?? null,
  };
  const r = icpSchema.safeParse(merged);
  if (r.success) return r.data;
  // An inconsistent size range: drop the range rather than the whole profile.
  const r2 = icpSchema.safeParse({ ...merged, employeeMin: null, employeeMax: null });
  return r2.success ? r2.data : null;
}

/** The ICP plus the workspace's saved exclusions (the person's standing "never these"). */
export function withSavedExclusions(icp: Icp, saved: { exclusions?: string[] } | null | undefined): Icp {
  // The saved list may hold long entries (the ideal client takes anything); a search's own exclusions are short phrases.
  const savedShort = (saved?.exclusions ?? []).map((x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, 60).trim()).filter(Boolean);
  const ex = Array.from(new Set([...icp.exclusions, ...savedShort])).slice(0, 10);
  return { ...icp, exclusions: ex };
}

/**
 * The ICP plus the saved ideal client's services (what the person sells), when the request named none. Fills the
 * proposal the person sees and edits; a profile they confirmed with services removed is never refilled.
 */
export function withSavedServices(icp: Icp, saved: { services?: string[] } | null | undefined): Icp {
  if (icp.services?.length || !saved?.services?.length) return icp;
  const services = Array.from(new Set(saved.services.map((x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, 60)).filter(Boolean))).slice(0, 6);
  return services.length ? { ...icp, services } : icp;
}

/** The saved places, read by plain rules: a recognised country becomes its code, anything else stays a place. */
function savedPlaces(targetLocations: string[] | undefined): { countries: string[]; locations: string[] } {
  const countries: string[] = [], locations: string[] = [];
  for (const place of targetLocations ?? []) {
    const clean = String(place ?? "").replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const code = COUNTRIES[clean.toLowerCase()];
    if (code) { if (!countries.includes(code)) countries.push(code); } else if (!locations.includes(clean.slice(0, 60))) locations.push(clean.slice(0, 60));
  }
  return { countries: countries.slice(0, 5), locations: locations.slice(0, 5) };
}
const sizeOk = (n: unknown): number | null => (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 1_000_000 ? n : null);

/**
 * The saved ideal client applied quietly to every typed search: what the request didn't say comes from the profile —
 * where (when no place was named), the company size (when none was named), the standing exclusions and the person's own
 * services. Anything the request did say wins. The person still sees every chip before a search starts.
 */
export function withSavedDefaults(icp: Icp, saved: { targetLocations?: string[]; minEmployees?: number | null; maxEmployees?: number | null; exclusions?: string[]; services?: string[] } | null | undefined): Icp {
  let out = withSavedServices(withSavedExclusions(icp, saved), saved);
  if (!saved) return out;
  if (!out.countries.length && !out.locations.length) {
    const places = savedPlaces(saved.targetLocations);
    if (places.countries.length || places.locations.length) out = { ...out, ...places };
  }
  if (out.employeeMin === null && out.employeeMax === null) {
    const min = sizeOk(saved.minEmployees), max = sizeOk(saved.maxEmployees);
    if ((min !== null || max !== null) && (min === null || max === null || min <= max)) out = { ...out, employeeMin: min, employeeMax: max };
  }
  return out;
}

/**
 * The saved ideal client (shared/fit.ts), read as a search profile by plain rules: no model call, nothing
 * invented. The first target industry says what kind of company to find and the rest become keywords; a
 * target location naming a recognised country becomes its code, anything else stays a place; the saved
 * exclusions carry over. Null when no target industry is saved — a search must know what to look for.
 */
export function icpFromIdealClient(p: { targetIndustries?: string[]; targetLocations?: string[]; exclusions?: string[]; services?: string[]; minEmployees?: number | null; maxEmployees?: number | null } | null | undefined): Icp | null {
  const industries = (p?.targetIndustries ?? []).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!industries.length) return null;
  const { countries, locations } = savedPlaces(p?.targetLocations);
  const min = sizeOk(p?.minEmployees), max = sizeOk(p?.maxEmployees);
  const size = min !== null && max !== null && min > max ? {} : { employeeMin: min, employeeMax: max };
  const out = icpSchema.safeParse({
    ...size,
    industry: industries[0].slice(0, 80),
    keywords: industries.slice(1, 9).map((x) => x.slice(0, 60)),
    countries: countries.slice(0, 5),
    locations: locations.slice(0, 5),
    exclusions: (p?.exclusions ?? []).map((x) => x.replace(/\s+/g, " ").trim().slice(0, 60)).filter(Boolean).slice(0, 10),
    // The saved services carry over: the searches then also look for businesses asking for that work (opportunity-queries).
    services: (p?.services ?? []).map((x) => x.replace(/\s+/g, " ").trim().slice(0, 60)).filter(Boolean).slice(0, 6),
  });
  return out.success ? out.data : null;
}

/** A short readable line: "digital marketing agency · US · 5–30 people · serves SaaS". */
export function describeIcp(i: Icp): string {
  const size = i.employeeMin && i.employeeMax ? `${i.employeeMin}–${i.employeeMax} people` : i.employeeMax ? `up to ${i.employeeMax} people` : i.employeeMin ? `${i.employeeMin}+ people` : "";
  return [i.industry, i.countries.map(countryLabel).join(", "), i.locations.join(", "), size, i.targetMarket.length ? `serves ${i.targetMarket.join(", ")}` : ""].filter(Boolean).join(" · ");
}

/* ── search strategies ─────────────────────────────────────────────────── */

export const MAX_QUERIES = 8;

/** The market as the word a company puts before what it is: "SaaS companies" -> "SaaS", "healthcare brands" -> "healthcare". */
export function marketWord(market: string): string {
  const m = String(market ?? "").replace(/\s+/g, " ").trim();
  const core = m.replace(/\s+(companies|company|businesses|business|brands|startups|start-ups|firms|clients|teams|organi[sz]ations|founders|providers|vendors)$/i, "").trim();
  return core && core.split(" ").length <= 3 ? core : "";
}
/** True when `text` already names `word` as whole words, any case ("SaaS marketing agency" names "SaaS"). */
const names = (text: string, word: string) => !!normText(word) && ` ${normText(text)} `.includes(` ${normText(word)} `);
const KEY_STOP = new Set(["for", "the", "in", "a", "an", "of", "and", "to", "with"]);
const keyWord = (w: string) => (/ies$/.test(w) ? w.replace(/ies$/, "y") : /(ss|us|is|as)$/.test(w) || w.length <= 3 ? w : /(sses|ches|shes|xes)$/.test(w) ? w.replace(/es$/, "") : w.replace(/s$/, ""));
/**
 * What a query asks for, ignoring wording that doesn't change the search: case, punctuation, plurals, little words,
 * "US"/"USA" for "United States", and word order. Two queries with the same key are one search.
 */
export function queryKey(q: string): string {
  const words = normText(String(q ?? "").replace(/\b(usa|u\.s\.a?\.?|us)\b/gi, "united states")).split(" ").filter((w) => w && !KEY_STOP.has(w)).map(keyWord);
  return Array.from(new Set(words)).sort().join(" ");
}

/**
 * Several phrasings, not one giant search: the ways such a company describes itself, with the place and the market.
 * Deterministic templates first; `extra` (model-proposed phrasings) only fill the remaining slots and pass the same
 * checks. Every query passes sanitizeQuery (no emails, phone numbers or links ever go to a search engine).
 */
/**
 * The places a search covers, in order: the regions/cities the person named, else every country they chose, else
 * nowhere in particular (worldwide: the phrasings carry no place). The account's own country is never added.
 */
export function searchPlaces(i: Icp): string[] {
  if (i.locations.length) return i.locations.slice(0, 5);
  if (i.countries.length) return i.countries.slice(0, 5).map(countryLabel);
  return [""];
}

/**
 * Which country one planned search is for (the country whose name it carries), so a provider that filters by country
 * gets the right one per search; with a single chosen country, that one. Undefined = no country filter (worldwide).
 */
export function countryOfQuery(q: string, i: Icp): string | undefined {
  if (i.countries.length === 1) return i.countries[0];
  const words = new Set(queryKey(q).split(" "));
  // Every word of the country's name is in the search; the longest name wins ("United Arab Emirates" over "United States").
  const hits = i.countries.filter((c) => queryKey(countryLabel(c)).split(" ").every((w) => words.has(w)));
  return hits.sort((a, b) => countryLabel(b).length - countryLabel(a).length)[0];
}

export function searchStrategies(i: Icp, extra: string[] = [], max = MAX_QUERIES): string[] {
  // Every chosen place gets its own phrasings, interleaved so the first searches already cover all of them (with one
  // place this is exactly the single-place plan). With services on the ICP, each place's phrasings alternate between
  // company-describing ones and opportunity-led ones (businesses asking for that work); with none, nothing changes.
  const perPlace = searchPlaces(i).map((place) => alternate(phrasingsFor(i, place), opportunityPhrasings(i, place)));
  const t: string[] = [];
  for (let r = 0; perPlace.some((xs) => r < xs.length); r++) for (const xs of perPlace) if (r < xs.length) t.push(xs[r]);
  // One owner-led search ("interior design studio Siliguri founder") closes the plan. Plans without services keep every
  // search they had and get it only in a spare slot; plans with services are usually full, so it takes their last one.
  const reserve = (i.services ?? []).length && max >= 6 && OWNER_LED(i) ? 1 : 0;
  const out = pickSearches(t, extra, max - reserve);
  if (out.length >= max) return out;
  const led = pickSearches([...out, ...ownerPhrasing(i, searchPlaces(i)[0], out)], [], max);
  return reserve && led.length === out.length ? pickSearches(t, extra, max) : led; // nothing to add: the slot goes back
}

/** An owner decides at a small company; a search for companies of 50 or more people is better without one. */
const OWNER_LED = (i: Icp) => (i.employeeMin ?? 0) < 50;

/**
 * One search for the person who owns such a company: the first kind of company the plan hasn't searched yet (the model
 * names up to 8, the phrasings use 4), else the industry, with the owner's title. It is an ordinary web search for the
 * company's own pages: no search operators, no social networks (shared/discovery.ts drops those results anyway).
 */
function ownerPhrasing(i: Icp, place: string, planned: string[]): string[] {
  if (!OWNER_LED(i)) return [];
  // The owner's word out of the title ("Founder & CEO" -> "founder"): a title like "Head of Marketing" is no owner's.
  const title = i.roles.map((r) => r.toLowerCase()).filter((r) => !NOT_SENIOR.test(r)).map((r) => r.match(TOP)?.[0]).find(Boolean) ?? "founder";
  const kind = [i.industry, ...i.keywords].find((k) => !planned.some((q) => names(q, k))) ?? i.industry;
  const { led, at } = marketTerms(i.targetMarket[0] ?? "", place);
  return [`${at(led(kind))} ${title}`];
}

/** a[0], b[0], a[1], b[1], …: with `b` empty this is exactly `a`, so an ICP without services plans the same searches as before. */
function alternate(a: string[], b: string[]): string[] {
  const out: string[] = [];
  for (let r = 0; r < a.length || r < b.length; r++) { if (r < a.length) out.push(a[r]); if (r < b.length) out.push(b[r]); }
  return out;
}

/** How a market and a place join a kind of company, each named once. With no market, `led` changes nothing. */
function marketTerms(market: string, place: string) {
  const lead = marketWord(market) || market;
  // Each market word once: a kind that already says part of the market gets only the missing words
  // ("B2B SaaS" + "SaaS marketing agency" -> "B2B SaaS marketing agency", not "B2B SaaS SaaS marketing agency").
  const leadWords = lead.split(" ").filter((w) => normText(w));
  const missing = (k: string) => leadWords.filter((w) => !names(k, w));
  const overlaps = (k: string) => missing(k).length < leadWords.length;                  // says some of the market
  const led = (k: string) => (missing(k).length ? `${missing(k).join(" ")} ${k}` : k);   // "SaaS marketing agency" already says it
  // And the place once: a market that already names it ("US healthcare brands") doesn't get "United States" again.
  const placeKey = queryKey(place).split(" ").filter(Boolean);
  const marketKey = new Set(queryKey(market).split(" "));
  const at = (q: string) => (placeKey.length && placeKey.every((w) => marketKey.has(w)) ? q : `${q} ${place}`.trim());
  return { led, at, overlaps };
}

/** The search phrasings for one place ("" = worldwide). */
function phrasingsFor(i: Icp, place: string): string[] {
  const market = i.targetMarket[0] ?? "";
  const kinds = [i.industry, ...i.keywords].slice(0, 4);
  const small = i.employeeMax !== null && i.employeeMax <= 50;
  const t: string[] = [];
  if (market) {
    // With a market, every phrasing names it, once. Measured on saved searches: phrasings without the market
    // ("SEO agency United States") returned about three times the directory and platform results and never a target
    // agency; market-led ones ("SaaS SEO agency United States") are the way such companies describe themselves.
    const { led, at, overlaps } = marketTerms(market, place);
    const forMarket = (k: string) => (overlaps(k) ? at(led(k)) : at(`${k} for ${market}`));
    for (const k of kinds.slice(0, 2)) {
      t.push(forMarket(k));                                                                 // A
      t.push(at(led(k)));                                                                   // C (was "${k} ${place}")
    }
    t.push(overlaps(i.industry) ? `${led(i.industry)} clients case study` : `${i.industry} ${market} clients case study`); // B
    if (small) t.push(at(`boutique ${led(i.industry)}`));
    for (const k of kinds.slice(2)) t.push(overlaps(k) ? at(led(k)) : at(`${k} ${market}`));
  } else {
    // No market stated: the plain phrasings, unchanged.
    for (const k of kinds.slice(0, 2)) t.push(`${k} ${place}`);
    if (small) t.push(`boutique ${i.industry} ${place}`);
    for (const k of kinds.slice(2)) t.push(`${k} ${place}`);
  }
  return t;
}

function pickSearches(t: string[], extra: string[], max: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  // One search per meaning: "digital marketing agencies for SaaS companies US" and "digital marketing agency for SaaS
  // companies United States" are the same search, so the second one never takes a slot (queryKey).
  const take = (q: string) => {
    const c = sanitizeQuery(q.replace(/\s+/g, " ").trim());
    if (!c.ok || seen.has(queryKey(c.query)) || out.length >= max) return false;
    seen.add(queryKey(c.query)); out.push(c.query); return true;
  };
  // Model phrasings get up to 3 reserved slots (they find wordings the templates don't); templates take the rest.
  const okExtra = extra.filter((q) => sanitizeQuery(q).ok).slice(0, 3);
  for (const q of t) { if (out.length >= max - okExtra.length) break; take(q); }
  for (const q of okExtra) take(q);
  for (const q of t) take(q);
  return out;
}

/* ── judging a company against the ICP ─────────────────────────────────── */

export interface ProspectProfile {
  name: string;
  /** The company's registrable domain: its country-code ending (.uk, .de) is evidence of where it is, when the page doesn't say. */
  domain?: string | null;
  industry?: string | null;
  description?: string | null;
  services?: string | null;
  location?: string | null;
  country?: string | null;
  employees?: string | null;
  targetCustomers?: string | null;
}

/** Country-code endings that really mean a country. Generic ones (.io, .co, .ai, .me, .tv) say nothing and are not here. */
const CCTLD: Record<string, string> = { uk: "GB", us: "US", in: "IN", ca: "CA", au: "AU", de: "DE", fr: "FR", es: "ES", nl: "NL", ie: "IE", sg: "SG", nz: "NZ", za: "ZA", pt: "PT", it: "IT", se: "SE", br: "BR", mx: "MX", jp: "JP", ae: "AE" };
export const countryFromDomain = (domain: string | null | undefined): string | null => {
  const tld = String(domain ?? "").toLowerCase().split(".").pop() ?? "";
  return CCTLD[tld] ?? null;
};

/**
 * A place that can only be in Canada: a province or territory (its name, or its code after a comma: "Montréal, QC"), or
 * a large city with no well-known namesake elsewhere. A city that exists in several countries (London, Vancouver,
 * Hamilton, Kingston, Halifax, Victoria) proves nothing, and neither does any text that also names a US state or the
 * US (several offices): those stay unknown, never a mismatch.
 */
const CA_PROVINCE_CODE = /,\s*(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\b/;
const CA_PLACE = /\b(alberta|british columbia|manitoba|new brunswick|newfoundland|nova scotia|northwest territories|nunavut|ontario|prince edward island|qu[eé]bec|saskatchewan|yukon|toronto|montr[eé]al|calgary|ottawa|edmonton|winnipeg|mississauga|saskatoon|brampton|markham|gatineau|kitchener)\b/i;
const US_NAMED = /\b(usa|u\.s\.a?\.?|united states|america)\b/i;
export function countryFromPlace(location: string | null | undefined): string | null {
  const t = String(location ?? "").slice(0, 200);
  if (!t.trim() || US_STATE_CODE.test(t) || US_NAMED.test(t)) return null;
  return CA_PROVINCE_CODE.test(t) || CA_PLACE.test(t) ? "CA" : null;
}

/** Words that say a company serves businesses or software/tech companies, and words that say it serves consumers. */
const B2B_WORDS = /\b(b2b|saas|software|tech|technology|enterprise|business[- ]to[- ]business|startups?)\b/i;
const B2C_WORDS = /\b(b2c|d2c|dtc|direct[- ]to[- ]consumer|consumer brands?|consumer products?|e-?commerce brands?)\b/i;
const B2B_MARKET = /\b(saas|b2b|software|tech)/i;

/** What the known-big rule needs of a stored finding: enough to read funding and hiring signals, nothing more. */
export interface FitFindingLike { kind: string; type: string; value: string; status: string; meta?: Record<string, unknown> | null }

/**
 * How well a company matches the run's ICP: the lead fit check (industry, place, exclusions) plus company size and
 * target market, combined by the SAME verdict rule (verdictFrom). Unknown is never a mismatch.
 *
 * With a SMALL size cap on the ICP (shared/opportunity-signals.ts knownBigApplies, ≤ 20 people) a company KNOWN to be
 * big — a stated headcount above the cap, disclosed funding or an accelerator badge, several confirmed full-time
 * openings (`extras.findings`) — is a weak fit: it likely has an in-house team and an investor's budget. An explicit
 * ask for outside help (freelance, contract, white-label…) cancels that, and a company that states none of it is
 * untouched: silence is never evidence.
 */
export function prospectFit(icp: Icp, p: ProspectProfile, extras: { findings?: FitFindingLike[] } = {}): FitResult {
  const ideal: IdealClient = {
    ...EMPTY_IDEAL_CLIENT,
    targetIndustries: [icp.industry, ...icp.keywords],
    targetLocations: [], // judged below: a country code is compared as a code, a city is never a mismatch for a country
    exclusions: icp.exclusions,
    // Size is judged below from the ICP's own employee range, against what the company states.
  };
  // WHAT KIND of company it is comes from the field that says so; only without one, from its own description.
  const industryText = p.industry?.trim() || [p.description, p.services].filter(Boolean).join(" · ") || null;
  const base = assessFit(ideal, { companyName: p.name, industry: industryText, location: null, fitSummary: [p.description, p.services, p.targetCustomers].filter(Boolean).join(" ") || null });
  if (base.verdict === "no_profile") return base;
  const signals: FitSignal[] = [...base.signals];

  if (icp.countries.length || icp.locations.length) {
    const want = [...icp.countries.map(countryLabel), ...icp.locations].join(", ");
    const stated = p.country?.trim().toUpperCase() || null;
    const fromDomain = stated ? null : countryFromDomain(p.domain);
    // A Canadian province or city on the company's own page is evidence of Canada (a stated country or web address wins).
    const fromPlace = stated || fromDomain ? null : countryFromPlace(p.location);
    const country = stated ?? fromDomain ?? fromPlace;
    const placeText = [p.location, country ? countryLabel(country) : null].filter(Boolean).join(", ");
    const placeHit = icp.locations.find((l) => placeText && locationMatches(l, placeText));
    if (country && icp.countries.length && !icp.countries.includes(country)) signals.push({ key: "location", label: "Location", status: "mismatch", detail: `It is in ${countryLabel(country)}${fromDomain ? ` (its web address ends .${p.domain!.split(".").pop()})` : fromPlace ? ` (its site says ${p.location!.trim().slice(0, 60)})` : ""}, not ${want}.` });
    else if ((country && icp.countries.includes(country) && !icp.locations.length) || placeHit) signals.push({ key: "location", label: "Location", status: "match", detail: `It is in ${placeText}, which matches ${want}.` });
    else if (placeText && icp.locations.length && country && icp.countries.includes(country)) signals.push({ key: "location", label: "Location", status: "unknown", detail: `It is in ${placeText}; not clear if that is ${icp.locations.join(", ")}.` });
    // A city or region alone is not compared with a country: unknown, never a mismatch.
    else signals.push({ key: "location", label: "Location", status: "unknown", detail: placeText ? `It says ${placeText}; the country isn't stated, so it isn't compared with ${want}.` : "Where it is based isn't known yet." });
  }

  const size = sizeSignal(icp.employeeMin, icp.employeeMax, p.employees);
  if (size) signals.push(size);
  if (icp.targetMarket.length) {
    const said = [p.targetCustomers, p.description, p.services].filter(Boolean).join(" ");
    const hit = said ? icp.targetMarket.find((m) => textMatches(m, said)) : undefined;
    if (!said) signals.push({ key: "market", label: "Who they serve", status: "unknown", detail: "Who they serve isn't known yet." });
    else if (hit) signals.push({ key: "market", label: "Who they serve", status: "match", detail: `They mention serving ${hit}.` });
    // Saying it serves ONLY consumers is a statement, not a silence: for a B2B or software market it is a mismatch.
    else if (icp.targetMarket.some((m) => B2B_MARKET.test(m)) && B2C_WORDS.test(said) && !B2B_WORDS.test(said)) signals.push({ key: "market", label: "Who they serve", status: "mismatch", detail: `They say they serve consumer (B2C) brands, not ${icp.targetMarket.join(" or ")}.` });
    // Not saying it is not the same as not doing it: a company that doesn't mention your market is unknown, not a mismatch.
    else signals.push({ key: "market", label: "Who they serve", status: "unknown", detail: `Their site doesn't mention ${icp.targetMarket.join(" or ")}.` });
  }
  let { verdict, headline } = verdictFrom(signals, base.excludedBy);
  // The kind of company is the core of the ICP: a company that isn't the kind you asked for is a weak fit, whatever else matches.
  const ind = signals.find((x) => x.key === "industry");
  if (ind?.status === "mismatch" && verdict !== "excluded") { verdict = "weak"; headline = "It isn't the kind of company you asked for."; }
  // A country the person named is a requirement, not a preference: a company whose own site (or web address) puts it in another
  // country is a weak fit however well the rest matches. A city or an unknown country is never a mismatch (handled above).
  const where = signals.find((x) => x.key === "location");
  if (where?.status === "mismatch" && icp.countries.length && verdict !== "excluded") { verdict = "weak"; headline = "It is based outside the country you asked for."; }
  // The same for a market the company says it does not serve (only consumers, when you asked for B2B or software companies).
  const market = signals.find((x) => x.key === "market");
  if (market?.status === "mismatch" && verdict !== "excluded" && verdict !== "weak") { verdict = "weak"; headline = "It says it serves consumers, not the market you asked for."; }
  // "Known big" (see the doc above): acts only on what the company itself states, and only for a small-team ICP.
  if (knownBigApplies(icp) && verdict !== "excluded") {
    const findings = extras.findings ?? [];
    const ownText = [p.description, p.services, p.targetCustomers, p.employees].filter(Boolean).join(" · ");
    const help = outsideHelpIn([ownText, ...findings.map((f) => f.value)].join(" · "));
    const reasons: string[] = [];
    const hc = parseHeadcount(p.employees);
    if (hc && hc.min > icp.employeeMax!) reasons.push(`a stated team of ${String(p.employees).trim().slice(0, 40)}`);
    const corp = bigCompanyIn(ownText);
    if (corp) reasons.push(`it says "${corp}"`);
    const funded = findings.find((f) => f.kind === "signal" && f.type === "FUNDING" && f.status === "confirmed");
    if (funded) reasons.push(`announced funding (${funded.value.slice(0, 60)})`);
    const fullTime = findings.filter((f) => f.kind === "signal" && f.type === "HIRING" && f.status === "confirmed"
      && ((f.meta?.hiringKind ?? classifyHiring(f.value)) === "full_time"));
    if (fullTime.length >= 2) reasons.push(`${fullTime.length} full-time openings`);
    if (reasons.length && !help) {
      signals.push({ key: "size", label: "Company scale", status: "mismatch", detail: `Signs of an in-house team or an investor's budget: ${reasons.join("; ")} — likely beyond a freelance engagement.` });
      if (verdict !== "weak") { verdict = "weak"; headline = "Known to be bigger than the small clients you asked for."; }
    } else if (reasons.length && help) {
      signals.push({ key: "size", label: "Company scale", status: "match", detail: `Bigger-company signs (${reasons.join("; ")}), but they ask for outside help: "${help}".` });
    }
  }
  const missing = signals.filter((s) => s.status === "unknown").map((s) => s.label.toLowerCase());
  return { verdict, headline, signals, excludedBy: base.excludedBy, missing };
}

/** True when the company is known to be the kind of business the ICP asks for. Anything less is not worth deeper research. */
export const industryMatched = (fit: Pick<FitResult, "signals"> | null | undefined): boolean => !!fit?.signals.some((x) => x.key === "industry" && x.status === "match");

/**
 * A senior decision-maker for buying services, from the title the company's own page gives: an owner or the top of
 * the company (founder, owner, CEO, president, managing director, managing or founding partner, a partner, general
 * manager) or the head of the function that buys (a head, VP, director or chief of marketing, growth, sales, revenue,
 * business development, demand generation, go-to-market or brand). Everyone else named on the site (an SEO director,
 * a growth marketing manager, a content strategist, an assistant to the CEO) is a real employee, never a decision-maker.
 * Measured: 4 of 9 people shown as "decision maker" on ready cards were staff in delivery roles.
 */
const NOT_SENIOR = /\b(assistant|associate|intern|junior|jr|trainee|apprentice|deputy|coordinator|to the|product owner)\b/;
const VP = /\b(vice[- ]president|vp|svp|evp)\b/;
const TOP = /\b(co-?founder|founder|founding partner|owner|co-?owner|ceo|chief executive|president|managing director|managing partner|general manager|proprietor)\b/;
const C_LEVEL = /\b(cmo|cro|cgo|chief (marketing|growth|revenue|sales|commercial|business|operating) officer)\b/;
const LEAD = /\b(head|director|chief)\b/;
const BUYING_FUNCTION = /\b(marketing|growth|sales|revenue|business development|biz ?dev|demand gen(eration)?|go[- ]to[- ]market|gtm|commercial|brand)\b/;
export function isSeniorDecisionMaker(title: string | null | undefined): boolean {
  const t = ` ${String(title ?? "").toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ").trim()} `;
  if (t.trim().length < 2 || NOT_SENIOR.test(t)) return false;
  if (VP.test(t)) return BUYING_FUNCTION.test(t); // "VP, Tech Enablement" is not; "VP of Marketing" is
  if (TOP.test(t) || C_LEVEL.test(t)) return true;
  // "Partner" as a title (an agency's owners), not "Partnerships Manager" or "Partner Success Lead".
  if (/\b(senior |equity |principal )?partner\b/.test(t) && !/\bpartner(s|ships?)?\s+(manager|marketing|success|lead|specialist|program|relations)\b|\bpartnerships?\b/.test(t)) return true;
  return LEAD.test(t) && BUYING_FUNCTION.test(t);
}

/** Decision-maker relevance: earlier in the ICP's role list is more relevant; a title that matches none is still kept, ranked last. */
export function roleRank(icp: Pick<Icp, "roles">, title: string): number {
  const roles = icp.roles.length ? icp.roles : DEFAULT_ROLES;
  const i = roles.findIndex((r) => textMatches(r, title) || title.toLowerCase().includes(r.toLowerCase()));
  return i < 0 ? roles.length : i;
}
