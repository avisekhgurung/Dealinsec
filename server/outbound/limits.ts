/**
 * Workspace allowances for Client Radar, all counted from the database (provider_calls, prospect_runs, llm_calls),
 * never from memory: the instance sleeps and restarts. Each is a whole number of at least 1; anything else is the default.
 *   OUTBOUND_DAILY_RUNS            discovery runs per workspace per 24 h          (default 5)
 *   OUTBOUND_DAILY_SEARCHES        search-provider calls per workspace per 24 h   (default 60)
 *   OUTBOUND_DAILY_CONTACT_LOOKUPS contact-provider lookups per workspace per 24 h (default 30)
 *   OUTBOUND_DAILY_COMPANY_LOOKUPS company-data (Apollo) lookups per workspace per 24 h (default 100)
 * Model calls have their own per-task allowances (SALES_DAILY_<TASK>_LIMIT, shared/llm-cost.ts).
 *
 * Per plan, over a rolling 30 days (shared/outbound-plans.ts says exactly what each one counts):
 * (_TRIAL mirrors _PRO; each also takes _STARTER, defaults 5 / 5 / 5 / 10 / 15 / 15 / 5; the rest are FREE / PRO / AGENCY from shared/outbound-plans.ts, the 20 Nov 2026 repricing)
 *   OUTBOUND_MONTHLY_SEARCHES_FREE / _PRO / _AGENCY   searches                         (defaults 1 / 20 / 60)
 *   OUTBOUND_MONTHLY_LISTS_FREE / _PRO / _AGENCY      bulk list sweeps                 (defaults 1 / 30 / 60)
 *   SOCIAL_MONTHLY_SCANS_FREE / _PRO / _AGENCY        Social Intent scans              (defaults 1 / 30 / 60)
 *   OUTBOUND_MAX_COMPANIES_FREE / _PRO / _AGENCY      companies one search may look for (defaults 10 / 10 / 10)
 *   OUTBOUND_MONTHLY_PROSPECTS_FREE / _PRO / _AGENCY  researched prospects              (defaults 3 / 50 / 200)
 *   OUTBOUND_MONTHLY_DRAFTS_FREE / _PRO / _AGENCY     AI first-message drafts           (defaults 3 / 50 / 200)
 *   OUTBOUND_MONTHLY_SENDS_FREE / _PRO / _AGENCY      sends through a connected mailbox or the WhatsApp Cloud API, together (defaults 3 / 50 / 200; Starter 15)
 *   WORKSPACE_MONTHLY_SPEND_USD                      model, provider and coworker-chat spend per workspace (default $2.50)
 *   WORKSPACE_MONTHLY_SPEND_USD_AGENCY               the same on Agency (default $7.50), never below the one above
 *
 * UNLIMITED_ORG_IDS (server/unlimited.ts): workspaces with none of the per-workspace limits above (the founder's own).
 *
 * Platform-wide, every workspace together, per UTC day (on top of the above, never instead of it; unlimited workspaces too):
 *   OUTBOUND_GLOBAL_DAILY_SEARCHES search-provider calls                          (default 30: about 900 a month, inside Tavily's 1,000 free credits)
 *   LLM_GLOBAL_DAILY_SPEND_USD     model spend for every sales and outbound task  (default $1.00, shared/llm-cost.ts)
 */
import { OUTBOUND_ALLOWANCE_DEFAULTS, WORKSPACE_MONTHLY_SPEND_USD_AGENCY_DEFAULT, WORKSPACE_MONTHLY_SPEND_USD_DEFAULT, type OutboundAllowance, type OutboundTier } from "@shared/outbound-plans";
import { applyAllowanceOverrides } from "@shared/billing-config";
import { billingConfig } from "../billing/config-cache";
import { isUnlimitedOrg, UNLIMITED, UNLIMITED_SPEND_MICRO_USD } from "../unlimited";

const int = (v: string | undefined, d: number) => { const n = Number(v); return Number.isInteger(n) && n >= 1 ? n : d; };
/** Per-workspace daily limits; a workspace in UNLIMITED_ORG_IDS has none (pass its id where the limit is enforced). */
export const dailyRunLimit = (orgId?: string | null) => (isUnlimitedOrg(orgId) ? UNLIMITED : int(process.env.OUTBOUND_DAILY_RUNS, 5));
export const dailySearchLimit = (orgId?: string | null) => (isUnlimitedOrg(orgId) ? UNLIMITED : int(process.env.OUTBOUND_DAILY_SEARCHES, 60));
// 5, not the old 30: the connected contact provider's whole plan is 50 lookups a month SITE-WIDE, so one
// workspace's day must stay a small share of the month (failed lookups don't count; raise it by env when the plan grows).
export const dailyContactLimit = (orgId?: string | null) => (isUnlimitedOrg(orgId) ? UNLIMITED : int(process.env.OUTBOUND_DAILY_CONTACT_LOOKUPS, 5));
export const dailyCompanyLimit = (orgId?: string | null) => (isUnlimitedOrg(orgId) ? UNLIMITED : int(process.env.OUTBOUND_DAILY_COMPANY_LOOKUPS, 100));
export const globalSearchLimit = () => int(process.env.OUTBOUND_GLOBAL_DAILY_SEARCHES, 30);
/** Local business searches (Google Places) across all workspaces per UTC day: 30 a day stays inside the 1,000 free a month. */
export const globalLocalSearchLimit = () => int(process.env.OUTBOUND_GLOBAL_DAILY_LOCAL_SEARCHES, 30);
/** Contact lookups (Hunter) across ALL workspaces per rolling 30 days. The provider's free plan is 50 a month
 *  site-wide; 45 leaves headroom for its own counting. Successful calls only — a failed lookup frees its slot. */
export const globalMonthlyContactLimit = () => int(process.env.OUTBOUND_GLOBAL_MONTHLY_CONTACT_LOOKUPS, 45);
/** "Look outside their website" searches per workspace per rolling day: they share the platform's daily web-search
 *  cap (30), so one workspace must not be able to use it up for everyone. */
export const dailyOutsideLimit = (orgId?: string | null) => (isUnlimitedOrg(orgId) ? UNLIMITED : int(process.env.OUTBOUND_DAILY_OUTSIDE_LOOKUPS, 5));


/**
 * A plan's Client Radar allowance. Precedence, highest first: the admin's override (billing_config, read from the
 * in-memory snapshot, server/billing/config-cache.ts), the plan's environment variable, the shared default. Only the
 * free, starter and pro plans carry overrides; the unlimited grant and the legacy trial tier never do.
 */
export function outboundAllowance(tier: OutboundTier): OutboundAllowance {
  const base = envAllowance(tier);
  return tier === "free" || tier === "starter" || tier === "pro" ? applyAllowanceOverrides(base, billingConfig().allowances[tier]) : base;
}

/** A plan's allowance from the shared defaults, each overridable by its environment variable (no admin override). */
export function envAllowance(tier: OutboundTier): OutboundAllowance {
  const d = OUTBOUND_ALLOWANCE_DEFAULTS[tier], up = tier.toUpperCase(), env = process.env;
  return {
    monthlySearches: int(env[`OUTBOUND_MONTHLY_SEARCHES_${up}`], d.monthlySearches),
    monthlyLists: int(env[`OUTBOUND_MONTHLY_LISTS_${up}`], d.monthlyLists),
    monthlySocialScans: int(env[`SOCIAL_MONTHLY_SCANS_${up}`], d.monthlySocialScans),
    maxCompanies: int(env[`OUTBOUND_MAX_COMPANIES_${up}`], d.maxCompanies),
    monthlyProspects: int(env[`OUTBOUND_MONTHLY_PROSPECTS_${up}`], d.monthlyProspects),
    monthlyDrafts: int(env[`OUTBOUND_MONTHLY_DRAFTS_${up}`], d.monthlyDrafts),
    monthlySends: int(env[`OUTBOUND_MONTHLY_SENDS_${up}`], d.monthlySends),
  };
}

/** The workspace spend ceiling in millionths of a dollar (WORKSPACE_MONTHLY_SPEND_USD; a missing, zero or unreadable value is the default, never "no limit").
 *  A workspace in UNLIMITED_ORG_IDS has none (the platform's daily caps still apply). */
export function workspaceMonthlySpendMicroUsd(env: Record<string, string | undefined> = process.env, orgId?: string | null, tier?: OutboundTier): number {
  if (isUnlimitedOrg(orgId, env)) return UNLIMITED_SPEND_MICRO_USD;
  const usd = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };
  const base = usd(env.WORKSPACE_MONTHLY_SPEND_USD, WORKSPACE_MONTHLY_SPEND_USD_DEFAULT);
  return Math.round((tier === "agency" ? Math.max(base, usd(env.WORKSPACE_MONTHLY_SPEND_USD_AGENCY, WORKSPACE_MONTHLY_SPEND_USD_AGENCY_DEFAULT)) : base) * 1_000_000);
}
