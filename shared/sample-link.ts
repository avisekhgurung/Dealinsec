/**
 * The SAMPLE link (/d/sample): the homepage's "See what your client sees" button opens it, so a visitor can tap
 * through the client's side (quote → sign → pay) without signing up. Example names only; the server
 * (server/sampleLink.ts) answers it from these values and never saves, emails or counts anything, and the pay step
 * opens no UPI app. Real link tokens are 30–40 characters (server/services/sharing.ts newToken), so these short ones
 * can never be someone's real link.
 */
export const SAMPLE_QUOTE_TOKEN = "sample";
export const SAMPLE_AGREEMENT_TOKEN = "sample-agreement";
export const SAMPLE_LINK_PATH = `/d/${SAMPLE_QUOTE_TOKEN}`;

export const isSampleToken = (token: string | null | undefined): boolean =>
  token === SAMPLE_QUOTE_TOKEN || token === SAMPLE_AGREEMENT_TOKEN;

/** The example on the sample, the same one the homepage's phone picture shows. */
export const SAMPLE_DEAL = {
  issuerName: "Rahul Designs",
  clientName: "Asha Clinic",
  dealTitle: "Website for Asha Clinic",
  templateId: "website",
  totalMinor: 3_000_000, // ₹30,000
  advancePercent: 50, // ₹15,000 advance
  /** Not a real UPI handle ("@sample" belongs to no bank), and the sample never opens a UPI app anyway. */
  upiId: "rahuldesigns@sample",
} as const;
