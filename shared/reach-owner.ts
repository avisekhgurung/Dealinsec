/**
 * The best way to reach the person who decides, when all a company's website gives is a shared inbox (or a phone, or
 * nothing). A company's website says WHAT to write about; it rarely prints the owner's own address, so info@ is
 * treated as what it is: a way in that someone else may read, never "the founder's email".
 *
 * `reachPlan` orders the ways by who is likely to see the message:
 *   1. an address that is a person's own (named / founder@)
 *   2. a small team: their WhatsApp link, then a call — the owner often answers; a bigger company: the owner on LinkedIn
 *   3. the company's own social profiles, then the shared inbox (asking for it to be passed on), then the form
 * `withPassOn` adds one plain sentence to an AI-written email that goes to a shared inbox. Fixed wording, not a model:
 * it says the same thing every time and can't invent anything.
 *
 * Nothing here is fetched or stored: it reads what the lead already has, and its links are ones the person opens.
 * Pure: no network, no model.
 */
import type { Channel } from "./channels";
import { parseHeadcount } from "./fit";
import { mailboxKind, type MailboxKind } from "./site-emails";
import type { SocialLinks } from "./social-links";
import { ownerSearchUrl } from "./social-paths";

export type ReachKey = "email" | "whatsapp" | "call" | "linkedin" | "instagram" | "facebook" | "inbox" | "form";

export interface ReachStep {
  key: ReachKey;
  label: string;
  why: string;
  /** The message channel this leads to on the message page, if any. */
  channel: Channel | null;
  /** What to open: the person's own LinkedIn search, a profile their site links to, or the phone's dialler. */
  href: string | null;
  /** What that link says ("Search LinkedIn"), when there is one. */
  action: string | null;
}

export interface ReachInput {
  company: string;
  email?: string | null;
  /** The lead's own contact email (typed by the person, or tied to the contact by a checked source). */
  emailTied?: boolean;
  contactName?: string | null;
  contactRole?: string | null;
  /** The company's size as text ("11-50", "about 8 people"), when known. */
  size?: string | null;
  phone?: string | null;
  phoneSource?: "you" | "website" | null;
  socials?: Partial<SocialLinks> | null;
  contactForm?: string | null;
}

export interface ReachPlan {
  /** Whose address it is, when there is one. */
  mailbox: MailboxKind | null;
  /** Said under the address when it isn't a person's own; null when it is, or when there is no address. */
  note: string | null;
  /** Best first; always at least one. */
  steps: ReachStep[];
}

/** Over this many people, whoever answers the phone is rarely the owner. */
export const SMALL_TEAM_MAX = 10;
/** true = more than a small team; unknown counts as small, as most local businesses are. */
export function biggerTeam(size: string | null | undefined): boolean {
  const h = size ? parseHeadcount(size) : null;
  return !!h && h.min > SMALL_TEAM_MAX;
}

export const MAILBOX_NOTE: Record<MailboxKind, string | null> = {
  named: null,
  owner: null,
  shared: "Shared inbox, not the owner's own address. Anyone on their team may read it.",
  free: "Looks like the business's main inbox. In a small business the owner often reads it.",
  unnamed: "Looks like one person's own address, but their website doesn't say whose.",
};

const http = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

export function reachPlan(i: ReachInput): ReachPlan {
  const s = i.socials ?? {};
  const name = i.contactName?.trim() || null;
  const big = biggerTeam(i.size);
  const mailbox = mailboxKind(i.email, { name, tied: i.emailTied });
  const digits = (i.phone ?? "").replace(/[^\d+]/g, "");
  const who = name ?? "the owner";

  const step: Partial<Record<ReachKey, ReachStep>> = {};
  if (mailbox && mailbox !== "shared") {
    step.email = {
      key: "email", label: "Email", channel: "email", href: null, action: null,
      why: mailbox === "named" && name ? `This is ${name}'s own address${i.contactRole?.trim() ? ` (${i.contactRole.trim()})` : ""}.` : mailbox === "owner" ? "This address belongs to whoever runs the company." : mailbox === "named" ? "This is the contact's own address." : MAILBOX_NOTE[mailbox]!,
    };
  }
  if (s.whatsapp) step.whatsapp = { key: "whatsapp", label: "WhatsApp", channel: "whatsapp", href: null, action: null, why: big ? "Their website invites WhatsApp messages. Ask who handles this." : "Their website invites WhatsApp messages. In a small team the owner often answers." };
  if (digits.replace(/\D/g, "").length >= 6) {
    step.call = {
      key: "call", label: `Call and ask for ${who}`, channel: "whatsapp", href: `tel:${digits}`, action: "Call",
      why: `${i.phoneSource === "you" ? "You added this number." : "This number is on their website."} ${big ? "Ask who handles this and for their own email." : "In a small team the owner often answers."} Send a WhatsApp only after they say yes.`,
    };
  }
  const personal = s.linkedin && /\/in\//i.test(s.linkedin) ? http(s.linkedin) : null;
  step.linkedin = personal
    ? { key: "linkedin", label: "LinkedIn", channel: "linkedin", href: personal, action: "Open the profile", why: "Their website links this person's profile. Check who it is, then send a connection note." }
    : { key: "linkedin", label: `Find ${who} on LinkedIn`, channel: "linkedin", href: ownerSearchUrl(i.company, name), action: "Search LinkedIn", why: name ? `Send ${name} a short connection note.` : "Look for the owner, founder or director, then send a short connection note." };
  if (s.instagram) step.instagram = { key: "instagram", label: "Instagram", channel: "instagram", href: null, action: null, why: big ? "Their website links this account. Ask who handles this." : "Their website links this account. In a small business the owner often runs it." };
  if (s.facebook) step.facebook = { key: "facebook", label: "Facebook", channel: "messenger", href: null, action: null, why: "Their website links this page." };
  if (mailbox === "shared") step.inbox = { key: "inbox", label: "Email the shared inbox", channel: "email", href: null, action: null, why: `Mika asks them to pass it on${name ? ` to ${name}` : ""}.` };
  const form = http(i.contactForm);
  if (form) step.form = { key: "form", label: "Contact form", channel: null, href: form, action: "Open the form", why: "Often read by the same people as a shared inbox." };

  const own = mailbox === "named" || mailbox === "owner";
  const order: ReachKey[] = big
    ? [...(own ? ["email" as const] : []), "linkedin", ...(own ? [] : ["email" as const]), "whatsapp", "call", "instagram", "facebook", "inbox", "form"]
    : [...(own ? ["email" as const] : []), "whatsapp", "call", ...(own ? [] : ["email" as const]), "linkedin", "instagram", "facebook", "inbox", "form"];
  return { mailbox, note: mailbox ? MAILBOX_NOTE[mailbox] : null, steps: order.map((k) => step[k]).filter((x): x is ReachStep => !!x) };
}

/* ── the line in an email to a shared inbox ─────────────────────────────── */

const ALREADY = /\b(?:pass(?:ing)?|forward(?:ing)?)\s+(?:this|it)\b|\bright person\b/i;
/** A plain person's name: letters, spaces and . ' - only, so nothing else from a page can reach the sentence. */
const PLAIN_NAME = new RegExp("^[\\p{L}][\\p{L}\\p{M} .'’-]{1,58}$", "u");

export function passOnLine(name: string | null | undefined): string {
  const n = name?.replace(/\s+/g, " ").trim() ?? "";
  return PLAIN_NAME.test(n) ? `If this reaches someone else, please pass it on to ${n}.` : "If you're not the right person for this, please pass it on to whoever is.";
}

/**
 * The email with the line added as its own paragraph, after the paragraph that asks the question and before the
 * sign-off. Left exactly as it was when the line wouldn't sit cleanly (no question, no sign-off after it), when the
 * email already asks for this, or when it would grow past `max`.
 */
export function withPassOn(body: string, i: { name?: string | null; max: number }): string {
  if (ALREADY.test(body)) return body;
  const q = body.lastIndexOf("?");
  if (q < 0) return body;
  const nl = body.indexOf("\n", q);
  if (nl < 0 || !body.slice(nl).trim()) return body;
  const out = `${body.slice(0, nl).trimEnd()}\n\n${passOnLine(i.name)}\n\n${body.slice(nl).trimStart()}`;
  return out.length <= i.max ? out : body;
}
