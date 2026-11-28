import { describe, expect, it } from "vitest";
import { agreementNameFor } from "./deal-link";

describe("agreement name (28 Nov 2026 audit: 'Asha Clinic - Website for Asha Clinic')", () => {
  it("doesn't repeat the client when the title already names them", () => {
    expect(agreementNameFor("Asha Clinic", "Website for Asha Clinic")).toBe("Website for Asha Clinic");
    expect(agreementNameFor("asha clinic", "Logo for ASHA CLINIC")).toBe("Logo for ASHA CLINIC");
  });
  it("names the client first otherwise", () => {
    expect(agreementNameFor("Acme", "Logo")).toBe("Acme - Logo");
    expect(agreementNameFor("Acme", "")).toBe("Acme");
    expect(agreementNameFor("", "Logo")).toBe("Logo");
  });
});
