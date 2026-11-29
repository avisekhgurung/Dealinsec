import fs from "fs";
import os from "os";
import path from "path";
import { describe, expect, it } from "vitest";
import { LANDING_ENTRY, landingPreloadTags, withLandingPreloads, type ViteManifest } from "./landing-preload";

const manifest: ViteManifest = {
  "index.html": { file: "assets/index-AAA.js", imports: ["_vendor-react-BBB.js"] },
  "_vendor-react-BBB.js": { file: "assets/vendor-react-BBB.js" },
  [LANDING_ENTRY]: { file: "assets/landing-CCC.js", src: LANDING_ENTRY, imports: ["index.html", "_shared-DDD.js", "_icons-EEE.js"] },
  "_shared-DDD.js": { file: "assets/shared-DDD.js", imports: ["_icons-EEE.js", "_vendor-react-BBB.js"] },
  "_icons-EEE.js": { file: "assets/icons-EEE.js" },
};
const SHELL = '<html><head><script type="module" crossorigin src="/assets/index-AAA.js"></script><link rel="modulepreload" crossorigin href="/assets/vendor-react-BBB.js"></head><body><div id="root"></div></body></html>';

describe("homepage chunk preloads", () => {
  it("lists the homepage chunk and everything it imports, once each, skipping files the page already loads", () => {
    const tags = landingPreloadTags(manifest, SHELL);
    expect(tags).toBe(
      '<link rel="modulepreload" crossorigin href="/assets/landing-CCC.js">'
      + '<link rel="modulepreload" crossorigin href="/assets/shared-DDD.js">'
      + '<link rel="modulepreload" crossorigin href="/assets/icons-EEE.js">',
    );
  });

  it("adds them to the head from the build's manifest, and leaves the page alone without one", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "landing-preload-"));
    expect(withLandingPreloads(SHELL, dir)).toBe(SHELL);
    fs.mkdirSync(path.join(dir, ".vite"));
    fs.writeFileSync(path.join(dir, ".vite", "manifest.json"), "not json");
    expect(withLandingPreloads(SHELL, dir)).toBe(SHELL);
    fs.writeFileSync(path.join(dir, ".vite", "manifest.json"), JSON.stringify(manifest));
    const html = withLandingPreloads(SHELL, dir);
    expect(html).toContain('href="/assets/landing-CCC.js"></head>'.replace("></head>", ">"));
    expect(html.indexOf("landing-CCC")).toBeLessThan(html.indexOf("</head>"));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("is a no-op when the build has no homepage chunk", () => {
    expect(landingPreloadTags({ "index.html": { file: "assets/index-AAA.js" } }, SHELL)).toBe("");
  });
});
