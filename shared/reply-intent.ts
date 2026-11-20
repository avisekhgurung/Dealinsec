/**
 * "Paste their reply": what a client's reply is about, and what recording it does.
 *
 * DealInSec sends through the person's mail server but never reads their inbox, so it only knows about a reply when
 * the person tells it. Pasting the reply's words tells it more than "they replied": what they want next. That is read
 * by FIXED RULES here (no model): a first guess the person always sees and can change before anything is recorded.
 * Only when the person then asks for a drafted answer are the pasted words sent to the model (server/sales/outreach.ts
 * answerReply, server/sales/reply-prompt.ts).
 *
 * The base label comes from the mailbox classifier's own safety rules (server/mail/reply-rules.ts classifyReply: an
 * opt-out phrase anywhere wins over everything else); this file only sharpens what a human reply asks for.
 */

export const REPLY_INTENTS = ["interested", "meeting", "question", "price", "proposal", "wrong_person", "not_now", "not_interested", "opt_out", "out_of_office", "unclear"] as const;
export type ReplyIntent = (typeof REPLY_INTENTS)[number];

export const REPLY_INTENT_LABEL: Record<ReplyIntent, string> = {
  interested: "Interested",
  meeting: "Wants a call or meeting",
  question: "Asked a question",
  price: "Asked the price",
  proposal: "Asked for a proposal",
  wrong_person: "Not the right person",
  not_now: "Not right now",
  not_interested: "Not interested",
  opt_out: "Asked you to stop",
  out_of_office: "Auto-reply (out of office)",
  unclear: "Something else",
};

/** What Mika's answer does for each intent, in the person's words (shown before they ask for it). */
export const REPLY_ANSWER_HINT: Record<ReplyIntent, string | null> = {
  interested: "Thanks them and asks for a short call, with an easy way to say when.",
  meeting: "Confirms the call and asks which day and time suits them.",
  question: "Answers from what you've said you offer, and asks one question back. It never makes up a detail.",
  price: "Doesn't invent a price: asks one question about the scope so you can send a fixed quote.",
  proposal: "Says a short proposal is coming and asks the one thing you need to know to write it.",
  wrong_person: "Thanks them and asks who handles this, so you can write to the right person.",
  not_now: "No pressure: asks if you may check back later.",
  not_interested: "A short thank-you. No pitch.",
  opt_out: null,
  out_of_office: null,
  unclear: "A short, polite reply that asks what would help them most.",
};

/** The note outcomes the lead's timeline already knows (server/outreach-studio/service.ts REPLY_OUTCOMES). */
export type ReplyNoteOutcome = "interested" | "question" | "meeting" | "not_now" | "not_interested" | "other";

export interface IntentEffect {
  /** What is recorded on the sent message: a reply (follow-ups stop, the lead moves to Replied), an opt-out, or nothing. */
  record: "replied" | "opted_out" | "none";
  note: ReplyNoteOutcome | null;
  /** Whether an answer can be drafted for it. */
  answer: boolean;
}

export function intentEffect(i: ReplyIntent): IntentEffect {
  switch (i) {
    case "opt_out": return { record: "opted_out", note: null, answer: false }; // writing again is the costly mistake
    case "out_of_office": return { record: "none", note: null, answer: false }; // an auto-reply is not an answer: follow-ups go on
    case "interested": return { record: "replied", note: "interested", answer: true };
    case "proposal": return { record: "replied", note: "interested", answer: true };
    case "meeting": return { record: "replied", note: "meeting", answer: true };
    case "question": return { record: "replied", note: "question", answer: true };
    case "price": return { record: "replied", note: "question", answer: true };
    case "not_now": return { record: "replied", note: "not_now", answer: true };
    case "not_interested": return { record: "replied", note: "not_interested", answer: true };
    case "wrong_person": return { record: "replied", note: "other", answer: true };
    case "unclear": return { record: "replied", note: "other", answer: true };
  }
}

/** What pressing Record will do, said before it is pressed. */
export function effectSentence(i: ReplyIntent, company: string): string {
  const e = intentEffect(i);
  if (e.record === "opted_out") return `${company} is marked do-not-contact, their address goes on your do-not-contact list, and anything waiting to be sent to them is cancelled. This can't be undone from here.`;
  if (e.record === "none") return `Nothing changes: an auto-reply isn't an answer, so follow-ups to ${company} stay planned.`;
  return `Follow-ups to ${company} stop${i === "meeting" ? " and the lead moves to Meeting" : " and the lead moves to Replied"}.`;
}

export const REPLY_TEXT_MIN = 2;
export const REPLY_TEXT_MAX = 4000;
/** How much of the pasted reply is kept on the lead's timeline as the note. The rest is used once and not stored. */
export const REPLY_NOTE_MAX = 500;

export type BaseReplyLabel = "interested" | "more_info" | "not_interested" | "opt_out" | "out_of_office" | "bounce" | "needs_review";

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\s+/g, " ").trim();
const any = (rs: RegExp[], s: string) => rs.some((r) => r.test(s));

const WRONG_PERSON = [
  /\b(not|n't) the (right|best|correct) (person|contact|one)\b/, /\bwrong (person|contact|department|email)\b/,
  /\bi (don'?t|do not|no longer) (handle|look after|manage|deal with|decide)\b/, /\bno longer (with|at|work)\b/,
  /\b(please |kindly )?(contact|reach out to|speak (to|with)|talk to|write to|email|get in touch with) (our|my|the) [a-z ]{2,30}\b/,
  /\b(forward(ed|ing)?|pass(ed|ing)?) (this|it|your (email|message|note)) (on )?to\b/, /\b(cc|copy|copied|copying|looping in)\b.{0,40}\bwho (handles|looks after|manages)\b/,
];
const NOT_NOW = [
  /\bnot (right now|at (the|this) (moment|time)|just now|currently|until|before)\b/, /\bmaybe (later|next|in|after)\b/, /\b(some|another) (other )?time\b/,
  /\b(check|circle|come|get|touch) (back|base) (with (me|us) |to (me|us) )?(in|after|later|next)\b/, /\b(try|ping|contact|reach out to|write to|email) (me|us) (again )?(in|after|later|next)\b/,
  /\b(revisit|reconnect|look at (this|it)|pick (this|it) up) (again )?(next|in|after|later)\b/, /\bin a (few|couple of) months\b/,
  /\bafter (the )?(holidays|diwali|new year|festive season|financial year|budget|launch)\b/,
  /\b(too )?busy (right now|at the moment|these days|this (week|month))\b/, /\bno (budget|bandwidth|capacity) (right now|at the moment|this (quarter|year))\b/,
];
const HARD_NO = [/\bnot interested\b/, /\bno,? thank(s| you)\b/, /\bwe('ll| will) pass\b/, /\bpass(ing)? on this\b/, /\b(don'?t|do not) need\b/];
const PROPOSAL = [
  /\b(send|share|email|mail|forward)( me| us| over| across| it)?( over| across)? (a |an |the |your |us a |me a )?(short |quick |detailed |formal )?(proposal|quote|quotation|estimate|scope of work|sow)\b/,
  /\b(can|could) (you|i|we) (get|have|see) (a |an |your )?(proposal|quote|quotation|estimate)\b/, /\b(proposal|quotation|quote|estimate) (please|pls)\b/,
];
const PRICE = [
  /\bhow much\b/, /\bwhat('s| is| are| would be)? ?(the |your )?(price|pricing|cost|costs|charges|rates?|fees?)\b/, /\b(price|pricing|cost|charges|rates|fees) (for|of|to)\b/,
  /\bwhat (do|would|will) (you|it|this|that) (charge|cost)\b/, /\b(your|the) (price|pricing|rates|charges|fees|rate card)\b/, /\bwithin (our|my) budget\b/, /\bbudget (is|of|around)\b/,
];
const MEETING = [
  /\b(let'?s|happy to|glad to|would love to|keen to|can we|could we|shall we) (talk|chat|connect|meet|speak|hop on|jump on|get on|discuss|have a call)\b/,
  /\b(book|schedule|set up|arrange|fix) (a |the |up a )?(quick |short )?(call|meeting|time|chat|demo|zoom|google meet)\b/,
  /\b(call|ring|phone) (me|us)\b/, /\bwhen (are|would) you (be )?(free|available)\b/, /\b(free|available) (on|next|this|tomorrow|today|for a call|at)\b/,
  /\bcalendly\b/, /\b(zoom|google meet|teams) (call|link|meeting)?\b/, /\b(my|our) (number|mobile|phone) is\b/,
];

/**
 * The intent of a pasted reply. `base` is the mailbox classifier's label for the same text (the safety rules: opt-out
 * first). Order below: stop, auto-reply, then the most specific thing a person asked for; a plain "no" beats "later",
 * and anything the rules can't read is "unclear" for the person to choose. Pure.
 */
export function classifyIntent(text: string, base: BaseReplyLabel): ReplyIntent {
  if (base === "opt_out") return "opt_out";
  if (base === "out_of_office") return "out_of_office";
  const head = norm(text).slice(0, 800);
  if (!head) return "unclear";
  const hardNo = any(HARD_NO, head);
  if (any(WRONG_PERSON, head)) return "wrong_person";
  if (hardNo) return "not_interested";
  if (any(NOT_NOW, head)) return "not_now";
  if (base === "not_interested") return "not_interested";
  if (any(PROPOSAL, head)) return "proposal";
  if (any(MEETING, head)) return "meeting";
  if (any(PRICE, head)) return "price";
  if (base === "interested") return "interested";
  if (base === "more_info" || /\?/.test(head)) return "question";
  return "unclear";
}
