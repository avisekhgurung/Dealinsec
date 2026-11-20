import { describe, expect, it } from "vitest";
import { FOLLOW_UP_COUNT, daysSince, followUpCopy, followUpState, type FollowUpEmail } from "./follow-up-state";

const sent = (id: number, day: number, repliedAt: string | null = null): FollowUpEmail => ({ id, status: "sent", sentAt: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`, repliedAt });
const draft = (id: number): FollowUpEmail => ({ id, status: "draft", sentAt: null, repliedAt: null });

describe("followUpState", () => {
  it("the sequence is two follow-ups, as the server plans it", () => {
    expect(FOLLOW_UP_COUNT).toBe(2);
  });

  it("says nothing before the first email is sent", () => {
    expect(followUpState(draft(1), [draft(1)], null)).toBeNull();
    expect(followUpState(null, [], null)).toBeNull();
  });

  it("after the first email: follow-up 1 planned for the server's date", () => {
    const s = followUpState(sent(1, 2), [sent(1, 2)], { state: "due_later", label: "", dueAt: "2026-11-05T10:00:00.000Z", waiting: false });
    expect(s).toEqual({ kind: "planned", step: 1, of: 2, dueAt: "2026-11-05T10:00:00.000Z", lastSentAt: "2026-11-02T10:00:00.000Z", lastSentId: 1 });
  });

  it("a follow-up draft waiting is follow-up 1, then 2", () => {
    const view = { state: "to_review" as const, label: "", dueAt: null, waiting: true };
    expect(followUpState(draft(2), [sent(1, 2), draft(2)], view)).toMatchObject({ kind: "ready", step: 1, of: 2, lastSentId: 1 });
    expect(followUpState(draft(3), [sent(1, 2), sent(2, 5), draft(3)], view)).toMatchObject({ kind: "ready", step: 2, lastSentId: 2 });
  });

  it("a draft of the person's own after a send is not called a follow-up", () => {
    expect(followUpState(draft(2), [sent(1, 2), draft(2)], null)).toBeNull();
  });

  it("a recorded reply wins over everything", () => {
    const s = followUpState(sent(2, 5), [sent(1, 2, "2026-11-06T09:00:00.000Z"), sent(2, 5)], { state: "due_later", label: "", dueAt: null, waiting: false });
    expect(s).toEqual({ kind: "replied", repliedAt: "2026-11-06T09:00:00.000Z", lastSentId: 2 });
  });

  it("after both follow-ups: over, all sent; stopped early: over, not all sent", () => {
    expect(followUpState(sent(3, 10), [sent(1, 2), sent(2, 5), sent(3, 10)], null)).toEqual({ kind: "over", allSent: true, lastSentId: 3 });
    expect(followUpState(sent(1, 2), [sent(1, 2)], null)).toEqual({ kind: "over", allSent: false, lastSentId: 1 });
  });
});

describe("followUpCopy", () => {
  const now = new Date("2026-11-05T12:00:00.000Z");
  it("ready: days since the last email, and the last one says so", () => {
    expect(followUpCopy({ kind: "ready", step: 1, of: 2, lastSentAt: "2026-11-02T10:00:00.000Z", lastSentId: 1 }, "ABC Dental", now))
      .toEqual({ title: "Follow-up 1 of 2 is ready", note: expect.stringContaining("3 days since your last email, no reply is recorded from ABC Dental") });
    expect(followUpCopy({ kind: "ready", step: 2, of: 2, lastSentAt: null, lastSentId: 1 }, "ABC Dental", now).note).toContain("This is the last one.");
  });
  it("planned: never claims to send by itself, and says why 'They replied' matters", () => {
    const c = followUpCopy({ kind: "planned", step: 1, of: 2, dueAt: "2026-11-05T10:00:00.000Z", lastSentAt: null, lastSentId: 1 }, "ABC Dental", now);
    expect(c.title).toMatch(/^Follow-up 1 of 2 planned for /);
    expect(c.note).toContain("Nothing goes out by itself");
    expect(c.note).toContain("They replied");
  });
});

describe("daysSince", () => {
  const now = new Date("2026-11-05T12:00:00.000Z");
  it("reads as people say it", () => {
    expect(daysSince("2026-11-05T08:00:00.000Z", now)).toBe("today");
    expect(daysSince("2026-11-04T08:00:00.000Z", now)).toBe("1 day");
    expect(daysSince("2026-11-01T08:00:00.000Z", now)).toBe("4 days");
    expect(daysSince(null, now)).toBeNull();
    expect(daysSince("2026-11-09T08:00:00.000Z", now)).toBeNull();
  });
});
