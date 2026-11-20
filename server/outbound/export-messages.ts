/**
 * The message to put beside each exported company: the person's own latest unsent or sent draft for that lead, so a
 * CSV carries the company, the reason, the contact and the words to send in one row. Email first (it has a subject);
 * otherwise the latest WhatsApp or LinkedIn draft.
 *
 * Never a discarded message, never a version still awaiting a choice, never one received from the other side, and
 * nothing at all for a lead marked do-not-contact or deleted. Organization-scoped. A database that can't answer
 * exports the companies without messages: the export itself never fails for this.
 */
import { sql } from "drizzle-orm";
import { db } from "../db";

export interface ExportMessage { channel: string; subject: string | null; body: string }

export async function draftsForLeads(orgId: string, leadIds: number[]): Promise<Map<number, ExportMessage>> {
  const out = new Map<number, ExportMessage>();
  const ids = Array.from(new Set(leadIds.filter((n) => Number.isInteger(n) && n > 0)));
  if (!ids.length) return out;
  const list = sql.join(ids.map((id) => sql`${id}`), sql`, `);
  try {
    const email = await db.execute(sql`
      SELECT DISTINCT ON (m.lead_id) m.lead_id, m.subject, m.body
      FROM lead_messages m JOIN leads l ON l.id = m.lead_id AND l.organization_id = m.organization_id
      WHERE m.organization_id = ${orgId} AND m.lead_id IN (${list}) AND m.direction = 'out'
        AND m.status IN ('draft', 'approved', 'sent') AND l.do_not_contact = false AND l.archived_at IS NULL
      ORDER BY m.lead_id, m.id DESC`);
    for (const r of email.rows as { lead_id: number; subject: string | null; body: string }[]) out.set(Number(r.lead_id), { channel: "email", subject: r.subject, body: r.body });
    const short = await db.execute(sql`
      SELECT DISTINCT ON (m.lead_id) m.lead_id, m.channel, m.body
      FROM channel_messages m JOIN leads l ON l.id = m.lead_id AND l.organization_id = m.organization_id
      WHERE m.organization_id = ${orgId} AND m.lead_id IN (${list}) AND m.direction = 'out' AND m.body IS NOT NULL
        AND m.status IN ('draft', 'approved', 'sent') AND l.do_not_contact = false AND l.archived_at IS NULL
      ORDER BY m.lead_id, m.id DESC`);
    for (const r of short.rows as { lead_id: number; channel: string; body: string }[]) if (!out.has(Number(r.lead_id))) out.set(Number(r.lead_id), { channel: r.channel, subject: null, body: r.body });
  } catch { /* companies without messages */ }
  return out;
}
