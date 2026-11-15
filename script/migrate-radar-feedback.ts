/**
 * One-time migration (15 Nov 2026): Keep / Maybe / Reject with a reason on Client Radar prospects
 * (shared/prospect-feedback.ts, server/outbound/prospect-feedback.ts).
 *
 * PURELY ADDITIVE:
 *   - prospect_feedback gains a nullable `reason` column (the person's own words, at most 200 characters);
 *   - its value check is widened to also accept keep / maybe / reject. The four old values stay valid, and the app
 *     reads them as their new meaning, so nothing stored needs rewriting.
 * Idempotent: safe to run twice. Until it runs, the feedback buttons answer "not set up yet" and searches set nothing
 * aside — everything else works as before.
 *
 * Flags: --dry-run   print what would change and change nothing
 *
 * Run against production through the SSH tunnel (script/prod-migrate.sh), or locally:
 *   DATABASE_URL=postgresql://dealtest@localhost:5544/dealinsec_pdftest npx tsx script/migrate-radar-feedback.ts
 *
 * Rollback (only after reverting the code, and only while no keep/maybe/reject rows exist):
 *   ALTER TABLE prospect_feedback DROP CONSTRAINT prospect_feedback_value_check;
 *   ALTER TABLE prospect_feedback ADD CONSTRAINT prospect_feedback_value_check CHECK (value IN ('relevant', 'not_relevant', 'duplicate', 'already_contacted'));
 *   ALTER TABLE prospect_feedback DROP COLUMN IF EXISTS reason;
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }
const dry = process.argv.includes("--dry-run");
const host = (() => { try { return new URL(url).host; } catch { return "unknown host"; } })();

const RADAR_FEEDBACK_STATEMENTS = [
  `ALTER TABLE prospect_feedback ADD COLUMN IF NOT EXISTS reason varchar(200)`,
  `ALTER TABLE prospect_feedback DROP CONSTRAINT IF EXISTS prospect_feedback_value_check`,
  `ALTER TABLE prospect_feedback ADD CONSTRAINT prospect_feedback_value_check
     CHECK (value IN ('keep', 'maybe', 'reject', 'relevant', 'not_relevant', 'duplicate', 'already_contacted'))`,
];

async function main() {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  console.log(`Migrating ${host}: prospect_feedback (Keep / Maybe / Reject + reason)`);
  try {
    const t = await c.query(`SELECT to_regclass('prospect_feedback') AS t`);
    if (!t.rows[0]?.t) throw new Error("prospect_feedback doesn't exist: run script/migrate-prospect-feedback.ts first");
    if (dry) {
      for (const s of RADAR_FEEDBACK_STATEMENTS) console.log(`would run: ${s.replace(/\s+/g, " ")}`);
      console.log("Dry run: nothing changed.");
      return;
    }
    await c.query("BEGIN");
    for (const s of RADAR_FEEDBACK_STATEMENTS) await c.query(s);
    await c.query("COMMIT");
    const cols = await c.query(`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'prospect_feedback' AND column_name = 'reason'`);
    console.log(`Done: reason column ${cols.rows[0]?.n === 1 ? "present" : "MISSING"}; Keep / Maybe / Reject accepted.`);
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    console.error("Migration failed, nothing changed:", (e as Error).message);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}
void main();
