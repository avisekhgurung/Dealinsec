/**
 * The deal-type lists on their own, without the taxonomy: the app shell (shared/audience.ts) needs only these
 * short lists, and importing them from here keeps the full taxonomy (./dealTypeTaxonomy.ts, ~30 KB) out of the
 * first download. ./dealTypeTaxonomy.ts re-exports everything here.
 */

// Freelancer-only: DealInSec serves solo independent professionals who quote,
// sign and bill their own clients. These are the ONLY selectable types for new
// deals, ordered by how many freelancers do that work. The five craft types
// (Design → Video & Photo) are built from the Freelance taxonomy's groups
// below rather than new option lists, so wording stays identical across them.
export const dealTypeOptions = [
  "Design",
  "Development",
  "Writing",
  "Marketing",
  "Video & Photo",
  "Consulting",
  "Custom",
] as const;

// Retired from the new-deal picker. The service-business types (Real Estate
// → Construction) were the earlier SMB positioning; Freelance is replaced by
// the five craft types above; Creator and Service Vendor were retired before
// that. All keep their full taxonomy, agreement copy and labels so existing
// deals still render, stay editable (edit-deal accepts active + legacy), and
// signed agreements re-render with their original wording.
export const legacyDealTypeOptions = [
  "Real Estate",
  "Interior Design",
  "Architecture",
  "Agency",
  "Construction",
  "Freelance",
  "Creator",
  "Service Vendor",
] as const;

// The deal type for paid brand collaborations (creators, UGC creators,
// influencers). Kept OUT of dealTypeOptions on purpose: that list is the
// client-work picker and is also read by the AI intake prompt and the CSV
// import, whose text and validation must not change for existing accounts.
// The picker shows this type first for accounts whose work type is
// "brand_collaboration" (see shared/audience.ts). The retired "Creator" type
// above stays untouched — signed agreements re-render from its wording.
export const brandDealTypeOptions = ["Brand Collaboration"] as const;

export type DealType = (typeof dealTypeOptions)[number];
export type LegacyDealType = (typeof legacyDealTypeOptions)[number];
export type BrandDealType = (typeof brandDealTypeOptions)[number];
export type AnyDealType = DealType | LegacyDealType | BrandDealType;
