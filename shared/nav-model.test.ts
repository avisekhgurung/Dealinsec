import { describe, expect, it } from "vitest";
import {
  NAV_ITEMS, desktopBarItems, desktopMoreSections, isMoreActive, mobileBarItems, moreSheetSections, type NavKey,
} from "./nav-model";

/** The keys lit for a route — at most one. */
const lit = (path: string): NavKey[] => NAV_ITEMS.filter((i) => i.isActive(path)).map((i) => i.key);
const OWNER = { orgRole: "OWNER", customPermissions: null };
const custom = (...perms: string[]) => ({ orgRole: "CUSTOM", customPermissions: perms });
const keys = (items: { key: NavKey }[]) => items.map((i) => i.key);

describe("the one-link menu", () => {
  it("has no client-finding tab", () => {
    expect(keys([...NAV_ITEMS])).toEqual(["home", "deals", "quotations", "agreements", "invoices", "profile", "settings"]);
  });

  it("lights each section on its own route and its sub-routes", () => {
    expect(lit("/dashboard")).toEqual(["home"]);
    expect(lit("/deals")).toEqual(["deals"]);
    expect(lit("/deals/12")).toEqual(["deals"]);
    expect(lit("/deals/12/quote")).toEqual(["quotations"]);
    expect(lit("/contracts/4/export")).toEqual(["agreements"]);
    expect(lit("/brand-invoices/9")).toEqual(["invoices"]);
    expect(lit("/settings")).toEqual(["settings"]);
  });

  it("desktop bar shows every area; the overflow menu is empty", () => {
    expect(keys(desktopBarItems(OWNER))).toEqual(["home", "deals", "quotations", "agreements", "invoices"]);
    expect(desktopMoreSections(OWNER)).toEqual([]);
  });

  it("phone bar has four places; More holds the rest, never repeating a bar item", () => {
    expect(keys(mobileBarItems(OWNER))).toEqual(["home", "deals", "quotations", "invoices"]);
    const sheet = moreSheetSections(OWNER).flatMap((s) => keys(s.items));
    expect(sheet).toEqual(["agreements", "profile", "settings"]);
    expect(isMoreActive("/contracts")).toBe(true);
    expect(isMoreActive("/deals")).toBe(false);
  });

  it("a custom role sees only the areas it has a permission in", () => {
    expect(keys(mobileBarItems(custom("invoices.create")))).toEqual(["home", "invoices"]);
  });
});
