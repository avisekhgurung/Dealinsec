/**
 * Ready-made deals for the quick "New deal" (client/src/pages/new-deal.tsx): what's delivered, how long it takes,
 * how many revisions, the advance, and what's NOT included. Each one becomes an ordinary deal: deliverables, the
 * standard terms, and plain-English custom terms that print on the quotation and the agreement the client signs.
 *
 * These are general-purpose wording, not legal advice; the new-deal page says so and every line stays editable.
 */
import type { DealType } from "./deal-type-options";

export interface TemplateDeliverable { platform: string; contentType: string; quantity: number; frequency: string }

export interface DealTemplate {
  id: string;
  label: string;
  /** One line for the picker. */
  blurb: string;
  dealType: DealType;
  /** shared/engagement.ts SERVICE_GROUPS id. */
  serviceCategory: string | null;
  titleHint: string;
  deliverables: TemplateDeliverable[];
  days: number;
  revisions: number;
  advancePercent: number;
  notIncluded: string;
}

export const DEAL_TEMPLATES: readonly DealTemplate[] = [
  {
    id: "website", label: "Website", blurb: "Design and build a website",
    dealType: "Development", serviceCategory: "web_design_dev", titleHint: "Website for Asha Clinic",
    deliverables: [
      { platform: "Website", contentType: "Design and build, up to 5 pages", quantity: 1, frequency: "One-time" },
      { platform: "Website", contentType: "Mobile-friendly setup and launch", quantity: 1, frequency: "One-time" },
    ],
    days: 21, revisions: 2, advancePercent: 50,
    notIncluded: "domain and hosting fees, paid themes or plugins, and writing the content or taking photos",
  },
  {
    id: "logo", label: "Logo", blurb: "Logo designs and final files",
    dealType: "Design", serviceCategory: "brand_identity", titleHint: "Logo for Chai Point",
    deliverables: [
      { platform: "Branding", contentType: "Logo concepts", quantity: 3, frequency: "One-time" },
      { platform: "Branding", contentType: "Final logo files (PNG, SVG, PDF)", quantity: 1, frequency: "One-time" },
    ],
    days: 10, revisions: 2, advancePercent: 50,
    notIncluded: "a full brand guideline book, printing, and social media templates",
  },
  {
    id: "video", label: "Video editing", blurb: "Edit the client's video",
    dealType: "Video & Photo", serviceCategory: "video_production", titleHint: "Product video edit",
    deliverables: [
      { platform: "Video", contentType: "Edited video, up to 3 minutes", quantity: 1, frequency: "One-time" },
    ],
    days: 7, revisions: 2, advancePercent: 50,
    notIncluded: "shooting, stock footage or music licences, and voice-over",
  },
  {
    id: "social", label: "Social media", blurb: "Monthly posts, designed and posted",
    dealType: "Marketing", serviceCategory: "social_media", titleHint: "Instagram management, January",
    deliverables: [
      { platform: "Social media", contentType: "Posts designed and published", quantity: 12, frequency: "Per month" },
      { platform: "Social media", contentType: "Monthly report", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 1, advancePercent: 50,
    notIncluded: "the paid ads budget, photo or video shoots, and replying to messages or comments",
  },
  {
    id: "photography", label: "Photography", blurb: "Event or shoot, with edited photos",
    dealType: "Video & Photo", serviceCategory: "photo_video", titleHint: "Wedding photography, 12 Feb",
    deliverables: [
      { platform: "Photography", contentType: "Event coverage, up to 6 hours", quantity: 1, frequency: "Per event" },
      { platform: "Photography", contentType: "Edited photos in an online gallery", quantity: 150, frequency: "One-time" },
    ],
    days: 14, revisions: 1, advancePercent: 30,
    notIncluded: "travel outside the city, printed albums, and extra hours",
  },
  {
    id: "writing", label: "Content writing", blurb: "Blog posts, website copy or articles",
    dealType: "Writing", serviceCategory: "content_production", titleHint: "Blog posts for Green Leaf Cafe",
    deliverables: [
      { platform: "Writing", contentType: "Blog posts, about 1,000 words each", quantity: 4, frequency: "One-time" },
    ],
    days: 14, revisions: 2, advancePercent: 50,
    notIncluded: "photos or design, uploading to the website, and paid research tools",
  },
  {
    id: "app", label: "App / software", blurb: "Build an app or software tool",
    dealType: "Development", serviceCategory: "software_dev", titleHint: "Booking app for FitZone Gym",
    deliverables: [
      { platform: "Software", contentType: "App built to the agreed feature list", quantity: 1, frequency: "One-time" },
      { platform: "Software", contentType: "Testing and launch", quantity: 1, frequency: "One-time" },
    ],
    days: 45, revisions: 2, advancePercent: 50,
    notIncluded: "app store, server and paid tool fees, features not on the agreed list, and support after launch",
  },
  {
    id: "ads", label: "Marketing & ads", blurb: "Google or Meta ads, run for a month",
    dealType: "Marketing", serviceCategory: "paid_ads", titleHint: "Google ads for Sharma Dental, March",
    deliverables: [
      { platform: "Ads", contentType: "Ad campaigns set up and managed", quantity: 1, frequency: "Per month" },
      { platform: "Ads", contentType: "Monthly results report", quantity: 1, frequency: "Per month" },
    ],
    days: 30, revisions: 1, advancePercent: 50,
    notIncluded: "the ad budget paid to Google or Meta, photo or video shoots, and website changes",
  },
  {
    id: "custom", label: "Any other work", blurb: "Consulting, tuition, repairs, anything. Start blank",
    dealType: "Custom", serviceCategory: null, titleHint: "What you'll do for the client",
    deliverables: [{ platform: "Service", contentType: "", quantity: 1, frequency: "One-time" }],
    days: 14, revisions: 2, advancePercent: 50,
    notIncluded: "",
  },
];

export const templateById = (id: string | null | undefined) => DEAL_TEMPLATES.find((t) => t.id === id) ?? null;

/**
 * The deal's terms as the quotation and agreement print them. Payment lines are written from the chosen advance
 * (the standard "50% advance" term is fixed at 50, so it is never used here); the cancellation and 30-day validity
 * terms are the standard ones.
 */
export function buildDealTerms(p: { advancePercent: number; revisions: number; notIncluded: string; balanceDays?: number }): { standardTermIds: string[]; customTerms: string } {
  const pct = Math.max(0, Math.min(100, Math.round(p.advancePercent)));
  const days = p.balanceDays ?? 7;
  const lines: string[] = [];
  if (pct >= 100) lines.push("Full payment before work starts.");
  else if (pct > 0) {
    lines.push(`${pct}% advance to start. Work starts after the advance is paid.`);
    lines.push(`Balance ${100 - pct}% within ${days} days of delivery.`);
  } else lines.push(`Full payment within ${days} days of delivery.`);
  const r = Math.max(0, Math.round(p.revisions));
  lines.push(r === 0
    ? "No changes included. Changes after delivery cost extra."
    : `${r} ${r === 1 ? "round" : "rounds"} of changes included. More changes or new work cost extra.`);
  const ni = p.notIncluded.trim().replace(/\.$/, "");
  if (ni) lines.push(`Not included: ${ni}.`);
  lines.push("Late payment may add 1.5% per month (within legal limits).");
  lines.push("Final work belongs to the client after full payment.");
  return { standardTermIds: ["validity_30", "cancellation"], customTerms: lines.join("\n") };
}

/** YYYY-MM-DD, `days` from `from`, in local calendar terms. */
export function addDaysIso(fromIso: string, days: number): string {
  const [y, m, d] = fromIso.split("-").map(Number);
  const t = new Date(Date.UTC(y, (m || 1) - 1, d || 1) + days * 86_400_000);
  return t.toISOString().slice(0, 10);
}
