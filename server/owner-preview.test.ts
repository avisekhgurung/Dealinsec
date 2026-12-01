/** The freelancer opening their own client link is a preview, never the client (server/owner-preview.ts). */
import { describe, expect, it } from "vitest";
import { ownerIsViewing, ownsResource } from "./owner-preview";

const users: Record<string, { id: string; organizationId: string | null }> = {
  owner: { id: "owner", organizationId: "org-a" },
  teammate: { id: "teammate", organizationId: "org-a" },
  stranger: { id: "stranger", organizationId: "org-b" },
  solo: { id: "solo", organizationId: null },
};
const load = async (id: string) => users[id];
const orgLink = { organizationId: "org-a", userId: "owner" };

describe("who counts as the link's owner", () => {
  it("anyone in the owning workspace is the owner; someone from another workspace is not", () => {
    expect(ownsResource(orgLink, users.owner)).toBe(true);
    expect(ownsResource(orgLink, users.teammate)).toBe(true);
    expect(ownsResource(orgLink, users.stranger)).toBe(false);
  });

  it("a link with no workspace belongs to its person only", () => {
    expect(ownsResource({ organizationId: null, userId: "solo" }, users.solo)).toBe(true);
    expect(ownsResource({ organizationId: null, userId: "solo" }, users.stranger)).toBe(false);
    expect(ownsResource({ organizationId: null, userId: null }, users.solo)).toBe(false);
  });
});

describe("a request on the public link", () => {
  it("the client, with no session, is never caught", async () => {
    expect(await ownerIsViewing({}, orgLink, load)).toBe(false);
    expect(await ownerIsViewing({ session: {} }, orgLink, load)).toBe(false);
  });

  it("the freelancer signed in to the owning workspace is a preview", async () => {
    expect(await ownerIsViewing({ session: { userId: "owner" } }, orgLink, load)).toBe(true);
    expect(await ownerIsViewing({ session: { userId: "teammate" } }, orgLink, load)).toBe(true);
  });

  it("someone signed in to another workspace is treated like any client", async () => {
    expect(await ownerIsViewing({ session: { userId: "stranger" } }, orgLink, load)).toBe(false);
  });

  it("a user lookup that fails lets the client through rather than breaking the link", async () => {
    expect(await ownerIsViewing({ session: { userId: "owner" } }, orgLink, async () => { throw new Error("db down"); })).toBe(false);
  });
});
