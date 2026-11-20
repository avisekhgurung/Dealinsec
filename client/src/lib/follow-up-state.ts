/**
 * Follow-ups on the message page while outreach is a hand-over (shared/flags.ts OUTREACH_SUITE_HIDDEN).
 *
 * The sequence itself is the server's (server/sales/message-store.ts completeAfterSend, server/sales/followups.ts):
 * an email sent from the person's connected address plans follow-up 1 three business days later, follow-up 1 sent
 * plans follow-up 2 five business days after it, and that is the end. When one falls due, the server writes a short
 * DRAFT; nothing is ever sent by itself. A recorded reply, opt-out or bounce stops the rest.
 *
 * SMTP can't read the inbox, so DealInSec never knows they replied unless the person says so. That is why every
 * state below offers "They replied": it is the only thing that stops a follow-up going to someone who already answered.
 *
 * Pure: what the follow-up block says and offers, from the email messages and the server's follow-up view.
 */
import { DEFAULT_FOLLOWUP_GAPS } from "@shared/followup-policy";
import type { FollowUpView } from "@shared/campaign";

/** Follow-ups after the first email, at most (the server's default sequence: 3 then 5 business days). */
export const FOLLOW_UP_COUNT = DEFAULT_FOLLOWUP_GAPS.length;

export interface FollowUpEmail { id: number; status: string; sentAt: string | null; repliedAt: string | null }

export type FollowUpState =
  /** A follow-up draft is waiting: send it, say they replied, or skip it (which ends the follow-ups). */
  | { kind: "ready"; step: number; of: number; lastSentAt: string | null; lastSentId: number }
  /** Sent; the next follow-up will be written on `dueAt` unless they reply first. */
  | { kind: "planned"; step: number; of: number; dueAt: string | null; lastSentAt: string | null; lastSentId: number }
  /** They replied: no more follow-ups. */
  | { kind: "replied"; repliedAt: string; lastSentId: number }
  /** Sent and nothing more is planned: every follow-up went out, or the person stopped them. */
  | { kind: "over"; allSent: boolean; lastSentId: number };

const time = (s: string | null) => (s ? new Date(s).getTime() : 0);

/**
 * `current` is the message on screen (the unsent one, or else the latest sent one); `emails` every email message of
 * the lead; `followUp` what the server says comes next. Null when there is nothing about follow-ups to show: no email
 * has been sent yet, so the first message is still being written.
 */
export function followUpState(current: FollowUpEmail | null, emails: FollowUpEmail[], followUp: FollowUpView | null | undefined): FollowUpState | null {
  const sent = emails.filter((m) => m.status === "sent").sort((a, b) => time(a.sentAt) - time(b.sentAt) || a.id - b.id);
  if (!sent.length) return null;
  const last = sent[sent.length - 1];
  const replied = sent.map((m) => m.repliedAt).filter((x): x is string => !!x).sort((a, b) => time(b) - time(a))[0];
  if (replied) return { kind: "replied", repliedAt: replied, lastSentId: last.id };
  const step = Math.min(sent.length, FOLLOW_UP_COUNT); // the first email, then follow-up 1, then 2
  const unsent = !!current && ["draft", "approved", "sending", "uncertain", "failed"].includes(current.status);
  if (unsent && followUp && (followUp.state === "to_review" || followUp.state === "approved")) {
    return { kind: "ready", step, of: FOLLOW_UP_COUNT, lastSentAt: last.sentAt, lastSentId: last.id };
  }
  if (unsent) return null; // a message of their own being written after a send: nothing to say about follow-ups here
  if (followUp && (followUp.state === "due_later" || followUp.state === "on_hold")) {
    return { kind: "planned", step: Math.min(sent.length, FOLLOW_UP_COUNT), of: FOLLOW_UP_COUNT, dueAt: followUp.dueAt, lastSentAt: last.sentAt, lastSentId: last.id };
  }
  return { kind: "over", allSent: sent.length > FOLLOW_UP_COUNT, lastSentId: last.id };
}

/** "3 days" since a send, for the follow-up line; "today" and "1 day" read as people say them. */
export function daysSince(iso: string | null, now: Date = new Date()): string | null {
  if (!iso) return null;
  const d = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  if (d < 0) return null;
  return d === 0 ? "today" : d === 1 ? "1 day" : `${d} days`;
}

/** The plain words for each state (the block's heading line and note). */
export function followUpCopy(s: FollowUpState, company: string, now: Date = new Date()): { title: string; note: string } {
  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : null);
  if (s.kind === "ready") {
    const ago = daysSince(s.lastSentAt, now);
    return {
      title: `Follow-up ${s.step} of ${s.of} is ready`,
      note: `${ago && ago !== "today" ? `${ago} since your last email` : "Since your last email"}, no reply is recorded from ${company}. A short follow-up is written for you: read it, then send it, or skip it.${s.step >= s.of ? " This is the last one." : ""}`,
    };
  }
  if (s.kind === "planned") {
    const due = fmt(s.dueAt);
    return {
      title: `Follow-up ${s.step} of ${s.of} planned${due ? ` for ${due}` : ""}`,
      note: `If ${company} hasn't replied by then, a short follow-up is written here for you to read and send. Nothing goes out by itself. DealInSec can't see your inbox, so if they reply, press "They replied".`,
    };
  }
  if (s.kind === "replied") return { title: "They replied", note: `No more follow-ups to ${company}. When they write again, paste it here and Mika can draft your answer.` };
  return s.allSent
    ? { title: "All follow-ups sent", note: `That's the last one. No more emails go to ${company} unless you write one.` }
    : { title: "No follow-up planned", note: `No more follow-ups to ${company} are planned.` };
}
