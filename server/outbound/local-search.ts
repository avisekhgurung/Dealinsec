/**
 * Local business discovery (shared/local-discovery.ts says what may be kept, and why):
 *
 *   localSearch          one Places Text Search; the listings are returned to the person and NOT stored. It uses one of
 *                        the plan's searches (one credit = one search), recorded as a finished run so the allowance and
 *                        the history count it; a search the provider failed is not charged.
 *   researchLocalSites   the person picks listings that give a website; DealInSec researches those websites itself (the
 *                        normal pipeline, seeded): names, facts and evidence come from the sites, and only the place ID
 *                        is kept, as provenance. Uses the researched-prospects allowance and the spend ceiling.
 *   saveLocalLead        a listing without a website becomes a lead the person names: the lead keeps a Google Maps link
 *                        built from the place ID, never the listing's name, address or phone. A phone number the PERSON
 *                        types (reading it off the listing in front of them) is their own entry, like the name, and is
 *                        kept as the lead's phone so the message page can open WhatsApp with it. DealInSec itself never
 *                        copies the listing's number: that is Google's content and its terms forbid storing it.
 *
 * Places content is never sent to an AI model.
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { filterByWebsite, isPlaceId, localQuery, localSearchSchema, mapsUrlFor, splitKnownSites, type LocalResult } from "@shared/local-discovery";
import { OUTBOUND_WINDOW_DAYS, TIER_LABEL, type OutboundTier, upgradeHint } from "@shared/outbound-plans";
import { icpSchema, type Icp } from "@shared/icp";
import { siteHost } from "@shared/research";
import { normalPhone } from "@shared/channels";
import { dialCodeForCountry } from "@shared/region";
import { DiscoveryError } from "../discovery/types";
import { localBusinessProvider, type LocalBusinessProvider } from "../discovery/google-places";
import { addClaim, createLead, fail, writeGate, type Result, type Who } from "../services/leads";
import { leadsStore } from "../leads/store";
import { dailyRunLimit, globalLocalSearchLimit, outboundAllowance } from "./limits";
import { workspaceCeilingMicroUsd } from "../billing/spend-ceiling";
import { billingConfig } from "../billing/config-cache";
import { utcDayStart } from "@shared/llm-cost";
import { outboundTier } from "./plan";
import { builtinReader, costMicroUsd } from "./providers";
import { comparePeers, isOwnWebsite, PEER_MIN_SITES, type PeerComparison, type PeerSummary } from "@shared/peer-gaps";
import type { SiteMarkupView } from "@shared/site-signals";
import { newRunId } from "./pipeline";
import { outboundRunner } from "./runner";
import { outboundStore, prospectsTablesReady, RunLimitReached, type OutboundStore } from "./store";

const DAY = 86_400_000;

export interface LocalDeps {
  store: OutboundStore;
  provider: LocalBusinessProvider | null;
  leads: Pick<typeof leadsStore, "findByDomain" | "leadIdsByEvidenceUrls">;
  tier: (user: Who) => Promise<OutboundTier>;
  now: () => Date;
  kick: () => void;
}
const defaults = (): LocalDeps => ({
  store: outboundStore, provider: localBusinessProvider(), leads: leadsStore, tier: outboundTier,
  now: () => new Date(), kick: () => outboundRunner.kick(),
});

const NOT_SETUP = () => fail(503, "PROSPECTS_NOT_SETUP", "Client Radar isn't set up on this server yet.");
const LOCAL_NOT_SETUP = () => fail(503, "LOCAL_NOT_SETUP", "Local business search isn't switched on yet. Search for companies online meanwhile.");
async function ready(): Promise<boolean> { try { return await prospectsTablesReady(); } catch { return false; } }

/** Whether local business search can run on this server (a source is configured). */
export const localSearchReady = (d: Partial<LocalDeps> = {}) => !!({ ...defaults(), ...d }).provider;

function limitFail(tier: OutboundTier, monthly: number, i: number) {
  if (i === 0) return tier === "free"
    ? fail(402, "NO_CREDITS", `You've used the free plan's ${monthly} Client Radar searches for this 30-day period. Upgrade for more, or buy extra searches.`, { feature: "outbound", topUp: "search" })
    : fail(429, "monthly_limit", `You've used the ${monthly} Client Radar searches included in ${TIER_LABEL[tier]} for this 30-day period. More become available as earlier searches pass 30 days, or you can buy extra searches.${upgradeHint(tier)}`, { topUp: "search" });
  if (i === 1) return fail(429, "daily_limit", `You've started today's ${dailyRunLimit()} prospect searches. Try again tomorrow.`);
  return tier === "free"
    ? fail(402, "NO_CREDITS", "You've used the free plan's researched prospects for this 30-day period. Upgrade for more.", { feature: "outbound" })
    : fail(429, "monthly_limit", `You've used the researched prospects included in ${TIER_LABEL[tier]} for this 30-day period.${upgradeHint(tier)}`);
}

const icpFor = (i: { category: string; city: string; country: string; quantity: number }): Icp =>
  icpSchema.parse({ industry: i.category, countries: [i.country], locations: [i.city], quantity: i.quantity });

/* ── search ─────────────────────────────────────────────────────────────── */

export async function localSearch(user: Who, raw: unknown, d: Partial<LocalDeps> = {}): Promise<Result<{ runId: string; results: LocalResult[]; source: { name: string; attribution: string } }>> {
  const deps = { ...defaults(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const parsed = localSearchSchema.safeParse(raw ?? {});
  if (!parsed.success) return fail(400, "invalid", parsed.error.issues[0]?.message ?? "That search isn't valid.");
  const input = parsed.data;
  if (!deps.provider) return LOCAL_NOT_SETUP();
  const orgId = user.organizationId!, now = deps.now();
  const tier = await deps.tier(user);
  const allowance = outboundAllowance(tier);
  const since = new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY);
  const cost = costMicroUsd(deps.provider.name);
  const max = Math.min(input.max, allowance.maxCompanies * 2, 20);
  const query = localQuery(input);
  // One credit for one search, reserved first (under the run-start lock, like any search); refunded below if it fails.
  let runId: string;
  try {
    const run = await deps.store.createRun({
      id: newRunId(), orgId, userId: user.id, by: "user", request: `${input.category} in ${input.city}`.slice(0, 500), icp: icpFor({ ...input, quantity: max }), quantity: max,
      idemKey: `local_${randomUUID()}`, now, queries: [{ q: query, provider: deps.provider.name, done: true, ok: true }],
      limits: [{ since, max: allowance.monthlySearches, credit: { cost: billingConfig().creditCost.search } }, { since: new Date(now.getTime() - DAY), max: dailyRunLimit(orgId) }],
      finished: { counters: { searched: 1, results: 0, mode: "local" } },
    });
    runId = run.id;
  } catch (e) {
    if (e instanceof RunLimitReached) return limitFail(tier, allowance.monthlySearches, e.index);
    throw e;
  }
  // Not charged when the search doesn't happen: the run's credit is handed back.
  const refund = (code: string) => deps.store.settleFinishedRun(orgId, runId, { searched: 0, results: 0, mode: "local" }, code).catch(() => {});
  // The provider call itself is reserved under the platform's daily cap and this workspace's 30-day spend ceiling, in one
  // transaction (the same ledger and locks as web searches), then completed with what happened.
  let reservation: number | null | "workspace" | "org";
  try {
    reservation = await deps.store.reserveSearch({ orgId, runId, provider: deps.provider.name, operation: "local_search", costMicroUsd: cost, limit: globalLocalSearchLimit(), since: utcDayStart(now), now, workspace: { since, maxMicroUsd: await workspaceCeilingMicroUsd(orgId, process.env, now) } });
  } catch { reservation = null; }
  if (reservation === "org") reservation = null; // no per-org cap is passed here, so this cannot happen
  if (reservation === "workspace") {
    await refund("workspace_budget");
    return fail(429, "workspace_budget", "This workspace's AI usage for the last 30 days has reached its limit. It frees up as earlier usage passes 30 days.");
  }
  if (reservation === null) {
    await refund("global_limit");
    return fail(429, "local_busy", "Local business search has reached today's limit across DealInSec. Nothing was used from your allowance; try again tomorrow, or search for companies online.");
  }
  const t0 = Date.now();
  let listings: Awaited<ReturnType<LocalBusinessProvider["searchText"]>>;
  try {
    listings = await deps.provider.searchText(query, { regionCode: input.country, pageSize: 20 });
    await deps.store.settleProviderCall(reservation, { ok: true, errorCode: null, latencyMs: Date.now() - t0, costMicroUsd: cost }).catch(() => {});
  } catch (e) {
    const code = e instanceof DiscoveryError ? e.code : "error";
    // A refused key isn't billed; anything else may have been.
    await deps.store.settleProviderCall(reservation, { ok: false, errorCode: code, latencyMs: Date.now() - t0, costMicroUsd: code === "auth" ? 0 : cost }).catch(() => {});
    await refund("search_unavailable");
    // A refused key never fixes itself, so "try again in a moment" would be a false promise; say it is down on our side.
    if (code === "auth") return fail(503, "local_unavailable", "Local business search isn't working on DealInSec right now, and trying again won't help until we fix it. Nothing was used from your allowance. Search for companies online meanwhile.");
    return fail(502, "local_unavailable", "The local business search didn't answer. Nothing was used from your allowance; try again in a moment.");
  }
  const shown = filterByWebsite(listings, input.website).slice(0, max);
  // Already in this workspace: by the website's domain (prospects, leads) or by the place ID (prospects researched from a
  // listing, leads saved from one). Read-only lookups; nothing about the listings is written.
  const domains = Array.from(new Set(shown.map((r) => r.domain).filter((x): x is string => !!x)));
  const [byDomain, byPlace, byLink] = await Promise.all([
    deps.store.prospectsByDomains(orgId, domains),
    deps.store.prospectsByPlaceIds(orgId, shown.map((r) => r.placeId)),
    deps.leads.leadIdsByEvidenceUrls(orgId, shown.map((r) => mapsUrlFor(r.placeId))),
  ]);
  const leadByDomain = new Map<string, number>();
  for (const dm of domains) { const l = await deps.leads.findByDomain(orgId, dm); if (l) leadByDomain.set(dm, l.id); }
  const results: LocalResult[] = shown.map((r) => {
    const p = byPlace.find((x) => x.placeId === r.placeId) ?? (r.domain ? byDomain.find((x) => x.domain === r.domain) : undefined);
    const leadId = p?.leadId ?? byLink.find((x) => x.url === mapsUrlFor(r.placeId))?.leadId ?? (r.domain ? leadByDomain.get(r.domain) : undefined);
    return { ...r, existing: p || leadId ? { ...(p ? { prospectId: p.id } : {}), ...(leadId ? { leadId } : {}) } : null };
  });
  await deps.store.settleFinishedRun(orgId, runId, { searched: 1, results: results.length, mode: "local" }, null).catch(() => {});
  return { ok: true, runId, results, source: { name: deps.provider.name, attribution: "Google Maps" } };
}

/* ── compare the websites of one search (competitor gaps) ───────────────── */

const compareSchema = z.object({
  runId: z.string().trim().min(1).max(80),
  places: z.array(z.object({ placeId: z.string().refine(isPlaceId, "not a place ID"), website: z.string().trim().max(300) })).min(1).max(20),
});
/** A comparison belongs to a search just made: this long after it, the listings on screen are stale. */
const COMPARE_WINDOW_MS = 2 * 60 * 60_000;
/** One search's websites may be compared this many times (a reload, a retry), not used as a page fetcher. */
const COMPARE_MAX = 2;
/** Home pages read at the same time. */
const COMPARE_CONCURRENCY = 8;

/** A home page's markup through the same reader every prospect is checked with (or null when it can't be read). */
async function readMarkup(url: string): Promise<SiteMarkupView | null> {
  try { const r = await builtinReader.read(url); return r.ok && r.site ? r.site : null; } catch { return null; }
}

/**
 * Reads the home pages of the listings the person was just shown and says, for each, what most of the others show and
 * it doesn't (shared/peer-gaps.ts). Free: page reads only, no provider call and no model, so it uses no credit; bounded
 * to a search this workspace made in the last two hours, twice at most. Stores only the counts per feature on that
 * search's run, so a business researched from it later can carry its comparison; never a listing.
 */
export async function compareLocalSites(user: Who, raw: unknown, d: Partial<LocalDeps> & { read?: (url: string) => Promise<SiteMarkupView | null> } = {}): Promise<Result<{ comparison: PeerComparison & { search: string } }>> {
  const deps = { ...defaults(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const parsed = compareSchema.safeParse(raw ?? {});
  if (!parsed.success) return fail(400, "invalid", "Nothing to compare.");
  const orgId = user.organizationId!, now = deps.now();
  const run = await deps.store.getRun(orgId, parsed.data.runId);
  const counters = (run?.counters ?? {}) as Record<string, unknown>;
  if (!run || counters.mode !== "local" || now.getTime() - new Date(run.createdAt).getTime() > COMPARE_WINDOW_MS) {
    return fail(404, "not_found", "That search has expired. Search again to compare the websites.");
  }
  const compared = Number(counters.compared ?? 0);
  if (compared >= COMPARE_MAX) return fail(429, "compare_limit", "These websites were already compared. Search again for a fresh comparison.");
  // Only real web addresses, one read per site.
  const sites: { placeId: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const p of parsed.data.places) {
    try {
      const u = new URL(p.website);
      if ((u.protocol === "http:" || u.protocol === "https:") && isOwnWebsite(u.hostname) && !seen.has(siteHost(u.hostname))) {
        seen.add(siteHost(u.hostname));
        // The address the listing gives, without its tracking tags: a site built at a path (name.wixsite.com/clinic) is
        // read where it lives. The reader upgrades to HTTPS itself (a plain-HTTP site reads as unreachable).
        sites.push({ placeId: p.placeId, url: `https://${u.host}${u.pathname}` });
      }
    } catch { /* not a web address: left out */ }
  }
  const read = d.read ?? readMarkup;
  const marks: { id: string; markup: SiteMarkupView | null }[] = [];
  for (let i = 0; i < sites.length; i += COMPARE_CONCURRENCY) {
    const batch = sites.slice(i, i + COMPARE_CONCURRENCY);
    marks.push(...(await Promise.all(batch.map(async (s) => ({ id: s.placeId, markup: await read(s.url) })))));
  }
  const comparison = comparePeers(marks, now);
  const search = run.request;
  // Counts only, on the search's own run: what a business researched from this search will be compared against.
  const peers: PeerSummary = { search, at: now.toISOString(), readable: comparison.readable, features: comparison.features };
  await deps.store.settleFinishedRun(orgId, run.id, { ...counters, compared: compared + 1, ...(comparison.readable >= PEER_MIN_SITES ? { peers } : {}) } as any, run.errorCode ?? null).catch(() => {});
  return { ok: true, comparison: { ...comparison, search } };
}

/* ── research the websites the person picked ─────────────────────────────── */

const researchSchema = z.object({
  category: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  places: z.array(z.object({ placeId: z.string().refine(isPlaceId, "not a place ID"), website: z.string().trim().max(300) })).min(1).max(20),
  /** The search these listings came from, when its websites were compared: the comparison follows each business. */
  compareRunId: z.string().trim().min(1).max(80).optional(),
});

export async function researchLocalSites(user: Who, raw: unknown, d: Partial<LocalDeps> = {}): Promise<Result<{ runId: string; queued: number; skipped: number; alreadyKnown: number }>> {
  const deps = { ...defaults(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await ready())) return NOT_SETUP();
  const parsed = researchSchema.safeParse(raw ?? {});
  if (!parsed.success) return fail(400, "invalid", "Pick at least one listing with a website.");
  const orgId = user.organizationId!, now = deps.now();
  // Only real web addresses, one per site.
  const seen = new Set<string>();
  const sites: { placeId: string; domain: string }[] = [];
  for (const p of parsed.data.places) {
    let domain = "";
    try { const u = new URL(p.website); if (u.protocol === "http:" || u.protocol === "https:") domain = siteHost(u.hostname); } catch { domain = ""; }
    if (domain && domain.includes(".") && !seen.has(domain)) { seen.add(domain); sites.push({ placeId: p.placeId, domain }); }
  }
  if (!sites.length) return fail(400, "invalid", "None of those listings gives a website to research.");
  // Already researched or already a lead (by website or by listing): never researched again, so nothing is used twice.
  const [byDomain, byPlace, byLink] = await Promise.all([
    deps.store.prospectsByDomains(orgId, sites.map((x) => x.domain)),
    deps.store.prospectsByPlaceIds(orgId, sites.map((x) => x.placeId)),
    deps.leads.leadIdsByEvidenceUrls(orgId, sites.map((x) => mapsUrlFor(x.placeId))),
  ]);
  const leadDomains: string[] = [];
  for (const x of sites) if (await deps.leads.findByDomain(orgId, x.domain)) leadDomains.push(x.domain);
  const linked = new Set(byLink.map((l) => l.url));
  const { fresh, known } = splitKnownSites(sites, {
    prospectDomains: byDomain.map((p) => p.domain), prospectPlaceIds: byPlace.map((p) => p.placeId),
    leadDomains, leadPlaceIds: sites.filter((x) => linked.has(mapsUrlFor(x.placeId))).map((x) => x.placeId),
  });
  if (!fresh.length) return fail(409, "already_researched", "Those businesses are already researched or in your leads, so nothing was used. Open them from the listing.");
  const tier = await deps.tier(user);
  const allowance = outboundAllowance(tier);
  const picked = fresh.slice(0, allowance.maxCompanies);
  const since = new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY);
  let run;
  try {
    // No web search is made (the local search already used its credit): this run uses the researched-prospects allowance,
    // under the run-start lock; held from the runner until its companies are attached.
    run = await deps.store.createRun({
      id: newRunId(), orgId, userId: user.id, by: "user", request: `Websites of ${parsed.data.category} in ${parsed.data.city}`.slice(0, 500),
      icp: icpFor({ ...parsed.data, quantity: picked.length }), quantity: picked.length, idemKey: `local_sites_${randomUUID()}`, queries: [], now,
      limits: [{ since: new Date(now.getTime() - DAY), max: dailyRunLimit(orgId) }], prospects: { since, max: allowance.monthlyProspects },
      holdUntil: new Date(now.getTime() + 5 * 60_000),
    });
  } catch (e) {
    if (e instanceof RunLimitReached) return limitFail(tier, allowance.monthlySearches, e.index === 0 ? 1 : 2);
    throw e;
  }
  const seeds = picked.slice(0, run.quantity); // trimmed to what's left of the allowance
  for (const s of seeds) {
    const p = await deps.store.upsertProspect(orgId, {
      domain: s.domain, name: s.domain, website: `https://${s.domain}/`,
      // peerRunId: only a pointer to this workspace's own search; the website check reads its counts (org-scoped) or ignores it.
      sources: [{ provider: "google_places", query: "", url: mapsUrlFor(s.placeId), title: "", at: now.toISOString(), placeId: s.placeId, ...(parsed.data.compareRunId ? { peerRunId: parsed.data.compareRunId } : {}) }],
    }, now);
    await deps.store.addRunItem({ runId: run.id, orgId, prospectId: p.id, stage: "found", now });
  }
  await deps.store.setLease(run.id, run.attempts, null);
  deps.kick();
  return { ok: true, runId: run.id, queued: seeds.length, skipped: fresh.length - seeds.length, alreadyKnown: known.length };
}

/* ── save a listing without a website as a lead ──────────────────────────── */

const leadSchema = z.object({
  placeId: z.string().refine(isPlaceId, "not a place ID"),
  /** Typed by the person: the listing's own name is not copied. */
  companyName: z.string().trim().min(2, "Type the business name as you'll call them.").max(120),
  location: z.string().trim().max(80).optional(),
  /** Typed by the person, optional. `country` (the search's, ISO-2) only supplies the dial code for a local number. */
  phone: z.string().trim().max(32).optional(),
  country: z.string().trim().length(2).optional(),
});

/** The words kept beside a phone the person typed: where they read it, and that it was they who entered it. */
export const TYPED_PHONE_NOTE = "Phone number typed by you from the Google Maps listing";

export async function saveLocalLead(user: Who, raw: unknown, d: Partial<LocalDeps> = {}): Promise<Result<{ leadId: number; existing: boolean }>> {
  const deps = { ...defaults(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  const parsed = leadSchema.safeParse(raw ?? {});
  if (!parsed.success) return fail(400, "invalid", parsed.error.issues[0]?.message ?? "That isn't valid.");
  const orgId = user.organizationId!;
  const link = mapsUrlFor(parsed.data.placeId);
  // Checked before anything is created: a number that can't be dialled is said now, not found out on the message page.
  const typed = parsed.data.phone ? parsed.data.phone : null;
  const phone = typed ? normalPhone(typed, dialCodeForCountry(parsed.data.country).replace(/^\+/, "") || undefined) : null;
  if (typed && !phone) return fail(400, "invalid_phone", "That phone number doesn't look complete. Type it with the country code, like +91 98765 43210, or leave it empty.");
  const known = await deps.leads.leadIdsByEvidenceUrls(orgId, [link]);
  if (known.length) return { ok: true, leadId: known[0].leadId, existing: true };
  const created = await createLead(user, { companyName: parsed.data.companyName, ...(parsed.data.location ? { location: parsed.data.location } : {}) }, { source: "outbound" });
  if (!created.ok) return created.code === "duplicate" && typeof created.existingId === "number" ? { ok: true, leadId: created.existingId, existing: true } : created;
  await addClaim(user, created.lead.id, { field: "listing", value: "Google Maps listing: open it for the business's current details", status: "unknown", evidenceUrl: link });
  // The person's own entry, with where they read it. The lead is saved even if this one line can't be.
  if (phone) await addClaim(user, created.lead.id, { field: "business_phone", value: phone, status: "confirmed", evidenceUrl: link, evidenceSnippet: TYPED_PHONE_NOTE }).catch(() => undefined);
  return { ok: true, leadId: created.lead.id, existing: false };
}
