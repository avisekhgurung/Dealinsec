import { describe, expect, it } from "vitest";
import { bestRoute, placeWord, socialContactPaths } from "./social-paths";

const q = (href: string) => decodeURIComponent(new URL(href).searchParams.get("q") ?? new URL(href).searchParams.get("query") ?? "");

describe("social contact paths", () => {
  it("with nothing found, every path is a public search the person opens; nothing points at a login-only search", () => {
    const p = socialContactPaths({ company: "Sharma Dental Clinic", place: "Siliguri" });
    expect(p.map((x) => x.kind)).toEqual(["linkedin_owner", "linkedin_company", "instagram", "facebook", "google_listing"]);
    expect(p.every((x) => !x.found)).toBe(true);
    for (const x of p) expect(new URL(x.href).hostname).toMatch(/^www\.google\.com$/);
    expect(q(p[0].href)).toBe('site:linkedin.com/in "Sharma Dental Clinic" (owner OR founder OR director OR partner)');
    expect(q(p[2].href)).toBe('site:instagram.com "Sharma Dental Clinic" Siliguri');
    expect(q(p[3].href)).toBe('site:facebook.com "Sharma Dental Clinic" Siliguri');
    expect(p[4].href).toContain("/maps/search/?api=1&query=");
    expect(q(p[4].href)).toBe("Sharma Dental Clinic Siliguri");
  });

  it("profiles their website links are opened directly and marked found", () => {
    const p = socialContactPaths({
      company: "Acme", socials: { linkedin: "https://www.linkedin.com/company/acme/", instagram: "acme.in", facebook: "acmepage", whatsapp: "+919876543210" },
      listingUrl: "https://www.google.com/maps/place/?q=place_id:abc", contactForm: "https://acme.in/contact",
    });
    const by = Object.fromEntries(p.map((x) => [x.kind, x]));
    expect(by.linkedin_company).toMatchObject({ found: true, href: "https://www.linkedin.com/company/acme/" });
    expect(by.instagram).toMatchObject({ found: true, href: "https://www.instagram.com/acme.in/", channel: "instagram" });
    expect(by.facebook).toMatchObject({ found: true, href: "https://www.facebook.com/acmepage", channel: "messenger" });
    expect(by.google_listing).toMatchObject({ found: true });
    expect(by.whatsapp).toMatchObject({ found: true, href: "https://wa.me/919876543210" });
    expect(by.contact_page).toMatchObject({ found: true, href: "https://acme.in/contact" });
    expect(by.linkedin_owner.found).toBe(false);
  });

  it("a known contact name narrows the LinkedIn search to that person; a person's profile is not a company page", () => {
    const p = socialContactPaths({ company: "Acme", personName: "Riya Sen", socials: { linkedin: "https://www.linkedin.com/in/riya/" } });
    expect(p[0].label).toBe("Find Riya Sen on LinkedIn");
    expect(q(p[0].href)).toBe('site:linkedin.com/in "Riya Sen" "Acme"');
    expect(p[1].found).toBe(false);
  });

  it("refuses non-web links and quotes cannot break the search", () => {
    const p = socialContactPaths({ company: 'Ac"me', listingUrl: "javascript:alert(1)", contactForm: "mailto:x@y.z" });
    expect(p.find((x) => x.kind === "google_listing")!.found).toBe(false);
    expect(p.some((x) => x.kind === "contact_page")).toBe(false);
    expect(q(p[1].href)).toBe('site:linkedin.com/company "Acme"');
    expect(socialContactPaths({ company: "  " })).toEqual([]);
  });

  it("placeWord keeps the city and drops a country-only location", () => {
    expect(placeWord("Siliguri, West Bengal, India")).toBe("Siliguri");
    expect(placeWord("India")).toBeNull();
    expect(placeWord(null)).toBeNull();
  });
});

describe("best route", () => {
  it("prefers email, then a WhatsApp link, then profiles, then the form, then a LinkedIn search", () => {
    expect(bestRoute({ email: "a@b.c", socials: { whatsapp: "+91" } }).channel).toBe("email");
    expect(bestRoute({ socials: { whatsapp: "+919876543210", linkedin: "x" } }).channel).toBe("whatsapp");
    expect(bestRoute({ phone: "+919876543210", phoneSource: "you", socials: { linkedin: "x" } }).channel).toBe("whatsapp");
    expect(bestRoute({ phone: "+919876543210", phoneSource: "website", socials: { instagram: "x" } }).channel).toBe("instagram");
    expect(bestRoute({ socials: { facebook: "p" } }).label).toBe("Facebook");
    expect(bestRoute({ contactForm: "https://a/contact" })).toMatchObject({ channel: null, label: "Contact form" });
    expect(bestRoute({})).toMatchObject({ channel: "linkedin" });
  });
});
