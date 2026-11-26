/**
 * The theme of every server-rendered page (blog, free tools, audience and comparison pages): light by default, dark
 * when the person chose it, exactly like the app (client/src/lib/theme.ts, 20 Nov 2026).
 *
 * These pages are plain HTML with their own small stylesheet, built on thirteen colour variables. So the theme is one
 * block of CSS and one tiny script, shared by every shell instead of copied into each:
 *
 *   THEME_VARS_CSS   :root carries the LIGHT palette; `html.dark` swaps in the dark one. Paper (.print-doc, .sample-doc,
 *                    .paper) is light whatever the page is, and so is anything printed.
 *   THEME_BOOT       runs in <head> before the first paint and adds `dark` to <html> when the same `dis_theme` key the
 *                    app writes says dark, or says system on a device set to dark. No stored choice means light, so a
 *                    crawler, a first-time visitor and a shared link all get the light page. It never throws.
 */
const LIGHT = "--green:hsl(160 84% 30%);--green-d:hsl(160 84% 23%);--ink:hsl(222 47% 11%);--muted:hsl(215 16% 47%);--line:hsl(215 20% 88%);--card-line:hsl(215 20% 92%);--bg:hsl(210 20% 98%);--bg-hsl:210 20% 98%;--card:hsl(0 0% 100%);--card-hsl:0 0% 100%;--accent-bg:hsl(160 60% 95%);--accent-fg:hsl(160 55% 22%);--accent-line:hsl(160 40% 85%)";
const DARK = "--green:hsl(160 70% 42%);--green-d:hsl(160 84% 30%);--ink:hsl(210 25% 95%);--muted:hsl(215 15% 66%);--line:hsl(217 22% 21%);--card-line:hsl(217 22% 17%);--bg:hsl(222 40% 7%);--bg-hsl:222 40% 7%;--card:hsl(222 36% 11%);--card-hsl:222 36% 11%;--accent-bg:hsl(160 40% 14%);--accent-fg:hsl(160 60% 70%);--accent-line:hsl(160 35% 26%)";

/** Goes inside a page's <style>, in place of its own :root block. */
export const THEME_VARS_CSS = `:root{${LIGHT};color-scheme:light}
  html.dark{${DARK};color-scheme:dark}
  /* Paper: a document is formal and white whatever the page around it. */
  .print-doc,.sample-doc,.paper{${LIGHT};color:var(--ink);color-scheme:light}
  @media print{html.dark{${LIGHT};color-scheme:light}}`;

/** Goes in <head>, before the stylesheet. Empty since 26 Nov 2026: dark mode is off everywhere (client/src/lib/theme.ts
 *  DARK_MODE_ENABLED), so no page turns dark, whatever an old stored `dis_theme` says. The html.dark palette above
 *  stays for a rollback. */
export const THEME_BOOT = "";
