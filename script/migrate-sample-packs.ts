/**
 * One-time migration: prospect_samples, the frozen snapshots behind public sample-pack links (/sample/<token>).
 * See shared/sample-pack.ts and server/outbound/sample-pack.ts.
 *
 * PURELY ADDITIVE: one new table and its index; no existing table changes. Until it runs, "Share sample" answers
 * "not set up yet" and everything else works as before. Safe to repeat.
 *
 * Production (through the SSH tunnel):
 *   bash script/prod-migrate.sh script/migrate-sample-packs.ts --dry-run
 *   bash script/prod-migrate.sh script/migrate-sample-packs.ts
 * Local test database:
 *   DATABASE_URL=postgresql://dealtest@localhost:5544/dealinsec_pdftest npx tsx script/migrate-sample-packs.ts
 *
 * Rollback (every shared sample link stops working):
 *   DROP TABLE IF EXISTS prospect_samples;
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }
const host = (() => { try { return new URL(url).host; } catch { return "unknown host"; } })();
const dryRun = process.argv.includes("--dry-run");

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS prospect_samples (
    id serial PRIMARY KEY,
    organization_id varchar NOT NULL,
    token varchar(40) NOT NULL UNIQUE,
    snapshot jsonb NOT NULL,
    prospect_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_by varchar NOT NULL,
    created_at timestamp NOT NULL,
    revoked_at timestamp,
    view_count integer NOT NULL DEFAULT 0,
    last_viewed_at timestamp
  )`,
  `CREATE INDEX IF NOT EXISTS prospect_samples_org_idx ON prospect_samples (organization_id, created_at)`,
];

async function main() {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const exists = await c.query(`SELECT 1 FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = 'prospect_samples'`);
    console.log(`${host}: prospect_samples ${exists.rowCount ? "already exists (statements are no-ops)" : "will be created"}`);
    if (dryRun) { console.log("Dry run: nothing changed."); return; }
    await c.query("BEGIN");
    for (const s of STATEMENTS) await c.query(s);
    await c.query("COMMIT");
    console.log("Done: prospect_samples is ready.");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    console.error("Migration failed, nothing changed:", (e as Error).message);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}
void main();
