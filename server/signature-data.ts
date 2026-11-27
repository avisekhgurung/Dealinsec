/** A drawn or typed signature as a small PNG data URL. Capped well under the DB's practical limits: this is a
 *  signature mark, not a photograph. Shared by real signing (server/agreementSign.ts) and the sample link. */
const MAX_SIGNATURE_DATA_URL = 200_000;
export function isValidSignatureDataUrl(v: unknown): v is string {
  return typeof v === "string" && v.length > 100 && v.length <= MAX_SIGNATURE_DATA_URL && v.startsWith("data:image/png;base64,");
}
