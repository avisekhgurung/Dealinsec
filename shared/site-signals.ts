/**
 * Observable website signals from a company's own home page: what its markup shows, stated as an observation with its
 * source and date, never as proof that the company needs a new website or intends to buy one. Deterministic: no model.
 *
 *   no_viewport     the home page has no mobile viewport tag (often a sign the layout wasn't built for phones; not proof)
 *   old_copyright   the latest year in its copyright notice is at least OLD_COPYRIGHT_YEARS behind (a hint the site
 *                   may not have been updated recently; many current sites never change that line)
 *   no_booking      an appointment-type business (clinic, salon, gym, restaurant…: from the page's own words) whose home
 *                   page shows no booking link, button or booking widget. Booking may still exist on another page.
 *   no_whatsapp     the home page lists a phone number to call but no WhatsApp chat link. Only said when a phone link
 *                   is there, so it is never said of a company that takes no enquiries by phone at all.
 *   no_enquiry_form the home page has no enquiry form (its own or an embedded form tool) and no link to a contact or
 *                   quote page. A form may still exist somewhere the home page doesn't link to.
 *   no_testimonials the home page shows no customer reviews, testimonials, case studies or review widget.
 *   no_social_links the home page links to no Instagram, Facebook, LinkedIn, YouTube or X profile (share buttons don't count).
 *   weak_search_listing  the home page has no meta description, or its title is a placeholder ("Home", "Welcome",
 *                   "Just another WordPress site"): what Google shows for the page is left to chance.
 *   no_analytics    no analytics or ad-tracking code (Google Analytics / Tag Manager, Meta Pixel and the like) in the home
 *                   page's HTML. Tracking loaded some other way can't be seen, so it is worded as "found", not "has none".
 *
 * The three content checks (enquiry form, testimonials, social links) are only made on a page whose words are in its
 * HTML (CONTENT_WORDS or more): an app-style site that draws everything with JavaScript would otherwise look empty and
 * "have" every gap. The head checks (search listing, analytics) read <head> and scripts, which such a site still ships.
 *
 * Not observed, and so never claimed: whether the site uses HTTPS (the reader only fetches over HTTPS, so a plain-HTTP
 * site shows as unreachable), page speed, accessibility or design quality.
 */
export const OLD_COPYRIGHT_YEARS = 3;
/** Visible words the raw HTML must carry before its content is judged at all (see above). */
export const CONTENT_WORDS = 150;
export const SITE_SIGNAL_KINDS = ["no_viewport", "old_copyright", "no_booking", "no_whatsapp", "no_enquiry_form", "no_testimonials", "no_social_links", "weak_search_listing", "no_analytics"] as const;
export type SiteSignalKind = (typeof SITE_SIGNAL_KINDS)[number];
export interface SiteSignal { signal: SiteSignalKind; value: string; year?: number; quote?: string | null }

/** Short names for filters and exports ("Website gaps"). */
export const SITE_GAP_LABEL: Record<SiteSignalKind, string> = {
  no_viewport: "Not built for phones",
  old_copyright: "Site looks out of date",
  no_booking: "No online booking",
  no_whatsapp: "No WhatsApp link",
  no_enquiry_form: "No enquiry form",
  no_testimonials: "No reviews shown",
  no_social_links: "No social media links",
  weak_search_listing: "Weak Google listing",
  no_analytics: "No visitor tracking",
};

/** What the reader found in the raw home-page HTML. The newer fields are optional: an older read simply says nothing. */
export interface SiteMarkupView {
  viewport: boolean; copyrightYear: number | null; copyrightText?: string | null;
  booking?: boolean; appointmentBusiness?: boolean; whatsapp?: boolean; phoneLink?: boolean;
  /** Visible words in the raw HTML (scripts and styles stripped). */
  words?: number;
  enquiryForm?: boolean; contactLink?: boolean; testimonials?: boolean; socialLinks?: boolean;
  /** A non-empty <meta name="description">. */
  metaDescription?: boolean;
  /** The <title> text, trimmed; "" when there is none. */
  title?: string;
  analytics?: boolean;
}

/** Titles that say nothing about the business: an unedited template or CMS default. */
const PLACEHOLDER_TITLE = /^(home|homepage|home page|welcome|untitled|index|default|new page|document|my site|my blog|my wordpress (site|blog)|site title|coming soon)$/i;
export const isPlaceholderTitle = (t: string) => {
  const s = t.replace(/\s+/g, " ").trim();
  return s.length < 3 || PLACEHOLDER_TITLE.test(s) || /just another wordpress site/i.test(s);
};

export function siteSignals(markup: SiteMarkupView | undefined, now: Date): SiteSignal[] {
  if (!markup) return [];
  const out: SiteSignal[] = [];
  if (!markup.viewport) out.push({ signal: "no_viewport", value: "The home page has no mobile viewport tag" });
  const y = markup.copyrightYear;
  if (y !== null && now.getUTCFullYear() - y >= OLD_COPYRIGHT_YEARS) out.push({ signal: "old_copyright", value: `The home page's copyright notice reads ${y}`, year: y, quote: markup.copyrightText ?? null });
  // Content checks only where the words are in the HTML. An older read has no word count: booking keeps its old rule
  // there, and the newer checks are never made.
  const content = (markup.words ?? 0) >= CONTENT_WORDS;
  // A booking button drawn by JavaScript isn't in the HTML, so an app-style page is never said to lack one.
  if (markup.appointmentBusiness === true && markup.booking === false && (markup.words === undefined || content)) out.push({ signal: "no_booking", value: "No online booking link or booking widget on the home page" });
  if (markup.phoneLink === true && markup.whatsapp === false) out.push({ signal: "no_whatsapp", value: "The home page has a phone number to call but no WhatsApp chat link" });
  if (content && markup.enquiryForm === false && markup.contactLink === false) out.push({ signal: "no_enquiry_form", value: "The home page has no enquiry form and no link to a contact page" });
  if (content && markup.testimonials === false) out.push({ signal: "no_testimonials", value: "The home page shows no customer reviews or testimonials" });
  if (content && markup.socialLinks === false) out.push({ signal: "no_social_links", value: "The home page links to no Instagram, Facebook, LinkedIn, YouTube or X profile" });
  if (markup.title !== undefined && markup.metaDescription !== undefined) {
    const placeholder = isPlaceholderTitle(markup.title);
    const parts = [
      ...(markup.metaDescription ? [] : ["no meta description (the text Google shows under the link)"]),
      ...(placeholder ? [markup.title.trim() ? `a placeholder title (“${markup.title.trim().slice(0, 60)}”)` : "no page title"] : []),
    ];
    if (parts.length) out.push({ signal: "weak_search_listing", value: `The home page has ${parts.join(" and ")}`, ...(placeholder && markup.title.trim() ? { quote: markup.title.trim().slice(0, 60) } : {}) });
  }
  if (markup.analytics === false) out.push({ signal: "no_analytics", value: "No analytics or ad-tracking code was found in the home page's HTML" });
  return out;
}

/* ── reading the markup (pure: the built-in reader passes the page's raw HTML) ───────────────────────────────── */

/** Hosts of booking tools a business embeds or links to. A link or script from any of these counts as online booking. */
const BOOKING_HOSTS = /\b(calendly\.com|cal\.com|practo\.com|lybrate\.com|setmore\.com|simplybook\.(me|it|in)|acuityscheduling\.com|squareup\.com\/appointments|square\.site\/book|fresha\.com|booksy\.com|zocdoc\.com|youcanbook\.me|tidycal\.com|bookings\.zoho\.(com|in)|zohobookings|meetings\.hubspot\.com|calendar\.app\.google|calendar\.google\.com\/calendar\/appointments|appointy\.com|vagaro\.com|mindbodyonline\.com|bookeo\.com|picktime\.com|10to8\.com|opentable\.(com|co\.in)|eazydiner\.com|dineout|zenoti\.com|setster\.com|book\.housecallpro|docplanner|healthplix|clinicea|eka\.care)/i;
/** A button or link that offers booking in its own words. */
const BOOKING_WORDS = /\b(book (an |your |a )?(appointment|consultation|visit|session|table|slot|class|demo|now|online)|book now|schedule (an |a |your )?(appointment|consultation|visit|call)|make an appointment|request (an )?appointment|appointment booking|online booking|reserve (a |your )?table)\b/i;
const BOOKING_PATH = /href\s*=\s*["'][^"']*\/(book|booking|bookings|appointment|appointments|schedule|reserve|reservations)\b/i;
/** Words that make it an appointment-type business: one where online booking is something a customer would look for.
 *  Read from the page's IDENTITY (title, main heading, description, site name), never its whole text: an agency or
 *  software firm lists the industries it serves ("hospitals, fitness brands") and offers a "free consultation", and
 *  reading the body made half of them clinics (live check on 24 real prospects, 20 Nov 2026: 12 false "no booking"). */
const APPOINTMENT_TRADE = /\b(clinic|clinics|dental|dentist|orthodont\w*|doctor|physician|hospital|physio\w*|dermatolog\w*|skin care|eye care|optometr\w*|ophthalm\w*|diagnostic|diagnostics|pathology|veterinar\w*|salon|spa|beauty parlou?r|barber\w*|hair studio|nail studio|gym|fitness centre|fitness center|yoga|pilates|zumba|restaurant|cafe|café|bistro|hotel|resort|homestay|therapy|therapist|counsell?ing|tuition|coaching centre|driving school)\b/i;
/** An identity that says it is a supplier TO those trades, not one of them. */
const SERVES_TRADES = /\b(agency|marketing|software|development|developers|technolog\w*|it services|it solutions|saas|web design|website design|digital solutions|consultancy|consulting|manufacturer|furniture|equipment|supplier|directory|portal|listings?|list of|empanelled)\b/i;
/** The page's own description of itself: title, h1s, meta description and og:site_name. */
function identityText(html: string): string {
  const parts: string[] = [];
  const t = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html); if (t) parts.push(t[1]);
  for (const h of html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? []) parts.push(h);
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (/\b(name|property)\s*=\s*["']?(description|og:site_name|og:title)["'\s/>]/i.test(tag)) { const c = /\bcontent\s*=\s*["']([^"']*)["']/i.exec(tag); if (c) parts.push(c[1]); }
  }
  return parts.join(" ").replace(/<[^>]+>/g, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ");
}

const visibleText = (html: string) =>
  html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ");

/** Booking, appointment-type, WhatsApp and phone-link facts from raw HTML. Pure; a guess never becomes `true`. */
export function contactMarkup(html: string): Pick<SiteMarkupView, "booking" | "appointmentBusiness" | "whatsapp" | "phoneLink"> {
  const text = visibleText(html);
  const booking = BOOKING_HOSTS.test(html) || BOOKING_WORDS.test(text) || BOOKING_PATH.test(html);
  const identity = identityText(html);
  const appointmentBusiness = APPOINTMENT_TRADE.test(identity) && !SERVES_TRADES.test(identity);
  const whatsapp = /\b(wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com|whatsapp:\/\/|wa\.link\/)/i.test(html) || (/\bwhatsapp\b/i.test(text) && /href\s*=\s*["'][^"']*whatsapp/i.test(html));
  const phoneLink = /href\s*=\s*["']tel:\+?[\d\s().-]{6,}/i.test(html);
  return { booking, appointmentBusiness, whatsapp, phoneLink };
}

/** Form tools a business embeds or links to instead of writing its own <form>, and the classes common form plugins print. */
const FORM_TOOLS = /\b(typeform\.com|jotform\.com|forms\.gle|docs\.google\.com\/forms|tally\.so|hsforms\.(net|com)|js\.hsforms|forms\.zohopublic|zfrmz\.|formspree\.io|getform\.io|wufoo\.com|cognitoforms\.com|paperform\.co|wpcf7|wpforms|gform_wrapper|elementor-form|ninja-forms|fluentform|formidable)/i;
/** A form someone can write in: a textarea, or an email or phone field. A lone search box is not an enquiry form.
 *  Each <form>…</form> is tested on its own, so a field elsewhere on the page can't make a search box count. */
const FORM_FIELD = /<textarea\b|type\s*=\s*["']?(email|tel)\b/i;
const hasEnquiryForm = (html: string) => (html.match(/<form\b[\s\S]*?<\/form>/gi) ?? []).some((f) => FORM_FIELD.test(f));
const CONTACT_HREF = /href\s*=\s*["'][^"']*[\/#](contact|contact-us|contactus|enquir|inquir|get-in-touch|getintouch|reach-us|get-a-quote|request-a-quote|quote|estimate)[^"']*["']/i;
const CONTACT_WORDS = /<a\b[^>]*>[^<]{0,40}\b(contact( us)?|enquire|enquiry|get in touch|get a quote|request a quote|free quote)\b[^<]{0,40}<\/a>/i;
/** Reviews in words, or a rating however it is written ("Rated 4.8 ★ on Google", "4.9/5", "4.7 stars"): a live check
 *  on 21 Nov 2026 found "Rated 4.8 &#9733; on Google" missed by the stricter "rated 4.8 out of 5" form. */
const TESTIMONIAL_WORDS = /\b(testimonials?|reviews?|what (our )?(clients|customers|patients|students|guests|parents|people) (say|are saying|think)|happy (clients|customers|patients|students)|client stories|success stories|case stud(y|ies)|google rating|rated \d(\.\d)?)\b|\b[1-5]\.\d\s*(?:★|&#9733;|&#x2605;|\/ ?5\b|out of 5\b|stars?\b)|\b(?:rated|rating)\b[^.]{0,20}\bon google\b/i;
const REVIEW_WIDGETS = /\b(elfsight|trustindex|trustpilot|widget\.reviews|reviews\.io|sociablekit|embedsocial|grw-|wprevpro|judge\.me|yotpo|aggregaterating|"@type"\s*:\s*"review")/i;
/** A profile URL, not a share button (sharer, intent, share?url): in a link, or quoted anywhere else on the page —
 *  a profile listed only in the structured data's "sameAs" still means the business has one (live check, 20 Nov:
 *  monaqo.in lists Instagram, Facebook and LinkedIn there and nowhere else). */
const SOCIAL_PROFILE = /["']https?:\/\/(www\.|m\.|[a-z]{2}\.)?(instagram\.com|facebook\.com|fb\.com|fb\.me|linkedin\.com\/(company|in|school)|youtube\.com|youtu\.be|x\.com|twitter\.com|pinterest\.(com|co\.in))\/(?!sharer|share|intent|dialog|plugins|tr\b|home\.php)[^"']*["']/i;
const ANALYTICS = /\b(googletagmanager\.com|google-analytics\.com|gtag\s*\(|\bga\s*\(\s*['"]create|ga4|connect\.facebook\.net\/[^"']*\/fbevents|fbq\s*\(|static\.hotjar\.com|clarity\.ms|plausible\.io|cloudflareinsights\.com|stats\.wp\.com|analytics\.tiktok\.com|snap\.licdn\.com|matomo|piwik|segment\.(com|io)\/analytics|cdn\.mxpnl\.com|mixpanel|posthog|umami)/i;

/** <title>'s text, decoded enough to compare (entities for spaces and dashes only). */
function titleOf(html: string): string {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? m[1].replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&#8211;|&ndash;/gi, "–").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";
}
/** A <meta name="description"> with real content, attributes in either order. */
function hasMetaDescription(html: string): boolean {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (/\bname\s*=\s*["']?description["'\s/>]/i.test(tag) && /\bcontent\s*=\s*["']\s*[^"'\s]/i.test(tag)) return true;
  }
  return false;
}

/** Enquiry, proof, social, search-listing and tracking facts from raw HTML. Pure; like contactMarkup, a guess never becomes `true`. */
export function pageMarkup(html: string): Pick<SiteMarkupView, "words" | "enquiryForm" | "contactLink" | "testimonials" | "socialLinks" | "metaDescription" | "title" | "analytics"> {
  const text = visibleText(html);
  return {
    words: text.trim() ? text.trim().split(" ").length : 0,
    enquiryForm: hasEnquiryForm(html) || FORM_TOOLS.test(html),
    contactLink: CONTACT_HREF.test(html) || CONTACT_WORDS.test(html),
    testimonials: TESTIMONIAL_WORDS.test(text) || REVIEW_WIDGETS.test(html),
    socialLinks: SOCIAL_PROFILE.test(html),
    metaDescription: hasMetaDescription(html),
    title: titleOf(html),
    analytics: ANALYTICS.test(html),
  };
}

/** How the app labels them: an observation, with what it may and may not mean. */
export const SITE_SIGNAL_NOTE = "Observed on their home page. A hint worth checking, not proof they need a new website.";
