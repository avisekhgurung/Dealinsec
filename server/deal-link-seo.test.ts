import { describe, expect, it, vi } from "vitest";
vi.mock("@shared/flags", async (orig) => ({ ...(await orig() as object), CLIENT_FINDER_HIDDEN: true }));
import { withDealLinkHome, dealLinkSeoBody } from "./deal-link-seo";
import { llmsTxt } from "./llms";
import { DEAL_LINK_DESCRIPTION, DEAL_LINK_FAQ, DEAL_LINK_H1, DEAL_LINK_TITLE } from "@shared/deal-link-copy";

const SHELL = `<html><head><title>Old</title>
<meta name="description" content="old" />
<meta property="og:title" content="old" />
<meta property="og:description" content="old" />
<meta name="twitter:title" content="old" />
<meta name="twitter:description" content="old" />
<link rel="canonical" href="https://www.dealinsec.com/" />
</head><body><div id="root"></div></body></html>`;

describe("the one-link homepage, as search and answer engines read it", () => {
  const html = withDealLinkHome(SHELL);

  it("carries the new title, description, h1 and FAQ data", () => {
    expect(html).toContain(`<title>${DEAL_LINK_TITLE.replace(/&/g, "&amp;")}</title>`);
    expect(html).toContain(`content="${DEAL_LINK_DESCRIPTION.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`);
    expect(html).toContain(`<h1>${DEAL_LINK_H1}</h1>`);
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('<meta property="og:url" content="https://www.dealinsec.com/" />');
    for (const f of DEAL_LINK_FAQ) expect(html).toContain(f.q.replace(/"/g, "&quot;"));
  });

  it("never promises what the product doesn't do", () => {
    const text = dealLinkSeoBody() + llmsTxt("https://www.dealinsec.com");
    expect(text).not.toMatch(/legally binding|court[- ]proof|tamper[- ]proof|guarantee/i);
    expect(text).toMatch(/not Aadhaar eSign/);
    expect(text).not.toMatch(/Client Radar finds|researched leads every/);
  });

  it("is plain and short: the title fits a search result, the description a snippet", () => {
    expect(DEAL_LINK_TITLE.length).toBeLessThanOrEqual(90);
    expect(DEAL_LINK_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });
});

describe("llms.txt while the one-link deal is the product", () => {
  const txt = llmsTxt("https://www.dealinsec.com");
  it("describes the one link and the money rule", () => {
    expect(txt.startsWith("# DealInSec")).toBe(true);
    expect(txt).toContain(DEAL_LINK_DESCRIPTION);
    expect(txt).toMatch(/never collects, holds or processes client payments/);
  });
  it("says plainly that client finding and its plans are no longer offered", () => {
    expect(txt).toMatch(/no longer offered/);
    expect(txt).toMatch(/Not true: DealInSec finds clients/);
  });
  it("lists no client-finding page", () => {
    for (const p of ["/find-local-clients", "/ai-coworkers", "/for-web-developers", "/#pricing"]) expect(txt).not.toContain(`(https://www.dealinsec.com${p})`);
  });
});
