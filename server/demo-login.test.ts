import { describe, it, expect } from "vitest";
import { demoLoginEmail, demoGuestBlocked, demoGuestGuard } from "./demo-login";

describe("demoLoginEmail", () => {
  it("is off unless a valid email is set", () => {
    expect(demoLoginEmail({})).toBeNull();
    expect(demoLoginEmail({ DEMO_LOGIN_EMAIL: "" })).toBeNull();
    expect(demoLoginEmail({ DEMO_LOGIN_EMAIL: "not-an-email" })).toBeNull();
    expect(demoLoginEmail({ DEMO_LOGIN_EMAIL: "  Demo@Example.com " })).toBe("demo@example.com");
  });
});

describe("demoGuestBlocked", () => {
  it("never blocks reads", () => {
    expect(demoGuestBlocked("GET", "/api/profile")).toBe(false);
    expect(demoGuestBlocked("GET", "/api/org/members")).toBe(false);
  });

  it("blocks account, team, money, mailbox and admin writes", () => {
    for (const [m, p] of [
      ["DELETE", "/api/account"],
      ["PATCH", "/api/profile"],
      ["POST", "/api/profile/signature"],
      ["PATCH", "/api/org"],
      ["POST", "/api/org/invitations"],
      ["DELETE", "/api/org/members/abc"],
      ["POST", "/api/invitations/tok/accept"],
      ["POST", "/api/integrations/mail/smtp"],
      ["POST", "/api/payments/razorpay/order"],
      ["PUT", "/api/admin/config/x"],
      ["PATCH", "/api/agent/settings"],
      ["POST", "/api/profile?x=1"],
    ] as const) {
      expect(demoGuestBlocked(m, p), `${m} ${p}`).toBe(true);
    }
  });

  it("lets the product itself work", () => {
    for (const [m, p] of [
      ["POST", "/api/outbound/runs"],
      ["POST", "/api/leads"],
      ["POST", "/api/deals"],
      ["POST", "/api/agent/sessions"],
      ["POST", "/api/auth/logout"],
      ["POST", "/api/profiles-are-not-profile"],
    ] as const) {
      expect(demoGuestBlocked(m, p), `${m} ${p}`).toBe(false);
    }
  });
});

describe("demoGuestGuard", () => {
  const run = (session: any, method: string, url: string) => {
    let status = 0, body: any = null, nexted = false;
    const res = { status(s: number) { status = s; return this; }, json(b: any) { body = b; return this; } };
    demoGuestGuard({ session, method, originalUrl: url }, res, () => { nexted = true; });
    return { status, body, nexted };
  };

  it("refuses a demo session's blocked write", () => {
    const r = run({ demoGuest: true, userId: "u" }, "PATCH", "/api/profile");
    expect(r.nexted).toBe(false);
    expect(r.status).toBe(403);
    expect(r.body.code).toBe("DEMO_READ_ONLY");
  });

  it("lets the owner's normal session through", () => {
    expect(run({ userId: "u" }, "PATCH", "/api/profile").nexted).toBe(true);
    expect(run(undefined, "PATCH", "/api/profile").nexted).toBe(true);
  });
});
