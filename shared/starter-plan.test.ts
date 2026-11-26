/** The Starter tier (22 Nov 2026): below Pro in everything a plan gates, above Free in everything it sells. */
import { describe, expect, it } from "vitest";
import { getSubscriptionStatus, getSubscriptionType, hasActivePro, hasActiveStarter, hasProAccess } from "./schema-values";
import { FREE_SAVED_LEADS, OUTBOUND_ALLOWANCE_DEFAULTS as OB, STARTER_SAVED_LEADS, savedLeadLimit } from "./outbound-plans";
import { LEAGUE_ALLOWANCE_DEFAULTS as LG } from "./ai-league";
import { getSeatLimit } from "./permissions";
import { PRICING } from "./product-facts";
import { leagueAllowance } from "../server/ai-league/limits";
import { outboundAllowance } from "../server/outbound/limits";
import { planPrices } from "../server/razorpayClient";
import { dayValue } from "../server/billing/plan-terms";

const future = new Date(Date.now() + 10 * 86_400_000), past = new Date(Date.now() - 86_400_000);

describe("the Starter plan", () => {
  it("is a plan of its own: never Pro, and Free again once it ends", () => {
    const on = { plan: "starter", planTerm: "monthly", planExpiresAt: future }, off = { ...on, planExpiresAt: past };
    expect([hasActiveStarter(on), hasActivePro(on), hasProAccess(on)]).toEqual([true, false, false]);
    expect([hasActiveStarter(off), hasActivePro(off)]).toEqual([false, false]);
    expect([getSubscriptionType(on), getSubscriptionStatus(on)]).toEqual(["STARTER_MONTHLY", "ACTIVE"]);
    expect([getSubscriptionType(off), getSubscriptionStatus(off)]).toEqual(["FREE", "EXPIRED"]);
    expect(hasActiveStarter({ plan: "pro", planExpiresAt: future })).toBe(false);
    expect(getSubscriptionStatus({ plan: "agency", planExpiresAt: past })).toBe("EXPIRED");
  });

  it("has one seat", () => {
    expect(getSeatLimit({ plan: "starter", planExpiresAt: future })).toBe(1);
  });

  it("sits between Free and Pro on every allowance the server enforces", () => {
    for (const f of ["monthlySearches", "monthlyLists", "monthlyProspects", "monthlyDrafts", "monthlySends"] as const) {
      expect(outboundAllowance("starter")[f], f).toBe(OB.starter[f]);
      expect(OB.starter[f], f).toBeGreaterThan(OB.free[f]);
      expect(OB.starter[f], f).toBeLessThan(OB.pro[f]);
    }
    expect(leagueAllowance("starter", {}).monthlyRuns).toBe(LG.starter.monthlyRuns);
    expect(LG.starter.monthlyRuns).toBeGreaterThan(LG.free.monthlyRuns);
    expect(LG.starter.monthlyRuns).toBeLessThan(LG.pro.monthlyRuns);
    expect([savedLeadLimit("free"), savedLeadLimit("starter"), savedLeadLimit("pro"), savedLeadLimit("agency"), savedLeadLimit("unlimited")]).toEqual([FREE_SAVED_LEADS, STARTER_SAVED_LEADS, null, null, null]);
  });

  it("costs less than Pro, and never less per researched lead than Pro charges", () => {
    expect(PRICING.starterMonthlyInr).toBeLessThan(PRICING.proMonthlyInr);
    expect(Math.round(PRICING.starterMonthlyInr / OB.starter.monthlyProspects)).toBeGreaterThanOrEqual(Math.round(PRICING.proMonthlyInr / OB.pro.monthlyProspects));
  });

  it("a Starter day is worth its price in days of the higher plans, never more than a day", () => {
    const p = planPrices();
    expect(dayValue("starter", "pro", p)).toBeGreaterThan(0); expect(dayValue("starter", "pro", p)).toBeLessThan(1);
    expect(dayValue("starter", "agency", p)).toBeLessThan(dayValue("starter", "pro", p));
  });
});
