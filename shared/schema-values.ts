/**
 * The plain values and helpers of the data model: options, money and locale primitives, plan checks, standard
 * terms, record numbers. Nothing here touches the database, so the browser can import it without pulling in the
 * table definitions (drizzle) that live in ./schema.ts. ./schema.ts re-exports all of it, so server code and
 * existing "@shared/schema" imports keep working unchanged.
 */
import { z } from "zod";

// Legacy enum options — kept for backward compat with existing UI helpers.
// New deals can store any string here (validated client-side against taxonomy).
export const platformOptions = ["Instagram", "YouTube", "Twitter", "Facebook"] as const;
export const contentTypeOptions = ["Reel", "Video", "Story", "Post"] as const;
export const frequencyOptions = [
  "One-time",
  "Per week",
  "Per month",
  "Per quarter",
  "Per event",
  "Per session",
  "Per day",
  "Per hour",
] as const;


// Deliverable is now generic — `platform` and `contentType` accept any string
// (e.g. "Instagram"/"Reel" for Creator, "Wedding photography"/"Per shoot" for
// Service Vendor). Frontend validates against the taxonomy.
export const deliverableSchema = z.object({
  id: z.string(),
  platform: z.string().min(1),
  contentType: z.string().min(1),
  quantity: z.number().min(1),
  frequency: z.string().min(1),
  notes: z.string().optional(),
});

export type Deliverable = z.infer<typeof deliverableSchema>;

export const dealStatusOptions = ["Pending", "Active", "Completed"] as const;
export const contractStatusOptions = ["Signed", "Active", "Completed"] as const;
export const invoiceStatusOptions = ["Unpaid", "Paid"] as const;
export const userRoleOptions = ["influencer", "brand"] as const;

// ═══════════════════════════════════════════════════════════════════════
// LOCALE + MONEY PRIMITIVES
//
// DealInSec is no longer India-only. A freelancer picks a country and every
// amount, document and message follows that country's conventions. India is
// one country among many here — it is the DEFAULT, never a special case, so
// every row written before these columns existed reads back as IN/INR/en-IN/
// Asia/Kolkata and behaves exactly as it does today.
// ═══════════════════════════════════════════════════════════════════════

export interface CurrencyMeta {
  /** ISO-4217 alphabetic code. */
  code: string;
  /** Glyph for tight spaces only — input adornments, table headers. Real
   *  formatting goes through Intl with the user's locale, never this alone
   *  (locale decides symbol placement, grouping and the space, not us). */
  symbol: string;
  /** ISO-4217 minor-unit exponent — the number of decimal places the currency
   *  actually has. 2 for most, 0 for JPY (a yen has no sub-unit), 3 for the
   *  Gulf dinars. Anything converting between major and minor units MUST read
   *  this. `* 100` is the bug this field exists to prevent. */
  exponent: number;
  name: string;
}

/** The currencies we support. Adding one is a data row, not a code change —
 *  including a 0-exponent or 3-exponent currency, because every conversion
 *  derives its factor from `exponent`. */
export const CURRENCIES = {
  INR: { code: "INR", symbol: "₹",   exponent: 2, name: "Indian Rupee" },
  USD: { code: "USD", symbol: "$",   exponent: 2, name: "US Dollar" },
  GBP: { code: "GBP", symbol: "£",   exponent: 2, name: "Pound Sterling" },
  EUR: { code: "EUR", symbol: "€",   exponent: 2, name: "Euro" },
  AUD: { code: "AUD", symbol: "A$",  exponent: 2, name: "Australian Dollar" },
  CAD: { code: "CAD", symbol: "C$",  exponent: 2, name: "Canadian Dollar" },
  NZD: { code: "NZD", symbol: "NZ$", exponent: 2, name: "New Zealand Dollar" },
  SGD: { code: "SGD", symbol: "S$",  exponent: 2, name: "Singapore Dollar" },
  AED: { code: "AED", symbol: "د.إ", exponent: 2, name: "UAE Dirham" },
  CHF: { code: "CHF", symbol: "CHF", exponent: 2, name: "Swiss Franc" },
  ZAR: { code: "ZAR", symbol: "R",   exponent: 2, name: "South African Rand" },
  // Added Sep 2026 to bill the large freelance markets in their own money
  // (ISO-4217 exponents: VND/KRW/CLP are 0; KWD/BHD/OMR are 3).
  PKR: { code: "PKR", symbol: "Rs", exponent: 2, name: "Pakistani Rupee" },
  BDT: { code: "BDT", symbol: "৳", exponent: 2, name: "Bangladeshi Taka" },
  NPR: { code: "NPR", symbol: "Rs", exponent: 2, name: "Nepalese Rupee" },
  LKR: { code: "LKR", symbol: "Rs", exponent: 2, name: "Sri Lankan Rupee" },
  PHP: { code: "PHP", symbol: "₱", exponent: 2, name: "Philippine Peso" },
  IDR: { code: "IDR", symbol: "Rp", exponent: 2, name: "Indonesian Rupiah" },
  VND: { code: "VND", symbol: "₫", exponent: 0, name: "Vietnamese Dong" },
  THB: { code: "THB", symbol: "฿", exponent: 2, name: "Thai Baht" },
  MYR: { code: "MYR", symbol: "RM", exponent: 2, name: "Malaysian Ringgit" },
  HKD: { code: "HKD", symbol: "HK$", exponent: 2, name: "Hong Kong Dollar" },
  CNY: { code: "CNY", symbol: "CN¥", exponent: 2, name: "Chinese Yuan" },
  KRW: { code: "KRW", symbol: "₩", exponent: 0, name: "South Korean Won" },
  TWD: { code: "TWD", symbol: "NT$", exponent: 2, name: "New Taiwan Dollar" },
  SAR: { code: "SAR", symbol: "SAR", exponent: 2, name: "Saudi Riyal" },
  QAR: { code: "QAR", symbol: "QAR", exponent: 2, name: "Qatari Riyal" },
  KWD: { code: "KWD", symbol: "KWD", exponent: 3, name: "Kuwaiti Dinar" },
  BHD: { code: "BHD", symbol: "BHD", exponent: 3, name: "Bahraini Dinar" },
  OMR: { code: "OMR", symbol: "OMR", exponent: 3, name: "Omani Rial" },
  ILS: { code: "ILS", symbol: "₪", exponent: 2, name: "Israeli New Shekel" },
  TRY: { code: "TRY", symbol: "₺", exponent: 2, name: "Turkish Lira" },
  EGP: { code: "EGP", symbol: "E£", exponent: 2, name: "Egyptian Pound" },
  NGN: { code: "NGN", symbol: "₦", exponent: 2, name: "Nigerian Naira" },
  KES: { code: "KES", symbol: "KSh", exponent: 2, name: "Kenyan Shilling" },
  GHS: { code: "GHS", symbol: "GH₵", exponent: 2, name: "Ghanaian Cedi" },
  MAD: { code: "MAD", symbol: "MAD", exponent: 2, name: "Moroccan Dirham" },
  BRL: { code: "BRL", symbol: "R$", exponent: 2, name: "Brazilian Real" },
  MXN: { code: "MXN", symbol: "MX$", exponent: 2, name: "Mexican Peso" },
  COP: { code: "COP", symbol: "COL$", exponent: 2, name: "Colombian Peso" },
  CLP: { code: "CLP", symbol: "CLP$", exponent: 0, name: "Chilean Peso" },
  ARS: { code: "ARS", symbol: "ARS$", exponent: 2, name: "Argentine Peso" },
  PEN: { code: "PEN", symbol: "S/", exponent: 2, name: "Peruvian Sol" },
  PLN: { code: "PLN", symbol: "zł", exponent: 2, name: "Polish Złoty" },
  SEK: { code: "SEK", symbol: "kr", exponent: 2, name: "Swedish Krona" },
  NOK: { code: "NOK", symbol: "kr", exponent: 2, name: "Norwegian Krone" },
  DKK: { code: "DKK", symbol: "kr", exponent: 2, name: "Danish Krone" },
  CZK: { code: "CZK", symbol: "Kč", exponent: 2, name: "Czech Koruna" },
  HUF: { code: "HUF", symbol: "Ft", exponent: 2, name: "Hungarian Forint" },
  RON: { code: "RON", symbol: "lei", exponent: 2, name: "Romanian Leu" },
  // Exponent 0 — ¥1,250 is 1250 minor units, not 125000. Kept in the supported
  // set deliberately: it is the row that keeps the exponent logic honest.
  JPY: { code: "JPY", symbol: "¥",   exponent: 0, name: "Japanese Yen" },
} as const satisfies Record<string, CurrencyMeta>;

export type CurrencyCode = keyof typeof CURRENCIES;
export const currencyOptions = Object.keys(CURRENCIES) as CurrencyCode[];

/** India, and the exact values every pre-expansion row backfills to. */
export const DEFAULT_LOCALE_SETTINGS = {
  country: "IN",
  currency: "INR",
  locale: "en-IN",
  timezone: "Asia/Kolkata",
} as const satisfies LocaleSettings;

export interface LocaleSettings {
  /** ISO-3166-1 alpha-2. */
  country: string;
  currency: CurrencyCode;
  /** BCP-47. */
  locale: string;
  /** IANA tz database name. */
  timezone: string;
}

/** The columns carrying locale, on `users` and on `organizations` alike. */
export type LocaleFields = {
  country?: string | null;
  currency?: string | null;
  locale?: string | null;
  timezone?: string | null;
};

/** Currency metadata for a code, falling back to INR.
 *
 *  The fallback is deliberate and load-bearing: an unrecognised code can only
 *  mean corrupt or hand-edited data, and a money screen that renders in the
 *  wrong currency is recoverable while one that throws is not. Callers that
 *  need to KNOW a code is supported should test `code in CURRENCIES`. */
export function getCurrency(code?: string | null): CurrencyMeta {
  const normalized = code?.trim().toUpperCase();
  const key = (normalized && normalized in CURRENCIES ? normalized : DEFAULT_LOCALE_SETTINGS.currency) as CurrencyCode;
  return CURRENCIES[key];
}

/** The effective locale for a user or an organization row.
 *
 *  Each field falls back independently, because "existing Indian behaviour
 *  stays bit-identical" has to hold for half-populated rows too. */
export function getLocaleSettings(source?: LocaleFields | null): LocaleSettings {
  return {
    country: source?.country?.trim().toUpperCase() || DEFAULT_LOCALE_SETTINGS.country,
    currency: getCurrency(source?.currency).code as CurrencyCode,
    locale: source?.locale?.trim() || DEFAULT_LOCALE_SETTINGS.locale,
    timezone: source?.timezone?.trim() || DEFAULT_LOCALE_SETTINGS.timezone,
  };
}

/** Which locale a DOCUMENT prints in when a user belongs to an organization.
 *
 *  The org wins. Deals, agreements and invoices are owned by the organization
 *  (see the organizations comment below), so a member in Berlin raising an
 *  invoice for a Mumbai agency must not quietly print euros. A member's own
 *  row still drives their personal UI — pass the user alone for that. */
export function resolveLocaleSettings(
  org?: LocaleFields | null,
  user?: LocaleFields | null,
): LocaleSettings {
  return getLocaleSettings({
    country: org?.country || user?.country,
    currency: org?.currency || user?.currency,
    locale: org?.locale || user?.locale,
    timezone: org?.timezone || user?.timezone,
  });
}

// ── Minor units ────────────────────────────────────────────────────────
// EVERY money value stored, transported or validated by this app is an
// integer count of MINOR units — paise, cents, yen. Never a float, never a
// major unit. Whole rupees could not represent $1,250.50 or a €18.81 VAT
// line; floats cannot represent money at all.
//
// The property names carry the unit (`dealAmountMinor`, `rateMinor`) so a
// reader can never mistake one for the other, and so the compiler flags every
// site that still thinks in rupees rather than letting it be wrong silently.

/** 10**exponent for a currency: 100 for INR/USD/GBP, 1 for JPY. */
export function minorUnitFactor(currency?: string | null): number {
  return 10 ** getCurrency(currency).exponent;
}

/** Upper bound on any stored money value, in minor units.
 *
 *  1e11 minor units is ₹1,000,000,000 — the exact ceiling the whole-rupee
 *  schema enforced before this migration, preserved rather than widened. Well
 *  inside both int8 and Number.MAX_SAFE_INTEGER, so sums and tax products stay
 *  exact. Its real job is rejecting a fat-fingered extra zero. */
export const MAX_AMOUNT_MINOR = 100_000_000_000;

/** Major units as a human types them (1250.50) → minor units (125050).
 *
 *  Rounds, because binary floats cannot hold 19.99: `19.99 * 100` is
 *  1998.9999999999998, and truncating there loses a cent on every such amount.
 *  Throws rather than coercing a non-finite input — a money function that
 *  quietly returns 0 writes a free deal to the database. */
export function toMinor(major: number, currency?: string | null): number {
  if (!Number.isFinite(major)) {
    throw new RangeError(`toMinor: ${major} is not a finite amount`);
  }
  return Math.round(major * minorUnitFactor(currency));
}

/** Minor units → major, for DISPLAY and for seeding an edit field only.
 *
 *  The result is a float. Never store it, never sum a list of them — sum in
 *  minor units and convert once at the end, and send anything a human edited
 *  back through toMinor(). */
export function fromMinor(minor: number, currency?: string | null): number {
  return minor / minorUnitFactor(currency);
}

/** The shape every money field in a request body must satisfy: a non-negative
 *  integer count of minor units. The `.int()` is what stops a "1250.50" from
 *  ever reaching a bigint column. */
export const amountMinorSchema = z.number().int().nonnegative().max(MAX_AMOUNT_MINOR);

export const feedbackCategories = ["suggestion", "bug", "praise", "other"] as const;

export const planOptions = ["free", "pro"] as const;
export const planTermOptions = ["monthly", "yearly"] as const;

// DealInSec Pro: subscription with the unlimited full workflow (agreements,
// invoices, payment tracking). A user is Pro while `plan` is "pro" and the
// expiry is in the future. `planExpiresAt` is a Date on the server but an ISO
// string once serialized over the API, so both are accepted — this helper is
// shared by server route guards and client UI.
export function hasActivePro(
  user?: { plan?: string | null; planExpiresAt?: Date | string | null } | null,
): boolean {
  // Agency (Nov 2026) is Pro-and-above: every Pro gate opens for it.
  if (!user || (user.plan !== "pro" && user.plan !== "agency") || !user.planExpiresAt) return false;
  const expires = new Date(user.planExpiresAt).getTime();
  return Number.isFinite(expires) && expires > Date.now();
}

/** The Agency tier specifically (its own allowances and seat count). Pro gates use hasActivePro, which includes it. */
export function hasActiveAgency(
  user?: { plan?: string | null; planExpiresAt?: Date | string | null } | null,
): boolean {
  if (!user || user.plan !== "agency" || !user.planExpiresAt) return false;
  const expires = new Date(user.planExpiresAt).getTime();
  return Number.isFinite(expires) && expires > Date.now();
}

/**
 * The Starter tier (22 Nov 2026): a paid plan below Pro, with its own smaller allowances. It is NOT Pro: hasActivePro
 * and hasProAccess are false for it, so extra seats and any Pro gate stay closed.
 */
export function hasActiveStarter(
  user?: { plan?: string | null; planExpiresAt?: Date | string | null } | null,
): boolean {
  if (!user || user.plan !== "starter" || !user.planExpiresAt) return false;
  const expires = new Date(user.planExpiresAt).getTime();
  return Number.isFinite(expires) && expires > Date.now();
}

// ₹99 Deal Boost: unlimited deals + quotations for a month. Same Date|string
// tolerance as hasActivePro. Does NOT unlock Pro-only features.
export function hasActiveDealBoost(
  user?: { dealBoostExpiresAt?: Date | string | null } | null,
): boolean {
  if (!user?.dealBoostExpiresAt) return false;
  const expires = new Date(user.dealBoostExpiresAt).getTime();
  return Number.isFinite(expires) && expires > Date.now();
}

// ── 7-day Pro trial ────────────────────────────────────────────────────
// All Pro features unlocked for TRIAL_DAYS after onboarding. Granted once
// per owner, ever, by server/trial.ts. Same Date|string tolerance as above.

export const TRIAL_DAYS = 7;

export function hasActiveTrial(
  user?: { trialEndsAt?: Date | string | null } | null,
): boolean {
  if (!user?.trialEndsAt) return false;
  const ends = new Date(user.trialEndsAt).getTime();
  return Number.isFinite(ends) && ends > Date.now();
}

/** THE entitlement helper. Every server gate and every client "can I do X"
 *  check uses this. Display code must NOT — it has to tell paid Pro and
 *  trial apart (a trialist never sees the same card as a paying customer). */
export function hasProAccess(
  user?: {
    plan?: string | null;
    planExpiresAt?: Date | string | null;
    trialEndsAt?: Date | string | null;
  } | null,
): boolean {
  return hasActivePro(user) || hasActiveTrial(user);
}

/** 0 when no active trial; otherwise 1..TRIAL_DAYS. UI renders 1 as
 *  "Last day", never "1 day left". */
export function getTrialDaysLeft(
  user?: { trialEndsAt?: Date | string | null } | null,
): number {
  if (!hasActiveTrial(user)) return 0;
  const d = Math.ceil((new Date(user!.trialEndsAt as any).getTime() - Date.now()) / 86_400_000);
  return Math.min(TRIAL_DAYS, Math.max(1, d));
}

export type SubscriptionType = "FREE" | "STARTER_MONTHLY" | "PRO_MONTHLY" | "PRO_YEARLY" | "AGENCY_MONTHLY" | "TRIAL";
export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "FREE" | "TRIAL" | "TRIAL_EXPIRED";

type PlanFields = {
  plan?: string | null;
  planTerm?: string | null;
  planExpiresAt?: Date | string | null;
  trialStartedAt?: Date | string | null;
  trialEndsAt?: Date | string | null;
};

// Display only — never derive an entitlement from this (use hasProAccess).
// Paid Pro is checked FIRST so a Pro purchase mid-trial reads "Pro".
export function getSubscriptionType(user?: PlanFields | null): SubscriptionType {
  if (hasActiveAgency(user)) return "AGENCY_MONTHLY";
  if (hasActivePro(user)) return user?.planTerm === "monthly" ? "PRO_MONTHLY" : "PRO_YEARLY";
  if (hasActiveTrial(user)) return "TRIAL";
  if (hasActiveStarter(user)) return "STARTER_MONTHLY";
  return "FREE";
}

/** True only for accounts that actually LIVED a trial and let it lapse.
 *  Migrated accounts were marked trial-consumed with started == ends, so the
 *  strict `>` keeps them plain FREE, never TRIAL_EXPIRED. */
export function hasLapsedTrial(user?: PlanFields | null): boolean {
  if (!user?.trialStartedAt || !user?.trialEndsAt || hasActiveTrial(user)) return false;
  return new Date(user.trialEndsAt).getTime() > new Date(user.trialStartedAt).getTime();
}

// Derived, not stored: ACTIVE = Pro in force; EXPIRED = was Pro, term lapsed
// (renew prompt); TRIAL/TRIAL_EXPIRED = trial in force / lapsed; FREE =
// never subscribed (or fully reverted). Display only — never an entitlement.
export function getSubscriptionStatus(user?: PlanFields | null): SubscriptionStatus {
  if (hasActivePro(user) || hasActiveStarter(user)) return "ACTIVE";
  if (user?.plan === "pro" || user?.plan === "agency" || user?.plan === "starter") return "EXPIRED";
  if (hasActiveTrial(user)) return "TRIAL";
  if (hasLapsedTrial(user)) return "TRIAL_EXPIRED";
  return "FREE";
}

// Deal Credits as displayed everywhere: the monthly allowance plus any legacy
// purchased/referral credits (spent only after monthly hits 0).
export function getDealCredits(
  user?: { monthlyDealCredits?: number | null; purchasedDealCredits?: number | null } | null,
): { monthly: number; purchased: number; total: number } {
  const monthly = user?.monthlyDealCredits ?? 0;
  const purchased = user?.purchasedDealCredits ?? 0;
  return { monthly, purchased, total: monthly + purchased };
}


export const deliverableModeOptions = ["all", "any_one"] as const;

// Selectable standard T&Cs applied on quotations / deals.
// Wording is deal-type-neutral on purpose — these defaults appear on every deal
// type (creators, freelancers, consultants, service vendors), so they avoid
// creator-only words like "video" or "posting" and use "deliverables/work"
// instead. IDs are stable; only labels are looked up at render time.
/**
 * Standard terms, tagged with the document phases where they belong.
 * A term about QUOTATION VALIDITY has no business on an executed agreement —
 * the quotation's validity is spent the moment the agreement exists — so each
 * document filters to its own phase. `payment: true` marks terms that define
 * the payment structure: when any of these are selected, the agreement's
 * Compensation clause defers to them instead of printing its default schedule.
 */
export const STANDARD_TERMS = [
  { id: "validity_30", label: "This quotation is valid for 30 days from the date of issue.", phases: ["quotation"], payment: false },
  { id: "advance_50", label: "50% advance payment is required to confirm the project.", phases: ["quotation", "agreement"], payment: true },
  { id: "balance_7d", label: "The remaining 50% is due within 7 days of final delivery of the agreed deliverables.", phases: ["quotation", "agreement"], payment: true },
  { id: "revisions_2", label: "Up to 2 rounds of revisions are included. All change requests must be submitted together at one time.", phases: ["quotation", "agreement"], payment: false },
  { id: "cancellation", label: "If the project is cancelled after work has started, the advance payment is non-refundable. If the work has already been delivered, full payment may be required.", phases: ["quotation", "agreement"], payment: false },
] as const;

export type StandardTermId = typeof STANDARD_TERMS[number]["id"];
export type TermPhase = "quotation" | "agreement";

/** The standard terms that belong on a given document. */
export function termsForPhase(ids: readonly string[], phase: TermPhase) {
  return STANDARD_TERMS.filter((t) => ids.includes(t.id) && (t.phases as readonly string[]).includes(phase));
}

// Tax & supporting documents attached to an invoice (GST invoice copy, TDS
// certificate, payment receipt, etc.). Centralises the paperwork creators
// otherwise scatter across email/WhatsApp, so tax filing is a single tap away.
export const invoiceDocumentCategories = [
  "GST Invoice",
  "TDS Certificate",
  "Form 16A",
  "Payment Receipt",
  "Bank Statement",
  "Purchase Order",
  "Other",
] as const;
export type InvoiceDocumentCategory = (typeof invoiceDocumentCategories)[number];

// ── Human-facing record numbers ────────────────────────────────────────
// Short, unique, sortable identifiers built from each table's own serial id
// (no migration, no collisions — the id is already unique per record type).
// Shown everywhere a record is listed or opened so users and their clients
// can quote a reference: "DL-0042", "QT-0007", "AG-0015".
export const RECORD_PREFIX = {
  deal: "DL",
  quotation: "QT",
  agreement: "AG",
  invoice: "IN",
} as const;

export function recordNo(kind: keyof typeof RECORD_PREFIX, id: number | string): string {
  const n = Number(id);
  return `${RECORD_PREFIX[kind]}-${Number.isFinite(n) ? String(n).padStart(4, "0") : id}`;
}
