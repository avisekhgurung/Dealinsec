import { describe, expect, it } from "vitest";
import { classifySiteEmails, decodeCfEmail, emailsInHtml, emailsInText, nameParts, personMatch, usableEmailStatus } from "./site-emails";

const cf = (email: string, key = 0x42) => key.toString(16).padStart(2, "0") + Array.from(email).map((c) => (c.charCodeAt(0) ^ key).toString(16).padStart(2, "0")).join("");

describe("emailsInHtml", () => {
  it("reads mailto links, visible text, structured data and Cloudflare-protected addresses", () => {
    const html = `<html><head><script type="application/ld+json">{"@type":"Organization","email":"office@acme.in"}</script></head><body>
      <a href="mailto:Priya.Shah@Acme.in?subject=Hi">Write to Priya</a>
      <p>Or reach rahul [at] acme [dot] in, or sales&#64;acme.in</p>
      <a href="/cdn-cgi/l/email-protection#${cf("neha@acme.in")}"><span class="__cf_email__" data-cfemail="${cf("neha@acme.in")}">[email&#160;protected]</span></a>
    </body></html>`;
    expect(emailsInHtml(html).sort()).toEqual(["neha@acme.in", "office@acme.in", "priya.shah@acme.in", "rahul@acme.in", "sales@acme.in"]);
  });
  it("skips script bodies, image names, placeholders and platform addresses", () => {
    const html = `<script>Sentry.init({dsn:"https://abc123@o1.ingest.sentry.io/1"}); var x="dev@acme.in";</script>
      <img src="logo@2x.png"> <p>you@example.com · name@domain.com · 8f14e45fceea167a5a36dedd4bea2543@sentry-next.wixpress.com · john.doe@acme.in</p>`;
    expect(emailsInHtml(html)).toEqual([]);
  });
  it("stops at the limit", () => {
    const html = Array.from({ length: 30 }, (_, i) => `<p>p${i}@acme.in</p>`).join("");
    expect(emailsInHtml(html, 5)).toHaveLength(5);
  });
  it("reads plain text the same way", () => {
    expect(emailsInText("Mail priya(at)acme.in or [Sales](mailto:sales@acme.in)").sort()).toEqual(["priya@acme.in", "sales@acme.in"]);
  });
  it("decodes only a real Cloudflare address", () => {
    expect(decodeCfEmail(cf("a@b.co"))).toBe("a@b.co");
    expect(decodeCfEmail("zz")).toBeNull();
    expect(decodeCfEmail(cf("not an email"))).toBeNull();
  });
});

describe("names and addresses", () => {
  it("reads a name without honorifics or initials", () => {
    expect(nameParts("Dr. Priya K. Shah")).toEqual({ first: "priya", last: "shah" });
    expect(nameParts("Rahul")).toEqual({ first: "rahul", last: null });
    expect(nameParts("José Núñez")).toEqual({ first: "jose", last: "nunez" });
  });
  it("matches the common company patterns, most specific first", () => {
    expect(personMatch("priya.shah", "Priya Shah")).toBe(3);
    expect(personMatch("shahpriya", "Priya Shah")).toBe(3);
    expect(personMatch("pshah", "Priya Shah")).toBe(2);
    expect(personMatch("priyas", "Priya Shah")).toBe(2);
    expect(personMatch("priya", "Priya Shah")).toBe(1);
    expect(personMatch("priya2", "Priya Shah")).toBe(1);
    expect(personMatch("shah", "Priya Shah")).toBe(0); // a surname alone is a family's, not a person's
    expect(personMatch("om", "Om Prakash")).toBe(0); // too short to tell
    expect(personMatch("rahul", "Priya Shah")).toBe(0);
  });
  it("counts an address printed on the site as usable, like a provider-verified one", () => {
    expect(usableEmailStatus("on_site")).toBe(true);
    expect(usableEmailStatus("verified")).toBe(true);
    expect(usableEmailStatus("accept_all")).toBe(false);
    expect(usableEmailStatus(null)).toBe(false);
  });
});

describe("classifySiteEmails", () => {
  const people = [{ name: "Priya Shah", title: "Founder & CEO" }, { name: "Rahul Verma", title: "Head of Design" }];
  const at = (email: string, url = "https://acme.in/team") => ({ email, url });

  it("gives each named person their own address and keeps shared mailboxes apart", () => {
    const r = classifySiteEmails([at("priya@acme.in"), at("r.verma@acme.in"), at("info@acme.in"), at("karan@acme.in")], "acme.in", people);
    expect(r).toEqual(expect.arrayContaining([
      { email: "priya@acme.in", url: "https://acme.in/team", kind: "person", personIndex: 0 },
      { email: "r.verma@acme.in", url: "https://acme.in/team", kind: "person", personIndex: 1 },
      { email: "info@acme.in", url: "https://acme.in/team", kind: "general" },
      { email: "karan@acme.in", url: "https://acme.in/team", kind: "direct" },
    ]));
    expect(r).toHaveLength(4);
  });
  it("prefers the most specific address and keeps the other as unnamed", () => {
    const r = classifySiteEmails([at("priya@acme.in"), at("priya.shah@acme.in")], "acme.in", people);
    expect(r.find((x) => x.kind === "person")).toMatchObject({ email: "priya.shah@acme.in", personIndex: 0 });
    expect(r.find((x) => x.email === "priya@acme.in")?.kind).toBe("direct");
  });
  it("gives a title mailbox to the one person holding that title", () => {
    expect(classifySiteEmails([at("founder@acme.in")], "acme.in", people)).toEqual([{ email: "founder@acme.in", url: "https://acme.in/team", kind: "person", personIndex: 0 }]);
    const two = [{ name: "Priya Shah", title: "Co-founder" }, { name: "Amit Rao", title: "Co-founder" }];
    expect(classifySiteEmails([at("founder@acme.in")], "acme.in", two)).toEqual([{ email: "founder@acme.in", url: "https://acme.in/team", kind: "general" }]);
  });
  it("gives an address matching two people to neither", () => {
    const twins = [{ name: "Priya Shah" }, { name: "Priya Nair" }];
    expect(classifySiteEmails([at("priya@acme.in")], "acme.in", twins)).toEqual([]);
  });
  it("keeps the company's own domain and free mail, never anyone else's", () => {
    const r = classifySiteEmails([at("priyashah@gmail.com"), at("hello@webstudio.com"), at("team@mail.acme.in"), at("acmedesigns@rediffmail.com")], "acme.in", people);
    expect(r.map((x) => [x.email, x.kind])).toEqual(expect.arrayContaining([["priyashah@gmail.com", "person"], ["team@mail.acme.in", "general"], ["acmedesigns@rediffmail.com", "direct"]]));
    expect(r.some((x) => x.email === "hello@webstudio.com")).toBe(false);
  });
  it("reads the first page an address appeared on", () => {
    expect(classifySiteEmails([at("info@acme.in", "https://acme.in/"), at("INFO@acme.in", "https://acme.in/contact")], "acme.in", [])).toEqual([{ email: "info@acme.in", url: "https://acme.in/", kind: "general" }]);
  });
});
