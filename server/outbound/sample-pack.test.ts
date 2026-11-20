/**
 * Sample-pack links: who may make and stop one, what a workspace can reach, and what the public page shows.
 * Fake stores; the page is rendered for real.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("../db", () => ({ db: {} }));
import { SAMPLES_PER_DAY, createSamplePack, listSamplePacks, registerSamplePage, revokeSamplePack, type SampleDeps, type SampleRow, type SampleStore } from "./sample-pack";
import { renderSamplePage } from "./sample-page";
import { buildSampleSnapshot } from "@shared/sample-pack";

const NOW = new Date("2026-11-20T10:00:00Z");
const OWNER = { id: "u1", organizationId: "org-a", orgRole: "OWNER", firstName: "Avisekh" } as any;
const READER = { id: "u2", organizationId: "org-a", orgRole: "CUSTOM", customPermissions: ["ai.tasks"] } as any;

function world(over: Partial<SampleDeps> = {}) {
  const rows: SampleRow[] = [];
  const prospects = [
    { id: 1, organizationId: "org-a", name: "Aktiv Studios", domain: "aktiv.example", website: "https://aktiv.example", status: "ready", profile: { industry: { value: "Web design" } }, angle: { problem: "Hiring a project manager" } },
    { id: 2, organizationId: "org-b", name: "Other Org Co", domain: "other.example", website: "https://other.example", status: "ready", profile: {}, angle: { problem: "x" } },
    { id: 3, organizationId: "org-a", name: "Not A Fit", domain: "nofit.example", website: "https://nofit.example", status: "rejected", profile: {}, angle: null },
    { id: 4, organizationId: "org-a", name: "Bare Co", domain: "bare.example", website: "https://bare.example", status: "candidate", profile: {}, angle: null },
  ];
  const findings = [
    { prospectId: 1, kind: "signal", type: "HIRING", value: "Hiring a project manager", status: "confirmed", sourceType: "website", sourceUrl: "https://aktiv.example/jobs", quote: "We are hiring", observedAt: new Date("2026-11-01"), meta: {} },
    { prospectId: 1, kind: "decision_maker", type: "Founder", value: "Jane Aktiv — Founder", status: "confirmed", sourceType: "website", sourceUrl: null, quote: null, observedAt: null, meta: { email: "jane@aktiv.example", emailStatus: "on_site" } },
  ];
  const samples: SampleStore = {
    ready: async () => true,
    createdSince: async (org) => rows.filter((r) => r.organizationId === org).length,
    insert: async (o) => { const r = { ...o, id: rows.length + 1, revokedAt: null, viewCount: 0, lastViewedAt: null }; rows.push(r); return r; },
    recent: async (org) => rows.filter((r) => r.organizationId === org).reverse(),
    revoke: async (org, id, now) => { const r = rows.find((x) => x.id === id && x.organizationId === org); if (!r) return null; r.revokedAt ??= now; return r; },
    byToken: async (t) => rows.find((r) => r.token === t) ?? null,
    viewed: async (id) => { const r = rows.find((x) => x.id === id); if (r) r.viewCount++; },
  };
  const deps: SampleDeps = {
    samples, now: () => NOW, base: () => "https://www.dealinsec.com", prospectsReady: async () => true,
    viewerOrg: async (req: any) => (req.session?.userId === "u1" ? "org-a" : req.session?.userId === "u9" ? "org-b" : null),
    prospects: {
      getProspect: async (org, id) => (prospects.find((p) => p.id === id && p.organizationId === org) as any) ?? null,
      findingsFor: async (org, ids) => findings.filter((f) => ids.includes(f.prospectId) && prospects.find((p) => p.id === f.prospectId)?.organizationId === org) as any,
    },
    ...over,
  };
  return { deps, rows };
}

describe("making a sample link", () => {
  it("freezes the prospects into a redacted snapshot and returns the link and a message", async () => {
    const { deps, rows } = world();
    const r = await createSamplePack(OWNER, { prospectIds: [1, 1], forWhom: "Pixelcraft" }, deps) as any;
    expect(r.ok).toBe(true);
    expect(r.sample.url).toMatch(/^https:\/\/www\.dealinsec\.com\/sample\/[A-Za-z0-9_-]{32}$/);
    expect(r.sample.message).toContain(r.sample.url);
    expect(rows[0].prospectIds).toEqual([1]);
    expect(rows[0].snapshot.preparedBy).toBe("Avisekh");
    expect(rows[0].snapshot.prospects[0]).toMatchObject({ name: "Aktiv Studios", decisionMakerRole: "Founder", contactFound: true });
    expect(JSON.stringify(rows[0].snapshot)).not.toMatch(/jane/i);
  });
  it("can't reach another workspace's prospect, a rejected one, or more than five", async () => {
    const { deps } = world();
    expect(await createSamplePack(OWNER, { prospectIds: [2] }, deps)).toMatchObject({ ok: false, status: 404 });
    expect(await createSamplePack(OWNER, { prospectIds: [3] }, deps)).toMatchObject({ ok: false, code: "rejected_prospect" });
    expect(await createSamplePack(OWNER, { prospectIds: [1, 2, 3, 4, 5, 6] }, deps)).toMatchObject({ ok: false, status: 400 });
    expect(await createSamplePack(OWNER, { prospectIds: [] }, deps)).toMatchObject({ ok: false, status: 400 });
  });
  it("refuses a sample with nothing researched in it", async () => {
    const { deps } = world();
    expect(await createSamplePack(OWNER, { prospectIds: [4] }, deps)).toMatchObject({ ok: false, code: "no_evidence" });
  });
  it("needs a role that may change leads, and a migrated database", async () => {
    const { deps } = world();
    expect(await createSamplePack(READER, { prospectIds: [1] }, deps)).toMatchObject({ ok: false, code: "forbidden" });
    const off = world({ samples: { ...world().deps.samples, ready: async () => false } }).deps;
    expect(await createSamplePack(OWNER, { prospectIds: [1] }, off)).toMatchObject({ ok: false, status: 503 });
    expect(await listSamplePacks(OWNER, off)).toMatchObject({ ok: true, samples: [] });
  });
  it("stops at the daily limit", async () => {
    const { deps, rows } = world();
    for (let i = 0; i < SAMPLES_PER_DAY; i++) rows.push({ ...(rows[0] ?? {}), id: 100 + i, organizationId: "org-a", token: `t${i}` } as any);
    expect(await createSamplePack(OWNER, { prospectIds: [1] }, deps)).toMatchObject({ ok: false, code: "sample_limit" });
  });
});

describe("listing and switching off", () => {
  it("lists only this workspace's links, and a revoke can't reach another workspace", async () => {
    const { deps, rows } = world();
    await createSamplePack(OWNER, { prospectIds: [1] }, deps);
    rows.push({ ...rows[0], id: 99, organizationId: "org-b", token: "b".repeat(32) });
    expect(((await listSamplePacks(OWNER, deps)) as any).samples.map((s: any) => s.id)).toEqual([1]);
    expect(await revokeSamplePack(OWNER, 99, deps)).toMatchObject({ ok: false, status: 404 });
    expect(await revokeSamplePack(READER, 1, deps)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await revokeSamplePack(OWNER, 1, deps)).toMatchObject({ ok: true, sample: { revoked: true } });
  });
});

describe("the public page", () => {
  function serve(deps: SampleDeps) {
    let handler: any;
    registerSamplePage({ get: (_p: string, h: any) => { handler = h; } } as any, deps);
    return async (token: string, req: Record<string, unknown> = {}) => {
      const res: any = { headers: {} as Record<string, string>, code: 200, body: "", setHeader(k: string, v: string) { this.headers[k] = v; }, type() { return this; }, status(c: number) { this.code = c; return this; }, send(b: string) { this.body = b; return this; } };
      await handler({ params: { token }, headers: { "user-agent": "Mozilla/5.0" }, ip: "1.2.3.4", ...req }, res);
      return res;
    };
  }
  it("shows the frozen snapshot, unindexed, and counts a person's visit but not the owner's or a link preview", async () => {
    const { deps, rows } = world();
    await createSamplePack(OWNER, { prospectIds: [1], forWhom: "Pixelcraft" }, deps);
    const get = serve(deps);
    const r = await get(rows[0].token);
    expect(r.code).toBe(200);
    expect(r.headers["X-Robots-Tag"]).toBe("noindex, nofollow");
    expect(r.body).toContain("Prepared for Pixelcraft");
    expect(r.body).toContain("Aktiv Studios");
    expect(r.body).toContain("Decision maker found: Founder");
    expect(r.body).not.toMatch(/jane/i);
    await get(rows[0].token, { session: { userId: "u1" } }); // the sender, signed in
    await get(rows[0].token, { headers: { "user-agent": "WhatsApp/2.23" } }); // a link preview
    await new Promise((ok) => setTimeout(ok, 0));
    expect(rows[0].viewCount).toBe(1);
    await get(rows[0].token, { session: { userId: "u9" } }); // someone signed in to another workspace is a real visitor
    await new Promise((ok) => setTimeout(ok, 0));
    expect(rows[0].viewCount).toBe(2);
  });
  it("answers 404 for a wrong token and 410 for a switched-off one", async () => {
    const { deps, rows } = world();
    await createSamplePack(OWNER, { prospectIds: [1] }, deps);
    const get = serve(deps);
    expect((await get("nope")).code).toBe(404);
    expect((await get("x".repeat(32))).code).toBe(404);
    await revokeSamplePack(OWNER, 1, deps);
    expect((await get(rows[0].token)).code).toBe(410);
  });
  it("escapes everything it prints", () => {
    const s = buildSampleSnapshot({ now: NOW, title: "<script>alert(1)</script>", prospects: [{ prospect: { name: "<img src=x onerror=alert(1)>", website: "https://ok.example", domain: "ok.example", profile: {}, angle: { problem: "\"><b>hi</b>" } }, findings: [] }] });
    const html = renderSamplePage(s);
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>hi</b>");
    expect(html).toContain("&lt;script&gt;");
  });
});
