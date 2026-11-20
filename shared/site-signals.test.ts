/**
 * Website gaps from a home page's own HTML: said only when the page shows it, and never of a business it doesn't fit.
 */
import { describe, expect, it } from "vitest";
import { contactMarkup, siteSignals, SITE_GAP_LABEL, SITE_SIGNAL_KINDS } from "./site-signals";

const NOW = new Date("2026-11-20T00:00:00Z");
const page = (body: string, head = '<meta name="viewport" content="width=device-width">') => `<html><head>${head}</head><body>${body}<footer>© 2026</footer></body></html>`;
const signals = (html: string) => siteSignals({ viewport: true, copyrightYear: 2026, ...contactMarkup(html) }, NOW).map((s) => s.signal);

describe("no_booking", () => {
  it("is said of a clinic whose home page offers no way to book", () => {
    expect(signals(page("<h1>Smile Dental Clinic</h1><p>Call us for treatment.</p>"))).toContain("no_booking");
  });
  it("is not said when the page has a booking button, a booking path or a booking tool", () => {
    expect(signals(page('<h1>Smile Dental Clinic</h1><a href="#">Book an appointment</a>'))).not.toContain("no_booking");
    expect(signals(page('<h1>Glow Salon</h1><a href="/appointments">Visit us</a>'))).not.toContain("no_booking");
    expect(signals(page('<h1>Dr Rao Clinic</h1><a href="https://www.practo.com/pune/doctor/dr-rao">Profile</a>'))).not.toContain("no_booking");
    expect(signals(page('<h1>Physio Plus</h1><script src="https://assets.calendly.com/assets/external/widget.js"></script>'))).not.toContain("no_booking");
    expect(signals(page("<h1>Spice Route Restaurant</h1><button>Reserve a table</button>"))).not.toContain("no_booking");
  });
  it("is never said of a business that isn't appointment-type", () => {
    expect(signals(page("<h1>Acme SaaS</h1><p>Analytics for finance teams.</p>"))).not.toContain("no_booking");
  });
  it("reads the visible words, not code: 'appointment' inside a script doesn't make it a clinic", () => {
    expect(signals(page('<h1>Acme Logistics</h1><script>var appointment = 1;</script>'))).not.toContain("no_booking");
  });
});

describe("no_whatsapp", () => {
  it("is said when the page lists a phone number but no WhatsApp link", () => {
    expect(signals(page('<a href="tel:+919876543210">Call us</a>'))).toContain("no_whatsapp");
  });
  it("is not said when there is a WhatsApp link, or no phone number at all", () => {
    expect(signals(page('<a href="tel:+919876543210">Call</a><a href="https://wa.me/919876543210">Chat</a>'))).not.toContain("no_whatsapp");
    expect(signals(page('<a href="tel:+919876543210">Call</a><a href="https://api.whatsapp.com/send?phone=91987">WhatsApp</a>'))).not.toContain("no_whatsapp");
    expect(signals(page("<p>Email hello@acme.in</p>"))).not.toContain("no_whatsapp");
  });
});

describe("older reads and labels", () => {
  it("says nothing new about a read from before these fields existed", () => {
    expect(siteSignals({ viewport: true, copyrightYear: 2026 }, NOW)).toEqual([]);
  });
  it("has a short label for every kind", () => {
    for (const k of SITE_SIGNAL_KINDS) expect(SITE_GAP_LABEL[k]).toBeTruthy();
  });
});
