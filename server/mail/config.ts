/**
 * The Gmail integration switch — RETIRED in every build since 17 Nov 2026 (MAILBOX_INTEGRATION_RETIRED below):
 * Google refused OAuth verification for first-contact outreach, so connecting and sending are off everywhere,
 * whatever the server's environment says, and every mailbox surface in the app hides itself. The code, tables and
 * stored (encrypted) credentials are kept, and disconnect/revoke still works, so flipping the constant back is the
 * whole rollback if Google's ruling ever changes.
 *
 * The rules below still describe how the switch worked, and still work under it in tests (which pass their own env
 * to gmailIntegrationGate): off unless GMAIL_INTEGRATION_ENABLED is exactly "true" or "1", and off whenever
 * anything it needs is missing or wrong: the token keys, the provider's settings, or the migrated tables. Callers get
 * a reason, never a half-working integration. Pure apart from the injected schema check; no database import here.
 *
 *   GMAIL_INTEGRATION_ENABLED   "true" | "1" to switch on (default off)
 *   MAIL_PROVIDER               "gmail" (default) | "fake" (local and tests; refused when NODE_ENV=production)
 *   MAILBOX_TOKEN_KEYS, MAILBOX_TOKEN_KEY_CURRENT          see token-crypto.ts
 *   GMAIL_OAUTH_REDIRECT_URI                         <origin>/api/integrations/gmail/callback (both providers)
 *   GMAIL_OAUTH_CLIENT_ID, GMAIL_OAUTH_CLIENT_SECRET   (gmail only)
 *   GMAIL_ALLOWED_ORG_IDS                            optional: comma-separated organization ids; when set, ONLY those
 *                                                    organizations see or use the integration (others: as if off)
 *   MAIL_SEND_DAILY_CAP                              sends per mailbox per rolling 24 hours (default 50; invalid = no sending)
 *   GMAIL_SENDING_ENABLED                            "true" | "1": approved messages may be SENT through the real Gmail
 *                                                    adapter (default off; the fake never sends in production)
 *   GMAIL_REPLY_SYNC_ENABLED                         "true" | "1": ask for read access and sync replies (Release B,
 *                                                    docs/gmail-reply-sync.md; default off; also needs its migration)
 *
 * Two more kinds of mailbox ride on the same switch, keys and tables (docs/mailbox-providers.md). Each is OFF until
 * its own settings are present, and a mistake in them switches only that one off: it never takes Gmail down with it.
 *   MICROSOFT_OAUTH_CLIENT_ID, MICROSOFT_OAUTH_CLIENT_SECRET   Outlook / Microsoft 365 (an Entra app registration)
 *   MICROSOFT_OAUTH_REDIRECT_URI                               <origin>/api/integrations/outlook/callback
 *   MAIL_SMTP_ENABLED                                          "true" | "1": any other mailbox, by its own outgoing
 *                                                              server and password (smtp-client.ts)
 */
import { loadKeyring, TokenCryptoError, type Keyring } from "./token-crypto";
import { FakeMailProvider } from "./fake-provider";
import { GmailProvider } from "./gmail-provider";
import { isMicrosoftClientId, MicrosoftProvider } from "./microsoft-provider";
import type { MailboxReader, MailProvider } from "./provider";
import { SmtpProvider } from "./smtp-provider";
import type { MailboxProvider } from "./token-crypto";
import type { Exec } from "./mailbox-schema";
import { mailboxSchemaPresent } from "./mailbox-schema";

export const GMAIL_CALLBACK_PATH = "/api/integrations/gmail/callback";
export const OUTLOOK_CALLBACK_PATH = "/api/integrations/outlook/callback";
/**
 * Sending through the REAL Gmail adapter is off unless GMAIL_SENDING_ENABLED is exactly "true" or "1". Two independent
 * locks follow from it: sendingAvailability() refuses before anything is reserved, and the adapter is built with it as
 * its `sendingEnabled`, so its send refuses without calling Google. The fake provider never sends in production.
 */
export const DEFAULT_SEND_DAILY_CAP = 50;
export const MAX_SEND_DAILY_CAP = 2_000;

export type GmailConfig = {
  provider: "gmail" | "fake";
  keyring: Keyring;
  /** GMAIL_ALLOWED_ORG_IDS: the only organizations it is switched on for; null means every organization. */
  allowedOrgIds: string[] | null;
  /** Per mailbox, rolling 24 hours (MAIL_SEND_DAILY_CAP). Null when the setting is invalid: then nothing may send. */
  sendDailyCap: number | null;
  /** GMAIL_REPLY_SYNC_ENABLED: request gmail.readonly and sync replies. Off by default. */
  replySync: boolean;
  /** GMAIL_SENDING_ENABLED: approved messages may go out through the real Gmail adapter. Off by default. */
  sendingEnabled: boolean;
  redirectUri: string; // the one callback URL; never taken from a request
  oauth: { clientId: string; clientSecret: string } | null; // null for fake
  /** Outlook / Microsoft 365, when its three settings are present and right. Null: not offered. */
  microsoft?: { clientId: string; clientSecret: string; redirectUri: string } | null;
  /** MAIL_SMTP_ENABLED: mailboxes connected by their own outgoing server and password. */
  smtp?: boolean;
  /** Why an extra kind of mailbox is off although someone tried to switch it on. For the boot log only. */
  extraProblems?: string[];
  /**
   * The long-standing kind (`provider`, Gmail) is retired: it is never offered, connected or sent from, and only the
   * extra kinds listed in this config are. Set by the retired gate (MAILBOX_INTEGRATION_RETIRED), never by an env.
   */
  longStandingRetired?: boolean;
};

export type GmailOff =
  | { enabled: false; reason: "disabled" } // the switch is off (the default)
  | { enabled: false; reason: "misconfigured"; problems: string[] }
  | { enabled: false; reason: "provider_unavailable"; detail: string }
  | { enabled: false; reason: "not_migrated"; missing: string[] }
  | { enabled: false; reason: "not_enabled_for_org" };
export type GmailStatus = GmailOff | { enabled: true; config: GmailConfig };

type Env = Record<string, string | undefined>;

/** Reads the switch and settings. Never throws; anything unusable is a reason to stay off. */
export function resolveGmailConfig(env: Env = process.env): GmailOff | { enabled: true; config: GmailConfig } {
  const flag = (env.GMAIL_INTEGRATION_ENABLED ?? "").trim().toLowerCase();
  if (flag === "" || flag === "false" || flag === "0") return { enabled: false, reason: "disabled" };
  if (flag !== "true" && flag !== "1") return { enabled: false, reason: "misconfigured", problems: [`GMAIL_INTEGRATION_ENABLED must be "true" or "false"`] };

  const problems: string[] = [];
  const provider = (env.MAIL_PROVIDER ?? "gmail").trim().toLowerCase();
  if (provider !== "gmail" && provider !== "fake") problems.push(`MAIL_PROVIDER must be "gmail" or "fake"`);
  if (provider === "fake" && env.NODE_ENV === "production") problems.push("MAIL_PROVIDER=fake is not allowed in production");

  let keyring: Keyring | null = null;
  try { keyring = loadKeyring(env); } catch (e) {
    problems.push(e instanceof TokenCryptoError ? e.message : "MAILBOX_TOKEN_KEYS could not be read");
  }

  const redirectUri = (env.GMAIL_OAUTH_REDIRECT_URI ?? "").trim();
  const r = redirectProblem(redirectUri, env.NODE_ENV === "production");
  if (r) problems.push(r);

  let oauth: GmailConfig["oauth"] = null;
  if (provider === "gmail") {
    const clientId = (env.GMAIL_OAUTH_CLIENT_ID ?? "").trim();
    const clientSecret = (env.GMAIL_OAUTH_CLIENT_SECRET ?? "").trim();
    if (!clientId.endsWith(".apps.googleusercontent.com")) problems.push("GMAIL_OAUTH_CLIENT_ID is missing or not a Google OAuth client id");
    if (!clientSecret) problems.push("GMAIL_OAUTH_CLIENT_SECRET is missing");
    oauth = { clientId, clientSecret };
  }

  const allowedOrgIds = parseOrgList(env.GMAIL_ALLOWED_ORG_IDS);
  if (allowedOrgIds === false) problems.push("GMAIL_ALLOWED_ORG_IDS must be organization ids separated by commas");
  const sync = (env.GMAIL_REPLY_SYNC_ENABLED ?? "").trim().toLowerCase();
  if (!["", "true", "1", "false", "0"].includes(sync)) problems.push(`GMAIL_REPLY_SYNC_ENABLED must be "true" or "false"`);
  const sending = (env.GMAIL_SENDING_ENABLED ?? "").trim().toLowerCase();
  if (!["", "true", "1", "false", "0"].includes(sending)) problems.push(`GMAIL_SENDING_ENABLED must be "true" or "false"`);

  if (problems.length || !keyring || allowedOrgIds === false) return { enabled: false, reason: "misconfigured", problems };
  const extra = resolveExtraProviders(env);
  return { enabled: true, config: { provider: provider as "gmail" | "fake", keyring, allowedOrgIds, sendDailyCap: parseDailyCap(env.MAIL_SEND_DAILY_CAP), replySync: sync === "true" || sync === "1", sendingEnabled: sending === "true" || sending === "1", redirectUri, oauth, ...extra } };
}

/**
 * Outlook and password mailboxes. Unset is simply off. Half-set or wrong is off WITH a reason, and only for that kind:
 * the Gmail connection people already rely on must not stop because a new setting was mistyped.
 */
export function resolveExtraProviders(env: Env = process.env): Pick<GmailConfig, "microsoft" | "smtp" | "extraProblems"> {
  const extraProblems: string[] = [];
  let microsoft: GmailConfig["microsoft"] = null;
  const clientId = (env.MICROSOFT_OAUTH_CLIENT_ID ?? "").trim();
  const clientSecret = (env.MICROSOFT_OAUTH_CLIENT_SECRET ?? "").trim();
  const msRedirect = (env.MICROSOFT_OAUTH_REDIRECT_URI ?? "").trim();
  if (clientId || clientSecret || msRedirect) {
    const p: string[] = [];
    if (!isMicrosoftClientId(clientId)) p.push("MICROSOFT_OAUTH_CLIENT_ID is missing or not an application (client) id");
    if (!clientSecret) p.push("MICROSOFT_OAUTH_CLIENT_SECRET is missing");
    const r = redirectProblem(msRedirect, env.NODE_ENV === "production", OUTLOOK_CALLBACK_PATH, "MICROSOFT_OAUTH_REDIRECT_URI");
    if (r) p.push(r);
    if (p.length) extraProblems.push(...p);
    else microsoft = { clientId, clientSecret, redirectUri: msRedirect };
  }
  const smtpFlag = (env.MAIL_SMTP_ENABLED ?? "").trim().toLowerCase();
  if (!["", "true", "1", "false", "0"].includes(smtpFlag)) extraProblems.push(`MAIL_SMTP_ENABLED must be "true" or "false"`);
  return { microsoft, smtp: smtpFlag === "true" || smtpFlag === "1", extraProblems };
}

/** How a kind of mailbox is connected: a provider's own sign-in page, or a form for its server and password. */
export const PROVIDER_KIND: Record<MailboxProvider, "oauth" | "password"> = { gmail: "oauth", fake: "oauth", microsoft: "oauth", smtp: "password" };

/** Every kind of mailbox this server offers, the long-standing one first. */
export function enabledProviders(config: GmailConfig): MailboxProvider[] {
  return [...(config.longStandingRetired ? [] : [config.provider]), ...(config.microsoft ? (["microsoft"] as const) : []), ...(config.smtp ? (["smtp"] as const) : [])];
}

/** The callback address a provider's sign-in page returns to. Never taken from a request. */
export function redirectUriFor(config: GmailConfig, provider: MailboxProvider): string {
  return provider === "microsoft" && config.microsoft ? config.microsoft.redirectUri : config.redirectUri;
}

/** GMAIL_ALLOWED_ORG_IDS: unset or blank means every organization; anything malformed is false (the integration stays off). */
export function parseOrgList(raw: string | undefined): string[] | null | false {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const ids = v.split(",").map((x) => x.trim()).filter(Boolean);
  if (!ids.length || ids.length > 100 || ids.some((x) => !/^[A-Za-z0-9_-]{1,64}$/.test(x))) return false;
  return Array.from(new Set(ids));
}

/** The integration as one organization sees it: off for any organization outside GMAIL_ALLOWED_ORG_IDS. */
export function forOrg(s: GmailStatus, orgId: string | null | undefined): GmailStatus {
  if (!s.enabled || !s.config.allowedOrgIds) return s;
  return orgId && s.config.allowedOrgIds.includes(orgId) ? s : { enabled: false, reason: "not_enabled_for_org" };
}

/** MAIL_SEND_DAILY_CAP: unset means the default; anything but a whole number from 1 to the maximum is invalid (null). */
export function parseDailyCap(raw: string | undefined): number | null {
  const v = (raw ?? "").trim();
  if (!v) return DEFAULT_SEND_DAILY_CAP;
  if (!/^\d{1,5}$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= MAX_SEND_DAILY_CAP ? n : null;
}

/** Whether a connected mailbox may send in this build, and why not. */
export function sendingAvailability(config: GmailConfig, env: Env = process.env, provider: MailboxProvider = config.provider): { ok: true; cap: number } | { ok: false; reason: "sending_disabled" | "cap_invalid" } {
  // GMAIL_SENDING_ENABLED is Gmail's own staged switch. Outlook and password mailboxes send whenever they are offered:
  // being switched on IS their switch, and unsetting their settings is how they are stopped.
  if (provider === "gmail" && !config.sendingEnabled) return { ok: false, reason: "sending_disabled" };
  if (provider === "fake" && env.NODE_ENV === "production") return { ok: false, reason: "sending_disabled" };
  if (!enabledProviders(config).includes(provider)) return { ok: false, reason: "sending_disabled" };
  if (config.sendDailyCap === null) return { ok: false, reason: "cap_invalid" };
  return { ok: true, cap: config.sendDailyCap };
}

function redirectProblem(uri: string, production: boolean, path: string = GMAIL_CALLBACK_PATH, name = "GMAIL_OAUTH_REDIRECT_URI"): string | null {
  let u: URL;
  try { u = new URL(uri); } catch { return `${name} is missing or not a URL`; }
  const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) return `${name} must be https (http only for localhost)`;
  if (production && local) return `${name} points at localhost in production`;
  if (u.pathname !== path || u.search || u.hash || u.username || u.password) return `${name} must be <origin>${path}, nothing more`;
  return null;
}

let fakeInstance: FakeMailProvider | null = null;
let gmailInstance: { key: string; provider: GmailProvider } | null = null;

/**
 * The provider for a resolved config, one per process (the fake keeps its codes and tokens in memory, so a connect
 * and its callback must meet the same instance). The fake is refused in production here as well as in the config.
 */
export function createMailProvider(config: GmailConfig, env: Env = process.env): MailProvider & MailboxReader {
  if (config.provider === "fake") {
    if (env.NODE_ENV === "production") throw new Error("the fake mail provider is not allowed in production");
    return (fakeInstance ??= new FakeMailProvider());
  }
  if (!config.oauth) throw new Error("the Gmail provider needs its OAuth settings");
  const key = `${config.oauth.clientId}|${config.oauth.clientSecret}|${config.sendingEnabled}`;
  if (gmailInstance?.key !== key) gmailInstance = { key, provider: new GmailProvider({ clientId: config.oauth.clientId, clientSecret: config.oauth.clientSecret, sendingEnabled: config.sendingEnabled }) };
  return gmailInstance.provider;
}

let microsoftInstance: { key: string; provider: MicrosoftProvider } | null = null;
let smtpInstance: SmtpProvider | null = null;

/**
 * The adapter for one kind of mailbox. The long-standing provider (Gmail, or the fake) is createMailProvider's, so
 * there is still exactly one of each per process; Outlook and password mailboxes are built here when they are offered.
 */
export function mailProviderFor(config: GmailConfig, provider: MailboxProvider = config.provider, env: Env = process.env): MailProvider {
  if (provider === config.provider) return createMailProvider(config, env);
  if (provider === "microsoft" && config.microsoft) {
    const key = `${config.microsoft.clientId}|${config.microsoft.clientSecret}`;
    if (microsoftInstance?.key !== key) microsoftInstance = { key, provider: new MicrosoftProvider({ clientId: config.microsoft.clientId, clientSecret: config.microsoft.clientSecret }) };
    return microsoftInstance.provider;
  }
  if (provider === "smtp" && config.smtp) return (smtpInstance ??= new SmtpProvider());
  throw new Error(`the ${provider} mailbox is not offered on this server`);
}

const PROVIDERS_AVAILABLE = new Set<GmailConfig["provider"]>(["fake", "gmail"]);

/**
 * The full answer to "may the Gmail integration run?": switch, settings, adapter, then migrated tables. A positive
 * schema answer is cached for the process; a negative one is rechecked at most every 30 seconds.
 */
/**
 * Retires the OAuth mailboxes (Gmail and Outlook) in every real build. Google's Trust & Safety ruled (17 Nov 2026)
 * that sending first-contact outreach through the Gmail API is a prohibited use case and refused OAuth verification.
 * What stays, since 20 Nov 2026, is the one kind no provider has to approve: a person's own mailbox connected by its
 * outgoing server and an app password (SMTP; resolveRetiredConfig below). Flip to false only if Google's ruling
 * changes. Tests that pass their own `env` to gmailIntegrationGate are not affected: the pure rules stay testable.
 */
export const MAILBOX_INTEGRATION_RETIRED = true;

/** Sends per password mailbox per rolling 24 hours while only those are offered: a personal mailbox, kept well clear of spam limits. */
export const RETIRED_SMTP_DAILY_CAP = 30;

/**
 * The integration while the OAuth kinds are retired: password (SMTP) mailboxes only. On by default; MAIL_SMTP_ENABLED
 * "false" or "0" switches it off. It needs only the token keys (the password is sealed with them) and a valid daily
 * cap; none of Gmail's OAuth settings. MAIL_SEND_DAILY_CAP still overrides the cap when set.
 */
export function resolveRetiredConfig(env: Env = process.env): GmailOff | { enabled: true; config: GmailConfig } {
  const flag = (env.MAIL_SMTP_ENABLED ?? "").trim().toLowerCase();
  if (flag === "false" || flag === "0") return { enabled: false, reason: "disabled" };
  if (flag !== "" && flag !== "true" && flag !== "1") return { enabled: false, reason: "misconfigured", problems: [`MAIL_SMTP_ENABLED must be "true" or "false"`] };
  let keyring: Keyring;
  try { keyring = loadKeyring(env); } catch (e) {
    return { enabled: false, reason: "misconfigured", problems: [e instanceof TokenCryptoError ? e.message : "MAILBOX_TOKEN_KEYS could not be read"] };
  }
  const capRaw = (env.MAIL_SEND_DAILY_CAP ?? "").trim();
  const allowedOrgIds = parseOrgList(env.GMAIL_ALLOWED_ORG_IDS);
  if (allowedOrgIds === false) return { enabled: false, reason: "misconfigured", problems: ["GMAIL_ALLOWED_ORG_IDS must be organization ids separated by commas"] };
  return {
    enabled: true,
    config: {
      provider: "gmail", longStandingRetired: true, keyring, allowedOrgIds,
      sendDailyCap: capRaw ? parseDailyCap(capRaw) : RETIRED_SMTP_DAILY_CAP,
      replySync: false, sendingEnabled: false, redirectUri: "", oauth: null, microsoft: null, smtp: true, extraProblems: [],
    },
  };
}

export function gmailIntegrationGate(schemaExec: () => Exec, opts: { env?: Env; recheckMs?: number } = {}) {
  let schemaOk = false;
  let lastCheck = 0;
  let lastMissing: string[] = ["(not checked yet)"];
  return async function status(): Promise<GmailStatus> {
    const retired = MAILBOX_INTEGRATION_RETIRED && !opts.env;
    const resolved = retired ? resolveRetiredConfig(process.env) : resolveGmailConfig(opts.env ?? process.env);
    if (!resolved.enabled) return resolved;
    if (!PROVIDERS_AVAILABLE.has(resolved.config.provider)) return { enabled: false, reason: "provider_unavailable", detail: `the ${resolved.config.provider} adapter is not available in this build` };
    if (!schemaOk && Date.now() - lastCheck >= (opts.recheckMs ?? 30_000)) {
      lastCheck = Date.now();
      try {
        const r = await mailboxSchemaPresent(schemaExec());
        schemaOk = r.ok;
        lastMissing = r.ok ? [] : r.missing;
      } catch {
        lastMissing = ["(the schema check failed)"];
      }
    }
    return schemaOk ? resolved : { enabled: false, reason: "not_migrated", missing: lastMissing };
  };
}
