/**
 * One-time migration: every account email stored lower-case, with a unique index on lower(email).
 *
 * Why: signup used to store the email exactly as typed while forgot/reset-password lower-cased it, so an
 * account created as "Name@Gmail.com" could never receive a reset link, and "A@x.com" / "a@x.com" could
 * become two accounts. The code now lower-cases at signup and looks up case-insensitively; this script
 * brings the existing rows in line and makes the case-insensitive uniqueness a database rule.
 *
 * Safe to run any time, before or after the deploy (the lookup is already case-insensitive either way).
 * If two accounts differ only in case, NOTHING is changed and both are listed: a person must decide which
 * is the real one (merge or delete by hand) before re-running.
 *
 *   Check only:  DATABASE_URL=… npx tsx script/migrate-email-case.ts --check
 *   Apply:       DATABASE_URL=… npx tsx script/migrate-email-case.ts
 *
 * Rollback: DROP INDEX ux_users_email_lower; (the lower-casing itself is not reversed — the original
 * case is not kept — but nothing reads email case-sensitively any more.)
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }
const host = (() => { try { return new URL(url).host; } catch { return "unknown host"; } })();
const checkOnly = process.argv.includes("--check");

async function main() {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const dupes = (await c.query(
      `SELECT lower(email) AS key, count(*) AS n FROM users GROUP BY lower(email) HAVING count(*) > 1`,
    )).rows;
    if (dupes.length) {
      console.error(`${host}: ${dupes.length} email(s) exist in more than one case — decide which account is real, then re-run:`);
      for (const d of dupes) console.error(`  ${d.key} (${d.n} accounts)`);
      process.exitCode = 1;
      return;
    }
    const mixed = Number((await c.query(`SELECT count(*) AS n FROM users WHERE email <> lower(email)`)).rows[0]?.n ?? 0);
    const indexed = (await c.query(`SELECT to_regclass('ux_users_email_lower') IS NOT NULL AS present`)).rows[0]?.present;
    console.log(`${host}: ${mixed} mixed-case email(s); lower(email) unique index ${indexed ? "present" : "missing"}.`);
    if (checkOnly) { console.log("Check only: nothing changed. Run without --check to apply."); return; }
    await c.query("BEGIN");
    if (mixed) await c.query(`UPDATE users SET email = lower(email) WHERE email <> lower(email)`);
    if (!indexed) await c.query(`CREATE UNIQUE INDEX ux_users_email_lower ON users ((lower(email)))`);
    await c.query("COMMIT");
    console.log(`Done: ${mixed} email(s) lower-cased, unique lower(email) index in place.`);
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    console.error(`${host}: migration failed —`, (e as Error).message);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}

void main();
