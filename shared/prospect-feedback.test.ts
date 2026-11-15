import { describe, expect, it } from "vitest";
import { cleanReason, FEEDBACK_REASON_MAX, isProspectFeedback, normalizeFeedback, setsAside } from "./prospect-feedback";

describe("prospect feedback", () => {
  it("accepts only Keep, Maybe and Reject as new answers", () => {
    expect(["keep", "maybe", "reject"].every(isProspectFeedback)).toBe(true);
    expect(isProspectFeedback("relevant")).toBe(false);
    expect(isProspectFeedback("great")).toBe(false);
  });

  it("reads the four older values as their new meaning", () => {
    expect(normalizeFeedback("relevant")).toEqual({ value: "keep", reason: null });
    expect(normalizeFeedback("not_relevant")).toEqual({ value: "reject", reason: "Not a fit" });
    expect(normalizeFeedback("duplicate")).toEqual({ value: "reject", reason: "Duplicate" });
    expect(normalizeFeedback("already_contacted")).toEqual({ value: "reject", reason: "Already contacted" });
    expect(normalizeFeedback("great")).toBeNull();
  });

  it("keeps the person's reason, tidied and capped", () => {
    expect(normalizeFeedback("reject", "  too   big\nfor us ")).toEqual({ value: "reject", reason: "too big for us" });
    expect(cleanReason("x".repeat(500))).toHaveLength(FEEDBACK_REASON_MAX);
    expect(cleanReason("   ")).toBeNull();
    expect(cleanReason(42)).toBeNull();
  });

  it("only a Reject sets a company aside", () => {
    expect(setsAside({ value: "reject", reason: null })).toBe(true);
    expect(setsAside({ value: "maybe", reason: null })).toBe(false);
    expect(setsAside({ value: "keep", reason: null })).toBe(false);
    expect(setsAside(null)).toBe(false);
    expect(setsAside(normalizeFeedback("duplicate"))).toBe(true);
  });
});
