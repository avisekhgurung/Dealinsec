/**
 * Email addresses a company publishes on its OWN website, and which named person each one belongs to. Pure: no
 * network, no model, nothing guessed. An address is only ever one the page itself shows (a mailto link, the visible
 * text, structured data, or Cloudflare's email protection, which hides a shown address from bots and is decoded here).
 *
 *   person    the local part matches a person the site names ("priya.shah@acme.in" and "Priya Shah, Founder"), or a
 *             title mailbox ("founder@acme.in") when exactly one person on the site holds that title
 *   direct    looks like one person's own address but the site doesn't say whose ("rahul@acme.in")
 *   general   a shared mailbox: info@, hello@, sales@, careers@…
 *
 * Only the company's own domain counts, plus a free-mail address (Gmail, Yahoo, Rediffmail…) printed on its site,
 * which small businesses often use as their main inbox. An address on any other domain (the web designer's, a
 * platform's) is not the company's and is dropped. Never a pattern guess: an address nobody published is not evidence.
 */

export type SiteEmailKind = "person" | "direct" | "general";
export interface SiteEmail { email: string; kind: SiteEmailKind; url: string; personIndex?: number }
export interface NamedPerson { name: string; title?: string | null }
/** emailStatus stored on a person whose address was printed on the company's own site. */
export const ON_SITE = "on_site";
/** Whether a person's email may be used to write to them: verified by the contact provider, or published by the company itself. */
export const usableEmailStatus = (s: unknown): boolean => s === "verified" || s === ON_SITE;

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com", "rocketmail.com", "outlook.com", "outlook.in", "hotmail.com", "hotmail.co.uk",
  "live.com", "live.in", "msn.com", "rediffmail.com", "icloud.com", "me.com", "mac.com", "protonmail.com", "proton.me", "pm.me", "zoho.com", "zohomail.in", "zohomail.com", "aol.com", "gmx.com", "mail.com",
]);
/** Shapes that are never someone's address: placeholders, image names ("logo@2x.png"), tracking and platform mailboxes. */
const JUNK_DOMAIN = /(^|\.)(example\.(com|org|net)|domain\.com|yourdomain\.com|yoursite\.com|website\.com|company\.com|email\.com|test\.com|sentry\.io|sentry-next\.wixpress\.com|wixpress\.com|wix\.com|squarespace\.com|godaddy\.com|wordpress\.(com|org)|shopify\.com|mailchimp\.com|hubspot\.com)$/i;
const JUNK_TLD = /\.(png|jpe?g|gif|svg|webp|avif|ico|css|js|json|xml|pdf|mp4|webm|woff2?|ttf)$/i;
const JUNK_LOCAL = /^(name|yourname|your\.?name|firstname|first\.?last|john\.?doe|jane\.?doe|johndoe|janedoe|user|username|email|youremail|test|someone|me|abc|xyz|xxx+)$/i;
/** Shared mailboxes: anyone on the team may read them. A trailing number or region ("sales2", "info.in") is the same mailbox. */
const ROLE = /^(info|information|hello|hi|hey|contact|contactus|contact\.us|contact-us|enquiry|enquiries|enquire|inquiry|inquiries|sales|support|help|helpdesk|admin|administrator|office|mail|email|team|careers?|jobs?|hr|recruit(ment|ing)?|hiring|talent|billing|accounts?|accounting|finance|invoices?|payments?|marketing|press|media|pr|news|newsletter|no-?reply|donotreply|do-not-reply|webmaster|postmaster|hostmaster|abuse|privacy|legal|compliance|security|feedback|service|services|customerservice|customercare|customer\.care|care|booking|bookings|reservations?|orders?|shop|store|studio|business|biz|partners?|partnerships?|collab(s|oration)?|events?|general|reception|frontdesk|appointments?|query|queries|projects?|work|hire|design|dev|developers?|tech|it|ops|operations|management|connect|social|community|ask|online|web|digital|official|corporate|enquiry\.desk)(?:[._-]?(?:\d+|in|india|uk|us|ae|global|team|desk))?$/i;
/** A mailbox named after a role a person holds: matched to that person when exactly one person has that title. */
const TITLE_BOX: Record<string, RegExp> = {
  ceo: /\b(ceo|chief executive)\b/i, founder: /\bfounder\b/i, cofounder: /\bco-?founder\b/i, owner: /\bowner|proprietor\b/i,
  director: /\bdirector\b/i, md: /\bmanaging director\b|\bmd\b/i, principal: /\bprincipal\b/i, partner: /\bpartner\b/i, president: /\bpresident\b/i,
};

const EMAIL = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,24}/gi;

/** Cloudflare's email protection: the first byte is the key, every following byte is XORed with it. */
export function decodeCfEmail(hex: string): string | null {
  if (!/^[0-9a-f]{4,400}$/i.test(hex) || hex.length % 2) return null;
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,24}$/i.test(out) ? out : null;
}

const decodeEntities = (s: string) => s
  .replace(/&#(\d{2,5});/g, (_, n) => { const c = Number(n); return c > 31 && c < 0x10000 ? String.fromCharCode(c) : ""; })
  .replace(/&#x([0-9a-f]{2,4});/gi, (_, h) => { const c = parseInt(h, 16); return c > 31 && c < 0x10000 ? String.fromCharCode(c) : ""; })
  .replace(/&(amp|commat);/gi, (m, n) => (n.toLowerCase() === "amp" ? "&" : "@")).replace(/&period;/gi, ".");

/** "priya [at] acme [dot] in", "priya(at)acme.in": a shown address written to dodge bots. */
const deobfuscate = (s: string) => s
  .replace(/\s*[[({]\s*at\s*[\])}]\s*/gi, "@")
  .replace(/\s*[[({]\s*dot\s*[\])}]\s*/gi, ".");

function clean(raw: string): string | null {
  const e = raw.trim().replace(/^mailto:/i, "").split("?")[0].replace(/^[._%+-]+|[._%+-]+$/g, "").toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return null;
  const local = e.slice(0, at), domain = e.slice(at + 1).replace(/^www\./, "");
  if (local.length > 64 || domain.length > 253 || !domain.includes(".")) return null;
  if (JUNK_TLD.test(domain) || JUNK_DOMAIN.test(domain) || JUNK_LOCAL.test(local) || /^[0-9a-f]{16,}$/.test(local)) return null;
  return `${local}@${domain}`;
}

/**
 * Every address the page shows, at most `max`: mailto links, the visible text, structured data and Cloudflare-protected
 * addresses. Script and style bodies are skipped (they hold tracking keys and template placeholders, not contacts),
 * except JSON-LD, where a company states its own email.
 */
export function emailsInHtml(html: string, max = 20): string[] {
  const src = html.slice(0, 1_500_000);
  const out = new Set<string>();
  const add = (raw: string | null | undefined) => { const e = raw ? clean(raw) : null; if (e && out.size < max) out.add(e); };
  for (const m of Array.from(src.matchAll(/data-cfemail\s*=\s*["']?([0-9a-f]+)/gi))) add(decodeCfEmail(m[1]));
  for (const m of Array.from(src.matchAll(/\/cdn-cgi\/l\/email-protection#([0-9a-f]+)/gi))) add(decodeCfEmail(m[1]));
  for (const m of Array.from(src.matchAll(/href\s*=\s*["']\s*mailto:([^"'?]+)/gi))) { try { add(decodeURIComponent(decodeEntities(m[1]))); } catch { add(decodeEntities(m[1])); } }
  const ld = Array.from(src.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]{0,60000}?)<\/script>/gi)).map((m) => m[1]).join("\n");
  const visible = src.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
  for (const text of [deobfuscate(decodeEntities(visible)), ld]) for (const m of Array.from(text.matchAll(EMAIL))) add(m[0]);
  return Array.from(out);
}

/** The same, from plain text or markdown (a paid reader's output). */
export function emailsInText(text: string, max = 20): string[] {
  const out = new Set<string>();
  for (const m of Array.from(deobfuscate(text.slice(0, 200_000)).matchAll(EMAIL))) { const e = clean(m[0]); if (e && out.size < max) out.add(e); }
  return Array.from(out);
}

const HONORIFIC = /^(dr|mr|mrs|ms|miss|mx|er|ca|cs|adv|prof|shri|smt|sri|sir|capt|col)\.?$/i;
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** A name's parts, lowercase letters only: "Dr. Priya K. Shah" → first "priya", last "shah". */
export function nameParts(name: string): { first: string; last: string | null } | null {
  const toks = fold(name).split(/[\s,]+/).map((t) => t.replace(/[^a-z'-]/g, "").replace(/['-]/g, "")).filter((t) => t && !HONORIFIC.test(t));
  if (!toks.length) return null;
  const first = toks[0], last = toks.length > 1 ? toks[toks.length - 1] : null;
  return first.length >= 2 ? { first, last: last && last.length >= 2 ? last : null } : null;
}

/** How specifically a local part names this person: 3 = first and last, 2 = an initial and a name, 1 = first name alone, 0 = no. */
export function personMatch(local: string, name: string): number {
  const n = nameParts(name);
  if (!n) return 0;
  const l = local.toLowerCase().replace(/\+.*$/, "").replace(/\d+$/, "");
  const { first: f, last } = n;
  if (last) {
    const full = [`${f}.${last}`, `${f}_${last}`, `${f}-${last}`, `${f}${last}`, `${last}.${f}`, `${last}_${f}`, `${last}${f}`];
    if (full.includes(l)) return 3;
    const initial = [`${f[0]}.${last}`, `${f[0]}${last}`, `${f[0]}_${last}`, `${f}.${last[0]}`, `${f}${last[0]}`, `${f}_${last[0]}`, `${last}.${f[0]}`, `${last}${f[0]}`];
    if (initial.includes(l)) return 2;
  }
  return f.length >= 3 && l === f ? 1 : 0;
}

function emailDomainOk(domain: string, company: string): "own" | "free" | null {
  const c = company.toLowerCase().replace(/^www\./, "");
  if (domain === c || domain.endsWith(`.${c}`)) return "own";
  return FREE_MAIL.has(domain) ? "free" : null;
}

/**
 * The company's own addresses among those found on its pages, each tied to a named person when the address says
 * whose it is. An address matching two people (two Priyas, only "priya@") is not given to either. `found` lists each
 * address with the page it was on (first page wins).
 */
export function classifySiteEmails(found: { email: string; url: string }[], companyDomain: string, people: NamedPerson[]): SiteEmail[] {
  const seen = new Map<string, string>();
  for (const f of found) { const e = clean(f.email); if (e && !seen.has(e)) seen.set(e, f.url); }
  const out: SiteEmail[] = [];
  const taken = new Map<number, number>(); // person index → the best match strength given so far
  const candidates: { email: string; url: string; person: number; strength: number }[] = [];
  for (const [email, url] of Array.from(seen.entries())) {
    const at = email.lastIndexOf("@");
    const local = email.slice(0, at), domain = email.slice(at + 1);
    const where = emailDomainOk(domain, companyDomain);
    if (!where) continue;
    // A person whose name the address spells out.
    const scores = people.map((p, i) => ({ i, s: personMatch(local, p.name) })).filter((x) => x.s > 0);
    const best = scores.length ? Math.max(...scores.map((x) => x.s)) : 0;
    const top = scores.filter((x) => x.s === best);
    if (top.length === 1) { candidates.push({ email, url, person: top[0].i, strength: best }); continue; }
    // A title mailbox ("founder@") held by exactly one named person.
    const box = local.replace(/[._-]?\d+$/, "").replace(/[^a-z]/g, "");
    const titleRe = TITLE_BOX[box];
    if (titleRe && where === "own") {
      const holders = people.map((p, i) => ({ i, t: p.title ?? "" })).filter((x) => titleRe.test(x.t));
      if (holders.length === 1) { candidates.push({ email, url, person: holders[0].i, strength: 1 }); continue; }
    }
    if (top.length > 1) continue; // whose it is can't be told
    out.push({ email, url, kind: ROLE.test(local) || (titleRe && where === "own") ? "general" : "direct" });
  }
  // Each person gets their most specific address; a weaker one for the same person is still theirs but not used.
  candidates.sort((a, b) => b.strength - a.strength);
  for (const c of candidates) {
    if (taken.has(c.person)) { out.push({ email: c.email, url: c.url, kind: "direct" }); continue; }
    taken.set(c.person, c.strength);
    out.push({ email: c.email, url: c.url, kind: "person", personIndex: c.person });
  }
  return out;
}

/**
 * Who is likely to read an address, judged from the address alone (and the contact's name, when one is known):
 *   named    it spells out the contact's name, or the lead ties it to that contact (`tied`)
 *   owner    a title mailbox: founder@, ceo@, owner@ …
 *   shared   info@, sales@, or the company's own name: anyone on the team may read it
 *   free     a Gmail / Yahoo / Rediffmail address: often a small business's main inbox
 *   unnamed  looks like one person's own address, but whose isn't known
 * A shared mailbox stays shared even when a contact's name sits beside it on the lead.
 */
export type MailboxKind = "named" | "owner" | "shared" | "free" | "unnamed";
export function mailboxKind(email: string | null | undefined, i: { name?: string | null; tied?: boolean } = {}): MailboxKind | null {
  const e = email ? clean(email) : null;
  if (!e) return null;
  const at = e.lastIndexOf("@");
  const local = e.slice(0, at), domain = e.slice(at + 1);
  if (i.name && personMatch(local, i.name) > 0) return "named";
  // "info@", and "acme@acme.in": the company's own name is its front desk, not a person.
  const squash = (s: string) => s.replace(/[^a-z0-9]/g, "");
  const box = local.replace(/[._-]?\d+$/, "").replace(/[^a-z]/g, "");
  const free = FREE_MAIL.has(domain);
  if (ROLE.test(local) || (!free && squash(local) === squash(domain.split(".")[0]))) return "shared";
  if (TITLE_BOX[box] && !free) return "owner";
  if (i.tied && i.name?.trim()) return "named";
  return free ? "free" : "unnamed";
}
