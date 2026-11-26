/** What a paid month is worth across plan changes and refunds (plan-terms.ts), and extra-seat packs. */
import { describe, expect, it } from "vitest";
import { dayValue, LIST_PRICES as P, planAfterRefund, pooledSeats, replayTerms, seatsAfterRefund, type PaidTier, type TermOrder } from "./plan-terms";

const DAY = 86_400_000, T0 = Date.UTC(2026, 10, 1);
const order = (orderId: string, tier: PaidTier, day = 0, days = 31): TermOrder => ({ orderId, tier, days, at: T0 + day * DAY });
const days = (end: number, from = 0) => (end - T0) / DAY - from;
const V = 299 / 999, VA = 299 / 2999, PA = 999 / 2999;
const refund = (orders: TermOrder[], refunded: string, nowDay = 0, over: { plan?: PaidTier; expiresAt?: number } = {}) => {
  const r = replayTerms(orders, P);
  const out = planAfterRefund({ orders, refunded, plan: over.plan ?? r.tier!, expiresAt: over.expiresAt ?? r.end, now: T0 + nowDay * DAY, prices: P });
  return out && { plan: out.plan, days: Math.round(days(out.expiresAt, nowDay) * 100) / 100 };
};
const r2 = (n: number) => Math.round(n * 100) / 100;

describe("changing plan", () => {
  it("the same plan stacks; a lapsed one starts again from the payment", () => {
    expect(days(replayTerms([order("a", "pro"), order("b", "pro", 10)], P).end)).toBeCloseTo(62);
    expect(days(replayTerms([order("a", "pro"), order("b", "pro", 40)], P).end)).toBeCloseTo(71);
  });
  it("time left carries up at its value, never day for day: ten Pro months and one Agency month are not eleven Agency months", () => {
    const ten = Array.from({ length: 10 }, (_, i) => order(`p${i}`, "pro"));
    const r = replayTerms([...ten, order("ag", "agency")], P);
    expect([r.tier, r2(days(r.end))]).toEqual(["agency", r2(31 + 310 * PA)]);
  });
  it("a lower payment landing on a higher plan adds its value and never downgrades", () => {
    const r = replayTerms([order("ag", "agency"), order("p", "pro")], P);
    expect([r.tier, r2(days(r.end))]).toEqual(["agency", r2(31 + 31 * PA)]);
  });
  it("a day is never worth more than a day, whatever the prices", () => {
    expect(dayValue("starter", "pro", { starter: 999, pro: 299, agency: 1 })).toBe(1);
  });
});

describe("full refunds take back what is left of that month, and nothing else", () => {
  it("the only month: back to free", () => expect(refund([order("a", "pro")], "a")).toMatchObject({ plan: "free" }));
  it("one of two months leaves the other", () => expect(refund([order("a", "pro"), order("b", "pro")], "a")).toEqual({ plan: "pro", days: 31 }));
  it("day 35 of two stacked months: refunding the first (already over) takes nothing, refunding the second takes its 27 days", () => {
    const o = [order("a", "pro"), order("b", "pro")];
    expect(refund(o, "a", 35)).toBeNull();
    expect(refund(o, "b", 35)).toMatchObject({ plan: "free" });
  });
  it("a month that lapsed before a new one was bought is never taken from the new one", () => expect(refund([order("a", "pro"), order("b", "pro", 40)], "a", 41)).toBeNull());
  it("Pro, then Agency: refunding Agency goes back to the Pro month; refunding Pro keeps the whole Agency month", () => {
    const o = [order("p", "pro"), order("ag", "agency")];
    expect(refund(o, "ag")).toEqual({ plan: "pro", days: 31 });
    expect(refund(o, "p")).toEqual({ plan: "agency", days: 31 });
  });
  it("Starter, then Pro on day 20: refunding Pro goes back to the 11 Starter days left; refunding Starter keeps the Pro month", () => {
    const o = [order("s", "starter"), order("p", "pro", 20)];
    expect(refund(o, "p", 20)).toEqual({ plan: "starter", days: 11 });
    expect(refund(o, "s", 20)).toEqual({ plan: "pro", days: 31 });
  });
  it("all three, refunding the top one steps down to the next", () => {
    const o = [order("s", "starter"), order("p", "pro"), order("ag", "agency")];
    const left = refund(o, "ag")!;
    expect(left.plan).toBe("pro");
    expect(left.days).toBeCloseTo((31 * V + 31), 1);
    expect(31 * VA).toBeLessThan(31 * V);
  });
  it("time granted by hand is kept: only the refunded month comes off, and the plan stays", () => {
    expect(refund([order("p", "pro"), order("ag", "agency")], "ag", 0, { plan: "agency", expiresAt: T0 + 400 * DAY })).toEqual({ plan: "agency", days: 369 });
  });
  it("an order that never applied has nothing to take", () => expect(refund([order("a", "pro")], "other")).toBeNull());
});

describe("extra seats", () => {
  it("a new or lapsed pack lasts its month", () => {
    expect(pooledSeats(T0, 0, null, 2, 31)).toEqual({ seats: 2, endsAt: T0 + 31 * DAY });
    expect(pooledSeats(T0, 5, T0 - DAY, 2, 31)).toEqual({ seats: 2, endsAt: T0 + 31 * DAY });
  });
  it("adding to a running pack keeps every seat-day paid for", () => {
    const p = pooledSeats(T0, 2, T0 + DAY, 2, 31);
    expect(p.seats).toBe(4);
    expect((p.seats * (p.endsAt - T0)) / DAY).toBeCloseTo(2 * 1 + 2 * 31);
  });
  it("a refund takes those seats and their seat-days off, and buying then refunding gains nothing", () => {
    const p = pooledSeats(T0, 2, T0 + 10 * DAY, 2, 31);
    const back = seatsAfterRefund(T0, p.seats, p.endsAt, 2, 31);
    expect(back.seats).toBe(2); expect(days(back.endsAt!)).toBeCloseTo(10);
    expect(seatsAfterRefund(T0, 2, T0 + 5 * DAY, 2, 31)).toEqual({ seats: 0, endsAt: T0 });
  });
});
