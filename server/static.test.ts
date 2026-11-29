import { PRERENDER_NAV } from "./site-head";
/**
 * Serving the built app. What this guards is a deploy: a new build is uploaded while the old server is still running,
 * and the page it hands out must always belong to the same build as the script files on disk. A real Express app on a
 * real port, over a build folder made in a temp directory. No database, no network beyond localhost.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, describe, expect, it } from "vitest";
import { freshFromFile, serveStatic } from "./static";

const dirs: string[] = [];
const servers: { close: () => void }[] = [];
afterEach(() => { servers.splice(0).forEach((s) => s.close()); dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })); });

const page = (script: string) => `<!doctype html><html><head><title>DealInSec</title></head><body><div id="root"></div><script type="module" src="/assets/${script}"></script></body></html>`;
/** A build folder holding one page and its one script, as a build leaves them. */
function build(script = "index-OLD.js") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dis-static-")); dirs.push(dir);
  fs.mkdirSync(path.join(dir, "assets"));
  fs.writeFileSync(path.join(dir, "assets", script), "console.log('old')");
  fs.writeFileSync(path.join(dir, "index.html"), page(script));
  return dir;
}
/** What a deploy does to the folder: the new script arrives, then the new page, written whole and moved into place. */
function upload(dir: string, script: string, opts: { removeOld?: string } = {}) {
  fs.writeFileSync(path.join(dir, "assets", script), "console.log('new')");
  if (opts.removeOld) fs.rmSync(path.join(dir, "assets", opts.removeOld));
  const tmp = path.join(dir, ".index.html.tmp");
  fs.writeFileSync(tmp, page(script));
  fs.renameSync(tmp, path.join(dir, "index.html"));
  // A new build always carries a new time; make sure this one differs even on a coarse clock.
  const later = new Date(Date.now() + 5_000);
  fs.utimesSync(path.join(dir, "index.html"), later, later);
}
async function serve(dir: string) {
  const app = express();
  serveStatic(app, dir);
  const server = app.listen(0); servers.push(server);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get = async (p: string) => { const r = await fetch(base + p); return { status: r.status, type: r.headers.get("content-type") ?? "", robots: r.headers.get("x-robots-tag"), cache: r.headers.get("cache-control"), text: await r.text() }; };
  /** The script the page at `p` asks for, and what the server answers for it. */
  const scriptOf = async (p: string) => { const src = (await get(p)).text.match(/src="(\/assets\/[^"]+)"/)?.[1] ?? ""; return { src, ...(await get(src)) }; };
  return { get, scriptOf };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("the page and its scripts always belong to the same build", () => {
  it("serves the page for app routes and the built files as files", async () => {
    const s = await serve(build());
    for (const p of ["/", "/dashboard", "/outbound?view=inbox", "/leads/12"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("text/html")]).toEqual([p, 200, true]);
      expect(r.cache).toBe("no-cache");
    }
    expect(await s.scriptOf("/dashboard")).toMatchObject({ src: "/assets/index-OLD.js", status: 200, text: "console.log('old')" });
    expect((await s.scriptOf("/dashboard")).type).toMatch(/javascript/);
  });

  it("after a new build is uploaded, WITHOUT a restart, the page names the new script, and that script is there", async () => {
    const dir = build();
    const s = await serve(dir);
    expect((await s.scriptOf("/auth")).src).toBe("/assets/index-OLD.js");
    // The upload removes the old script, as "rsync --delete" does. This is what blanked the site on 10 Nov 2026.
    upload(dir, "index-NEW.js", { removeOld: "index-OLD.js" });
    await wait(1100); // the server looks at the page at most once a second
    for (const p of ["/", "/auth", "/dashboard", "/pricing"]) {
      const r = await s.scriptOf(p);
      expect([p, r.src, r.status, /javascript/.test(r.type)]).toEqual([p, "/assets/index-NEW.js", 200, true]);
    }
  });

  it("a build file that isn't there is 404, never the page with a 200", async () => {
    const s = await serve(build());
    for (const p of ["/assets/index-GONE.js", "/assets/chunk-GONE.css", "/assets/"]) {
      const r = await s.get(p);
      expect([p, r.status]).toEqual([p, 404]);
      expect(r.type).not.toMatch(/html/);
      expect(r.text).not.toContain("<div id=\"root\">");
    }
    // An unknown address is still the app (it has its own "not found" screen), not a bare text 404; since 28 Nov 2026
    // it says 404 too (see the unknown-address test below).
    const unknown = await s.get("/some/unknown/page");
    expect([unknown.status, unknown.type.includes("html"), unknown.text.includes('<div id="root">')]).toEqual([404, true, true]);
  });

  it("any other missing file is a 404 too, never a 200 page (a soft 404 to search engines)", async () => {
    const s = await serve(build());
    for (const p of ["/videos/nope.mp4", "/nope-image.png", "/fonts/gone.woff2", "/sitemap_index.xml", "/llms-full.txt", "/readme.md", "/.well-known/security.txt", "/.well-known/anything"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("html")]).toEqual([p, 404, false]);
    }
    // App screens and signed links are not files, whatever their last part looks like.
    for (const p of ["/dashboard", "/leads/12", "/index.html", "/d/abc.def", "/s/tok.en", "/invite/a.b"]) expect([p, (await s.get(p)).status]).toEqual([p, 200]);
  });

  it("the build's hidden folders (the .vite manifest) are never served, yet the homepage still uses the manifest", async () => {
    const dir = build();
    fs.mkdirSync(path.join(dir, ".vite"));
    fs.writeFileSync(path.join(dir, ".vite", "manifest.json"), JSON.stringify({
      "src/pages/landing.tsx": { file: "assets/landing-X.js", src: "src/pages/landing.tsx" },
      "/Users/someone/project/node_modules/x.mjs": { file: "assets/x.js" },
    }));
    const s = await serve(dir);
    for (const p of ["/.vite/manifest.json", "/.vite/", "/.vite"]) {
      const r = await s.get(p);
      expect([p, r.text.includes("/Users/someone")]).toEqual([p, false]);
      expect([p, r.type.includes("json")]).toEqual([p, false]);
    }
    expect((await s.get("/.vite/manifest.json")).status).toBe(404);
    // …while the homepage (only) preloads its chunk from it (landing-preload.ts).
    expect((await s.get("/")).text).toContain('<link rel="modulepreload" crossorigin href="/assets/landing-X.js">');
    expect((await s.get("/dashboard")).text).not.toContain("landing-X.js");
  });

  it("an API address the server doesn't have is a JSON 404, never the app's page with a 200", async () => {
    const s = await serve(build());
    for (const p of ["/api/documents", "/api/ai/invoice", "/api", "/api/nope?x=1"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("json"), r.robots, r.text]).toEqual([p, 404, true, "noindex, nofollow", '{"message":"Not found"}']);
    }
    // An address whose name merely starts with "api" gets the app's page, not the API's JSON answer (it is no app
    // screen, so that page says 404: see the unknown-address test below).
    const notApi = await s.get("/apis-guide");
    expect([notApi.status, notApi.type.includes("html"), notApi.text.includes('<div id="root">')]).toEqual([404, true, true]);
  });

  it("a guide or tool address the server doesn't have says 404, and shows the app's not-found screen", async () => {
    const s = await serve(build());
    for (const p of ["/blog/not-a-real-post", "/tools/not-a-real-tool"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("html"), r.robots]).toEqual([p, 404, true, "noindex, nofollow"]);
    }
  });

  it("an address that is no page of the app says 404 but still shows the app; the app's own addresses stay 200", async () => {
    const s = await serve(build());
    for (const p of ["/", "/?signup=google", "/index.html", "/dashboard", "/deals/12", "/deals/12/quote", "/deals/new", "/d/abc", "/s/abc-123", "/q/xyz",
      "/contracts/4/export", "/invoices", "/brand-invoices/9", "/settings", "/settings?tab=payments", "/auth", "/onboarding", "/invite/tok", "/terms", "/privacy",
      "/refund", "/cookies", "/pitch", "/pricing", "/leads/12", "/wallet", "/admin/credits", "/dashboard/"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("text/html")]).toEqual([p, 200, true]);
    }
    for (const p of ["/this-does-not-exist", "/wp-login", "/old-page/deep/path", "/DealInSec"]) {
      const r = await s.get(p);
      expect([p, r.status, r.type.includes("text/html"), r.robots, r.text.includes('<div id="root">')]).toEqual([p, 404, true, "noindex, nofollow", true]);
    }
  });

  it("a client's link gets its own preview (who it is from), noindex, and never the homepage advert", async () => {
    const dir = build();
    // The shell a real build has: the homepage's advert in its head.
    fs.writeFileSync(path.join(dir, "index.html"), page("index-OLD.js").replace("<title>DealInSec</title>",
      '<title>DealInSec: Get advance before you start work</title><meta property="og:title" content="DealInSec: Get advance before you start work" /><link rel="canonical" href="https://www.dealinsec.com/" />'));
    const good = "t".repeat(32), asked: string[] = [];
    const app = express();
    serveStatic(app, dir, undefined, { linkPreview: async (kind, token) => { asked.push(`${kind}:${token}`); if (token !== good) return null; return { issuerName: "Asha <Rao>", title: "Logo design" }; } });
    const server = app.listen(0); servers.push(server);
    await new Promise((r) => server.once("listening", r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const get = async (p: string) => { const r = await fetch(base + p); return { status: r.status, robots: r.headers.get("x-robots-tag"), text: await r.text() }; };

    const d = await get(`/d/${good}`);
    expect([d.status, d.robots]).toEqual([200, "noindex, nofollow"]);
    expect(d.text).toContain("<title>Quote from Asha &lt;Rao&gt;: Logo design</title>");
    expect(d.text).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(d.text).not.toContain("Get advance before you start work");
    expect(d.text).toMatch(/<script type="module" src="\/assets\/index-OLD\.js">/); // the app still loads
    expect((await get(`/s/${good}`)).text).toContain("<title>Agreement from Asha &lt;Rao&gt;</title>");
    expect((await get(`/q/${good}`)).text).toContain("<title>Quote from Asha &lt;Rao&gt;: Logo design</title>");
    expect((await get(`/d/${good}/invoice/INV-1`)).text).toContain("<title>Invoice from Asha &lt;Rao&gt;</title>");
    // Unknown, and too short to be a token (never looked up): the generic preview.
    expect((await get(`/d/${"u".repeat(32)}`)).text).toContain("<title>A quote for you</title>");
    expect((await get("/d/abc")).text).toContain("<title>A quote for you</title>");
    expect(asked).not.toContain("quote:abc");
    // A lookup that fails is the generic preview too, never an error page.
    const app2 = express();
    serveStatic(app2, dir, undefined, { linkPreview: async () => { throw new Error("db down"); } });
    const server2 = app2.listen(0); servers.push(server2);
    await new Promise((r) => server2.once("listening", r));
    const r2 = await fetch(`http://127.0.0.1:${(server2.address() as AddressInfo).port}/s/${good}`);
    expect([r2.status, (await r2.text()).includes("<title>An agreement for you</title>")]).toEqual([200, true]);
  });

  it("a legal page carries its prerendered text for crawlers, inside #root; without the file it is the shell", async () => {
    const dir = build();
    const pre = fs.mkdtempSync(path.join(os.tmpdir(), "dis-prerender-")); dirs.push(pre);
    fs.writeFileSync(path.join(pre, "terms.html"), "<h1>Terms of Service</h1><main><p>Refunds within 7 days.</p></main>");
    const app = express();
    serveStatic(app, dir, pre);
    const server = app.listen(0); servers.push(server);
    await new Promise((r) => server.once("listening", r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const terms = await (await fetch(base + "/terms")).text();
    expect(terms).toContain(`<div id="root"><div id="seo-fallback"><h1>Terms of Service</h1><main><p>Refunds within 7 days.</p></main>${PRERENDER_NAV}</div></div>`);
    // Its own structured data: what the page is and where it sits.
    expect(terms).toMatch(/"@type":"WebPage"[^<]*"url":"https:\/\/www.dealinsec.com\/terms"/);
    expect(terms).toContain('"@type":"BreadcrumbList"');
    expect(terms).toContain("<title>Terms of Service | DealInSec</title>");
    // No file for /privacy here: the shell as before. The script tag stays, so the app still loads.
    const privacy = await (await fetch(base + "/privacy")).text();
    expect(privacy).toContain('<div id="root"></div>');
    expect(terms).toMatch(/<script type="module" src="\/assets\/index-OLD\.js">/);
  });

  it("fonts, pictures and videos are cached for a day; hashed files forever; the page never", async () => {
    const dir = build();
    fs.mkdirSync(path.join(dir, "fonts")); fs.writeFileSync(path.join(dir, "fonts", "sans.woff2"), "font");
    fs.writeFileSync(path.join(dir, "favicon.png"), "png");
    const s = await serve(dir);
    for (const p of ["/fonts/sans.woff2", "/favicon.png"]) expect([p, (await s.get(p)).cache]).toEqual([p, "public, max-age=86400, stale-while-revalidate=604800"]);
    expect((await s.get("/assets/index-OLD.js")).cache).toBe("public, max-age=31536000, immutable");
    expect((await s.get("/")).cache).toBe("no-cache");
  });

  it("app routes are kept out of search; the home page is not", async () => {
    const s = await serve(build());
    expect((await s.get("/dashboard")).robots).toBe("noindex, nofollow");
    expect((await s.get("/")).robots).toBeNull();
  });
});

describe("freshFromFile: rebuilt when the file changes, and never worse than the last good copy", () => {
  const file = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dis-fresh-")); dirs.push(dir); const f = path.join(dir, "page.html"); fs.writeFileSync(f, "one"); return f; };
  const touch = (f: string, text: string, at: number) => { fs.writeFileSync(f, text); const d = new Date(at); fs.utimesSync(f, d, d); };

  it("builds once at boot, and again only after the file has changed", () => {
    const f = file(); let clock = 0, builds = 0;
    const get = freshFromFile(f, (t) => { builds++; return t.toUpperCase(); }, { everyMs: 1000, now: () => clock });
    expect([get(), builds]).toEqual(["ONE", 1]);
    clock = 5000; expect([get(), builds]).toEqual(["ONE", 1]); // looked, unchanged: nothing rebuilt
    touch(f, "two", Date.now() + 10_000);
    clock = 5500; expect(get()).toBe("ONE");                   // within the same second: not looked at yet
    clock = 6100; expect([get(), builds]).toEqual(["TWO", 2]);
    clock = 9000; expect([get(), builds]).toEqual(["TWO", 2]);
  });
  it("looks at the file at most once per interval, however many requests arrive", () => {
    const f = file(); let clock = 0, builds = 0;
    const get = freshFromFile(f, (t) => { builds++; return t; }, { everyMs: 1000, now: () => clock });
    touch(f, "two", Date.now() + 10_000);
    for (let i = 0; i < 500; i++) { clock = 100 + i; get(); } // 500 requests inside one second
    expect(builds).toBe(1);
    clock = 2000; get();
    expect(builds).toBe(2);
  });
  it("a file that is gone, empty, or that the builder chokes on leaves the last good copy in place, and recovers later", () => {
    const f = file(); let clock = 0;
    const get = freshFromFile(f, (t) => { if (t === "broken") throw new Error("bad page"); return t; }, { everyMs: 1000, now: () => clock });
    fs.rmSync(f); clock = 2000; expect(get()).toBe("one");
    touch(f, "", Date.now() + 10_000); clock = 4000; expect(get()).toBe("one");
    touch(f, "broken", Date.now() + 20_000); clock = 6000; expect(get()).toBe("one");
    touch(f, "three", Date.now() + 30_000); clock = 8000; expect(get()).toBe("three");
  });
  it("a missing page at boot is still fatal: the server must not start without one", () => {
    expect(() => freshFromFile(path.join(os.tmpdir(), "dis-no-such-page.html"), (t) => t)).toThrow();
  });
});
