/**
 * Where a person's verdict on a prospect is kept (shared/prospect-feedback.ts): its own small table, created by
 * script/migrate-prospect-feedback.ts and widened (Keep / Maybe / Reject + a reason) by
 * script/migrate-radar-feedback.ts. Until both have run, writing feedback answers "not set up yet" (503) and every
 * read answers "no verdicts": nothing else changes.
 */
import { sql } from "drizzle-orm";
import { db } from "../db";
import { columnsReadyCheck, tablesReadyCheck } from "../leads/ready";
import { normalizeFeedback, type FeedbackRecord, type ProspectFeedback } from "@shared/prospect-feedback";

const tableReady = tablesReadyCheck(["prospect_feedback"]);
const reasonReady = columnsReadyCheck("prospect_feedback", ["reason"]);
/** Both migrations ran: the table exists and takes Keep / Maybe / Reject with a reason. */
export const prospectFeedbackReady = async (): Promise<boolean> => (await tableReady()) && (await reasonReady());

export interface FeedbackStore {
  /** Sets (or with null clears) the verdict on a prospect of this workspace. */
  set(o: { orgId: string; prospectId: number; value: ProspectFeedback | null; reason: string | null; userId: string; now: Date }): Promise<void>;
  /** The verdicts on these prospects of this workspace. */
  forProspects(orgId: string, prospectIds: number[]): Promise<Map<number, FeedbackRecord>>;
}

export const feedbackStore: FeedbackStore = {
  async set({ orgId, prospectId, value, reason, userId, now }) {
    if (value === null) {
      await db.execute(sql`DELETE FROM prospect_feedback WHERE organization_id = ${orgId} AND prospect_id = ${prospectId}`);
      return;
    }
    await db.execute(sql`INSERT INTO prospect_feedback (organization_id, prospect_id, value, reason, user_id, updated_at)
      VALUES (${orgId}, ${prospectId}, ${value}, ${reason}, ${userId}, ${now.toISOString()}::timestamp)
      ON CONFLICT (organization_id, prospect_id) DO UPDATE SET value = EXCLUDED.value, reason = EXCLUDED.reason, user_id = EXCLUDED.user_id, updated_at = EXCLUDED.updated_at`);
  },
  async forProspects(orgId, prospectIds) {
    const out = new Map<number, FeedbackRecord>();
    if (!prospectIds.length) return out;
    const r = await db.execute(sql`SELECT prospect_id, value, reason FROM prospect_feedback WHERE organization_id = ${orgId}
      AND prospect_id IN (${sql.join(prospectIds.map((id) => sql`${id}`), sql`, `)})`);
    for (const row of r.rows as { prospect_id: number; value: string; reason: string | null }[]) {
      const f = normalizeFeedback(row.value, row.reason);
      if (f) out.set(Number(row.prospect_id), f);
    }
    return out;
  },
};

/**
 * The prospects among these that the workspace rejected: what a new search sets aside. Never fails a search — a
 * database that can't answer (not migrated, a hiccup) sets nothing aside, exactly as before this feature.
 */
export async function rejectedAmong(orgId: string, prospectIds: number[]): Promise<Set<number>> {
  const out = new Set<number>();
  if (!prospectIds.length) return out;
  try {
    if (!(await tableReady())) return out;
    // Read every stored value through normalizeFeedback, so a legacy "not_relevant" is a rejection too.
    const r = await db.execute(sql`SELECT prospect_id, value FROM prospect_feedback WHERE organization_id = ${orgId}
      AND prospect_id IN (${sql.join(prospectIds.map((id) => sql`${id}`), sql`, `)})`);
    for (const row of r.rows as { prospect_id: number; value: string }[]) if (normalizeFeedback(row.value)?.value === "reject") out.add(Number(row.prospect_id));
  } catch { /* nothing set aside */ }
  return out;
}
