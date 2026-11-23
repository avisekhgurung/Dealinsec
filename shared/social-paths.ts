/**
 * "Find contact on social": where a person can look for the right person at a company, as plain links they open.
 *
 * DealInSec never logs in to, scrapes or reads LinkedIn, Instagram, Facebook or Google Maps. Every path here is
 * one of two things:
 *  - a profile the company's OWN website links to (shared/social-links.ts), labelled "On their website", or
 *  - a public search the person opens in their own browser: a Google search limited to that site, or a Google Maps
 *    search, labelled "Search". DealInSec fetches none of these and stores nothing from them.
 *
 * Which of them to try first is shared/reach-owner.ts. Pure: no network, no model.
 */
import type { Channel } from "./channels";
import type { SocialLinks } from "./social-links";

export type ContactPathKind = "linkedin_owner" | "linkedin_company" | "instagram" | "facebook" | "google_listing" | "whatsapp" | "contact_page";

export interface ContactPath {
  kind: ContactPathKind;
  /** What the button says, e.g. "Find the owner on LinkedIn". */
  label: string;
  href: string;
  /** true = a profile their website links to; false = a search the person opens. */
  found: boolean;
  /** The message channel this path leads to on the message page, if any. */
  channel: Channel | null;
}

export interface PathsInput {
  company: string;
  /** City or area, to narrow a search ("Siliguri"). */
  place?: string | null;
  /** The contact person's name, when known: the LinkedIn search then looks for them. */
  personName?: string | null;
  socials?: Partial<SocialLinks> | null;
  /** The lead's Google Maps listing (built from the place ID only). */
  listingUrl?: string | null;
  contactForm?: string | null;
}

const google = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
const quoted = (s: string) => `"${s.replace(/"/g, "").trim()}"`;
const httpOnly = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

/** The first city-like part of a location ("Siliguri, West Bengal, India" → "Siliguri"). */
export function placeWord(location: string | null | undefined): string | null {
  const first = (location ?? "").split(",")[0]?.trim() ?? "";
  return first && first.length <= 40 && !/^(india|remote|online|worldwide)$/i.test(first) ? first : null;
}

/** A public search, in the person's own browser, for the owner's LinkedIn profile (or the known contact's). */
export function ownerSearchUrl(company: string, personName?: string | null): string {
  const person = personName?.trim(), c = company.replace(/\s+/g, " ").trim();
  return google(person ? `site:linkedin.com/in ${quoted(person)} ${quoted(c)}` : `site:linkedin.com/in ${quoted(c)} (owner OR founder OR director OR partner)`);
}

export function socialContactPaths(i: PathsInput): ContactPath[] {
  const company = i.company.replace(/\s+/g, " ").trim();
  if (!company) return [];
  const place = i.place?.trim() || null;
  const s = i.socials ?? {};
  const out: ContactPath[] = [];

  // The owner: a person, so always a search (their own profile is rarely on the company site). With a known name the
  // search looks for that person at that company; otherwise for owner / founder / director titles.
  const person = i.personName?.trim();
  out.push({
    kind: "linkedin_owner",
    label: person ? `Find ${person} on LinkedIn` : "Find the owner on LinkedIn",
    href: ownerSearchUrl(company, person),
    found: false, channel: "linkedin",
  });
  out.push(s.linkedin && s.linkedin.includes("/company/")
    ? { kind: "linkedin_company", label: "Their LinkedIn page", href: s.linkedin, found: true, channel: "linkedin" }
    : { kind: "linkedin_company", label: "Find their LinkedIn page", href: google(`site:linkedin.com/company ${quoted(company)}`), found: false, channel: "linkedin" });
  out.push(s.instagram
    ? { kind: "instagram", label: `Instagram @${s.instagram}`, href: `https://www.instagram.com/${encodeURIComponent(s.instagram)}/`, found: true, channel: "instagram" }
    : { kind: "instagram", label: "Find their Instagram", href: google(`site:instagram.com ${quoted(company)}${place ? ` ${place}` : ""}`), found: false, channel: "instagram" });
  out.push(s.facebook
    ? { kind: "facebook", label: "Their Facebook page", href: `https://www.facebook.com/${encodeURIComponent(s.facebook)}`, found: true, channel: "messenger" }
    : { kind: "facebook", label: "Find their Facebook page", href: google(`site:facebook.com ${quoted(company)}${place ? ` ${place}` : ""}`), found: false, channel: "messenger" });
  const listing = httpOnly(i.listingUrl);
  out.push(listing
    ? { kind: "google_listing", label: "Their Google listing", href: listing, found: true, channel: null }
    : { kind: "google_listing", label: "Find their Google listing", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([company, place].filter(Boolean).join(" "))}`, found: false, channel: null });
  if (s.whatsapp) out.push({ kind: "whatsapp", label: `WhatsApp ${s.whatsapp}`, href: `https://wa.me/${s.whatsapp.replace(/\D/g, "")}`, found: true, channel: "whatsapp" });
  const form = httpOnly(i.contactForm);
  if (form) out.push({ kind: "contact_page", label: "Their contact page", href: form, found: true, channel: null });
  return out;
}
