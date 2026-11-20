/** "Paste their reply": the fixed rules that read a reply, and what recording each intent does. */
import { describe, expect, it } from "vitest";
import { REPLY_ANSWER_HINT, REPLY_INTENTS, REPLY_INTENT_LABEL, classifyIntent, effectSentence, intentEffect, type BaseReplyLabel } from "./reply-intent";
import { classifyReply } from "../server/mail/reply-rules";

/** The same two steps the server runs: the mailbox safety rules, then the sharper intent. */
const read = (text: string) => classifyIntent(text, classifyReply({ kind: "reply", subject: null, text }) as BaseReplyLabel);

describe("reading a pasted reply", () => {
  it("an opt-out wins over everything, friendly words included", () => {
    expect(read("Sounds great, but please remove me from your list.")).toBe("opt_out");
    expect(read("Do not contact us again.")).toBe("opt_out");
  });
  it("an auto-reply is not an answer", () => {
    expect(read("I am out of the office until Monday with limited access to email.")).toBe("out_of_office");
  });
  it("reads what a person asks for next", () => {
    expect(read("Yes, we're interested. Tell me more about how you work.")).toBe("interested");
    expect(read("Sounds good, let's talk. Are you free on Thursday?")).toBe("meeting");
    expect(read("Can we schedule a call next week?")).toBe("meeting");
    expect(read("Thanks. How much would this cost for a 5 page site?")).toBe("price");
    expect(read("What are your charges?")).toBe("price");
    expect(read("Please send me a proposal with timelines.")).toBe("proposal");
    expect(read("Can you share a quote?")).toBe("proposal");
    expect(read("Which platform do you build on?")).toBe("question");
  });
  it("tells the wrong person, later, and no apart", () => {
    expect(read("I'm not the right person for this. Please contact our marketing head.")).toBe("wrong_person");
    expect(read("I don't handle the website, I have forwarded this to Rahul.")).toBe("wrong_person");
    expect(read("We are busy right now, maybe next quarter.")).toBe("not_now");
    expect(read("Please check back after Diwali.")).toBe("not_now");
    expect(read("Let's revisit next quarter.")).toBe("not_now");
    // "next week" alone is a time for a call, not a brush-off
    expect(read("Happy to chat, I am available next week.")).toBe("meeting");
    expect(read("Not interested, thanks.")).toBe("not_interested");
    expect(read("No thanks, we already have an agency.")).toBe("not_interested");
    // a plain no is a no even when it mentions timing
    expect(read("Not interested right now or later, no thank you.")).toBe("not_interested");
  });
  it("leaves what it can't read to the person", () => {
    expect(read("ok")).toBe("unclear");
    expect(read("Theek hai, dekhte hain.")).toBe("unclear");
    expect(read("   ")).toBe("unclear");
  });
});

describe("what recording does", () => {
  it("every intent has a label, and an answer hint exactly when an answer can be drafted", () => {
    for (const i of REPLY_INTENTS) {
      expect(REPLY_INTENT_LABEL[i]).toBeTruthy();
      expect(!!REPLY_ANSWER_HINT[i]).toBe(intentEffect(i).answer);
    }
  });
  it("an opt-out is never answered, an auto-reply changes nothing, everything else stops the follow-ups", () => {
    expect(intentEffect("opt_out")).toEqual({ record: "opted_out", note: null, answer: false });
    expect(intentEffect("out_of_office")).toEqual({ record: "none", note: null, answer: false });
    for (const i of REPLY_INTENTS.filter((x) => x !== "opt_out" && x !== "out_of_office")) expect(intentEffect(i)).toMatchObject({ record: "replied", answer: true });
    expect(intentEffect("meeting").note).toBe("meeting");
    expect(intentEffect("price").note).toBe("question");
  });
  it("says what will happen before it is pressed", () => {
    expect(effectSentence("interested", "ABC Dental")).toBe("Follow-ups to ABC Dental stop and the lead moves to Replied.");
    expect(effectSentence("meeting", "ABC Dental")).toMatch(/moves to Meeting/);
    expect(effectSentence("opt_out", "ABC Dental")).toMatch(/do-not-contact/);
    expect(effectSentence("out_of_office", "ABC Dental")).toMatch(/Nothing changes/);
  });
  it("the price answer never promises a price, and no hint promises a result", () => {
    expect(REPLY_ANSWER_HINT.price).toMatch(/Doesn't invent a price/);
    for (const h of Object.values(REPLY_ANSWER_HINT)) if (h) expect(h).not.toMatch(/guarantee|will (book|close|win)/i);
  });
});
