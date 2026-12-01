/**
 * The freelancer opening their OWN client link (1 Dec 2026). "Preview" on the new-deal screen opens the real link,
 * and a founder test accepted the quote, signed the agreement and made the invoice as if they were the client.
 *
 * Now: whoever is signed in to the workspace that owns the link sees a preview. They can tap through every step,
 * but the public accept, sign and "I have paid" routes refuse them, so nothing is saved, signed, emailed or
 * invoiced. The client never has an account here, so the client is never caught by this.
 *
 * No storage import here (tests run without a database): callers pass how to load a user.
 */

export const OWNER_PREVIEW_ERROR =
  "This is your own deal, so nothing here is saved. Only your client can accept, sign or say they paid. To try it as your client, open the link in an Incognito window or on another phone.";

type Owned = { organizationId?: string | null; userId?: string | null } | null | undefined;
type Viewer = { id: string; organizationId?: string | null };

/** Same rule as the app's own routes: the workspace owns it, or (no workspace) the person does. */
export function ownsResource(resource: Owned, user: Viewer | null | undefined): boolean {
  if (!resource || !user) return false;
  if (resource.organizationId) return resource.organizationId === user.organizationId;
  return !!resource.userId && resource.userId === user.id;
}

/** True when the request carries a session for someone in the workspace that owns this link. Never throws. */
export async function ownerIsViewing(
  req: { session?: unknown },
  resource: Owned,
  loadUser: (id: string) => Promise<Viewer | undefined | null>,
): Promise<boolean> {
  const userId = (req.session as { userId?: unknown } | undefined)?.userId;
  if (typeof userId !== "string" || !userId) return false;
  try {
    return ownsResource(resource, await loadUser(userId));
  } catch {
    return false;
  }
}
