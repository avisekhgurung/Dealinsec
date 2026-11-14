/**
 * More than one kind of mailbox: Outlook / Microsoft 365 (OAuth) and any other mailbox by its own server and password,
 * beside Gmail. No database, no network: Microsoft is a scripted `fetch`, a mail server is a scripted check and send.
 *
 * The promises pinned here:
 *  - Gmail is untouched by the new kinds, including by a mistake in their settings.
 *  - One mailbox per person, whatever its kind.
 *  - An Outlook connection holds Mail.Send and nothing that reads; a wider grant is refused and never stored.
 *  - A password is stored only after the person's own server accepted it, sealed like any token, and never shown.
 *  - Each kind sends through its own adapter, and its own switch decides whether it may.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { mailboxWords } from "@shared/gmail-connect";
import { enabledProviders, mailProviderFor, OUTLOOK_CALLBACK_PATH, resolveExtraProviders, resolveGmailConfig, sendingAvailability, type GmailConfig, type GmailStatus } from "./config";
import { completeConnect, connectSmtp, disconnectMailboxes, parseSmtpForm, startConnect, statusFor, UsedStates, verifyConnection, type MailServiceDeps, type Member } from "./connect-service";
import { GRAPH_ME_URL, GRAPH_SEND_URL, MICROSOFT_TOKEN_URL, MicrosoftProvider, verifyMicrosoftIdToken } from "./microsoft-provider";
import { capabilitiesOf, MailProviderError, MICROSOFT_SCOPES, MICROSOFT_SEND_SCOPE, SMTP_SCOPES, type MailProvider, type OutgoingMail } from "./provider";
import { sendApproved } from "./send-service";
import { KEYS, makeWorld } from "./send-world";
import { openSmtpSettings, SmtpProvider } from "./smtp-provider";
import type { SmtpSettings } from "./smtp-client";
import { suggestionForMx, suggestSmtp } from "./smtp-suggest";
import { decryptToken, loadKeyring } from "./token-crypto";

const CLIENT = "11111111-2222-3333-4444-555555555555";
const TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";
const NOW = new Date("2026-11-15T10:00:00Z");
const MS_ENV = { MICROSOFT_OAUTH_CLIENT_ID: CLIENT, MICROSOFT_OAUTH_CLIENT_SECRET: "s3cret-value", MICROSOFT_OAUTH_REDIRECT_URI: `http://localhost:5072${OUTLOOK_CALLBACK_PATH}` };
const kindOf = async (p: Promise<unknown>) => { try { await p; return "resolved"; } catch (e) { return e instanceof MailProviderError ? e.kind : `other:${(e as Error).message}`; } };

/** An unsigned identity token with these claims (the adapter validates claims, as it does for Google). */
const idToken = (claims: Record<string, unknown>) => ["e30", Buffer.from(JSON.stringify(claims)).toString("base64url"), "sig"].join(".");
const goodClaims = (over: Record<string, unknown> = {}) => ({ iss: `https://login.microsoftonline.com/${TENANT}/v2.0`, tid: TENANT, aud: CLIENT, exp: NOW.getTime() / 1000 + 3600, iat: NOW.getTime() / 1000, nonce: "n-1", sub: "AAAAAAAAAAAAAAAAAAAAAMsub", ...over });
const json = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

/** A scripted Microsoft: answers by URL, and remembers what it was asked. */
function microsoft(script: { token?: () => Response; me?: () => Response; send?: () => Response | Promise<Response> } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: any, init: any = {}) => {
    calls.push({ url: String(url), init });
    if (String(url) === MICROSOFT_TOKEN_URL) return (script.token ?? (() => json(200, { access_token: "at-1", refresh_token: "rt-1", expires_in: 3600, scope: "email openid Mail.Send User.Read", id_token: idToken(goodClaims()) })))();
    if (String(url) === GRAPH_ME_URL) return (script.me ?? (() => json(200, { mail: "Asha@Studio.example", userPrincipalName: "asha@studio.example" })))();
    if (String(url) === GRAPH_SEND_URL) return (script.send ?? (() => new Response(null, { status: 202 })))();
    throw new Error(`unexpected call to ${url}`);
  }) as typeof fetch;
  return { calls, provider: new MicrosoftProvider({ clientId: CLIENT, clientSecret: "s3cret-value", fetchImpl, now: () => NOW }) };
}
const MAIL: OutgoingMail = { from: "asha@studio.example", to: "priya@client.example", subject: "A quick idea", text: "Hello Priya", rfcMessageId: "<dis-abc@dealinsec.com>", date: NOW };

describe("the Outlook adapter", () => {
  it("asks for sending and for who you are, and nothing that reads mail", () => {
    const u = new URL(microsoft().provider.authorizationUrl({ state: "s", codeChallenge: "c", nonce: "n", redirectUri: "https://x.example/cb", scopes: ["https://graph.microsoft.com/Mail.ReadWrite"] }));
    expect(u.origin + u.pathname).toBe("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
    // Exactly its own scopes, whatever a caller passes: an Outlook connection cannot be widened from outside.
    expect(u.searchParams.get("scope")!.split(" ").sort()).toEqual([...MICROSOFT_SCOPES].sort());
    expect(u.searchParams.get("scope")).not.toMatch(/Mail\.Read|MailboxSettings/);
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("client_id")).toBe(CLIENT);
  });

  it("takes the mailbox address from Microsoft Graph, not from the identity token", async () => {
    const ms = microsoft({ token: () => json(200, { access_token: "at-1", refresh_token: "rt-1", expires_in: 3600, scope: "Mail.Send User.Read", id_token: idToken(goodClaims({ email: "someone-else@evil.example" })) }) });
    const grant = await ms.provider.exchangeCode({ code: "c", codeVerifier: "v", redirectUri: "https://x.example/cb", nonce: "n-1" });
    expect(grant.account).toEqual({ sub: "AAAAAAAAAAAAAAAAAAAAAMsub", email: "asha@studio.example", emailVerified: true });
    expect(capabilitiesOf(grant.scopes)).toMatchObject({ send: true, identify: true, read: false, mailboxAccess: false });
    expect(grant.refreshToken).toBe("rt-1");
  });

  it("uses the sign-in name when the account has no separate mail address, and refuses a guest or an account with no mailbox", async () => {
    const personal = microsoft({ me: () => json(200, { mail: null, userPrincipalName: "ravi@outlook.com" }) });
    expect((await personal.provider.exchangeCode({ code: "c", codeVerifier: "v", redirectUri: "r", nonce: "n-1" })).account.email).toBe("ravi@outlook.com");
    const guest = microsoft({ me: () => json(200, { mail: null, userPrincipalName: "ravi_gmail.com#EXT#@tenant.onmicrosoft.com" }) });
    expect(await kindOf(guest.provider.exchangeCode({ code: "c", codeVerifier: "v", redirectUri: "r", nonce: "n-1" }))).toBe("identity_invalid");
  });

  it("refuses an identity token for another app, another request, another issuer, or a tenant that doesn't match its issuer", () => {
    const check = (over: Record<string, unknown>) => { try { verifyMicrosoftIdToken(idToken(goodClaims(over)), { clientId: CLIENT, nonce: "n-1", now: NOW }); return "ok"; } catch (e) { return (e as MailProviderError).kind; } };
    expect(check({})).toBe("ok");
    expect(check({ aud: "99999999-2222-3333-4444-555555555555" })).toBe("identity_invalid");
    expect(check({ nonce: "another" })).toBe("identity_invalid");
    expect(check({ iss: "https://login.evil.example/x/v2.0" })).toBe("identity_invalid");
    expect(check({ tid: "00000000-0000-0000-0000-000000000000" })).toBe("identity_invalid");
    expect(check({ exp: NOW.getTime() / 1000 - 3600 })).toBe("identity_invalid");
  });

  it("hands back the new refresh token Microsoft issues on every refresh", async () => {
    const ms = microsoft({ token: () => json(200, { access_token: "at-2", refresh_token: "rt-2", expires_in: 3600, scope: "Mail.Send User.Read" }) });
    const access = await ms.provider.refreshAccessToken("rt-1");
    expect(access.refreshToken).toBe("rt-2");
    expect(capabilitiesOf(access.scopes).send).toBe(true);
    // The same token back is not a new one: nothing to store.
    const same = microsoft({ token: () => json(200, { access_token: "at-2", refresh_token: "rt-1", expires_in: 3600, scope: "Mail.Send" }) });
    expect((await same.provider.refreshAccessToken("rt-1")).refreshToken).toBeUndefined();
  });

  it("a refresh Microsoft refuses means connect again; an outage means try later", async () => {
    expect(await kindOf(microsoft({ token: () => json(400, { error: "invalid_grant", error_description: "AADSTS70008 secret words" }) }).provider.refreshAccessToken("rt"))).toBe("invalid_grant");
    expect(await kindOf(microsoft({ token: () => json(400, { error: "interaction_required" }) }).provider.refreshAccessToken("rt"))).toBe("invalid_grant");
    expect(await kindOf(microsoft({ token: () => json(503, {}) }).provider.refreshAccessToken("rt"))).toBe("unavailable");
    expect(await kindOf(microsoft({ token: () => json(429, {}, { "retry-after": "7" }) }).provider.refreshAccessToken("rt"))).toBe("rate_limited");
  });

  it("sends the whole message as MIME, and records our own Message-ID because Graph returns none", async () => {
    const ms = microsoft();
    const sent = await ms.provider.send("at-1", MAIL);
    expect(sent).toEqual({ providerMessageId: "graph:<dis-abc@dealinsec.com>", providerThreadId: null });
    const call = ms.calls.find((c) => c.url === GRAPH_SEND_URL)!;
    expect((call.init.headers as Record<string, string>)["Content-Type"]).toBe("text/plain");
    const mime = Buffer.from(String(call.init.body), "base64").toString("utf8");
    expect(mime).toContain("Message-ID: <dis-abc@dealinsec.com>");
    expect(mime).toContain("To: priya@client.example");
  });

  it("knows which failed sends sent nothing, and which nobody can know about", async () => {
    const send = (r: () => Response | Promise<Response>) => kindOf(microsoft({ send: r }).provider.send("at", MAIL));
    expect(await send(() => json(429, {}))).toBe("rate_limited");
    expect(await send(() => json(401, {}))).toBe("invalid_grant");
    expect(await send(() => json(403, { error: { code: "ErrorAccessDenied" } }))).toBe("insufficient_scope");
    expect(await send(() => json(400, { error: { code: "ErrorInvalidRecipients" } }))).toBe("rejected");
    // It may have gone out: never retried.
    expect(await send(() => json(503, {}))).toBe("uncertain");
    expect(await send(async () => { throw new Error("socket hang up"); })).toBe("uncertain");
  });

  it("says plainly that Microsoft gives it no way to end a connection, and never puts Microsoft's words in an error", async () => {
    expect(await kindOf(microsoft().provider.revoke())).toBe("unavailable");
    try { await microsoft({ token: () => json(400, { error: "invalid_grant", error_description: "AADSTS70008 the secret words" }) }).provider.refreshAccessToken("rt-private"); } catch (e) {
      expect(String((e as Error).message)).not.toMatch(/AADSTS|secret words|rt-private/);
    }
  });
});

describe("which scopes mean what", () => {
  it("Microsoft's send permission counts as sending, however Microsoft spells it", () => {
    expect(capabilitiesOf(["email", "Mail.Send"]).send).toBe(true);
    expect(capabilitiesOf(["email", MICROSOFT_SEND_SCOPE]).send).toBe(true);
    expect(capabilitiesOf([...SMTP_SCOPES])).toMatchObject({ send: true, identify: true, read: false, mailboxAccess: false });
  });

  it("any Microsoft permission that reads or changes mail is mailbox access, which is never held", () => {
    for (const s of ["Mail.Read", "Mail.ReadWrite", "Mail.ReadBasic", "Mail.Send.Shared", "MailboxSettings.ReadWrite", "https://graph.microsoft.com/Mail.ReadWrite", "https://graph.microsoft.com/Mail.Read.Shared"]) {
      expect(capabilitiesOf(["email", "Mail.Send", s]).mailboxAccess, s).toBe(true);
    }
    expect(capabilitiesOf(["email", "Mail.Send", "User.Read", "offline_access", "openid"]).mailboxAccess).toBe(false);
  });
});

describe("switching the new kinds on", () => {
  const BASE = { GMAIL_INTEGRATION_ENABLED: "true", MAIL_PROVIDER: "fake", NODE_ENV: "test", GMAIL_OAUTH_REDIRECT_URI: "http://localhost:5072/api/integrations/gmail/callback", ...KEYS };
  const cfg = (env: Record<string, string | undefined>) => { const r = resolveGmailConfig({ ...BASE, ...env }); if (!r.enabled) throw new Error("off"); return r.config; };

  it("both are off until their own settings are present", () => {
    const c = cfg({});
    expect(enabledProviders(c)).toEqual(["fake"]);
    expect(c.microsoft).toBeNull();
    expect(c.smtp).toBe(false);
  });

  it("each is switched on by its own settings", () => {
    expect(enabledProviders(cfg(MS_ENV))).toEqual(["fake", "microsoft"]);
    expect(enabledProviders(cfg({ MAIL_SMTP_ENABLED: "true" }))).toEqual(["fake", "smtp"]);
    expect(enabledProviders(cfg({ ...MS_ENV, MAIL_SMTP_ENABLED: "1" }))).toEqual(["fake", "microsoft", "smtp"]);
  });

  it("a mistake in the Outlook settings switches only Outlook off, and says why: Gmail keeps working", () => {
    const c = cfg({ MICROSOFT_OAUTH_CLIENT_ID: "not-a-guid", MICROSOFT_OAUTH_CLIENT_SECRET: "x", MICROSOFT_OAUTH_REDIRECT_URI: "https://app.example/api/integrations/gmail/callback" });
    expect(enabledProviders(c)).toEqual(["fake"]);
    expect(c.extraProblems!.join(" | ")).toMatch(/MICROSOFT_OAUTH_CLIENT_ID/);
    expect(c.extraProblems!.join(" | ")).toMatch(/MICROSOFT_OAUTH_REDIRECT_URI must be <origin>\/api\/integrations\/outlook\/callback/);
    expect(resolveExtraProviders({ MAIL_SMTP_ENABLED: "yes please" }).extraProblems).toHaveLength(1);
  });

  it("each kind has its own answer to 'may it send?': Gmail's switch says nothing about Outlook", () => {
    const gmailOff = (() => { const r = resolveGmailConfig({ ...BASE, MAIL_PROVIDER: "gmail", GMAIL_OAUTH_CLIENT_ID: "x.apps.googleusercontent.com", GMAIL_OAUTH_CLIENT_SECRET: "y", ...MS_ENV, MAIL_SMTP_ENABLED: "true" }); if (!r.enabled) throw new Error("off"); return r.config; })();
    expect(sendingAvailability(gmailOff).ok).toBe(false); // GMAIL_SENDING_ENABLED is not set
    expect(sendingAvailability(gmailOff, undefined, "microsoft").ok).toBe(true);
    expect(sendingAvailability(gmailOff, undefined, "smtp").ok).toBe(true);
    // A kind that is not offered can never send, whatever else is on.
    expect(sendingAvailability(cfg({}), undefined, "smtp").ok).toBe(false);
    expect(() => mailProviderFor(cfg({}), "microsoft")).toThrow(/not offered/);
    expect(mailProviderFor(cfg(MS_ENV), "microsoft").id).toBe("microsoft");
  });
});

/* ── the service, with every kind offered ─────────────────────────────────────────────── */

const keyring = loadKeyring(KEYS);
type World = ReturnType<typeof makeWorld>;
let w: World;
let outlook: MailProvider & { grantScopes: string[]; revoked: string[]; nextRefresh: string | null; sent: OutgoingMail[] };
let smtp: SmtpProvider;
let smtpChecks: SmtpSettings[];
let smtpSends: { settings: SmtpSettings; envelope: { from: string; to: string }; message: string }[];
let smtpAnswer: () => Promise<void>;
let audits: { action: string; detail: string }[];
let deps: MailServiceDeps;
const ana = (): Member => w.members.ana;

beforeEach(() => {
  w = makeWorld({ env: { ...MS_ENV, MAIL_SMTP_ENABLED: "true" } });
  audits = [];
  smtpChecks = []; smtpSends = [];
  smtpAnswer = async () => {};
  smtp = new SmtpProvider({
    now: () => w.clock,
    check: async (s) => { smtpChecks.push(s); await smtpAnswer(); },
    send: async (settings, envelope, message) => { smtpSends.push({ settings, envelope, message }); await smtpAnswer(); },
  });
  outlook = {
    id: "microsoft", scopes: MICROSOFT_SCOPES, grantScopes: ["email", MICROSOFT_SEND_SCOPE], revoked: [], nextRefresh: null, sent: [],
    authorizationUrl: (req) => `https://login.microsoftonline.com/x?state=${req.state}&redirect_uri=${encodeURIComponent(req.redirectUri)}`,
    async exchangeCode() { return { refreshToken: "ms-rt-1", accessToken: "ms-at", accessExpiresAt: new Date(w.clock.getTime() + 3_600_000), scopes: outlook.grantScopes, account: { sub: "ms-sub-ana", email: "ana@studio.example", emailVerified: true } }; },
    async refreshAccessToken() { return { accessToken: "ms-at", expiresAt: new Date(w.clock.getTime() + 3_600_000), scopes: ["email", MICROSOFT_SEND_SCOPE], ...(outlook.nextRefresh ? { refreshToken: outlook.nextRefresh } : {}) }; },
    async revoke() { throw new MailProviderError("unavailable", "Microsoft offers no way for an app to end one connection"); },
    async send(_t, mail) { outlook.sent.push(mail); return { providerMessageId: `graph:${mail.rfcMessageId}`, providerThreadId: null }; },
  };
  const provider = (_c: GmailConfig, kind?: string): MailProvider => (kind === "microsoft" ? outlook : kind === "smtp" ? smtp : w.fake);
  deps = {
    status: async () => resolveGmailConfig(w.env) as GmailStatus,
    provider,
    store: w.mailbox,
    now: () => w.clock,
    cleanup: () => ({ keyring, provider: w.fake }),
    audit: (_a, action, _id, detail) => audits.push({ action, detail }),
    log: (event, fields = {}) => w.logs.push({ event, fields }),
  };
  w.deps.provider = provider;
});

const FORM = { email: "asha@studio.example", host: "smtp.zoho.in", port: 465, username: "", password: "app pass-1234 " };
/** Connects Outlook for `who` through the service's own two steps. */
async function connectOutlook(who: Member) {
  const start = await startConnect(who, deps, "microsoft");
  if (!start.ok) throw new Error(start.code);
  const state = new URL(start.url).searchParams.get("state")!;
  return { start, done: await completeConnect({ user: who, pending: start.pending, query: { state, code: "the-code" }, used: new UsedStates() }, deps) };
}

describe("choosing a kind of mailbox", () => {
  it("the status lists every kind this server offers and how each is connected", async () => {
    expect((await statusFor(ana(), deps)).providers).toEqual([{ id: "fake", kind: "oauth" }, { id: "microsoft", kind: "oauth" }, { id: "smtp", kind: "password" }]);
  });

  it("with no kind named, connect starts Gmail's, exactly as before there was a choice", async () => {
    const r = await startConnect(ana(), deps);
    expect(r.ok && r.pending.provider).toBe("fake");
  });

  it("Outlook connects through Microsoft's own page and comes back to Outlook's own address", async () => {
    const { start, done } = await connectOutlook(ana());
    expect(start.pending.provider).toBe("microsoft");
    expect(decodeURIComponent(start.url)).toContain(`http://localhost:5072${OUTLOOK_CALLBACK_PATH}`);
    expect(done.outcome).toBe("connected");
    const s = await statusFor(ana(), deps);
    expect(s.connection).toMatchObject({ provider: "microsoft", accountEmail: "ana@studio.example", status: "active", capabilities: { send: true, read: false } });
    expect(s.sendingEnabled).toBe(true);
    // Replies are read from Gmail only: an Outlook mailbox is never offered it, and never asked for read access.
    expect(s.replySync).toMatchObject({ available: false, state: "off" });
    expect(audits).toEqual([{ action: "connected Outlook", detail: "ana@studio.example" }]);
  });

  it("an Outlook grant that can read or change mail is refused and nothing is stored", async () => {
    outlook.grantScopes = ["email", MICROSOFT_SEND_SCOPE, "https://graph.microsoft.com/Mail.ReadWrite"];
    expect((await connectOutlook(ana())).done.outcome).toBe("unexpected_scope");
    expect(w.mailbox.rows).toEqual([]);
  });

  it("refuses a kind that isn't offered, one that has no sign-in page, and anything that isn't a kind", async () => {
    for (const want of ["smtp", "yahoo", 7, {}, ""]) expect(await startConnect(ana(), deps, want)).toMatchObject({ ok: false, status: 400, code: "unsupported_provider" });
    w.env.MICROSOFT_OAUTH_CLIENT_ID = undefined; // Outlook switched off
    expect(await startConnect(ana(), deps, "microsoft")).toMatchObject({ ok: false, code: "unsupported_provider" });
  });

  it("a connect started for Outlook cannot be finished once Outlook is switched off", async () => {
    const start = await startConnect(ana(), deps, "microsoft");
    if (!start.ok) throw new Error("should start");
    w.env.MICROSOFT_OAUTH_CLIENT_ID = undefined;
    const state = new URL(start.url).searchParams.get("state")!;
    expect((await completeConnect({ user: ana(), pending: start.pending, query: { state, code: "c" }, used: new UsedStates() }, deps)).outcome).toBe("unavailable");
  });
});

describe("one mailbox per person, whatever its kind", () => {
  it("with Gmail connected, neither Outlook nor a password mailbox can be added until it is disconnected", async () => {
    await w.connect("ana");
    expect(await startConnect(ana(), deps, "microsoft")).toMatchObject({ ok: false, status: 409, code: "other_mailbox" });
    expect(await connectSmtp(ana(), FORM, deps)).toMatchObject({ ok: false, status: 409, code: "other_mailbox" });
    expect(smtpChecks).toEqual([]); // refused before the password was sent anywhere
    await disconnectMailboxes({ actor: ana(), orgId: "org-a", userId: "ana", reason: "user" }, deps);
    expect((await connectOutlook(ana())).done.outcome).toBe("connected");
  });

  it("with Outlook connected, Gmail can't be started either; reconnecting Outlook itself is fine", async () => {
    await connectOutlook(ana());
    expect(await startConnect(ana(), deps)).toMatchObject({ ok: false, code: "other_mailbox" });
    expect((await connectOutlook(ana())).done.outcome).toBe("reconnected");
  });

  it("a second kind connected in another tab while this one was at the sign-in page is caught when it returns", async () => {
    const start = await startConnect(ana(), deps, "microsoft");
    if (!start.ok) throw new Error("should start");
    expect((await connectSmtp(ana(), FORM, deps)).ok).toBe(true);
    const state = new URL(start.url).searchParams.get("state")!;
    expect((await completeConnect({ user: ana(), pending: start.pending, query: { state, code: "c" }, used: new UsedStates() }, deps)).outcome).toBe("other_mailbox");
    expect(w.mailbox.rows.filter((r) => r.status === "active").map((r) => r.provider)).toEqual(["smtp"]);
  });
});

describe("a mailbox by its own server and password", () => {
  it("is saved only after the server accepted the sign-in, with the password sealed like any token", async () => {
    const r = await connectSmtp(ana(), FORM, deps);
    expect(r).toMatchObject({ ok: true, reconnected: false });
    // The user name defaults to the address; the password is the person's own, spaces and all.
    expect(smtpChecks).toEqual([{ host: "smtp.zoho.in", port: 465, username: "asha@studio.example", password: "app pass-1234 " }]);
    const row = w.mailbox.rows[0];
    expect(row).toMatchObject({ provider: "smtp", accountEmail: "asha@studio.example", status: "active", scopes: [...SMTP_SCOPES] });
    expect(row.refreshTokenEnc).not.toContain("app pass");
    const stored = decryptToken(row.refreshTokenEnc!, { organizationId: "org-a", userId: "ana", connectionId: row.id, provider: "smtp" }, keyring);
    expect(openSmtpSettings(stored)).toEqual({ host: "smtp.zoho.in", port: 465, username: "asha@studio.example", password: "app pass-1234 " });
    if (!r.ok) throw new Error("should connect");
    expect(r.status.connection).toMatchObject({ provider: "smtp", accountEmail: "asha@studio.example", capabilities: { send: true, read: false } });
  });

  it("the password never reaches a log, the audit trail, the status or the row's id", async () => {
    await connectSmtp(ana(), FORM, deps);
    const everything = JSON.stringify(w.logs) + JSON.stringify(audits) + JSON.stringify(await statusFor(ana(), deps)) + JSON.stringify(w.mailbox.rows.map((r) => ({ ...r, refreshTokenEnc: null })));
    expect(everything).not.toMatch(/app pass|pass-1234/);
    expect(audits).toEqual([{ action: "connected email", detail: "asha@studio.example" }]);
  });

  it("a wrong password, an unreachable server or a refused one saves nothing and says which", async () => {
    smtpAnswer = async () => { throw new MailProviderError("invalid_grant", "that mail server did not accept the user name and password"); };
    expect(await connectSmtp(ana(), FORM, deps)).toMatchObject({ ok: false, status: 422, code: "smtp_auth_failed" });
    smtpAnswer = async () => { throw new MailProviderError("rate_limited", "that mail server could not be reached"); };
    expect(await connectSmtp(ana(), FORM, deps)).toMatchObject({ ok: false, status: 502, code: "smtp_unreachable" });
    smtpAnswer = async () => { throw new MailProviderError("rejected", "that mail server's security certificate doesn't match its name"); };
    const refused = await connectSmtp(ana(), FORM, deps);
    expect(refused).toMatchObject({ ok: false, status: 422, code: "smtp_refused" });
    expect(!refused.ok && refused.message).toMatch(/security certificate doesn't match its name\. Nothing was saved\./);
    expect(w.mailbox.rows).toEqual([]);
  });

  it("checks each field, and sends Outlook addresses to the Outlook button instead of failing on a password", () => {
    const code = (over: Record<string, unknown>) => { const f = parseSmtpForm({ ...FORM, ...over }); return f.ok ? "ok" : f.code; };
    expect(code({})).toBe("ok");
    expect(code({ email: "not an address" })).toBe("invalid_email");
    expect(code({ email: "ravi@hotmail.com" })).toBe("use_outlook");
    expect(code({ email: "ravi@outlook.in" })).toBe("use_outlook");
    for (const host of ["127.0.0.1", "localhost", "smtp.zoho.in:465", "https://smtp.zoho.in", ""]) expect(code({ host }), host).toBe("invalid_host");
    for (const port of [25, 2525, "abc", 0]) expect(code({ port }), String(port)).toBe("invalid_port");
    expect(code({ port: "587" })).toBe("ok");
    expect(code({ password: "" })).toBe("invalid_password");
    expect(code({ password: "x\r\nRSET" })).toBe("invalid_password");
    expect(code({ username: "a\u0000b" })).toBe("invalid_username");
    expect(parseSmtpForm(null)).toEqual({ ok: false, code: "invalid_email" });
  });

  it("is off unless switched on, and a role that can't send outreach can't connect one", async () => {
    expect(await connectSmtp(w.members.acct, FORM, deps)).toMatchObject({ ok: false, status: 403, code: "not_allowed" });
    w.env.MAIL_SMTP_ENABLED = undefined;
    expect(await connectSmtp(ana(), FORM, deps)).toMatchObject({ ok: false, status: 503, code: "unavailable" });
    expect(smtpChecks).toEqual([]);
  });

  it("the same mailbox can't be held by two people", async () => {
    expect((await connectSmtp(ana(), FORM, deps)).ok).toBe(true);
    expect(await connectSmtp(w.members.ben, FORM, deps)).toMatchObject({ ok: false, status: 409, code: "account_in_use" });
  });
});

describe("checking and disconnecting each kind", () => {
  it("'Check connection' on a password mailbox signs in to its server; a changed password marks it and deletes what was stored", async () => {
    await connectSmtp(ana(), FORM, deps);
    expect((await verifyConnection(ana(), deps)).result).toBe("ok");
    expect(smtpChecks).toHaveLength(2);
    smtpAnswer = async () => { throw new MailProviderError("invalid_grant", "that mail server did not accept the user name and password"); };
    const r = await verifyConnection(ana(), deps);
    expect(r.result).toBe("needs_reconnect");
    expect(w.mailbox.rows[0]).toMatchObject({ status: "needs_reconnect", refreshTokenEnc: null });
    // The sentence names the person's own mail server, not Google.
    expect(r.status.connection!.problem!.message).not.toMatch(/Google|Gmail/);
  });

  it("a server that can't be reached right now changes nothing", async () => {
    await connectSmtp(ana(), FORM, deps);
    smtpAnswer = async () => { throw new MailProviderError("rate_limited", "that mail server could not be reached"); };
    expect((await verifyConnection(ana(), deps)).result).toBe("temporarily_unavailable");
    expect(w.mailbox.rows[0]).toMatchObject({ status: "active" });
  });

  it("keeps the new refresh token Outlook issues, without calling it a reconnect", async () => {
    await connectOutlook(ana());
    const row = () => w.mailbox.rows[0];
    const read = () => decryptToken(row().refreshTokenEnc!, { organizationId: "org-a", userId: "ana", connectionId: row().id, provider: "microsoft" }, keyring);
    const connectedAt = row().connectedAt;
    expect(read()).toBe("ms-rt-1");
    w.tick(86_400_000);
    outlook.nextRefresh = "ms-rt-2";
    expect((await verifyConnection(ana(), deps)).result).toBe("ok");
    expect(read()).toBe("ms-rt-2");
    expect(row().connectedAt).toEqual(connectedAt); // "connected since" is still the day they connected
  });

  it("disconnecting Outlook deletes the token and does not claim Microsoft's side was removed", async () => {
    await connectOutlook(ana());
    const r = await disconnectMailboxes({ actor: ana(), orgId: "org-a", userId: "ana", reason: "user" }, deps);
    expect(r).toEqual({ disconnected: 1, revoked: false });
    expect(w.mailbox.rows[0]).toMatchObject({ status: "disconnected", refreshTokenEnc: null });
    expect(audits.at(-1)).toEqual({ action: "disconnected Outlook", detail: "ana@studio.example" });
  });

  it("disconnecting a password mailbox deletes the password, which is all there is to remove", async () => {
    await connectSmtp(ana(), FORM, deps);
    expect(await disconnectMailboxes({ actor: ana(), orgId: "org-a", userId: "ana", reason: "user" }, deps)).toEqual({ disconnected: 1, revoked: true });
    expect(w.mailbox.rows[0]).toMatchObject({ status: "disconnected", refreshTokenEnc: null });
    expect((await statusFor(ana(), deps)).connection).toBeNull();
  });

  it("a mailbox whose kind was switched off since can still be seen and removed", async () => {
    await connectSmtp(ana(), FORM, deps);
    w.env.MAIL_SMTP_ENABLED = undefined;
    expect((await statusFor(ana(), deps)).connection).toMatchObject({ provider: "smtp" });
    expect((await disconnectMailboxes({ actor: ana(), orgId: "org-a", userId: "ana", reason: "user" }, deps)).disconnected).toBe(1);
  });
});

describe("sending from each kind", () => {
  const hash = (m: { bodyHash: string }) => m.bodyHash;

  it("a password mailbox sends through its own server, from its own address", async () => {
    await connectSmtp(ana(), FORM, deps);
    const m = w.approved();
    const r = await sendApproved(ana(), m.id, hash(m), w.deps);
    expect(r).toMatchObject({ ok: true, outcome: "sent" });
    expect(smtpSends).toHaveLength(1);
    expect(smtpSends[0].settings).toMatchObject({ host: "smtp.zoho.in", port: 465 });
    expect(smtpSends[0].envelope).toEqual({ from: "asha@studio.example", to: m.toAddress });
    expect(smtpSends[0].message).toContain(`From: "Ana Silva" <asha@studio.example>`);
    // The sentence is about their own mailbox, not Gmail.
    expect(r.ok && r.send.message).toBe("Sent from your email.");
    expect(w.fake.outbox).toEqual([]); // Gmail's adapter was never touched
  });

  it("Outlook sends through Microsoft, and keeps the refresh token Microsoft replaced on the way", async () => {
    await connectOutlook(ana());
    outlook.nextRefresh = "ms-rt-9";
    const m = w.approved();
    const r = await sendApproved(ana(), m.id, hash(m), w.deps);
    expect(r).toMatchObject({ ok: true, outcome: "sent" });
    expect(outlook.sent).toHaveLength(1);
    expect(outlook.sent[0]).toMatchObject({ from: "ana@studio.example", to: m.toAddress });
    expect(r.ok && r.send.message).toBe("Sent from your Outlook.");
    const row = w.mailbox.rows[0];
    expect(decryptToken(row.refreshTokenEnc!, { organizationId: "org-a", userId: "ana", connectionId: row.id, provider: "microsoft" }, keyring)).toBe("ms-rt-9");
  });

  it("a mail server that drops the line after the message was handed over is uncertain, and never retried", async () => {
    await connectSmtp(ana(), FORM, deps);
    smtpAnswer = async () => { if (smtpSends.length) throw new MailProviderError("uncertain", "the mail server's answer didn't arrive"); };
    const m = w.approved();
    const r = await sendApproved(ana(), m.id, hash(m), w.deps);
    expect(r).toMatchObject({ ok: true, outcome: "uncertain" });
    expect(smtpSends).toHaveLength(1);
    expect(r.ok && r.send.message).toMatch(/your mail server|Your mail server/);
    expect(r.ok && r.send.message).not.toMatch(/Gmail/);
  });

  it("a password the server no longer accepts stops the send, sends nothing and asks to reconnect", async () => {
    await connectSmtp(ana(), FORM, deps);
    smtpAnswer = async () => { throw new MailProviderError("invalid_grant", "that mail server did not accept the user name and password"); };
    const m = w.approved();
    const r = await sendApproved(ana(), m.id, hash(m), w.deps);
    expect(r).toMatchObject({ ok: true, outcome: "failed", reconnect: true });
    expect(w.mailbox.rows[0]).toMatchObject({ status: "needs_reconnect", refreshTokenEnc: null });
  });

  it("Gmail still sends exactly as it did", async () => {
    await w.connect("ana");
    const m = w.approved();
    const r = await sendApproved(ana(), m.id, hash(m), w.deps);
    expect(r).toMatchObject({ ok: true, outcome: "sent" });
    expect(r.ok && r.send.message).toBe("Sent from your Gmail.");
    expect(w.fake.outbox).toHaveLength(1);
    expect(smtpSends).toEqual([]);
  });
});

describe("guessing the mail server from the address", () => {
  const mx = (hosts: string[]) => async () => hosts;
  it("knows the common hosts from the address alone, with no lookup", async () => {
    const never = async () => { throw new Error("no lookup expected"); };
    expect(await suggestSmtp("ravi@gmail.com", never)).toMatchObject({ host: "smtp.gmail.com", port: 465, provider: "Gmail" });
    expect(await suggestSmtp(" Ravi@Yahoo.co.in ", never)).toMatchObject({ host: "smtp.mail.yahoo.com", port: 465 });
    expect(await suggestSmtp("ravi@zohomail.in", never)).toMatchObject({ host: "smtp.zoho.in" });
    expect(await suggestSmtp("ravi@hotmail.com", never)).toMatchObject({ host: null, useOutlook: true });
  });

  it("for a person's own domain, reads who hosts its mail", async () => {
    expect(await suggestSmtp("hi@studio.in", mx(["mx.zoho.in", "mx2.zoho.in"]))).toMatchObject({ host: "smtp.zoho.in", port: 465, provider: "Zoho Mail" });
    expect(await suggestSmtp("hi@studio.in", mx(["aspmx.l.google.com"]))).toMatchObject({ host: "smtp.gmail.com", provider: "Google Workspace" });
    expect(await suggestSmtp("hi@studio.in", mx(["mailstore1.secureserver.net"]))).toMatchObject({ host: "smtpout.secureserver.net", provider: "GoDaddy" });
    expect(await suggestSmtp("hi@studio.in", mx(["mx1.hostinger.in"]))).toMatchObject({ host: "smtp.hostinger.com" });
    expect(await suggestSmtp("hi@studio.in", mx(["mx1.titan.email"]))).toMatchObject({ host: "smtp.titan.email" });
    expect(await suggestSmtp("hi@studio.in", mx(["studio-in.mail.protection.outlook.com"]))).toMatchObject({ host: null, useOutlook: true, provider: "Microsoft 365" });
  });

  it("an unknown host, a failed lookup or a non-address leaves the form empty rather than guessing", async () => {
    const empty = { host: null, port: null, provider: null, note: null, useOutlook: false };
    expect(await suggestSmtp("hi@studio.in", mx(["mail.some-small-host.example"]))).toEqual(empty);
    expect(await suggestSmtp("hi@studio.in", async () => { throw new Error("ENOTFOUND"); })).toEqual(empty);
    for (const bad of ["", "no-at-sign", "x@", 7, null, "x@localhost"]) expect(await suggestSmtp(bad, mx(["mx.zoho.in"]))).toEqual(empty);
    // A look-alike is not the host: "notzoho.in" does not end the name as ".zoho.in" does.
    expect(suggestionForMx(["mx.notzoho.in", "evil-zoho.in.example.com"])).toEqual(empty);
  });
});

describe("one set of sentences for every kind", () => {
  it("Gmail's sentences are untouched; Outlook's and a mail server's name their own", () => {
    const s = "Gmail didn't confirm whether this went out. Check your Gmail Sent folder, then tell DealInSec what you found.";
    expect(mailboxWords(s, "gmail")).toBe(s);
    expect(mailboxWords(s, undefined)).toBe(s);
    expect(mailboxWords(s, "microsoft")).toBe("Outlook didn't confirm whether this went out. Check your Outlook Sent folder, then tell DealInSec what you found.");
    // A mail server often keeps no copy in Sent of mail handed over this way, so the sentence must not promise one.
    expect(mailboxWords(s, "smtp")).toBe("Your mail server didn't confirm whether this went out. Check your Sent folder (some mail servers keep no copy there; if yours doesn't, ask the person you wrote to), then tell DealInSec what you found.");
    expect(mailboxWords("Google no longer accepts this connection. Reconnect to keep using it.", "smtp")).toBe("Your email provider no longer accepts this connection. Reconnect to keep using it.");
    expect(mailboxWords("Nothing was sent. Reconnect your Gmail in Settings, then try again.", "smtp")).toBe("Nothing was sent. Reconnect your email in Settings, then try again.");
  });
});
