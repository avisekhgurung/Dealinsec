/**
 * Sample packs (shared/sample-pack.ts): up to five researched prospects frozen into a public page a person attaches to
 * a message. The owner side is authenticated and org-scoped like the rest of Client Radar; the page is public,
 * looked up ONLY by an opaque 192-bit token, and shows ONLY the frozen redacted snapshot — never a live row.
 *
 *   POST /api/outbound/samples              { prospectIds: number[1..5], title?, forWhom? } → the link and a ready message
 *   GET  /api/outbound/samples              this workspace's recent sample links, with how often each was opened
 *   POST /api/outbound/samples/:id/revoke   stop a link (the page then says it is no longer shared)
 *   GET  /sample/:token                     the public page (server-rendered, noindex)
 *
 * Storage: prospect_samples, created by script/migrate-sample-packs.ts. Until it runs, creating answers "not set up
 * yet" (503), listing answers an empty list, and nothing else changes.
 */
import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { tablesReadyCheck } from "../leads/ready";
import { fail, readGate, writeGate, type Result, type Who } from "../services/leads";
import { outboundStore, prospectsTablesReady, type OutboundStore } from "./store";
import { linkGuard, publicBase } from "../sales/unsubscribe";
import { renderSamplePage, renderSampleGone } from "./sample-page";
import {
  SAMPLE_FOR_MAX, SAMPLE_MAX, SAMPLE_PATH, SAMPLE_TITLE_MAX, SAMPLE_TOKEN_SHAPE, buildSampleSnapshot, sampleMessage, type SampleSnapshot,
} from "@shared/sample-pack";

/** New links a workspace may make in a day: plenty for real outreach, a ceiling on a script. */
export const SAMPLES_PER_DAY = 40;

const samplesReady = tablesReadyCheck(["prospect_samples"]);
const NOT_SETUP = () => fail(503, "SAMPLES_NOT_SETUP", "Sharing samples isn't set up on this server yet.");
const newToken = () => crypto.randomBytes(24).toString("base64url");

export interface SampleRow { id: number; organizationId: string; token: string; snapshot: SampleSnapshot; prospectIds: number[]; createdBy: string; createdAt: Date; revokedAt: Date | null; viewCount: number; lastViewedAt: Date | null }

export interface SampleStore {
  ready(): Promise<boolean>;
  createdSince(orgId: string, since: Date): Promise<number>;
  insert(row: Omit<SampleRow, "id" | "revokedAt" | "viewCount" | "lastViewedAt">): Promise<SampleRow>;
  recent(orgId: string, limit: number): Promise<SampleRow[]>;
  revoke(orgId: string, id: number, now: Date): Promise<SampleRow | null>;
  byToken(token: string): Promise<SampleRow | null>;
  viewed(id: number, now: Date): Promise<void>;
}

const rowOf = (r: Record<string, any>): SampleRow => ({
  id: Number(r.id), organizationId: String(r.organization_id), token: String(r.token), snapshot: r.snapshot as SampleSnapshot,
  prospectIds: (r.prospect_ids as number[]) ?? [], createdBy: String(r.created_by), createdAt: new Date(r.created_at),
  revokedAt: r.revoked_at ? new Date(r.revoked_at) : null, viewCount: Number(r.view_count ?? 0), lastViewedAt: r.last_viewed_at ? new Date(r.last_viewed_at) : null,
});
const ts = (d: Date) => sql`${d.toISOString()}::timestamp`;

export const sampleStore: SampleStore = {
  ready: async () => { try { return await samplesReady(); } catch { return false; } },
  async createdSince(orgId, since) {
    const r = await db.execute(sql`SELECT count(*)::int AS n FROM prospect_samples WHERE organization_id = ${orgId} AND created_at >= ${ts(since)}`);
    return Number((r.rows?.[0] as { n?: unknown })?.n ?? 0);
  },
  async insert(o) {
    const r = await db.execute(sql`INSERT INTO prospect_samples (organization_id, token, snapshot, prospect_ids, created_by, created_at)
      VALUES (${o.organizationId}, ${o.token}, ${JSON.stringify(o.snapshot)}::jsonb, ${JSON.stringify(o.prospectIds)}::jsonb, ${o.createdBy}, ${ts(o.createdAt)}) RETURNING *`);
    return rowOf(r.rows[0] as Record<string, any>);
  },
  async recent(orgId, limit) {
    const r = await db.execute(sql`SELECT * FROM prospect_samples WHERE organization_id = ${orgId} ORDER BY created_at DESC, id DESC LIMIT ${limit}`);
    return (r.rows as Record<string, any>[]).map(rowOf);
  },
  async revoke(orgId, id, now) {
    const r = await db.execute(sql`UPDATE prospect_samples SET revoked_at = COALESCE(revoked_at, ${ts(now)}) WHERE organization_id = ${orgId} AND id = ${id} RETURNING *`);
    return r.rows[0] ? rowOf(r.rows[0] as Record<string, any>) : null;
  },
  async byToken(token) {
    const r = await db.execute(sql`SELECT * FROM prospect_samples WHERE token = ${token} LIMIT 1`);
    return r.rows[0] ? rowOf(r.rows[0] as Record<string, any>) : null;
  },
  async viewed(id, now) {
    await db.execute(sql`UPDATE prospect_samples SET view_count = view_count + 1, last_viewed_at = ${ts(now)} WHERE id = ${id}`);
  },
};

export interface SampleDeps {
  samples: SampleStore; prospects: Pick<OutboundStore, "getProspect" | "findingsFor">; prospectsReady: () => Promise<boolean>; now: () => Date; base: () => string;
  /** The workspace of whoever is signed in on this browser, if anyone: a public route has no req.user (only isAuthenticated sets it). */
  viewerOrg: (req: Request) => Promise<string | null>;
}
export const sampleDeps = (): SampleDeps => ({
  samples: sampleStore, prospects: outboundStore, now: () => new Date(), base: () => publicBase(),
  viewerOrg: async (req) => {
    const id = (req as any).session?.userId;
    if (!id) return null;
    const { storage } = await import("../storage");
    return (await storage.getUser(String(id)))?.organizationId ?? null;
  },
  prospectsReady: async () => { try { return await prospectsTablesReady(); } catch { return false; } },
});

export interface SampleView { id: number; url: string; title: string; forWhom: string | null; names: string[]; createdAt: string; views: number; lastViewedAt: string | null; revoked: boolean; message: string }
const viewOf = (r: SampleRow, base: string): SampleView => {
  const url = `${base}${SAMPLE_PATH}${r.token}`;
  return {
    id: r.id, url, title: r.snapshot.title, forWhom: r.snapshot.forWhom, names: r.snapshot.prospects.map((p) => p.name), createdAt: r.createdAt.toISOString(),
    views: r.viewCount, lastViewedAt: r.lastViewedAt?.toISOString() ?? null, revoked: !!r.revokedAt,
    message: sampleMessage({ url, forWhom: r.snapshot.forWhom, count: r.snapshot.prospects.length }),
  };
};

const createSchema = z.object({
  prospectIds: z.array(z.number().int().positive()).min(1, "Pick at least one prospect.").max(SAMPLE_MAX, `A sample holds at most ${SAMPLE_MAX} prospects.`),
  title: z.string().max(SAMPLE_TITLE_MAX * 2).optional().nullable(),
  forWhom: z.string().max(SAMPLE_FOR_MAX * 2).optional().nullable(),
});

export async function createSamplePack(user: Who, body: unknown, d: Partial<SampleDeps> = {}): Promise<Result<{ sample: SampleView }>> {
  const deps = { ...sampleDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await deps.prospectsReady()) || !(await deps.samples.ready())) return NOT_SETUP();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail(400, "invalid", parsed.error.issues[0]?.message ?? "That isn't valid.");
  const orgId = user.organizationId!;
  const ids = Array.from(new Set(parsed.data.prospectIds));
  const now = deps.now();
  if ((await deps.samples.createdSince(orgId, new Date(now.getTime() - 86_400_000))) >= SAMPLES_PER_DAY) {
    return fail(429, "sample_limit", `You've made ${SAMPLES_PER_DAY} sample links in the last 24 hours. Earlier links keep working; try again later.`);
  }
  const prospects = [];
  for (const id of ids) {
    const p = await deps.prospects.getProspect(orgId, id);
    if (!p) return fail(404, "not_found", "One of those prospects isn't in your workspace.");
    if (p.status === "rejected") return fail(422, "rejected_prospect", `${p.name} was set aside as not a fit, so it can't go in a sample.`);
    prospects.push(p);
  }
  const fs = await deps.prospects.findingsFor(orgId, ids);
  const snapshot = buildSampleSnapshot({
    title: parsed.data.title, forWhom: parsed.data.forWhom, preparedBy: user.firstName ?? null, now,
    prospects: prospects.map((p) => ({ prospect: p, findings: fs.filter((f) => f.prospectId === p.id) })),
  });
  if (!snapshot.prospects.some((p) => p.evidence.length || p.reason)) {
    return fail(422, "no_evidence", "None of these prospects has researched evidence yet. Research them first, then share.");
  }
  const row = await deps.samples.insert({ organizationId: orgId, token: newToken(), snapshot, prospectIds: ids, createdBy: user.id, createdAt: now });
  return { ok: true, sample: viewOf(row, deps.base()) };
}

export async function listSamplePacks(user: Who, d: Partial<SampleDeps> = {}): Promise<Result<{ samples: SampleView[] }>> {
  const deps = { ...sampleDeps(), ...d };
  const gate = readGate(user);
  if (gate) return gate;
  if (!(await deps.samples.ready())) return { ok: true, samples: [] };
  const base = deps.base();
  return { ok: true, samples: (await deps.samples.recent(user.organizationId!, 10)).map((r) => viewOf(r, base)) };
}

export async function revokeSamplePack(user: Who, id: number, d: Partial<SampleDeps> = {}): Promise<Result<{ sample: SampleView }>> {
  const deps = { ...sampleDeps(), ...d };
  const gate = writeGate(user);
  if (gate) return gate;
  if (!(await deps.samples.ready())) return NOT_SETUP();
  const row = await deps.samples.revoke(user.organizationId!, id, deps.now());
  if (!row) return fail(404, "not_found", "That sample link isn't in your workspace.");
  return { ok: true, sample: viewOf(row, deps.base()) };
}

/** Link unfurlers and crawlers fetch the page too; they are not a person opening it. */
const NOT_A_PERSON = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|linkedin|twitter|telegram|discord|slack|skype|embedly|vkshare|pinterest|headless/i;

/** The public page. Registered by registerOutboundRoutes, before the app's catch-all. */
export function registerSamplePage(app: Express, d: Partial<SampleDeps> = {}): void {
  const deps = { ...sampleDeps(), ...d };
  const guard = linkGuard();
  const ipOf = (req: Request) => String(req.ip ?? "unknown");
  const head = (res: Response) => {
    res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex, nofollow"); res.setHeader("Referrer-Policy", "no-referrer"); res.type("html");
  };
  app.get(`${SAMPLE_PATH}:token`, async (req: any, res) => {
    head(res);
    const now = Date.now();
    if (guard.blocked(ipOf(req), now)) return res.status(429).send(renderSampleGone("Please try again in a few minutes", "Too many requests came from your network just now."));
    try {
      const token = String(req.params.token ?? "");
      const row = SAMPLE_TOKEN_SHAPE.test(token) && (await deps.samples.ready()) ? await deps.samples.byToken(token) : null;
      if (!row) {
        guard.miss(ipOf(req), now);
        return res.status(404).send(renderSampleGone("This link isn't valid", "It may have been copied incompletely. Ask the person who sent it for the link again."));
      }
      if (row.revokedAt) return res.status(410).send(renderSampleGone("This sample is no longer shared", "The person who shared it has switched the link off."));
      if (!NOT_A_PERSON.test(String(req.headers["user-agent"] ?? ""))) {
        // The sender checking their own link is not the person they sent it to.
        const own = (await deps.viewerOrg(req).catch(() => null)) === row.organizationId;
        if (!own) deps.samples.viewed(row.id, deps.now()).catch(() => {});
      }
      res.send(renderSamplePage(row.snapshot));
    } catch {
      res.status(500).send(renderSampleGone("Something went wrong", "Please try again in a minute."));
    }
  });
}
