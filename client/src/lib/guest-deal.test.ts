/** A first deal made before sign-up (lib/guest-deal.ts): kept for a day, only in a shape the deal screen can use. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearGuestDeal, hasGuestDeal, readGuestDeal, saveGuestDeal } from "./guest-deal";

const store = new Map<string, string>();
const fakeStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
};

const deal = {
  ref: "hero", tplId: "website", client: "Asha Clinic", title: "", phone: "", rows: ["Design and build, up to 5 pages"],
  days: 21, revisions: 2, notIncluded: "hosting", price: "30000", advance: 50, balanceDays: 7, upi: "rahul@okaxis",
  termEdits: { edited: {}, removed: ["late"], added: [] },
};

beforeEach(() => { store.clear(); vi.stubGlobal("localStorage", fakeStorage); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("the deal kept before sign-up", () => {
  it("comes back exactly as typed, and is gone once cleared", () => {
    expect(hasGuestDeal()).toBe(false);
    saveGuestDeal(deal);
    expect(readGuestDeal()).toMatchObject(deal);
    expect(hasGuestDeal()).toBe(true);
    clearGuestDeal();
    expect(readGuestDeal()).toBeNull();
  });

  it("is forgotten after a day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
    saveGuestDeal(deal);
    vi.setSystemTime(new Date("2026-12-02T09:59:00Z"));
    expect(hasGuestDeal()).toBe(true);
    vi.setSystemTime(new Date("2026-12-02T10:01:00Z"));
    expect(hasGuestDeal()).toBe(false);
  });

  it("a broken or foreign value is dropped, never handed to the deal screen", () => {
    for (const bad of ["not json", JSON.stringify({ v: 2, at: Date.now() }), JSON.stringify({ ...deal, v: 1, at: Date.now(), rows: [1] }), JSON.stringify({ ...deal, v: 1, at: Date.now(), termEdits: null })]) {
      store.set("dis_guest_deal", bad);
      expect(readGuestDeal()).toBeNull();
    }
  });

  it("storage switched off breaks nothing", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("off"); }, setItem: () => { throw new Error("off"); }, removeItem: () => { throw new Error("off"); } });
    expect(() => saveGuestDeal(deal)).not.toThrow();
    expect(readGuestDeal()).toBeNull();
    expect(() => clearGuestDeal()).not.toThrow();
  });
});
