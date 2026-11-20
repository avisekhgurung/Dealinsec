/**
 * Competitor gaps: a business compared with the others in the same local search, only on what each home page shows,
 * and only where most of them really do show it.
 */
import { describe, expect, it } from "vitest";
import { comparePeers, featureOf, isMajority, isOwnWebsite, listedWebsites, peerLine, PEER_MIN_SITES, readPeerSummary } from "./peer-gaps";
import { contactMarkup, pageMarkup, siteSignals, type SiteMarkupView } from "./site-signals";

const NOW = new Date("2026-11-21T00:00:00Z");
const words = Array.from({ length: 170 }, (_, i) => `w${i}`).join(" ");
/** A clinic home page; each option removes one thing it shows. */
function clinic(o: { booking?: boolean; whatsapp?: boolean; reviews?: boolean; social?: boolean; analytics?: boolean; thin?: boolean; title?: string } = {}): SiteMarkupView {
  const html = `<html><head><meta name="viewport" content="width=device-width"><title>${o.title ?? "Smile Dental Clinic, Pune"}</title><meta name="description" content="Dentist in Pune">${o.analytics === false ? "" : '<script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>'}</head><body>
    ${o.thin ? "" : `<p>${words}</p>`}
    ${o.booking === false ? "" : '<a href="/appointments">Book an appointment</a>'}
    <a href="tel:+919876543210">Call</a>${o.whatsapp === false ? "" : '<a href="https://wa.me/919876543210">WhatsApp</a>'}
    <form><input type="email"><textarea></textarea></form>
    ${o.reviews === false ? "" : "<h2>What our patients say</h2>"}
    ${o.social === false ? "" : '<a href="https://www.instagram.com/smile">Instagram</a>'}
    <footer>© 2026</footer></body></html>`;
  return { viewport: true, copyrightYear: 2026, ...contactMarkup(html), ...pageMarkup(html) };
}

describe("featureOf agrees with the business's own website check", () => {
  it("a page lacks a feature exactly when its own check reports that gap", () => {
    for (const [m, gap, f] of [[clinic({ booking: false }), "no_booking", "booking"], [clinic({ whatsapp: false }), "no_whatsapp", "whatsapp"], [clinic({ reviews: false }), "no_testimonials", "reviews"], [clinic({ social: false }), "no_social_links", "social"], [clinic({ analytics: false }), "no_analytics", "tracking"]] as const) {
      expect(featureOf(m, f, NOW)).toBe(false);
      expect(siteSignals(m, NOW).map((s) => s.signal)).toContain(gap);
      expect(featureOf(clinic(), f, NOW)).toBe(true);
    }
  });
  it("a page whose words aren't in its HTML is never judged on content, and booking only for appointment businesses", () => {
    expect(featureOf(clinic({ thin: true }), "reviews", NOW)).toBeNull();
    expect(featureOf(clinic({ thin: true }), "booking", NOW)).toBeNull();
    expect(featureOf(clinic({ title: "Acme Marketing Agency" }), "booking", NOW)).toBeNull();
    expect(featureOf(clinic({ thin: true }), "tracking", NOW)).toBe(true); // a head check: still judged
  });
});

describe("comparePeers", () => {
  const sites = (list: SiteMarkupView[]) => list.map((m, i) => ({ id: `p${i}`, markup: m }));
  it("names the businesses lacking what most of the others show, counting every judged business, itself included", () => {
    const c = comparePeers(sites([clinic(), clinic(), clinic(), clinic(), clinic({ booking: false })]), NOW);
    expect(c.features.booking).toEqual({ have: 4, of: 5 });
    expect(c.gaps.p4).toEqual([{ feature: "booking", gap: "no_booking", have: 4, of: 5 }]);
    expect(c.gaps.p0).toBeUndefined();
  });
  it("says nothing when the others don't mostly have it either", () => {
    const c = comparePeers(sites([clinic({ booking: false }), clinic({ booking: false }), clinic({ booking: false }), clinic(), clinic()]), NOW);
    expect(c.features.booking).toEqual({ have: 2, of: 5 });
    expect(Object.keys(c.gaps)).toEqual([]);
  });
  it("needs at least three businesses showing it, and enough sites to compare at all", () => {
    expect(isMajority({ have: 2, of: 3 })).toBe(false);
    expect(isMajority({ have: 3, of: 6 })).toBe(true);
    const few = comparePeers(sites([clinic(), clinic(), clinic({ booking: false })]), NOW);
    expect(few.readable).toBeLessThan(PEER_MIN_SITES);
    expect(few.features).toEqual({});
    expect(few.gaps).toEqual({});
  });
  it("a website that couldn't be read is not counted on either side", () => {
    const c = comparePeers([...sites([clinic(), clinic(), clinic(), clinic({ booking: false })]), { id: "x", markup: null }], NOW);
    expect(c.readable).toBe(4);
    expect(c.features.booking).toEqual({ have: 3, of: 4 });
  });
});

describe("what is and isn't the business's own website", () => {
  it("leaves out social pages, link trees and directory or booking profiles", () => {
    for (const h of ["www.facebook.com", "instagram.com", "linktr.ee", "www.practo.com", "justdial.com", "www.zomato.com", "sites.google.com", "g.page"]) expect(isOwnWebsite(h)).toBe(false);
    for (const h of ["smiledental.in", "www.kiwiclinic.in", "name.wixsite.com"]) expect(isOwnWebsite(h)).toBe(true);
  });
});

describe("wording and storage", () => {
  it("the sentence gives the count and the search, nothing about the business", () => {
    const s = peerLine("booking", { have: 10, of: 14 }, "dentists in Pune");
    expect(s).toBe("10 of the 14 websites checked in the same Google Maps search (dentists in Pune) show a way to book online.");
    expect(s).not.toMatch(/\b(behind|losing|competitor|should|need)\b/i);
  });
  it("a stored summary is read back only when its numbers make sense", () => {
    expect(readPeerSummary({ search: "dentists in Pune", readable: 9, at: "x", features: { booking: { have: 6, of: 8 }, reviews: { have: 9, of: 3 }, social: { have: "5", of: 8 } } }))
      .toEqual({ search: "dentists in Pune", at: "x", readable: 9, features: { booking: { have: 6, of: 8 } } });
    expect(readPeerSummary(null)).toBeNull();
    expect(readPeerSummary({ readable: 3 })).toBeNull();
  });
  it("listed websites are counted from what is on screen", () => {
    expect(listedWebsites([{ website: "https://a.in" }, { website: null }, { website: "https://b.in" }])).toEqual({ have: 2, of: 3 });
  });
});
