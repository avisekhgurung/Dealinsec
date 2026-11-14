/**
 * The Microsoft adapter: Outlook.com, Hotmail, Live and Microsoft 365 mailboxes. OAuth (authorization code + PKCE +
 * nonce) against the Microsoft identity platform, then ONE permission in use: Mail.Send, to hand an approved message
 * to Microsoft Graph. It cannot read, move or delete mail, and a grant that carries any other mail permission is
 * refused by the connect service exactly as an over-broad Google grant is (provider.ts MAILBOX_ACCESS).
 *
 * No Microsoft SDK: form posts to the two documented endpoints and two Graph calls.
 *
 * Three things differ from Google, and each is handled here rather than left for a caller to remember:
 *  - WHICH MAILBOX. The identity token's `email` is optional and, by Microsoft's own warning, not proof of anything.
 *    The address a message is sent from is asked of Graph itself (GET /me), with the access token just issued.
 *  - THE REFRESH TOKEN IS REPLACED ON EVERY USE. Each refresh returns a new one, which the caller must store
 *    (AccessGrant.refreshToken); the old one dies about 90 days after it was issued.
 *  - THERE IS NOTHING TO REVOKE WITH. Microsoft offers apps no call that ends one grant. `revoke` says so by failing
 *    with "unavailable", so a disconnect is never reported as "access removed at Microsoft" when it was not; the
 *    stored token is deleted either way, and the person can remove DealInSec at account.microsoft.com.
 *
 * Nothing from Microsoft's answers (tokens, codes, error descriptions) is put in an error or a log.
 */
import { buildMime } from "./mime";
import {
  MailProviderError, MICROSOFT_SCOPES, normalizeScopes,
  type AccessGrant, type AuthorizationRequest, type MailAccount, type MailProvider, type OutgoingMail, type SentMail, type TokenGrant,
} from "./provider";

const LOGIN = "https://login.microsoftonline.com/common/oauth2/v2.0";
export const MICROSOFT_AUTHORIZE_URL = `${LOGIN}/authorize`;
export const MICROSOFT_TOKEN_URL = `${LOGIN}/token`;
export const GRAPH_ME_URL = "https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName";
export const GRAPH_SEND_URL = "https://graph.microsoft.com/v1.0/me/sendMail";
/** Every tenant has its own issuer; the personal-account tenant is one of them. */
const ISSUER = /^https:\/\/login\.microsoftonline\.com\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/v2\.0$/i;
const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>"',;]{1,64}@([a-z0-9-]+\.)+[a-z]{2,}$/;
const CLOCK_SKEW_S = 120;

export const isMicrosoftClientId = (v: string) => CLIENT_ID.test(v);

export interface MicrosoftProviderOptions {
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  timeoutMs?: number;
  /** Longer than other calls: an unanswered send can't be retried. */
  sendTimeoutMs?: number;
}

/**
 * Validates the identity token's claims and returns the account's stable id. The token arrives in the token
 * endpoint's own TLS response, so its claims are validated without fetching signing keys (OpenID Connect Core
 * §3.1.3.7), as the Google adapter does. Never echoes the token.
 */
export function verifyMicrosoftIdToken(idToken: unknown, expect: { clientId: string; nonce: string; now: Date }): { sub: string } {
  const bad = (why: string) => new MailProviderError("identity_invalid", `the identity token was not acceptable (${why})`);
  const parts = typeof idToken === "string" ? idToken.split(".") : [];
  if (parts.length !== 3 || !parts.every((p) => /^[A-Za-z0-9_-]+$/.test(p))) throw bad("format");
  let claims: Record<string, unknown>;
  try { claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")); } catch { throw bad("format"); }
  if (!claims || typeof claims !== "object") throw bad("format");
  const now = Math.floor(expect.now.getTime() / 1000);
  if (typeof claims.iss !== "string" || !ISSUER.test(claims.iss)) throw bad("issuer");
  // The issuer names a tenant, and the token says which tenant it is for: the two must be the same one.
  if (typeof claims.tid !== "string" || !claims.iss.toLowerCase().includes(`/${claims.tid.toLowerCase()}/`)) throw bad("tenant");
  if (claims.aud !== expect.clientId) throw bad("audience");
  if (typeof claims.exp !== "number" || claims.exp + CLOCK_SKEW_S < now) throw bad("expired");
  if (typeof claims.iat !== "number" || claims.iat - CLOCK_SKEW_S > now) throw bad("issued in the future");
  if (typeof claims.nonce !== "string" || claims.nonce !== expect.nonce) throw bad("nonce");
  if (typeof claims.sub !== "string" || !/^[A-Za-z0-9_-]{1,255}$/.test(claims.sub)) throw bad("subject");
  return { sub: claims.sub };
}

export class MicrosoftProvider implements MailProvider {
  readonly id = "microsoft" as const;
  readonly scopes = MICROSOFT_SCOPES;
  private fetchImpl: typeof fetch;
  private now: () => Date;
  private timeoutMs: number;
  private sendTimeoutMs: number;

  constructor(private opts: MicrosoftProviderOptions) {
    if (!isMicrosoftClientId(opts.clientId) || !opts.clientSecret) throw new Error("the Microsoft provider needs an application (client) id and a secret");
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
    this.now = opts.now ?? (() => new Date());
    this.timeoutMs = opts.timeoutMs ?? 10_000;
    this.sendTimeoutMs = opts.sendTimeoutMs ?? 30_000;
  }

  authorizationUrl(req: AuthorizationRequest): string {
    if (!req.state || !req.codeChallenge || !req.nonce || !req.redirectUri) throw new MailProviderError("rejected", "state, codeChallenge, nonce and redirectUri are required");
    const u = new URL(MICROSOFT_AUTHORIZE_URL);
    const p: Record<string, string> = {
      client_id: this.opts.clientId,
      redirect_uri: req.redirectUri,
      response_type: "code",
      response_mode: "query",
      scope: this.scopes.join(" "), // always exactly these: a caller cannot widen an Outlook connection
      prompt: "select_account", // a person with several Microsoft accounts chooses, rather than getting whichever is signed in
      state: req.state,
      code_challenge: req.codeChallenge,
      code_challenge_method: "S256",
      nonce: req.nonce,
    };
    if (req.loginHint) p.login_hint = req.loginHint;
    u.search = new URLSearchParams(p).toString();
    return u.toString();
  }

  async exchangeCode(input: { code: string; codeVerifier: string; redirectUri: string; nonce: string }): Promise<TokenGrant> {
    const j = await this.post({
      grant_type: "authorization_code", code: input.code, code_verifier: input.codeVerifier, redirect_uri: input.redirectUri,
      client_id: this.opts.clientId, client_secret: this.opts.clientSecret, scope: this.scopes.join(" "),
    });
    if (typeof j.refresh_token !== "string" || !j.refresh_token) throw new MailProviderError("rejected", "Microsoft did not issue a refresh token");
    if (typeof j.access_token !== "string" || !j.access_token) throw new MailProviderError("rejected", "Microsoft did not issue an access token");
    const { sub } = verifyMicrosoftIdToken(j.id_token, { clientId: this.opts.clientId, nonce: input.nonce, now: this.now() });
    const account: MailAccount = { sub, ...(await this.mailbox(j.access_token)) };
    return {
      refreshToken: j.refresh_token,
      accessToken: j.access_token,
      accessExpiresAt: this.expiry(j.expires_in),
      scopes: this.granted(j.scope),
      account,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<AccessGrant> {
    const j = await this.post({ grant_type: "refresh_token", refresh_token: refreshToken, client_id: this.opts.clientId, client_secret: this.opts.clientSecret, scope: this.scopes.join(" ") });
    if (typeof j.access_token !== "string" || !j.access_token) throw new MailProviderError("rejected", "Microsoft did not issue an access token");
    return {
      accessToken: j.access_token, expiresAt: this.expiry(j.expires_in), scopes: this.granted(j.scope),
      ...(typeof j.refresh_token === "string" && j.refresh_token && j.refresh_token !== refreshToken ? { refreshToken: j.refresh_token } : {}),
    };
  }

  /** Microsoft has no call for this (see the note at the top). Failing is the honest answer. */
  async revoke(): Promise<void> {
    throw new MailProviderError("unavailable", "Microsoft offers no way for an app to end one connection");
  }

  /**
   * Sends one message as MIME through Graph. Classification, from what the answer proves:
   *  - 202: Graph accepted it for delivery. Graph returns no id, so ours (the Message-ID in the message) is recorded.
   *  - 429: nothing was sent. 401/403: the connection can't send (reconnect). Other 4xx: refused, nothing was sent.
   *  - 5xx, a timeout, a dropped connection, a redirect: uncertain. It may have gone out.
   */
  async send(accessToken: string, mail: OutgoingMail): Promise<SentMail> {
    if (typeof accessToken !== "string" || !accessToken) throw new MailProviderError("rejected", "there is no access token");
    const raw = Buffer.from(buildMime(mail), "utf8").toString("base64"); // throws "rejected" for anything unsafe, before any request
    let res: Response;
    try {
      res = await this.fetchImpl(GRAPH_SEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "text/plain" },
        body: raw,
        redirect: "error",
        signal: AbortSignal.timeout(this.sendTimeoutMs),
      });
    } catch {
      throw new MailProviderError("uncertain", "Outlook's answer didn't arrive, so the message may or may not have gone out");
    }
    if (res.status === 202 || res.status === 200) return { providerMessageId: `graph:${mail.rfcMessageId}`.slice(0, 200), providerThreadId: null };
    if (res.status >= 500 || res.status < 400) throw new MailProviderError("uncertain", "Outlook had a problem while sending, so the message may or may not have gone out");
    if (res.status === 429) throw new MailProviderError("rate_limited", "Outlook asked us to slow down; nothing was sent", retryAfter(res));
    if (res.status === 401) throw new MailProviderError("invalid_grant", "Microsoft no longer accepts the Outlook connection");
    if (res.status === 403) throw new MailProviderError("insufficient_scope", "the Outlook connection can't send email");
    throw new MailProviderError("rejected", "Outlook refused the message; nothing was sent");
  }

  /** The mailbox behind an access token: Graph's own answer, not a claim. An account with no mailbox can't connect. */
  private async mailbox(accessToken: string): Promise<{ email: string; emailVerified: boolean }> {
    let res: Response;
    try {
      res = await this.fetchImpl(GRAPH_ME_URL, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(this.timeoutMs) });
    } catch {
      throw new MailProviderError("unavailable", "Microsoft could not be reached");
    }
    let body: Record<string, any> = {};
    try { body = (await res.json()) ?? {}; } catch { body = {}; }
    if (!res.ok) throw new MailProviderError(res.status >= 500 ? "unavailable" : "rejected", "Microsoft did not say which mailbox this is");
    // `mail` is the mailbox's address. A personal account may leave it empty and carry the address as its sign-in name.
    const pick = [body.mail, body.userPrincipalName].map((v) => (typeof v === "string" ? v.trim().toLowerCase() : "")).find((v) => EMAIL.test(v) && v.length <= 254 && !v.includes("#ext#"));
    if (!pick) throw new MailProviderError("identity_invalid", "that Microsoft account has no mailbox address");
    // Graph named it for this very token, so it is this account's own mailbox: that is the verification.
    return { email: pick, emailVerified: true };
  }

  /** The scopes as granted. Microsoft omits the OpenID ones it honoured from `scope`, so they are added back when a token proves them. */
  private granted(raw: unknown): string[] {
    return normalizeScopes([...(typeof raw === "string" ? raw.split(/\s+/) : []), "email"]);
  }

  private expiry(expiresIn: unknown): Date {
    const s = typeof expiresIn === "number" && expiresIn > 0 ? expiresIn : 3600;
    return new Date(this.now().getTime() + s * 1000);
  }

  private async post(form: Record<string, string>): Promise<Record<string, any>> {
    let res: Response;
    try {
      res = await this.fetchImpl(MICROSOFT_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams(form).toString(),
        redirect: "error",
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new MailProviderError("unavailable", "Microsoft could not be reached");
    }
    let body: Record<string, any> = {};
    try { body = (await res.json()) ?? {}; } catch { body = {}; }
    if (res.ok) return body;
    const code = typeof body.error === "string" ? body.error : "";
    if (res.status === 429) throw new MailProviderError("rate_limited", "Microsoft asked us to slow down", retryAfter(res));
    if (res.status >= 500 || code === "temporarily_unavailable") throw new MailProviderError("unavailable", "Microsoft had a temporary problem");
    // invalid_grant: the refresh token expired or was revoked. interaction_required: the person must sign in again
    // (a changed password, a new sign-in rule in their organization). Either way: reconnect.
    if (code === "invalid_grant" || code === "interaction_required" || code === "consent_required") throw new MailProviderError("invalid_grant", "the Microsoft authorization is no longer valid");
    if (code === "invalid_scope") throw new MailProviderError("insufficient_scope", "the Microsoft authorization lacks a needed permission");
    throw new MailProviderError("rejected", "Microsoft refused the request");
  }
}

function retryAfter(res: Response): number | undefined {
  const v = Number(res.headers.get("retry-after"));
  return Number.isFinite(v) && v > 0 ? Math.min(v, 3600) * 1000 : undefined;
}
