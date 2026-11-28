/**
 * One-time migration: link credits (shared/link-credits.ts). Safe to repeat. Run on production BEFORE deploying the
 * build that spends them (the boot gate in server/index.ts refuses to serve without it):
 *
 *     bash script/prod-migrate.sh script/migrate-link-credits.ts
 *
 * What it does (one transaction)
 *   - credit_lots / credit_packs: the kind CHECK constraints also allow 'link' (they allowed 'search' and 'draft').
 *     Widening a CHECK keeps every existing row valid; nothing is dropped or rewritten.
 *   - credit_packs: seeds the two link packs, ₹19 for 1 link and ₹79 for 5, never expiring — only when no link pack
 *     exists yet, so a price the founder has since changed in the table is never overwritten.
 * Free credits are not written here: every workspace gets its 5 the first time it reads its balance or makes a link.
 *
 * Needs the credit tables (script/migrate-credits.ts, run on production 13 Nov 2026); it stops if they are missing.
 *
 * Rollback (only while no 'link' rows exist):
 *   DELETE FROM credit_packs WHERE kind = 'link';
 *   ALTER TABLE credit_lots DROP CONSTRAINT credit_lots_kind_ck, ADD CONSTRAINT credit_lots_kind_ck CHECK (kind IN ('search', 'draft'));
 *   ALTER TABLE credit_packs DROP CONSTRAINT credit_packs_kind_ck, ADD CONSTRAINT credit_packs_kind_ck CHECK (kind IN ('search', 'draft'));
 */
import pg from "pg";
const { Pool } = pg;
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL not set"); process.exit(1); }
const dryRun = process.argv.includes("--dry-run");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const STATEMENTS = [
  `ALTER TABLE credit_lots DROP CONSTRAINT IF EXISTS credit_lots_kind_ck`,
  `ALTER TABLE credit_lots ADD CONSTRAINT credit_lots_kind_ck CHECK (kind IN ('search', 'draft', 'link'))`,
  `ALTER TABLE credit_packs DROP CONSTRAINT IF EXISTS credit_packs_kind_ck`,
  `ALTER TABLE credit_packs ADD CONSTRAINT credit_packs_kind_ck CHECK (kind IN ('search', 'draft', 'link'))`,
  `INSERT INTO credit_packs (kind, units, price_rupees, active, sort_order, expiry_months, created_at, updated_at)
     SELECT v.kind, v.units, v.price, true, v.sort, NULL, now(), now()
     FROM (VALUES ('link', 1, 19, 1), ('link', 5, 79, 2)) AS v(kind, units, price, sort)
     WHERE NOT EXISTS (SELECT 1 FROM credit_packs WHERE kind = 'link')`,
];

async function main() {
  const c = await pool.connect();
  try {
    const t = await c.query(`SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema = current_schema() AND table_name IN ('credit_lots', 'credit_packs', 'credit_ledger', 'credit_purchases', 'payu_orders')`);
    if (t.rows[0].n !== 5) {
      console.error("The credit tables aren't all there. Run script/migrate-credits.ts first, then this again.");
      process.exitCode = 1;
      return;
    }
    if (dryRun) {
      console.log("dry run: would run, in one transaction:");
      for (const s of STATEMENTS) console.log("  " + s.replace(/\s+/g, " "));
      return;
    }
    await c.query("BEGIN");
    for (const s of STATEMENTS) await c.query(s);
    await c.query("COMMIT");
    const packs = await c.query(`SELECT units, price_rupees, active FROM credit_packs WHERE kind = 'link' ORDER BY units`);
    console.log("migration complete ✓ link credits allowed; link packs on sale:");
    for (const p of packs.rows) console.log(`  ${p.units} link${p.units === 1 ? "" : "s"}: ₹${p.price_rupees}${p.active ? "" : " (not on sale)"}`);
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally { c.release(); await pool.end(); }
}

main().catch((e) => { console.error(e); process.exit(1); });
