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
 *
 * Not observed, and so never claimed: whether the site uses HTTPS (the reader only fetches over HTTPS, so a plain-HTTP
 * site shows as unreachable), page speed, accessibility or design quality.
 */
export const OLD_COPYRIGHT_YEARS = 3;
export const SITE_SIGNAL_KINDS = ["no_viewport", "old_copyright", "no_booking", "no_whatsapp"] as const;
export type SiteSignalKind = (typeof SITE_SIGNAL_KINDS)[number];
export interface SiteSignal { signal: SiteSignalKind; value: string; year?: number; quote?: string | null }

/** Short names for filters and exports ("Website gaps"). */
export const SITE_GAP_LABEL: Record<SiteSignalKind, string> = {
  no_viewport: "Not built for phones",
  old_copyright: "Site looks out of date",
  no_booking: "No online booking",
  no_whatsapp: "No WhatsApp link",
};

/** What the reader found in the raw home-page HTML. The newer fields are optional: an older read simply says nothing. */
export interface SiteMarkupView {
  viewport: boolean; copyrightYear: number | null; copyrightText?: string | null;
  booking?: boolean; appointmentBusiness?: boolean; whatsapp?: boolean; phoneLink?: boolean;
}

export function siteSignals(markup: SiteMarkupView | undefined, now: Date): SiteSignal[] {
  if (!markup) return [];
  const out: SiteSignal[] = [];
  if (!markup.viewport) out.push({ signal: "no_viewport", value: "The home page has no mobile viewport tag" });
  const y = markup.copyrightYear;
  if (y !== null && now.getUTCFullYear() - y >= OLD_COPYRIGHT_YEARS) out.push({ signal: "old_copyright", value: `The home page's copyright notice reads ${y}`, year: y, quote: markup.copyrightText ?? null });
  if (markup.appointmentBusiness === true && markup.booking === false) out.push({ signal: "no_booking", value: "No online booking link or booking widget on the home page" });
  if (markup.phoneLink === true && markup.whatsapp === false) out.push({ signal: "no_whatsapp", value: "The home page has a phone number to call but no WhatsApp chat link" });
  return out;
}

/* ── reading the markup (pure: the built-in reader passes the page's raw HTML) ───────────────────────────────── */

/** Hosts of booking tools a business embeds or links to. A link or script from any of these counts as online booking. */
const BOOKING_HOSTS = /\b(calendly\.com|cal\.com|practo\.com|lybrate\.com|setmore\.com|simplybook\.(me|it|in)|acuityscheduling\.com|squareup\.com\/appointments|square\.site\/book|fresha\.com|booksy\.com|zocdoc\.com|youcanbook\.me|tidycal\.com|bookings\.zoho\.(com|in)|zohobookings|meetings\.hubspot\.com|calendar\.app\.google|calendar\.google\.com\/calendar\/appointments|appointy\.com|vagaro\.com|mindbodyonline\.com|bookeo\.com|picktime\.com|10to8\.com|opentable\.(com|co\.in)|eazydiner\.com|dineout|zenoti\.com|setster\.com|book\.housecallpro|docplanner|healthplix|clinicea|eka\.care)/i;
/** A button or link that offers booking in its own words. */
const BOOKING_WORDS = /\b(book (an |your |a )?(appointment|consultation|visit|session|table|slot|class|demo|now|online)|book now|schedule (an |a |your )?(appointment|consultation|visit|call)|make an appointment|request (an )?appointment|appointment booking|online booking|reserve (a |your )?table)\b/i;
const BOOKING_PATH = /href\s*=\s*["'][^"']*\/(book|booking|bookings|appointment|appointments|schedule|reserve|reservations)\b/i;
/** Words that make it an appointment-type business: one where online booking is something a customer would look for. */
const APPOINTMENT_TRADE = /\b(clinic|dental|dentist|orthodont|doctor|physician|hospital|physio|physiotherap|dermatolog|skin care|eye care|optometr|ophthalm|diagnostic|pathology|veterinar|salon|spa|beauty parlou?r|barber|hair studio|nail studio|gym|fitness|yoga|pilates|zumba|restaurant|cafe|café|bistro|hotel|resort|homestay|consultation|appointment|therapy|therapist|counsell?ing|tuition|coaching centre|driving school)\b/i;

const visibleText = (html: string) =>
  html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ");

/** Booking, appointment-type, WhatsApp and phone-link facts from raw HTML. Pure; a guess never becomes `true`. */
export function contactMarkup(html: string): Pick<SiteMarkupView, "booking" | "appointmentBusiness" | "whatsapp" | "phoneLink"> {
  const text = visibleText(html);
  const booking = BOOKING_HOSTS.test(html) || BOOKING_WORDS.test(text) || BOOKING_PATH.test(html);
  const appointmentBusiness = APPOINTMENT_TRADE.test(text);
  const whatsapp = /\b(wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com|whatsapp:\/\/|wa\.link\/)/i.test(html) || (/\bwhatsapp\b/i.test(text) && /href\s*=\s*["'][^"']*whatsapp/i.test(html));
  const phoneLink = /href\s*=\s*["']tel:\+?[\d\s().-]{6,}/i.test(html);
  return { booking, appointmentBusiness, whatsapp, phoneLink };
}

/** How the app labels them: an observation, with what it may and may not mean. */
export const SITE_SIGNAL_NOTE = "Observed on their home page. A hint worth checking, not proof they need a new website.";
