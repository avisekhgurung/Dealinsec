/**
 * Connecting a Gmail mailbox: the words both sides use. The callback sends the browser back to Settings with one
 * of these fixed outcome codes; the page shows the matching sentence and never renders text from the URL.
 */

export const CONNECT_OUTCOMES = {
  connected: "Gmail connected. Sending from it arrives in a later update; nothing is sent automatically.",
  reconnected: "Gmail reconnected.",
  denied: "You cancelled on the Google screen, so nothing was connected.",
  expired: "That connection attempt took too long. Start again.",
  invalid_request: "That connection link isn't valid any more. Start again from Settings.",
  not_allowed: "Your role doesn't allow connecting a mailbox. Ask your organization owner.",
  missing_send_scope: "Google didn't grant permission to send email. Connect again and keep \"Send email on your behalf\" ticked.",
  unexpected_scope: "Google granted more access than DealInSec asks for, so nothing was connected. Remove DealInSec in your Google account and connect again.",
  unverified_email: "That Google account's email address isn't verified, so it can't be connected.",
  identity_invalid: "Google's answer couldn't be verified, so nothing was connected. Try again.",
  identity_mismatch: "Your mailbox is connected to a different Google account. Disconnect it first to switch accounts.",
  account_in_use: "That Google account is already connected in DealInSec. Disconnect it there first.",
  unavailable: "Connecting Gmail isn't available right now.",
  failed: "Google didn't complete the connection. Try again in a moment.",
  other_mailbox: "Another mailbox is already connected. Disconnect it first: DealInSec sends from one mailbox at a time.",
} as const;
export type ConnectOutcome = keyof typeof CONNECT_OUTCOMES;
/**
 * The sentence for an outcome, for the kind of mailbox it was. "Sending arrives in a later update" was true of every
 * connection once; where sending is on, a fresh connection says what it can do now instead.
 */
export function connectOutcomeText(outcome: ConnectOutcome, kind?: "gmail" | "fake" | "microsoft" | "smtp" | null, sendingEnabled = false): string {
  const names = kind === "microsoft" ? "Outlook" : kind === "smtp" ? "Your email" : "Gmail";
  if (outcome === "connected" && sendingEnabled) return `${names} is connected. You can now send approved messages from it; nothing is ever sent automatically.`;
  return mailboxWords(CONNECT_OUTCOMES[outcome], kind);
}
export const isConnectOutcome = (v: unknown): v is ConnectOutcome => typeof v === "string" && Object.prototype.hasOwnProperty.call(CONNECT_OUTCOMES, v);

/** Why a connected mailbox needs reconnecting. */
export const CONNECTION_PROBLEMS = {
  revoked: "Google no longer accepts this connection (access was removed or expired). Reconnect to keep using it.",
  missing_send_scope: "This connection can't send email. Reconnect and keep \"Send email on your behalf\" ticked.",
  token_unreadable: "DealInSec can no longer read the stored access for this mailbox. Reconnect it.",
  reconnect_required: "This mailbox needs to be reconnected.",
} as const;
export type ConnectionProblem = keyof typeof CONNECTION_PROBLEMS;
export const problemMessage = (code: string | null | undefined) =>
  code ? (CONNECTION_PROBLEMS as Record<string, string>)[code] ?? CONNECTION_PROBLEMS.reconnect_required : null;

/** Shown before connecting, and on the card: what connecting does and who can see what. */
export const CONNECT_DISCLOSURE = [
  "DealInSec asks Google only to see your email address and to send email as you. It can't read, change or delete anything in your mailbox.",
  "Only you can send from your mailbox; owners and admins can't send as you. Every message still needs your approval first.",
  "When reply syncing arrives, conversations with your leads will be visible to members of your organization who can open those leads.",
  "Disconnecting removes DealInSec's access at Google and deletes the stored credentials. A minimal record (which account, when) is kept for your organization's audit history.",
];
/** The same, when reply sync is on: connecting also asks to read mail, and says exactly what is kept. */
export const CONNECT_DISCLOSURE_WITH_SYNC = [
  "DealInSec asks Google to see your email address, send email as you, and read your mail. It can't change or delete anything in your mailbox.",
  "Reading is used only to find replies to your outreach: DealInSec keeps the messages of those conversations as plain text, and nothing else from your mailbox.",
  "Conversations with your leads are visible to members of your organization who can open those leads. A message that only might belong to a lead is shown to you alone until you confirm it.",
  "Only you can send from your mailbox; owners and admins can't send as you. Every message still needs your approval first.",
  "Disconnecting removes DealInSec's access at Google, deletes the stored credentials and every synced message. A minimal record (which account, when) is kept for your organization's audit history.",
];
export const connectDisclosure = (replySync: boolean) => (replySync ? CONNECT_DISCLOSURE_WITH_SYNC : CONNECT_DISCLOSURE);

/** Reply sync, as the Settings card shows it. */
export type ReplySyncState = "off" | "needs_permission" | "starting" | "ok" | "retrying" | "needs_reconnect";
export interface ReplySyncView {
  available: boolean; // switched on for this organization (connecting asks for read access)
  granted: boolean; // this connection allows reading
  state: ReplySyncState;
  lastSyncedAt: string | null;
  inProgress?: boolean; // a check is running now
  problem?: string | null; // the last check's problem, in plain words (retrying)
  retentionDays?: number | null; // synced text is deleted after this many days (null: kept until disconnect)
}
/** Why the last check didn't finish, in the person's words (codes from server/mail/sync-service.ts). */
export const REPLY_SYNC_PROBLEMS: Record<string, string> = {
  rate_limited: "Gmail asked DealInSec to slow down. It will check again shortly.",
  unavailable: "Gmail didn't answer. DealInSec will check again shortly.",
  cursor_expired: "It's been a while since the last check, so recent mail is being read again. Nothing will be duplicated.",
  rejected: "Gmail refused a request. DealInSec will try again; reconnect Gmail if this keeps happening.",
  internal: "Something went wrong on DealInSec's side. It will try again shortly.",
};
/** What reply sync keeps, said plainly on the Settings card. */
export function replySyncStorage(retentionDays: number | null | undefined): string {
  const keep = retentionDays ? `The text is deleted after ${retentionDays % 365 === 0 ? `${retentionDays / 365} year${retentionDays === 365 ? "" : "s"}` : `${retentionDays} days`}, and everything` : "Everything";
  return `DealInSec keeps only the conversations that started from your outreach: who wrote, when, the subject and their new text (quoted history removed), as plain text. Other mail is never stored. ${keep} synced is deleted when you disconnect. No AI ever reads your email.`;
}
export const REPLY_SYNC_TEXT: Record<ReplySyncState, string> = {
  off: "Reply sync isn't switched on.",
  needs_permission: "Reconnect and allow \"Read your email\" so DealInSec can find replies to your outreach.",
  starting: "Looking for replies to your outreach. This takes a few minutes the first time.",
  ok: "Replies to your outreach are synced every few minutes.",
  retrying: "Gmail didn't answer the last check. DealInSec will try again shortly.",
  needs_reconnect: "Your Gmail connection needs reconnecting before replies can sync.",
};

/**
 * The kinds of mailbox a person can connect. "gmail" and "microsoft" (Outlook, Hotmail, Live, Microsoft 365) sign in
 * on the provider's own page; "smtp" is any other mailbox, by its outgoing server and password. "fake" is local only.
 */
export type MailboxKind = "gmail" | "fake" | "microsoft" | "smtp";
/**
 * What each kind is called on screen. Every sentence in this file was written for Gmail, when Gmail was the only kind;
 * `mailboxWords` puts another kind's names into one, so there is one set of sentences and not three that drift apart.
 */
export const MAILBOX_NAMES: Record<MailboxKind, { name: string; company: string }> = {
  gmail: { name: "Gmail", company: "Google" },
  fake: { name: "Gmail", company: "Google" },
  microsoft: { name: "Outlook", company: "Microsoft" },
  smtp: { name: "your email", company: "your email provider" },
};
export function mailboxWords(text: string, kind: MailboxKind | null | undefined): string {
  if (!kind || kind === "gmail" || kind === "fake") return text;
  if (kind === "microsoft") return text.replace(/Gmail/g, "Outlook").replace(/Google/g, "Microsoft");
  return text
    // A mail server handed a message this way often keeps no copy in Sent, so "check your Sent folder" must not promise one.
    .replace(/Check your Gmail Sent folder/g, "Check your Sent folder (some mail servers keep no copy there; if yours doesn't, ask the person you wrote to)")
    .replace(/\b(your|from your) Gmail\b/g, "$1 email")
    .replace(/(^|[.!?:]\s+)Gmail's\b/g, "$1Your mail server's").replace(/\bGmail's\b/g, "your mail server's")
    .replace(/(^|[.!?:]\s+)Gmail\b/g, "$1Your mail server").replace(/\bGmail\b/g, "your mail server")
    .replace(/(^|[.!?:]\s+)Google\b/g, "$1Your email provider").replace(/\bGoogle\b/g, "your email provider");
}

/** What connecting each kind lets DealInSec do, said before the person connects. */
export const CONNECT_DISCLOSURE_BY_KIND: Record<"microsoft" | "smtp", string[]> = {
  microsoft: [
    "DealInSec asks Microsoft only to see which mailbox this is and to send email as you. It can't read, move or delete anything in your mailbox.",
    "Only you can send from your mailbox; owners and admins can't send as you. Every message still needs your approval first.",
    "Disconnecting deletes the stored credentials. Microsoft gives apps no way to end the permission from their side: to remove it there too, open your Microsoft account's app permissions.",
  ],
  smtp: [
    "You give DealInSec your mail server, your user name and a password. Use an app password if your provider offers one (Gmail, Yahoo, Zoho and iCloud do): it can be removed without changing your real password.",
    "It is stored encrypted and used for one thing: handing your mail server a message you approved. DealInSec never opens, reads, moves or deletes mail. Unlike the Gmail and Outlook connections, that limit is DealInSec's own rule: a password is not limited by your provider.",
    "Only you can send from your mailbox; owners and admins can't send as you. Disconnecting deletes the stored password.",
  ],
};

/** Connecting a mailbox by its own server and password: the refusals, in the person's words. */
export const SMTP_CONNECT_PROBLEMS = {
  invalid_email: "Enter the email address you send from.",
  invalid_host: "Enter your mail server's name, like smtp.zoho.in. No http://, no port.",
  invalid_port: "Choose port 465 or 587. Your email provider's help page says which.",
  invalid_username: "Enter the user name you sign in to email with. It is usually your full email address.",
  invalid_password: "Enter your email password, or the app password your provider gave you.",
  smtp_auth_failed: "Your mail server didn't accept that user name and password. If your provider uses app passwords (Gmail, Yahoo, Zoho, iCloud), create one and use it here. Nothing was saved.",
  smtp_unreachable: "Your mail server couldn't be reached. Check the server name and the port. Nothing was saved.",
  smtp_refused: "Your mail server refused the connection. Nothing was saved.",
  use_outlook: "Microsoft no longer accepts a password here for Outlook, Hotmail and Live addresses. Use the Outlook button instead.",
} as const;
export type SmtpConnectProblem = keyof typeof SMTP_CONNECT_PROBLEMS;

export interface GmailConnectionView {
  status: "active" | "needs_reconnect";
  /** Which kind of mailbox this is. Absent in an answer from before there was more than one kind: then it is Gmail. */
  provider?: MailboxKind;
  accountEmail: string;
  capabilities: { identify: boolean; send: boolean; read: boolean };
  connectedAt: string;
  problem: { code: string; message: string; at: string | null } | null;
}
export interface GmailStatusView {
  available: boolean; // connecting is possible on this server
  sendingEnabled: boolean; // this build may send from a connected mailbox (never through the real Gmail adapter yet; the local fake only)
  canConnect: boolean; // this person's role allows it
  connection: GmailConnectionView | null;
  replySync: ReplySyncView;
  /** The kinds of mailbox this server offers this person, and how each is connected. Absent: Gmail only. */
  providers?: { id: MailboxKind; kind: "oauth" | "password" }[];
  /** Emails one connected mailbox may send per rolling 24 hours on this server. Absent while nothing is offered. */
  dailyCap?: number | null;
}
export type VerifyResult = "ok" | "not_connected" | "needs_reconnect" | "temporarily_unavailable";

/* ── sending an approved message from the connected mailbox ─────────────────────────── */

export type SendStatus = "sending" | "sent" | "uncertain" | "failed" | "blocked";
/** What happened to a send, in the person's words. Keyed by the job's error code (or its status when there is none). */
export const SEND_MESSAGES: Record<string, string> = {
  sending: "Sending from your Gmail…",
  sent: "Sent from your Gmail.",
  uncertain: "Gmail didn't confirm whether this went out. Check your Gmail Sent folder, then tell DealInSec what you found.",
  provider_timeout: "Gmail didn't answer in time, so DealInSec can't tell whether it went out. Check your Gmail Sent folder, then tell DealInSec what you found.",
  provider_uncertain: "Gmail's answer was unclear, so DealInSec can't tell whether it went out. Check your Gmail Sent folder, then tell DealInSec what you found.",
  lease_expired: "The send was interrupted, so DealInSec can't tell whether it went out. Check your Gmail Sent folder, then tell DealInSec what you found.",
  unrecorded: "Gmail accepted the message, but DealInSec couldn't record it yet. It will not be sent again. Check your Gmail Sent folder to confirm.",
  rejected: "Gmail refused this message, so nothing was sent. You can try again or send it from your email app.",
  rate_limited: "Gmail asked DealInSec to slow down, so nothing was sent. Try again in a few minutes.",
  mailbox_reconnect: "Your Gmail connection needs reconnecting (Settings), so nothing was sent.",
  missing_send_scope: "Your Gmail connection can't send email. Reconnect it in Settings and keep \"Send email on your behalf\" ticked. Nothing was sent.",
  resolved_not_sent: "You confirmed this didn't go out. It's approved again: send it when you're ready.",
  failed: "Nothing was sent. You can try again.",
  blocked: "Nothing was sent. Reconnect your Gmail in Settings, then try again.",
};
export const sendMessage = (status: SendStatus, code: string | null | undefined) => (code && SEND_MESSAGES[code]) || SEND_MESSAGES[status] || SEND_MESSAGES.failed;

export interface SendView {
  messageId: number;
  status: SendStatus;
  code: string | null;
  message: string;
  attempts: number;
  sentAt: string | null;
  resolvedAt: string | null;
  /** Only the person whose mailbox it was (or an admin, once that person has left) may settle an uncertain send. */
  canResolve: boolean;
  /** Certainly not sent: a deliberate retry is safe. */
  canRetry: boolean;
}
export type SendOutcome = "sent" | "uncertain" | "failed" | "already_sent";
export const RESOLVE_DECISIONS = ["sent", "not_sent"] as const;
export type ResolveDecision = (typeof RESOLVE_DECISIONS)[number];
