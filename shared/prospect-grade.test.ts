/** The A/B/C grade: fit, a recent reason and a way to reach them, together; never A without a real fit check. */
import { describe, expect, it } from "vitest";
import { gradeOf, isReachable } from "./prospect-grade";

describe("gradeOf", () => {
  it("A only with a fit match, a recent reason and a way to reach them", () => {
    expect(gradeOf({ icpFit: "match", readiness: "ready", reachable: true }).grade).toBe("A");
    expect(gradeOf({ icpFit: "match", readiness: "qualified", reachable: true }).grade).toBe("A");
  });
  it("B when one of the reason or the contact is missing, or the fit is partial or unchecked", () => {
    expect(gradeOf({ icpFit: "match", readiness: "needs_evidence", reachable: true })).toEqual({ grade: "B", reason: "Missing a recent reason to reach out" });
    expect(gradeOf({ icpFit: "match", readiness: "ready", reachable: false })).toEqual({ grade: "B", reason: "Missing a way to contact them" });
    expect(gradeOf({ icpFit: "partial", readiness: "ready", reachable: true })).toEqual({ grade: "B", reason: "Fits only partly" });
    expect(gradeOf({ icpFit: "unknown", readiness: "ready", reachable: true }).reason).toMatch(/set your ideal client/);
  });
  it("C when it fits but has neither", () => {
    expect(gradeOf({ icpFit: "match", readiness: "stale", reachable: false })).toEqual({ grade: "C", reason: "Missing a recent reason to reach out and a way to contact them" });
  });
  it("X when it doesn't fit or was set aside, whatever else it has", () => {
    expect(gradeOf({ icpFit: "not_qualified", readiness: "ready", reachable: true }).grade).toBe("X");
    expect(gradeOf({ icpFit: "match", readiness: "not_a_fit", reachable: true }).grade).toBe("X");
    expect(gradeOf({ icpFit: "match", readiness: "rejected", reachable: true })).toEqual({ grade: "X", reason: "Set aside during research" });
  });
});

describe("isReachable", () => {
  it("counts a published email, a phone, a contact form or a person's email; nothing else", () => {
    expect(isReachable({ emailStatus: "company_email", phoneStatus: "none", contactForm: false })).toBe(true);
    expect(isReachable({ emailStatus: "none", phoneStatus: "company_phone", contactForm: false })).toBe(true);
    expect(isReachable({ emailStatus: "none", phoneStatus: "none", contactForm: true })).toBe(true);
    expect(isReachable({ emailStatus: "none", phoneStatus: "none", contactForm: false })).toBe(false);
  });
});
