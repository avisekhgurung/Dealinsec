/**
 * Every server-rendered page is light (dark mode is off since 26 Nov 2026): the palette, the empty pre-paint script, and
 * that every shell (free tools, blog, audience and comparison pages) actually uses them.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { THEME_BOOT, THEME_VARS_CSS } from "./theme-css";

describe("the server pages' theme", () => {
  it(":root is the light palette, html.dark the dark one, and paper is light whatever the page is", () => {
    const root = THEME_VARS_CSS.match(/:root\{([^}]*)\}/)![1];
    const dark = THEME_VARS_CSS.match(/html\.dark\{([^}]*)\}/)![1];
    const paper = THEME_VARS_CSS.match(/\.print-doc,\.sample-doc,\.paper\{([^}]*)\}/)![1];
    expect(root).toContain("--bg:hsl(210 20% 98%)");
    expect(root).toContain("color-scheme:light");
    expect(dark).toContain("--bg:hsl(222 40% 7%)");
    expect(dark).toContain("color-scheme:dark");
    expect(paper).toContain("--card:hsl(0 0% 100%)");
    expect(paper).toContain("color-scheme:light");
    // The same thirteen variables in both palettes: a missing one would leave a light value on a dark page.
    const names = (s: string) => Array.from(s.matchAll(/(--[a-z-]+):/g)).map((m) => m[1]).sort();
    expect(names(dark)).toEqual(names(root));
    expect(names(root)).toHaveLength(13);
  });
  it("printing a dark page prints light", () => {
    expect(THEME_VARS_CSS).toMatch(/@media print\{html\.dark\{[^}]*--bg:hsl\(210 20% 98%\)/);
  });
  it("dark mode is off: the pre-paint script is empty, so no server page ever turns dark", () => {
    expect(THEME_BOOT).toBe("");
  });
  it("every page shell uses the shared palette and the script, and none carries a palette of its own", () => {
    for (const f of ["server/tools/layout.ts", "server/blog.ts", "server/category-pages.ts"]) {
      const src = fs.readFileSync(path.join(process.cwd(), f), "utf8");
      expect(src, f).toContain("${THEME_VARS_CSS}");
      expect(src, f).toContain("${THEME_BOOT}\n${STYLES}");
      expect(src, f).not.toMatch(/:root\{--green/);
    }
  });
  it("the app's own first paint is light, and nothing in it can add dark", () => {
    const html = fs.readFileSync(path.join(process.cwd(), "client/index.html"), "utf8");
    expect(html).toContain('<meta name="color-scheme" content="light" />');
    expect(html).not.toMatch(/classList\.add\('dark'\)/);
    expect(html).not.toContain("getItem('dis_theme')");
  });
});
