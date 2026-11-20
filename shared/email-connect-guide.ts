/**
 * How a person in India connects their own email to send from DealInSec (Settings → Email), one kind of mailbox at
 * a time, in short steps written for someone who has never heard the words "SMTP" or "app password".
 *
 * The mailbox is connected by its outgoing server and a password (server/mail/smtp-client.ts): no provider has to
 * approve DealInSec for that, which is why it is the one kind still offered after Google refused OAuth verification.
 * Nothing is saved unless the person's own mail server accepts the sign-in, so a wrong step here costs one failed try.
 */

export type EmailGuideKey = "gmail" | "zoho" | "business" | "other";

export interface EmailGuide {
  key: EmailGuideKey;
  name: string;
  /** One line under the name: which addresses it covers. */
  covers: string;
  /** The server and port filled in when this kind is picked; null: found from the address, or typed. */
  host: string | null;
  port: 465 | 587 | null;
  /** What the password field is called for this kind. */
  passwordLabel: string;
  passwordPlaceholder: string;
  steps: { text: string; link?: { label: string; href: string } }[];
  /** Read before the steps: what must be true first. */
  before?: string;
  /** If the sign-in fails: the usual reason for this kind. */
  ifItFails: string;
  /** Google app passwords are shown in four groups of four; the spaces are not part of the password. */
  stripSpaces?: boolean;
}

export const EMAIL_GUIDES: EmailGuide[] = [
  {
    key: "gmail",
    name: "Gmail",
    covers: "@gmail.com, and Google Workspace addresses",
    host: "smtp.gmail.com",
    port: 465,
    passwordLabel: "Google app password",
    passwordPlaceholder: "16 letters, e.g. abcd efgh ijkl mnop",
    before: "Your normal Gmail password won't work here. Google gives you a separate 16-letter \"app password\" for apps like DealInSec. It takes about 2 minutes.",
    steps: [
      { text: "Turn on 2-Step Verification (Google needs it before it gives app passwords). It asks for your phone number once.", link: { label: "Open 2-Step Verification", href: "https://myaccount.google.com/signinoptions/twosv" } },
      { text: "Open App passwords. Type the name DealInSec and press Create.", link: { label: "Open App passwords", href: "https://myaccount.google.com/apppasswords" } },
      { text: "Google shows a 16-letter password in a yellow box. Copy it. (You can't see it again, but you can always make a new one.)" },
      { text: "Paste it below with your Gmail address and press Connect." },
    ],
    ifItFails: "Check you pasted the app password, not your normal password. If the App passwords page says \"not available\", 2-Step Verification is still off, or your company's Google admin has blocked app passwords.",
    stripSpaces: true,
  },
  {
    key: "zoho",
    name: "Zoho Mail",
    covers: "@zohomail.in, and your own domain on Zoho",
    host: "smtp.zoho.in",
    port: 465,
    passwordLabel: "Zoho password or app password",
    passwordPlaceholder: "Your Zoho password, or an app password",
    before: "Zoho's free plan doesn't let other apps send email. Mail Lite or any paid plan does.",
    steps: [
      { text: "If you sign in to Zoho with an OTP or the Zoho OneAuth app, make an app password: Security → App Passwords → Generate New Password, name it DealInSec.", link: { label: "Open Zoho security", href: "https://accounts.zoho.in/home#security/app_password" } },
      { text: "If you don't use an OTP, your normal Zoho password works." },
      { text: "Type your email and the password below and press Connect." },
    ],
    ifItFails: "If your email is on your own domain (you@yourcompany.in), open \"Mail server settings\" and change the server to smtppro.zoho.in. Also check SMTP access is on: Zoho Mail → Settings → Mail Accounts → IMAP / SMTP.",
  },
  {
    key: "business",
    name: "Business email",
    covers: "GoDaddy, Hostinger, Titan, BigRock, or your website's hosting",
    host: null,
    port: 465,
    passwordLabel: "Email password",
    passwordPlaceholder: "The password you use for webmail",
    steps: [
      { text: "Type your business email below. DealInSec finds the mail server for most Indian hosts on its own." },
      { text: "Use the same password you use to open this email in webmail." },
      { text: "If the server isn't filled in, open \"Mail server settings\" and type it. Common ones: Titan smtp.titan.email · Hostinger smtp.hostinger.com · GoDaddy smtpout.secureserver.net · most other hosts mail.yourdomain.com (port 465)." },
    ],
    ifItFails: "Ask your hosting company for the \"SMTP server and port\" for your email, or check their help page. Port 465 works for most; try 587 if 465 fails.",
  },
  {
    key: "other",
    name: "Other",
    covers: "Yahoo, iCloud, or any other mail service",
    host: null,
    port: 465,
    passwordLabel: "Password or app password",
    passwordPlaceholder: "Password or app password",
    steps: [
      { text: "Type your email below. DealInSec fills in the mail server when it knows it." },
      { text: "Yahoo and iCloud need an app password (made in their account security settings), not your normal password." },
      { text: "Outlook, Hotmail and Microsoft 365 addresses can't be connected: Microsoft no longer accepts a password from apps. Use Gmail, Zoho or your business email instead." },
    ],
    ifItFails: "Search your email provider's help for \"SMTP settings\" and type the server and port under \"Mail server settings\".",
  },
];

export const emailGuide = (k: EmailGuideKey): EmailGuide => EMAIL_GUIDES.find((g) => g.key === k) ?? EMAIL_GUIDES[0];

/** Which guide an address belongs to, from the address alone. Null when the address doesn't tell. */
export function guideForAddress(email: string): EmailGuideKey | null {
  const d = email.trim().toLowerCase().split("@")[1] ?? "";
  if (!d) return null;
  if (d === "gmail.com" || d === "googlemail.com") return "gmail";
  if (/^zoho(mail)?\.(in|com|eu)$/.test(d)) return "zoho";
  if (/^(yahoo|ymail|icloud|me|outlook|hotmail|live|msn)\./.test(d)) return "other";
  return null;
}

/** The password as typed, with a Google app password's display spaces removed. */
export function cleanPassword(raw: string, g: EmailGuide): string {
  return g.stripSpaces ? raw.replace(/\s+/g, "") : raw;
}

/** What the connected card promises, in one place so it stays true to the server's rules. */
export const SENDING_PROMISES = (cap: number | null | undefined) => [
  "DealInSec sends only when you press Send on a message, one email at a time. Nothing goes out on its own.",
  "Follow-ups are written for you, never sent by themselves: at most two, and they stop the moment you press \"They replied\".",
  cap ? `At most ${cap} emails a day from this address, so your email isn't marked as spam.` : "A daily limit keeps your email from being marked as spam.",
  "Your password is stored encrypted and is only used to send. DealInSec never reads your inbox.",
  "Some mail services don't keep a copy in your Sent folder when an app sends for you.",
];

/**
 * How follow-ups work after an email goes out from the connected address, in the person's words. The one source for
 * Settings → Email, the message page and the help copy, so the app says the same thing everywhere. The rule itself is
 * the server's (shared/followup-policy.ts: 3 then 5 business days; server/sales/followups.ts writes a draft, never sends).
 */
export const FOLLOW_UP_STEPS = [
  { title: "You send the first email", text: "Press Send on the message. It goes out from your own email address." },
  { title: "No reply in 3 working days?", text: "DealInSec writes a short follow-up for you. You read it, then press Send, or Skip." },
  { title: "Still no reply 5 working days later?", text: "One last follow-up, the same way. After that, no more emails go to them." },
  { title: "They replied?", text: "Press \"They replied\" on the message page and paste what they wrote. DealInSec can't read your inbox, so this is how follow-ups stop, and Mika can draft your answer." },
] as const;

/** The same process in one line, for notes under a Send button. */
export const FOLLOW_UP_SUMMARY = "If they don't reply, a short follow-up is written for you after 3 working days, and one last one 5 working days later. Each waits for you to press Send or Skip; press \"They replied\" when they answer.";
