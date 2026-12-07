/**
 * Sample data for the ONE account on the hosted demo copy (demo.dealinsec.com), so the screens are not empty when the
 * product is shown: a leads pipeline with follow-ups, and a Deal Suite set (quotation, signed agreements, an overdue
 * invoice, a paid one). Every company is made up, and every website and email ends in ".example", an address that
 * can never belong to anyone.
 *
 *   DATABASE_URL=<demo database> npx tsx script/demo-account-data.mts            dry run: runs everything, keeps nothing
 *   DATABASE_URL=<demo database> npx tsx script/demo-account-data.mts --apply    write it
 *   DATABASE_URL=<demo database> npx tsx script/demo-account-data.mts --reset --apply    remove what this script added
 *
 * It refuses any database not named dealinsec_demo (or the local rehearsal copy), and any database that does not have
 * exactly one account. It never touches the account itself (no profile, password, plan or bank detail), never touches
 * a row it did not add (rows are found by the made-up names below), and does nothing when its rows are already there.
 * Leads are saved as source "manual": they are examples typed in by hand, not something the AI found. Real AI results
 * come from running a search in the app.
 *
 * Amounts are MINOR units (paise), like every money column (script/local-db-guard.ts inr()).
 */
import pg from "pg";
import { inr, requireMinorUnitMoney } from "./local-db-guard.ts";

const SCRIPT = "demo-account-data.mts";
const ALLOWED_DATABASES = ["dealinsec_demo", "dealinsec_demo_rehearsal"];
const apply = process.argv.includes("--apply");
const reset = process.argv.includes("--reset");

// A drawn squiggle, so a signed sample agreement shows a signature. It is nobody's real signature.
const SIG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAABQCAYAAAAnSfh8AAAB60lEQVR42u3cu1XEMBAFUIsaiCmHoimHmB4gJYHDGn3mc28Ku8caz7Nlr+XrAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACApYYSPOb55fXzt79/vL+pKQKcJbDCfG4/qK8A3wruT41z5zPMO2B2rLOm+kMT3WkKZ4z5wf1ev0f/X4AFN9z3mhqbAWmkTSET4r0zlJ/CXK3uQ3D3Bqt7kE9cWlS+nBn/LUzmQpwKU9cQnx53xSCPGcXIWIQI25+9hlkPWJWCPDo2YKTtrh7iyLONCkEe3Row4vZWDXGWcWUO8uiyo6Jfd1a7Ls54UMoY5Om37SMOOEs4KoS44hgij2XJb51Rr3Myngmy3luoNouIGuhRufEyX1u6t5D/Ge0ddRhVd2SFhsp4E6jrb9plAhxhh1ZqqMhj8XjoeU8rvvTRVSPCG7OWwnv1fhZ6Z5iqN1Sk8XWcMrddzLBjZ3c5G0R7llh4m6xGWrnju99AsQBDgFMevS3L2zd+U2YBntZ4XlXjJQQcXtB/J4SCe252o9YCPPUNhJppTegEV4CXBlkzzX2xm9fgrn3F7Y46CoTmuzItuL8OPUTjDEyqJXIRnvoyCxDg1tM34RFg4REgBNjZB9KtBxYgAAAAAAAAAAAAAAAAKOQLvFfIMUpzWKwAAAAASUVORK5CYII=";

/* ── the made-up companies ─────────────────────────────────────────────────────────────────────────────────────── */
const DEAL_BRANDS = ["Saffron Reel Media", "Uplift Learning Hub", "Greenleaf Courtyard Cafe", "Quickship Apps Pvt Ltd", "Sunrise Trail Ventures"];

type Stage = "new" | "researching" | "qualified" | "contacted" | "replied" | "meeting" | "proposal" | "won" | "lost";
interface LeadSeed {
  company: string; site: string; industry: string; location: string; size: string; stage: Stage; valueRupees: number;
  fit: string; contact?: [name: string, role: string]; ageDays: number; note?: string; lostReason?: string;
  /** [title, kind, due in days from today (negative = overdue), done?] */
  tickets?: [string, "intro" | "follow_up" | "research" | "meeting" | "proposal" | "other", number, boolean?][];
}
const LEADS: LeadSeed[] = [
  { company: "Northwind Freight Lines", site: "northwindfreight.example", industry: "Logistics", location: "Pune", size: "40-60 people", stage: "proposal", valueRupees: 180000, ageDays: 21,
    fit: "Regional freight company with an old booking site that does not work on phones. Wants a rebuild with online quote requests.",
    contact: ["Rohan Kulkarni", "Operations Head"], note: "Sent the proposal for the 6-page rebuild. They asked for a phased payment plan.",
    tickets: [["Follow up on the proposal", "proposal", 2], ["Send the first email", "intro", -18, true]] },
  { company: "Marigold Bakehouse", site: "marigoldbakehouse.example", industry: "Food and beverage", location: "Darjeeling", size: "10-20 people", stage: "meeting", valueRupees: 60000, ageDays: 14,
    fit: "Three outlets and no online ordering. Owner wants a menu site and Instagram templates before the festive season.",
    contact: ["Pema Lhamu", "Owner"], note: "Call booked. She wants to see two earlier bakery projects.",
    tickets: [["Video call with the owner", "meeting", 1]] },
  { company: "Kestrel Fitness Studio", site: "kestrelfitness.example", industry: "Fitness", location: "Kolkata", size: "10-20 people", stage: "replied", valueRupees: 45000, ageDays: 11,
    fit: "Boutique studio taking bookings over phone calls. A class booking page would save their front desk hours every week.",
    contact: ["Ananya Bose", "Studio Manager"], note: "Replied: interested, asked for a rough price before a call.",
    tickets: [["Reply with a rough price", "follow_up", 0]] },
  { company: "Bluepeak Dental Care", site: "bluepeakdental.example", industry: "Healthcare", location: "Siliguri", size: "5-10 people", stage: "contacted", valueRupees: 35000, ageDays: 9,
    fit: "Clinic site has no appointment form and lists an old phone number. Good fit for a one-page rebuild.",
    contact: ["Dr. Tashi Sherpa", "Clinic Owner"],
    tickets: [["Second follow-up: no reply to the first email", "follow_up", -1]] },
  { company: "Harbour and Finch Interiors", site: "harbourfinch.example", industry: "Interior design", location: "Bengaluru", size: "20-30 people", stage: "qualified", valueRupees: 120000, ageDays: 6,
    fit: "Strong project photos, weak website: no case studies and no enquiry form. Budget likely, since they advertise on Instagram.",
    contact: ["Meera Nair", "Founder"],
    tickets: [["Write the first message", "intro", 0]] },
  { company: "Lumen Coaching Academy", site: "lumencoaching.example", industry: "Education", location: "Guwahati", size: "20-40 people", stage: "researching", valueRupees: 75000, ageDays: 4,
    fit: "Coaching centre with two branches. Still checking who decides on marketing spend.",
    tickets: [["Find out who handles marketing", "research", 3]] },
  { company: "Tidewater Travel Co", site: "tidewatertravel.example", industry: "Travel", location: "Goa", size: "10-15 people", stage: "new", valueRupees: 50000, ageDays: 1,
    fit: "Tour operator; a past client mentioned they want a new brochure site." },
  { company: "Uplift Learning Hub", site: "upliftlearninghub.example", industry: "Education", location: "Mumbai", size: "30-50 people", stage: "won", valueRupees: 80000, ageDays: 30,
    fit: "Online learning company. Website redesign, six pages. Signed.",
    contact: ["Karan Mehta", "Head of Growth"], note: "Agreed on 50% advance on signing, balance on handover." },
  { company: "Copperline Hardware", site: "copperlinehardware.example", industry: "Retail", location: "Jaipur", size: "15-25 people", stage: "lost", valueRupees: 40000, ageDays: 25,
    fit: "Hardware shop that asked about an online catalogue.", contact: ["Vikram Rathore", "Proprietor"], lostReason: "Decided to build it with an in-house person." },
];
/** The stages a lead passed through, in order, to reach where it is (shared/leads.ts MOVES; "won" is the conversion). */
const PATH: Record<Stage, Stage[]> = {
  new: [], researching: ["researching"], qualified: ["qualified"], contacted: ["qualified", "contacted"],
  replied: ["qualified", "contacted", "replied"], meeting: ["qualified", "contacted", "replied", "meeting"],
  proposal: ["qualified", "contacted", "replied", "meeting", "proposal"],
  won: ["qualified", "contacted", "replied", "proposal"], lost: ["qualified", "contacted", "lost"],
};

const deliv = (rows: [string, string, number, string, string?][]) =>
  JSON.stringify(rows.map(([platform, contentType, quantity, frequency, notes], i) => ({ id: `demo${i + 1}`, platform, contentType, quantity, frequency, notes: notes ?? "" })));
const line = (description: string, quantity: number, rateRupees: number, hsnSac?: string) =>
  ({ description, ...(hsnSac ? { hsnSac } : {}), quantity, rateMinor: inr(rateRupees), amountMinor: inr(rateRupees * quantity) });

function refuse(msg: string): never { console.error(`REFUSING: ${msg}`); process.exit(1); }

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  let dbName = "";
  try { dbName = decodeURIComponent(new URL(url).pathname.replace(/^\//, "")); } catch { refuse("DATABASE_URL is missing or not a connection string."); }
  if (!ALLOWED_DATABASES.includes(dbName)) refuse(`this script only writes to the demo copy's database (${ALLOWED_DATABASES[0]}), not "${dbName}".`);

  const pool = new pg.Pool({ connectionString: url });
  const c = await pool.connect();
  try {
    if ((await c.query("select current_database() as d")).rows[0].d !== dbName) refuse("connected to a different database than the one named.");
    await requireMinorUnitMoney(c, SCRIPT);
    const users = (await c.query(`SELECT id, email, first_name, last_name, organization_id FROM users`)).rows;
    if (users.length !== 1) refuse(`expected exactly one account on the demo copy, found ${users.length}.`);
    const u = users[0];
    if (!u.organization_id) refuse("the account has no workspace yet.");
    const UID: string = u.id, ORG: string = u.organization_id, EMAIL: string = u.email;
    const NAME = [u.first_name, u.last_name].filter(Boolean).join(" ") || EMAIL.split("@")[0];
    const leadNames = LEADS.map((l) => l.company);

    const have = {
      deals: Number((await c.query(`SELECT count(*) FROM deals WHERE user_id=$1 AND brand_name = ANY($2)`, [UID, DEAL_BRANDS])).rows[0].count),
      leads: Number((await c.query(`SELECT count(*) FROM leads WHERE organization_id=$1 AND company_name = ANY($2)`, [ORG, leadNames])).rows[0].count),
    };

    await c.query("BEGIN");
    if (reset) {
      const leadIds = (await c.query(`SELECT id FROM leads WHERE organization_id=$1 AND company_name = ANY($2)`, [ORG, leadNames])).rows.map((r) => r.id);
      for (const t of ["lead_events", "lead_tickets", "lead_claims"]) await c.query(`DELETE FROM ${t} WHERE organization_id=$1 AND lead_id = ANY($2)`, [ORG, leadIds]);
      await c.query(`DELETE FROM leads WHERE organization_id=$1 AND id = ANY($2)`, [ORG, leadIds]);
      const dealIds = (await c.query(`SELECT id FROM deals WHERE user_id=$1 AND brand_name = ANY($2)`, [UID, DEAL_BRANDS])).rows.map((r) => r.id);
      await c.query(`DELETE FROM brand_invoices WHERE user_id=$1 AND deal_id = ANY($2)`, [UID, dealIds]);
      await c.query(`DELETE FROM contracts WHERE user_id=$1 AND deal_id = ANY($2)`, [UID, dealIds]);
      await c.query(`DELETE FROM quotes WHERE user_id=$1 AND deal_id = ANY($2)`, [UID, dealIds]);
      await c.query(`DELETE FROM deals WHERE user_id=$1 AND id = ANY($2)`, [UID, dealIds]);
      console.log(`Reset: ${dealIds.length} sample deal(s) and ${leadIds.length} sample lead(s) with their documents and history.`);
    } else {
      if (have.deals || have.leads) { await c.query("ROLLBACK"); console.log(`Already there (${have.deals} sample deals, ${have.leads} sample leads). Nothing changed. Use --reset --apply to remove them first.`); return; }

      /* ── Deal Suite ────────────────────────────────────────────────────────────────────────────────────────── */
      const deal = async (brand: string, title: string, rupees: number, startIn: number, endIn: number, status: string, type: string, deliverables: string, terms: string | null) =>
        (await c.query(
          `INSERT INTO deals (user_id,organization_id,brand_name,deal_title,deal_amount,start_date,end_date,status,deal_type,deliverables,custom_terms)
           VALUES ($1,$2,$3,$4,$5,(CURRENT_DATE+$6::int)::text,(CURRENT_DATE+$7::int)::text,$8,$9,$10::jsonb,$11) RETURNING id`,
          [UID, ORG, brand, title, inr(rupees), startIn, endIn, status, type, deliverables, terms])).rows[0].id as number;
      const contract = async (dealId: number, brand: string, name: string, rupees: number, startIn: number, endIn: number, signedIn: number) =>
        (await c.query(
          `INSERT INTO contracts (user_id,organization_id,deal_id,brand_name,contract_name,contract_value,start_date,end_date,status,signed_date,signed_by_brand,signer_user_id,signer_name,signature_url)
           VALUES ($1,$2,$3,$4,$5,$6,(CURRENT_DATE+$7::int)::text,(CURRENT_DATE+$8::int)::text,'Signed',(CURRENT_DATE+$9::int)::text,true,$1,$10,$11) RETURNING id`,
          [UID, ORG, dealId, brand, name, inr(rupees), startIn, endIn, signedIn, NAME, SIG])).rows[0].id as number;

      // Overdue: signed deal, the advance invoice is 6 days late.
      const saffron = await deal("Saffron Reel Media", "Brand film and social campaign: Q3", 65000, -20, 40, "Active", "Video & Photo",
        deliv([["Video", "Brand film: 90s hero cut", 1, "One-time", "Includes two revision rounds"], ["Social", "Cutdowns for Instagram and YouTube", 6, "One-time"]]),
        "50% advance to confirm the campaign\nBalance within 7 days of final delivery");
      const saffronContract = await contract(saffron, "Saffron Reel Media", "Saffron Reel Media: Q3 campaign", 65000, -20, 40, -18);
      await c.query(
        `INSERT INTO brand_invoices (user_id,organization_id,invoice_number,invoice_date,due_date,deal_id,contract_id,brand_name,influencer_name,influencer_email,deal_amount,invoice_type,notes,line_items,status)
         VALUES ($1,$2,'INV-DEMO-0101',(CURRENT_DATE-16)::text,(CURRENT_DATE-6)::text,$3,$4,'Saffron Reel Media',$5,$6,$7,'advance','Advance as per agreement: 50% to begin production.',$8::jsonb,'Unpaid')`,
        [UID, ORG, saffron, saffronContract, NAME, EMAIL, inr(32500), JSON.stringify([line("Campaign advance (50%), as per agreement", 1, 32500, "998361")])]);

      // Ready to invoice: signed agreement, nothing billed yet. The won lead below points at this deal.
      const uplift = await deal("Uplift Learning Hub", "Website redesign: 6 pages", 80000, -5, 55, "Signed", "Design",
        deliv([["Design", "Homepage design: desktop and mobile", 1, "One-time"], ["Design", "Inner page designs", 5, "One-time"], ["Development", "Build, QA and handover", 1, "One-time"]]),
        "50% advance on signing\nBalance on handover");
      await contract(uplift, "Uplift Learning Hub", "Uplift Learning Hub: website redesign", 80000, -5, 55, -2);

      // Finished and paid, so the history is not empty.
      const greenleaf = await deal("Greenleaf Courtyard Cafe", "Brand identity and menu design", 120000, -90, -30, "Completed", "Design",
        deliv([["Design", "Logo, brand kit and menu design", 1, "One-time"]]), null);
      await c.query(
        `INSERT INTO brand_invoices (user_id,organization_id,invoice_number,invoice_date,due_date,deal_id,brand_name,influencer_name,influencer_email,deal_amount,invoice_type,notes,line_items,status,paid_at)
         VALUES ($1,$2,'INV-DEMO-0097',(CURRENT_DATE-35)::text,(CURRENT_DATE-20)::text,$3,'Greenleaf Courtyard Cafe',$4,$5,$6,'final','Final settlement. Thank you!',$7::jsonb,'Paid',now()-interval '22 days')`,
        [UID, ORG, greenleaf, NAME, EMAIL, inr(120000), JSON.stringify([line("Brand identity and menu design: full scope", 1, 120000)])]);

      // Terms that trip the protection check.
      await deal("Quickship Apps Pvt Ltd", "App build: as discussed", 300000, 0, 60, "Pending", "Development",
        deliv([["Development", "Mobile app: full scope", 1, "One-time"]]),
        "Work as per project requirement with unlimited revisions until satisfaction. Payment will be released after our client pays us. Balance within 30 days. Advance 50% and remaining within 7 days. Retention of 10% applies.");

      // Fresh pipeline: a pending deal with a draft quotation.
      const sunrise = await deal("Sunrise Trail Ventures", "Brand refresh: logo and social kit", 45000, 0, 30, "Pending", "Design",
        deliv([["Design", "Logo refresh, brand kit and social templates", 1, "One-time"]]), null);
      await c.query(`INSERT INTO quotes (user_id,organization_id,deal_id,version,status) VALUES ($1,$2,$3,1,'draft')`, [UID, ORG, sunrise]);

      /* ── Leads ─────────────────────────────────────────────────────────────────────────────────────────────── */
      const at = (daysAgo: number) => `now() - make_interval(secs => ${Math.round(daysAgo * 86400)})`;   // a number we computed, never user text
      for (const l of LEADS) {
        const steps = PATH[l.stage];
        // The lead reached its stage a third of the way back to today; each earlier stage is spaced evenly before it.
        const reached = l.ageDays / 3;
        const stepAt = (i: number) => l.ageDays - ((l.ageDays - reached) * (i + 1)) / Math.max(steps.length, 1);
        const id = (await c.query(
          `INSERT INTO leads (organization_id,owner_user_id,company_name,website,domain,industry,location,size_hint,source,status,status_changed_at,fit_summary,est_value_minor,currency,
             contact_name,contact_role,contact_email,contact_source,lost_reason,converted_deal_id,created_at,updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'manual',$9,${at(steps.length ? reached : l.ageDays)},$10,$11,'INR',$12,$13,$14,$15,$16,$17,${at(l.ageDays)},${at(steps.length ? reached : l.ageDays)}) RETURNING id`,
          [ORG, UID, l.company, `https://${l.site}`, l.site, l.industry, l.location, l.size, l.stage, l.fit, inr(l.valueRupees),
            l.contact?.[0] ?? null, l.contact?.[1] ?? null, l.contact ? `hello@${l.site}` : null, l.contact ? "Sample data: made-up contact" : null,
            l.lostReason ?? null, l.stage === "won" ? uplift : null])).rows[0].id as number;
        const event = (kind: string, data: unknown, daysAgo: number) =>
          c.query(`INSERT INTO lead_events (lead_id,organization_id,kind,data,actor,actor_user_id,created_at) VALUES ($1,$2,$3,$4::jsonb,'user',$5,${at(daysAgo)})`, [id, ORG, kind, JSON.stringify(data), UID]);
        await event("created", { source: "manual" }, l.ageDays);
        let from: Stage = "new";
        for (let i = 0; i < steps.length; i++) { await event("status_changed", { from, to: steps[i] }, stepAt(i)); from = steps[i]; }
        if (l.stage === "won") await event("converted", { dealId: uplift }, reached);
        if (l.note) await event("note", { text: l.note }, Math.max(reached - 0.2, 0.05));
        for (const [title, kind, dueIn, done] of l.tickets ?? []) {
          const made = Math.min(l.ageDays, Math.max(reached, -dueIn + 1));
          const t = (await c.query(
            `INSERT INTO lead_tickets (lead_id,organization_id,title,kind,status,due_at,created_by,done_at,created_at)
             VALUES ($1,$2,$3,$4,$5,date_trunc('day', now()) + make_interval(days => $6::int, hours => 11),'user',${done ? at(Math.max(-dueIn - 0.5, 0.1)) : "NULL"},${at(made)}) RETURNING id`,
            [id, ORG, title, kind, done ? "done" : "open", dueIn])).rows[0].id as number;
          await event("ticket_created", { ticketId: t, kind }, made);
          if (done) await event("ticket_done", { ticketId: t, status: "done" }, Math.max(-dueIn - 0.5, 0.1));
        }
      }
      console.log(`Sample data for ${NAME}'s workspace: ${DEAL_BRANDS.length} deals (2 signed agreements, 2 invoices, 1 draft quotation) and ${LEADS.length} leads with history and follow-ups.`);
    }
    if (apply) { await c.query("COMMIT"); console.log("Written."); }
    else { await c.query("ROLLBACK"); console.log("Dry run: everything above ran without error and was rolled back. Add --apply to keep it."); }
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error("Failed, nothing changed:", (e as Error).message); process.exit(1); });
