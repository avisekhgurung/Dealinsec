/**
 * The link preview (WhatsApp, iMessage, Slack, email) for a client's private link: /d/<token> (the one-link deal and
 * its quotation), /d/<token>/invoice/<number> (an invoice on it), /q/<token> (older quotation links) and /s/<token>
 * (signing an agreement).
 *
 * Why: these addresses are served the app's shell, whose head is the homepage advert, so a freelancer pasting their
 * client's link into WhatsApp showed the client our marketing ("Free for Indian freelancers"). The client should see
 * who the link is from and what it is for, and nothing else: no price (links get forwarded), no client name.
 *
 * Pure: the token lookup is passed in (server/index.ts reads the frozen share snapshot through storage), so this file
 * never touches the database. Every value from a snapshot is typed by a person, so it is escaped, and it is put into
 * the page with replacer functions so a "$&" in a deal title stays literal text.
 */

export type ClientLinkKind = "quote" | "invoice" | "agreement";

/** What a preview may show, read from the link's share snapshot. Null when the link is unknown or switched off. */
export interface LinkPreviewFacts { issuerName?: string | null; title?: string | null }
export type LinkPreviewLookup = (kind: ClientLinkKind, token: string) => Promise<LinkPreviewFacts | null>;

const CLIENT_LINK = /^\/(d|q|s)\/([A-Za-z0-9_-]{1,64})(\/invoice\/[^/]+)?$/;

/** The kind of client link an address is, with its token; null for every other address. */
export function clientLink(url: string): { kind: ClientLinkKind; token: string } | null {
  const m = url.match(CLIENT_LINK);
  if (!m || (m[3] && m[1] !== "d")) return null;
  return { kind: m[1] === "s" ? "agreement" : m[3] ? "invoice" : "quote", token: m[2] };
}

/** A real token is the length the server makes them (24 random bytes, base64url); anything else is never looked up. */
export const plausibleToken = (token: string) => token.length >= 30 && token.length <= 40;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** One line, trimmed, and short enough for a preview card. */
const clean = (s: string | null | undefined, max = 60): string => {
  const one = String(s ?? "").replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
};

/** The title and description a preview shows. Unknown or switched-off links get the generic wording. */
export function linkPreviewText(kind: ClientLinkKind, facts: LinkPreviewFacts | null): { title: string; description: string } {
  const issuer = clean(facts?.issuerName);
  const what = clean(facts?.title);
  if (kind === "invoice") {
    return {
      title: issuer ? `Invoice from ${issuer}` : "An invoice for you",
      description: "Open to see and download the invoice. No app or login needed.",
    };
  }
  if (kind === "agreement") {
    return {
      title: issuer ? `Agreement from ${issuer}` : "An agreement for you",
      description: "Open to read and sign the agreement. No app or login needed.",
    };
  }
  return {
    title: issuer ? (what ? `Quote from ${issuer}: ${what}` : `Quote from ${issuer}`) : "A quote for you",
    description: "Open to see the quote, sign and pay. No app or login needed.",
  };
}

/** A neutral brand picture (the logo), never the homepage's advert picture. */
const PREVIEW_IMAGE = "https://www.dealinsec.com/brand/dealinsec-lockup@2x.png";

/**
 * The app's shell with the homepage's head replaced for a client link: its own title and description, the logo as the
 * picture, no canonical pointing at the homepage, and noindex (robots.txt alone only asks crawlers not to fetch it).
 */
export function withLinkPreview(shell: string, text: { title: string; description: string }): string {
  const t = esc(text.title), d = esc(text.description);
  const swap = (re: RegExp, to: string) => (html: string) => html.replace(re, () => to);
  const steps = [
    swap(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`),
    swap(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${d}" />`),
    swap(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${t}" />`),
    swap(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${d}" />`),
    swap(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${t}" />`),
    swap(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${d}" />`),
    swap(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${PREVIEW_IMAGE}" />`),
    swap(/\s*<meta property="og:image:(?:width|height)" content="[^"]*"\s*\/?>/g, ""),
    swap(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/, `<meta property="og:image:alt" content="DealInSec" />`),
    swap(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${PREVIEW_IMAGE}" />`),
    swap(/<meta name="twitter:card" content="[^"]*"\s*\/?>/, `<meta name="twitter:card" content="summary" />`),
    swap(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<meta name="robots" content="noindex, nofollow" />`),
  ];
  let out = steps.reduce((html, step) => step(html), shell);
  // A shell without a canonical tag still says noindex.
  if (!out.includes('<meta name="robots"')) out = out.replace("</head>", () => `  <meta name="robots" content="noindex, nofollow" />\n  </head>`);
  return out;
}
