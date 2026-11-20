/**
 * While Gmail and Outlook are retired, a person's own mailbox connected by its outgoing server and an app password
 * (SMTP) is the one kind offered: on by default, Gmail never offered, sent from or connected, a tighter daily cap.
 */
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { enabledProviders, MAILBOX_INTEGRATION_RETIRED, RETIRED_SMTP_DAILY_CAP, resolveRetiredConfig, sendingAvailability } from "./config";

const KEYS = { MAILBOX_TOKEN_KEYS: `1:${randomBytes(32).toString("base64")}`, MAILBOX_TOKEN_KEY_CURRENT: "1" };

describe("the retired gate: password mailboxes only", () => {
  it("is what every real build runs", () => expect(MAILBOX_INTEGRATION_RETIRED).toBe(true));

  it("offers SMTP and nothing else, with no Gmail settings at all", () => {
    const r = resolveRetiredConfig({ ...KEYS });
    expect(r.enabled).toBe(true);
    if (!r.enabled) return;
    expect(enabledProviders(r.config)).toEqual(["smtp"]);
    expect(r.config.replySync).toBe(false);
    expect(sendingAvailability(r.config, {}, "smtp")).toEqual({ ok: true, cap: RETIRED_SMTP_DAILY_CAP });
    expect(sendingAvailability(r.config, {}, "gmail")).toEqual({ ok: false, reason: "sending_disabled" });
    expect(sendingAvailability(r.config, {}, "microsoft")).toEqual({ ok: false, reason: "sending_disabled" });
  });

  it("ignores every Gmail and Outlook setting, even when they are switched on", () => {
    const r = resolveRetiredConfig({ ...KEYS, GMAIL_INTEGRATION_ENABLED: "true", GMAIL_SENDING_ENABLED: "true", GMAIL_REPLY_SYNC_ENABLED: "true", MICROSOFT_OAUTH_CLIENT_ID: "x" });
    expect(r.enabled && enabledProviders(r.config)).toEqual(["smtp"]);
    expect(r.enabled && r.config.replySync).toBe(false);
  });

  it("keeps a personal mailbox under 30 a day unless the server sets its own cap", () => {
    expect(RETIRED_SMTP_DAILY_CAP).toBe(30);
    const own = resolveRetiredConfig({ ...KEYS, MAIL_SEND_DAILY_CAP: "20" });
    expect(own.enabled && own.config.sendDailyCap).toBe(20);
    const bad = resolveRetiredConfig({ ...KEYS, MAIL_SEND_DAILY_CAP: "lots" });
    expect(bad.enabled && sendingAvailability(bad.config, {}, "smtp")).toEqual({ ok: false, reason: "cap_invalid" });
  });

  it("switches off with MAIL_SMTP_ENABLED=false, and stays off without the keys that seal the password", () => {
    expect(resolveRetiredConfig({ ...KEYS, MAIL_SMTP_ENABLED: "false" })).toEqual({ enabled: false, reason: "disabled" });
    expect(resolveRetiredConfig({ ...KEYS, MAIL_SMTP_ENABLED: "maybe" })).toMatchObject({ enabled: false, reason: "misconfigured" });
    expect(resolveRetiredConfig({})).toMatchObject({ enabled: false, reason: "misconfigured" });
  });
});
