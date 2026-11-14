/**
 * The new mailbox kinds over HTTP: a real Express app with real sessions, the real routes and service, a scripted
 * Outlook and a scripted mail server. What is pinned here is what only the routes can get wrong: who may call the
 * password form and how often, that a password never comes back, and that Microsoft's return address is served.
 */
import { randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import session from "express-session";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { OUTLOOK_CALLBACK_PATH, resolveGmailConfig, type GmailStatus } from "./config";
import type { MailServiceDeps, Member } from "./connect-service";
import { FakeMailProvider } from "./fake-provider";
import { MemoryMailboxStore } from "./memory-store";
import { MailProviderError, MICROSOFT_SCOPES, MICROSOFT_SEND_SCOPE, type MailProvider } from "./provider";
import { registerGmailRoutes } from "./routes";
import { SmtpProvider } from "./smtp-provider";
import { loadKeyring } from "./token-crypto";

const KEYS = { MAILBOX_TOKEN_KEYS: `1:${randomBytes(32).toString("base64")}`, MAILBOX_TOKEN_KEY_CURRENT: "1" };
let base = "";
let server: ReturnType<express.Express["listen"]>;
let store: MemoryMailboxStore;
let wrongPassword = false;
let checks = 0;
let clock = new Date("2026-11-15T08:00:00Z");
const logs: unknown[] = [];
const users = new Map<string, Member>();
const fake = new FakeMailProvider({ account: { sub: "g-ana", email: "ana@agency.test", emailVerified: true } });
const smtp = new SmtpProvider({ check: async () => { checks++; if (wrongPassword) throw new MailProviderError("invalid_grant", "that mail server did not accept the user name and password"); } });
const outlook: MailProvider = {
  id: "microsoft", scopes: MICROSOFT_SCOPES,
  authorizationUrl: (req) => `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?state=${req.state}&redirect_uri=${encodeURIComponent(req.redirectUri)}`,
  exchangeCode: async () => ({ refreshToken: "ms-rt", accessToken: "ms-at", accessExpiresAt: new Date(clock.getTime() + 3_600_000), scopes: ["email", MICROSOFT_SEND_SCOPE], account: { sub: "ms-ana", email: "ana@studio.example", emailVerified: true } }),
  refreshAccessToken: async () => ({ accessToken: "ms-at", expiresAt: new Date(clock.getTime() + 3_600_000), scopes: ["email", MICROSOFT_SEND_SCOPE] }),
  revoke: async () => { throw new MailProviderError("unavailable", "no revoke"); },
  send: async (_t, m) => ({ providerMessageId: `graph:${m.rfcMessageId}`, providerThreadId: null }),
};
const env = () => ({
  GMAIL_INTEGRATION_ENABLED: "true", MAIL_PROVIDER: "fake", NODE_ENV: "test", ...KEYS,
  GMAIL_OAUTH_REDIRECT_URI: `${base.replace("127.0.0.1", "localhost")}/api/integrations/gmail/callback`,
  MICROSOFT_OAUTH_CLIENT_ID: "11111111-2222-3333-4444-555555555555", MICROSOFT_OAUTH_CLIENT_SECRET: "local", MICROSOFT_OAUTH_REDIRECT_URI: `${base.replace("127.0.0.1", "localhost")}${OUTLOOK_CALLBACK_PATH}`,
  MAIL_SMTP_ENABLED: "true",
});
const deps: MailServiceDeps = {
  status: async () => resolveGmailConfig(env()) as GmailStatus,
  provider: (_c, kind) => (kind === "microsoft" ? outlook : kind === "smtp" ? smtp : fake),
  get store() { return store; },
  now: () => clock,
  cleanup: () => ({ keyring: loadKeyring(KEYS), provider: fake }),
  audit: () => {},
  log: (event, fields = {}) => logs.push({ event, fields }),
};

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use(session({ secret: "test-secret", resave: false, saveUninitialized: false, store: new session.MemoryStore() }));
  app.post("/t/login", (req: any, res) => { req.session.userId = req.body.userId; req.session.save(() => res.json({ ok: true })); });
  const load = (req: any) => users.get(req.session?.userId) ?? null;
  registerGmailRoutes(app, {
    ...deps,
    get store() { return store; },
    auth: (req: any, res, next) => { const u = load(req); if (!u) return res.status(401).json({ message: "Unauthorized" }); req.user = u; next(); },
    currentUser: async (req) => load(req),
    send: {} as any,
  });
  await new Promise<void>((ok) => { server = app.listen(0, "127.0.0.1", () => ok()); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((ok) => server.close(() => ok())));
beforeEach(() => {
  store = new MemoryMailboxStore();
  wrongPassword = false; checks = 0; logs.length = 0;
  clock = new Date(clock.getTime() + 2 * 3_600_000); // per-person rate limits never carry over between tests
  users.clear();
  users.set("ana", { id: "ana", organizationId: "org-a", memberStatus: "active", orgRole: "SALES" });
});

class Browser {
  cookie = "";
  async req(method: string, path: string, opts: { json?: unknown; headers?: Record<string, string>; raw?: string } = {}) {
    const headers: Record<string, string> = { ...(this.cookie ? { cookie: this.cookie } : {}), ...(opts.json !== undefined ? { "content-type": "application/json" } : {}), ...opts.headers };
    const res = await fetch(path.startsWith("http") ? path : base + path, { method, headers, body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.raw, redirect: "manual" });
    const set = res.headers.get("set-cookie");
    if (set) this.cookie = set.split(";")[0];
    return res;
  }
}
const signedIn = async () => { const b = new Browser(); await b.req("POST", "/t/login", { json: { userId: "ana" } }); return b; };
const FORM = { email: "asha@studio.example", host: "smtp.zoho.in", port: 465, username: "", password: "app-pass-1234" };
const SMTP = "/api/integrations/mail/smtp";

describe("the password form over HTTP", () => {
  it("connects, and the answer carries the mailbox but never the password", async () => {
    const b = await signedIn();
    const r = await b.req("POST", SMTP, { json: FORM });
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    const text = await r.text();
    expect(text).not.toContain("app-pass-1234");
    expect(JSON.parse(text).status.connection).toMatchObject({ provider: "smtp", accountEmail: "asha@studio.example", status: "active" });
    expect(JSON.stringify(logs)).not.toContain("app-pass-1234");
  });

  it("needs a signed-in person, and JSON from this site only", async () => {
    expect((await new Browser().req("POST", SMTP, { json: FORM })).status).toBe(401);
    const b = await signedIn();
    expect((await b.req("POST", SMTP, { json: FORM, headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
    expect((await b.req("POST", SMTP, { json: FORM, headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await b.req("POST", SMTP, { raw: "email=a@b.example", headers: { "content-type": "application/x-www-form-urlencoded" } })).status).toBe(415);
    expect(checks).toBe(0); // none of them reached a mail server
  });

  it("a wrong password is refused in words and saves nothing; too many tries are stopped before any mail server is asked", async () => {
    wrongPassword = true;
    const b = await signedIn();
    const first = await b.req("POST", SMTP, { json: FORM });
    expect(first.status).toBe(422);
    expect(await first.json()).toMatchObject({ code: "smtp_auth_failed" });
    expect(store.rows).toEqual([]);
    // The form is also a way to try passwords against someone else's mail server: a few tries an hour, per person.
    let last = first;
    for (let i = 0; i < 12 && last.status !== 429; i++) last = await b.req("POST", SMTP, { json: { ...FORM, password: `guess-${i}` } });
    expect(last.status).toBe(429);
    const asked = checks;
    expect(asked).toBeLessThanOrEqual(8);
    expect((await b.req("POST", SMTP, { json: FORM })).status).toBe(429);
    expect(checks).toBe(asked);
  });

  it("the server-name guess is a POST, so an email address is never put in a URL", async () => {
    const b = await signedIn();
    expect((await b.req("GET", `${SMTP}/suggest?email=ravi@gmail.com`)).status).toBe(404);
    const r = await b.req("POST", `${SMTP}/suggest`, { json: { email: "ravi@gmail.com" } });
    expect(await r.json()).toMatchObject({ host: "smtp.gmail.com", port: 465 });
    expect((await new Browser().req("POST", `${SMTP}/suggest`, { json: { email: "ravi@gmail.com" } })).status).toBe(401);
  });
});

describe("Outlook over HTTP", () => {
  it("starts on Microsoft's page and finishes at Outlook's own return address, saying whose page it was", async () => {
    const b = await signedIn();
    const start = await b.req("POST", "/api/integrations/gmail/connect", { json: { provider: "microsoft" } });
    expect(start.status).toBe(200);
    const url = new URL((await start.json()).url);
    expect(url.hostname).toBe("login.microsoftonline.com");
    expect(new URL(url.searchParams.get("redirect_uri")!).pathname).toBe(OUTLOOK_CALLBACK_PATH);
    const back = await b.req("GET", `${OUTLOOK_CALLBACK_PATH}?state=${url.searchParams.get("state")}&code=the-code`);
    expect(back.status).toBe(303);
    expect(back.headers.get("location")).toBe("/settings?gmail=connected&via=microsoft");
    expect(store.rows[0]).toMatchObject({ provider: "microsoft", accountEmail: "ana@studio.example", status: "active" });
  });

  it("a Gmail connect still returns with nothing but its outcome", async () => {
    const b = await signedIn();
    const start = await b.req("POST", "/api/integrations/gmail/connect", { json: {} });
    const url = (await start.json()).url as string;
    const back = await b.req("GET", url.replace("localhost", "127.0.0.1"));
    expect(back.headers.get("location")).toBe("/settings?gmail=connected");
  });

  it("refuses a kind nobody offers", async () => {
    const b = await signedIn();
    expect((await b.req("POST", "/api/integrations/gmail/connect", { json: { provider: "yahoo" } })).status).toBe(400);
    expect((await b.req("POST", "/api/integrations/gmail/connect", { json: { provider: "smtp" } })).status).toBe(400);
  });
});
