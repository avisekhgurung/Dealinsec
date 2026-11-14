/**
 * The SMTP client against a scripted local server. TLS itself is Node's; what is pinned here is the conversation and,
 * above all, which failures mean "nothing was sent" and which mean "nobody can know".
 */
import { afterEach, describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { createServer, type Server, type Socket } from "node:net";
import { join } from "node:path";
import { MailProviderError } from "./provider";
import { isPublicAddress, normalizeSmtpHost, smtpCheck, smtpSend, type SmtpSettings } from "./smtp-client";

const SETTINGS: SmtpSettings = { host: "smtp.example.com", port: 587, username: "asha@studio.example", password: "app-pass-1234" };
const ENVELOPE = { from: "asha@studio.example", to: "priya@client.example" };
const MESSAGE = "From: asha@studio.example\r\nTo: priya@client.example\r\nSubject: Hello\r\n\r\nFirst line\r\n.a line that starts with a dot\r\nLast line\r\n";

interface Script {
  greeting?: string;
  ehlo?: string[];
  auth?: (line: string) => string; // reply to the AUTH line
  mail?: string;
  rcpt?: string;
  data?: string;
  /** Reply once the end-of-message line arrives; null = close the connection without answering. */
  accepted?: string | null;
}

let servers: Server[] = [];
afterEach(() => { servers.forEach((s) => s.close()); servers = []; });

/** A server that follows `script` and records what it was told. */
async function fake(script: Script = {}) {
  const seen: string[] = [];
  let received = "";
  const server = createServer((socket: Socket) => {
    let buf = "", inData = false;
    const say = (l: string) => socket.write(l + "\r\n");
    say(script.greeting ?? "220 fake ESMTP ready");
    socket.on("data", (chunk) => {
      buf += chunk.toString("latin1");
      for (;;) {
        if (inData) {
          const end = buf.indexOf("\r\n.\r\n");
          if (end < 0) return;
          received = buf.slice(0, end + 2);
          buf = buf.slice(end + 5);
          inData = false;
          if (script.accepted === null) return socket.destroy();
          say(script.accepted ?? "250 queued");
          continue;
        }
        const i = buf.indexOf("\r\n");
        if (i < 0) return;
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        seen.push(line);
        const cmd = line.split(" ")[0].toUpperCase();
        if (cmd === "EHLO") (script.ehlo ?? ["250-fake", "250-SIZE 1000000", "250 AUTH PLAIN LOGIN"]).forEach(say);
        else if (cmd === "AUTH") say((script.auth ?? (() => "235 welcome"))(line));
        else if (cmd === "MAIL") say(script.mail ?? "250 ok");
        else if (cmd === "RCPT") say(script.rcpt ?? "250 ok");
        else if (cmd === "DATA") { say(script.data ?? "354 go on"); inData = (script.data ?? "354").startsWith("354"); }
        else if (cmd === "QUIT") { say("221 bye"); socket.end(); }
        else say("334 "); // AUTH LOGIN's follow-up lines
      }
    });
    socket.on("error", () => {});
  });
  servers.push(server);
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as { port: number }).port;
  return { opts: { insecureLocal: { port }, timeoutMs: 1_500 }, seen, received: () => received };
}

const kindOf = async (p: Promise<unknown>) => {
  try { await p; return "resolved"; } catch (e) { return e instanceof MailProviderError ? e.kind : `other:${(e as Error).message}`; }
};

describe("signing in to a person's own mail server", () => {
  it("signs in with the user name and password, and leaves without sending", async () => {
    const f = await fake();
    await smtpCheck(SETTINGS, f.opts);
    const auth = f.seen.find((l) => l.startsWith("AUTH PLAIN "))!;
    expect(Buffer.from(auth.split(" ")[2], "base64").toString()).toBe("\0asha@studio.example\0app-pass-1234");
    expect(f.seen.some((l) => /^(MAIL|RCPT|DATA)/.test(l))).toBe(false);
  });

  it("uses LOGIN when the server offers only that", async () => {
    const f = await fake({ ehlo: ["250-fake", "250 AUTH LOGIN"], auth: () => "334 VXNlcm5hbWU6" });
    // The fake answers every follow-up line with 334, so the password line is never accepted: what matters is the order.
    await kindOf(smtpCheck(SETTINGS, f.opts));
    const i = f.seen.indexOf("AUTH LOGIN");
    expect(Buffer.from(f.seen[i + 1], "base64").toString()).toBe("asha@studio.example");
    expect(Buffer.from(f.seen[i + 2], "base64").toString()).toBe("app-pass-1234");
  });

  it("a refused password means connect again; a server that can't check right now means try later", async () => {
    expect(await kindOf(smtpCheck(SETTINGS, (await fake({ auth: () => "535 5.7.8 bad credentials" })).opts))).toBe("invalid_grant");
    expect(await kindOf(smtpCheck(SETTINGS, (await fake({ auth: () => "454 4.7.0 temporary failure" })).opts))).toBe("rate_limited");
  });

  it("refuses a server with no password sign-in, and one that greets with a refusal", async () => {
    expect(await kindOf(smtpCheck(SETTINGS, (await fake({ ehlo: ["250-fake", "250 AUTH XOAUTH2"] })).opts))).toBe("rejected");
    expect(await kindOf(smtpCheck(SETTINGS, (await fake({ greeting: "554 no service" })).opts))).toBe("rejected");
  });

  it("an error never carries the password, the user name or the server's words", async () => {
    const f = await fake({ auth: () => "535 asha@studio.example app-pass-1234 is wrong" });
    try { await smtpCheck(SETTINGS, f.opts); throw new Error("should refuse"); } catch (e) {
      expect(String((e as Error).message)).not.toMatch(/app-pass|asha|is wrong/);
    }
  });
});

describe("handing over one message", () => {
  it("sends the envelope, then the message with dot-stuffing, and resolves only on the server's yes", async () => {
    const f = await fake();
    await smtpSend(SETTINGS, ENVELOPE, MESSAGE, f.opts);
    expect(f.seen).toContain("MAIL FROM:<asha@studio.example>");
    expect(f.seen).toContain("RCPT TO:<priya@client.example>");
    // The line that began with a dot arrived doubled, so it could not end the message early.
    expect(f.received()).toContain("\r\n..a line that starts with a dot\r\n");
    expect(f.received().endsWith("Last line\r\n")).toBe(true);
  });

  it("NOTHING WAS SENT: a refused sender, recipient or message, and a 'try later' at any of them", async () => {
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ mail: "550 not allowed to send as that address" })).opts))).toBe("rejected");
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ rcpt: "550 no such user" })).opts))).toBe("rejected");
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ rcpt: "450 greylisted" })).opts))).toBe("rate_limited");
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ data: "554 no" })).opts))).toBe("rejected");
    // The server read the whole message and then said no: that is an answer, so it is not uncertain.
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ accepted: "552 too big" })).opts))).toBe("rejected");
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ accepted: "451 try again" })).opts))).toBe("rate_limited");
  });

  it("NOBODY CAN KNOW: the connection drops after the end-of-message line, before the answer", async () => {
    expect(await kindOf(smtpSend(SETTINGS, ENVELOPE, MESSAGE, (await fake({ accepted: null })).opts))).toBe("uncertain");
  });

  it("refuses an address that could smuggle a second command, before connecting", async () => {
    const f = await fake();
    expect(await kindOf(smtpSend(SETTINGS, { from: ENVELOPE.from, to: "x@y.example>\r\nRCPT TO:<evil@z.example" }, MESSAGE, f.opts))).toBe("rejected");
    expect(f.seen).toEqual([]);
  });

  it("refuses a password with a line break in it, before connecting", async () => {
    const f = await fake();
    expect(await kindOf(smtpCheck({ ...SETTINGS, password: "a\r\nMAIL FROM:<x@y.example>" }, f.opts))).toBe("rejected");
    expect(f.seen).toEqual([]);
  });
});

describe("only public mail servers, only by name", () => {
  it("knows a public address from a private one", () => {
    for (const ip of ["8.8.8.8", "142.250.4.108", "2404:6800:4003:c00::6c"]) expect(isPublicAddress(ip)).toBe(true);
    for (const ip of ["127.0.0.1", "10.0.0.5", "172.16.3.1", "172.31.255.255", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1",
      "::1", "::", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "not-an-ip"]) expect(isPublicAddress(ip)).toBe(false);
    expect(isPublicAddress("172.32.0.1")).toBe(true); // just outside the private block
  });

  it("takes a host name only: no addresses, no ports, no paths", () => {
    expect(normalizeSmtpHost(" SMTP.Zoho.in. ")).toBe("smtp.zoho.in");
    for (const bad of ["127.0.0.1", "localhost", "smtp.zoho.in:465", "smtp.zoho.in/x", "http://smtp.zoho.in", "[::1]", "a..b.com", "", null, 42]) expect(normalizeSmtpHost(bad)).toBeNull();
  });

  it("refuses a name that resolves to a private address, even when another of its addresses is public", async () => {
    const resolve = async () => ["142.250.4.108", "10.0.0.5"];
    expect(await kindOf(smtpCheck(SETTINGS, { resolve, timeoutMs: 500 }))).toBe("rejected");
    expect(await kindOf(smtpCheck(SETTINGS, { resolve: async () => ["169.254.169.254"], timeoutMs: 500 }))).toBe("rejected");
  });

  it("refuses any port but 465 and 587, and anything that is not a host name", async () => {
    const resolve = async () => ["142.250.4.108"];
    expect(await kindOf(smtpCheck({ ...SETTINGS, port: 25 }, { resolve }))).toBe("rejected");
    expect(await kindOf(smtpCheck({ ...SETTINGS, port: 6379 }, { resolve }))).toBe("rejected");
    expect(await kindOf(smtpCheck({ ...SETTINGS, host: "10.0.0.5" }, { resolve }))).toBe("rejected");
  });

  it("nothing in the app passes the tests-only insecure switch", () => {
    const dir = join(__dirname);
    const users = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && f !== "smtp-client.ts")
      .filter((f) => readFileSync(join(dir, f), "utf8").includes("insecureLocal"));
    expect(users).toEqual([]);
  });
});
