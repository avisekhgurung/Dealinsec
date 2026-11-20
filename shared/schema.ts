import { sql } from 'drizzle-orm';
import { pgTable, text, integer, bigint, smallint, boolean, json, serial, varchar, timestamp, index, uniqueIndex, jsonb, unique, primaryKey, customType, check } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { dealTypeOptions as TAXONOMY_DEAL_TYPES } from "./dealTypeTaxonomy";
import { AUDIENCES, brandTermsSchema, type BrandTerms } from "./audience";
import type { EngagementTerms } from "./engagement";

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

export const dealTypeOptions = TAXONOMY_DEAL_TYPES;
export type DealTypeOption = (typeof dealTypeOptions)[number];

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

// ── Migration ledger ───────────────────────────────────────────────────
// One row per one-way data migration that has already run. Boot migrations
// that merely ADD something are naturally idempotent and need no entry; this
// table exists for the ones that REWRITE existing rows, where "has this run?"
// cannot be answered by looking at the data. A value heuristic ("this number
// looks too small to be paise") is not an answer — it guesses, and guessing
// wrong multiplies someone's invoices by a hundred twice.
//
// Declared here rather than left as a raw-SQL orphan so `drizzle-kit push`
// sees it and never proposes dropping it.
export const appMigrations = pgTable("app_migrations", {
  key: text("key").primaryKey(),
  appliedAt: timestamp("applied_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  password: varchar("password"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  coverImageUrl: varchar("cover_image_url"),
  phone: varchar("phone"),
  panNumber: varchar("pan_number"),
  gstNumber: varchar("gst_number"),
  digitalSignature: varchar("digital_signature"),
  /** Business rubber stamp / seal image. NOT stamp duty — see estamp* on
   *  contracts for that. Indian documents conventionally carry both a
   *  signature and a seal. */
  companySeal: varchar("company_seal"),
  billingAddress: varchar("billing_address"),
  accountHolderName: varchar("account_holder_name"),
  accountNumber: varchar("account_number"),
  ifscCode: varchar("ifsc_code"),
  bankName: varchar("bank_name"),
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  // Legacy migration bucket: old paid ₹299 agreement credits became these.
  // Never expire, cover 1 deal + its quotation each, consumed only after the
  // monthly allowance runs out. Nothing sells these anymore (referrals still
  // grant them). NOTE: deliberately still mapped to the legacy "contract_credits"
  // SQL column — the deployed production build selects that column by name, so
  // renaming it in the DB would break prod auth. Only the TS property is renamed.
  purchasedDealCredits: integer("contract_credits").notNull().default(0),
  plan: varchar("plan").notNull().default("free"),
  // "monthly" | "yearly" — distinguishes PRO_MONTHLY vs PRO_YEARLY while
  // `plan`/`planExpiresAt` keep working unchanged (incl. hasActivePro).
  planTerm: varchar("plan_term"),
  planExpiresAt: timestamp("plan_expires_at"),
  // Free plan: 4 Deal Credits per month (1 credit = create 1 deal + generate
  // its quotation). Reset lazily: whenever credits are read/spent after
  // monthlyCreditsResetAt has passed, the balance is SET back to 4 (no
  // rollover) and the next reset scheduled a month out.
  monthlyDealCredits: integer("monthly_deal_credits").notNull().default(4),
  monthlyCreditsResetAt: timestamp("monthly_credits_reset_at")
    .notNull()
    .default(sql`now() + interval '1 month'`),
  // ₹99 Deal Boost: unlimited deals + quotations while this is in the future.
  // Never unlocks Pro features (agreements/invoices/payment tracking).
  dealBoostExpiresAt: timestamp("deal_boost_expires_at"),
  // ── 7-day Pro trial ──
  // trial_started_at doubles as the permanent "has consumed a trial" flag —
  // NEVER cleared, and trial_ends_at is immutable after the grant. Refund
  // paths (revokeProPlan / revokeDealBoost) must never touch these columns.
  // The ONLY writer is maybeStartTrial() in server/trial.ts (one atomic
  // guarded UPDATE). Both nullable, no default: the deployed createUser
  // doesn't supply them.
  trialStartedAt: timestamp("trial_started_at"),
  trialEndsAt: timestamp("trial_ends_at"),
  // Canonical mailbox (shared/email.ts) — one trial per real mailbox.
  // Indexed, NOT unique; login always uses the real `email`.
  emailCanonical: varchar("email_canonical", { length: 255 }),
  // Password reset: bcrypt hash of the emailed token + 30-min expiry.
  // Cleared on successful reset. Never store or log the raw token.
  resetTokenHash: varchar("reset_token_hash"),
  resetTokenExpiresAt: timestamp("reset_token_expires_at"),
  referralCode: varchar("referral_code").unique(),
  // Platform operator (the founder), NOT an org role: unlocks /api/admin/* (packs, allowances, grants) behind
  // requirePlatformAdmin. Granted only by hand on the production DB (script/migrate-credits.ts documents how);
  // no route or script sets it, and there is deliberately no email-based fallback (an unverified signup email must
  // never be enough to become an operator).
  isPlatformAdmin: boolean("is_platform_admin").notNull().default(false),
  // ── Organization membership (single org per user) ──
  organizationId: varchar("organization_id"),
  orgRole: varchar("org_role").notNull().default("OWNER"), // OWNER | ADMIN | SALES | ACCOUNTS | CUSTOM
  // Set when orgRole is "CUSTOM": points at an org_roles row whose
  // permissions array is this member's whole grant (loaded onto the session
  // by isAuthenticated). Role deleted ⇒ member degrades to view-only.
  customRoleId: varchar("custom_role_id"),
  memberStatus: varchar("member_status").notNull().default("active"), // active | removed
  invitedBy: varchar("invited_by"),
  joinedAt: timestamp("joined_at"),
  role: varchar("role").notNull().default("influencer"),
  // ── Locale (see CURRENCIES / getLocaleSettings above) ──
  // Seeded at signup from the browser's resolved timezone plus an IP hint,
  // always user-editable. NOT NULL with the India defaults so every row that
  // predates these columns — and every insert from the deployed build, which
  // does not supply them — is IN/INR/en-IN/Asia/Kolkata and unchanged.
  country: varchar("country", { length: 2 }).notNull().default(DEFAULT_LOCALE_SETTINGS.country),
  currency: varchar("currency", { length: 3 }).notNull().default(DEFAULT_LOCALE_SETTINGS.currency),
  locale: varchar("locale", { length: 35 }).notNull().default(DEFAULT_LOCALE_SETTINGS.locale),
  timezone: varchar("timezone", { length: 64 }).notNull().default(DEFAULT_LOCALE_SETTINGS.timezone),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// ───────────────────────────────────────────────────────────────────────
// Organizations — every account belongs to one. All business data (deals,
// quotations, agreements, invoices) is owned by the organization; users are
// members with a role. Billing deliberately stays on the OWNER's user row
// (plan/planTerm/planExpiresAt/credits) so the hardened payment paths are
// untouched — the org resolves its entitlements through its owner.
// ───────────────────────────────────────────────────────────────────────

export const organizations = pgTable("organizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  slug: varchar("slug").unique(),
  logo: varchar("logo"),
  industry: varchar("industry"),
  // The kind of work this account does — see shared/audience.ts. Nullable on
  // purpose: every organization that predates the column reads as
  // "client_work", so nothing existing changes and nobody is re-onboarded.
  audience: varchar("audience", { length: 20 }).$type<(typeof AUDIENCES)[number]>(),
  // Extra seats purchased beyond the plan's included seats (₹99/seat/month).
  // One shared expiry: rebuying resets the pack. Included seats are derived
  // from the owner's plan (free = 1, Pro = 5) via getSeatLimit().
  extraSeats: integer("extra_seats").notNull().default(0),
  extraSeatsExpiresAt: timestamp("extra_seats_expires_at"),
  // One-shot latch for seeding the default editable roles (Admin/Sales/
  // Accounts) into org_roles — a deleted default must never resurrect.
  rolesSeeded: boolean("roles_seeded").notNull().default(false),
  // ── Locale ──
  // The org's settings, not the member's, are what a DOCUMENT prints in — the
  // business data belongs to the organization, so the currency on an invoice
  // must not follow whichever member happened to raise it. See
  // resolveLocaleSettings(). Same India defaults, same reason.
  country: varchar("country", { length: 2 }).notNull().default(DEFAULT_LOCALE_SETTINGS.country),
  currency: varchar("currency", { length: 3 }).notNull().default(DEFAULT_LOCALE_SETTINGS.currency),
  locale: varchar("locale", { length: 35 }).notNull().default(DEFAULT_LOCALE_SETTINGS.locale),
  timezone: varchar("timezone", { length: 64 }).notNull().default(DEFAULT_LOCALE_SETTINGS.timezone),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = typeof organizations.$inferInsert;

// Owner-minted custom roles: a named subset of ASSIGNABLE_PERMISSIONS
// (shared/permissions.ts). Members reference one via users.custom_role_id.
export const orgRoles = pgTable("org_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 40 }).notNull(),
  permissions: json("permissions").$type<string[]>().notNull().default(sql`'[]'::json`),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type OrgCustomRole = typeof orgRoles.$inferSelect;

export const invitations = pgTable("invitations", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  email: varchar("email").notNull(),
  orgRole: varchar("org_role").notNull().default("SALES"),
  customRoleId: varchar("custom_role_id"),
  token: varchar("token").notNull().unique(),
  invitedBy: varchar("invited_by").references(() => users.id),
  status: varchar("status").notNull().default("pending"), // pending | accepted | revoked
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = typeof invitations.$inferInsert;

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  userId: varchar("user_id").references(() => users.id),
  userName: varchar("user_name"),
  action: varchar("action").notNull(),       // e.g. "created", "updated", "removed"
  entityType: varchar("entity_type").notNull(), // "deal" | "quotation" | "agreement" | "invoice" | "member" | ...
  entityId: varchar("entity_id"),
  detail: varchar("detail"),                 // human line, e.g. "Deal: Sharma Residence"
  createdAt: timestamp("created_at").defaultNow(),
});

// Per-organization, per-financial-year invoice sequence (Indian FY starts
// 1 April). Gives clients INV-2627-0001 instead of an epoch-based string.
// ── Product feedback ─────────────────────────────────────────────────────
// Ratings and suggestions from inside the app. Stored for the record and
// emailed to the founder — with 9 users there is no dashboard worth building,
// but every opinion should land in an inbox.
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  organizationId: varchar("organization_id"),
  rating: integer("rating").notNull(),
  category: varchar("category", { length: 24 }),
  message: text("message"),
  /** May this quote be published as a testimonial, with the author's name?
   *  Only true when the author explicitly ticked the box. */
  allowTestimonial: boolean("allow_testimonial").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const feedbackCategories = ["suggestion", "bug", "praise", "other"] as const;

export const insertFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  category: z.enum(feedbackCategories).optional(),
  message: z.string().trim().max(2000).optional(),
  allowTestimonial: z.boolean().optional(),
});
export type Feedback = typeof feedback.$inferSelect;

export const invoiceCounters = pgTable("invoice_counters", {
  organizationId: varchar("organization_id").notNull(),
  fy: varchar("fy", { length: 9 }).notNull(),
  lastNo: integer("last_no").notNull().default(0),
}, (t) => ({
  // Production has carried this composite key since the table was created, but
  // it was never declared here — so a database built from this schema had no
  // key at all, and generateOrgInvoiceNumber's ON CONFLICT (organization_id,
  // fy) upsert failed with "no unique or exclusion constraint matching", 500ing
  // every invoice. Declared so a fresh environment matches production; the
  // boot-gate migration adds it where it is missing.
  pk: primaryKey({ columns: [t.organizationId, t.fy] }),
}));

/** "2627" for FY 2026-27 — the label that goes in the invoice number. */
export function financialYearCode(d: Date = new Date()): string {
  const y = d.getFullYear();
  const startYear = d.getMonth() >= 3 ? y : y - 1; // April = month 3
  return `${String(startYear).slice(-2)}${String(startYear + 1).slice(-2)}`;
}

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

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

export type SubscriptionType = "FREE" | "PRO_MONTHLY" | "PRO_YEARLY" | "AGENCY_MONTHLY" | "TRIAL";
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
  if (hasActivePro(user)) return "ACTIVE";
  if (user?.plan === "pro") return "EXPIRED";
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

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;

export const deals = pgTable("deals", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  organizationId: varchar("organization_id"),
  brandUserId: varchar("brand_user_id").references(() => users.id),
  brandName: text("brand_name").notNull(),
  dealTitle: text("deal_title").notNull(),
  dealType: varchar("deal_type").notNull().default("Custom"),
  /** Deal value in MINOR units of the owning org's currency — paise, cents.
   *  bigint, not integer: ×100 puts a ₹30 lakh deal at 3e8 and an int4 column
   *  tops out just past ₹2.14 crore. The SQL column name is unchanged; only
   *  the TS property is renamed, so the compiler flags every rupee-era read. */
  dealAmountMinor: bigint("deal_amount", { mode: "number" }).notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  deliverables: json("deliverables").$type<Deliverable[]>().notNull(),
  deliverableMode: varchar("deliverable_mode").notNull().default("all"),
  standardTermIds: json("standard_term_ids").$type<string[]>().default(sql`'[]'::json`),
  customTerms: text("custom_terms"),
  // Optional usage-rights / exclusivity / approval terms for brand
  // collaborations. Null for every deal that does not state any.
  brandTerms: jsonb("brand_terms").$type<BrandTerms>(),
  status: text("status").notNull().default("Pending"),
  // How the deal is sold and what work it is (shared/engagement.ts; script/migrate-engagement.ts). All three are
  // optional and NULL on every deal created before them: never backfilled or guessed. Independent of dealType
  // (deliverables and agreement wording) and of status.
  engagementModel: varchar("engagement_model", { length: 32 }),
  serviceCategory: varchar("service_category", { length: 48 }),
  engagementTerms: jsonb("engagement_terms").$type<EngagementTerms>(),
});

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

export const contracts = pgTable("contracts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  organizationId: varchar("organization_id"),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  contractName: text("contract_name").notNull(),
  brandName: text("brand_name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  /** Agreed fee in MINOR units. See deals.dealAmountMinor. */
  contractValueMinor: bigint("contract_value", { mode: "number" }).notNull(),
  status: text("status").notNull().default("Pending"),
  exclusive: boolean("exclusive").notNull().default(true),
  proofFileName: text("proof_file_name"),
  proofFilePath: text("proof_file_path"),
  // Signer snapshot, captured when the agreement is created. The document
  // must always render the signature of the person who actually signed —
  // never the profile of whoever happens to be viewing it, and never a
  // signature the signer changed afterwards.
  signerUserId: varchar("signer_user_id"),
  signerName: varchar("signer_name"),
  signatureUrl: varchar("signature_url"),
  /** Seal captured at creation, for the same reason as signatureUrl: the
   *  document must not change when the profile changes. */
  sealUrl: varchar("seal_url"),
  // ── e-Stamp certificate ────────────────────────────────────────────────
  // DealInSec does NOT sell or issue stamp paper. The user buys an e-stamp
  // certificate themselves (SHCIL / their state portal) and records its
  // details here so the agreement can cite it. Storing the reference is
  // honest; generating one would not be.
  estampCertificateNo: varchar("estamp_certificate_no"),
  estampDate: varchar("estamp_date"),
  /** Duty paid, in MINOR units. Migrated alongside contractValueMinor rather
   *  than left in rupees because contract-pdf.tsx prints both through the SAME
   *  money formatter — a mixed pair there renders ₹500 of duty as ₹5.00. */
  estampAmountMinor: bigint("estamp_amount", { mode: "number" }),
  estampAuthority: varchar("estamp_authority"),
  signedByInfluencer: boolean("signed_by_influencer").notNull().default(false),
  signedByInfluencerDate: text("signed_by_influencer_date"),
  signedByBrand: boolean("signed_by_brand").notNull().default(false),
  signedDate: text("signed_date"),
  /** ISO-4217 code contractValueMinor and estampAmountMinor are denominated
   *  in, frozen when the agreement is created (issuingContext() in
   *  server/routes.ts). A signed agreement is evidence of what was agreed ON
   *  THE DAY, so it must keep printing ₹ even if the org's currency setting
   *  later reads something else — and a minor-unit amount means nothing
   *  without the currency it counts. Never client-writable.
   *
   *  Default 'INR' is what the additive migration backfills: every row that
   *  predates this column was issued by an INR org, which the minor-units
   *  migration's guard proves before it runs. */
  currency: varchar("currency", { length: 3 }).notNull().default(DEFAULT_LOCALE_SETTINGS.currency),

  // ── Client-facing e-signature (additive — see script/migrate-contract-esign.ts) ──
  // A parallel path to "signedByBrand" alongside the existing manual proof
  // upload, not a replacement for it: whichever happens first sets
  // signedByBrand/status the same way, so every downstream reader (Money
  // Radar, Deal Health, the workflow stepper) needs no change. These columns
  // ARE the audit record for the online path — who signed, with which
  // signature, when, from where.
  clientShareToken: varchar("client_share_token").unique(),
  clientSharedAt: timestamp("client_shared_at"),
  clientShareRevokedAt: timestamp("client_share_revoked_at"),
  clientShareViewCount: integer("client_share_view_count").notNull().default(0),
  /** The frozen, redacted content shown on the sign page — see
   *  shared/contractSign.ts. Never contains a tax id, bank field or the
   *  freelancer's own signature image. */
  clientSignShareSnapshot: jsonb("client_sign_share_snapshot"),
  clientSignedAt: timestamp("client_signed_at"),
  clientSignerName: varchar("client_signer_name"),
  clientSignerEmail: varchar("client_signer_email"),
  /** A drawn signature, captured as a PNG data URL at the moment of signing —
   *  never the freelancer's own signatureUrl, and never editable afterwards. */
  clientSignatureDataUrl: text("client_signature_data_url"),
  /** Best-effort provenance for the audit record, from the same
   *  Cloudflare-aware header read as the public quote endpoint. */
  clientSignerIp: varchar("client_signer_ip"),
  /** SHA-256 over the exact signed record — see shared/contractSign.ts
   *  computeDocumentHash(). Computed once, at the moment of signing, from
   *  fields that are never edited afterwards (the whole point of "signed
   *  means immutable"). A later mismatch would mean the stored row itself
   *  was altered outside the app — this is a tamper DETECTOR against that,
   *  not a cryptographic seal on the rendered PDF bytes; never claim more. */
  documentHash: varchar("document_hash"),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  organizationId: varchar("organization_id"),
  invoiceNumber: text("invoice_number").notNull(),
  invoiceDate: text("invoice_date").notNull(),
  contractId: integer("contract_id").notNull().references(() => contracts.id),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  brandName: text("brand_name").notNull(),
  influencerName: text("influencer_name").notNull(),
  contractFee: integer("contract_fee").notNull(),
  platformFee: integer("platform_fee").notNull(),
  totalAmount: integer("total_amount").notNull(),
  status: text("status").notNull().default("Unpaid"),
});

// The money fields are re-stated on every insert schema below. drizzle-zod
// infers a bare z.number() from a bigint column, which would accept 1250.50
// and hand Postgres a value it silently truncates; amountMinorSchema adds the
// .int() and the ceiling that make "minor units" enforceable rather than a
// naming convention.

export const insertDealSchema = createInsertSchema(deals)
  .omit({ id: true, status: true })
  .extend({
    dealAmountMinor: amountMinorSchema,
    // Re-stated so the bounds are enforced: drizzle-zod infers an open json
    // schema from a jsonb column.
    brandTerms: brandTermsSchema.nullable().optional(),
    // Shapes only here; the API runs validateEngagement (shared/engagement.ts) on the three together.
    engagementModel: z.string().max(32).nullable().optional(),
    serviceCategory: z.string().max(48).nullable().optional(),
    engagementTerms: z.record(z.unknown()).nullable().optional(),
  });
export type InsertDeal = z.infer<typeof insertDealSchema>;
export type Deal = typeof deals.$inferSelect;

export const insertContractSchema = createInsertSchema(contracts)
  .omit({ id: true })
  .extend({
    contractValueMinor: amountMinorSchema,
    estampAmountMinor: amountMinorSchema.nullable().optional(),
  });
export type InsertContract = z.infer<typeof insertContractSchema>;
export type Contract = typeof contracts.$inferSelect;

export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true });
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;

export const brandInvoices = pgTable("brand_invoices", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  organizationId: varchar("organization_id"),
  // NOT globally unique: every organisation runs its own series, so two
  // workspaces legitimately both hold INV-2627-0001. Uniqueness is the
  // (organization_id, invoice_number) constraint below — which is what
  // production has. A global unique here made the SECOND workspace's first
  // invoice fail on any database built from this schema.
  invoiceNumber: text("invoice_number").notNull(),
  invoiceDate: text("invoice_date").notNull(),
  dueDate: text("due_date"),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  contractId: integer("contract_id").references(() => contracts.id),
  brandName: text("brand_name").notNull(),
  influencerName: text("influencer_name").notNull(),
  influencerEmail: text("influencer_email"),
  /** Invoice total in MINOR units. See deals.dealAmountMinor. */
  dealAmountMinor: bigint("deal_amount", { mode: "number" }).notNull(),
  invoiceType: varchar("invoice_type").notNull().default("full"),
  splitPercentage: integer("split_percentage"),
  notes: text("notes"),
  // Itemised lines composed on the invoice screen. Nullable: invoices raised
  // before the composer existed derive a single line from their deal, and the
  // detail page still renders those. hsnSac is carried now (optional) so a
  // Rule 46 GST invoice is a matter of adding tax columns, not a rewrite.
  lineItems: jsonb("line_items").$type<InvoiceLineItem[]>(),
  status: text("status").notNull().default("Unpaid"),
  /** Set by the server on Unpaid→Paid, cleared on undo. Never client-writable —
   *  a paid invoice printing "PAID · date" must reflect a recorded payment. */
  paidAt: timestamp("paid_at"),
  /** ISO-4217 code dealAmountMinor and every line item are denominated in,
   *  frozen at issue. Same reason and same 'INR' backfill as
   *  contracts.currency. Never client-writable: it is deliberately absent
   *  from the invoice PATCH allowlist. */
  currency: varchar("currency", { length: 3 }).notNull().default(DEFAULT_LOCALE_SETTINGS.currency),
}, (t) => ({
  // Per-ORG uniqueness, not global: INV-2627-0001 restarts for every business
  // each financial year. A global unique meant the second organisation to
  // raise an invoice collided on its very first one.
  orgInvoiceNumber: unique("brand_invoices_org_invoice_number_unique").on(t.organizationId, t.invoiceNumber),
}));

/** One billable row on an invoice. Amounts are MINOR units, matching
 *  dealAmountMinor — sub-unit precision is what makes a VAT line expressible.
 *
 *  The JSON keys were renamed from `rate`/`amount` along with the columns, and
 *  the stored documents were rewritten by the same migration. jsonb gets no
 *  help from the compiler at the storage layer, so the key rename is the only
 *  thing that turns a stale writer into a loud validation failure instead of a
 *  silent 100× error. */
export interface InvoiceLineItem {
  description: string;
  hsnSac?: string;
  /** A count of things, not money — never scaled by the minor-unit factor. */
  quantity: number;
  rateMinor: number;
  amountMinor: number;
}

export const invoiceLineItemSchema = z.object({
  description: z.string().trim().min(1, "Description is required").max(300),
  hsnSac: z.string().trim().max(12).optional(),
  quantity: z.number().int().positive().max(100000),
  rateMinor: amountMinorSchema,
  amountMinor: amountMinorSchema,
});

export const brandInvoiceTypeOptions = ["full", "advance", "final"] as const;

export const insertBrandInvoiceSchema = createInsertSchema(brandInvoices)
  .omit({ id: true })
  .extend({ dealAmountMinor: amountMinorSchema });
export type InsertBrandInvoice = z.infer<typeof insertBrandInvoiceSchema>;
export type BrandInvoice = typeof brandInvoices.$inferSelect;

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

export const invoiceAttachments = pgTable("invoice_attachments", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  brandInvoiceId: integer("brand_invoice_id").notNull().references(() => brandInvoices.id),
  category: varchar("category").notNull().default("Other"),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  fileId: varchar("file_id"),          // ImageKit fileId, for later deletion (null for local uploads)
  fileSize: integer("file_size"),
  mimeType: varchar("mime_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertInvoiceAttachmentSchema = createInsertSchema(invoiceAttachments).omit({ id: true, createdAt: true });
export type InsertInvoiceAttachment = z.infer<typeof insertInvoiceAttachmentSchema>;
export type InvoiceAttachment = typeof invoiceAttachments.$inferSelect;

export const creditTransactionTypeOptions = ["grant", "purchase", "usage", "refund", "referral"] as const;

export const creditTransactions = pgTable("credit_transactions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  delta: integer("delta").notNull(),
  type: varchar("type").notNull(),
  amount: integer("amount"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCreditTransactionSchema = createInsertSchema(creditTransactions).omit({ id: true, createdAt: true });
export type InsertCreditTransaction = z.infer<typeof insertCreditTransactionSchema>;
export type CreditTransaction = typeof creditTransactions.$inferSelect;

export const payuOrders = pgTable("payu_orders", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  orderId: varchar("order_id").notNull().unique(),
  amount: integer("amount").notNull(),
  credits: integer("credits").notNull(),
  // What the payment buys: "credits" (default) or "pro_plan" (annual Pro).
  purpose: varchar("purpose").notNull().default("credits"),
  status: varchar("status").notNull().default("pending"),
  payuTxnId: varchar("payu_txn_id"),
  payuHash: varchar("payu_hash"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertPayuOrderSchema = createInsertSchema(payuOrders).omit({ id: true, createdAt: true, completedAt: true });
export type InsertPayuOrder = z.infer<typeof insertPayuOrderSchema>;
export type PayuOrder = typeof payuOrders.$inferSelect;

export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  organizationId: varchar("organization_id"),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  status: varchar("status").notNull().default("draft"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),

  // ── Client-facing sharing (additive — see script/migrate-quote-share.ts) ──
  // A share link is a capability URL, not a password: it must be showable to
  // its owner again on reload (a real "copy link" button, like any other
  // product's share link), so the token itself is stored, not a hash of it —
  // unlike the password-reset token, which is a proof of mailbox control and
  // is looked up by email first. Its security is 192 bits of randomness plus
  // `shareRevokedAt`, not secrecy of the database.
  shareToken: varchar("share_token").unique(),
  /** The REDACTED content frozen at share time — see shared/quoteShare.ts.
   *  A client who opened the link keeps seeing the price they were quoted
   *  even if the deal is edited afterwards; PAN/GSTIN/bank fields are never
   *  in this object, because it is served with NO authentication. */
  shareSnapshot: jsonb("share_snapshot"),
  sharedAt: timestamp("shared_at"),
  shareRevokedAt: timestamp("share_revoked_at"),
  shareViewCount: integer("share_view_count").notNull().default(0),
  /** Soft signal only — "the client clicked Accept", never a signature. See
   *  agreement acceptance (Phase 6) for anything that needs to be relied on. */
  acceptedAt: timestamp("accepted_at"),
});

export const insertQuoteSchema = createInsertSchema(quotes).omit({ id: true, createdAt: true });
export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotes.$inferSelect;

// Referrals table
export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerId: varchar("referrer_id").notNull().references(() => users.id),
  referredUserId: varchar("referred_user_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default("completed"),
  creditAwarded: integer("credit_awarded").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReferralSchema = createInsertSchema(referrals).omit({ id: true, createdAt: true });
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;

// Newsletter / waitlist email capture (from landing footer)
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull().unique(),
  source: varchar("source").default("footer"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNewsletterSchema = createInsertSchema(newsletterSubscribers).omit({ id: true, createdAt: true });
export type InsertNewsletterSubscriber = z.infer<typeof insertNewsletterSchema>;
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;

// Documents saved from the public free tools (invoice, quotation, proforma,
// purchase order, service agreement). Standalone artifacts — NOT tied to a deal
// or credits — that a signed-in user chose to keep. `payload` holds the full
// in-browser form state so the document can be re-rendered/edited later.
export const TOOL_DOCUMENT_TYPES = [
  "invoice",
  "quotation",
  "proforma",
  "purchase_order",
  "agreement",
] as const;
export type ToolDocumentType = (typeof TOOL_DOCUMENT_TYPES)[number];

export const toolDocuments = pgTable("tool_documents", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type").notNull(),
  title: varchar("title"),
  docNumber: varchar("doc_number"),
  partyName: varchar("party_name"),
  total: integer("total"),
  currency: varchar("currency").notNull().default("INR"),
  payload: jsonb("payload").notNull(),
  source: varchar("source").notNull().default("free_tool"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertToolDocumentSchema = createInsertSchema(toolDocuments).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertToolDocument = z.infer<typeof insertToolDocumentSchema>;
export type ToolDocument = typeof toolDocuments.$inferSelect;


// ── AI Deal Operator (agent) ───────────────────────────────────────────
// Persisted conversations, runs, tool calls and approvals. Created by
// script/migrate-agent.ts (additive; the server never creates them on boot).
// Nothing here is joined into the existing deal/quote/agreement/invoice reads,
// so a database without these tables only disables the agent.
export const agentSessions = pgTable("agent_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  channel: varchar("channel", { length: 16 }).notNull().default("web"),
  title: varchar("title", { length: 120 }),
  dealId: integer("deal_id"),
  state: varchar("state", { length: 32 }).notNull().default("UNDERSTANDING"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** A pinned Agent mode conversation (server/agent/pins.ts; script/migrate-agent-pins.ts). Its own table, so the
 *  conversations table and every query on it are unchanged. */
export const agentSessionPins = pgTable("agent_session_pins", {
  sessionId: varchar("session_id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  pinnedAt: timestamp("pinned_at").notNull(),
}, (t) => ({
  personIdx: index("agent_session_pins_person_idx").on(t.organizationId, t.userId, t.pinnedAt),
}));

export const agentMessages = pgTable("agent_messages", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id").notNull(),
  runId: varchar("run_id"),
  role: varchar("role", { length: 16 }).notNull(), // user | assistant
  content: text("content").notNull(),
  /** Action cards shown with this message (approvals, deal/findings cards). */
  cards: jsonb("cards").$type<unknown[] | null>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const agentRuns = pgTable("agent_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("running"),
  provider: varchar("provider", { length: 24 }),
  model: varchar("model", { length: 48 }),
  steps: integer("steps").notNull().default(0),
  tokensIn: integer("tokens_in").notNull().default(0),
  tokensOut: integer("tokens_out").notNull().default(0),
  latencyMs: integer("latency_ms"),
  errorCode: varchar("error_code", { length: 40 }),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
});

export const agentToolCalls = pgTable("agent_tool_calls", {
  id: serial("id").primaryKey(),
  runId: varchar("run_id").notNull(),
  tool: varchar("tool", { length: 48 }).notNull(),
  risk: varchar("risk", { length: 24 }).notNull(),
  status: varchar("status", { length: 24 }).notNull(), // ok | error | denied | needs_approval | invalid
  /** Bounded, redacted argument summary — never the pasted message text. */
  args: jsonb("args").$type<Record<string, unknown> | null>(),
  resultSummary: varchar("result_summary", { length: 300 }),
  errorCode: varchar("error_code", { length: 40 }),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const agentApprovals = pgTable("agent_approvals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: varchar("run_id").notNull(),
  sessionId: varchar("session_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  tool: varchar("tool", { length: 48 }).notNull(),
  /** The server-validated arguments. Execution reads THESE, never the request. */
  args: jsonb("args").$type<Record<string, unknown>>().notNull(),
  argsHash: varchar("args_hash", { length: 64 }).notNull(),
  /** What the user was shown when asked (a card), for the audit trail. */
  preview: jsonb("preview").$type<Record<string, unknown> | null>(),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  result: jsonb("result").$type<Record<string, unknown> | null>(),
  expiresAt: timestamp("expires_at").notNull(),
  decidedAt: timestamp("decided_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const agentSettings = pgTable("agent_settings", {
  organizationId: varchar("organization_id").primaryKey(),
  autonomyLevel: integer("autonomy_level").notNull().default(0),
  preferences: jsonb("preferences").$type<Record<string, unknown> | null>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type AgentSession = typeof agentSessions.$inferSelect;
export type AgentMessage = typeof agentMessages.$inferSelect;
export type AgentRun = typeof agentRuns.$inferSelect;
export type AgentApproval = typeof agentApprovals.$inferSelect;


// ── Lead pipeline ──────────────────────────────────────────────────────
// Companies worth pursuing, worked through explicit stages until one becomes a
// deal. Created by script/migrate-leads.ts (additive; the server never creates
// them on boot). The link to the resulting deal lives HERE (`convertedDealId`),
// not as a column on `deals`, so the existing deal tables are untouched. The
// stage rules are in shared/leads.ts.
export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    organizationId: varchar("organization_id").notNull(),
    ownerUserId: varchar("owner_user_id").notNull(),
    companyName: varchar("company_name", { length: 120 }).notNull(),
    website: varchar("website", { length: 300 }),
    /** Normalised host (see normalizeDomain); two leads for one company share it. */
    domain: varchar("domain", { length: 253 }),
    industry: varchar("industry", { length: 80 }),
    location: varchar("location", { length: 80 }),
    sizeHint: varchar("size_hint", { length: 60 }),
    source: varchar("source", { length: 16 }).notNull().default("manual"),
    status: varchar("status", { length: 16 }).notNull().default("new"),
    statusChangedAt: timestamp("status_changed_at").notNull().defaultNow(),
    fitSummary: text("fit_summary"),
    /** MINOR units of `currency`, like every amount in the app. */
    estValueMinor: bigint("est_value_minor", { mode: "number" }),
    currency: varchar("currency", { length: 3 }),
    contactName: varchar("contact_name", { length: 100 }),
    contactRole: varchar("contact_role", { length: 100 }),
    contactEmail: varchar("contact_email", { length: 254 }),
    contactSource: varchar("contact_source", { length: 200 }),
    doNotContact: boolean("do_not_contact").notNull().default(false),
    lostReason: varchar("lost_reason", { length: 300 }),
    /** True while a conversion is in flight: the atomic claim that stops two deals. */
    converting: boolean("converting").notNull().default(false),
    convertedDealId: integer("converted_deal_id"),
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("leads_org_status_idx").on(t.organizationId, t.status, t.updatedAt),
    uniqueIndex("leads_org_domain_uniq").on(t.organizationId, t.domain).where(sql`${t.domain} IS NOT NULL AND ${t.archivedAt} IS NULL`),
  ],
);

export const leadEvents = pgTable("lead_events", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  /** created, status_changed, note, ticket_created, ticket_done, claim_added, converted, archived, updated */
  kind: varchar("kind", { length: 24 }).notNull(),
  /** Small, and ids / stages / short text the user wrote — never a pasted message. */
  data: jsonb("data").$type<Record<string, unknown> | null>(),
  actor: varchar("actor", { length: 8 }).notNull().default("user"),
  actorUserId: varchar("actor_user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leadTickets = pgTable("lead_tickets", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  kind: varchar("kind", { length: 16 }).notNull().default("other"),
  status: varchar("status", { length: 12 }).notNull().default("open"),
  dueAt: timestamp("due_at"),
  createdBy: varchar("created_by", { length: 8 }).notNull().default("user"),
  doneAt: timestamp("done_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leadClaims = pgTable("lead_claims", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  field: varchar("field", { length: 60 }).notNull(),
  value: varchar("value", { length: 400 }).notNull(),
  /** confirmed (with evidence) | inferred | unknown | conflicting */
  status: varchar("status", { length: 12 }).notNull(),
  evidenceUrl: varchar("evidence_url", { length: 500 }),
  evidenceSnippet: varchar("evidence_snippet", { length: 500 }),
  source: varchar("source", { length: 8 }).notNull().default("user"),
  retrievedAt: timestamp("retrieved_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Lead = typeof leads.$inferSelect;
export type LeadEvent = typeof leadEvents.$inferSelect;
export type LeadTicket = typeof leadTickets.$inferSelect;
export type LeadClaim = typeof leadClaims.$inferSelect;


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


// The ideal client: what the organization sells and to whom. One row per
// organization, all optional, nothing inferred. The fit check that uses it is
// pure (shared/fit.ts). A missing table switches only this feature off.
export const clientProfiles = pgTable("client_profiles", {
  organizationId: varchar("organization_id").primaryKey(),
  about: text("about"),
  services: jsonb("services").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  targetIndustries: jsonb("target_industries").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  targetLocations: jsonb("target_locations").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  exclusions: jsonb("exclusions").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  /** The company size wanted, in people; either end may be null (script/migrate-ideal-size.ts). */
  minEmployees: integer("min_employees"),
  maxEmployees: integer("max_employees"),
  /** MINOR units of `currency`, like every amount in the app. */
  minDealMinor: bigint("min_deal_minor", { mode: "number" }),
  currency: varchar("currency", { length: 3 }),
  updatedBy: varchar("updated_by").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
export type ClientProfileRow = typeof clientProfiles.$inferSelect;


// How the organization's printable documents look (accent, typeface, footer note).
// One row per organization; presentation only. A missing table switches only this off.
export const documentStyles = pgTable("document_styles", {
  organizationId: varchar("organization_id").primaryKey(),
  accent: varchar("accent", { length: 12 }).notNull().default("emerald"),
  font: varchar("font", { length: 8 }).notNull().default("sans"),
  footerNote: varchar("footer_note", { length: 200 }),
  updatedBy: varchar("updated_by").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
export type DocumentStyleRow = typeof documentStyles.$inferSelect;


// ── Knowledge: what a workspace adds so the agent can use it when looking for clients ──
// Notes, links, PDFs and pictures. Text is cut into passages and searched with Postgres
// full-text search (the tsv column is generated by the database, see script/migrate-knowledge.ts).
// A missing table switches only this feature off.
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

export const knowledgeSources = pgTable("knowledge_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull(),
  kind: varchar("kind", { length: 8 }).notNull(), // note | url | pdf | image
  title: varchar("title", { length: 160 }).notNull(),
  sourceUrl: text("source_url"),
  fileName: varchar("file_name", { length: 200 }),
  mime: varchar("mime", { length: 40 }),
  sizeBytes: integer("size_bytes"),
  sha256: varchar("sha256", { length: 64 }).notNull(),
  description: text("description"), // what a picture shows, in the person's words
  chars: integer("chars").notNull().default(0),
  chunkCount: integer("chunk_count").notNull().default(0),
  truncated: boolean("truncated").notNull().default(false),
  addedBy: varchar("added_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  orgIdx: index("knowledge_sources_org_idx").on(t.organizationId, t.createdAt),
  dedupe: uniqueIndex("knowledge_sources_org_sha_uq").on(t.organizationId, t.sha256),
}));
export type KnowledgeSourceRow = typeof knowledgeSources.$inferSelect;

export const knowledgeChunks = pgTable("knowledge_chunks", {
  id: serial("id").primaryKey(),
  sourceId: varchar("source_id").notNull().references(() => knowledgeSources.id, { onDelete: "cascade" }),
  organizationId: varchar("organization_id").notNull(),
  position: integer("position").notNull(),
  content: text("content").notNull(),
}, (t) => ({
  orgIdx: index("knowledge_chunks_org_idx").on(t.organizationId),
  sourceIdx: index("knowledge_chunks_source_idx").on(t.sourceId, t.position),
}));

// A picture's bytes live apart from the list of sources so listing never loads them,
// and are served only through an authenticated, organization-checked route.
export const knowledgeFiles = pgTable("knowledge_files", {
  sourceId: varchar("source_id").primaryKey().references(() => knowledgeSources.id, { onDelete: "cascade" }),
  organizationId: varchar("organization_id").notNull(),
  mime: varchar("mime", { length: 40 }).notNull(),
  bytes: bytea("bytes").notNull(),
});

// ── LLM trace: one row per model call made for a sales feature (metadata only, never the text) ──
// Durable on purpose: daily allowances are counted from here, because in-memory counters reset
// whenever the single instance sleeps. A missing table switches the sales features off, nothing else.
export const llmCalls = pgTable("llm_calls", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id"),
  task: varchar("task", { length: 40 }).notNull(),
  model: varchar("model", { length: 80 }).notNull(),
  promptVersion: varchar("prompt_version", { length: 20 }).notNull(),
  tokensIn: integer("tokens_in").notNull().default(0),
  tokensOut: integer("tokens_out").notNull().default(0),
  latencyMs: integer("latency_ms").notNull().default(0),
  costMicroUsd: integer("cost_micro_usd").notNull().default(0),
  ok: boolean("ok").notNull(),
  errorCode: varchar("error_code", { length: 30 }),
  leadId: integer("lead_id"),
  runId: varchar("run_id", { length: 40 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => ({
  orgDayIdx: index("llm_calls_org_created_idx").on(t.organizationId, t.createdAt),
}));
export type LlmCallRow = typeof llmCalls.$inferSelect;

// ── Research: one row per run of the sales agent's research on a lead ──
// The findings themselves are lead_claims (with their evidence); this row is the run: when, which pages
// were read, which claims it wrote, what was thrown away and why. At most one run per lead is "running"
// (a partial unique index, see script/migrate-lead-research.ts). Timestamps are written from the
// application in UTC (the columns have no time zone). A missing table switches only the sales agent off.
export const leadResearch = pgTable("lead_research", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  status: varchar("status", { length: 12 }).notNull(), // running | done | failed
  startedAt: timestamp("started_at").notNull(),
  finishedAt: timestamp("finished_at"),
  pages: jsonb("pages").notNull().default(sql`'[]'::jsonb`), // [{ url, ok, note? }]
  claimIds: jsonb("claim_ids").notNull().default(sql`'[]'::jsonb`),
  summary: jsonb("summary"), // { kept, confirmed, inferred, rejected: { reason: n } }
  errorCode: varchar("error_code", { length: 30 }),
  model: varchar("model", { length: 80 }),
  promptVersion: varchar("prompt_version", { length: 20 }),
  createdBy: varchar("created_by", { length: 8 }).notNull().default("user"), // user | agent
  createdByUser: varchar("created_by_user"),
}, (t) => ({
  leadIdx: index("lead_research_lead_idx").on(t.leadId, t.startedAt),
  orgIdx: index("lead_research_org_idx").on(t.organizationId, t.startedAt),
}));
export type LeadResearchRow = typeof leadResearch.$inferSelect;

// ── Outreach: messages to a lead (drafted, approved, sent), one timeline per lead ──
// V1 sends nothing itself: an approved message is opened in the person's own email app and they mark it sent.
// body_hash is the hash of the exact subject + body a person approved; approving or sending a different
// text is refused. At most one unsent (draft or approved) message per lead (a partial unique index, see
// script/migrate-lead-messages.ts). Timestamps are written from the application in UTC. direction "in" and
// the channels beyond "manual" are reserved for replies and automatic sending.
export const leadMessages = pgTable("lead_messages", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  organizationId: varchar("organization_id").notNull(),
  direction: varchar("direction", { length: 3 }).notNull().default("out"), // out | in
  channel: varchar("channel", { length: 12 }).notNull().default("manual"), // manual | email | whatsapp | sms
  subject: varchar("subject", { length: 200 }),
  body: text("body").notNull(),
  bodyHash: varchar("body_hash", { length: 64 }).notNull(),
  toAddress: varchar("to_address", { length: 254 }),
  toSource: varchar("to_source", { length: 8 }), // lead | site
  status: varchar("status", { length: 12 }).notNull(), // variant (one of several versions awaiting a choice) | draft | approved | sending (a connected-mailbox send not yet settled) | sent | cancelled
  researchId: integer("research_id"),
  claimIds: jsonb("claim_ids").notNull().default(sql`'[]'::jsonb`), // the facts the draft was written from
  promptVersion: varchar("prompt_version", { length: 20 }),
  // How the message opens (shared/outreach-strategy.ts), the generation batch it came from, and when it was
  // picked over its siblings (script/migrate-draft-variants.ts). A pre-variants draft leaves all three null.
  strategy: varchar("strategy", { length: 12 }),
  variantGroup: varchar("variant_group", { length: 36 }),
  chosenAt: timestamp("chosen_at"),
  edited: boolean("edited").notNull().default(false),
  // 'credit' when a purchased draft credit paid for this AI draft because the plan's window was full
  // (script/migrate-credits.ts); the plan's AI-draft count skips these rows.
  fundedBy: varchar("funded_by", { length: 8 }),
  createdBy: varchar("created_by", { length: 8 }).notNull().default("user"), // user | agent
  createdByUser: varchar("created_by_user"),
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  leadIdx: index("lead_messages_lead_idx").on(t.leadId, t.createdAt),
  orgIdx: index("lead_messages_org_idx").on(t.organizationId, t.createdAt),
}));
export type LeadMessageRow = typeof leadMessages.$inferSelect;

/**
 * Outreach safety (script/migrate-outreach-safety.ts). An organization's do-not-contact list, by address or by domain:
 * nothing is drafted, approved or recorded as sent to a match. An opt-out or a bounce is never removable in the app.
 */
export const outreachSuppressions = pgTable("outreach_suppressions", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  kind: varchar("kind", { length: 8 }).notNull(), // email | domain
  value: varchar("value", { length: 254 }).notNull(), // lower case
  reason: varchar("reason", { length: 12 }).notNull(), // opt_out | bounce | complaint | manual
  sourceMessageId: integer("source_message_id"),
  note: varchar("note", { length: 200 }),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  uniq: uniqueIndex("outreach_suppressions_org_kind_value_uq").on(t.organizationId, t.kind, t.value),
}));
export type OutreachSuppressionRow = typeof outreachSuppressions.$inferSelect;

/**
 * What happened to a sent message: recorded by a person (source "manual") or, later, a provider's webhook (source
 * "provider" with its message id). One row per message and kind, so a repeated click or a replayed webhook counts once.
 * Ids and kinds only, never message text.
 */
export const outreachEvents = pgTable("outreach_events", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  leadId: integer("lead_id").notNull(),
  messageId: integer("message_id").notNull(),
  kind: varchar("kind", { length: 12 }).notNull(), // sent | delivered | replied | bounced | opted_out | complaint | failed
  source: varchar("source", { length: 8 }).notNull(), // manual | provider
  provider: varchar("provider", { length: 24 }),
  providerMessageId: varchar("provider_message_id", { length: 200 }),
  actorUserId: varchar("actor_user_id"),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  once: uniqueIndex("outreach_events_org_message_kind_uq").on(t.organizationId, t.messageId, t.kind),
  byMessage: index("outreach_events_message_idx").on(t.organizationId, t.messageId),
}));
export type OutreachEventRow = typeof outreachEvents.$inferSelect;


// ── Client Radar: prospect discovery and intelligence (docs/ai-outbound-engine-architecture.md) ──
// A search result is NOT a lead. A run discovers companies (prospects), verifies and researches them, and the person
// adds the good ones to Leads. All five tables are additive (script/migrate-prospects.ts); timestamps are written from
// the application in UTC. Every query is scoped by organization.

/** One discovery run, which is also its own durable job (the lease columns). */
export const prospectRuns = pgTable("prospect_runs", {
  id: varchar("id", { length: 40 }).primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  createdByUser: varchar("created_by_user").notNull(),
  createdBy: varchar("created_by", { length: 8 }).notNull().default("user"), // user | agent
  request: text("request").notNull(),
  icp: jsonb("icp").notNull(),
  quantity: integer("quantity").notNull(),
  // deep: the full pipeline, through enrichment and research (the only kind before list mode, hence the default).
  // list: a bulk sweep that stops after verification — many companies, zero model calls, each researched later on demand.
  mode: varchar("mode", { length: 8 }).notNull().default("deep"), // deep | list
  status: varchar("status", { length: 12 }).notNull(), // running | done | failed | cancelled
  stage: varchar("stage", { length: 16 }).notNull(), // search | verify | enrich | research | finalize | done
  counters: jsonb("counters").notNull().default(sql`'{}'::jsonb`),
  queries: jsonb("queries").notNull().default(sql`'[]'::jsonb`),
  costMicroUsd: integer("cost_micro_usd").notNull().default(0),
  // 'credit' when a purchased credit paid for this run because the plan's window was full (script/migrate-credits.ts);
  // null/'plan' runs are what the plan's rolling-window counts see. A credit run that never searched is undone.
  fundedBy: varchar("funded_by", { length: 8 }),
  errorCode: varchar("error_code", { length: 30 }),
  idemKey: varchar("idem_key", { length: 64 }).notNull(),
  leaseUntil: timestamp("lease_until"),
  attempts: integer("attempts").notNull().default(0),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  finishedAt: timestamp("finished_at"),
}, (t) => ({
  orgIdx: index("prospect_runs_org_idx").on(t.organizationId, t.createdAt),
  // One running run per workspace and search: the same search started twice is the same run (created by script/migrate-prospects.ts).
  oneActive: uniqueIndex("prospect_runs_one_active").on(t.organizationId, t.idemKey).where(sql`${t.status} = 'running'`),
}));
export type ProspectRunRow = typeof prospectRuns.$inferSelect;

/** One company per organization and registrable domain, shared by every run that finds it. */
export const prospects = pgTable("prospects", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  domain: varchar("domain", { length: 253 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  website: varchar("website", { length: 300 }).notNull(),
  status: varchar("status", { length: 12 }).notNull(), // candidate | verified | enriched | qualified | ready | rejected
  rejectReason: varchar("reject_reason", { length: 40 }),
  sources: jsonb("sources").notNull().default(sql`'[]'::jsonb`), // provenance: [{provider, query, url, title, at}]
  profile: jsonb("profile").notNull().default(sql`'{}'::jsonb`), // structured company fields, each {value, source, findingId?}
  fit: jsonb("fit"),
  score: jsonb("score"),
  angle: jsonb("angle"),
  ready: boolean("ready").notNull().default(false),
  contentHash: varchar("content_hash", { length: 64 }),
  verifiedAt: timestamp("verified_at"),
  researchedAt: timestamp("researched_at"),
  leadId: integer("lead_id"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  orgDomain: uniqueIndex("prospects_org_domain_uq").on(t.organizationId, t.domain),
}));
export type ProspectRow = typeof prospects.$inferSelect;

/** Which prospects a run found, how far each got in that run, and whether it failed there. */
export const prospectRunItems = pgTable("prospect_run_items", {
  id: serial("id").primaryKey(),
  runId: varchar("run_id", { length: 40 }).notNull(),
  organizationId: varchar("organization_id").notNull(),
  prospectId: integer("prospect_id").notNull(),
  rank: integer("rank").notNull().default(0),
  stage: varchar("stage", { length: 12 }).notNull(), // found | verified | enriched | researched | done | rejected | failed
  attempts: integer("attempts").notNull().default(0),
  errorCode: varchar("error_code", { length: 30 }),
  nextAttemptAt: timestamp("next_attempt_at"),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  runProspect: uniqueIndex("prospect_run_items_run_prospect_uq").on(t.runId, t.prospectId),
  runStage: index("prospect_run_items_run_stage_idx").on(t.runId, t.stage),
}));
export type ProspectRunItemRow = typeof prospectRunItems.$inferSelect;

/** Evidence-first findings about a prospect: facts, buying signals, decision makers and opportunities. */
export const prospectFindings = pgTable("prospect_findings", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  prospectId: integer("prospect_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(), // fact | signal | decision_maker | opportunity
  type: varchar("type", { length: 40 }).notNull(), // field name, signal type, role, or "opportunity"
  value: varchar("value", { length: 400 }).notNull(),
  status: varchar("status", { length: 12 }).notNull(), // confirmed | inferred | unknown | conflicting
  sourceUrl: varchar("source_url", { length: 500 }),
  sourceType: varchar("source_type", { length: 12 }).notNull(), // website | provider | search | derived
  quote: varchar("quote", { length: 500 }),
  contentHash: varchar("content_hash", { length: 64 }),
  observedAt: timestamp("observed_at"), // the date the evidence itself states (a job posted, a launch), for freshness
  confidence: varchar("confidence", { length: 8 }).notNull().default("medium"), // high | medium | low
  supportingIds: jsonb("supporting_ids").notNull().default(sql`'[]'::jsonb`),
  meta: jsonb("meta").notNull().default(sql`'{}'::jsonb`),
  batch: varchar("batch", { length: 60 }).notNull(), // the step that wrote it; rewriting a step replaces its batch
  retrievedAt: timestamp("retrieved_at").notNull(),
}, (t) => ({
  prospectIdx: index("prospect_findings_prospect_idx").on(t.prospectId, t.kind),
}));
export type ProspectFindingRow = typeof prospectFindings.$inferSelect;

/** Non-LLM provider usage (search, enrichment, page reading services): what allowances and run cost are counted from. */
export const providerCalls = pgTable("provider_calls", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  runId: varchar("run_id", { length: 40 }),
  provider: varchar("provider", { length: 24 }).notNull(),
  operation: varchar("operation", { length: 24 }).notNull(), // search | company | contact | page
  ok: boolean("ok").notNull(),
  errorCode: varchar("error_code", { length: 30 }),
  latencyMs: integer("latency_ms").notNull().default(0),
  costMicroUsd: integer("cost_micro_usd").notNull().default(0),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  orgDayIdx: index("provider_calls_org_created_idx").on(t.organizationId, t.createdAt),
}));
export type ProviderCallRow = typeof providerCalls.$inferSelect;

/**
 * A person's verdict on a researched prospect (shared/prospect-feedback.ts). Authoritative DDL in
 * script/migrate-prospect-feedback.ts + script/migrate-radar-feedback.ts; declared here so a fresh environment matches production.
 */
export const prospectFeedback = pgTable("prospect_feedback", {
  organizationId: varchar("organization_id").notNull(),
  prospectId: integer("prospect_id").notNull(),
  value: varchar("value", { length: 20 }).notNull(), // keep | maybe | reject (legacy: relevant | not_relevant | duplicate | already_contacted; CHECK in script/migrate-radar-feedback.ts)
  reason: varchar("reason", { length: 200 }), // the person's own words on a Reject (or Keep/Maybe); script/migrate-radar-feedback.ts
  userId: varchar("user_id").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.organizationId, t.prospectId] }),
}));
export type ProspectFeedbackRow = typeof prospectFeedback.$inferSelect;

/**
 * Connected mailboxes (Gmail Release A, send-only; script/migrate-mailbox.ts, server/mail/mailbox-schema.ts holds the
 * authoritative DDL and the two are tested to agree). A person's own mailbox, sending only the messages they approved.
 * The refresh token is sealed by server/mail/token-crypto and removed when the mailbox is revoked or disconnected.
 */
export const mailboxConnections = pgTable("mailbox_connections", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  provider: varchar("provider", { length: 16 }).notNull(), // gmail
  accountEmail: varchar("account_email", { length: 254 }).notNull(),
  accountSub: varchar("account_sub", { length: 255 }).notNull(),
  status: varchar("status", { length: 16 }).notNull(), // active | needs_reconnect | revoked | disconnected
  scopes: jsonb("scopes").notNull().default(sql`'[]'::jsonb`),
  refreshTokenEnc: text("refresh_token_enc"),
  tokenKeyVersion: smallint("token_key_version"),
  lastErrorCode: varchar("last_error_code", { length: 40 }),
  lastErrorAt: timestamp("last_error_at"),
  connectedAt: timestamp("connected_at").notNull(),
  disconnectedAt: timestamp("disconnected_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("mailbox_connections_status_ck", sql`status IN ('active', 'needs_reconnect', 'revoked', 'disconnected')`),
  tokenPairCk: check("mailbox_connections_token_pair_ck", sql`(refresh_token_enc IS NULL) = (token_key_version IS NULL)`),
  tokenStateCk: check("mailbox_connections_token_state_ck", sql`(status = 'active' AND refresh_token_enc IS NOT NULL) OR status = 'needs_reconnect' OR (status IN ('revoked', 'disconnected') AND refresh_token_enc IS NULL)`),
  liveUserUq: uniqueIndex("mailbox_connections_live_user_uq").on(t.organizationId, t.userId, t.provider).where(sql`status IN ('active', 'needs_reconnect')`),
  liveAccountUq: uniqueIndex("mailbox_connections_live_account_uq").on(t.provider, t.accountSub).where(sql`status IN ('active', 'needs_reconnect')`),
  orgIdx: index("mailbox_connections_org_idx").on(t.organizationId, t.status),
}));
export type MailboxConnectionRow = typeof mailboxConnections.$inferSelect;

/** One row per approved message ever handed to a mailbox provider: the guard against sending it twice. */
export const mailSendJobs = pgTable("mail_send_jobs", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  connectionId: integer("connection_id").notNull(),
  leadId: integer("lead_id").notNull(),
  messageId: integer("message_id").notNull(), // lead_messages.id
  requestedBy: varchar("requested_by").notNull(),
  bodyHash: varchar("body_hash", { length: 64 }).notNull(),
  toAddress: varchar("to_address", { length: 254 }).notNull(),
  rfcMessageId: varchar("rfc_message_id", { length: 255 }).notNull(),
  status: varchar("status", { length: 12 }).notNull(), // sending | sent | uncertain | failed | blocked
  attempts: integer("attempts").notNull().default(0),
  leaseUntil: timestamp("lease_until"),
  providerMessageId: varchar("provider_message_id", { length: 200 }),
  providerThreadId: varchar("provider_thread_id", { length: 200 }),
  errorCode: varchar("error_code", { length: 40 }),
  resolvedBy: varchar("resolved_by"),
  resolvedAt: timestamp("resolved_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("mail_send_jobs_status_ck", sql`status IN ('sending', 'sent', 'uncertain', 'failed', 'blocked')`),
  sentCk: check("mail_send_jobs_sent_ck", sql`status <> 'sent' OR (sent_at IS NOT NULL AND (provider_message_id IS NOT NULL OR resolved_by IS NOT NULL))`),
  attemptsCk: check("mail_send_jobs_attempts_ck", sql`attempts >= 0`),
  messageUq: uniqueIndex("mail_send_jobs_message_uq").on(t.messageId),
  rfcUq: uniqueIndex("mail_send_jobs_rfc_uq").on(t.rfcMessageId),
  providerUq: uniqueIndex("mail_send_jobs_provider_uq").on(t.connectionId, t.providerMessageId).where(sql`provider_message_id IS NOT NULL`),
  orgStatusIdx: index("mail_send_jobs_org_status_idx").on(t.organizationId, t.status),
  connectionIdx: index("mail_send_jobs_connection_idx").on(t.connectionId, t.createdAt),
}));
export type MailSendJobRow = typeof mailSendJobs.$inferSelect;

/*
 * Gmail reply sync (Release B; script/migrate-mail-sync.ts, server/mail/mail-sync-schema.ts holds the authoritative DDL
 * and the two are tested to agree). Plain text only, the minimum to show a conversation; deleted with the mailbox.
 */
/** Per connected mailbox: where its Gmail history was last read up to, who is reading it now, and how it is doing. */
export const mailSyncState = pgTable("mail_sync_state", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  connectionId: integer("connection_id").notNull(),
  historyId: varchar("history_id", { length: 24 }),
  bootstrappedAt: timestamp("bootstrapped_at"),
  state: varchar("state", { length: 16 }).notNull(), // ok | retrying | needs_reconnect | needs_scope
  leaseOwner: varchar("lease_owner", { length: 40 }),
  leaseUntil: timestamp("lease_until"),
  nextRunAt: timestamp("next_run_at").notNull(),
  lastRunAt: timestamp("last_run_at"),
  lastSuccessAt: timestamp("last_success_at"),
  failures: integer("failures").notNull().default(0),
  lastErrorCode: varchar("last_error_code", { length: 40 }),
  lastErrorAt: timestamp("last_error_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  stateCk: check("mail_sync_state_state_ck", sql`state IN ('ok', 'retrying', 'needs_reconnect', 'needs_scope')`),
  failuresCk: check("mail_sync_state_failures_ck", sql`failures >= 0`),
  leaseCk: check("mail_sync_state_lease_ck", sql`(lease_owner IS NULL) = (lease_until IS NULL)`),
  connectionUq: uniqueIndex("mail_sync_state_connection_uq").on(t.connectionId),
  dueIdx: index("mail_sync_state_due_idx").on(t.nextRunAt),
}));
export type MailSyncStateRow = typeof mailSyncState.$inferSelect;

/** A Gmail thread tied to one outreach message: every later message in it belongs to that conversation. */
export const mailThreads = pgTable("mail_threads", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  connectionId: integer("connection_id").notNull(),
  providerThreadId: varchar("provider_thread_id", { length: 200 }).notNull(),
  leadId: integer("lead_id").notNull(),
  leadMessageId: integer("lead_message_id").notNull(),
  source: varchar("source", { length: 12 }).notNull(), // send | adopted | reference
  lastMessageAt: timestamp("last_message_at"),
  lastInboundAt: timestamp("last_inbound_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("awaiting"), // awaiting | replied | interested | not_interested | opted_out | bounced | needs_review
  statusAt: timestamp("status_at"),
}, (t) => ({
  sourceCk: check("mail_threads_source_ck", sql`source IN ('send', 'adopted', 'reference')`),
  statusCk: check("mail_threads_status_ck", sql`status IN ('awaiting', 'replied', 'interested', 'not_interested', 'opted_out', 'bounced', 'needs_review')`),
  connectionThreadUq: uniqueIndex("mail_threads_connection_thread_uq").on(t.connectionId, t.providerThreadId),
  leadIdx: index("mail_threads_lead_idx").on(t.organizationId, t.leadId),
  messageIdx: index("mail_threads_message_idx").on(t.organizationId, t.leadMessageId),
  inboxIdx: index("mail_threads_inbox_idx").on(t.organizationId, t.lastMessageAt),
}));
export type MailThreadRow = typeof mailThreads.$inferSelect;

/** A synced message of an outreach conversation (or one awaiting review). Stored once per mailbox and Gmail id. */
export const mailMessages = pgTable("mail_messages", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  connectionId: integer("connection_id").notNull(),
  providerMessageId: varchar("provider_message_id", { length: 200 }).notNull(),
  providerThreadId: varchar("provider_thread_id", { length: 200 }).notNull(),
  threadId: integer("thread_id"),
  leadId: integer("lead_id").notNull(),
  leadMessageId: integer("lead_message_id").notNull(),
  direction: varchar("direction", { length: 3 }).notNull(), // in | out
  kind: varchar("kind", { length: 16 }).notNull(), // reply | auto_reply | bounce | own_reply | outreach_copy
  matchKind: varchar("match_kind", { length: 12 }).notNull(), // thread | reference | adopted | address
  reviewReason: varchar("review_reason", { length: 16 }), // address_only | other_sender
  reviewState: varchar("review_state", { length: 12 }).notNull(), // none | pending | confirmed | dismissed
  fromAddress: varchar("from_address", { length: 254 }),
  fromName: varchar("from_name", { length: 120 }),
  toAddresses: jsonb("to_addresses").notNull().default(sql`'[]'::jsonb`),
  subject: varchar("subject", { length: 300 }).notNull().default(""),
  bodyText: text("body_text"),
  bodyTrimmed: boolean("body_trimmed").notNull().default(false),
  rfcMessageId: varchar("rfc_message_id", { length: 255 }),
  inReplyTo: varchar("in_reply_to", { length: 255 }),
  sentAt: timestamp("sent_at").notNull(),
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").notNull(),
  classification: varchar("classification", { length: 16 }), // reply-rules.ts label or a person's correction; never an AI model's
  classifiedBy: varchar("classified_by", { length: 8 }), // rules | user
  classifierVersion: varchar("classifier_version", { length: 12 }),
  bodyRemovedAt: timestamp("body_removed_at"),
}, (t) => ({
  directionCk: check("mail_messages_direction_ck", sql`direction IN ('in', 'out')`),
  kindCk: check("mail_messages_kind_ck", sql`kind IN ('reply', 'auto_reply', 'bounce', 'own_reply', 'outreach_copy')`),
  matchCk: check("mail_messages_match_ck", sql`match_kind IN ('thread', 'reference', 'adopted', 'address')`),
  reviewCk: check("mail_messages_review_ck", sql`review_state IN ('none', 'pending', 'confirmed', 'dismissed') AND (review_reason IS NULL OR review_reason IN ('address_only', 'other_sender'))`),
  threadCk: check("mail_messages_thread_ck", sql`thread_id IS NOT NULL OR (match_kind = 'address' AND review_state <> 'confirmed')`),
  classCk: check("mail_messages_class_ck", sql`(classification IS NULL OR classification IN ('interested', 'more_info', 'not_interested', 'opt_out', 'out_of_office', 'bounce', 'needs_review')) AND (classified_by IS NULL OR classified_by IN ('rules', 'user'))`),
  providerUq: uniqueIndex("mail_messages_provider_uq").on(t.connectionId, t.providerMessageId),
  leadIdx: index("mail_messages_lead_idx").on(t.organizationId, t.leadId, t.sentAt),
  threadIdx: index("mail_messages_thread_idx").on(t.threadId, t.sentAt),
  rfcIdx: index("mail_messages_rfc_idx").on(t.connectionId, t.rfcMessageId).where(sql`rfc_message_id IS NOT NULL`),
  reviewIdx: index("mail_messages_review_idx").on(t.organizationId, t.connectionId).where(sql`review_state = 'pending'`),
  unappliedIdx: index("mail_messages_unapplied_idx").on(t.organizationId, t.createdAt).where(sql`applied_at IS NULL AND direction = 'in'`),
  retentionIdx: index("mail_messages_retention_idx").on(t.sentAt).where(sql`body_text IS NOT NULL`),
}));
export type MailMessageRow = typeof mailMessages.$inferSelect;

/** The follow-up sequence of a sent outreach: each step is due, drafted for review, sent, or cancelled (never sent unreviewed). */
export const outreachFollowups = pgTable("outreach_followups", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  leadId: integer("lead_id").notNull(),
  rootMessageId: integer("root_message_id").notNull(),
  afterMessageId: integer("after_message_id").notNull(),
  step: smallint("step").notNull(),
  dueAt: timestamp("due_at").notNull(),
  status: varchar("status", { length: 12 }).notNull(), // scheduled | held | drafted | sent | cancelled | skipped
  reason: varchar("reason", { length: 24 }),
  draftMessageId: integer("draft_message_id"),
  attempts: integer("attempts").notNull().default(0),
  leaseUntil: timestamp("lease_until"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("outreach_followups_status_ck", sql`status IN ('scheduled', 'held', 'drafted', 'sent', 'cancelled', 'skipped')`),
  stepCk: check("outreach_followups_step_ck", sql`step BETWEEN 1 AND 5`),
  draftCk: check("outreach_followups_draft_ck", sql`status <> 'drafted' OR draft_message_id IS NOT NULL`),
  rootStepUq: uniqueIndex("outreach_followups_root_step_uq").on(t.rootMessageId, t.step),
  draftUq: uniqueIndex("outreach_followups_draft_uq").on(t.draftMessageId).where(sql`draft_message_id IS NOT NULL`),
  dueIdx: index("outreach_followups_due_idx").on(t.status, t.dueAt),
  leadIdx: index("outreach_followups_lead_idx").on(t.organizationId, t.leadId),
}));
export type OutreachFollowupRow = typeof outreachFollowups.$inferSelect;

// ── Outreach channels beyond email (shared/channels.ts; script/migrate-channels.ts, server/channels/ddl.ts) ──
// Email keeps lead_messages and its Gmail send path untouched; WhatsApp, LinkedIn and X messages live here. The same
// approval rule: body_hash is the hash of the exact text a person approved, and sending a different text is refused.
// A LinkedIn or X message is never sent by DealInSec: "sent" with sent_via 'manual' is the person's own record.

/** A workspace's WhatsApp Business number (Cloud API). One live connection per workspace; the token is sealed (token-crypto). */
export const whatsappConnections = pgTable("whatsapp_connections", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  status: varchar("status", { length: 16 }).notNull(), // active | needs_attention | disconnected
  phoneNumberId: varchar("phone_number_id", { length: 40 }).notNull(),
  wabaId: varchar("waba_id", { length: 40 }).notNull(),
  displayPhone: varchar("display_phone", { length: 32 }),
  verifiedName: varchar("verified_name", { length: 120 }),
  accessTokenEnc: text("access_token_enc"),
  tokenKeyVersion: smallint("token_key_version"),
  lastErrorCode: varchar("last_error_code", { length: 40 }),
  lastErrorAt: timestamp("last_error_at"),
  connectedBy: varchar("connected_by").notNull(),
  connectedAt: timestamp("connected_at").notNull(),
  disconnectedAt: timestamp("disconnected_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("whatsapp_connections_status_ck", sql`status IN ('active', 'needs_attention', 'disconnected')`),
  tokenCk: check("whatsapp_connections_token_ck", sql`(status = 'disconnected') = (access_token_enc IS NULL) AND (access_token_enc IS NULL) = (token_key_version IS NULL)`),
  liveOrgUq: uniqueIndex("whatsapp_connections_live_org_uq").on(t.organizationId).where(sql`status <> 'disconnected'`),
  livePhoneUq: uniqueIndex("whatsapp_connections_live_phone_uq").on(t.phoneNumberId).where(sql`status <> 'disconnected'`),
}));
export type WhatsappConnectionRow = typeof whatsappConnections.$inferSelect;

/**
 * Who agreed to hear from the workspace on WhatsApp, recorded by a person with how they agreed (Meta requires an opt-in
 * before a business messages someone), when they last wrote (which opens the 24-hour window for free-form messages) and
 * whether they asked to stop. One row per workspace and number.
 */
export const whatsappContacts = pgTable("whatsapp_contacts", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  phone: varchar("phone", { length: 20 }).notNull(), // E.164
  leadId: integer("lead_id"),
  optedInAt: timestamp("opted_in_at"),
  optInSource: varchar("opt_in_source", { length: 200 }),
  optInRecordedBy: varchar("opt_in_recorded_by"),
  optedOutAt: timestamp("opted_out_at"),
  lastInboundAt: timestamp("last_inbound_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  orgPhoneUq: uniqueIndex("whatsapp_contacts_org_phone_uq").on(t.organizationId, t.phone),
  leadIdx: index("whatsapp_contacts_lead_idx").on(t.organizationId, t.leadId),
}));
export type WhatsappContactRow = typeof whatsappContacts.$inferSelect;

/** Messages on WhatsApp, LinkedIn and X, out (drafted, approved, sent) and, for WhatsApp, in (replies from the webhook). */
export const channelMessages = pgTable("channel_messages", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  leadId: integer("lead_id").notNull(),
  channel: varchar("channel", { length: 10 }).notNull(), // whatsapp | linkedin | x
  kind: varchar("kind", { length: 16 }).notNull(), // text | template | connection_note | message | dm | inbound
  direction: varchar("direction", { length: 3 }).notNull().default("out"), // out | in
  body: text("body"),
  bodyHash: varchar("body_hash", { length: 64 }),
  toAddress: varchar("to_address", { length: 254 }), // E.164 phone, LinkedIn page, X handle; the sender's number for "in"
  templateName: varchar("template_name", { length: 120 }),
  templateLang: varchar("template_lang", { length: 15 }),
  templateParams: jsonb("template_params"),
  status: varchar("status", { length: 12 }).notNull(), // draft | approved | sending | sent | failed | uncertain | cancelled | received
  sentVia: varchar("sent_via", { length: 6 }), // api | manual
  delivery: varchar("delivery", { length: 10 }), // delivered | read (only when the provider reported it)
  providerMessageId: varchar("provider_message_id", { length: 200 }),
  errorCode: varchar("error_code", { length: 40 }),
  attempts: integer("attempts").notNull().default(0),
  promptVersion: varchar("prompt_version", { length: 20 }),
  claimIds: jsonb("claim_ids").notNull().default(sql`'[]'::jsonb`),
  edited: boolean("edited").notNull().default(false),
  // 'credit' when a purchased draft credit paid for this AI draft (script/migrate-credits.ts); skipped by the plan count.
  fundedBy: varchar("funded_by", { length: 8 }),
  createdBy: varchar("created_by", { length: 8 }).notNull().default("user"),
  createdByUser: varchar("created_by_user"),
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  repliedAt: timestamp("replied_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("channel_messages_status_ck", sql`status IN ('draft', 'approved', 'sending', 'sent', 'failed', 'uncertain', 'cancelled', 'received')`),
  channelCk: check("channel_messages_channel_ck", sql`channel IN ('whatsapp', 'linkedin', 'x')`),
  sentCk: check("channel_messages_sent_ck", sql`status <> 'sent' OR (sent_at IS NOT NULL AND sent_via IS NOT NULL)`),
  apiOnlyWhatsappCk: check("channel_messages_api_ck", sql`sent_via IS DISTINCT FROM 'api' OR channel = 'whatsapp'`),
  oneUnsentUq: uniqueIndex("channel_messages_one_unsent_uq").on(t.leadId, t.channel).where(sql`direction = 'out' AND status IN ('draft', 'approved', 'sending', 'uncertain')`),
  providerUq: uniqueIndex("channel_messages_provider_uq").on(t.channel, t.providerMessageId).where(sql`provider_message_id IS NOT NULL`),
  leadIdx: index("channel_messages_lead_idx").on(t.organizationId, t.leadId, t.createdAt),
  sentIdx: index("channel_messages_sent_idx").on(t.organizationId, t.channel, t.sentAt).where(sql`sent_via = 'api'`),
}));
export type ChannelMessageRow = typeof channelMessages.$inferSelect;

// ── AI League: Nibo, Mika and Zee (server/ai-league; script/migrate-ai-league.ts, server/ai-league/ddl.ts) ──
// Three coworker identities on the existing agent runtime. A coworker's chat is an agent session (league_threads links
// it); a task is a durable league run driven by the Postgres workflow runner (server/workflow/runner.ts), so it keeps
// going with the browser closed. Every row is scoped by organization AND user.

/** One persistent conversation per person and coworker: the agent session that holds its messages. */
export const leagueThreads = pgTable("league_threads", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  bot: varchar("bot", { length: 8 }).notNull(), // nibo | mika | zee
  sessionId: varchar("session_id").notNull(),
  lastReadAt: timestamp("last_read_at"),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  botCk: check("league_threads_bot_ck", sql`bot IN ('nibo', 'mika', 'zee')`),
  personBotUq: uniqueIndex("league_threads_person_bot_uq").on(t.organizationId, t.userId, t.bot),
  sessionUq: uniqueIndex("league_threads_session_uq").on(t.sessionId),
}));
export type LeagueThreadRow = typeof leagueThreads.$inferSelect;

/** A coworker's task: the job row itself (lease columns), its milestones and its final report. */
export const leagueRuns = pgTable("league_runs", {
  id: varchar("id", { length: 40 }).primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  bot: varchar("bot", { length: 8 }).notNull(),
  task: varchar("task", { length: 32 }).notNull(), // nibo.find_clients | mika.first_messages | zee.briefing
  input: jsonb("input").$type<Record<string, unknown>>().notNull(),
  status: varchar("status", { length: 20 }).notNull(), // queued | running | waiting | completed | partial | failed | cancelled
  stage: varchar("stage", { length: 32 }).notNull().default("start"),
  checkpoint: jsonb("checkpoint").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  report: jsonb("report").$type<Record<string, unknown> | null>(),
  errorCode: varchar("error_code", { length: 40 }),
  idemKey: varchar("idem_key", { length: 80 }).notNull(),
  scheduleId: integer("schedule_id"),
  source: varchar("source", { length: 10 }).notNull().default("chat"), // chat | page | schedule
  cancelRequested: boolean("cancel_requested").notNull().default(false),
  attempts: integer("attempts").notNull().default(0),
  leaseUntil: timestamp("lease_until"),
  tokensIn: integer("tokens_in").notNull().default(0),
  tokensOut: integer("tokens_out").notNull().default(0),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("league_runs_status_ck", sql`status IN ('queued', 'running', 'waiting', 'completed', 'partial', 'failed', 'cancelled')`),
  botCk: check("league_runs_bot_ck", sql`bot IN ('nibo', 'mika', 'zee')`),
  idemUq: uniqueIndex("league_runs_idem_uq").on(t.organizationId, t.idemKey),
  personIdx: index("league_runs_person_idx").on(t.organizationId, t.userId, t.createdAt),
  claimIdx: index("league_runs_claim_idx").on(t.status, t.leaseUntil),
}));
export type LeagueRunRow = typeof leagueRuns.$inferSelect;

/** What happened during a run, in order: the truthful progress the person sees. No message text, no page text. */
export const leagueRunEvents = pgTable("league_run_events", {
  id: serial("id").primaryKey(),
  runId: varchar("run_id", { length: 40 }).notNull(),
  organizationId: varchar("organization_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  message: varchar("message", { length: 300 }).notNull(),
  data: jsonb("data").$type<Record<string, unknown> | null>(),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  runIdx: index("league_run_events_run_idx").on(t.runId, t.id),
}));
export type LeagueRunEventRow = typeof leagueRunEvents.$inferSelect;

/** A recurring task. next_run_at is UTC; the time of day is in the person's IANA timezone. */
export const leagueSchedules = pgTable("league_schedules", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  bot: varchar("bot", { length: 8 }).notNull(),
  task: varchar("task", { length: 32 }).notNull(),
  input: jsonb("input").$type<Record<string, unknown>>().notNull(),
  frequency: varchar("frequency", { length: 10 }).notNull(), // daily | weekdays | weekly
  timeOfDay: varchar("time_of_day", { length: 5 }).notNull(), // HH:MM
  weekday: smallint("weekday"), // 0 = Sunday … 6, for weekly
  timezone: varchar("timezone", { length: 64 }).notNull(),
  status: varchar("status", { length: 10 }).notNull(), // active | paused
  nextRunAt: timestamp("next_run_at"),
  lastRunId: varchar("last_run_id", { length: 40 }),
  lastRunAt: timestamp("last_run_at"),
  leaseUntil: timestamp("lease_until"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  statusCk: check("league_schedules_status_ck", sql`status IN ('active', 'paused')`),
  freqCk: check("league_schedules_freq_ck", sql`frequency IN ('daily', 'weekdays', 'weekly')`),
  dueIdx: index("league_schedules_due_idx").on(t.status, t.nextRunAt),
  personIdx: index("league_schedules_person_idx").on(t.organizationId, t.userId),
}));
export type LeagueScheduleRow = typeof leagueSchedules.$inferSelect;

/** What a coworker remembers about the person: explicit preferences they can read, correct and delete. Context only, never authorization. */
export const leagueMemory = pgTable("league_memory", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  bot: varchar("bot", { length: 8 }).notNull(), // nibo | mika | zee | all
  key: varchar("key", { length: 40 }).notNull(),
  value: varchar("value", { length: 500 }).notNull(),
  source: varchar("source", { length: 16 }).notNull(), // you | task
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  keyUq: uniqueIndex("league_memory_key_uq").on(t.organizationId, t.userId, t.bot, t.key),
}));
export type LeagueMemoryRow = typeof leagueMemory.$inferSelect;

/* ── Social Intent: people publicly asking for the work the person sells (script/migrate-social-intent.ts) ──────────── */

/** A saved Social Intent search: what the person sells, where to look, and how often. */
export const socialProfiles = pgTable("social_profiles", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  createdByUser: varchar("created_by_user").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  services: jsonb("services").notNull().default(sql`'[]'::jsonb`), // string[]: what the person offers
  keywords: jsonb("keywords").notNull().default(sql`'[]'::jsonb`), // string[]: extra phrases to match
  platforms: jsonb("platforms").notNull().default(sql`'[]'::jsonb`), // searchable platform ids; empty = every available one
  minScore: integer("min_score").notNull().default(0),
  status: varchar("status", { length: 8 }).notNull().default("active"), // active | paused
  schedule: varchar("schedule", { length: 8 }).notNull().default("off"), // off | daily | weekly
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  orgIdx: index("social_profiles_org_idx").on(t.organizationId, t.createdAt),
  dueIdx: index("social_profiles_due_idx").on(t.nextRunAt),
}));
export type SocialProfileRow = typeof socialProfiles.$inferSelect;

/** One scan: which sources answered and what it found. The plan's scan allowance is counted from these rows. */
export const socialScans = pgTable("social_scans", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  profileId: integer("profile_id"),
  createdByUser: varchar("created_by_user").notNull(),
  trigger: varchar("trigger", { length: 10 }).notNull(), // manual | scheduled
  sources: jsonb("sources").notNull().default(sql`'[]'::jsonb`), // [{ name, ok, posts, error? }]
  read: integer("read").notNull().default(0), // posts read from every source
  kept: integer("kept").notNull().default(0), // of those, qualifying opportunities
  fresh: integer("fresh").notNull().default(0), // of those, not seen before
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  orgIdx: index("social_scans_org_idx").on(t.organizationId, t.createdAt),
}));
export type SocialScanRow = typeof socialScans.$inferSelect;

/**
 * A post that asks for the person's kind of work. Deliberately small: a title, a short excerpt, the link and what
 * the rules made of it — never the whole post, never its author. The link is the record; the row is a pointer to it.
 * One row per workspace and post. `expiresAt` is when an opportunity nobody acted on is deleted (null = kept:
 * saved and contacted ones are the person's own records).
 */
export const socialOpportunities = pgTable("social_opportunities", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  profileId: integer("profile_id"),
  source: varchar("source", { length: 16 }).notNull(), // shared/social-intent.ts SocialPlatformId
  origin: varchar("origin", { length: 8 }).notNull().default("scan"), // scan | manual (a link the person pasted)
  url: varchar("url", { length: 500 }).notNull(),
  community: varchar("community", { length: 80 }),
  title: varchar("title", { length: 160 }).notNull(),
  excerpt: varchar("excerpt", { length: 300 }).notNull(),
  postedAt: timestamp("posted_at"), // the platform's own date; null when the source gives none
  discoveredAt: timestamp("discovered_at").notNull(),
  lastSeenAt: timestamp("last_seen_at").notNull(), // the last scan that still returned it
  intent: varchar("intent", { length: 16 }).notNull(),
  intentMatched: varchar("intent_matched", { length: 120 }),
  service: varchar("service", { length: 80 }),
  signals: jsonb("signals").notNull().default(sql`'{}'::jsonb`),
  score: integer("score").notNull(),
  scoreDetail: jsonb("score_detail").notNull().default(sql`'{}'::jsonb`),
  companyUrl: varchar("company_url", { length: 300 }),
  status: varchar("status", { length: 10 }).notNull().default("new"), // new | saved | ignored | contacted
  leadId: integer("lead_id"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  onePerPost: uniqueIndex("social_opportunities_org_url").on(t.organizationId, t.url),
  listIdx: index("social_opportunities_list_idx").on(t.organizationId, t.status, t.score),
  expiryIdx: index("social_opportunities_expiry_idx").on(t.expiresAt),
}));
export type SocialOpportunityRow = typeof socialOpportunities.$inferSelect;

// ── Client profiles: who a workspace wants as clients, saved and named (shared/acquisition-profile.ts) ──
// Many per workspace. A profile is what a Client Radar search starts from; it is not the single "ideal client" row
// (client_profiles), which says what the workspace itself sells and is applied to every search.
// A missing table switches only this feature off (script/migrate-acquisition-profiles.ts).
export const acquisitionProfiles = pgTable("acquisition_profiles", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  createdByUser: varchar("created_by_user").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  nameKey: varchar("name_key", { length: 80 }).notNull(), // the name in lower case: one profile per name per workspace
  kind: varchar("kind", { length: 20 }).notNull().default("custom"), // freelancer | marketing_agency | dev_agency | custom
  services: jsonb("services").notNull().default(sql`'[]'::jsonb`), // string[]
  industries: jsonb("industries").notNull().default(sql`'[]'::jsonb`), // string[]: kinds of company to look for
  keywords: jsonb("keywords").notNull().default(sql`'[]'::jsonb`), // string[]
  countries: jsonb("countries").notNull().default(sql`'[]'::jsonb`), // ISO 3166-1 alpha-2 codes
  locations: jsonb("locations").notNull().default(sql`'[]'::jsonb`), // string[]: cities or regions
  employeeMin: integer("employee_min"),
  employeeMax: integer("employee_max"),
  exclusions: jsonb("exclusions").notNull().default(sql`'[]'::jsonb`), // string[]: kinds of company never to return
  signals: jsonb("signals").notNull().default(sql`'[]'::jsonb`), // shared/profile-keys.ts WANTED_SIGNALS
  requirements: jsonb("requirements").notNull().default(sql`'[]'::jsonb`), // shared/profile-keys.ts REQUIREMENT_KEYS
  roles: jsonb("roles").notNull().default(sql`'[]'::jsonb`), // string[]: who to contact, most relevant first
  outreach: jsonb("outreach").notNull().default(sql`'{}'::jsonb`), // { channels, tone, note }
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  orgIdx: index("acquisition_profiles_org_idx").on(t.organizationId, t.createdAt),
  oneName: uniqueIndex("acquisition_profiles_org_name_uq").on(t.organizationId, t.nameKey),
  oneDefault: uniqueIndex("acquisition_profiles_one_default").on(t.organizationId).where(sql`${t.isDefault}`),
}));
export type AcquisitionProfileRow = typeof acquisitionProfiles.$inferSelect;

// ── Campaigns: a named group of leads written to together (shared/campaign.ts) ──
// A campaign adds no new kind of message: each member points at an ordinary lead_messages row, approved one at a time.
// A missing table switches only this feature off (script/migrate-campaigns.ts).
export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  createdByUser: varchar("created_by_user").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  profileId: integer("profile_id"), // the client profile it was built for, when there was one (acquisition_profiles)
  profileName: varchar("profile_name", { length: 80 }), // kept as text: the profile may be renamed or deleted later
  status: varchar("status", { length: 10 }).notNull().default("active"), // active | archived
  footerNote: varchar("footer_note", { length: 200 }).notNull().default(""),
  // Drafting: on while the background job writes drafts; `prepareStop` says why it stopped before finishing.
  preparing: boolean("preparing").notNull().default(false),
  prepareUserId: varchar("prepare_user_id"),
  prepareStop: varchar("prepare_stop", { length: 24 }),
  // Left from the removed automatic sending queue (12 Nov 2026): no longer read or written; kept so no data is dropped.
  sending: boolean("sending").notNull().default(false),
  senderUserId: varchar("sender_user_id"),
  sendStop: varchar("send_stop", { length: 24 }),
  dailyLimit: integer("daily_limit").notNull().default(20),
  gapSeconds: integer("gap_seconds").notNull().default(180),
  nextSendAt: timestamp("next_send_at"),
  leaseUntil: timestamp("lease_until"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  orgIdx: index("campaigns_org_idx").on(t.organizationId, t.createdAt),
  workIdx: index("campaigns_work_idx").on(t.preparing, t.sending),
}));
export type CampaignRow = typeof campaigns.$inferSelect;

export const campaignMembers = pgTable("campaign_members", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  organizationId: varchar("organization_id").notNull(),
  leadId: integer("lead_id").notNull(),
  messageId: integer("message_id"), // lead_messages.id once a draft exists
  state: varchar("state", { length: 10 }).notNull().default("queued"), // queued | drafted | skipped | failed
  reason: varchar("reason", { length: 24 }), // why it was skipped or failed
  attempts: integer("attempts").notNull().default(0),
  // An approved message the queue must not try again as it is: the reason, and the text it applied to.
  holdReason: varchar("hold_reason", { length: 24 }),
  holdHash: varchar("hold_hash", { length: 64 }),
  leaseUntil: timestamp("lease_until"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
}, (t) => ({
  onePerLead: uniqueIndex("campaign_members_campaign_lead_uq").on(t.campaignId, t.leadId),
  leadIdx: index("campaign_members_lead_idx").on(t.organizationId, t.leadId),
  queueIdx: index("campaign_members_queue_idx").on(t.campaignId, t.state),
}));
export type CampaignMemberRow = typeof campaignMembers.$inferSelect;

// ── Credit top-ups (script/migrate-credits.ts; server/billing/credits.ts) ──
// Purchased credits for the two features whose plan allowances can run out mid-month: Client Radar searches and AI
// drafts. Everything is org-scoped and money-path shaped: a purchase becomes a LOT (its own expiry, its own remaining
// count), consumption decrements a lot atomically and writes a LEDGER line, and nothing here ever goes negative.
// Plan allowances stay exactly as they are (rolling 30 days, counted from the action tables); a credit is spent only
// when the plan can't cover an action, and the action row is marked funded_by='credit' so it never also uses up the
// plan's window. These tables are created by script/migrate-credits.ts, run on production BEFORE the code deploys.

/** What a credit pays for. */
export const CREDIT_KINDS = ["search", "draft"] as const;
export type CreditKind = (typeof CREDIT_KINDS)[number];
export const isCreditKind = (v: unknown): v is CreditKind => typeof v === "string" && (CREDIT_KINDS as readonly string[]).includes(v);

/** A pack on sale: quantity and price are rows, not code, so the founder can change them without a deploy. */
export const creditPacks = pgTable("credit_packs", {
  id: serial("id").primaryKey(),
  kind: varchar("kind", { length: 8 }).notNull(), // search | draft
  units: integer("units").notNull(),
  priceRupees: integer("price_rupees").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  /** How long bought credits stay usable, in months from purchase; null = they never expire. Shown before checkout
   *  and FROZEN onto the order and its lot, so editing a pack never changes what an earlier buyer already owns. */
  expiryMonths: integer("expiry_months"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => ({
  kindCk: check("credit_packs_kind_ck", sql`kind IN ('search', 'draft')`),
  unitsCk: check("credit_packs_units_ck", sql`units >= 1`),
  priceCk: check("credit_packs_price_ck", sql`price_rupees >= 1`),
}));
export type CreditPackRow = typeof creditPacks.$inferSelect;

/**
 * What a credit-pack order buys, frozen at ORDER time (kind, units, price, expiry): the grant delivers exactly what
 * the buyer was shown, even if the pack row is edited or retired between checkout and the webhook.
 */
export const creditPurchases = pgTable("credit_purchases", {
  orderId: varchar("order_id").primaryKey(), // payu_orders.order_id
  organizationId: varchar("organization_id").notNull(),
  userId: varchar("user_id").notNull(),
  packId: integer("pack_id").notNull(),
  kind: varchar("kind", { length: 8 }).notNull(),
  units: integer("units").notNull(),
  priceRupees: integer("price_rupees").notNull(),
  expiryMonths: integer("expiry_months"),
  createdAt: timestamp("created_at").notNull(),
});
export type CreditPurchaseRow = typeof creditPurchases.$inferSelect;

/**
 * Credits a workspace owns, one lot per grant (a paid order, or an operator grant with a reason). `remaining` is the
 * truth the atomic consume decrements; the CHECK keeps it in [0, units] whatever races. An expired lot simply stops
 * being consumable or counted — nothing deletes it, so the wallet can always show where credits went.
 */
export const creditLots = pgTable("credit_lots", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  kind: varchar("kind", { length: 8 }).notNull(),
  units: integer("units").notNull(),
  remaining: integer("remaining").notNull(),
  source: varchar("source", { length: 12 }).notNull(), // purchase | admin_grant
  orderId: varchar("order_id"), // the payu_orders order this lot delivers (unique: a replayed grant finds it instead of doubling)
  packId: integer("pack_id"),
  expiresAt: timestamp("expires_at"), // null = never
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  kindCk: check("credit_lots_kind_ck", sql`kind IN ('search', 'draft')`),
  remainingCk: check("credit_lots_remaining_ck", sql`remaining >= 0 AND remaining <= units`),
  orderUq: uniqueIndex("credit_lots_order_uq").on(t.orderId).where(sql`order_id IS NOT NULL`),
  openIdx: index("credit_lots_open_idx").on(t.organizationId, t.kind).where(sql`remaining > 0`),
}));
export type CreditLotRow = typeof creditLots.$inferSelect;

/**
 * Every credit movement, one line each: +units on a purchase or grant, -1 on a consume, +1 when a consume is undone
 * (a credit-funded search that never searched), -N on a refund or an operator deduction. The partial unique index on
 * (reason, source_ref) is what makes consumes, undos and refunds idempotent: a replay inserts nothing and changes
 * nothing. Balances live on the lots; this is the auditable history.
 */
export const creditLedger = pgTable("credit_ledger", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull(),
  kind: varchar("kind", { length: 8 }).notNull(),
  delta: integer("delta").notNull(),
  reason: varchar("reason", { length: 16 }).notNull(), // purchase | consume | consume_undo | refund | admin_grant | admin_deduct
  lotId: integer("lot_id"),
  sourceRef: varchar("source_ref", { length: 80 }), // run:<id> | msg:<id> | chmsg:<id> | draftgroup:<id> | order:<id>
  note: varchar("note", { length: 300 }),
  actorUserId: varchar("actor_user_id"),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  onceUq: uniqueIndex("credit_ledger_reason_ref_uq").on(t.reason, t.sourceRef).where(sql`source_ref IS NOT NULL`),
  orgIdx: index("credit_ledger_org_idx").on(t.organizationId, t.createdAt),
}));
export type CreditLedgerRow = typeof creditLedger.$inferSelect;

/**
 * Runtime billing configuration (allowance overrides, warn thresholds, spend headroom per credit): rows the admin
 * screen edits, read through a short cache (server/billing/billing-config.ts). Environment variables and code
 * defaults remain only the fallback for keys with no row.
 */
export const billingConfig = pgTable("billing_config", {
  key: varchar("key", { length: 40 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").notNull(),
});
export type BillingConfigRow = typeof billingConfig.$inferSelect;

/** Every platform-admin change (packs, config, grants, deductions), with who, what and the mandatory why. */
export const adminAuditLog = pgTable("admin_audit_log", {
  id: serial("id").primaryKey(),
  adminUserId: varchar("admin_user_id").notNull(),
  action: varchar("action", { length: 40 }).notNull(),
  target: varchar("target", { length: 120 }),
  reason: varchar("reason", { length: 300 }),
  detail: jsonb("detail"),
  createdAt: timestamp("created_at").notNull(),
}, (t) => ({
  whenIdx: index("admin_audit_log_when_idx").on(t.createdAt),
}));
export type AdminAuditRow = typeof adminAuditLog.$inferSelect;
