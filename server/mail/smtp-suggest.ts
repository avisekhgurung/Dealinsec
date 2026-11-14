/**
 * "Which mail server does this address use?" Most people who own you@theirstudio.in have never seen the words
 * "outgoing server", so the form fills it in for them: the domain's public mail records (MX) say who hosts the mailbox,
 * and each host publishes one outgoing server. A guess to save typing, never a requirement: every field stays editable,
 * an unknown host leaves them empty, and nothing is connected until the person's own server accepts the sign-in.
 *
 * Only hosts whose published server was confirmed to answer on that port are listed (14 Nov 2026). Adding one is
 * adding a row; a wrong row costs someone a failed sign-in, so a host is left out rather than guessed.
 */
import { Resolver } from "node:dns/promises";

export interface SmtpSuggestion {
  host: string | null;
  port: 465 | 587 | null;
  /** Who hosts the mailbox, in the name the person knows ("Zoho Mail", "GoDaddy"). */
  provider: string | null;
  /** One line of help for that host: where its app password is made, or what to use instead. */
  note: string | null;
  /** Microsoft hosts it: a password no longer works there, the Outlook button does. */
  useOutlook: boolean;
}

const NONE: SmtpSuggestion = { host: null, port: null, provider: null, note: null, useOutlook: false };
const row = (host: string, port: 465 | 587, provider: string, note: string | null = null): SmtpSuggestion => ({ host, port, provider, note, useOutlook: false });

const APP_PASSWORD = {
  google: "Use a Google app password, not your normal password: Google Account → Security → 2-Step Verification → App passwords.",
  zoho: "If two-factor sign-in is on, use a Zoho app password: Zoho Mail → My Account → Security → App Passwords.",
  yahoo: "Use a Yahoo app password: Account Security → Generate app password.",
  icloud: "Use an app-specific password: account.apple.com → Sign-In and Security → App-Specific Passwords.",
};

/** By who answers for the domain's mail. First match wins. */
const BY_MX: [RegExp, SmtpSuggestion][] = [
  [/(^|\.)outlook\.com$/, { ...NONE, provider: "Microsoft 365", useOutlook: true, note: "This mailbox is on Microsoft 365. Use the Outlook button: Microsoft no longer accepts a password here." }],
  [/(^|\.)(google|googlemail)\.com$/, row("smtp.gmail.com", 465, "Google Workspace", APP_PASSWORD.google)],
  [/(^|\.)zoho\.in$/, row("smtp.zoho.in", 465, "Zoho Mail", APP_PASSWORD.zoho)],
  [/(^|\.)zoho\.eu$/, row("smtp.zoho.eu", 465, "Zoho Mail", APP_PASSWORD.zoho)],
  [/(^|\.)zoho\.com$/, row("smtp.zoho.com", 465, "Zoho Mail", APP_PASSWORD.zoho)],
  [/(^|\.)secureserver\.net$/, row("smtpout.secureserver.net", 465, "GoDaddy")],
  [/(^|\.)hostinger\.(com|in)$/, row("smtp.hostinger.com", 465, "Hostinger")],
  [/(^|\.)titan\.email$/, row("smtp.titan.email", 465, "Titan")],
  [/(^|\.)privateemail\.com$/, row("mail.privateemail.com", 465, "Namecheap Private Email")],
  [/(^|\.)yahoodns\.net$/, row("smtp.mail.yahoo.com", 465, "Yahoo Mail", APP_PASSWORD.yahoo)],
  [/(^|\.)icloud\.com$/, row("smtp.mail.me.com", 587, "iCloud Mail", APP_PASSWORD.icloud)],
];

/** Addresses whose host is known from the address itself, with no lookup. */
const BY_DOMAIN: Record<string, SmtpSuggestion> = {
  "gmail.com": row("smtp.gmail.com", 465, "Gmail", APP_PASSWORD.google),
  "googlemail.com": row("smtp.gmail.com", 465, "Gmail", APP_PASSWORD.google),
  "yahoo.com": row("smtp.mail.yahoo.com", 465, "Yahoo Mail", APP_PASSWORD.yahoo),
  "yahoo.in": row("smtp.mail.yahoo.com", 465, "Yahoo Mail", APP_PASSWORD.yahoo),
  "yahoo.co.in": row("smtp.mail.yahoo.com", 465, "Yahoo Mail", APP_PASSWORD.yahoo),
  "ymail.com": row("smtp.mail.yahoo.com", 465, "Yahoo Mail", APP_PASSWORD.yahoo),
  "zohomail.in": row("smtp.zoho.in", 465, "Zoho Mail", APP_PASSWORD.zoho),
  "zohomail.com": row("smtp.zoho.com", 465, "Zoho Mail", APP_PASSWORD.zoho),
  "zoho.com": row("smtp.zoho.com", 465, "Zoho Mail", APP_PASSWORD.zoho),
  "icloud.com": row("smtp.mail.me.com", 587, "iCloud Mail", APP_PASSWORD.icloud),
  "me.com": row("smtp.mail.me.com", 587, "iCloud Mail", APP_PASSWORD.icloud),
};
const MICROSOFT_CONSUMER = /^(outlook|hotmail|live|msn)\.[a-z.]{2,6}$/;
const DOMAIN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export type MxLookup = (domain: string) => Promise<string[]>;

/** The domain's mail hosts, best first. Two seconds, one try: this fills a form in, it must never hold one up. */
const systemMx: MxLookup = async (domain) => {
  const r = new Resolver({ timeout: 2_000, tries: 1 });
  return (await r.resolveMx(domain)).sort((a, b) => a.priority - b.priority).map((m) => m.exchange.toLowerCase().replace(/\.$/, ""));
};

/** The suggestion for whoever hosts this domain's mail, from its mail hosts' names. */
export function suggestionForMx(hosts: readonly string[]): SmtpSuggestion {
  for (const h of hosts) for (const [pattern, s] of BY_MX) if (pattern.test(h)) return s;
  return NONE;
}

export async function suggestSmtp(email: unknown, mx: MxLookup = systemMx): Promise<SmtpSuggestion> {
  const at = typeof email === "string" ? email.trim().toLowerCase().lastIndexOf("@") : -1;
  const domain = at > 0 ? (email as string).trim().toLowerCase().slice(at + 1) : "";
  if (!DOMAIN.test(domain)) return NONE;
  if (MICROSOFT_CONSUMER.test(domain)) return { ...NONE, provider: "Outlook", useOutlook: true, note: "Use the Outlook button for this address: Microsoft no longer accepts a password here." };
  if (BY_DOMAIN[domain]) return BY_DOMAIN[domain];
  try { return suggestionForMx(await mx(domain)); } catch { return NONE; } // no records, or no answer in time: leave the form empty
}
