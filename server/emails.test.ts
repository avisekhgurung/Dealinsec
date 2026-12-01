/**
 * Sending account emails: a send counts only when the email service accepted it. The service's library never throws,
 * so each way it can say no is pinned here, together with what the log may and may not carry.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));

import { isMutedAddress, resetEmailClientForTests, sendEmail, sendProblem, welcomeEmail } from "./emails";

const MAIL = { to: "Priya.Sharma@Example-Client.in", subject: "Reset your password, Priya", html: "<p>secret link</p>" };
let lines: string[] = [];
let log: ReturnType<typeof vi.spyOn>;
const KEY = process.env.RESEND_API_KEY;

beforeEach(() => {
  lines = [];
  log = vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  vi.spyOn(console, "warn").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  send.mockReset();
  process.env.RESEND_API_KEY = "local-test-key-not-real";
  resetEmailClientForTests();
});
afterEach(() => { vi.restoreAllMocks(); if (KEY === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = KEY; });

describe("what the email service answered", () => {
  it("an id back and no error is a send", () => {
    expect(sendProblem({ data: { id: "abc" }, error: null, headers: {} })).toBeNull();
  });

  it("a refusal carries the service's reason code and status", () => {
    expect(sendProblem({ data: null, error: { name: "invalid_api_key", statusCode: 403, message: "API key is invalid" } })).toEqual({ reason: "invalid_api_key", status: 403 });
    expect(sendProblem({ data: null, error: { name: "rate_limit_exceeded", statusCode: 429, message: "Too many requests" } })).toEqual({ reason: "rate_limit_exceeded", status: 429 });
    // No connection at all: the library still answers with a value, and no status.
    expect(sendProblem({ data: null, error: { name: "application_error", statusCode: null, message: "Unable to fetch data." }, headers: null })).toEqual({ reason: "application_error", status: null });
  });

  it("a reason that isn't a short code is never repeated, and an empty answer is not a send", () => {
    expect(sendProblem({ data: null, error: { name: "You can only send to owner@example.com", statusCode: 403 } })).toEqual({ reason: "unknown_error", status: 403 });
    expect(sendProblem({ data: null, error: "nope" })).toEqual({ reason: "unknown_error", status: null });
    expect(sendProblem({ data: null, error: null })).toEqual({ reason: "no_answer", status: null });
    expect(sendProblem(undefined)).toEqual({ reason: "no_answer", status: null });
  });
});

describe("sending an email", () => {
  it("answers true when the service accepted it, and writes nothing to the log", async () => {
    send.mockResolvedValue({ data: { id: "abc" }, error: null });
    expect(await sendEmail(MAIL)).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ to: MAIL.to, subject: MAIL.subject, html: MAIL.html });
    expect(lines).toEqual([]);
  });

  it("answers false when the service refused it, though nothing was thrown", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", statusCode: 403, message: "The example-client.in domain is not verified. Sent to Priya.Sharma@Example-Client.in" } });
    expect(await sendEmail(MAIL)).toBe(false);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toEqual({ kind: "email_send_failed", reason: "validation_error", status: 403, toDomain: "example-client.in" });
  });

  it("answers false when the library throws, and never throws itself", async () => {
    send.mockRejectedValue(new Error("socket hang up while sending to Priya.Sharma@Example-Client.in"));
    expect(await sendEmail(MAIL)).toBe(false);
    expect(JSON.parse(lines[0])).toEqual({ kind: "email_send_failed", reason: "threw", status: null, toDomain: "example-client.in" });
  });

  it("the log never carries the person's address, the subject, the text or the service's message", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", statusCode: 422, message: "Invalid `to` field: Priya.Sharma@Example-Client.in" } });
    await sendEmail(MAIL);
    send.mockRejectedValue(new Error("Priya.Sharma@Example-Client.in"));
    await sendEmail(MAIL);
    const all = lines.join("\n");
    for (const secret of ["Priya", "priya", "Reset your password", "secret link", "Invalid", "local-test-key"]) expect(all).not.toContain(secret);
  });

  it("without a key nothing is attempted, and the log says so without naming anyone", async () => {
    delete process.env.RESEND_API_KEY;
    expect(await sendEmail(MAIL)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(JSON.parse(lines[0])).toEqual({ kind: "email_skipped", reason: "no_key", status: null, toDomain: "example-client.in" });
  });

  it("with no address there is nothing to send and nothing to log", async () => {
    expect(await sendEmail({ ...MAIL, to: "" })).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(lines).toEqual([]);
  });
});

describe("a muted test account (EMAIL_MUTED_TO)", () => {
  const MUTED = process.env.EMAIL_MUTED_TO;
  afterEach(() => { if (MUTED === undefined) delete process.env.EMAIL_MUTED_TO; else process.env.EMAIL_MUTED_TO = MUTED; });

  it("matches the listed addresses only, ignoring case and spaces; an empty setting mutes nobody", () => {
    const env = { EMAIL_MUTED_TO: " tester@example.test , other@example.test" };
    expect(isMutedAddress("Tester@Example.TEST", env)).toBe(true);
    expect(isMutedAddress("other@example.test ", env)).toBe(true);
    expect(isMutedAddress("client@example.test", env)).toBe(false);
    expect(isMutedAddress("tester@example.test", {})).toBe(false);
    expect(isMutedAddress("tester@example.test", { EMAIL_MUTED_TO: " , " })).toBe(false);
  });

  it("deal emails to a muted address are skipped, and the log names no one", async () => {
    process.env.EMAIL_MUTED_TO = "priya.sharma@example-client.in";
    send.mockResolvedValue({ data: { id: "abc" }, error: null });
    expect(await sendEmail(MAIL)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(JSON.parse(lines[0])).toEqual({ kind: "email_skipped", reason: "muted", status: null, toDomain: "example-client.in" });
  });

  it("an essential email (password reset) still goes to a muted address", async () => {
    process.env.EMAIL_MUTED_TO = "priya.sharma@example-client.in";
    send.mockResolvedValue({ data: { id: "abc" }, error: null });
    expect(await sendEmail({ ...MAIL, essential: true })).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("everyone else still gets their email", async () => {
    process.env.EMAIL_MUTED_TO = "someone.else@example.test";
    send.mockResolvedValue({ data: { id: "abc" }, error: null });
    expect(await sendEmail(MAIL)).toBe(true);
  });
});

describe("advanceClaimedEmail: the client's transaction ID", () => {
  it("shows the UPI transaction ID when the client gave one, and says when it was added later", async () => {
    const { advanceClaimedEmail } = await import("./emails");
    const base = { clientName: "Ravi", dealTitle: "Logo", advanceLabel: "₹5,000", dealId: 1 };
    expect(advanceClaimedEmail(base).html).not.toContain("transaction ID");
    const withRef = advanceClaimedEmail({ ...base, ref: "412356789012" });
    expect(withRef.html).toContain("UPI transaction ID (UTR): <strong>412356789012</strong>");
    expect(withRef.subject).toBe("Ravi says they've paid the advance");
    expect(advanceClaimedEmail({ ...base, ref: "412356789012", addingRef: true }).subject).toBe("Ravi added the UPI transaction ID for the advance");
  });
});

describe("emails built from what the client typed are escaped (27 Nov 2026 audit)", () => {
  const evil = `<a href="https://evil.example">Confirm payment</a>`;
  it("a signer 'name' with a link in it is shown as text, never as a link", async () => {
    const { agreementSignedByClientEmail } = await import("./emails");
    const { html } = agreementSignedByClientEmail({ clientName: "Mehta Bakery", contractName: "Logo for Mehta Bakery", amountMinor: 1_000_000, contractId: 7, signerName: evil });
    expect(html).not.toContain("https://evil.example\">");
    expect(html).not.toMatch(/<a href="https:\/\/evil/);
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;Confirm payment&lt;/a&gt;");
  });
  it("the quote-accepted email escapes the client and project too", async () => {
    const { quoteAcceptedEmail } = await import("./emails");
    const { html } = quoteAcceptedEmail({ clientName: evil, dealTitle: "<b>x</b>", amountMinor: 100, dealId: 1, oneLink: true });
    expect(html).not.toMatch(/<a href="https:\/\/evil/);
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("clientInvoiceEmail: paid, full payment and balance", () => {
  const base = { clientName: "Ravi", issuerName: "Rahul Sharma", dealTitle: "Logo for Mehta Bakery", invoiceNumber: "INV-2627-0002", amountLabel: "₹6,000", url: "https://www.dealinsec.com/d/x/invoice/INV-2627-0002" };
  it("says advance, payment or balance to match the invoice", async () => {
    const { clientInvoiceEmail } = await import("./emails");
    expect(clientInvoiceEmail(base).subject).toBe("Invoice INV-2627-0002 from Rahul Sharma: advance received");
    expect(clientInvoiceEmail({ ...base, kind: "full" }).subject).toBe("Invoice INV-2627-0002 from Rahul Sharma: payment received");
    const bal = clientInvoiceEmail({ ...base, kind: "final", dueDate: "2026-12-04" });
    expect(bal.subject).toBe("Invoice INV-2627-0002 from Rahul Sharma: balance for Logo for Mehta Bakery");
    expect(bal.html).toContain("due by <strong>4 December 2026</strong>");
    // The message itself never calls the balance an advance (the shared footer line, "Quote. Sign. Get the advance.", is not the message).
    expect(bal.html.split("<!-- Footer -->")[0]).not.toContain("advance");
  });
});

describe("the line at the foot of every email", () => {
  it("says what the product does now", () => {
    const { html } = welcomeEmail({ firstName: "Priya" });
    expect(html).toContain("Quote. Sign. Get the advance.");
      expect(html).not.toMatch(/Find clients|Client Radar/);
  });
});
