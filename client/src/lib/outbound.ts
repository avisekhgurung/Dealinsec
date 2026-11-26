import type { OpportunityPlan } from "@shared/prospect-intel";
import type { MailboxKind } from "@shared/site-emails";
import type { OpportunityScore } from "@shared/opportunity-score";
import type { FeedbackRecord } from "@shared/prospect-feedback";
/** Client Radar: the shapes the /api/outbound routes return, and their addresses. */
export const OUTBOUND_RUNS_URL = "/api/outbound/runs";
export const runUrl = (id: string) => `/api/outbound/runs/${id}`;
export const prospectUrl = (id: number, action = "") => `/api/outbound/prospects/${id}${action ? `/${action}` : ""}`;
export const ICP_URL = "/api/outbound/icp";
export const WORKSPACE_URL = "/api/outbound/prospects";
export const EXPORT_URL = "/api/outbound/prospects/export";
export const PREPARE_OUTREACH_URL = "/api/outbound/outreach/prepare";
export const SAMPLES_URL = "/api/outbound/samples";

export interface Icp {
  industry: string; keywords: string[]; countries: string[]; locations: string[]; employeeMin: number | null; employeeMax: number | null;
  targetMarket: string[]; roles: string[]; exclusions: string[]; quantity: number;
  /** What the person sells (fills opportunity-led searches) and who they sell to (a one-click preset). Runs stored before these existed omit them at runtime, so render with `?? []` / `?? null`. */
  services: string[]; segment: import("@shared/opportunity-queries").Segment | null;
  /** From a saved client profile (shared/acquisition-profile.ts): the buying signals it cares about, what a company must have, and which profile it was. Absent on every other search. */
  signals?: import("@shared/profile-keys").WantedSignal[]; requirements?: import("@shared/profile-keys").RequirementKey[]; profile?: { id: number; name: string };
}
export interface ParsedIcp { icp: Icp; searches: string[]; description: string; /** "saved" = built from the saved ideal client, "preset" = a one-click segment preset — both by deliberate plain rules (no model involved). */ source: "model" | "rules" | "saved" | "preset" | "profile"; /** The country was filled in from the market chosen at setup (client-side, removable). */ fromSetup?: boolean }

export interface Counters {
  searched: number; results: number; discovered: number; rejected: number; rejectedBy: Record<string, number>; verified: number; enriched: number;
  icpMatch: number; researched: number; signals: number; strongTiming?: number; decisionMakers: number; ready: number; failed: number; searchRejectedBy?: Record<string, number>; stoppedBy?: string | null;
  /** Phase 3B: the demand scan's outcome and the posts with no company site ("open the post and reply yourself"). Older runs omit both. */
  opportunityScan?: { done: boolean; posts?: number; asks?: number; error?: string };
  directAsks?: { source: string; title: string; url: string; date?: string | null }[];
}
export interface RunView {
  id: string; status: "running" | "done" | "failed" | "cancelled"; stage: string; request: string; icp: Icp; description: string; quantity: number;
  counters: Partial<Counters>; costUsd: number; errorCode: string | null; createdAt: string; finishedAt: string | null;
  queries: { q: string; provider: string; done: boolean; ok?: boolean; results?: number }[];
  /** "agent" when the search was started from Agent mode. Older servers omit it. */
  by?: "user" | "agent";
  /** "list" is a bulk sweep that stopped after checking each website — many companies, none researched. Older servers omit it. */
  mode?: "deep" | "list";
}
export interface Evidence {
  id: number; kind: "fact" | "signal" | "decision_maker" | "opportunity" | "outside"; type: string; label: string; value: string; status: string;
  source: string; url: string | null; quote: string | null; observedAt: string | null; freshness?: string; date?: string; datePrecision?: "day" | "month" | "year" | null; timing?: "strong" | "context" | "stale" | "undated" | "none"; senior?: boolean; supports?: number[]; meta?: Record<string, any>;
  confidence?: "high" | "medium" | "low"; retrievedAt?: string | null; dateSource?: string;
}
export interface ScoreComponent { key: string; label: string; max: number; points: number | null; reason: string }
export interface ProspectCard {
  id: number; runItemId?: number; name: string; domain: string; website: string; status: string; stage?: string; rejectReason: string | null; rejectLabel: string | null;
  score: { total: number; knownMax: number; unknownPoints: number; confidence: "low" | "medium" | "high"; components: ScoreComponent[]; missing: string[]; readyMissing?: string[] } | null;
  ready: boolean; fit: { verdict: string; headline: string; signals: { key: string; label: string; status: string; detail: string }[] } | null;
  classification?: "ready" | "qualified" | "not_researched" | "insufficient_evidence" | "not_a_fit"; classificationLabel?: string; timing?: "strong" | "context" | "stale" | "undated" | "none"; timingLabel?: string; blockers?: string[];
  profile: { industry: string | null; location: string | null; country: string | null; employees: string | null; serves: string | null };
  whyNow: Evidence | null; opportunity: Evidence | null; decisionMaker: Evidence | null; contactPerson?: Evidence | null; evidenceCount: number; leadId: number | null; researched: boolean;
  /** "verified": a provider-verified email; "public": a business email or confirmed contact form on their site (found, not verified). */
  contact?: "verified" | "public" | "none";
  /** Who reads the best address on their site when it is "public" (shared/site-emails.ts); null = only a contact form. Older servers omit it. */
  inbox?: MailboxKind | null;
  /** Who to contact and how (server/outbound/service.ts reachOf). Older servers omit it. */
  reach?: { person: { name: string; title: string | null } | null; email: string | null; emailKind: "person" | MailboxKind | null; phone: string | null };
  /** Observations from their home page's markup: hints, never proof of need. */
  siteSignals?: string[];
  /** Types of its confirmed, not-stale signals (checked against a saved profile's buying signals). */
  signalTypes?: string[];
  feedback?: FeedbackRecord | null;
}
export interface Angle { problem: string; opportunity: string; positioning: string; targetPerson: string | null; reason: string; evidenceIds: number[]; confidence: "low" | "medium"; plan?: OpportunityPlan | null }
export interface Brief {
  prospect: ProspectCard; facts: Evidence[]; signals: Evidence[]; people: Evidence[]; inferences: Evidence[]; opportunities: Evidence[];
  /** What other sites say about the company: unverified, shown apart. Older servers omit it. */
  outside?: Evidence[];
  sources: { provider: string; query: string; url: string; title: string }[]; angle: Angle | null; providers: { contact: boolean };
  /** Older servers omit it. */
  opportunityScore?: OpportunityScore | null;
}

export const COUNTRY_NAME: Record<string, string> = {
  US: "United States", GB: "United Kingdom", IN: "India", CA: "Canada", AU: "Australia", DE: "Germany", FR: "France", ES: "Spain", NL: "Netherlands",
  IE: "Ireland", SG: "Singapore", AE: "UAE", NZ: "New Zealand", ZA: "South Africa", PT: "Portugal", IT: "Italy", SE: "Sweden", BR: "Brazil", MX: "Mexico", JP: "Japan",
};
export const countryName = (c: string | null | undefined) => (c ? COUNTRY_NAME[c] ?? c : "");

/**
 * The date a finding's provenance line carries: the date the evidence itself states where there is one
 * ("dated"), otherwise the day the page was read ("seen"). A signal names its date in its own header, so
 * its provenance repeats nothing. `day` renders an ISO timestamp for the reader; a precision-safe `date`
 * string from the server is shown as given.
 */
export function evidenceDateLine(e: Pick<Evidence, "kind" | "date" | "observedAt" | "retrievedAt">, day: (iso: string) => string | null): string | null {
  if (e.kind === "signal") return null;
  if (e.date) return `dated ${e.date}`;
  if (e.observedAt) return `dated ${day(e.observedAt)}`;
  if (e.retrievedAt) return `seen ${day(e.retrievedAt)}`;
  return null;
}

export const RUN_STAGE_LABEL: Record<string, string> = {
  search: "Searching the web", verify: "Checking each company's website", enrich: "Reading what each company does", research: "Looking for reasons to reach out now",
  finalize: "Scoring", done: "Done",
};
export const RUN_ERROR: Record<string, string> = {
  daily_limit: "Today's allowance ran out partway; what was found so far is below.",
  global_limit: "Today's Client Radar budget (AI or search, every workspace together) ran out partway; what was found so far is below. It resets at midnight UTC.",
  workspace_budget: "This workspace's AI usage for the last 30 days reached its limit partway; what was found so far is below. It frees up as earlier usage passes 30 days.",
  search_unavailable: "Web search didn't answer, so nothing could be found. Try again later.",
  cap_unavailable: "The AI or search budget couldn't be checked, so the search stopped safely.",
  cancelled: "You stopped this search.",
  stuck: "This search stopped responding and was ended.",
  error: "This search kept hitting an error and was ended. What was found so far is below.",
  too_long: "This search ran too long and was ended. What was found so far is below.",
};
