/**
 * The homepage is what phones and Google measure first. On 30 Nov 2026 its mobile Lighthouse score was in the 80s
 * (31 in a Chrome full of extensions) because every visitor's phone ran the signed-in app's furniture before the page
 * could respond: framer-motion, the whole Radix dialog/menu/tooltip stack and the form libraries. These checks keep that
 * code out of the homepage's path. Source checks, not a build: they fail the moment someone re-adds an eager import.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = (p: string) => readFileSync(p, "utf8");
/** The module specifiers a file imports statically (not `import("…")`, which is lazy). */
const staticImports = (code: string) => [...code.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);

describe("homepage stays light", () => {
  it("the homepage itself imports no animation library and no Radix menu", () => {
    const imports = staticImports(src("client/src/pages/landing.tsx"));
    expect(imports).not.toContain("framer-motion");
    expect(imports).not.toContain("@/components/ui/dropdown-menu");
    expect(imports.filter((i) => i.startsWith("@radix-ui/"))).toEqual([]);
  });

  it("the app root loads the signed-in providers lazily, never at startup", () => {
    const imports = staticImports(src("client/src/App.tsx"));
    for (const heavy of [
      "framer-motion",
      "@/components/ui/tooltip",
      "@/components/ui/toaster",
      "@/components/confirm-dialog",
      "@/components/link-credits",
      "@/components/desktop-topnav",
      "@/components/app-providers",
      "@/hooks/use-audience",
    ]) expect(imports, heavy).not.toContain(heavy);
    expect(src("client/src/App.tsx")).toContain('import("@/components/app-providers")');
  });

  it("the parts mounted on every page (install banner, cookie banner) use no animation library", () => {
    expect(staticImports(src("client/src/components/install-prompt.tsx"))).not.toContain("framer-motion");
    expect(staticImports(src("client/src/components/cookie-banner.tsx"))).not.toContain("framer-motion");
  });

  it("the build does not lump Radix or the form libraries into one chunk again", () => {
    const vite = src("vite.config.ts");
    expect(vite).not.toMatch(/"vendor-radix"\s*:/);
    expect(vite).not.toMatch(/"vendor-forms"\s*:/);
    expect(vite).toMatch(/manifest:\s*true/); // the server's homepage preloads read it (server/landing-preload.ts)
  });
});
