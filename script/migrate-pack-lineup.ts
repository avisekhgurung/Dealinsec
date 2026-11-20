/**
 * One top-up of each kind (20 Nov 2026 repricing). The eight launch SKUs (₹49–₹349) asked buyers to compare
 * eight numbers; the lead-based pricing sells ONE search pack and ONE draft pack, and the admin screen can
 * tune them later without a deploy (credit_packs rows are the truth).
 *
 * What it does, idempotently:
 *   1. Deactivates every active pack that is not in the new lineup (rows and already-sold lots are untouched:
 *      purchased credits keep working and keep their expiry).
 *   2. Inserts or reactivates the new lineup: search 5 @ ₹299, draft 25 @ ₹199 (sort order 1 each).
 *
 * Run:   npx tsx --env-file=<env file> script/migrate-pack-lineup.ts
 * Flags: --dry-run   print what would change and change nothing
 *
 * Rollback: UPDATE credit_packs SET active = (price_rupees IN (49,129,229,349) OR (kind='draft' AND
 * price_rupees IN (49,89,149,299))); -- the old rows are only deactivated, never deleted.
 */
import pg from "pg";

const { Pool } = pg;
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (run with: npx tsx --env-file=<env file> ...)");
  process.exit(1);
}
const dry = process.argv.includes("--dry-run");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const LINEUP: { kind: "search" | "draft"; units: number; priceRupees: number }[] = [
  { kind: "search", units: 5, priceRupees: 299 },
  { kind: "draft", units: 25, priceRupees: 199 },
];

async function main() {
  const client = await pool.connect();
  try {
    const { rows: before } = await client.query(
      "select id, kind, units, price_rupees, active from credit_packs order by kind, sort_order",
    );
    console.log("Packs now:", before.map((p) => `#${p.id} ${p.kind} ${p.units} @ ₹${p.price_rupees}${p.active ? "" : " (off)"}`).join(", ") || "(none)");
    if (dry) {
      console.log("Dry run: would deactivate every pack outside the new lineup and upsert:", LINEUP);
      return;
    }
    await client.query("begin");
    const keep = LINEUP.map((p) => `(kind = '${p.kind}' and units = ${p.units} and price_rupees = ${p.priceRupees})`).join(" or ");
    const off = await client.query(`update credit_packs set active = false where active and not (${keep})`);
    for (const p of LINEUP) {
      const up = await client.query(
        "update credit_packs set active = true, sort_order = 1 where kind = $1 and units = $2 and price_rupees = $3",
        [p.kind, p.units, p.priceRupees],
      );
      if (!up.rowCount) {
        await client.query(
          "insert into credit_packs (kind, units, price_rupees, sort_order, active) values ($1, $2, $3, 1, true)",
          [p.kind, p.units, p.priceRupees],
        );
      }
    }
    await client.query("commit");
    const { rows: after } = await client.query("select kind, units, price_rupees from credit_packs where active order by kind");
    console.log(`Done. Deactivated ${off.rowCount} old pack(s). On sale now:`, after.map((p) => `${p.kind} ${p.units} @ ₹${p.price_rupees}`).join(", "));
    console.log("Already-sold lots are untouched: purchased credits keep working with their own expiry.");
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("STOPPED, nothing committed:", e?.message ?? e);
  process.exit(1);
});
