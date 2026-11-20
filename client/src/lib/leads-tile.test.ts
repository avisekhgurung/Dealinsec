/** Home's Leads tile: the open total and every open stage, from the list's own stage counts. */
import { describe, expect, it } from "vitest";
import { OPEN_STAGES, leadsTileModel } from "@/components/leads/leads-strip";

describe("the Leads tile on Home", () => {
  it("adds up the open stages only, and lists every one in pipeline order, zero or not", () => {
    const m = leadsTileModel({ new: 7, researching: 0, qualified: 3, contacted: 2, won: 4, lost: 1 }, 17);
    expect(m.open).toBe(12);
    expect([m.won, m.lost]).toEqual([4, 1]);
    expect(m.stages.map((s) => s.stage)).toEqual([...OPEN_STAGES]);
    expect(m.stages.map((s) => s.count)).toEqual([7, 0, 3, 2, 0, 0, 0]);
    expect(m.stages.map((s) => s.label)).toContain("Qualified");
  });
  it("bars are sized against the fullest stage, and an empty stage has none", () => {
    const m = leadsTileModel({ new: 8, qualified: 2 }, 10);
    expect(m.stages.find((s) => s.stage === "new")!.share).toBe(1);
    expect(m.stages.find((s) => s.stage === "qualified")!.share).toBe(0.25);
    expect(m.stages.find((s) => s.stage === "meeting")!.share).toBe(0);
  });
  it("no leads at all is the empty state; a count that isn't a number is read as none", () => {
    expect(leadsTileModel({}, 0)).toMatchObject({ empty: true, open: 0, won: 0, lost: 0 });
    expect(leadsTileModel({ new: Number.NaN as number, won: -2 }, 3)).toMatchObject({ empty: false, open: 0, won: 0 });
  });
});
