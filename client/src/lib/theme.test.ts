/** The theme preference: light unless the person chose otherwise, and the device is followed only on "system". */
import { describe, expect, it } from "vitest";
import { THEME_PREFS, prefIsDark, readThemePref } from "./theme";

describe("the theme preference", () => {
  it("nothing stored, or anything unknown, is light: a deploy never flips someone to dark", () => {
    for (const v of [null, undefined, "", "LIGHT", "auto", "1", 0, {}]) expect(readThemePref(v)).toBe("light");
    expect(readThemePref("light")).toBe("light");
  });
  it("an explicit Dark or System is kept", () => {
    expect(readThemePref("dark")).toBe("dark");
    expect(readThemePref("system")).toBe("system");
    expect(THEME_PREFS).toEqual(["light", "dark", "system"]);
  });
  it("light is never dark, dark is always dark, and only System asks the device", () => {
    expect([prefIsDark("light", false), prefIsDark("light", true)]).toEqual([false, false]);
    expect([prefIsDark("dark", false), prefIsDark("dark", true)]).toEqual([true, true]);
    expect([prefIsDark("system", false), prefIsDark("system", true)]).toEqual([false, true]);
  });
});
