/**
 * The three choices on the "connect your email" screens, and the one rule that decides whether a card is live:
 * the server's own list of kinds it offers. Kept apart from the markup so the rule can be tested.
 */
import type { GmailStatusView, MailboxKind } from "@shared/gmail-connect";

export type MailboxChoice = "google" | "outlook" | "other";

export interface Choice {
  key: MailboxChoice;
  name: string;
  detail: string;
  /** The button, once this kind is chosen. */
  action: string;
  /** Said on the card's note when this kind is not offered here, so nobody clicks and wonders. */
  notYet: string;
}

export const CHOICES: readonly Choice[] = [
  { key: "google", name: "Google", detail: "Gmail, Workspace", action: "Continue with Google", notYet: "Connecting Gmail isn't switched on for your workspace yet. Until it is, send by copying the message into Gmail." },
  { key: "outlook", name: "Outlook", detail: "Hotmail, Microsoft 365", action: "Continue with Microsoft", notYet: "Connecting Outlook isn't switched on yet. Until it is, send by copying the message into Outlook." },
  { key: "other", name: "Other email", detail: "Zoho, your own domain", action: "Connect email", notYet: "Connecting other mailboxes isn't switched on yet. Until it is, send by copying the message into your own email app." },
];

/** Which server kinds stand behind each card. "fake" is the local stand-in for Google. */
const KINDS: Record<MailboxChoice, readonly MailboxKind[]> = { google: ["gmail", "fake"], outlook: ["microsoft"], other: ["smtp"] };

/**
 * The server kind a card would connect, or null when that kind is not offered. An answer with no `providers` list is
 * from a server that knows only Gmail: then Google is offered and nothing else is.
 */
export function choiceFor(choice: MailboxChoice, providers: GmailStatusView["providers"]): MailboxKind | null {
  if (!providers) return choice === "google" ? "gmail" : null;
  return providers.find((p) => KINDS[choice].includes(p.id))?.id ?? null;
}

/** The card a connected mailbox belongs to. */
export function choiceOfKind(kind: MailboxKind | null | undefined): MailboxChoice {
  return kind === "microsoft" ? "outlook" : kind === "smtp" ? "other" : "google";
}
