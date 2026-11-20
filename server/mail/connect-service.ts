/**
 * Connecting and disconnecting a person's own mailbox (Gmail Release A, Milestone 1). Everything is injected
 * (gate, provider, store, clock, audit, log), so the whole flow runs in tests against FakeMailProvider and the
 * in-memory store, and the routes only translate HTTP.
 *
 * Rules held here:
 *  - The person and organization come from the signed-in session only. The browser supplies nothing but the OAuth
 *    `code` and `state`, and the state must match a single-use, unexpired record kept in that same session, for the
 *    same person in the same organization.
 *  - The Google account comes only from the validated identity token (verified email required); the scopes only
 *    from Google's token response. Without the send scope, or with any scope that reaches the mailbox, nothing is
 *    stored and the new grant is revoked.
 *  - A connection is the person's own: nobody else can disconnect it here, and nothing in this module sends.
 *  - A grant is revoked only when no live connection uses that account (revoking a Google grant ends every token
 *    the account gave DealInSec, so revoking a duplicate would cut off the connection that is in use).
 *  - Logs and audit entries carry codes and ids, never tokens, codes, secrets or provider responses.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { canReadModule, memberCan } from "@shared/permissions";
import { CONNECT_OUTCOMES, MAILBOX_NAMES, mailboxWords, problemMessage, REPLY_SYNC_PROBLEMS, SMTP_CONNECT_PROBLEMS, type ConnectOutcome, type GmailStatusView, type ReplySyncView, type SmtpConnectProblem, type VerifyResult } from "@shared/gmail-connect";
import { enabledProviders, forOrg, PROVIDER_KIND, redirectUriFor, sendingAvailability, type GmailConfig, type GmailStatus } from "./config";
import { FakeMailProvider } from "./fake-provider";
import type { ConnectionView, MailboxStore } from "./mailbox-store";
import { capabilitiesOf, MailProviderError, RELEASE_A_SCOPES, REPLY_SYNC_SCOPES, SMTP_SCOPES, type AccessGrant, type MailProvider, type TokenGrant } from "./provider";
import { normalizeSmtpHost, SMTP_PORTS } from "./smtp-client";
import { sealSmtpSettings } from "./smtp-provider";
import { MAILBOX_PROVIDERS, type Keyring, type MailboxProvider } from "./token-crypto";

/** The signed-in person, as the auth middleware loaded them. */
export interface Member {
  id: string;
  organizationId: string | null;
  memberStatus?: string | null;
  orgRole?: string | null;
  customPermissions?: string[] | null;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

/** Kept in the server-side session between "connect" and Google's callback. Holds no token. */
export interface PendingConnect {
  stateHash: string;
  verifier: string;
  nonce: string;
  userId: string;
  orgId: string;
  provider: MailboxProvider;
  expiresAt: number;
  /** Read access was asked for (reply sync on for the organization when connecting started). */
  replySync?: boolean;
}

export interface MailServiceDeps {
  status(): Promise<GmailStatus>;
  /** The adapter for a kind of mailbox; the server's long-standing one (Gmail, or the fake) when no kind is named. */
  provider(config: GmailConfig, kind?: MailboxProvider): MailProvider;
  store: MailboxStore;
  now(): Date;
  /** For cleanup when the integration is switched off: the keyring and a provider to revoke with, if configured. */
  cleanup(): { keyring: Keyring | null; provider: MailProvider | null };
  audit(actor: Member, action: string, connectionId: number, detail: string): void;
  log(event: string, fields?: Record<string, string | number | boolean | null>): void;
  /** Reply sync (Release B): whether it is on for an organization. Absent: off. */
  replySync?(orgId: string): Promise<boolean>;
  /** Reply sync's state for a connection, for the Settings card. */
  syncState?(orgId: string, connectionId: number): Promise<{ state: string; lastSuccessAt: Date | null; bootstrappedAt: Date | null; leaseUntil?: Date | null; lastErrorCode?: string | null } | null>;
  /** How long synced text is kept (MAIL_SYNC_RETENTION_DAYS), for the Settings card. */
  retentionDays?(): number | null;
  /** Deletes everything synced from a connection (on disconnect). */
  purgeSynced?(orgId: string, connectionId: number): Promise<number>;
}

export const PENDING_TTL_MS = 10 * 60_000;
const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");
const sameHash = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** May this person connect a mailbox? An active member whose role lets them work on leads. */
export function mayConnect(u: Member | null | undefined): u is Member & { organizationId: string } {
  return !!u && !!u.organizationId && u.memberStatus !== "removed" && canReadModule(u as any, "finding") && memberCan(u as any, "outreach.send");
}

/**
 * States already used, so a callback replayed before its session is saved still counts once. Per process; the
 * session record (deleted on first use) is the durable guard.
 */
export class UsedStates {
  private used = new Map<string, number>();
  claim(hash: string, nowMs: number): boolean {
    if (this.used.size > 5_000) this.used.forEach((exp, h) => { if (exp < nowMs) this.used.delete(h); });
    if (this.used.has(hash)) return false;
    this.used.set(hash, nowMs + PENDING_TTL_MS);
    return true;
  }
}

/**
 * The person's one live mailbox, whatever kind it is. `first` are the kinds looked at first (the ones offered now);
 * every other kind is looked at after, so a mailbox whose kind was switched off since can still be seen and removed.
 */
export async function liveMailbox(store: MailboxStore, orgId: string, userId: string, first: readonly MailboxProvider[] = MAILBOX_PROVIDERS): Promise<ConnectionView | null> {
  for (const p of [...first, ...MAILBOX_PROVIDERS.filter((x) => !first.includes(x))]) {
    const c = await store.live(orgId, userId, p);
    if (c) return c;
  }
  return null;
}

/**
 * Stores the refresh token a provider handed back in place of the one just used (Microsoft replaces it every time).
 * A failure here loses nothing today: the old token still works until it expires. It is logged, never thrown, so a
 * send or a check that otherwise succeeded is not failed by it.
 */
export async function keepRotatedToken(store: MailboxStore, input: { conn: ConnectionView; access: AccessGrant; keyring: Keyring; now: Date }, log: MailServiceDeps["log"]): Promise<void> {
  if (!input.access.refreshToken) return;
  try {
    await store.rotateToken({ orgId: input.conn.organizationId, id: input.conn.id, refreshToken: input.access.refreshToken, keyring: input.keyring, now: input.now });
  } catch (e) {
    log("mailbox_token_rotation_failed", { connectionId: input.conn.id, errorType: (e as Error)?.name ?? "Error" });
  }
}

const labelOf = (kind: MailboxProvider) => (kind === "smtp" ? "email" : MAILBOX_NAMES[kind].name);

function toView(c: ConnectionView | null): GmailStatusView["connection"] {
  if (!c) return null;
  const caps = capabilitiesOf(c.scopes);
  return {
    status: c.status === "active" ? "active" : "needs_reconnect",
    provider: c.provider,
    accountEmail: c.accountEmail,
    capabilities: { identify: caps.identify, send: caps.send, read: caps.read },
    connectedAt: c.connectedAt.toISOString(),
    problem: c.status === "needs_reconnect" ? { code: c.lastErrorCode ?? "reconnect_required", message: mailboxWords(problemMessage(c.lastErrorCode)!, c.provider), at: c.lastErrorAt?.toISOString() ?? null } : null,
  };
}

export async function statusFor(user: Member, deps: MailServiceDeps): Promise<GmailStatusView> {
  const all = await deps.status();
  const s = forOrg(all, user.organizationId);
  const offered = s.enabled ? enabledProviders(s.config) : [];
  let connection: ConnectionView | null = null;
  if (user.organizationId) {
    try {
      // Shown even while connecting is switched off, so a person can still see and disconnect what they connected.
      connection = await liveMailbox(deps.store, user.organizationId, user.id, offered.length ? offered : all.enabled ? enabledProviders(all.config) : MAILBOX_PROVIDERS);
    } catch { connection = null; } // tables not there yet: nothing connected
  }
  // Replies are read from Gmail only (the one adapter that can read). Another kind of mailbox never shows the offer.
  const readable = s.enabled && !s.config.longStandingRetired && (!connection || connection.provider === s.config.provider);
  return {
    available: s.enabled, sendingEnabled: s.enabled && sendingAvailability(s.config, undefined, connection?.provider ?? s.config.provider).ok, canConnect: s.enabled && mayConnect(user), connection: toView(connection),
    replySync: await replySyncView(user, readable, connection, deps),
    // Left out entirely while nothing is offered, so "switched off" answers exactly as it always has.
    ...(offered.length ? { providers: offered.map((id) => ({ id, kind: PROVIDER_KIND[id] })) } : {}),
    ...(offered.length && s.enabled ? { dailyCap: s.config.sendDailyCap } : {}),
  };
}

async function replyOn(orgId: string | null | undefined, deps: MailServiceDeps): Promise<boolean> {
  if (!orgId || !deps.replySync) return false;
  try { return await deps.replySync(orgId); } catch { return false; }
}

async function replySyncView(user: Member, enabled: boolean, c: ConnectionView | null, deps: MailServiceDeps): Promise<ReplySyncView> {
  const available = enabled && (await replyOn(user.organizationId, deps));
  const granted = !!c && capabilitiesOf(c.scopes).read;
  const off: ReplySyncView = { available, granted, state: "off", lastSyncedAt: null, retentionDays: deps.retentionDays?.() ?? null };
  if (!available || !c) return off;
  if (c.status !== "active") return { ...off, state: "needs_reconnect" };
  if (!granted) return { ...off, state: "needs_permission" };
  let st: Awaited<ReturnType<NonNullable<MailServiceDeps["syncState"]>>> = null;
  try { st = (await deps.syncState?.(user.organizationId!, c.id)) ?? null; } catch { st = null; }
  const lastSyncedAt = st?.lastSuccessAt?.toISOString() ?? null;
  const inProgress = !!st?.leaseUntil && st.leaseUntil > deps.now();
  const problem = st?.state === "retrying" ? REPLY_SYNC_PROBLEMS[st.lastErrorCode ?? ""] ?? REPLY_SYNC_PROBLEMS.internal : null;
  if (!st || !st.bootstrappedAt) return { ...off, state: st?.state === "retrying" ? "retrying" : "starting", lastSyncedAt, inProgress, problem };
  const state = st.state === "needs_reconnect" ? "needs_reconnect" : st.state === "needs_scope" ? "needs_permission" : st.state === "retrying" ? "retrying" : "ok";
  return { ...off, state, lastSyncedAt, inProgress, problem };
}

/** A live mailbox of a DIFFERENT kind: one mailbox at a time, so it has to go before another kind is connected. */
async function otherMailbox(store: MailboxStore, orgId: string, userId: string, kind: MailboxProvider): Promise<ConnectionView | null> {
  for (const p of MAILBOX_PROVIDERS) {
    if (p === kind) continue;
    const c = await store.live(orgId, userId, p);
    if (c) return c;
  }
  return null;
}

export type StartResult = { ok: true; url: string; pending: PendingConnect } | { ok: false; status: number; code: string; message: string };

/**
 * Starts a connect on a provider's own sign-in page. `want` is the kind of mailbox ("microsoft" for Outlook); absent,
 * it is the server's long-standing one, exactly as before there was a choice.
 */
export async function startConnect(user: Member, deps: MailServiceDeps, want?: unknown): Promise<StartResult> {
  const s = forOrg(await deps.status(), user.organizationId);
  if (!s.enabled) return { ok: false, status: 503, code: "unavailable", message: "Connecting Gmail isn't available right now." };
  if (!mayConnect(user)) return { ok: false, status: 403, code: "not_allowed", message: "Your role doesn't allow connecting a mailbox. Ask your organization owner." };
  const kind = (want === undefined || want === null ? s.config.provider : want) as MailboxProvider;
  if (typeof kind !== "string" || !enabledProviders(s.config).includes(kind) || PROVIDER_KIND[kind] !== "oauth") return { ok: false, status: 400, code: "unsupported_provider", message: "That kind of mailbox can't be connected here." };
  const elsewhere = await otherMailbox(deps.store, user.organizationId, user.id, kind);
  if (elsewhere) return { ok: false, status: 409, code: "other_mailbox", message: `${elsewhere.accountEmail} is already connected. Disconnect it first: DealInSec sends from one mailbox at a time.` };
  const provider = deps.provider(s.config, kind);
  const current = await deps.store.live(user.organizationId, user.id, provider.id);
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url"); // 64 characters (RFC 7636: 43–128)
  const nonce = randomBytes(24).toString("base64url");
  // Reading replies is Gmail's alone; an Outlook connection asks for exactly its own scopes, whatever is passed here.
  const replySync = provider.id === s.config.provider && (await replyOn(user.organizationId, deps));
  let url = provider.authorizationUrl({ scopes: replySync ? REPLY_SYNC_SCOPES : RELEASE_A_SCOPES, state, codeChallenge: sha256(verifier), nonce, redirectUri: redirectUriFor(s.config, provider.id), loginHint: current?.accountEmail });
  if (provider.id === "fake") url = FakeMailProvider.consentRedirect(url); // local runs: consent is instant, no network
  const pending: PendingConnect = { stateHash: sha256(state), verifier, nonce, userId: user.id, orgId: user.organizationId, provider: provider.id, expiresAt: deps.now().getTime() + PENDING_TTL_MS, replySync };
  deps.log("gmail_connect_started", { provider: provider.id, reconnect: !!current, replySync });
  return { ok: true, url, pending };
}

export interface CallbackInput {
  user: Member | null; // whoever the session belongs to now (null: signed out)
  pending: PendingConnect | null; // already removed from the session by the caller
  query: Record<string, unknown>;
  used: UsedStates;
}

/** Finishes a connect. Returns only a fixed outcome code (and the connection id when one was saved). */
export async function completeConnect(input: CallbackInput, deps: MailServiceDeps): Promise<{ outcome: ConnectOutcome; connectionId?: number }> {
  const { user, pending, query } = input;
  const out = (outcome: ConnectOutcome, extra: Record<string, string | number | boolean | null> = {}) => {
    deps.log("gmail_connect_finished", { outcome, ...extra });
    return { outcome };
  };
  const state = typeof query.state === "string" && query.state.length <= 200 ? query.state : null;
  if (!state || !pending || !sameHash(sha256(state), pending.stateHash)) return out("invalid_request", { why: !state ? "no_state" : !pending ? "no_pending" : "state_mismatch" });
  if (!input.used.claim(pending.stateHash, deps.now().getTime())) return out("invalid_request", { why: "replayed" });
  if (deps.now().getTime() > pending.expiresAt) return out("expired");
  if (!user || user.id !== pending.userId || user.organizationId !== pending.orgId) return out("invalid_request", { why: "other_session" });
  if (!mayConnect(user)) return out("not_allowed");
  const s = forOrg(await deps.status(), pending.orgId);
  if (!s.enabled || !enabledProviders(s.config).includes(pending.provider) || PROVIDER_KIND[pending.provider] !== "oauth") return out("unavailable");
  if (typeof query.error === "string") return out(query.error === "access_denied" ? "denied" : "failed", { why: "provider_error" });
  const code = typeof query.code === "string" && query.code.length > 0 && query.code.length <= 2048 ? query.code : null;
  if (!code) return out("invalid_request", { why: "no_code" });

  const provider = deps.provider(s.config, pending.provider);
  let grant: TokenGrant;
  try {
    grant = await provider.exchangeCode({ code, codeVerifier: pending.verifier, redirectUri: redirectUriFor(s.config, pending.provider), nonce: pending.nonce });
  } catch (e) {
    const kind = e instanceof MailProviderError ? e.kind : "error";
    return out(kind === "identity_invalid" ? "identity_invalid" : "failed", { why: kind });
  }

  const refuse = async (outcome: ConnectOutcome) => {
    await revokeUnlessLive(provider, grant, deps);
    return out(outcome);
  };
  if (!grant.account.emailVerified) return refuse("unverified_email");
  const caps = capabilitiesOf(grant.scopes);
  // Read access only when it was asked for (reply sync); anything that could change or delete mail, never.
  if (caps.mailboxAccess || (caps.read && !pending.replySync)) return refuse("unexpected_scope");
  if (!caps.send || !caps.identify) return refuse("missing_send_scope");
  // Checked again here: another kind may have been connected in a second tab while this one was at the sign-in page.
  if (await otherMailbox(deps.store, user.organizationId!, user.id, provider.id)) return refuse("other_mailbox");

  const saved = await deps.store.save({
    orgId: user.organizationId!, userId: user.id, provider: provider.id, account: { sub: grant.account.sub, email: grant.account.email },
    scopes: grant.scopes, refreshToken: grant.refreshToken, keyring: s.config.keyring, now: deps.now(),
  });
  if (!saved.ok) return refuse(saved.code);
  deps.audit(user, `${saved.reconnected ? "reconnected" : "connected"} ${labelOf(provider.id)}`, saved.connection.id, saved.connection.accountEmail);
  const o = out(saved.reconnected ? "reconnected" : "connected", { connectionId: saved.connection.id, read: caps.read, provider: provider.id });
  return { ...o, connectionId: saved.connection.id };
}

export type SmtpConnectResult =
  | { ok: true; status: GmailStatusView; reconnected: boolean }
  | { ok: false; status: number; code: string; message: string };

const SMTP_EMAIL = /^[^\s@<>"',;:\\()[\]\x00-\x1f\x7f]{1,64}@([a-z0-9-]+\.)+[a-z]{2,}$/;
/** Microsoft switched password sign-in off for these; the form says so instead of failing with "wrong password". */
const MICROSOFT_CONSUMER = /@(outlook|hotmail|live|msn)\.[a-z.]{2,6}$/;

/** What the form sent, checked field by field. The password is never trimmed: a space in it is the person's own. */
export function parseSmtpForm(body: unknown): { ok: true; email: string; host: string; port: number; username: string; password: string } | { ok: false; code: SmtpConnectProblem } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (!SMTP_EMAIL.test(email) || email.length > 254) return { ok: false, code: "invalid_email" };
  if (MICROSOFT_CONSUMER.test(email)) return { ok: false, code: "use_outlook" };
  const host = normalizeSmtpHost(b.host);
  if (!host) return { ok: false, code: "invalid_host" };
  const port = Number(b.port);
  if (!(SMTP_PORTS as readonly number[]).includes(port)) return { ok: false, code: "invalid_port" };
  const username = typeof b.username === "string" && b.username.trim() ? b.username.trim() : email;
  if (username.length > 255 || /[\x00-\x1f\x7f]/.test(username)) return { ok: false, code: "invalid_username" };
  const password = typeof b.password === "string" ? b.password : "";
  if (!password || password.length > 1024 || /[\r\n\0]/.test(password)) return { ok: false, code: "invalid_password" };
  return { ok: true, email, host, port, username, password };
}

/**
 * Connects a mailbox by its own outgoing server and password. Nothing is stored until the server itself has accepted
 * the sign-in, so a typo never becomes a saved connection that fails on the first send. The password is sealed with
 * the same keys, and bound to the same row, as an OAuth refresh token; it is never logged and never returned.
 */
export async function connectSmtp(user: Member, body: unknown, deps: MailServiceDeps): Promise<SmtpConnectResult> {
  const s = forOrg(await deps.status(), user.organizationId);
  if (!s.enabled || !s.config.smtp) return { ok: false, status: 503, code: "unavailable", message: "Connecting an email by its server and password isn't available right now." };
  if (!mayConnect(user)) return { ok: false, status: 403, code: "not_allowed", message: CONNECT_OUTCOMES.not_allowed };
  const f = parseSmtpForm(body);
  if (!f.ok) return { ok: false, status: 400, code: f.code, message: SMTP_CONNECT_PROBLEMS[f.code] };
  const elsewhere = await otherMailbox(deps.store, user.organizationId, user.id, "smtp");
  if (elsewhere) return { ok: false, status: 409, code: "other_mailbox", message: `${elsewhere.accountEmail} is already connected. Disconnect it first: DealInSec sends from one mailbox at a time.` };

  const provider = deps.provider(s.config, "smtp");
  const secret = sealSmtpSettings({ host: f.host, port: f.port, username: f.username, password: f.password });
  try {
    const access = await provider.refreshAccessToken(secret);
    await provider.check?.(access.accessToken); // signs in to the server and leaves: proves all four settings at once
  } catch (e) {
    const kind = e instanceof MailProviderError ? e.kind : "error";
    deps.log("mailbox_smtp_connect_failed", { kind, port: f.port });
    if (kind === "invalid_grant") return { ok: false, status: 422, code: "smtp_auth_failed", message: SMTP_CONNECT_PROBLEMS.smtp_auth_failed };
    if (kind === "unavailable" || kind === "rate_limited") return { ok: false, status: 502, code: "smtp_unreachable", message: SMTP_CONNECT_PROBLEMS.smtp_unreachable };
    // "rejected" carries one of smtp-client.ts's own fixed sentences (never the server's words): it says what to change.
    const why = e instanceof MailProviderError && kind === "rejected" ? e.message : "";
    return { ok: false, status: 422, code: "smtp_refused", message: why ? `Couldn't connect: ${why}. Nothing was saved.` : SMTP_CONNECT_PROBLEMS.smtp_refused };
  }

  // The mailbox's stable id: the server and the user name, never the password. Two people can't hold the same one.
  const sub = sha256(`smtp|${f.host}|${f.port}|${f.username.toLowerCase()}`);
  const saved = await deps.store.save({
    orgId: user.organizationId, userId: user.id, provider: "smtp", account: { sub, email: f.email },
    scopes: [...SMTP_SCOPES], refreshToken: secret, keyring: s.config.keyring, now: deps.now(),
  });
  if (!saved.ok) return { ok: false, status: 409, code: saved.code, message: mailboxWords(CONNECT_OUTCOMES[saved.code], "smtp") };
  deps.audit(user, `${saved.reconnected ? "reconnected" : "connected"} email`, saved.connection.id, saved.connection.accountEmail);
  deps.log("mailbox_smtp_connected", { connectionId: saved.connection.id, port: f.port, reconnect: saved.reconnected });
  return { ok: true, status: await statusFor(user, deps), reconnected: saved.reconnected };
}

async function revokeUnlessLive(provider: MailProvider, grant: TokenGrant, deps: MailServiceDeps): Promise<void> {
  try {
    if (await deps.store.accountLive(provider.id, grant.account.sub)) return;
    await provider.revoke(grant.refreshToken);
  } catch (e) {
    deps.log("gmail_revoke_failed", { kind: e instanceof MailProviderError ? e.kind : "error", where: "refused_connect" });
  }
}

/**
 * "Check connection": refreshes an access token once. A revoked grant or an unreadable token marks the connection
 * for reconnecting (and deletes a token that can't work); a temporary failure changes nothing.
 */
export async function verifyConnection(user: Member, deps: MailServiceDeps): Promise<{ result: VerifyResult; status: GmailStatusView }> {
  const s = forOrg(await deps.status(), user.organizationId);
  if (!s.enabled || !user.organizationId) return { result: "temporarily_unavailable", status: await statusFor(user, deps) };
  const mine = await liveMailbox(deps.store, user.organizationId, user.id, enabledProviders(s.config));
  // A mailbox whose kind is no longer offered here can't be checked (there is no adapter for it): it can be removed.
  if (mine && !enabledProviders(s.config).includes(mine.provider)) return { result: "temporarily_unavailable", status: await statusFor(user, deps) };
  const provider = deps.provider(s.config, mine?.provider ?? enabledProviders(s.config)[0]);
  const t = await deps.store.token(user.organizationId, user.id, provider.id, s.config.keyring);
  let result: VerifyResult;
  if (!t) result = "not_connected";
  else if (t.refreshToken === null) {
    await deps.store.markProblem({ orgId: user.organizationId, id: t.connection.id, code: t.reason === "unreadable" ? "token_unreadable" : t.connection.lastErrorCode ?? "reconnect_required", clearToken: t.reason === "unreadable", now: deps.now() });
    result = "needs_reconnect";
  } else {
    try {
      const access = await provider.refreshAccessToken(t.refreshToken);
      await keepRotatedToken(deps.store, { conn: t.connection, access, keyring: s.config.keyring, now: deps.now() }, deps.log);
      await provider.check?.(access.accessToken); // a password mailbox: only signing in proves the password still works
      if (capabilitiesOf(access.scopes).send || access.scopes.length === 0) {
        await deps.store.markHealthy({ orgId: user.organizationId, id: t.connection.id, scopes: access.scopes.length ? access.scopes : t.connection.scopes, now: deps.now() });
        result = "ok";
      } else {
        await deps.store.markProblem({ orgId: user.organizationId, id: t.connection.id, code: "missing_send_scope", clearToken: false, now: deps.now() });
        result = "needs_reconnect";
      }
    } catch (e) {
      const kind = e instanceof MailProviderError ? e.kind : "error";
      if (kind === "invalid_grant") {
        await deps.store.markProblem({ orgId: user.organizationId, id: t.connection.id, code: "revoked", clearToken: true, now: deps.now() });
        result = "needs_reconnect";
      } else if (kind === "insufficient_scope") {
        await deps.store.markProblem({ orgId: user.organizationId, id: t.connection.id, code: "missing_send_scope", clearToken: false, now: deps.now() });
        result = "needs_reconnect";
      } else result = "temporarily_unavailable";
      deps.log("gmail_verify_failed", { kind });
    }
  }
  return { result, status: await statusFor(user, deps) };
}

/**
 * Disconnects `target`'s mailboxes in `orgId`: credentials deleted first, then the grant revoked at the provider
 * where possible. Works whether or not connecting is switched on. `actor` is who did it (the person themselves, or
 * whoever removed them from the organization); it is only recorded, it grants nothing.
 */
export async function disconnectMailboxes(
  input: { actor: Member; orgId: string; userId: string; reason: "user" | "member_removed" | "account_deleted" },
  deps: MailServiceDeps,
): Promise<{ disconnected: number; revoked: boolean | null }> {
  const s = await deps.status();
  // While Gmail is retired its adapter is not offered, but an old Gmail connection is still revoked when it can be.
  const { keyring, provider } = s.enabled ? { keyring: s.config.keyring, provider: s.config.longStandingRetired ? deps.cleanup().provider : deps.provider(s.config) } : deps.cleanup();
  /** The adapter that can take back a connection of this kind, if this server still has one. */
  const adapterFor = (kind: MailboxProvider): MailProvider | null => {
    if (provider && provider.id === kind) return provider;
    if (!s.enabled || !enabledProviders(s.config).includes(kind)) return null;
    try { return deps.provider(s.config, kind); } catch { return null; }
  };
  const rows = await deps.store.disconnect({ orgId: input.orgId, userId: input.userId, keyring, now: deps.now() });
  const why = input.reason === "user" ? "" : input.reason === "member_removed" ? " (member removed)" : " (account deleted)";
  let revoked: boolean | null = rows.length ? true : null;
  for (const r of rows) {
    // Synced conversations go with the connection (the person's decision when connecting: disconnect deletes them).
    if (deps.purgeSynced) {
      try { await deps.purgeSynced(input.orgId, r.connection.id); } catch (e) {
        deps.log("gmail_purge_failed", { connectionId: r.connection.id, errorType: (e as Error)?.name ?? "Error" });
      }
    }
    const adapter = adapterFor(r.connection.provider);
    if (r.refreshToken && adapter) {
      try {
        await adapter.revoke(r.refreshToken);
      } catch (e) {
        revoked = false;
        await deps.store.noteRevokeFailed(input.orgId, r.connection.id, deps.now()).catch(() => {});
        deps.log("gmail_revoke_failed", { kind: e instanceof MailProviderError ? e.kind : "error", where: input.reason });
      }
    } else revoked = false; // nothing we could revoke with (no token left, unreadable, or no provider configured)
    deps.audit(input.actor, `disconnected ${labelOf(r.connection.provider)}${why}`, r.connection.id, r.connection.accountEmail);
  }
  if (rows.length) deps.log("gmail_disconnected", { reason: input.reason, count: rows.length, revoked });
  return { disconnected: rows.length, revoked };
}
