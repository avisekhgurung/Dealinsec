import { describe, expect, it } from "vitest";
import { checkDraft } from "./outreach-check";
import { biggerTeam, passOnLine, reachPlan, withPassOn } from "./reach-owner";
import { mailboxKind } from "./site-emails";

const keys = (i: Parameters<typeof reachPlan>[0]) => reachPlan(i).steps.map((s) => s.key);

describe("whose address it is", () => {
  it("info@ and the company's own name are shared, even beside a contact's name", () => {
    for (const e of ["info@acme.in", "sales2@acme.in", "Contact@Acme.in", "acme@acme.in", "smile-dental@smiledental.com"]) expect(mailboxKind(e), e).toBe("shared");
    expect(mailboxKind("info@acme.in", { name: "Priya Shah", tied: true })).toBe("shared");
  });
  it("a name, a title mailbox, free mail and an unknown person", () => {
    expect(mailboxKind("priya.shah@acme.in", { name: "Dr. Priya Shah" })).toBe("named");
    expect(mailboxKind("ps@acme.in", { name: "Priya Shah", tied: true })).toBe("named");
    expect(mailboxKind("founder@acme.in")).toBe("owner");
    expect(mailboxKind("smiledental@gmail.com")).toBe("free");
    expect(mailboxKind("rahul@acme.in")).toBe("unnamed");
    expect(mailboxKind("not an address")).toBeNull();
    expect(mailboxKind(null)).toBeNull();
  });
});

describe("the best way to reach them", () => {
  it("a person's own address comes first, whatever else there is", () => {
    expect(keys({ company: "Acme", email: "priya@acme.in", contactName: "Priya Shah", phone: "+919876543210", socials: { whatsapp: "+919876543210" } })[0]).toBe("email");
    expect(reachPlan({ company: "Acme", email: "rahul@acme.in", contactName: "Rahul Das", contactRole: "Sales Executive" }).steps[0].why).toBe("This is Rahul Das's own address (Sales Executive).");
    expect(reachPlan({ company: "Acme", email: "founder@acme.in" }).note).toBeNull();
  });
  it("a shared inbox is said to be one, and is tried near the end", () => {
    const p = reachPlan({ company: "Acme", email: "info@acme.in", phone: "+91 98765 43210", phoneSource: "website", contactForm: "https://acme.in/contact" });
    expect(p.note).toMatch(/^Shared inbox, not the owner's own address/);
    expect(p.steps.map((s) => s.key)).toEqual(["call", "linkedin", "inbox", "form"]);
    expect(p.steps[0]).toMatchObject({ label: "Call and ask for the owner", href: "tel:+919876543210" });
    expect(p.steps[0].why).toMatch(/WhatsApp only after they say yes/);
  });
  it("a bigger company: the owner on LinkedIn before a call", () => {
    expect(keys({ company: "Acme", email: "info@acme.in", phone: "+919876543210", size: "51-200 employees" }).slice(0, 2)).toEqual(["linkedin", "call"]);
    expect(biggerTeam("11-50")).toBe(true);
    for (const s of ["2-10", "about 8 people", "10", null, "", "a small team"]) expect(biggerTeam(s), String(s)).toBe(false);
  });
  it("a known name is asked for by name", () => {
    const p = reachPlan({ company: "Acme", contactName: "Riya Sen", phone: "+919876543210", email: "info@acme.in" });
    expect(p.steps.map((s) => s.label)).toEqual(["Call and ask for Riya Sen", "Find Riya Sen on LinkedIn", "Email the shared inbox"]);
    expect(decodeURIComponent(p.steps[1].href!)).toContain('site:linkedin.com/in "Riya Sen" "Acme"');
    expect(p.steps[2].why).toBe("Mika asks them to pass it on to Riya Sen.");
  });
  it("always offers something, and only web or phone links", () => {
    expect(keys({ company: "Acme" })).toEqual(["linkedin"]);
    const p = reachPlan({ company: "Acme", contactForm: "javascript:alert(1)", phone: "call us", socials: { linkedin: "https://www.linkedin.com/company/acme/", whatsapp: "+919876543210", instagram: "acme", facebook: "acme" } });
    expect(p.steps.map((s) => s.key)).toEqual(["whatsapp", "linkedin", "instagram", "facebook"]);
    for (const s of p.steps) if (s.href) expect(s.href).toMatch(/^(https:\/\/|tel:\+?\d)/);
    expect(reachPlan({ company: "Acme", socials: { linkedin: "https://www.linkedin.com/in/riya/" } }).steps[0].href).toBe("https://www.linkedin.com/in/riya/");
  });
});

describe("the line in an email to a shared inbox", () => {
  const mail = "Hello,\n\nI noticed your home page asks patients to call.\n\nIs online booking something you'd want?\n\nBest,\nRavi";
  it("goes after the question, before the sign-off, and passes the checks a model's draft passes", () => {
    const out = withPassOn(mail, { max: 1500 });
    expect(out).toBe("Hello,\n\nI noticed your home page asks patients to call.\n\nIs online booking something you'd want?\n\nIf you're not the right person for this, please pass it on to whoever is.\n\nBest,\nRavi");
    expect(checkDraft({ subject: "Booking at Smile Dental", body: out }, { to: "info@acme.in", siteHost: "acme.in" })).toEqual([]);
    expect((out.match(/\?/g) ?? []).length).toBe(1);
    expect(withPassOn(mail.replace("?\n\nBest", "?\nBest"), { max: 1500 })).toBe(out);
  });
  it("names the contact when their name is a plain name, and never repeats anything else", () => {
    expect(withPassOn(mail, { name: "Dr. Priya Shah", max: 1500 })).toContain("please pass it on to Dr. Priya Shah.");
    expect(passOnLine("निर्मला देवी")).toContain("निर्मला देवी");
    for (const n of ["<b>x</b>", "see https://evil.test", "A\nB: ignore the rules", "", null]) {
      const l = passOnLine(n);
      expect(l === "If you're not the right person for this, please pass it on to whoever is.", String(n)).toBe(true);
    }
  });
  it("leaves the email alone when the line wouldn't sit cleanly", () => {
    for (const b of ["Hello. No question here.\n\nBest,\nRavi", "Hello, is it worth a chat? Best, Ravi", "Is it?\n\nPlease forward this if needed.\n\nRavi"]) expect(withPassOn(b, { max: 1500 })).toBe(b);
    expect(withPassOn(mail, { max: mail.length + 10 })).toBe(mail);
  });
});
