import { describe, expect, it } from "vitest";
import { checkPost, postCheckOf, readEnough, resolvedMarker, showsPost } from "./post-check";

const title = "Looking for a web developer to rebuild our Shopify store";
const page = (text: string, published: string | null = null, t = "Looking for a web developer to rebuild our Shopify store - Community") =>
  ({ ok: true as const, title: t, text, published });

describe("checking a post found by a web search", () => {
  it("a page that shows the post makes it checked, with the page's own date", () => {
    const r = checkPost({ title, page: page("We need a web developer to rebuild our Shopify store before Diwali. Budget ₹60k.", "2026-11-02") });
    expect(r).toEqual({ evidence: "checked", postedAt: "2026-11-02", drop: null });
  });

  it("a page we couldn't read leaves it as a search preview, never dropped", () => {
    expect(checkPost({ title, page: { ok: false, code: "robots" } })).toEqual({ evidence: "snippet", postedAt: null, drop: null });
  });

  it("a page that doesn't show the post (a home page, another thread) proves nothing", () => {
    expect(checkPost({ title, page: page("Welcome to the community. Latest topics: pricing, themes, apps.", null, "Community home") }).evidence).toBe("snippet");
  });

  it("a login wall is not the post", () => {
    const r = checkPost({ title, page: page("Looking for a web developer to rebuild our Shopify store. Log in to continue reading.") });
    expect(r.evidence).toBe("snippet");
    expect(r.drop).toBeNull();
  });

  it("a removed post is dropped", () => {
    expect(checkPost({ title, page: page("Looking for a web developer to rebuild our Shopify store. This post was removed by the moderators.") }).drop?.why).toBe("removed");
  });

  it("a solved or filled ask is dropped, saying what the post said", () => {
    const r = checkPost({ title: `[Filled] ${title}`, page: page("Looking for a web developer to rebuild our Shopify store. Thanks all!") });
    expect(r.drop?.why).toBe("resolved");
    expect(r.drop?.detail).toContain("[Filled]");
    expect(checkPost({ title, page: page("Looking for a web developer to rebuild our Shopify store. Edit: found someone, thanks!") }).drop?.why).toBe("resolved");
  });

  it("only a full calendar day is taken as the post's date", () => {
    expect(checkPost({ title, page: page("Looking for a web developer to rebuild our Shopify store", "2026-11") }).postedAt).toBeNull();
  });
});

describe("resolved markers", () => {
  it.each([
    ["[Solved] Need SEO help", "[Solved]"], ["Position filled", "Position filled"], ["We've hired someone, thanks", "We've hired someone"],
    ["No longer looking for an agency", "No longer looking"], ["UPDATE: hired", "UPDATE: hired"],
  ])("%s", (text, marker) => expect(resolvedMarker(text)?.toLowerCase()).toBe(marker.toLowerCase()));
  it("an open ask has none", () => {
    expect(resolvedMarker("Can anyone recommend an agency that has solved this for others?")).toBeNull();
    expect(resolvedMarker("We have found that our site is slow — need help")).toBeNull();
  });
});

describe("showsPost", () => {
  it("needs most of the title's longer words on the page", () => {
    expect(showsPost(title, "web developer needed to rebuild a Shopify store, looking now")).toBe(true);
    expect(showsPost(title, "Shopify store")).toBe(false);
    expect(showsPost("Hi", "Hi there")).toBe(false);
  });
});

describe("what a stored post was read from", () => {
  it("uses the stored check, else what the source gives", () => {
    expect(postCheckOf("web", "scan", { budget: null, check: { evidence: "checked", checkedAt: "2026-11-15T00:00:00.000Z" } })).toEqual({ evidence: "checked", checkedAt: "2026-11-15T00:00:00.000Z" });
    expect(postCheckOf("web", "scan", { budget: null })).toEqual({ evidence: "snippet" });
    expect(postCheckOf("hn", "scan", {})).toEqual({ evidence: "full" });
    expect(postCheckOf("linkedin", "manual", null)).toEqual({ evidence: "pasted" });
  });
  it("a search preview is never read enough for high intent", () => {
    expect(readEnough({ evidence: "snippet" })).toBe(false);
    expect(readEnough({ evidence: "checked" })).toBe(true);
    expect(readEnough({ evidence: "full" })).toBe(true);
    expect(readEnough({ evidence: "pasted" })).toBe(true);
  });
});
