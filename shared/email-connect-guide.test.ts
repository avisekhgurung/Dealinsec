/** The connect guides: every kind has steps, links are Google's / Zoho's own pages, and the password is cleaned right. */
import { describe, expect, it } from "vitest";
import { EMAIL_GUIDES, FOLLOW_UP_STEPS, FOLLOW_UP_SUMMARY, SENDING_PROMISES, cleanPassword, emailGuide, guideForAddress } from "./email-connect-guide";
import { DEFAULT_FOLLOWUP_GAPS } from "./followup-policy";

describe("email connect guides", () => {
  it("offers Gmail, Zoho, business email and other, each with steps and a way out when it fails", () => {
    expect(EMAIL_GUIDES.map((g) => g.key)).toEqual(["gmail", "zoho", "business", "other"]);
    for (const g of EMAIL_GUIDES) { expect(g.steps.length).toBeGreaterThan(1); expect(g.ifItFails).toBeTruthy(); }
  });
  it("links only to the provider's own https pages", () => {
    const links = EMAIL_GUIDES.flatMap((g) => g.steps.map((s) => s.link?.href).filter(Boolean)) as string[];
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(l).toMatch(/^https:\/\/(myaccount\.google\.com|accounts\.zoho\.in)\//);
  });
  it("fills in Gmail's and Zoho India's servers, and says Microsoft addresses can't connect", () => {
    expect(emailGuide("gmail")).toMatchObject({ host: "smtp.gmail.com", port: 465 });
    expect(emailGuide("zoho")).toMatchObject({ host: "smtp.zoho.in", port: 465 });
    expect(emailGuide("other").steps.map((s) => s.text).join(" ")).toMatch(/Outlook, Hotmail and Microsoft 365 addresses can't be connected/);
  });
  it("knows the guide from the address where it can", () => {
    expect(guideForAddress("Ravi@Gmail.com")).toBe("gmail");
    expect(guideForAddress("me@zohomail.in")).toBe("zoho");
    expect(guideForAddress("me@hotmail.com")).toBe("other");
    expect(guideForAddress("me@pixelcraft.in")).toBeNull();
    expect(guideForAddress("nope")).toBeNull();
  });
  it("drops the spaces Google shows in an app password, and nothing else's", () => {
    expect(cleanPassword("abcd efgh ijkl mnop", emailGuide("gmail"))).toBe("abcdefghijklmnop");
    expect(cleanPassword("my pass word", emailGuide("business"))).toBe("my pass word");
  });
  it("promises one-press sending, the server's own daily limit, and no inbox reading", () => {
    const p = SENDING_PROMISES(30).join(" ");
    expect(p).toMatch(/only when you press Send/);
    expect(p).toMatch(/At most 30 emails a day/);
    expect(p).toMatch(/never reads your inbox/);
    expect(SENDING_PROMISES(null).join(" ")).not.toMatch(/At most/);
  });

  it("says how follow-ups work, with the server's own timing, and that nothing sends itself", () => {
    expect(SENDING_PROMISES(30).join(" ")).toMatch(/Follow-ups are written for you, never sent by themselves: at most two/);
    const steps = FOLLOW_UP_STEPS.map((s) => `${s.title} ${s.text}`).join(" ");
    const [first, second] = DEFAULT_FOLLOWUP_GAPS;
    expect(DEFAULT_FOLLOWUP_GAPS).toHaveLength(2);
    for (const t of [steps, FOLLOW_UP_SUMMARY]) {
      expect(t).toContain(`${first} working days`);
      expect(t).toContain(`${second} working days`);
      expect(t).toMatch(/They replied/);
      expect(t).not.toMatch(/automatically|by itself sends|auto-send/i);
    }
    expect(steps).toMatch(/can't read your inbox/);
  });
});
