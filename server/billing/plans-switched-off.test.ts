import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

// Found in the 27 Nov 2026 audit: with the client finder switched off, Settings still sold Pro (₹999) and /wallet
// still sold search and AI-draft packs, and the order route took the order. Plans and packs only buy client-finder
// allowances, so while the finder is off no new order may start. (The route needs a database to call, so this reads
// its source; the settings tab and /wallet redirect are covered in shared/settings-tabs.test.ts and App.tsx.)
describe("plans and top-ups while the client finder is off", () => {
  const routes = readFileSync(new URL("../routes.ts", import.meta.url), "utf8");
  const start = routes.indexOf('app.post("/api/payments/razorpay/order"');
  const head = routes.slice(start, start + 900);

  it("the flag is on, so this guard matters", () => {
    expect(CLIENT_FINDER_HIDDEN).toBe(true);
  });

  it("the order route refuses before anything is priced or created", () => {
    expect(start).toBeGreaterThan(0);
    const guard = head.indexOf("if (CLIENT_FINDER_HIDDEN)");
    expect(guard).toBeGreaterThan(0);
    expect(head.slice(guard, guard + 200)).toContain("410");
    expect(guard).toBeLessThan(head.indexOf("resolveSku") === -1 ? Infinity : head.indexOf("resolveSku"));
    expect(guard).toBeLessThan(head.indexOf("isRazorpayConfigured"));
  });

  it("the app sends /wallet home instead of showing buy buttons", () => {
    const app = readFileSync(new URL("../../client/src/App.tsx", import.meta.url), "utf8");
    expect(app).toMatch(/path="\/wallet">\{CLIENT_FINDER_HIDDEN \? <Redirect to="\/dashboard" \/>/);
  });
});
