/**
 * "Other" mailboxes: any provider, connected by its own outgoing mail server and password (smtp-client.ts).
 *
 * It fits the same MailProvider boundary as Gmail and Outlook so the send path has ONE shape: the stored secret (the
 * server, the user name and the password, sealed with the same keys as an OAuth refresh token) plays the part of the
 * refresh token, and "refreshing" it is local. There is no OAuth here, so the two OAuth calls refuse.
 *
 * What this cannot promise, and the screens say so: a password (even an app password) is whatever the mail provider
 * made it. DealInSec uses it for one thing, handing an approved message to the outgoing server, and never opens the
 * mailbox; but unlike the Gmail and Outlook connections, the limit is DealInSec's conduct, not the provider's grant.
 */
import { buildMime } from "./mime";
import { MailProviderError, SMTP_SCOPES, type AccessGrant, type MailProvider, type OutgoingMail, type SentMail, type TokenGrant } from "./provider";
import { normalizeSmtpHost, smtpCheck, smtpSend, SMTP_PORTS, type SmtpClientOptions, type SmtpSettings } from "./smtp-client";

/** The stored secret: the settings as one string, sealed by the mailbox store like any refresh token. */
export function sealSmtpSettings(s: SmtpSettings): string {
  return JSON.stringify({ v: 1, host: s.host, port: s.port, username: s.username, password: s.password });
}

/** Reads a stored secret back. Anything unreadable means the person must connect again; it is never guessed at. */
export function openSmtpSettings(secret: string): SmtpSettings {
  const bad = () => new MailProviderError("invalid_grant", "the stored mail settings can't be read");
  let j: any;
  try { j = JSON.parse(secret); } catch { throw bad(); }
  const host = normalizeSmtpHost(j?.host);
  if (!j || j.v !== 1 || !host || !(SMTP_PORTS as readonly number[]).includes(j.port)) throw bad();
  if (typeof j.username !== "string" || !j.username || typeof j.password !== "string" || !j.password) throw bad();
  return { host, port: j.port, username: j.username, password: j.password };
}

export interface SmtpProviderOptions {
  now?: () => Date;
  client?: SmtpClientOptions;
  /** Injected in tests. */
  check?: typeof smtpCheck;
  send?: typeof smtpSend;
}

export class SmtpProvider implements MailProvider {
  readonly id = "smtp" as const;
  readonly scopes = SMTP_SCOPES;
  private now: () => Date;
  private doCheck: typeof smtpCheck;
  private doSend: typeof smtpSend;

  constructor(private opts: SmtpProviderOptions = {}) {
    this.now = opts.now ?? (() => new Date());
    this.doCheck = opts.check ?? smtpCheck;
    this.doSend = opts.send ?? smtpSend;
  }

  authorizationUrl(): string {
    throw new MailProviderError("rejected", "a password mailbox has no sign-in page");
  }
  async exchangeCode(): Promise<TokenGrant> {
    throw new MailProviderError("rejected", "a password mailbox has no sign-in page");
  }

  /** Local: the settings are the access. Only their shape is checked here; `check` and `send` talk to the server. */
  async refreshAccessToken(secret: string): Promise<AccessGrant> {
    openSmtpSettings(secret);
    return { accessToken: secret, expiresAt: new Date(this.now().getTime() + 3_600_000), scopes: [...SMTP_SCOPES] };
  }

  /** "Check connection": sign in to the server and leave. A refused password comes back as invalid_grant. */
  async check(secret: string): Promise<void> {
    try { await this.doCheck(openSmtpSettings(secret), this.opts.client); } catch (e) {
      // For a check nothing was being sent, so "try later" is simply "could not be reached".
      if (e instanceof MailProviderError && e.kind === "rate_limited") throw new MailProviderError("unavailable", e.message);
      throw e;
    }
  }

  /** There is nothing to take back at the provider: deleting the stored password (the caller does) ends the access. */
  async revoke(): Promise<void> {}

  async send(secret: string, mail: OutgoingMail): Promise<SentMail> {
    const settings = openSmtpSettings(secret);
    const message = buildMime(mail); // throws "rejected" for anything unsafe, before any connection
    await this.doSend(settings, { from: mail.from, to: mail.to }, message, this.opts.client);
    // An outgoing server hands back no id of its own; ours is in the message and is what a reply will quote.
    return { providerMessageId: `smtp:${mail.rfcMessageId}`.slice(0, 200), providerThreadId: null };
  }
}
