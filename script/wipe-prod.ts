/**
 * Start production over: delete every account except the founder's two, and empty every workspace, the
 * founder's included. Asked for by the founder on 26 Nov 2026 ("delete all users in production and clean
 * everything"), with no backup by their choice. THIS CANNOT BE UNDONE.
 *
 *   Look first (changes nothing):  bash script/prod-migrate.sh script/wipe-prod.ts --keep=<email>,<email>
 *   Then delete:                   bash script/prod-migrate.sh script/wipe-prod.ts --keep=<email>,<email> --apply
 *
 * --keep names the founder's logins. They are passed in, not written here, because this repository is public.
 *
 * What stays:
 *   - the founder logins named in --keep, with their plan, Pro end date and profile, and their two
 *     workspaces (name, UPI ID, payment link, roles). Onboarding starts again for both.
 *   - app settings that are not anyone's data: app_migrations, billing_config, credit_packs.
 *   - admin_audit_log, which gets one row recording this wipe.
 * Everything else, in every table, is deleted: deals, quotes, agreements, invoices, leads, messages, AI logs,
 * credits, payment orders, newsletter sign-ups, and every login session (everyone is signed out).
 *
 * Fail-closed checks, before anything is deleted:
 *   - every --keep email must be found, or nothing happens;
 *   - every table in the database must be one this script knows, so a table added later is never emptied
 *     (or kept) by accident; an unknown table stops the run;
 *   - completed payments (payu_orders status 'completed') are money records Indian tax rules may need kept;
 *     if any exist the run stops unless --include-payments is also given.
 * All of it runs in ONE transaction: an error leaves the database exactly as it was.
 * Files outside the database (uploaded logos, signatures, attachments) are not touched by this script.
 */
import pg from "pg";

const KEEP_EMAILS = (process.argv.find((a) => a.startsWith("--keep="))?.slice("--keep=".length) ?? "")
  .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
if (!KEEP_EMAILS.length) { console.error("STOPPED: say which logins to keep, e.g. --keep=you@example.com. Nothing was changed."); process.exit(1); }

/** Not anyone's data: kept as they are. */
const KEEP_TABLES = new Set(["app_migrations", "billing_config", "credit_packs", "admin_audit_log"]);
/** Trimmed to the founder rows, not emptied. */
const TRIM_TABLES = new Set(["users", "organizations", "org_roles"]);
/** Emptied completely, the founder's workspaces included. */
const EMPTY_TABLES = new Set([
  "acquisition_profiles", "activity_logs", "agent_approvals", "agent_messages", "agent_runs", "agent_session_pins",
  "agent_sessions", "agent_settings", "agent_tool_calls", "brand_invoices", "campaign_members", "campaigns",
  "channel_messages", "client_profiles", "contracts", "credit_ledger", "credit_lots", "credit_purchases",
  "credit_transactions", "deals", "document_styles", "feedback", "invitations", "invoice_attachments",
  "invoice_counters", "invoices", "knowledge_chunks", "knowledge_files", "knowledge_sources", "lead_claims",
  "lead_events", "lead_messages", "lead_research", "lead_tickets", "leads", "league_memory", "league_run_events",
  "league_runs", "league_schedules", "league_threads", "llm_calls", "mail_messages", "mail_send_jobs",
  "mail_sync_state", "mail_threads", "mailbox_connections", "newsletter_subscribers", "outreach_events",
  "outreach_followups", "outreach_suppressions", "payu_orders", "prospect_feedback", "prospect_findings",
  "prospect_run_items", "prospect_runs", "prospect_samples", "prospects", "provider_calls", "quotes", "referrals",
  "sessions", "social_opportunities", "social_profiles", "social_scans", "tool_documents", "whatsapp_connections",
  "whatsapp_contacts",
]);

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }
const apply = process.argv.includes("--apply");
const includePayments = process.argv.includes("--include-payments");
const q = (name: string) => `"${name.replace(/"/g, '""')}"`;

async function main() {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const db = (await c.query(`SELECT current_database() AS d`)).rows[0].d as string;
    const keepUsers = (await c.query(
      `SELECT id, email, organization_id FROM users WHERE lower(email) = ANY($1::text[])`, [KEEP_EMAILS],
    )).rows as { id: string; email: string; organization_id: string | null }[];
    const missing = KEEP_EMAILS.filter((e) => !keepUsers.some((u) => u.email.toLowerCase() === e));
    if (missing.length) {
      console.error(`STOPPED: founder account not found: ${missing.join(", ")}. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }
    const keepUserIds = keepUsers.map((u) => u.id);
    const keepOrgIds = [...new Set(keepUsers.map((u) => u.organization_id).filter((x): x is string => !!x))];

    const tables = (await c.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1`,
    )).rows.map((r) => r.table_name as string);
    const unknown = tables.filter((t) => !KEEP_TABLES.has(t) && !TRIM_TABLES.has(t) && !EMPTY_TABLES.has(t));
    if (unknown.length) {
      console.error(`STOPPED: tables this script doesn't know: ${unknown.join(", ")}. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }
    const toEmpty = tables.filter((t) => EMPTY_TABLES.has(t));

    const paid = (await c.query(
      `SELECT count(*)::int AS n, coalesce(sum(amount), 0)::numeric AS rupees FROM payu_orders WHERE status = 'completed'`,
    )).rows[0] as { n: number; rupees: string };

    console.log(`Database: ${db}`);
    console.log(`Keeping ${keepUsers.length} accounts: ${keepUsers.map((u) => u.email).join(", ")}`);
    console.log(`Keeping ${keepOrgIds.length} workspaces (emptied).`);
    const userCount = Number((await c.query(`SELECT count(*) AS n FROM users`)).rows[0].n);
    const orgCount = Number((await c.query(`SELECT count(*) AS n FROM organizations`)).rows[0].n);
    console.log(`\nWill delete: ${userCount - keepUsers.length} accounts, ${orgCount - keepOrgIds.length} workspaces, and:`);
    let rows = 0;
    for (const t of toEmpty) {
      const n = Number((await c.query(`SELECT count(*) AS n FROM ${q(t)}`)).rows[0].n);
      rows += n;
      if (n) console.log(`  ${t.padEnd(24)} ${n}`);
    }
    console.log(`  ${"(total rows)".padEnd(24)} ${rows}`);
    console.log(`Completed payments in payu_orders: ${paid.n} (₹${paid.rupees})`);

    if (paid.n > 0 && !includePayments) {
      console.error(`\nSTOPPED: ${paid.n} completed payment(s) would be deleted. These can be needed for tax records.` +
        `\nTo delete them anyway, run again with --apply --include-payments. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }
    if (!apply) { console.log(`\nLook only: nothing was changed. Run again with --apply to delete.`); return; }

    await c.query("BEGIN");
    if (toEmpty.length) await c.query(`TRUNCATE ${toEmpty.map(q).join(", ")}`);
    await c.query(`DELETE FROM org_roles WHERE NOT (organization_id = ANY($1::varchar[]))`, [keepOrgIds]);
    const du = await c.query(`DELETE FROM users WHERE NOT (id = ANY($1::varchar[]))`, [keepUserIds]);
    const dorg = await c.query(`DELETE FROM organizations WHERE NOT (id = ANY($1::varchar[]))`, [keepOrgIds]);
    await c.query(
      `UPDATE users SET onboarding_complete = false, reset_token_hash = NULL, reset_token_expires_at = NULL WHERE id = ANY($1::varchar[])`,
      [keepUserIds],
    );
    await c.query(
      `INSERT INTO admin_audit_log (admin_user_id, action, target, reason, detail, created_at) VALUES ($1, 'wipe_production', 'all', $2, $3, now())`,
      [keepUserIds[0], "Founder asked to delete all users and start over (26 Nov 2026)",
        JSON.stringify({ usersDeleted: du.rowCount, workspacesDeleted: dorg.rowCount, rowsDeleted: rows, tablesEmptied: toEmpty.length })],
    );
    await c.query("COMMIT");
    console.log(`\nDone: ${du.rowCount} accounts, ${dorg.rowCount} workspaces and ${rows} other rows deleted. Everyone is signed out.`);
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    console.error(`FAILED, nothing was changed: ${(e as Error).message}`);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}

void main();
