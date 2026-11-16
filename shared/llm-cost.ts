/**
 * Estimated model cost, and which model a task uses. Pure.
 *
 * DeepSeek bills per million tokens; these are the published list prices at the
 * time of writing, kept in ONE place and overridable from the environment because
 * prices change. The figures are an ESTIMATE: cache-hit discounts are not modelled
 * (input is priced as a cache miss, an upper bound).
 */
export interface Prices {
  /** USD per million input tokens. */
  inputPerM: number;
  /** USD per million output tokens. */
  outputPerM: number;
}

export const DEFAULT_PRICES: Prices = { inputPerM: 0.27, outputPerM: 1.1 };

type Env = Record<string, string | undefined>;
const num = (v: string | undefined, fallback: number) => (v !== undefined && v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : fallback);

/** LLM_PRICE_IN / LLM_PRICE_OUT, falling back to the eval's older EVAL_PRICE_* names, then the defaults. */
export function pricesFromEnv(env: Env = process.env): Prices {
  return {
    inputPerM: num(env.LLM_PRICE_IN, num(env.EVAL_PRICE_IN, DEFAULT_PRICES.inputPerM)),
    outputPerM: num(env.LLM_PRICE_OUT, num(env.EVAL_PRICE_OUT, DEFAULT_PRICES.outputPerM)),
  };
}

export function estimateCostUsd(tokensIn: number, tokensOut: number, prices: Prices = DEFAULT_PRICES): number {
  return (tokensIn * prices.inputPerM + tokensOut * prices.outputPerM) / 1_000_000;
}

/** The same estimate in millionths of a dollar, as a whole number: what the trace table stores. Never negative, never NaN. */
export function costMicroUsd(tokensIn: number, tokensOut: number, prices: Prices = DEFAULT_PRICES): number {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  return Math.round(safe(tokensIn) * prices.inputPerM + safe(tokensOut) * prices.outputPerM);
}

/** What the sales features ask a model to do. Each can use a different model and has its own daily allowance. */
export const LLM_TASKS = ["research", "draft", "classify", "negotiate", "icp", "enrich", "signals", "angle", "brief", "team", "assist"] as const;
export type LlmTask = (typeof LLM_TASKS)[number];

const MODEL_ENV: Record<LlmTask, string> = { research: "SALES_RESEARCH_MODEL", draft: "SALES_DRAFT_MODEL", classify: "SALES_CLASSIFY_MODEL", negotiate: "SALES_NEGOTIATE_MODEL", icp: "SALES_ICP_MODEL", enrich: "SALES_ENRICH_MODEL", signals: "SALES_SIGNALS_MODEL", angle: "SALES_ANGLE_MODEL", brief: "SALES_BRIEF_MODEL", team: "SALES_TEAM_MODEL", assist: "SALES_ASSIST_MODEL" };
const LIMIT_ENV: Record<LlmTask, string> = { research: "SALES_DAILY_RESEARCH_LIMIT", draft: "SALES_DAILY_DRAFT_LIMIT", classify: "SALES_DAILY_CLASSIFY_LIMIT", negotiate: "SALES_DAILY_NEGOTIATE_LIMIT", icp: "SALES_DAILY_ICP_LIMIT", enrich: "SALES_DAILY_ENRICH_LIMIT", signals: "SALES_DAILY_SIGNALS_LIMIT", angle: "SALES_DAILY_ANGLE_LIMIT", brief: "SALES_DAILY_BRIEF_LIMIT", team: "SALES_DAILY_TEAM_LIMIT", assist: "SALES_DAILY_ASSIST_LIMIT" };
// assist: the Copilot (chat with tools, the payment chaser, protection-check wording). One chat message can make up
// to 4 model calls (its tool rounds), so 200 calls ≈ 50 messages per workspace per day.
const DEFAULT_LIMIT: Record<LlmTask, number> = { research: 20, draft: 40, classify: 200, negotiate: 20, icp: 60, enrich: 400, signals: 250, angle: 80, brief: 30, team: 60, assist: 200 };

/**
 * The task's own model (SALES_<TASK>_MODEL) if set, else DEFAULT_SALES_MODEL ("deepseek-flash", the DeepSeek Flash model, as the founder chose). Deliberately NOT the app-wide DEEPSEEK_MODEL:
 * that is often a reasoning model, which can spend a whole token budget "thinking" and return an empty reply, and these
 * tasks need strict JSON back. (Found the hard way: 2 of 8 real research runs came back empty on deepseek-flash.)
 * A model name is letters, digits and - . _ : / only.
 */
/**
 * The model router, as the founder specified it: DeepSeek Flash for the everyday work (research, classification, scoring
 * explanations, outreach, reply analysis), DeepSeek V4 Pro only for negotiation and other hard multi-step sales decisions.
 * "negotiate" is reserved for V3 (nothing calls it yet). If the provider names a model differently, set SALES_<TASK>_MODEL:
 * no code change needed.
 */
export const DEFAULT_SALES_MODEL = "deepseek-flash";
export const DEFAULT_MODEL: Record<LlmTask, string> = {
  research: DEFAULT_SALES_MODEL, draft: DEFAULT_SALES_MODEL, classify: DEFAULT_SALES_MODEL, negotiate: "deepseek-v4-pro",
  icp: DEFAULT_SALES_MODEL, enrich: DEFAULT_SALES_MODEL, signals: DEFAULT_SALES_MODEL, angle: DEFAULT_SALES_MODEL, brief: DEFAULT_SALES_MODEL, team: DEFAULT_SALES_MODEL,
  // The Copilot always passes its provider's own configured model explicitly; this is only the fallback.
  assist: DEFAULT_SALES_MODEL,
};
export function modelFor(task: LlmTask, env: Env = process.env): string {
  const v = env[MODEL_ENV[task]]?.trim();
  return v && /^[A-Za-z0-9._:/-]{1,80}$/.test(v) ? v : DEFAULT_MODEL[task];
}

/** How many times a workspace may run this task in 24 hours. A whole number of at least 1; anything else is the default. */
export function dailyLimit(task: LlmTask, env: Env = process.env): number {
  const n = Number(env[LIMIT_ENV[task]]);
  return Number.isInteger(n) && n >= 1 ? n : DEFAULT_LIMIT[task];
}

/**
 * The platform-wide model budget for one UTC day, every workspace together, in millionths of a dollar:
 * LLM_GLOBAL_DAILY_SPEND_USD (default $1.00, about two full 50-company prospect runs). On top of each workspace's
 * per-task allowance, never instead of it. A missing, zero, negative or unreadable value is the default, never "no limit".
 */
export const DEFAULT_GLOBAL_DAILY_SPEND_USD = 1;
export function globalDailySpendMicroUsd(env: Env = process.env): number {
  const n = Number(env.LLM_GLOBAL_DAILY_SPEND_USD);
  return Math.round((Number.isFinite(n) && n > 0 ? n : DEFAULT_GLOBAL_DAILY_SPEND_USD) * 1_000_000);
}

/** The start of the UTC day `at` falls in: when the platform-wide daily budgets roll over. */
export const utcDayStart = (at: number | Date): Date => { const d = new Date(at); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); };

/**
 * Two allocations under the platform-wide ceiling, each enforced on its own, so Client Radar can never use up what lead
 * research and drafting need (and the reverse):
 *   outbound  icp, enrich, signals, angle             LLM_OUTBOUND_DAILY_SPEND_USD (default $0.50)
 *   sales     every other metered task (research, draft, classify, negotiate)  LLM_SALES_DAILY_SPEND_USD (default $0.50)
 * A pool is never more than the overall ceiling (LLM_GLOBAL_DAILY_SPEND_USD, $1.00), and the ceiling is checked too.
 */
export const OUTBOUND_TASKS: readonly LlmTask[] = ["icp", "enrich", "signals", "angle"];
export type BudgetPool = "outbound" | "sales";
export const budgetPoolOf = (task: LlmTask | string): BudgetPool => ((OUTBOUND_TASKS as readonly string[]).includes(task) ? "outbound" : "sales");
export const poolTasks = (pool: BudgetPool): readonly LlmTask[] => (pool === "outbound" ? OUTBOUND_TASKS : LLM_TASKS.filter((t) => !(OUTBOUND_TASKS as readonly string[]).includes(t)));
export const DEFAULT_POOL_DAILY_SPEND_USD = 0.5;
export function poolDailySpendMicroUsd(pool: BudgetPool, env: Env = process.env): number {
  const n = Number(pool === "outbound" ? env.LLM_OUTBOUND_DAILY_SPEND_USD : env.LLM_SALES_DAILY_SPEND_USD);
  const micro = Math.round((Number.isFinite(n) && n > 0 ? n : DEFAULT_POOL_DAILY_SPEND_USD) * 1_000_000);
  return Math.min(micro, globalDailySpendMicroUsd(env));
}
