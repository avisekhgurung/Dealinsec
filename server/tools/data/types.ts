/**
 * Data shapes for the three programmatic page sets (21 Nov 2026), built with the programmatic-seo playbooks
 * (github.com/coreyhaines31/marketingskills, skills/programmatic-seo): Templates x Personas, Templates, Personas.
 *
 *  - /tools/cold-email-templates/for-<slug>  ColdEmailSpec    (any country)
 *  - /tools/quotation-format/for-<slug>      QuotationSpec    (India: reuses the invoice-format SAC/GST data)
 *  - /how-to-get-clients/<slug>              GetClientsSpec   (any country)
 *
 * The rule every field serves: each page must be worth reading on its own, not a template with a word swapped. So
 * the fields that carry the page (intro, signals, templates, places, mistakes, FAQ) are written per page, by hand,
 * and server/tools/programmatic-sets.test.ts checks they are not repeated between pages.
 *
 * Content rules (the tests enforce what they can):
 *  - No invented statistics, reply rates, client counts or prices presented as fact. Ranges are "commonly" or
 *    "often", never a number with a source that doesn't exist.
 *  - DealInSec is described only as shared/product-facts.ts allows: it researches companies with sources and drafts
 *    a first message; the person reads, approves and sends it themselves. It never sends on its own, never verifies
 *    contact details, never guarantees clients or replies.
 *  - Cold emails are short, specific to something public and checkable about the company, ask one small question,
 *    and end with a plain way to say no. No fake familiarity ("loved your recent post!"), no false urgency.
 *  - Placeholders use curly braces: {First name}, {Company}, {Your name}, and a named observation such as
 *    {what you noticed}. Nothing else in braces.
 */

export interface Faq {
  q: string;
  a: string;
}

/** "Cold email templates for {service}" — one page per service a freelancer or small agency sells. */
export interface ColdEmailSpec {
  /** URL part after "for-": "web-designers". Lowercase, hyphens. */
  slug: string;
  /** The people who sell it, plural, as a page heading: "Web designers". */
  plural: string;
  /** The service, as a noun phrase: "web design". */
  service: string;
  /** 90–140 words, written for this service only: why cold email works or doesn't for it, and what makes a good one. */
  intro: string;
  /** 4–6 kinds of business that commonly buy this service, each with a short reason. */
  idealClients: { type: string; why: string }[];
  /** 4–5 public, checkable signs that a business may need this service, and how to check each one in a minute. */
  signals: { signal: string; check: string }[];
  /** Exactly 3 first emails: one built on an observation, one offering something small and useful, one for a
   *  business that recently changed (a launch, a hire, a new location). Body 50–120 words, plain text, line breaks
   *  as "\n", ending with a no-pressure way out. */
  templates: { name: string; when: string; subject: string; body: string }[];
  /** One follow-up, sent once, 4–7 days later, that adds something new. Body 30–80 words. */
  followUp: { subject: string; body: string };
  /** 6–8 subject lines, lowercase-friendly, under 50 characters, no clickbait. */
  subjectLines: string[];
  /** 3–4 mistakes specific to cold-emailing for this service. */
  mistakes: string[];
  /** Exactly 3 FAQs a person selling this service would ask. Answers 40–90 words. */
  faq: Faq[];
  /** <meta name="description">, 120–158 characters. */
  metaDescription: string;
}

/** "{Profession} quotation format" — one page per profession in server/tools/programmatic.ts PROFESSION_SPECS; the
 *  SAC code, GST rate and sample line items come from there, so only the quoting-specific parts live here. */
export interface QuotationSpec {
  /** Must equal a PROFESSION_SPECS slug. */
  slug: string;
  /** 90–140 words on how this profession should quote (not invoice): what clients compare, what to pin down first. */
  intro: string;
  /** 4–6 things a quotation for this profession should state as included. */
  scopeIncludes: string[];
  /** 3–5 things to state as NOT included (the usual source of disputes for this profession). */
  exclusions: string[];
  /** One or two sentences on the usual advance or milestone pattern for this profession, hedged ("commonly"). */
  advanceNorm: string;
  /** A sensible validity for a quote in this profession, in days (7–30), and why, in one sentence. */
  validityDays: number;
  validityWhy: string;
  /** One sentence on revisions or changes for this profession (how many rounds, what counts as a change). */
  revisionsNote: string;
  /** Exactly 3 FAQs about quoting for this profession. Answers 40–90 words. */
  faq: Faq[];
  /** <meta name="description">, 120–158 characters. */
  metaDescription: string;
}

/** "How to get clients as a {service} business" — one page per service. */
export interface GetClientsSpec {
  /** Matches a ColdEmailSpec slug, so the page can link to that service's email templates. */
  slug: string;
  /** "Graphic designers". */
  plural: string;
  /** "graphic design". */
  service: string;
  /** <title> before the site name, under 60 characters. */
  metaTitle: string;
  /** <meta name="description">, 120–158 characters. */
  metaDescription: string;
  /** On-page H1. */
  h1: string;
  /** 100–150 words: the honest answer first, specific to this service. */
  intro: string;
  /** 4–5 kinds of client that pay well and buy repeatedly for this service, with why. */
  bestClients: { type: string; why: string }[];
  /** 5–6 specific places or channels where those clients can be found, and how to use each (not generic advice). */
  whereToFind: { place: string; how: string }[];
  /** 4–5 public signs a business needs this service right now, and how to check each. */
  needSignals: { signal: string; check: string }[];
  /** A five-step week, one line each, that someone could start on Monday. */
  weekPlan: string[];
  /** How this service is commonly priced (models, what drives the price), with no invented figures. 2–3 sentences. */
  pricingNote: string;
  /** 3–4 mistakes that keep people in this service short of clients. */
  mistakes: string[];
  /** Exactly 3 FAQs. Answers 40–90 words. */
  faq: Faq[];
}
