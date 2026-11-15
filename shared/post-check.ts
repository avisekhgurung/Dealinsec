/**
 * Has anyone actually read this post? A web-search result is a title, a short preview and a link: a reason to look,
 * not evidence. A Social Intent post found that way is opened once (the built-in reader, robots.txt respected, no
 * login, no paid reader) and these rules decide what the page showed. Pure: no network, no model.
 *
 *   full      the source gave us the whole post (Hacker News comments)
 *   checked   we opened the post's own page and the post is there
 *   snippet   only the search preview was seen: the page refused us, needed a login, or didn't show the post
 *   pasted    the person pasted the post's text themselves
 *
 * Only `full`, `checked` and `pasted` posts can be "high intent". A `snippet` post is kept and shown, labelled, never
 * promoted. A page that says the post was removed, or that the need was met ("[Solved]", "position filled", "found
 * someone"), means the post is not an opportunity any more: it is not kept.
 */
export type PostEvidence = "full" | "checked" | "snippet" | "pasted";
export const POST_EVIDENCE_LABEL: Record<PostEvidence, string> = {
  full: "Whole post read", checked: "Opened and checked", snippet: "Only the search preview was seen", pasted: "Pasted by you",
};
/** What is stored about the check, inside the opportunity's `signals` (no migration): read back by `postCheckOf`. */
export interface PostCheck { evidence: PostEvidence; checkedAt?: string | null }

/** The need was met or the ask withdrawn. Matched on the post's title and the page's opening text only. */
const RESOLVED = [
  /\[\s*(?:solved|resolved|filled|closed|hired|found)\s*\]/i,
  /\(\s*(?:solved|resolved|filled|closed|hired|found)\s*\)/i,
  /\b(?:position|role|job|vacancy|gig|project)\s+(?:has\s+been\s+|is\s+(?:now\s+)?|was\s+)?(?:filled|closed|taken)\b/i,
  /\b(?:we|i)(?:'ve|\s+have)?\s+(?:found|hired)\s+(?:someone|somebody|a\s+(?:developer|designer|freelancer|agency|writer|marketer|consultant|person))\b/i,
  /\bno\s+longer\s+(?:looking|hiring|needed|required|accepting)\b/i,
  /\b(?:edit|update)\s*:\s*(?:solved|resolved|filled|found|hired|closed|sorted)\b/i,
];
export function resolvedMarker(text: string | null | undefined): string | null {
  const t = String(text ?? "").slice(0, 4000);
  for (const re of RESOLVED) { const m = t.match(re); if (m) return m[0]; }
  return null;
}

/** The page is a wall or a tombstone, not the post. */
const REMOVED = /\b(?:this (?:post|thread|topic|question|page) (?:was|has been|is) (?:removed|deleted|archived and locked)|\[(?:removed|deleted)\]|page not found|404 not found|content (?:is )?(?:no longer|not) available)\b/i;
const WALL = /\b(?:log ?in|sign ?in|sign up|create an account) (?:to (?:continue|view|see|read)|or sign up)\b|\byou must be (?:logged|signed) in\b|\bjoin (?:the|our) community to\b/i;

const words = (s: string) => (s.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []);
/** Whether the page shows this post: most of its title's longer words appear on the page. */
export function showsPost(title: string, pageText: string): boolean {
  const want = Array.from(new Set(words(title)));
  if (want.length < 2) return false; // a title this short proves nothing
  const page = new Set(words(pageText));
  return want.filter((w) => page.has(w)).length / want.length >= 0.6;
}

export interface CheckInput {
  title: string;
  /** What the reader returned: the page's title and readable text, and the post's publication date if the page states one. */
  page: { ok: true; title: string; text: string; published?: string | null } | { ok: false; code: string };
}
export interface CheckResult {
  evidence: PostEvidence;
  /** The post's own date from its page (YYYY-MM-DD), when the page states one. */
  postedAt: string | null;
  /** Not an opportunity any more: removed, or the need was met. The post is not kept. */
  drop: null | { why: "removed" | "resolved"; detail: string };
}

export function checkPost(i: CheckInput): CheckResult {
  if (!i.page.ok) return { evidence: "snippet", postedAt: null, drop: null };
  const head = `${i.page.title}\n${i.page.text.slice(0, 3000)}`;
  if (REMOVED.test(head)) return { evidence: "snippet", postedAt: null, drop: { why: "removed", detail: "The page says the post was removed." } };
  if (!showsPost(i.title, `${i.page.title}\n${i.page.text}`)) return { evidence: "snippet", postedAt: null, drop: null };
  if (WALL.test(head) && i.page.text.length < 1500) return { evidence: "snippet", postedAt: null, drop: null };
  const solved = resolvedMarker(`${i.title}\n${head}`);
  if (solved) return { evidence: "checked", postedAt: null, drop: { why: "resolved", detail: `The post says: “${solved}”.` } };
  const posted = i.page.published && /^\d{4}-\d{2}-\d{2}$/.test(i.page.published) ? i.page.published : null;
  return { evidence: "checked", postedAt: posted, drop: null };
}

/** The check stored on an opportunity, or what it must be when none was stored (rows from before 15 Nov 2026). */
export function postCheckOf(source: string, origin: string, signals: unknown): PostCheck {
  const c = (signals as { check?: { evidence?: unknown; checkedAt?: unknown } } | null)?.check;
  const ev = c?.evidence;
  if (ev === "full" || ev === "checked" || ev === "snippet" || ev === "pasted") return { evidence: ev, checkedAt: typeof c?.checkedAt === "string" ? c.checkedAt : null };
  if (origin === "manual") return { evidence: "pasted" };
  return { evidence: source === "web" ? "snippet" : "full" };
}

/** Whether a post may be called high intent at all: someone (or the source) really read it. */
export const readEnough = (c: PostCheck): boolean => c.evidence !== "snippet";

