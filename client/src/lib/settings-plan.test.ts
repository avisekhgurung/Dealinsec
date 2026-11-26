import { describe, expect, it } from "vitest";
import { settingsPlan } from "./settings-plan";

const future = new Date(Date.now() + 10 * 86_400_000).toISOString();
const past = new Date(Date.now() - 10 * 86_400_000).toISOString();

describe("settingsPlan", () => {
  it("names Agency as Agency, not Free", () => {
    expect(settingsPlan({ ownerPlan: "starter", ownerPlanExpiresAt: future })).toMatchObject({ kind: "starter", label: "Starter", until: future });
    expect(settingsPlan({ ownerPlan: "agency", ownerPlanExpiresAt: future })).toMatchObject({ kind: "agency", label: "Agency", until: future });
  });
  it("names an active Pro", () => {
    expect(settingsPlan({ ownerPlan: "pro", ownerPlanExpiresAt: future })).toMatchObject({ kind: "pro", label: "Pro", until: future, endedOn: null });
  });
  it("treats a lapsed paid plan as Free and says when it ended", () => {
    expect(settingsPlan({ ownerPlan: "pro", ownerPlanExpiresAt: past })).toEqual({ kind: "free", label: "Free", until: null, endedOn: past });
    expect(settingsPlan({ ownerPlan: "agency", ownerPlanExpiresAt: past }).kind).toBe("free");
    expect(settingsPlan({ ownerPlan: "starter", ownerPlanExpiresAt: past })).toMatchObject({ kind: "free", endedOn: past });
  });
  it("shows a trial with its end date", () => {
    expect(settingsPlan({ ownerPlan: "free", ownerOnTrial: true, ownerTrialEndsAt: future })).toMatchObject({ kind: "trial", until: future });
  });
  it("is Free with nothing set", () => {
    expect(settingsPlan({})).toEqual({ kind: "free", label: "Free", until: null, endedOn: null });
  });
});
