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

/**
 * SOCIAL_INTENT_HIDDEN (20 Nov 2026, founder's decision): Social Intent is out of the product.
 *
 * Why: what it returned was a public post, mostly from Hacker News, not a company. Saved to Leads and researched,
 * a post has no website to read and so no decision maker and no contact, which is the one thing a lead is for. On
 * production the scans had read hundreds of posts and kept a handful.
 *
 * While true: Client Radar has no Social Intent tab (an old ?view=social link opens Searches), the pricing table,
 * the product facts (and so /llms.txt, the assistant and the SSR copy built from them) and the guides stop naming
 * it or its scans, scheduled scans never wake, and the read-only MCP tools for it are not offered.
 *
 * Hidden, not deleted: the tables, the /api/social endpoints and the component stay; saved posts are kept. The
 * demand scan INSIDE a deep search (OPPORTUNITY_SOURCES on the server) is a different thing and is not touched here.
 */
export const SOCIAL_INTENT_HIDDEN = true;

/**
 * AI_TEAM_TRIMMED (20 Nov 2026, founder's decision): two helpers, not a team to manage.
 *
 * Why: the job people come for is "I asked for leads, I got leads, I copied the message and sent it". Three AI
 * coworkers with voice calls, huddles, consultations, schedules, approvals, memory and a business buddy read as a
 * second product to run. On production, in six weeks: Nibo's search task had run 9 times, Mika's drafts twice, Zee's
 * briefing once, huddles twice; no schedule and no memory entry had ever been saved.
 *
 * While true:
 *   - Nibo is the Lead Finder and Mika the Message Writer. Zee is not shown anywhere in the app.
 *   - Their page shows the two of them and what is waiting for approval. No Activity, Schedules or Memory & usage
 *     tabs, no huddle, no voice call, no campaign task.
 *   - On the server a task outside SHOWN_TASKS (shared/ai-league.ts) refuses to start, and a chat gets no huddle,
 *     ask-a-teammate or campaign tool. Nibo can still hand a search's companies to Mika for first messages, with the
 *     person's approval: that is the product's own flow, not a team to manage.
 *   - Navigation says "AI Helpers".
 *
 * Hidden, not deleted: tables, endpoints, components, Zee's tasks and the voice stack stay; `false` restores all of
 * it. Marketing copy is written by hand and was edited alongside this flag, not by it.
 */
export const AI_TEAM_TRIMMED = false;

/**
 * CLIENT_FINDER_HIDDEN (26 Nov 2026, founder's decision): DealInSec is the ONE LINK that turns a client's "yes" into
 * a signed agreement and a paid advance (shared/deal-link.ts). Finding clients is out of the product.
 *
 * Why: in ten weeks of finding-first DealInSec, no one paid, the founder no longer believed in it, and every search
 * cost money (Maps, AI drafts, contact lookups) in the most crowded corner of the market. Research pointed the same
 * way three times: what freelancers feel is "work started on a WhatsApp yes, then the client paid late or never".
 *
 * While true:
 *   - Navigation is the deal side only: Home, Deals, Quotations, Agreements, Invoices (+ Profile, Settings).
 *     Client Radar, Leads and the AI helpers leave both bars, and their pages send people to Home.
 *   - Sign-up lands on the quick "New deal" (/deals/new), not the first search (/start).
 *   - The landing page, the pricing page and the product facts lead with the one link.
 *
 * Hidden, not deleted: tables, endpoints, components and the search pipeline stay; `false` restores the finding side.
 */
export const CLIENT_FINDER_HIDDEN = false;

/**
 * ARCHIVE_COPY (branch `archive/client-finder` only, 27 Nov 2026): this branch keeps the client-finder DealInSec
 * (Client Radar, Nibo and Mika, lead list, bulk email, Deal Suite) as it was on 26 Nov, just before the one-link
 * pivot, so it can run as a showcase on a free host. While true:
 *   - every response says noindex and robots.txt disallows everything, so the copy never competes with
 *     www.dealinsec.com in search;
 *   - a small "Archived copy" note links to the live product.
 * Payments, AI and lead search are off on the copy because its host has no keys for them (no RAZORPAY_*,
 * DEEPSEEK_API_KEY, GOOGLE_PLACES_API_KEY or HUNTER_API_KEY); nothing here switches them off by code.
 */
export const ARCHIVE_COPY = true;
