/**
 * One contact-provider lookup for a company (Hunter): the named people at its domain with the provider's own email
 * status. Shared by the "Find contacts" click (service.ts findContacts) and the automatic lookup after research.
 *
 * Every lookup sits inside the same caps, reserved atomically before the provider is called: the provider's real
 * quota (site-wide, 30 days), this workspace's daily share and its spend ceiling. A failed call frees its slot.
 *
 * AUTOMATIC lookups are OFF unless OUTBOUND_AUTO_CONTACTS=true. With the free Hunter plan (50 a month for the whole
 * site) they would use the month up in a few searches; the switch is for the day the plan is upgraded. Even then a
 * company is looked up automatically only when it fits the search, isn't set aside, and its own site didn't already
 * give a named person's email.
 */
import { roleRank, type Icp } from "@shared/icp";
import { OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { usableEmailStatus } from "@shared/site-emails";
import type { ProspectFindingRow, ProspectRow } from "@shared/schema";
import { DiscoveryError } from "../discovery/types";
import { workspaceCeilingMicroUsd } from "../billing/spend-ceiling";
import { dailyContactLimit, globalMonthlyContactLimit } from "./limits";
import { costMicroUsd } from "./providers";
import { scoreProspect, type PipelineDeps } from "./pipeline";

const DAY = 86_400_000;

export type LookupOutcome =
  | { ok: true; found: number }
  | { ok: false; code: "global_limit" | "daily_limit" | "workspace_budget" | "cap_unavailable" | "provider_quota" | "provider_key_refused" | "provider_unavailable" | "not_setup" };

export async function lookupContacts(deps: PipelineDeps, o: { orgId: string; prospect: ProspectRow; runId: string | null; icp: Icp | null; now: Date }): Promise<LookupOutcome> {
  if (!deps.contact) return { ok: false, code: "not_setup" };
  const { orgId, prospect: p, now } = o;
  let reservation: number | null | "workspace" | "org";
  try {
    reservation = await deps.store.reserveSearch({
      orgId, runId: o.runId, provider: deps.contact.name, operation: "contact", costMicroUsd: costMicroUsd(deps.contact.name),
      limit: globalMonthlyContactLimit(), since: new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY), now, countFailures: false,
      org: { limit: dailyContactLimit(orgId), since: new Date(now.getTime() - DAY) },
      workspace: { since: new Date(now.getTime() - OUTBOUND_WINDOW_DAYS * DAY), maxMicroUsd: await workspaceCeilingMicroUsd(orgId, process.env, now) },
    });
  } catch { return { ok: false, code: "cap_unavailable" }; }
  if (reservation === null) return { ok: false, code: "global_limit" };
  if (reservation === "org") return { ok: false, code: "daily_limit" };
  if (reservation === "workspace") return { ok: false, code: "workspace_budget" };
  let people;
  const t0 = Date.now();
  try {
    people = await deps.contact.findPeople(p.domain, { limit: 10 });
    await deps.store.settleProviderCall(reservation, { ok: true, errorCode: null, latencyMs: Date.now() - t0, costMicroUsd: costMicroUsd(deps.contact.name) });
  } catch (e) {
    // The provider doesn't charge an errored request, so neither the ceiling nor any cap keeps it.
    const code = e instanceof DiscoveryError ? e.code : "error";
    await deps.store.settleProviderCall(reservation, { ok: false, errorCode: code, latencyMs: Date.now() - t0, costMicroUsd: 0 }).catch(() => {});
    return { ok: false, code: code === "rate_limited" ? "provider_quota" : code === "auth" ? "provider_key_refused" : "provider_unavailable" };
  }
  const icp = o.icp ?? ({ roles: [] as string[] } as unknown as Icp);
  // A provider's person is a third party's record: stored as INFERRED, with the provider's own email status, never upgraded.
  const findings = people.map((c) => ({
    kind: "decision_maker", type: c.title.slice(0, 40), value: `${c.name}, ${c.title}`.slice(0, 400), status: "inferred", sourceUrl: null, sourceType: "provider", quote: null, confidence: c.confidence >= 80 ? "medium" : "low",
    meta: { name: c.name, title: c.title, rank: roleRank(icp, c.title), email: c.email, emailStatus: c.emailStatus, providerConfidence: c.confidence, provider: c.source },
  }));
  await deps.store.saveStep({ orgId, prospectId: p.id, batch: "contact", findings, now });
  // Only a real run's ICP may re-judge the fit; the roles-only stub above exists just to rank titles.
  await scoreProspect(orgId, p.id, deps, o.icp);
  return { ok: true, found: findings.length };
}

/** Whether automatic lookups after research are switched on (OUTBOUND_AUTO_CONTACTS=true). */
export const autoContactsOn = (env: NodeJS.ProcessEnv = process.env): boolean => /^(1|true|yes|on)$/i.test(String(env.OUTBOUND_AUTO_CONTACTS ?? "").trim());

/**
 * Whether a researched company is worth an automatic lookup: it fits the search, isn't set aside, wasn't looked up in
 * the last 30 days, and nobody named on its site already has a usable email.
 */
export function wantsAutoLookup(p: Pick<ProspectRow, "status" | "fit">, fs: Pick<ProspectFindingRow, "kind" | "batch" | "meta" | "retrievedAt">[], now: Date): boolean {
  if (p.status === "rejected") return false;
  const verdict = (p.fit as { verdict?: string } | null)?.verdict;
  if (verdict !== "strong" && verdict !== "partial") return false;
  if (fs.some((f) => f.batch === "contact" && f.retrievedAt && now.getTime() - new Date(f.retrievedAt).getTime() < 30 * DAY)) return false;
  return !fs.some((f) => f.kind === "decision_maker" && typeof (f.meta as Record<string, unknown> | null)?.email === "string" && usableEmailStatus((f.meta as Record<string, unknown>).emailStatus));
}

/**
 * After research: one automatic lookup when switched on and worth it. Never throws and never stops a run: a cap reached
 * or a provider failure just means this company keeps what its own site gave.
 */
export async function autoLookupAfterResearch(deps: PipelineDeps, o: { orgId: string; prospectId: number; runId: string; icp: Icp; now: Date }, env: NodeJS.ProcessEnv = process.env): Promise<LookupOutcome | null> {
  if (!autoContactsOn(env) || !deps.contact) return null;
  try {
    const p = await deps.store.getProspect(o.orgId, o.prospectId);
    if (!p || !wantsAutoLookup(p, await deps.store.findings(o.orgId, o.prospectId), o.now)) return null;
    return await lookupContacts(deps, { orgId: o.orgId, prospect: p, runId: o.runId, icp: o.icp, now: o.now });
  } catch { return null; }
}
