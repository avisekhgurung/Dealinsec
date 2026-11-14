/**
 * A small SMTP submission client: sign in to a person's own outgoing mail server and hand it ONE message.
 *
 * Why not a library. The server is deployed as one file and the deploy refuses a changed package list
 * (script/deploy.sh), and what is needed here is narrow: submission on the two ports mail providers publish for it,
 * always encrypted, password sign-in, one recipient, one message. Everything else SMTP can do is refused, not ignored.
 *
 * Rules held here:
 *  - Encryption always, and the certificate must match the server's name. Port 465 is TLS from the first byte; port
 *    587 starts in the clear, so the password is sent only after STARTTLS has succeeded. A server on 587 that does not
 *    offer STARTTLS is refused: a password is never sent in the clear.
 *  - Only public mail servers. The name is resolved here, every address it resolves to must be a public one, and the
 *    connection goes to the address that was checked (so a name cannot answer "public" once and "internal" next).
 *    Without this the form would be a way to make DealInSec's server knock on its own private network.
 *  - Whether a failed send may have gone out is decided by ONE moment: the end-of-message line. Before it is written
 *    the server has nothing to deliver, so every failure is "nothing was sent". After it, until the server answers,
 *    nobody can know: that is "uncertain", and it is never retried.
 *  - Nothing the server says, and nothing the person typed, appears in an error or a log: errors carry a
 *    MailProviderError kind and a fixed sentence.
 */
import { lookup } from "node:dns/promises";
import { connect as netConnect, isIP, type Socket } from "node:net";
import { connect as tlsConnect } from "node:tls";
import { MailProviderError } from "./provider";

/** The two submission ports: 465 (TLS from the start) and 587 (STARTTLS). Port 25 is server-to-server and never used. */
export const SMTP_PORTS = [465, 587] as const;
export type SmtpPort = (typeof SMTP_PORTS)[number];

export interface SmtpSettings {
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface SmtpClientOptions {
  /** How long any one step may take. */
  timeoutMs?: number;
  /** What this server calls itself in EHLO. */
  clientName?: string;
  /** Name → addresses. Injected in tests; the app uses the system resolver. */
  resolve?: (host: string) => Promise<string[]>;
  /**
   * TESTS ONLY: talk to a local fake server in the clear. Skips the name check, the address check and TLS, which is
   * exactly why nothing in the app may pass it (guarded by a source check in smtp-client.test.ts).
   */
  insecureLocal?: { port: number };
}

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const ADDRESS = /^[^\s<>"\\,;:()[\]\x00-\x1f\x7f]{1,64}@[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/i;
const MAX_REPLY_BYTES = 64 * 1024;

/** A mail server's name, in the one form it is compared and stored in; null when it is not a plain host name. */
export function normalizeSmtpHost(raw: unknown): string | null {
  const h = typeof raw === "string" ? raw.trim().toLowerCase().replace(/\.$/, "") : "";
  return HOST.test(h) && !isIP(h) ? h : null;
}

/** Whether an address is on the public internet (not loopback, private, link-local, carrier-grade NAT, reserved or multicast). */
export function isPublicAddress(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) {
    const [a, b, c] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
    if (a === 169 && b === 254) return false; // link-local, and where cloud metadata lives
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    if (a === 198 && b === 51 && c === 100) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (kind === 6) {
    const v = ip.toLowerCase();
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    if (v === "::" || v === "::1" || v.startsWith("::ffff:")) return false;
    if (/^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith("ff")) return false; // unique-local, link-local, multicast
    if (v.startsWith("2001:db8") || v.startsWith("64:ff9b")) return false; // documentation, NAT64
    return true;
  }
  return false;
}

const err = (kind: MailProviderError["kind"], message: string) => new MailProviderError(kind, message);
/** Nothing was sent and the mailbox is fine: worth trying again. */
const tryLater = (message: string) => err("rate_limited", message);

async function systemResolve(host: string): Promise<string[]> {
  return (await lookup(host, { all: true, verbatim: false })).map((a) => a.address);
}

/** The address to connect to: every address the name resolves to must be public; IPv4 first. */
async function publicAddressOf(host: string, resolve: (h: string) => Promise<string[]>): Promise<string> {
  let all: string[];
  try { all = await resolve(host); } catch { throw tryLater("that mail server's name could not be found"); }
  if (!all.length) throw tryLater("that mail server's name could not be found");
  if (!all.every(isPublicAddress)) throw err("rejected", "that mail server is not on the public internet");
  return all.find((a) => isIP(a) === 4) ?? all[0];
}

interface Reply { code: number; lines: string[] }

/** One connection's conversation: write a line, read the (possibly multi-line) reply, with a time limit on each. */
class Conversation {
  private buffer = "";
  private lines: string[] = [];
  /** Replies that arrived before anyone asked (a greeting is sent the moment the connection opens). */
  private ready: Reply[] = [];
  private waiting: { ok: (r: Reply) => void; no: (e: Error) => void; timer: NodeJS.Timeout } | null = null;
  private broken: Error | null = null;
  /** Set the moment the end-of-message line is written: from then on a failure may hide a delivered message. */
  committed = false;

  constructor(private socket: Socket, private timeoutMs: number) { this.attach(socket); }

  private attach(socket: Socket) {
    socket.on("data", this.onData);
    socket.on("error", this.onEnd);
    socket.on("close", this.onEnd);
  }
  /**
   * Stops listening, BEFORE the socket is handed to TLS: from that moment its bytes are ciphertext, and a listener
   * still reading them as SMTP would see nonsense and close the connection.
   */
  release(): Socket {
    this.socket.off("data", this.onData).off("error", this.onEnd).off("close", this.onEnd);
    return this.socket;
  }
  /** After STARTTLS the same conversation continues on the encrypted socket, with nothing remembered from before. */
  resume(socket: Socket) {
    this.buffer = "";
    this.lines = [];
    this.ready = [];
    this.socket = socket;
    this.attach(socket);
  }
  private onData = (chunk: Buffer | string) => {
    // Bytes, one to one: only the three-digit codes and the capability keywords are ever read, and they are ASCII.
    this.buffer += typeof chunk === "string" ? chunk : chunk.toString("latin1");
    if (this.buffer.length > MAX_REPLY_BYTES) return this.fail(new Error("reply too long"));
    for (let i = this.buffer.indexOf("\n"); i >= 0; i = this.buffer.indexOf("\n")) {
      const line = this.buffer.slice(0, i).replace(/\r$/, "");
      this.buffer = this.buffer.slice(i + 1);
      this.lines.push(line);
      if (/^\d{3}( |$)/.test(line)) {
        const reply = { code: Number(line.slice(0, 3)), lines: this.lines };
        this.lines = [];
        const w = this.waiting;
        if (w) { this.waiting = null; clearTimeout(w.timer); w.ok(reply); }
        else if (this.ready.length < 4) this.ready.push(reply);
        else return this.fail(new Error("unexpected replies")); // a server talking out of turn: stop, never guess
      } else if (!/^\d{3}-/.test(line)) return this.fail(new Error("not SMTP"));
    }
  };
  private onEnd = () => this.fail(new Error("connection closed"));
  private fail(e: Error) {
    this.broken ??= e;
    const w = this.waiting;
    if (w) { this.waiting = null; clearTimeout(w.timer); w.no(e); }
    this.socket.destroy();
  }

  read(): Promise<Reply> {
    const early = this.ready.shift();
    if (early) return Promise.resolve(early);
    if (this.broken) return Promise.reject(this.broken);
    return new Promise<Reply>((ok, no) => {
      const timer = setTimeout(() => this.fail(new Error("timed out")), this.timeoutMs);
      this.waiting = { ok, no, timer };
    });
  }
  async say(line: string): Promise<Reply> {
    if (this.broken) throw this.broken;
    const reply = this.read();
    this.socket.write(line + "\r\n");
    return reply;
  }
  /** The message, then the end-of-message line. Nothing can be taken back after this. */
  async deliver(data: string): Promise<Reply> {
    if (this.broken) throw this.broken;
    const reply = this.read();
    this.committed = true;
    this.socket.write(data + ".\r\n");
    return reply;
  }
  end() {
    try { this.socket.write("QUIT\r\n"); } catch { /* already gone */ }
    this.socket.destroy();
  }
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
/** What the server offers, from its EHLO reply: upper-cased keywords, and its sign-in methods. */
function offers(reply: Reply): { starttls: boolean; auth: Set<string> } {
  const auth = new Set<string>();
  let starttls = false;
  for (const l of reply.lines.slice(1)) {
    const text = l.slice(4).trim().toUpperCase();
    if (text === "STARTTLS") starttls = true;
    const m = text.match(/^AUTH[ =](.*)$/);
    if (m) m[1].split(/\s+/).filter(Boolean).forEach((x) => auth.add(x));
  }
  return { starttls, auth };
}

function connected(make: () => Socket, timeoutMs: number, readyEvent: "connect" | "secureConnect"): Promise<Socket> {
  return new Promise<Socket>((ok, no) => {
    let socket: Socket;
    try { socket = make(); } catch (e) { return no(e as Error); }
    const timer = setTimeout(() => { socket.destroy(); no(new Error("timed out")); }, timeoutMs);
    socket.once(readyEvent, () => { clearTimeout(timer); socket.off("error", onError); ok(socket); });
    const onError = (e: Error) => { clearTimeout(timer); socket.destroy(); no(e); };
    socket.once("error", onError);
  });
}

/** A TLS failure is about the certificate when Node says so; then trying again will not help. */
const certificateProblem = (e: unknown) => /CERT|ALTNAME|SELF_SIGNED|UNABLE_TO_VERIFY/i.test(String((e as { code?: string })?.code ?? ""));

/** Connects, encrypts and signs in. Returns the open conversation, ready for one message. */
async function signIn(settings: SmtpSettings, opts: SmtpClientOptions): Promise<Conversation> {
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const name = opts.clientName ?? "dealinsec.com";
  const local = opts.insecureLocal;
  let host = "localhost", address = "127.0.0.1", port = local?.port ?? 0;
  if (!local) {
    const h = normalizeSmtpHost(settings.host);
    if (!h) throw err("rejected", "that is not a mail server's name");
    if (!(SMTP_PORTS as readonly number[]).includes(settings.port)) throw err("rejected", "the port must be 465 or 587");
    host = h;
    port = settings.port;
    address = await publicAddressOf(host, opts.resolve ?? systemResolve);
  }
  if (!settings.username || !settings.password || /[\r\n\0]/.test(settings.username + settings.password)) throw err("rejected", "the user name or password can't be used");

  const implicitTls = !local && port === 465;
  let talk: Conversation;
  try {
    const socket = await connected(
      () => (implicitTls ? tlsConnect({ host: address, port, servername: host, minVersion: "TLSv1.2" }) : netConnect({ host: address, port })),
      timeoutMs, implicitTls ? "secureConnect" : "connect");
    talk = new Conversation(socket, timeoutMs);
  } catch (e) {
    if (certificateProblem(e)) throw err("rejected", "that mail server's security certificate doesn't match its name");
    throw tryLater("that mail server could not be reached");
  }

  try {
    const greeting = await talk.read();
    if (greeting.code !== 220) throw greeting.code >= 500 ? err("rejected", "that mail server refused the connection") : tryLater("that mail server is busy");
    let hello = await talk.say(`EHLO ${name}`);
    if (hello.code !== 250) throw err("rejected", "that server doesn't speak the mail protocol DealInSec needs");

    if (!implicitTls && !local) {
      if (!offers(hello).starttls) throw err("rejected", "that mail server doesn't offer encryption on this port, so the password was not sent");
      const go = await talk.say("STARTTLS");
      if (go.code !== 220) throw tryLater("that mail server couldn't start encryption");
      const plain = talk.release();
      let secure: Socket;
      try {
        secure = await connected(() => tlsConnect({ socket: plain, servername: host, minVersion: "TLSv1.2" }), timeoutMs, "secureConnect");
      } catch (e) {
        plain.destroy();
        throw certificateProblem(e) ? err("rejected", "that mail server's security certificate doesn't match its name") : tryLater("that mail server couldn't start encryption");
      }
      talk.resume(secure);
      hello = await talk.say(`EHLO ${name}`); // everything said before encryption is forgotten (RFC 3207)
      if (hello.code !== 250) throw err("rejected", "that server doesn't speak the mail protocol DealInSec needs");
    }

    const { auth } = offers(hello);
    let done: Reply;
    if (auth.has("PLAIN")) done = await talk.say(`AUTH PLAIN ${b64(`\0${settings.username}\0${settings.password}`)}`);
    else if (auth.has("LOGIN")) {
      const a = await talk.say("AUTH LOGIN");
      if (a.code !== 334) throw err("rejected", "that mail server refused to start signing in");
      const b = await talk.say(b64(settings.username));
      done = b.code === 334 ? await talk.say(b64(settings.password)) : b;
    } else throw err("rejected", "that mail server doesn't accept a password sign-in");
    if (done.code === 235) return talk;
    // 454 and other 4xx: the server could not check right now. Everything else: the password or user name is wrong.
    throw done.code >= 400 && done.code < 500 ? tryLater("that mail server couldn't check the password right now") : err("invalid_grant", "that mail server did not accept the user name and password");
  } catch (e) {
    talk.end();
    if (e instanceof MailProviderError) throw e;
    throw tryLater("that mail server stopped answering");
  }
}

/** Signs in and leaves. Proves the server, the user name and the password work; sends nothing. */
export async function smtpCheck(settings: SmtpSettings, opts: SmtpClientOptions = {}): Promise<void> {
  (await signIn(settings, opts)).end();
}

/**
 * Hands the server one message for one recipient. `message` is the complete RFC 5322 text (mime.ts builds it).
 * Resolves only when the server has said it accepted the message.
 */
export async function smtpSend(settings: SmtpSettings, envelope: { from: string; to: string }, message: string, opts: SmtpClientOptions = {}): Promise<void> {
  if (!ADDRESS.test(envelope.from) || !ADDRESS.test(envelope.to)) throw err("rejected", "an address in this message can't be used");
  const talk = await signIn(settings, opts);
  try {
    const refused = (r: Reply, what: string) => (r.code >= 400 && r.code < 500 ? tryLater(`the mail server asked to try ${what} later; nothing was sent`) : err("rejected", `the mail server refused ${what}; nothing was sent`));
    const from = await talk.say(`MAIL FROM:<${envelope.from}>`);
    if (from.code !== 250) throw refused(from, "the sender");
    const to = await talk.say(`RCPT TO:<${envelope.to}>`);
    if (to.code !== 250 && to.code !== 251) throw refused(to, "the recipient");
    const ready = await talk.say("DATA");
    if (ready.code !== 354) throw refused(ready, "the message");
    // Every line ends CRLF, and a line that starts with a dot gets a second one (RFC 5321 §4.5.2), so no line of the
    // message can be mistaken for the end-of-message line.
    const body = message.replace(/\r\n|\r|\n/g, "\r\n").replace(/^\./gm, "..");
    const accepted = await talk.deliver(body.endsWith("\r\n") ? body : body + "\r\n");
    if (accepted.code !== 250) throw refused(accepted, "the message"); // the server answered, and the answer was no
  } catch (e) {
    const committed = talk.committed;
    talk.end();
    if (e instanceof MailProviderError) throw e;
    // The connection died. Before the end-of-message line: nothing to deliver. After it: nobody can know.
    throw committed ? err("uncertain", "the mail server's answer didn't arrive, so the message may or may not have gone out") : tryLater("the mail server stopped answering; nothing was sent");
  }
  talk.end();
}
