import { describe, expect, it } from "vitest";
import { clientLink, linkPreviewText, plausibleToken, withLinkPreview } from "./link-preview";

const SHELL = `<!doctype html><html><head>
    <meta name="description" content="Send your client one link. Free for Indian freelancers." />
    <meta property="og:title" content="DealInSec: Get advance before you start work" />
    <meta property="og:description" content="Send your client one link. Free for Indian freelancers." />
    <meta property="og:image" content="https://www.dealinsec.com/brand/og-default.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="DealInSec: quote, sign and advance in one link, for Indian freelancers." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="https://www.dealinsec.com/brand/og-default.jpg" />
    <meta name="twitter:title" content="DealInSec: Get advance before you start work" />
    <meta name="twitter:description" content="Send your client one link. Free for Indian freelancers." />
    <link rel="canonical" href="https://www.dealinsec.com/" />
    <title>DealInSec: Get advance before you start work | Quote, sign and pay in one link</title>
  </head><body><div id="root"></div></body></html>`;

describe("a client link's preview", () => {
  it("knows the three client links and nothing else", () => {
    expect(clientLink("/d/abc_DEF-123")).toEqual({ kind: "quote", token: "abc_DEF-123" });
    expect(clientLink("/q/xyz")).toEqual({ kind: "quote", token: "xyz" });
    expect(clientLink("/s/xyz")).toEqual({ kind: "agreement", token: "xyz" });
    expect(clientLink("/d/abc/invoice/INV-2026-0001")).toEqual({ kind: "invoice", token: "abc" });
    for (const u of ["/", "/dashboard", "/d", "/d/", "/d/a/b", "/s/a/invoice/1", "/deals/12", "/s/a b", "/sample/x"]) expect(clientLink(u), u).toBeNull();
    expect(plausibleToken("x".repeat(32))).toBe(true);
    expect(plausibleToken("abc")).toBe(false);
  });

  it("names who the link is from and what it is for, never a price", () => {
    expect(linkPreviewText("quote", { issuerName: "Asha Rao", title: "Wedding shoot" }))
      .toEqual({ title: "Quote from Asha Rao: Wedding shoot", description: "Open to see the quote, sign and pay. No app or login needed." });
    expect(linkPreviewText("quote", { issuerName: "Asha Rao", title: "" }).title).toBe("Quote from Asha Rao");
    expect(linkPreviewText("agreement", { issuerName: "Asha Rao", title: "Service agreement" }).title).toBe("Agreement from Asha Rao");
    expect(linkPreviewText("invoice", { issuerName: "Asha Rao", title: "Logo design" }).title).toBe("Invoice from Asha Rao");
    expect(linkPreviewText("invoice", null).title).toBe("An invoice for you");
  });

  it("an unknown or revoked link gets the generic wording", () => {
    expect(linkPreviewText("quote", null).title).toBe("A quote for you");
    expect(linkPreviewText("agreement", null).title).toBe("An agreement for you");
    expect(linkPreviewText("quote", { issuerName: "   " }).title).toBe("A quote for you");
  });

  it("replaces the homepage advert, the advert picture and the canonical; says noindex", () => {
    const html = withLinkPreview(SHELL, linkPreviewText("quote", { issuerName: "Asha Rao", title: "Logo design" }));
    expect(html).not.toMatch(/Free for Indian freelancers|Get advance before you start work|og-default\.jpg|rel="canonical"|og:image:width|summary_large_image/);
    expect(html).toContain("<title>Quote from Asha Rao: Logo design</title>");
    expect(html).toContain('<meta property="og:title" content="Quote from Asha Rao: Logo design" />');
    expect(html).toContain('<meta name="twitter:description" content="Open to see the quote, sign and pay. No app or login needed." />');
    expect(html).toContain('<meta property="og:image" content="https://www.dealinsec.com/brand/dealinsec-lockup@2x.png" />');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  });

  it("escapes what a person typed, and a '$&' stays literal", () => {
    const html = withLinkPreview(SHELL, linkPreviewText("quote", { issuerName: `<script>alert(1)</script> "Studio" & Co`, title: "Price $& $1 plan" }));
    expect(html).not.toContain("<script>alert(1)");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &quot;Studio&quot; &amp; Co");
    expect(html).toContain("Price $&amp; $1 plan");
  });

  it("keeps a long name to one short line", () => {
    const t = linkPreviewText("quote", { issuerName: "A".repeat(200), title: "B\n\n".repeat(50) }).title;
    expect(t.length).toBeLessThan(140);
    expect(t).not.toContain("\n");
  });
});
