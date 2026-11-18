import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canReturnTo, railFill, stepCounter, stepState } from "./onboarding-steps";
import { beginOnboardingFinish, endOnboardingFinish, isFinishingOnboarding, showsOnboarding } from "./onboarding-finish";

describe("the onboarding stepper's rules", () => {
  it("says which steps are done, current and still to do", () => {
    expect([0, 1, 2, 3].map((i) => stepState(i, 2))).toEqual(["done", "done", "current", "todo"]);
  });

  it("fills the line from the first stop to the last, never past either end", () => {
    expect([0, 1, 2, 3].map((c) => railFill(c, 4))).toEqual([0, 33, 67, 100]);
    expect(railFill(9, 4)).toBe(100);
    expect(railFill(-1, 4)).toBe(0);
    expect(railFill(0, 1)).toBe(0);
  });

  it("lets a person go back to a step they finished while the form is still open", () => {
    expect(canReturnTo(0, 2, 3)).toBe(true);
    expect(canReturnTo(1, 2, 3)).toBe(true);
    expect(canReturnTo(2, 2, 3)).toBe(false); // the step they are on is not "back"
    expect(canReturnTo(3, 2, 3)).toBe(false); // never forward
  });

  it("opens nothing behind the save: on the email step the form's answers are already stored", () => {
    expect([0, 1, 2, 3].map((i) => canReturnTo(i, 3, 3))).toEqual([false, false, false, false]);
  });

  it("counts steps in words", () => {
    expect(stepCounter(0, 4)).toBe("Step 1 of 4");
    expect(stepCounter(3, 4)).toBe("Step 4 of 4");
    expect(stepCounter(7, 4)).toBe("Step 4 of 4");
  });
});

describe("the last onboarding screen stays up after the workspace is saved", () => {
  it("shows onboarding while it is incomplete, and while its last screen is still open", () => {
    expect(showsOnboarding({ onboardingComplete: false }, false)).toBe(true);
    expect(showsOnboarding({ onboardingComplete: true }, false)).toBe(false);
    // The bug of 14 Nov 2026: complete on the server, last step never shown. This is the case that was missing.
    expect(showsOnboarding({ onboardingComplete: true }, true)).toBe(true);
    expect(showsOnboarding(null, true)).toBe(false); // nobody signed in: nothing to finish
  });

  it("is switched on and off, and a second call either way changes nothing", () => {
    expect(isFinishingOnboarding()).toBe(false);
    beginOnboardingFinish();
    beginOnboardingFinish();
    expect(isFinishingOnboarding()).toBe(true);
    endOnboardingFinish();
    endOnboardingFinish();
    expect(isFinishingOnboarding()).toBe(false);
  });

  // The two files that have to agree. Read as text, because the failure was an ORDER: the refetch ran first.
  const page = readFileSync(join(__dirname, "../pages/onboarding.tsx"), "utf8");
  const app = readFileSync(join(__dirname, "../App.tsx"), "utf8");

  it("the page says so BEFORE the signed-in user is refetched", () => {
    const begin = page.indexOf("beginOnboardingFinish();");
    const refetch = page.indexOf('invalidateQueries({ queryKey: ["/api/auth/user"] })');
    expect(begin).toBeGreaterThan(-1);
    expect(refetch).toBeGreaterThan(begin);
  });

  it("the app decides with that fact, not with the saved flag alone", () => {
    expect(app).toContain("showsOnboarding(user, finishingOnboarding)");
    expect(app).not.toMatch(/needsOnboarding = isAuthenticated && user && !user\.onboardingComplete/);
  });

  it("finishing goes to the destination and then releases the page", () => {
    // Since the email step was retired (the mailbox integration is gone), submitting the third step finishes:
    // destination first, release second, so the app renders once, already at the right page.
    const go = page.indexOf("setLocation(restoring ? postAuthDestination() : destinationFor(goal));");
    const end = page.indexOf("endOnboardingFinish();", go);
    expect(go).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(go);
  });
});
