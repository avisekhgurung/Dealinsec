import { describe, it, expect } from "vitest";
import { clientFacingName, isAutoWorkspaceName, upiPayeeName } from "./issuer-name";

describe("the name a client sees", () => {
  it("uses the business name when one was typed", () => {
    expect(clientFacingName({ firstName: "Rahul", lastName: "Sharma", email: "r@x.in" }, "Rahul Designs")).toBe("Rahul Designs");
  });
  it("falls back to the person's name for the automatic workspace name", () => {
    expect(isAutoWorkspaceName("Rahul's Workspace")).toBe(true);
    expect(clientFacingName({ firstName: "Rahul", lastName: "Sharma", email: "r@x.in" }, "Rahul's Workspace")).toBe("Rahul Sharma");
    expect(clientFacingName({ firstName: "Rahul", lastName: null, email: "r@x.in" }, null)).toBe("Rahul");
  });
  it("never makes an email the UPI payee", () => {
    expect(upiPayeeName(null, "r@x.in")).toBeNull();
    expect(upiPayeeName("", "Rahul Designs")).toBe("Rahul Designs");
    expect(upiPayeeName("R Sharma", "Rahul Designs")).toBe("R Sharma");
  });
});
