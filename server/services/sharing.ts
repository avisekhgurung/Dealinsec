/**
 * Creating the two public links — the quotation link (/d/:token) and the
 * agreement signing link (/s/:token).
 *
 * Moved out of the REST handlers unchanged so the routes and the agent's tools
 * run the SAME code: same permission, same organization check, same frozen
 * redacted snapshot, same token. The handlers now only translate the result to
 * HTTP. Nothing is emailed: creating a link makes it available, the user
 * decides who receives it.
 */
import { agreementNameFor } from "@shared/deal-link";
import crypto from "crypto";
import { memberCan } from "@shared/permissions";
import { type User } from "@shared/schema";
import { buildQuoteShareSnapshot } from "@shared/quoteShare";
import { buildAgreementShareSnapshot } from "@shared/contractSign";
import { canShare } from "@shared/agreement-lifecycle";
import { clientFacingName } from "@shared/issuer-name";
import type { Contract, Deal, Quote } from "@shared/schema";
import type { QuoteShareSnapshot } from "@shared/quoteShare";
import { storage } from "../storage";
import { getBillingUser } from "../entitlements";
import { documentLocaleFor } from "../routes";

type Fail = { ok: false; status: number; error: string };

const inOrg = (r: { organizationId?: string | null; userId?: string | null } | null | undefined, user: { id: string; organizationId?: string | null }) =>
  !!r && (r.organizationId ? r.organizationId === user.organizationId : r.userId === user.id);

/** A capability URL's token: 192 bits, base64url. */
const newToken = () => crypto.randomBytes(24).toString("base64url");

/** The name the client sees: the workspace's business name, else the owner's name (shared/issuer-name.ts). The
 *  billing owner, not whichever teammate made the link, so every document of a workspace names the same issuer. */
export async function issuerNameFor(user: User): Promise<string> {
  const owner = await getBillingUser(user);
  const org = owner.organizationId ? await storage.getOrganization(owner.organizationId) : undefined;
  return clientFacingName(owner, org?.name);
}

/** The quotation's number: kept from an earlier share of the same quotation (a client may already have it on paper),
 *  else a new one from the workspace's own series (storage.generateOrgQuoteNumber). */
async function quoteNumberFor(user: User, quote: Quote): Promise<string | undefined> {
  const prev = (quote.shareSnapshot ?? null) as QuoteShareSnapshot | null;
  if (prev?.quoteNumber) return prev.quoteNumber;
  return (await storage.generateOrgQuoteNumber(user.organizationId)) ?? undefined;
}

async function quoteSnapshotFor(user: User, deal: Deal, quote: Quote, oneLink?: boolean): Promise<QuoteShareSnapshot> {
  const settings = await documentLocaleFor(user);
  return buildQuoteShareSnapshot({
    issuerName: await issuerNameFor(user), deal, quoteId: quote.id, version: quote.version, settings, oneLink,
    quoteNumber: await quoteNumberFor(user, quote),
  });
}

async function agreementSnapshotFor(user: User, contract: Contract) {
  const deal = await storage.getDeal(contract.dealId);
  const settings = await documentLocaleFor(user, contract);
  return buildAgreementShareSnapshot({
    issuerName: await issuerNameFor(user),
    contract,
    dealType: deal?.dealType,
    exclusive: contract.exclusive,
    deliverables: deal?.deliverables,
    dealStandardTermIds: (deal?.standardTermIds as string[] | null) ?? [],
    dealCustomTerms: deal?.customTerms ?? null,
    dealBrandTerms: deal?.brandTerms,
    settings,
  });
}

export async function createQuoteShareLink(
  user: User,
  dealId: number,
  opts: { oneLink?: boolean } = {},
): Promise<{ ok: true; token: string; url: string; sharedAt: Date | null } | Fail> {
  if (!memberCan(user, "quotations.create")) return { ok: false, status: 403, error: "Your role doesn't allow sharing quotations." };
  const deal = await storage.getDeal(dealId);
  if (!deal || !inOrg(deal, user)) return { ok: false, status: 404, error: "Deal not found" };
  const quote = await storage.getQuoteByDealId(deal.id);
  if (!quote) return { ok: false, status: 400, error: "Generate the quotation before sharing it." };

  const snapshot = await quoteSnapshotFor(user, deal, quote, opts.oneLink);
  // A one-link re-made after the deal changed (replacing a LIVE one, not a cancelled one): the client is told plainly
  // that this is an updated quote.
  const before = quote.shareSnapshot as QuoteShareSnapshot | null;
  if (opts.oneLink && before?.oneLink && quote.shareToken && !quote.shareRevokedAt) (snapshot as QuoteShareSnapshot).updated = true;

  const token = newToken();
  const updated = await storage.updateQuote(quote.id, {
    shareToken: token,
    shareSnapshot: snapshot as any,
    sharedAt: new Date(),
    shareRevokedAt: null,
    acceptedAt: null, // a re-share (edited deal) starts the acceptance signal over
  });
  if (!updated) return { ok: false, status: 500, error: "Couldn't create the share link." };
  return { ok: true, token, url: `/d/${token}`, sharedAt: updated.sharedAt ?? null };
}

export async function createAgreementSignLink(
  user: User,
  contractId: number,
): Promise<{ ok: true; url: string; sharedAt: Date | null } | Fail> {
  if (!memberCan(user, "agreements.create")) return { ok: false, status: 403, error: "Your role doesn't allow sending this for signature." };
  const contract = await storage.getContract(contractId);
  if (!contract || !inOrg(contract, user)) return { ok: false, status: 404, error: "Agreement not found" };
  if (!canShare(contract)) return { ok: false, status: 409, error: "This agreement is already signed." };

  const snapshot = await agreementSnapshotFor(user, contract);

  // Atomic: written only if nobody has signed by the time the UPDATE runs. A client
  // signing between the check above and this write would otherwise get their signed
  // snapshot replaced (the integrity hash would then read "mismatch") and their link
  // swapped. Draft becomes Pending here; nothing else changes the status.
  const token = newToken();
  const updated = await storage.shareContract(contract.id, token, snapshot);
  if (!updated) return { ok: false, status: 409, error: "This agreement was just signed, so a new link wasn't made." };
  return { ok: true, url: `/s/${token}`, sharedAt: updated.clientSharedAt ?? null };
}

/** What the client sees on a quotation, without the dates that move with every share. */
const quoteContent = (s: QuoteShareSnapshot | null) => {
  if (!s) return "";
  const { validUntil: _a, validUntilIso: _b, ...rest } = s;
  return JSON.stringify(rest);
};

/**
 * After the freelancer edits a deal whose client hasn't signed yet (dealEditable, shared/deal-link.ts): the agreement
 * takes the deal's new name, client, price and dates, and the link the client already has shows the new quote and
 * agreement. The SAME tokens are kept, so the link already sent on WhatsApp keeps working. If what the client sees on
 * the quote changed, they accept it again. Nothing is done once anyone has signed (the storage writers re-check).
 */
export async function refreshDealDocumentsAfterEdit(user: User, dealId: number): Promise<{ ok: true; quoteChanged: boolean } | Fail> {
  const deal = await storage.getDeal(dealId);
  if (!deal || !inOrg(deal, user)) return { ok: false, status: 404, error: "Deal not found" };

  let contract = await storage.getContractByDealId(deal.id);
  if (contract && canShare(contract)) {
    const revised = await storage.reviseUnsignedContract(contract.id, {
      contractName: agreementNameFor(deal.brandName, deal.dealTitle),
      brandName: deal.brandName,
      contractValueMinor: deal.dealAmountMinor,
      startDate: deal.startDate,
      endDate: deal.endDate,
    }, { revokeLink: false });
    if (!revised) return { ok: false, status: 409, error: "Your client signed just now, so the agreement wasn't changed." };
    contract = revised;
    if (contract.clientShareToken && !contract.clientShareRevokedAt) {
      const shared = await storage.shareContract(contract.id, contract.clientShareToken, await agreementSnapshotFor(user, contract));
      if (!shared) return { ok: false, status: 409, error: "Your client signed just now, so the agreement wasn't changed." };
    }
  }

  const quote = await storage.getQuoteByDealId(deal.id);
  const prev = (quote?.shareSnapshot ?? null) as QuoteShareSnapshot | null;
  if (!quote?.shareToken || quote.shareRevokedAt || !prev) return { ok: true, quoteChanged: false };
  const next = await quoteSnapshotFor(user, deal, quote, !!prev.oneLink);
  if (quoteContent(next) === quoteContent(prev)) return { ok: true, quoteChanged: false };
  await storage.updateQuote(quote.id, { shareSnapshot: next as any, acceptedAt: null });
  return { ok: true, quoteChanged: true };
}
