/**
 * Product-shape switches, decided by the founder, compiled into the client.
 *
 * DEAL_SUITE_HIDDEN (31 Oct 2026, reversed 13 Nov 2026): the deal-management side — Deals, Quotations, Agreements,
 * Invoices — was hidden from navigation, onboarding and the dashboard while DealInSec's face became FINDING CLIENTS.
 * It is reachable again, because on 13 Nov the whole deal-to-invoice flow became FREE on every plan: selling it on
 * the pricing page while hiding it in the app was the contradiction that ended this flag's first life. A feature
 * nobody is charged for and nobody can find is worth nothing to anyone.
 *
 * What did NOT change: finding clients is still the front door. This flag has never touched marketing copy — the
 * landing page, the SSR pages and shared/product-facts.ts are written by hand and must stay find-clients-first.
 * Free is not the same as featured: the paperwork is a supporting benefit, never the headline, or the answer
 * engines go back to calling this a quote-to-cash platform (see server/site-head.ts).
 */
export const DEAL_SUITE_HIDDEN = false;

/**
 * OUTREACH_SUITE_HIDDEN (20 Nov 2026, founder's decision): finding clients is the product; outreach is a hand-over.
 *
 * Why: there is no sending connection (Google refused the Gmail verification on 18 Nov and the mailbox integration
 * was retired), so every message is sent by the person from their own app. A queue of waiting / approved / sent,
 * campaigns, follow-up reminders, reply tracking and six channels asked people to keep a second CRM by hand for
 * something the product cannot see. On production that day: 10 workspaces had searched, 3 had ever written a
 * message, 2 had ever marked one sent, 1 campaign existed.
 *
 * While true:
 *   - Client Radar shows Searches, Social Intent and All prospects. Outreach, Campaigns and Results leave the tabs
 *     (their addresses still open, so links from AI Team reports and old notices keep working).
 *   - The message page offers Email and WhatsApp only, and one step: Copy, or open Gmail / the email app / WhatsApp
 *     with the message filled in. Pressing one of those IS the person's approval of that exact text (the server's
 *     approval and its do-not-contact / suppression checks still run underneath). No "I sent it", no reply
 *     recording, no follow-up planning, no activity list.
 *   - Home stops nagging about approved messages nobody will ever mark as sent.
 *
 * Hidden, not deleted: every table, endpoint and component stays, and `false` brings the whole suite back. Marketing
 * copy is not touched by this flag (landing, SSR pages and shared/product-facts.ts are written by hand).
 */
export const OUTREACH_SUITE_HIDDEN = true;
