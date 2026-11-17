/** Your connected Gmail: status, connect (leaves for Google), check, disconnect. */
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { GmailStatusView, MailboxKind, ResolveDecision, SendOutcome, SendView, VerifyResult } from "@shared/gmail-connect";

export const GMAIL_URL = "/api/integrations/gmail";

export const useGmailStatus = () => useQuery<GmailStatusView>({ queryKey: [GMAIL_URL], retry: false });

const put = (s: GmailStatusView) => queryClient.setQueryData([GMAIL_URL], s);

/**
 * Asks the server for the provider's consent URL (bound to this session), then goes there. With no kind it is Gmail's,
 * as it always was; "microsoft" is Outlook's.
 */
export const useConnectGmail = () => useMutation({
  mutationFn: async (opts?: Extract<MailboxKind, "microsoft"> | { kind?: Extract<MailboxKind, "microsoft">; from?: "onboarding" } | void) => {
    const o = typeof opts === "string" ? { kind: opts } : opts ?? {};
    const r: { url: string } = await (await apiRequest("POST", `${GMAIL_URL}/connect`, { ...(o.kind ? { provider: o.kind } : {}), ...(o.from ? { from: o.from } : {}) })).json();
    window.location.assign(r.url);
  },
});

/* ── any other mailbox: its own outgoing server and a password ─────────────────────── */

export const SMTP_URL = "/api/integrations/mail/smtp";
export interface SmtpForm { email: string; host: string; port: number; username: string; password: string }
export interface SmtpSuggestion { host: string | null; port: 465 | 587 | null; provider: string | null; note: string | null; useOutlook: boolean }

/** Connects it. The server signs in to the mail server first, so a success here is a mailbox that really works. */
export const useConnectSmtp = () => useMutation({
  mutationFn: async (form: SmtpForm) => (await apiRequest("POST", SMTP_URL, form)).json() as Promise<{ status: GmailStatusView; reconnected: boolean }>,
  onSuccess: (r) => put(r.status),
});

/** "Which mail server does this address use?" A guess that fills the form in; never required, never an error. */
export async function suggestSmtp(email: string): Promise<SmtpSuggestion | null> {
  // In the body, never the URL: an address in a query string ends up in logs.
  try { return await (await apiRequest("POST", `${SMTP_URL}/suggest`, { email })).json(); } catch { return null; }
}
export const useVerifyGmail = () => useMutation({
  mutationFn: async () => (await apiRequest("POST", `${GMAIL_URL}/verify`, {})).json() as Promise<{ result: VerifyResult; status: GmailStatusView }>,
  onSuccess: (r) => put(r.status),
});
export const useDisconnectGmail = () => useMutation({
  mutationFn: async () => (await apiRequest("POST", `${GMAIL_URL}/disconnect`, {})).json() as Promise<{ disconnected: number; revoked: boolean | null; status: GmailStatusView }>,
  onSuccess: (r) => put(r.status),
});

/** Reply sync: check the connected mailbox for replies now. */
export const useSyncGmail = () => useMutation({
  mutationFn: async () => (await apiRequest("POST", `${GMAIL_URL}/sync`, {})).json() as Promise<{ outcome: string; stored: number; status: GmailStatusView }>,
  onSuccess: (r) => put(r.status),
});

/* ── sending an approved message from the connected mailbox ─────────────────────────── */

export const sendStateUrl = (messageId: number) => `${GMAIL_URL}/messages/${messageId}/send`;
type SendState = { send: SendView | null };
/** A message's send state. Polled while it is in flight, so an expired lease shows up as "uncertain" on its own. */
export const useSendState = (messageId: number | null, opts: { enabled: boolean; poll: boolean }) =>
  useQuery<SendState>({ queryKey: [sendStateUrl(messageId ?? 0)], enabled: opts.enabled && !!messageId, retry: false, refetchInterval: opts.poll ? 5_000 : false });

const putSend = (messageId: number, send: SendView | null) => queryClient.setQueryData([sendStateUrl(messageId)], { send });
export const useSendFromGmail = () => useMutation({
  mutationFn: async (v: { messageId: number; bodyHash: string }) =>
    (await apiRequest("POST", sendStateUrl(v.messageId), { bodyHash: v.bodyHash })).json() as Promise<{ outcome: SendOutcome; send: SendView; reconnect: boolean }>,
  onSuccess: (r, v) => putSend(v.messageId, r.send),
});
export const useResolveSend = () => useMutation({
  mutationFn: async (v: { messageId: number; decision: ResolveDecision }) =>
    (await apiRequest("POST", `${GMAIL_URL}/messages/${v.messageId}/resolve`, { decision: v.decision })).json() as Promise<{ send: SendView; messageStatus: string }>,
  onSuccess: (r, v) => putSend(v.messageId, r.send),
});
