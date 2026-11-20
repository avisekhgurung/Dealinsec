/**
 * Where a message could go, from what is known about the lead: the WhatsApp number in particular, and the words that
 * say where it came from. A lead saved from Google Maps has only the number the person typed.
 */
import { describe, expect, it } from "vitest";
import { suggestedDestinations, type LeadIntelligence } from "./studio";

const contact = (over: Partial<LeadIntelligence["contact"]>): LeadIntelligence["contact"] =>
  ({ name: null, role: null, email: null, emailSource: null, phone: null, contactForm: null, ...over });

describe("the WhatsApp number offered on the message page", () => {
  it("a number the person typed is offered, and said to be theirs", () => {
    const d = suggestedDestinations(contact({ phone: "+918812877126", phoneSource: "you" }));
    expect(d.whatsapp).toEqual({ to: "+918812877126", from: "the number you typed. Check it's on WhatsApp" });
  });
  it("a number research read on their website says so", () => {
    expect(suggestedDestinations(contact({ phone: "+918812877126", phoneSource: "website" })).whatsapp!.from).toMatch(/on their website/);
    expect(suggestedDestinations(contact({ phone: "+918812877126" })).whatsapp!.from).toMatch(/on their website/); // an older server says nothing: as before
  });
  it("no number, no suggestion: nothing is guessed", () => {
    expect(suggestedDestinations(contact({ listingUrl: "https://www.google.com/maps/place/?q=place_id:abc" })).whatsapp).toBeUndefined();
    expect(suggestedDestinations(undefined)).toEqual({});
  });
});
