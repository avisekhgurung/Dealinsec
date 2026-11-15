/**
 * Forum threads and Q&A questions state their own date in structured data (Social Intent opens these to check a post,
 * shared/post-check.ts). Read through the production HTML reader. No network.
 */
import { describe, expect, it } from "vitest";
import { readHtml } from "./providers";

const AT = new Date("2026-11-15T10:00:00Z");
const html = (ld: unknown, body = "<main><h1>Looking for a web design agency</h1><p>We need a new site for our store before Diwali, budget ₹60k.</p></main>") =>
  new TextEncoder().encode(`<!doctype html><html lang="en"><head><title>Looking for a web design agency</title><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>${body}</body></html>`);
const published = async (ld: unknown, path = "/t/looking-for-a-web-design-agency/42") => {
  const r = await readHtml(html(ld), new URL(`https://forum.example.org${path}`), AT);
  if (!r.ok) throw new Error("unreadable");
  return r.dates?.published?.date ?? null;
};

describe("forum and Q&A post dates", () => {
  it("a DiscussionForumPosting's datePublished, or its dateCreated", async () => {
    expect(await published({ "@context": "https://schema.org", "@type": "DiscussionForumPosting", headline: "x", datePublished: "2026-11-03T08:00:00Z" })).toBe("2026-11-03");
    expect(await published({ "@context": "https://schema.org", "@type": "DiscussionForumPosting", headline: "x", dateCreated: "2026-11-04T08:00:00Z" })).toBe("2026-11-04");
  });
  it("a QAPage's question, never its answers' dates", async () => {
    expect(await published({ "@context": "https://schema.org", "@type": "QAPage", mainEntity: { "@type": "Question", name: "x", dateCreated: "2026-10-30T08:00:00Z",
      suggestedAnswer: [{ "@type": "Answer", text: "y", dateCreated: "2026-11-10T08:00:00Z" }] } })).toBe("2026-10-30");
  });
  it("a page with no structured date gives none", async () => {
    expect(await published({ "@context": "https://schema.org", "@type": "WebPage", name: "x" })).toBeNull();
  });
});
