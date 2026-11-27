/**
 * The one name a freelancer's client sees on the quote, agreement, invoices and UPI payee: the business name typed at
 * sign-up (or in Settings) when there is one, otherwise the person's name. Before 28 Nov 2026 the business name was
 * saved but never reached the client, and with no name set the email address was printed (and used as the UPI payee).
 *
 * A workspace nobody named carries the automatic "<first name>'s Workspace" (server/auth.ts, server/googleAuth.ts):
 * that is not a business name and is never shown to a client.
 */
export function isAutoWorkspaceName(name: string | null | undefined): boolean {
  const n = (name ?? "").trim();
  return !n || /'s Workspace$/i.test(n);
}

export function businessNameOf(orgName: string | null | undefined): string {
  return isAutoWorkspaceName(orgName) ? "" : (orgName ?? "").trim().slice(0, 120);
}

export function personNameOf(p: { firstName?: string | null; lastName?: string | null } | null | undefined): string {
  return [p?.firstName, p?.lastName].map((s) => (s ?? "").trim()).filter(Boolean).join(" ");
}

/** Business name, else the person's name, else the email (documents need some name; the UPI payee never uses it). */
export function clientFacingName(
  person: { firstName?: string | null; lastName?: string | null; email?: string | null } | null | undefined,
  orgName?: string | null,
): string {
  return businessNameOf(orgName) || personNameOf(person) || (person?.email ?? "").trim();
}

/** The UPI payee name: the one set in Settings, else the client-facing name, but never an email address. */
export function upiPayeeName(payeeName: string | null | undefined, issuerName: string | null | undefined): string | null {
  const set = (payeeName ?? "").trim();
  if (set) return set;
  const n = (issuerName ?? "").trim();
  return n && !n.includes("@") ? n : null;
}
