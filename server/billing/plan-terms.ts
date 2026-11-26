/**
 * What a paid month is worth when a workspace changes plan or is refunded. Pure, so every case can be tested; the SQL
 * that grants (server/storage.ts activateProPlan) applies the same rules in one UPDATE.
 *
 *  - Same plan again: the new month starts when the paid time ends.
 *  - Moving up: the time left carries over at its VALUE (by price), then the new month is added. Day for day, ten Pro
 *    months and one Agency month would be eleven months of Agency.
 *  - A payment for a lower plan that lands on a higher one (an order opened before moving up) never downgrades it: the
 *    paid days are added at their value.
 *  - A full refund takes back what is left of THAT month and nothing else: other paid months stay, a month already over
 *    has nothing to take, and when the refunded month was the only reason for the higher plan, what remains goes back
 *    to the plan it was bought as, at its value.
 */
export type PaidTier = "starter" | "pro" | "agency";
export type PlanPrices = Readonly<Record<PaidTier, number>>;
export const PAID_TIERS: readonly PaidTier[] = ["starter", "pro", "agency"];
export const tierRank = (t: PaidTier): number => PAID_TIERS.indexOf(t);
export const isPaidTier = (v: unknown): v is PaidTier => typeof v === "string" && (PAID_TIERS as readonly string[]).includes(v);
/** The list prices, for callers that don't read the live ones (server/razorpayClient.ts planPrices). */
export const LIST_PRICES: PlanPrices = { starter: 299, pro: 999, agency: 2999 };

/** One day of `from` in days of a plan at or above it, by price. Never worth more than a day. */
export const dayValue = (from: PaidTier, to: PaidTier, prices: PlanPrices): number => (from === to ? 1 : Math.min(1, prices[from] / prices[to]));

const DAY = 86_400_000;

/** A completed order that bought plan time, and when it was applied. */
export interface TermOrder { orderId: string; tier: PaidTier; days: number; at: number }
export interface TermSegment { orderId: string; tier: PaidTier; start: number; end: number }

/** The plan these orders add up to, and the stretch of time each one pays for. */
export function replayTerms(orders: readonly TermOrder[], prices: PlanPrices): { tier: PaidTier | null; end: number; segments: TermSegment[] } {
  let tier: PaidTier | null = null, end = 0;
  let segments: TermSegment[] = [];
  for (const o of [...orders].sort((a, b) => a.at - b.at)) {
    const now = o.at;
    let start = now, length = o.days * DAY;
    if (tier && end > now) {
      if (tierRank(o.tier) > tierRank(tier)) {
        const v = dayValue(tier, o.tier, prices), carry = (t: number) => (t <= now ? t : now + (t - now) * v);
        segments = segments.map((s) => ({ ...s, start: carry(s.start), end: carry(s.end) }));
        end = carry(end);
        tier = o.tier;
      } else length *= dayValue(o.tier, tier, prices);
      start = end;
    } else tier = o.tier;
    segments.push({ orderId: o.orderId, tier: o.tier, start, end: start + length });
    end = start + length;
  }
  return { tier, end, segments };
}

/** A stored expiry within this of what the orders add up to is explained by them (the grant and the order's own time are written moments apart). */
const EXPLAINED_WITHIN_MS = 10 * 60_000;

/**
 * The plan after fully refunding one order, or null when that month is already over (nothing to take back). `orders`
 * includes the refunded one. A plan with time the orders don't explain (a grant by hand) only has the refunded month's
 * unused time taken off; its plan is left alone.
 */
export function planAfterRefund(o: { orders: readonly TermOrder[]; refunded: string; plan: PaidTier; expiresAt: number; now: number; prices: PlanPrices }): { plan: PaidTier | "free"; expiresAt: number } | null {
  const r = replayTerms(o.orders, o.prices);
  const mine = r.segments.find((s) => s.orderId === o.refunded);
  const unused = mine ? mine.end - Math.max(mine.start, o.now) : 0;
  if (unused <= 0 || o.expiresAt <= o.now) return null;
  const expiresAt = o.expiresAt - unused;
  if (expiresAt <= o.now + 60_000) return { plan: "free", expiresAt: Math.min(expiresAt, o.now) };
  const explained = r.tier === o.plan && Math.abs(r.end - o.expiresAt) <= EXPLAINED_WITHIN_MS;
  const top = r.segments.filter((s) => s.orderId !== o.refunded && s.end > o.now).map((s) => s.tier).sort((a, b) => tierRank(b) - tierRank(a))[0];
  if (explained && top && tierRank(top) < tierRank(o.plan)) return { plan: top, expiresAt: o.now + (expiresAt - o.now) / dayValue(top, o.plan, o.prices) };
  return { plan: o.plan, expiresAt };
}

/** Extra seats share one end date. Buying more while a pack runs keeps every seat-day paid for: the pooled seat-days
 *  are spread over all the seats (a pack bought on the last day used to be worth that one day). */
export function pooledSeats(now: number, seats: number, endsAt: number | null, qty: number, days: number): { seats: number; endsAt: number } {
  const left = endsAt !== null && endsAt > now && seats > 0 ? seats * (endsAt - now) : 0;
  const held = left > 0 ? seats : 0;
  return { seats: held + qty, endsAt: now + (left + qty * days * DAY) / (held + qty) };
}

/** The pack after refunding `qty` seats bought for `days`: those seats and their seat-days come off, never below nothing. */
export function seatsAfterRefund(now: number, seats: number, endsAt: number | null, qty: number, days: number): { seats: number; endsAt: number | null } {
  if (endsAt === null || endsAt <= now) return { seats: Math.max(0, seats - qty), endsAt };
  const kept = seats - qty, left = seats * (endsAt - now) - qty * days * DAY;
  return kept > 0 && left > 0 ? { seats: kept, endsAt: now + left / kept } : { seats: 0, endsAt: now };
}
