/**
 * The first run (/start), right after onboarding: say what you sell, who you want and where, pick one of three
 * ready-made searches, watch it run, and see your first researched leads with a grade and a way to write to them —
 * before anything else is asked of you. Pure rules here; the page is client/src/pages/start.tsx.
 */
import { gradeOf, type Grade } from "./prospect-grade";

export interface FirstRunAnswers { service: string; clients: string; where: string }

export const FIRST_RUN_EXAMPLES: FirstRunAnswers[] = [
  { service: "Websites", clients: "Dental clinics", where: "Siliguri" },
  { service: "SEO", clients: "Local businesses", where: "Pune" },
  { service: "Social media marketing", clients: "Restaurants and cafes", where: "Bangalore" },
  { service: "Bookkeeping and GST filing", clients: "Small businesses", where: "Delhi" },
];

const clean = (s: string, max = 80) => s.replace(/\s+/g, " ").trim().slice(0, max);
/** "Dental clinics" reads "dental clinics" mid-sentence; an acronym or code ("SEO", "D2C", "SaaS") stays as typed. */
const lower = (s: string) => (/^[A-Z][A-Z0-9]+\b|^[A-Z][a-z]*[A-Z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

export function answersComplete(a: FirstRunAnswers): boolean {
  return clean(a.service).length >= 2 && clean(a.clients).length >= 2 && clean(a.where).length >= 2;
}

/** Three first searches from the answers, in plain words: the need, a reason to buy now, and a website gap. */
export function firstSearches(a: FirstRunAnswers): { key: string; title: string; request: string }[] {
  const service = lower(clean(a.service)), clients = lower(clean(a.clients)), where = clean(a.where);
  return [
    { key: "need", title: "Companies that may need you", request: `${clients} in ${where} that may need ${service}` },
    { key: "growing", title: "Growing right now", request: `${clients} in ${where} that are hiring, expanding or launching something new, and may need ${service}` },
    { key: "gap", title: "A gap on their website", request: `${clients} in ${where} with an outdated website or no online booking, that may need ${service}` },
  ];
}

/** The ideal client the answers describe, in the shape PUT /api/ideal-client takes, merged over what is already saved. */
export function idealClientFrom(a: FirstRunAnswers, saved?: { about?: string | null; services?: string[]; targetIndustries?: string[]; targetLocations?: string[]; exclusions?: string[] } | null) {
  const add = (list: string[] | undefined, v: string) => {
    const x = clean(v, 120);
    const l = list ?? [];
    return l.some((y) => y.toLowerCase() === x.toLowerCase()) ? l : [x, ...l].slice(0, 10);
  };
  return {
    about: saved?.about?.trim() || `I offer ${lower(clean(a.service))} to ${lower(clean(a.clients))}.`,
    services: add(saved?.services, a.service),
    targetIndustries: add(saved?.targetIndustries, a.clients),
    targetLocations: add(saved?.targetLocations, a.where),
    exclusions: saved?.exclusions ?? [],
  };
}

/** What the person sees while a search runs: five plain steps, each done once the run has passed it. */
export const FIRST_RUN_PROGRESS = [
  { stage: "search", label: "Searching for businesses" },
  { stage: "verify", label: "Reading their websites" },
  { stage: "enrich", label: "Checking they fit what you want" },
  { stage: "research", label: "Finding reasons to reach out and public contacts" },
  { stage: "finalize", label: "Scoring each one" },
] as const;
const ORDER = ["search", "verify", "enrich", "research", "finalize", "done"];

export function progressState(stage: string, status: string): ("done" | "current" | "todo")[] {
  const finished = status !== "running";
  const at = ORDER.indexOf(stage);
  return FIRST_RUN_PROGRESS.map((p, i) => (finished || at > i ? "done" : at === i ? "current" : "todo"));
}

/** The grade of a Client Radar card (the same rule as the prospect table, from the card's own fields). */
export function cardGrade(c: { status: string; fit: { verdict: string } | null; classification?: string; contact?: string }): { grade: Grade; reason: string } {
  const v = c.fit?.verdict;
  const icpFit = v === "strong" ? "match" : v === "partial" ? "partial" : v === "weak" || v === "excluded" ? "not_qualified" : "unknown";
  const readiness = c.status === "rejected" ? "rejected" : c.classification === "ready" ? "ready" : c.classification === "qualified" ? "qualified" : c.classification === "not_a_fit" ? "not_a_fit" : "needs_evidence";
  return gradeOf({ icpFit, readiness, reachable: !!c.contact && c.contact !== "none" });
}

const RANK: Record<Grade, number> = { A: 3, B: 2, C: 1, X: 0 };
/** Best first: grade, then score. Set-aside companies are left out. */
export function bestFirst<T extends { status: string; fit: { verdict: string } | null; classification?: string; contact?: string; score: { total: number } | null }>(cards: T[]): T[] {
  return cards.filter((c) => c.status !== "rejected" && cardGrade(c).grade !== "X")
    .sort((a, b) => RANK[cardGrade(b).grade] - RANK[cardGrade(a).grade] || (b.score?.total ?? -1) - (a.score?.total ?? -1));
}
