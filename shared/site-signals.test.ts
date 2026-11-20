/**
 * Website gaps from a home page's own HTML: said only when the page shows it, and never of a business it doesn't fit.
 */
import { describe, expect, it } from "vitest";
import { contactMarkup, pageMarkup, siteSignals, SITE_GAP_LABEL, SITE_SIGNAL_KINDS } from "./site-signals";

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

/* ── the five checks added 20 Nov 2026 ──────────────────────────────────────────────────────────────────────── */

/** Enough real words for the content checks to run (CONTENT_WORDS), with nothing in them that answers a check. */
const filler = Array.from({ length: 160 }, (_, i) => `word${i}`).join(" ");
/** A page with every check answered: a form, proof, a profile, a real head and analytics. Each test removes one. */
const full = {
  head: '<meta name="viewport" content="width=device-width"><title>Smile Dental Clinic, Pune</title><meta name="description" content="Family dentistry in Pune."><script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>',
  body: `<p>${filler}</p><form><input type="email"><textarea></textarea></form><h2>What our patients say</h2><a href="https://www.instagram.com/smiledental">Instagram</a>`,
};
const all = (html: string) => siteSignals({ viewport: true, copyrightYear: 2026, ...contactMarkup(html), ...pageMarkup(html) }, NOW).map((s) => s.signal);
const build = (o: Partial<typeof full>) => page(o.body ?? full.body, o.head ?? full.head);

describe("a page that answers every check says nothing", () => {
  it("is clean", () => {
    const got = all(build({}));
    for (const k of ["no_enquiry_form", "no_testimonials", "no_social_links", "weak_search_listing", "no_analytics"]) expect(got).not.toContain(k);
  });
});

describe("no_enquiry_form", () => {
  it("is said when there is no form and no link to a contact page", () => {
    expect(all(build({ body: full.body.replace(/<form>[\s\S]*?<\/form>/, "") }))).toContain("no_enquiry_form");
  });
  it("is not said when there is a contact link, an embedded form tool or a form plugin", () => {
    const noForm = full.body.replace(/<form>[\s\S]*?<\/form>/, "");
    expect(all(build({ body: noForm + '<a href="/contact-us">Talk to us</a>' }))).not.toContain("no_enquiry_form");
    expect(all(build({ body: noForm + '<a href="#contact">Write</a>' }))).not.toContain("no_enquiry_form");
    expect(all(build({ body: noForm + "<a href=\"/x\">Get a quote</a>" }))).not.toContain("no_enquiry_form");
    expect(all(build({ body: noForm + '<iframe src="https://docs.google.com/forms/d/e/1/viewform"></iframe>' }))).not.toContain("no_enquiry_form");
    expect(all(build({ body: noForm + '<div class="wpcf7"></div>' }))).not.toContain("no_enquiry_form");
  });
  it("a search box is not an enquiry form, even with a textarea elsewhere on the page", () => {
    const body = full.body.replace(/<form>[\s\S]*?<\/form>/, '<form role="search"><input type="text" name="q"></form><textarea></textarea>');
    expect(all(build({ body }))).toContain("no_enquiry_form");
  });
});

describe("no_testimonials", () => {
  it("is said when nothing on the page is a review or testimonial", () => {
    expect(all(build({ body: full.body.replace("What our patients say", "Our services") }))).toContain("no_testimonials");
  });
  it("is not said for review words, a case study or a review widget", () => {
    const none = full.body.replace("What our patients say", "Our services");
    expect(all(build({ body: none + "<h3>Testimonials</h3>" }))).not.toContain("no_testimonials");
    expect(all(build({ body: none + "<p>Read our case studies</p>" }))).not.toContain("no_testimonials");
    expect(all(build({ body: none + '<script src="https://static.elfsight.com/platform/platform.js"></script>' }))).not.toContain("no_testimonials");
  });
});

describe("no_social_links", () => {
  it("is said when the page links to no profile", () => {
    expect(all(build({ body: full.body.replace(/<a href="https:\/\/www\.instagram[^>]*>Instagram<\/a>/, "") }))).toContain("no_social_links");
  });
  it("a share button is not a profile", () => {
    const body = full.body.replace(/<a href="https:\/\/www\.instagram[^>]*>Instagram<\/a>/, '<a href="https://www.facebook.com/sharer/sharer.php?u=x">Share</a><a href="https://twitter.com/intent/tweet?text=x">Tweet</a><a href="https://www.linkedin.com/shareArticle?url=x">Post</a>');
    expect(all(build({ body }))).toContain("no_social_links");
  });
  it("is not said for a Facebook page, a LinkedIn company page or a YouTube channel", () => {
    const none = full.body.replace(/<a href="https:\/\/www\.instagram[^>]*>Instagram<\/a>/, "");
    for (const href of ["https://www.facebook.com/smiledental", "https://www.linkedin.com/company/smile-dental", "https://www.youtube.com/@smiledental"]) {
      expect(all(build({ body: `${none}<a href="${href}">x</a>` }))).not.toContain("no_social_links");
    }
  });
});

describe("weak_search_listing", () => {
  it("is said for a missing meta description, and says which", () => {
    const s = siteSignals({ viewport: true, copyrightYear: 2026, ...pageMarkup(build({ head: full.head.replace(/<meta name="description"[^>]*>/, "") })) }, NOW).find((x) => x.signal === "weak_search_listing");
    expect(s?.value).toMatch(/no meta description/);
    expect(s?.value).not.toMatch(/title/);
  });
  it("is said for a placeholder or missing title, quoting it", () => {
    for (const t of ["Home", "Welcome", "My WordPress Blog — Just another WordPress site"]) {
      const s = siteSignals({ viewport: true, copyrightYear: 2026, ...pageMarkup(build({ head: full.head.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`) })) }, NOW).find((x) => x.signal === "weak_search_listing");
      expect(s?.value).toMatch(/placeholder title/);
    }
    expect(all(build({ head: full.head.replace(/<title>[^<]*<\/title>/, "") }))).toContain("weak_search_listing");
  });
  it("reads a meta description whatever order its attributes come in, and ignores an empty one", () => {
    expect(all(build({ head: full.head.replace(/<meta name="description"[^>]*>/, '<meta content="Family dentistry." name="description">') }))).not.toContain("weak_search_listing");
    expect(all(build({ head: full.head.replace(/<meta name="description"[^>]*>/, '<meta name="description" content=" ">') }))).toContain("weak_search_listing");
  });
  it("a real title that only starts with Home is fine", () => {
    expect(all(build({ head: full.head.replace(/<title>[^<]*<\/title>/, "<title>Home | Smile Dental Clinic</title>") }))).not.toContain("weak_search_listing");
  });
});

describe("no_analytics", () => {
  it("is said when no tracking code is in the HTML, worded as what was found", () => {
    const s = siteSignals({ viewport: true, copyrightYear: 2026, ...pageMarkup(build({ head: full.head.replace(/<script[\s\S]*?<\/script>/, "") })) }, NOW).find((x) => x.signal === "no_analytics");
    expect(s?.value).toMatch(/was found/);
  });
  it("is not said for Tag Manager, a Meta Pixel or Clarity", () => {
    const bare = full.head.replace(/<script[\s\S]*?<\/script>/, "");
    for (const tag of ["<script>(function(w,d){})(window,document,'script','dataLayer','GTM-1');</script><noscript><iframe src=\"https://www.googletagmanager.com/ns.html?id=GTM-1\"></iframe></noscript>", "<script>fbq('init', '1');</script>", '<script src="https://www.clarity.ms/tag/abc"></script>']) {
      expect(all(build({ head: bare + tag }))).not.toContain("no_analytics");
    }
  });
});

describe("an app-style page whose words aren't in its HTML", () => {
  it("is never judged on its content: no form, proof or social gap from an empty shell", () => {
    const shell = '<html><head><title>Acme</title><meta name="description" content="x"><script src="/app.js"></script></head><body><div id="root"></div></body></html>';
    const got = all(shell);
    for (const k of ["no_enquiry_form", "no_testimonials", "no_social_links"]) expect(got).not.toContain(k);
  });
});

describe("the new wording stays an observation", () => {
  it("never says they need, lack or should", () => {
    const html = page(`<p>${filler}</p>`, "<title>Home</title>");
    for (const s of siteSignals({ viewport: true, copyrightYear: 2026, ...contactMarkup(html), ...pageMarkup(html) }, NOW)) {
      expect(s.value).not.toMatch(/\b(needs?|should|bad|broken|poor|outdated)\b/i);
    }
  });
});

describe("live-check corrections (20 Nov 2026, 24 real prospect home pages)", () => {
  it("no_booking: an agency that serves clinics and offers a free consultation is not a clinic", () => {
    const html = page(`<h1>Growth Marketing Agency</h1><p>We help hospitals, dental clinics and fitness brands grow. Book a free consultation.</p><a href="tel:+919876543210">Call</a>`, "<title>Digital Marketing Agency in Bangalore</title>");
    expect(contactMarkup(html).appointmentBusiness).toBe(false);
    expect(signals(html)).not.toContain("no_booking");
  });
  it("no_booking: a clinic is read from its own title, heading or description, not from words in its body", () => {
    expect(contactMarkup(page("<p>Our team</p>", "<title>Smile Dental Clinic | Pune</title>")).appointmentBusiness).toBe(true);
    expect(contactMarkup(page("<p>Our team</p>", '<title>Smile</title><meta name="description" content="Family dentist in Pune">')).appointmentBusiness).toBe(true);
    expect(contactMarkup(page("<h1>Acme Corp</h1><p>We visited a clinic and a spa last year.</p>", "<title>Acme Corp</title>")).appointmentBusiness).toBe(false);
  });
  it("no_social_links: a profile listed only in the structured data's sameAs still counts", () => {
    const body = full.body.replace(/<a href="https:\/\/www\.instagram[^>]*>Instagram<\/a>/, "") + '<script type="application/ld+json">{"sameAs":["https://www.instagram.com/smiledental/"]}</script>';
    expect(all(build({ body }))).not.toContain("no_social_links");
  });
});

describe("live-check corrections, second pass", () => {
  it("no_booking is never said of an app-style clinic page whose words aren't in its HTML", () => {
    const shell = '<html><head><title>Chiang\'s Dental Clinic</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
    expect(all(shell)).not.toContain("no_booking");
  });
  it("a directory of hospitals is not a hospital", () => {
    expect(contactMarkup(page("<p>x</p>", "<title>CGHS Empanelled Hospitals List 2026</title><h1>Find a hospital near you</h1>")).appointmentBusiness).toBe(false);
  });
});

describe("no_testimonials: a rating however it is written (live check, 21 Nov 2026)", () => {
  it("a Google rating with a star, a /5 score or 'stars' counts as reviews shown", () => {
    const none = full.body.replace("What our patients say", "Our services");
    for (const proof of ["Rated 4.8 &#9733; on Google", "4.9/5 from 300 patients", "4.7 stars", "4.8 ★", "Our rating on Google"]) {
      expect(all(build({ body: `${none}<p>${proof}</p>` }))).not.toContain("no_testimonials");
    }
  });
  it("a number that is not a rating is not reviews", () => {
    const none = full.body.replace("What our patients say", "Our services");
    expect(all(build({ body: `${none}<p>16,00,000+ smiles transformed. Open 9.30 to 6.</p>` }))).toContain("no_testimonials");
  });
});
