import { vi, describe, expect, it } from "vitest";
// The deal-first bars (shared/flags.ts CLIENT_FINDER_HIDDEN, 26 Nov 2026). nav-model.test.ts pins the finding-first ones.
vi.mock("./flags", async (orig) => ({ ...(await orig() as object), CLIENT_FINDER_HIDDEN: true, DEAL_SUITE_HIDDEN: false }));
import { NAV_ITEMS, ALL_NAV_ITEMS, desktopBarItems, desktopMoreSections, mobileBarItems, moreSheetSections } from "./nav-model";
import { destinationFor } from "./getting-started";
import { modeForPath } from "./work-mode";

const OWNER = { orgRole: "OWNER", customPermissions: null };
const keys = (items: { key: string }[]) => items.map((i) => i.key);

describe("deal-first navigation", () => {
  it("has no finding tab anywhere", () => {
    expect(keys([...NAV_ITEMS])).not.toEqual(expect.arrayContaining(["outbound"]));
    for (const k of ["league", "outbound", "leads"]) expect(NAV_ITEMS.some((i) => i.key === k), k).toBe(false);
  });

  it("desktop bar: Home and the four deal pages, nothing behind a menu", () => {
    expect(keys(desktopBarItems(OWNER))).toEqual(["home", "deals", "quotations", "agreements", "invoices"]);
    expect(desktopMoreSections(OWNER)).toEqual([]);
  });

  it("phone bar: Home, Deals, Quotes, Invoices; More holds Agreements and the account", () => {
    expect(keys(mobileBarItems(OWNER))).toEqual(["home", "deals", "quotations", "invoices"]);
    expect(moreSheetSections(OWNER).flatMap((s) => keys(s.items))).toEqual(["agreements", "profile", "settings"]);
  });

  it("an invoices-only role still gets a bar without gaps", () => {
    const bar = keys(mobileBarItems({ orgRole: "CUSTOM", customPermissions: ["invoices.create"] }));
    expect(bar[0]).toBe("home");
    expect(bar).not.toContain(undefined);
  });

  it("new accounts land on the quick New deal, whatever goal they picked", () => {
    for (const g of [null, "find_clients", "manage_deals", "get_paid"] as const) expect(destinationFor(g as any)).toBe("/deals/new");
  });

  it("finding pages still belong to finding (route ownership reads every item, shown or not)", () => {
    expect(ALL_NAV_ITEMS.some((i) => i.key === "outbound")).toBe(true);
    expect(modeForPath("/outbound")).toBe("find");
  });
});
