import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { signupClosed } from "./signup-closed";

describe("SIGNUP_CLOSED", () => {
  it("is open unless the setting says closed", () => {
    for (const v of [undefined, "", "false", "0", "no", "off", "maybe"]) expect([v, signupClosed({ SIGNUP_CLOSED: v })]).toEqual([v, false]);
    for (const v of ["true", "TRUE", " true ", "1", "yes", "on"]) expect([v, signupClosed({ SIGNUP_CLOSED: v })]).toEqual([v, true]);
  });

  it("the sign-up route checks it before anything else is read or created", () => {
    const src = readFileSync("server/auth.ts", "utf8");
    const route = src.slice(src.indexOf('app.post("/api/auth/signup"'));
    const check = route.indexOf("signupClosed()");
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(route.indexOf("req.body"));
    expect(check).toBeLessThan(route.indexOf("createOrganization"));
  });
});
