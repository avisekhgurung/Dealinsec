/**
 * A sample pack: up to five researched prospects frozen into a public, read-only page (/sample/<token>) that a person
 * can attach to a message ("I found 5 businesses that look like clients for you"). The page proves the research is
 * real — the reason to contact each business and the words on its own website, with the link — without giving the
 * work away.
 *
 * What may appear is decided HERE, once, from the stored rows: business-level facts only. Never a person's name,
 * never an email address or phone number, never a decision-maker finding, never an inferred ("derived") finding
 * presented as evidence. Free text that reaches the page is scrubbed of anything shaped like an email address or a
 * phone number as a second guard. The snapshot is frozen at creation, so later research never changes a shared page.
 */

import { SIGNAL_LABEL, isSignalType } from "./prospect";
import { usableEmailStatus } from "./site-emails";

export const SAMPLE_MAX = 5;
export const SAMPLE_TITLE_MAX = 90;
export const SAMPLE_FOR_MAX = 60;
export const SAMPLE_PATH = "/sample/";
/** randomBytes(24).toString("base64url") is always 32 characters. */
export const SAMPLE_TOKEN_SHAPE = /^[A-Za-z0-9_-]{32}$/;

export interface SampleEvidence { label: string; text: string; quote: string | null; url: string | null; date: string | null }
export interface SampleProspect {
  name: string; website: string; domain: string;
  industry: string | null; location: string | null;
  /** Why they may need help: the stored angle's problem (hedged, written for a reader), else the newest dated signal. */
  reason: string | null;
  /** What could be offered: the angle's opportunity. An inference, labelled as one on the page. */
  opportunity: string | null;
  evidence: SampleEvidence[];
  /** A decision-maker was found (shown as a role only, e.g. "Founder"); the name and contact stay in the app. */
  decisionMakerRole: string | null;
  /** A way to reach them was found (a verified email, or a business email / contact form on their site). */
  contactFound: boolean;
}
export interface SampleSnapshot { v: 1; title: string; forWhom: string | null; preparedBy: string | null; createdAt: string; prospects: SampleProspect[] }

/* ── the inputs, as narrow as the builder needs (server rows satisfy these) ── */
export interface SampleFindingInput { kind: string; type: string; value: string; status: string; sourceType: string; sourceUrl: string | null; quote: string | null; observedAt: Date | string | null; meta?: unknown }
export interface SampleProspectInput { name: string; website: string; domain: string; profile: unknown; angle: unknown }

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
/** Seven or more digits, allowing spaces, dots, dashes and brackets between them, optionally after a + or an opening bracket. */
const PHONE = /(?:\+|\()?\d[\d\s().-]{5,}\d/g;
const digits = (s: string) => s.replace(/\D/g, "").length;

/** Text for a public page: collapsed whitespace, no email addresses, no phone numbers, cut at `max`. */
export function scrub(raw: unknown, max: number): string {
  let s = String(raw ?? "").replace(/\s+/g, " ").trim();
  s = s.replace(EMAIL, "[email hidden]");
  s = s.replace(PHONE, (m) => (digits(m) >= 7 ? "[number hidden]" : m));
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

/** Only an http(s) link may be printed as one. */
export function safeUrl(raw: unknown): string | null {
  try { const u = new URL(String(raw ?? "")); return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 500) : null; }
  catch { return null; }
}

const FACT_LABEL: Record<string, string> = { description: "What they do", services: "Services", industry: "Industry", target_customers: "Who they serve", site_signal: "Website check" };
/** Facts that describe the business, never a person or a way to reach one. */
const PUBLIC_FACTS = new Set(Object.keys(FACT_LABEL));

/** Model text sometimes keeps an empty slot from a template: "(, undated)" → "(undated)", "()" → "". */
const tidy = (s: string) => s.replace(/\(\s*,\s*/g, "(").replace(/\s*\(\s*\)/g, "").replace(/\s+([.,;])/g, "$1");

const isoDate = (d: Date | string | null): string | null => {
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t.toISOString().slice(0, 10);
};
const titleCase = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** The evidence a stranger may see: confirmed signals first (newest first), then confirmed business facts; observed, never inferred. */
export function publicEvidence(fs: SampleFindingInput[], limit = 3): SampleEvidence[] {
  const observed = fs.filter((f) => f.status === "confirmed" && f.sourceType !== "derived" && (f.kind === "signal" || (f.kind === "fact" && PUBLIC_FACTS.has(f.type))));
  const time = (f: SampleFindingInput) => (f.observedAt ? new Date(f.observedAt).getTime() || 0 : 0);
  const ordered = [...observed.filter((f) => f.kind === "signal").sort((a, b) => time(b) - time(a)), ...observed.filter((f) => f.kind === "fact")];
  const seen = new Set<string>();
  const out: SampleEvidence[] = [];
  for (const f of ordered) {
    const text = scrub(f.value, 200);
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    const quote = f.quote ? scrub(f.quote, 240) : null;
    out.push({ label: f.kind === "signal" ? (isSignalType(f.type) ? SIGNAL_LABEL[f.type] : titleCase(f.type.toLowerCase())) : FACT_LABEL[f.type], text, quote: quote || null, url: safeUrl(f.sourceUrl), date: f.kind === "signal" ? isoDate(f.observedAt) : null });
    if (out.length >= limit) break;
  }
  return out;
}

/** A role such as "Founder" or "Managing Director" — only when the stored type reads like a title, never a name. */
function roleOf(fs: SampleFindingInput[]): string | null {
  const dm = fs.filter((f) => f.kind === "decision_maker" && f.status !== "conflicting");
  for (const f of dm) {
    const meta = (f.meta ?? {}) as Record<string, unknown>;
    const raw = typeof meta.title === "string" && meta.title.trim() ? meta.title : f.type;
    const role = scrub(raw, 40);
    if (/^(founder|co-?founder|owner|ceo|cto|coo|cmo|director|managing director|partner|president|head|vp|vice president|manager|principal|marketing|sales|operations|general manager)\b/i.test(role)) return titleCase(role);
  }
  return dm.length ? "Decision maker" : null;
}

const contactFound = (fs: SampleFindingInput[]) =>
  fs.some((f) => {
    const s = (f.meta as Record<string, unknown> | undefined)?.emailStatus;
    return (f.kind === "decision_maker" && usableEmailStatus(s)) || (f.kind === "fact" && (f.type === "business_email" || f.type === "contact_form") && f.status === "confirmed");
  });

const profileValue = (profile: unknown, key: string): string | null => {
  const v = (profile as Record<string, { value?: unknown } | undefined> | null)?.[key]?.value;
  return typeof v === "string" && v.trim() ? scrub(v, 80) : null;
};

export function sampleProspect(p: SampleProspectInput, fs: SampleFindingInput[]): SampleProspect {
  const angle = (p.angle ?? null) as { problem?: unknown; opportunity?: unknown } | null;
  const evidence = publicEvidence(fs);
  // The angle's `problem` is written for a reader and hedged ("worth asking about"); its `reason` is the model's own
  // working note about how to approach them, never shown to a stranger.
  const reason = typeof angle?.problem === "string" && angle.problem.trim() ? tidy(scrub(angle.problem, 260)) : evidence.find((e) => e.date)?.text ?? null;
  const opportunity = typeof angle?.opportunity === "string" && angle.opportunity.trim() ? tidy(scrub(angle.opportunity, 260)) : null;
  const location = [profileValue(p.profile, "location"), profileValue(p.profile, "country")].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ") || null;
  return {
    name: scrub(p.name, 120), website: safeUrl(p.website) ?? `https://${p.domain}`, domain: scrub(p.domain, 120),
    industry: profileValue(p.profile, "industry"), location, reason, opportunity, evidence, decisionMakerRole: roleOf(fs), contactFound: contactFound(fs),
  };
}

export function defaultSampleTitle(n: number): string {
  return `${n} ${n === 1 ? "business" : "businesses"} that may need your services`;
}

export function buildSampleSnapshot(o: { title?: string | null; forWhom?: string | null; preparedBy?: string | null; now: Date; prospects: { prospect: SampleProspectInput; findings: SampleFindingInput[] }[] }): SampleSnapshot {
  const prospects = o.prospects.slice(0, SAMPLE_MAX).map((x) => sampleProspect(x.prospect, x.findings));
  const title = scrub(o.title, SAMPLE_TITLE_MAX) || defaultSampleTitle(prospects.length);
  return { v: 1, title, forWhom: scrub(o.forWhom, SAMPLE_FOR_MAX) || null, preparedBy: scrub(o.preparedBy, 40) || null, createdAt: o.now.toISOString(), prospects };
}

/** A ready first message to send with the link. Plain, short, no claims beyond what the page shows. */
export function sampleMessage(o: { url: string; forWhom: string | null; count: number }): string {
  const hi = o.forWhom ? `Hi ${o.forWhom.split(/\s+/)[0]},` : "Hi,";
  return `${hi} I found ${o.count === 1 ? "a business that looks" : `${o.count} businesses that look`} like they could use your services — ${o.count === 1 ? "with" : "each with"} the reason to reach out and the proof from their own website:\n${o.url}\n\nHappy to send the contact${o.count === 1 ? " and a ready first message" : "s and a ready first message for each"} if it's useful.`;
}
