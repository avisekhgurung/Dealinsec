/** The theme: light only since 26 Nov 2026 (DARK_MODE_ENABLED = false), whatever was stored before. */
import { describe, expect, it } from "vitest";
import { DARK_MODE_ENABLED, THEME_PREFS, prefIsDark, readThemePref } from "./theme";

describe("the theme preference", () => {
  it("dark mode is off: every stored value, an old Dark included, reads as light", () => {
    expect(DARK_MODE_ENABLED).toBe(false);
    for (const v of [null, undefined, "", "dark", "system", "light", "auto", 0, {}]) expect(readThemePref(v)).toBe("light");
    expect(THEME_PREFS).toEqual(["light", "dark", "system"]);
  });
  it("light is never dark, dark is always dark, and only System asks the device", () => {
    expect([prefIsDark("light", false), prefIsDark("light", true)]).toEqual([false, false]);
    expect([prefIsDark("dark", false), prefIsDark("dark", true)]).toEqual([true, true]);
    expect([prefIsDark("system", false), prefIsDark("system", true)]).toEqual([false, true]);
  });
});
