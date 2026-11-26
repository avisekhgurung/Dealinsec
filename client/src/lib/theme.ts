/**
 * Theme: LIGHT ONLY (26 Nov 2026, founder: "remove dark mode, not professional"; a drawn signature showed black on
 * black). DARK_MODE_ENABLED is the one switch: false means no page is ever dark and Settings shows no theme choice,
 * whatever an old stored `dis_theme` says. History: dark-only 13 to 20 Nov, light default 20 to 26 Nov, dark default
 * for a few hours on 26 Nov, light only since. The .dark CSS stays in index.css, unused, so a rollback is one flag.
 *
 * For a week (13 to 20 Nov 2026) DealInSec was dark on every page with no choice. That read as a developer tool to the
 * people it is for (freelancers, agency owners, clinics, local businesses), made long lead tables and evidence harder
 * to read, and sat oddly beside the white documents a client receives. So light is the default again, and dark is a
 * preference, never the only experience.
 *
 * The `dark` class on <html> is the single switch the whole stylesheet keys off (.dark vars in index.css + dark:
 * variants everywhere). The inline bootstrap in index.html applies the stored preference BEFORE first paint, so
 * nothing flashes; this module is the runtime side: reading, setting, and following the device while "system" is
 * chosen. The server-rendered pages (blog, tools, audience pages) read the same key (server/tools/layout.ts THEME_BOOT).
 *
 * The preference is the old `dis_theme` key, so a stored Light choice is kept. No stored choice means dark: a
 * person's device setting is followed only when they ask for System. The server-rendered blog and tool pages are not
 * the app and keep their own light default (server/theme-css.ts).
 *
 * Paper is the exception either way. Documents are formal and white: the quotation, agreement and invoice pages and
 * the standalone sign link. The client's one link (/d/) is an app screen, not paper, so it follows the theme. App.tsx calls setDocumentLight() for those routes, and strips the class for the
 * duration of a print, so the whole cascade is light at once instead of 128 variables being overridden one by one.
 */
export const DARK_MODE_ENABLED = false;

export type ThemePref = "light" | "dark" | "system";
export const THEME_PREFS: readonly ThemePref[] = ["light", "dark", "system"];
export const THEME_KEY = "dis_theme";

/** The signed-in workspace wears the ink-green of its top and bottom bars in the phone's status bar too; the public
 *  pages keep the plain page colour. Matches the top of .dis-topnav / .dis-bottomnav in index.css. */
const APP_STATUS_BAR = { light: "#163630", dark: "#070A12" };
const PAGE_STATUS_BAR = { light: "#FFFFFF", dark: "#060810" };

const mq = () => window.matchMedia("(prefers-color-scheme: dark)");
/** A document route is on screen: white, whatever the preference says. */
let documentLight = false;

/** What a stored value means. With dark mode off, always light. */
export function readThemePref(stored: unknown): ThemePref {
  if (!DARK_MODE_ENABLED) return "light";
  return stored === "light" || stored === "system" ? stored : "dark";
}

/** Whether a preference shows dark right now, given what the device prefers. */
export function prefIsDark(pref: ThemePref, deviceDark: boolean): boolean {
  return pref === "dark" || (pref === "system" && deviceDark);
}

export function getThemePref(): ThemePref {
  try { return readThemePref(localStorage.getItem(THEME_KEY)); } catch { return "light"; }
}

function isDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

/** Re-tint the status bar / PWA chrome for the current theme and page. */
export function applyStatusBar() {
  const dark = isDark();
  const inApp = document.documentElement.hasAttribute("data-app-shell");
  const bar = inApp && !documentLight ? APP_STATUS_BAR : PAGE_STATUS_BAR;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? bar.dark : bar.light);
  const scheme = document.querySelector('meta[name="color-scheme"]');
  if (scheme) scheme.setAttribute("content", dark ? "dark" : "light");
  // iOS can only draw black or white here; keep its text readable.
  const ios = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (ios) ios.setAttribute("content", dark ? "black-translucent" : "default");
}

function apply() {
  let deviceDark = false;
  try { deviceDark = mq().matches; } catch { /* no matchMedia: treat the device as light */ }
  document.documentElement.classList.toggle("dark", !documentLight && prefIsDark(getThemePref(), deviceDark));
  applyStatusBar();
}

export function setThemePref(pref: ThemePref) {
  try { localStorage.setItem(THEME_KEY, pref); } catch { /* not remembered; still applies to this page */ }
  apply();
}

/** Mark the page as the signed-in workspace (or not) and re-tint. */
export function setAppShell(on: boolean) {
  document.documentElement.toggleAttribute("data-app-shell", on);
  applyStatusBar();
}

/** A document page renders on white; every other page follows the person's preference. */
export function setDocumentLight(light: boolean) {
  documentLight = light;
  apply();
}

/** Call once at app boot: re-applies (harmless after the bootstrap), follows the device while "system" is chosen,
 *  and picks up a change made in another tab. */
export function initTheme() {
  apply();
  try { mq().addEventListener("change", () => { if (getThemePref() === "system") apply(); }); } catch { /* older browsers: no live follow */ }
  window.addEventListener("storage", (e) => { if (e.key === THEME_KEY) apply(); });
}
