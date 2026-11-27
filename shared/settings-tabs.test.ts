import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS_TAB, SETTINGS_TABS, SETTINGS_TAB_META, nextTabIndex, normalizeSettingsTab, pickSettingsTab,
  requestedSettingsTab, resolveSettingsTab, settingsTabSearch, visibleSettingsTabs,
} from "./settings-tabs";

const ALL = visibleSettingsTabs({ canViewActivity: true });
const NO_LOG = visibleSettingsTabs({ canViewActivity: false });

describe("visibleSettingsTabs", () => {
  it("lists every tab in display order when the activity log is permitted", () => {
    expect(ALL).toEqual(["organization", "team", "email", "subscription", "preferences", "activity"]);
  });
  it("hides only the activity log without activity.view", () => {
    expect(NO_LOG).toEqual(["organization", "team", "email", "subscription", "preferences"]);
  });
  it("hides Plan & billing when plans are off (the client finder is switched off, so nothing can be bought)", () => {
    expect(visibleSettingsTabs({ canViewActivity: true, showPlan: false })).not.toContain("subscription");
    expect(resolveSettingsTab("?tab=billing", visibleSettingsTabs({ canViewActivity: true, showPlan: false }))).toBe("organization");
  });
  it("labels every tab", () => {
    for (const t of SETTINGS_TABS) expect(SETTINGS_TAB_META[t].label).toBeTruthy();
  });
});

describe("normalizeSettingsTab", () => {
  it("accepts keys and friendly aliases, any case", () => {
    expect(normalizeSettingsTab("team")).toBe("team");
    expect(normalizeSettingsTab(" Billing ")).toBe("subscription");
    expect(normalizeSettingsTab("business")).toBe("organization");
    // Connecting your own email (SMTP) lives in the Email tab; the old Integrations names open it.
    expect(normalizeSettingsTab("email")).toBe("email");
    expect(normalizeSettingsTab("integrations")).toBe("email");
    expect(normalizeSettingsTab("gmail")).toBe("email");
  });
  it("rejects unknown, empty and oversized values", () => {
    expect(normalizeSettingsTab("nope")).toBeNull();
    expect(normalizeSettingsTab("")).toBeNull();
    expect(normalizeSettingsTab(null)).toBeNull();
    expect(normalizeSettingsTab("x".repeat(100))).toBeNull();
    expect(normalizeSettingsTab("__proto__")).toBeNull();
    expect(normalizeSettingsTab("constructor")).toBeNull();
  });
});

describe("requestedSettingsTab / resolveSettingsTab", () => {
  it("opens the tab named in ?tab", () => {
    expect(resolveSettingsTab("?tab=preferences", ALL)).toBe("preferences");
    expect(resolveSettingsTab("tab=team", ALL)).toBe("team");
  });
  it("an old Gmail-consent return is just a stray parameter now: ?tab still decides", () => {
    expect(resolveSettingsTab("?gmail=connected", ALL)).toBe(DEFAULT_SETTINGS_TAB);
    expect(resolveSettingsTab("?gmail=denied", NO_LOG)).toBe(DEFAULT_SETTINGS_TAB);
    expect(resolveSettingsTab("?tab=team&gmail=connected", ALL)).toBe("team");
    expect(requestedSettingsTab("?gmail=")).toBeNull();
  });
  it("falls back to Business profile for nothing, unknown keys and tabs this member can't see", () => {
    expect(resolveSettingsTab("", ALL)).toBe(DEFAULT_SETTINGS_TAB);
    expect(resolveSettingsTab("?tab=wat", ALL)).toBe("organization");
    expect(resolveSettingsTab("?tab=activity", NO_LOG)).toBe("organization");
    expect(resolveSettingsTab("?tab=activity", ALL)).toBe("activity");
  });
  it("keeps the request apart from permissions, so a late-loading role can still open it", () => {
    const requested = requestedSettingsTab("?tab=activity");
    expect(pickSettingsTab(requested, NO_LOG)).toBe("organization");
    expect(pickSettingsTab(requested, ALL)).toBe("activity");
    expect(pickSettingsTab(null, ALL)).toBe("organization");
  });
});

describe("settingsTabSearch", () => {
  it("records the tab and keeps other parameters", () => {
    expect(settingsTabSearch("", "team")).toBe("?tab=team");
    expect(settingsTabSearch("?tab=team", "subscription")).toBe("?tab=subscription");
    expect(settingsTabSearch("?utm_source=x&tab=team", "preferences")).toBe("?utm_source=x&tab=preferences");
  });
  it("drops ?tab for the default tab", () => {
    expect(settingsTabSearch("?tab=team", "organization")).toBe("");
    expect(settingsTabSearch("?a=1&tab=team", "organization")).toBe("?a=1");
  });
  it("round-trips through resolveSettingsTab", () => {
    for (const t of ALL) expect(resolveSettingsTab(settingsTabSearch("", t), ALL)).toBe(t);
  });
});

describe("nextTabIndex", () => {
  it("moves with either arrow axis and wraps", () => {
    expect(nextTabIndex(0, "ArrowDown", 5)).toBe(1);
    expect(nextTabIndex(0, "ArrowRight", 5)).toBe(1);
    expect(nextTabIndex(4, "ArrowDown", 5)).toBe(0);
    expect(nextTabIndex(0, "ArrowUp", 5)).toBe(4);
    expect(nextTabIndex(2, "ArrowLeft", 5)).toBe(1);
  });
  it("jumps with Home and End, ignores other keys", () => {
    expect(nextTabIndex(3, "Home", 5)).toBe(0);
    expect(nextTabIndex(1, "End", 5)).toBe(4);
    expect(nextTabIndex(1, "Enter", 5)).toBeNull();
    expect(nextTabIndex(0, "ArrowDown", 0)).toBeNull();
  });
});

describe("tabs hidden for the one-link product (26 Nov 2026)", () => {
  it("Email hides while client finding is off; Activity shows only in a workspace with a team", async () => {
    const { visibleSettingsTabs } = await import("./settings-tabs");
    expect(visibleSettingsTabs({ canViewActivity: true, showEmail: false, hasTeam: false })).toEqual(["organization", "team", "subscription", "preferences"]);
    expect(visibleSettingsTabs({ canViewActivity: true, showEmail: false, hasTeam: true })).toEqual(["organization", "team", "subscription", "preferences", "activity"]);
    expect(visibleSettingsTabs({ canViewActivity: true })).toContain("email");
  });
});
