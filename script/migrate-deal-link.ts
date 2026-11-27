/**
 * One-time migration: the one-link deal flow (quote → accept → sign → advance).
 * PURELY ADDITIVE, safe to repeat. Run on production BEFORE deploying the build that reads these columns
 * (the boot schema gate in server/index.ts refuses to serve without them):
 *
 *     bash script/prod-migrate.sh script/migrate-deal-link.ts
 *
 * What it adds
 *   organizations.upi_id        the freelancer's own UPI ID, shown to their client for the advance
 *   organizations.payee_name    the name the client sees next to it ("Payable to …")
 *   organizations.payment_link  optional PayPal / Wise / Stripe / Razorpay link, for clients without UPI
 *   deals.advance_percent       share of the price asked as an advance (0 = none)
 *   deals.client_phone          the client's WhatsApp number, only to open WhatsApp with the link ready
 *   deals.advance_claimed_at    the client tapped "I have paid" (a claim, never proof)
 *   deals.advance_received_at   the freelancer confirmed the advance reached their account
 *   deals.advance_claim_ref     the UPI transaction ID (UTR) the client typed with "I have paid" (added 27 Nov 2026;
 *                               passed on to the freelancer, never checked)
 *
 * DealInSec never collects, holds or verifies client money: these columns only say what was asked and what the
 * freelancer confirmed.
 *
 * Rollback:
 *   ALTER TABLE organizations DROP COLUMN IF EXISTS upi_id, DROP COLUMN IF EXISTS payee_name, DROP COLUMN IF EXISTS payment_link;
 *   ALTER TABLE deals DROP COLUMN IF EXISTS advance_percent, DROP COLUMN IF EXISTS client_phone,
 *     DROP COLUMN IF EXISTS advance_claimed_at, DROP COLUMN IF EXISTS advance_received_at,
 *     DROP COLUMN IF EXISTS advance_claim_ref;
 */
import pg from "pg";
const { Pool } = pg;
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL not set"); process.exit(1); }
const dryRun = process.argv.includes("--dry-run");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const STATEMENTS = [
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS upi_id varchar(100)`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS payee_name varchar(120)`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS payment_link varchar(500)`,
  `ALTER TABLE deals ADD COLUMN IF NOT EXISTS advance_percent integer`,
  `ALTER TABLE deals ADD COLUMN IF NOT EXISTS client_phone varchar(20)`,
  `ALTER TABLE deals ADD COLUMN IF NOT EXISTS advance_claimed_at timestamp`,
  `ALTER TABLE deals ADD COLUMN IF NOT EXISTS advance_received_at timestamp`,
  `ALTER TABLE deals ADD COLUMN IF NOT EXISTS advance_claim_ref varchar(40)`,
];

async function main() {
  const c = await pool.connect();
  try {
    if (dryRun) {
      console.log("dry run: would run, in one transaction:");
      for (const s of STATEMENTS) console.log("  " + s);
      return;
    }
    await c.query("BEGIN");
    for (const s of STATEMENTS) await c.query(s);
    await c.query("COMMIT");
    console.log("migration complete ✓ (additive only: 3 organization columns, 5 deal columns)");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally { c.release(); await pool.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
