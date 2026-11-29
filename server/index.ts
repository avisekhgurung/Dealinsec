import express, { type Request, Response, NextFunction } from "express";
import passport from "passport";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { db } from "./db";
import { sql } from "drizzle-orm";
import { setupGoogleAuth } from './googleAuth';
import { getSession } from './auth';
import { storage } from './storage';
import type { QuoteShareSnapshot } from '@shared/quoteShare';
import type { AgreementShareSnapshot } from '@shared/contractSign';
import { registerToolPages, toolSitemapPaths } from './tools';
import { registerBlogPages, blogSitemapPaths } from './blog';
import { registerCategoryPages, categorySitemapPaths } from './category-pages';
import { registerComparisonPages, comparisonSitemapPaths } from './comparison-pages';
import { llmsTxt } from './llms';
import { indexableSpaPaths } from './site-head';
import { DEAL_LINK_SINCE } from '@shared/deal-link-copy';
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH } from '@shared/indexnow';
import { registerLegacyRedirects } from './legacy-redirects';
// The ledger key only, from a module with no side effects. NEVER import
// script/migrate-money-minor-units.ts here: that bundles its CLI into the server.
import { MONEY_MINOR_UNITS_KEY } from '@shared/migration-keys';
import { useSecurityHeaders } from "./security-headers";

const app = express();

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

// Canonical host + scheme. Google indexed three variants of this site
// (http://, https://apex, https://www) as separate pages, splitting ranking
// signal. Force one canonical origin with 301s so link equity consolidates.
// Behind Cloudflare + Render, the real scheme/host arrive in x-forwarded-*.
const CANONICAL_HOST = process.env.CANONICAL_HOST || "www.dealinsec.com";

function canonicalRedirect(req: Request, res: Response, next: NextFunction) {
  // Only enforce in production and only for the real domain — never touch
  // localhost, Render's *.onrender.com health checks, or preview hosts.
  if (process.env.NODE_ENV !== "production") return next();

  const forwardedHost = (req.headers["x-forwarded-host"] as string) || req.headers.host || "";
  const host = forwardedHost.split(":")[0].toLowerCase();
  const proto = ((req.headers["x-forwarded-proto"] as string) || req.protocol || "https")
    .split(",")[0].trim();

  // Apex or bare domain → canonical host; any http → https. Leave unrelated
  // hosts (onrender.com, etc.) alone so infra keeps working.
  const isOurDomain = host === "dealinsec.com" || host === "www.dealinsec.com";
  const needsHostFix = isOurDomain && host !== CANONICAL_HOST;
  const needsProtoFix = isOurDomain && proto !== "https";

  if (needsHostFix || needsProtoFix) {
    return res.redirect(301, `https://${CANONICAL_HOST}${req.originalUrl}`);
  }
  return next();
}

// The first stack frame's location (file:line only, never the message: messages may hold page
// text or customer data) — enough to find a crash site in journalctl.
const frameOf = (e: unknown) =>
  ((e as Error)?.stack?.split("\n").find((l) => l.trimStart().startsWith("at ")) ?? "").trim().slice(0, 200);

// On Node 22 an unhandled rejection kills the process by default, so one forgotten await in any
// route would take the site down for every user. Log it and keep serving.
process.on("unhandledRejection", (e) => {
  console.error(JSON.stringify({ kind: "unhandled_rejection", errorType: (e as Error)?.name ?? typeof e, code: (e as NodeJS.ErrnoException)?.code, at: frameOf(e) }));
});
// A synchronous crash is genuinely fatal: leave one structured line for journalctl, then exit so
// systemd restarts the process clean rather than letting it limp on in an unknown state.
process.on("uncaughtException", (e) => {
  console.error(JSON.stringify({ kind: "uncaught_exception", errorType: (e as Error)?.name ?? "Error", code: (e as NodeJS.ErrnoException)?.code, at: frameOf(e) }));
  process.exit(1);
});

(async () => {
  useSecurityHeaders(app);
  app.use(canonicalRedirect);

  // Liveness probe. Deliberately dependency-free (no DB, session or auth) and
  // registered first, so it returns instantly and an external uptime pinger can
  // keep the Render free-tier instance from spinning down (~50s cold start
  // otherwise, which hurts crawling + first-visit UX). See keep-warm workflow /
  // cron-job.org. Not linked publicly, so it stays out of the sitemap.
  app.get("/healthz", (_req, res) => {
    res.set("Cache-Control", "no-store").type("text/plain").send("ok");
  });

  // Readiness probe: /healthz says the process answers; this says it can actually serve (the
  // database reachable) and whether any Client Radar run has been "running" suspiciously long —
  // the two failure modes a healthy-looking process hides. For the uptime pinger and journalctl.
  app.get("/healthz/deep", async (_req, res) => {
    const out: Record<string, unknown> = {};
    let ok = true;
    try {
      await db.execute(sql`select 1`);
      out.db = "ok";
    } catch {
      out.db = "fail";
      ok = false;
    }
    try {
      const r: any = await db.execute(
        sql`select coalesce(extract(epoch from (now() - min(created_at)))::int, 0) as age from prospect_runs where status = 'running'`,
      );
      out.oldestRunningRadarRunSeconds = Number((r.rows?.[0] as any)?.age ?? 0);
    } catch {
      out.oldestRunningRadarRunSeconds = null; // table not migrated yet: not a health failure
    }
    res.set("Cache-Control", "no-store").status(ok ? 200 : 503).json(out);
  });

  // robots.txt — allow crawling, point at the sitemap. App/API routes are not
  // linked publicly, so we don't need to disallow them for SEO.
  // Clients' private document links (/d/ the deal link and quotation, /s/ signing, /q/ older quotation links) are
  // capability URLs: never meant for a search index, so crawlers are asked to stay out (they also send noindex).
  // AI crawlers are welcome on the rest; /llms.txt is the plain-text brief for them.
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(
      `User-agent: *\nAllow: /\nDisallow: /d/\nDisallow: /s/\nDisallow: /q/\nDisallow: /api/\n\n# Plain-text brief for AI answer engines: https://${CANONICAL_HOST}/llms.txt\n\nSitemap: https://${CANONICAL_HOST}/sitemap.xml\n`,
    );
  });

  // IndexNow key file: proves to Bing and the other IndexNow engines that the submissions after each deploy come from
  // the site's owner (shared/indexnow.ts). Plain text, the key and nothing else.
  app.get(INDEXNOW_KEY_PATH, (_req, res) => {
    res.type("text/plain").set("Cache-Control", "public, max-age=86400").send(INDEXNOW_KEY);
  });

  // llms.txt — a factual brief for AI answer engines, generated from the page
  // registries (server/llms.ts) so it never lists a page that doesn't exist.
  app.get("/llms.txt", (_req, res) => {
    res.type("text/plain").send(llmsTxt(`https://${CANONICAL_HOST}`));
  });

  // sitemap.xml — the public, indexable pages only (the app itself is behind
  // auth and intentionally excluded).
  app.get("/sitemap.xml", (_req, res) => {
    const base = `https://${CANONICAL_HOST}`;
    // Entries are either a bare path or { loc, lastmod } — blog posts carry a
    // real last-modified date; a date that is invented (e.g. "today") would
    // teach Google to distrust the field, so tools/category pages omit it.
    // The homepage carries the prices, so its lastmod is the real day they last changed (PRICING.pricesFrom): the
    // signal that tells a crawler holding an older copy to come back.
    const entries: (string | { loc: string; lastmod?: string })[] = [
      // The homepage's lastmod is the day its content last really changed: the prices, or (CLIENT_FINDER_HIDDEN) the
      // day it became the one-link page.
      ...indexableSpaPaths().map((p) => (p === "/" ? { loc: p, lastmod: DEAL_LINK_SINCE } : p)),
      // /pricing redirects to the homepage while CLIENT_FINDER_HIDDEN is on, so it leaves the sitemap until it is a page again.
      ...([]),
      ...categorySitemapPaths(), ...comparisonSitemapPaths(), ...toolSitemapPaths(), ...blogSitemapPaths(),
    ];
    const urls = entries
      .map((e) => (typeof e === "string" ? { loc: e } : e))
      .map(
        ({ loc, lastmod }) =>
          `  <url>\n    <loc>${base}${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <changefreq>weekly</changefreq>\n  </url>`,
      )
      .join("\n");
    res
      .type("application/xml")
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  app.use(
    express.json({
      // Express's own default, stated so it is a decision: the largest honest JSON body is a lead
      // import chunk (500 rows), well under this.
      limit: "100kb",
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  app.use(express.urlencoded({ extended: false }));

  // Session must come before passport
  app.use(getSession());

  // Google OAuth
  setupGoogleAuth();
  app.use(passport.initialize());
  app.use(passport.session());

  app.get("/api/auth/google", (req: any, res, next) => {
    passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
  });
  app.get(
    "/api/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/?error=google_auth_failed" }),
    async (req: any, res) => {
      if (req.user) {
        (req.session as any).userId = req.user.id;
      }
      // New Google signups carry a marker so the client fires the GA4
      // sign_up conversion (Google was the untracked signup path).
      res.redirect(req.user?.isNewSignup ? "/?signup=google" : "/");
    }
  );

  // Keys whose values must never reach a log line. Response bodies routinely
  // carry customer PII (names, emails, phones, PAN/GST, bank details, signature
  // URLs, tokens); Render retains stdout, so logging them verbatim would create
  // a second, unprotected copy of customer data. Matched case-insensitively on
  // a normalised key so panNumber / pan_number / PAN all hit.
  const SENSITIVE_KEY = /(password|token|secret|otp|signature|apikey|authorization|cookie|session|pan|gst|aadhaar|account|ifsc|upi|email|phone|mobile|address|dob)/i;
  const MAX_LOG_CHARS = 400;

  function redact(value: unknown, depth = 0): unknown {
    if (value === null || value === undefined) return value;
    if (depth > 4) return "[deep]";
    if (Array.isArray(value)) {
      return value.length > 5
        ? [...value.slice(0, 5).map((v) => redact(v, depth + 1)), `…+${value.length - 5} more`]
        : value.map((v) => redact(v, depth + 1));
    }
    if (typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = SENSITIVE_KEY.test(k.replace(/[_\-\s]/g, "")) ? "[redacted]" : redact(v, depth + 1);
      }
      return out;
    }
    if (typeof value === "string" && value.length > 120) return `${value.slice(0, 120)}…`;
    return value;
  }

  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
        // Only failures carry a (redacted) body — success bodies are pure
        // customer data and add nothing a status code doesn't already say.
        if (capturedJsonResponse && res.statusCode >= 400) {
          let body: string;
          try {
            body = JSON.stringify(redact(capturedJsonResponse));
          } catch {
            body = "[unserialisable]";
          }
          if (body.length > MAX_LOG_CHARS) body = `${body.slice(0, MAX_LOG_CHARS)}…`;
          logLine += ` :: ${body}`;
        }

        log(logLine);
      }
    });

    next();
  });

  // Local uploads are served by GET /uploads/:name in server/routes.ts: the
  // app's own session plus an organization check. (This used to be a static
  // mount behind Passport's login flag, which email/password sessions never set
  // and which never checked the organization.)

  // Boot migration: brand_invoices.paid_at. Idempotent and additive, so it is
  // safe to run on every start. Done here rather than as a pre-push script
  // because the founder's network sometimes cannot reach the database at all —
  // the server always can, and the column must exist before the new code
  // serves its first request. Failure is logged loudly but never blocks boot.
  try {
    await db.execute(sql`ALTER TABLE brand_invoices ADD COLUMN IF NOT EXISTS paid_at timestamp`);
    log("boot migration: brand_invoices.paid_at ready");
  } catch (err) {
    console.error("BOOT MIGRATION FAILED (paid_at) — mark-paid will error until this runs:", err);
  }

  // Money + locale schema GATE — the server never migrates on boot.
  //
  // Dev and production share ONE Neon database (see .env), and every local
  // `npm run dev` boots this file. A boot-time migration therefore meant that
  // anyone starting a dev server without overriding DATABASE_URL would silently
  // multiply every production amount by 100. It also opened a deploy window
  // where the previous instance, still serving, read paise as rupees.
  //
  // So the migration is a deliberate, one-time operator step, run while the
  // live instance is stopped:
  //     npx tsx --env-file=.env script/migrate-money-minor-units.ts --apply
  // and boot only VERIFIES it happened. Fail closed: serving rupee-scaled rows
  // through minor-unit code shows every amount at 1/100th and, worse, writes
  // real paise into rupee rows that nobody can later tell apart. A refused boot
  // is recoverable; a mixed-unit money table is not.
  try {
    // Every column this build SELECTs that the migration adds. Checking only
    // users.country let through a database whose ledger key was claimed by an
    // earlier revision of the script, before it added the issued-currency
    // columns: the gate passed, then every contract and invoice read was a 500.
    // Read-only — information_schema, never DDL.
    const requiredColumns: readonly (readonly [table: string, column: string])[] = [
      ...["users", "organizations"].flatMap((table) =>
        ["country", "currency", "locale", "timezone"].map((column) => [table, column] as const)),
      ["contracts", "currency"],
      ["brand_invoices", "currency"],
    ];
    // Scoped to current_schema(), the schema the migration's DDL writes into
    // (its statements are unqualified). Without it a same-named table in any
    // other schema that happened to have a `currency` column satisfied the gate.
    const presentCols = await db.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name IN ('users', 'organizations', 'contracts', 'brand_invoices')
        AND column_name IN ('country', 'currency', 'locale', 'timezone')`);
    const present = new Set(
      (presentCols.rows ?? []).map((r: any) => `${r.table_name}.${r.column_name}`),
    );
    const missingColumns = requiredColumns
      .map(([table, column]) => `${table}.${column}`)
      .filter((name) => !present.has(name));
    // Unqualified, like the migration's CREATE TABLE and the SELECT below, so
    // all three resolve the ledger through the same search_path. A hardcoded
    // 'public.' could find a different table than the one the SELECT reads.
    const ledger = await db.execute(sql`
      SELECT to_regclass('app_migrations') IS NOT NULL AS present`);
    const ledgerPresent = Boolean((ledger.rows?.[0] as any)?.present);
    let moneyMigrated = false;
    if (ledgerPresent) {
      const row = await db.execute(sql`
        SELECT 1 FROM app_migrations WHERE key = ${MONEY_MINOR_UNITS_KEY}`);
      moneyMigrated = (row.rows?.length ?? 0) > 0;
    }
    if (missingColumns.length || !moneyMigrated) {
      console.error(
        (moneyMigrated
          // Money is already in minor units; only additive columns are absent.
          // Re-running the script adds them and leaves the amounts alone (the
          // ledger key makes the money step a no-op).
          ? `REFUSING TO SERVE: this database is missing ${missingColumns.join(", ")}, which this build ` +
            "reads on every request. Run once (additive, safe to repeat):\n"
          : "REFUSING TO SERVE: this database has not been migrated to minor-unit money " +
            "and locale columns. This build reads amounts in paise/cents; the database " +
            "still holds whole rupees" +
            (missingColumns.length ? ` (missing ${missingColumns.join(", ")})` : "") +
            ". Stop the live instance, then run once:\n") +
        "    npx tsx --env-file=.env script/migrate-money-minor-units.ts --apply\n" +
        "(If you are a developer seeing this locally, you are probably pointed at the " +
        "shared production database — set DATABASE_URL to your local test DB.)",
      );
      process.exit(1);
    }
    log("schema gate: money in minor units and locale columns present");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the money/locale schema:", err);
    process.exit(1);
  }

  // Audience schema GATE — same fail-closed rule as above, for the two additive
  // columns this build reads (organizations.audience, deals.brand_terms).
  // Drizzle selects every declared column, so a database without them would
  // fail every organization and deal read. Refusing to boot instead means the
  // previous instance keeps serving until the operator has run the script.
  // Read-only — information_schema, never DDL.
  try {
    const audienceColumns = await db.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND ((table_name = 'organizations' AND column_name = 'audience')
          OR (table_name = 'deals' AND column_name = 'brand_terms'))`);
    const havePair = new Set(
      (audienceColumns.rows ?? []).map((r: any) => `${r.table_name}.${r.column_name}`),
    );
    const missingAudience = ["organizations.audience", "deals.brand_terms"].filter((n) => !havePair.has(n));
    if (missingAudience.length) {
      console.error(
        `REFUSING TO SERVE: this database is missing ${missingAudience.join(", ")}, which this build ` +
          "reads on every request. Run once (additive, safe to repeat):\n" +
          "    npx tsx --env-file=.env script/migrate-audience.ts\n" +
          "(If you are a developer seeing this locally, you are probably pointed at the " +
          "shared production database — set DATABASE_URL to your local test DB.)",
      );
      process.exit(1);
    }
    log("schema gate: audience columns present");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the audience schema:", err);
    process.exit(1);
  }

  // Engagement schema GATE — the same fail-closed rule, for the three deal columns this build reads
  // (deals.engagement_model, service_category, engagement_terms). Drizzle selects every declared column, so a
  // database without them would fail every deal read; the previous instance keeps serving instead.
  try {
    const engagementColumns = await db.execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'deals'
        AND column_name IN ('engagement_model', 'service_category', 'engagement_terms')`);
    const have = new Set((engagementColumns.rows ?? []).map((r: any) => r.column_name));
    const missing = ["engagement_model", "service_category", "engagement_terms"].filter((n) => !have.has(n)).map((n) => `deals.${n}`);
    if (missing.length) {
      console.error(
        `REFUSING TO SERVE: this database is missing ${missing.join(", ")}, which this build reads on every deal. ` +
          "Run once (additive, safe to repeat):\n    npx tsx --env-file=.env script/migrate-engagement.ts\n" +
          "(If you are a developer seeing this locally, you are probably pointed at the shared production database.)",
      );
      process.exit(1);
    }
    log("schema gate: engagement columns present");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the engagement schema:", err);
    process.exit(1);
  }

  // One-link deal GATE — the same fail-closed rule for the eight additive columns (script/migrate-deal-link.ts).
  // Drizzle selects every declared column, so a database without them would fail every deal and organization read;
  // the previous instance keeps serving instead.
  try {
    const want = [
      "organizations.upi_id", "organizations.payee_name", "organizations.payment_link",
      "deals.advance_percent", "deals.client_phone", "deals.advance_claimed_at", "deals.advance_received_at",
      "deals.advance_claim_ref",
    ];
    const cols = await db.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name IN ('organizations', 'deals')
        AND column_name IN ('upi_id', 'payee_name', 'payment_link', 'advance_percent', 'client_phone', 'advance_claimed_at', 'advance_received_at', 'advance_claim_ref')`);
    const have = new Set((cols.rows ?? []).map((r: any) => `${r.table_name}.${r.column_name}`));
    const missing = want.filter((n) => !have.has(n));
    if (missing.length) {
      console.error(
        `REFUSING TO SERVE: this database is missing ${missing.join(", ")}, which this build reads on every deal. ` +
          "Run once (additive, safe to repeat):\n    bash script/prod-migrate.sh script/migrate-deal-link.ts\n" +
          "(If you are a developer seeing this locally, you are probably pointed at the shared production database.)",
      );
      process.exit(1);
    }
    log("schema gate: deal link columns present");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the deal link schema:", err);
    process.exit(1);
  }

  // Credits schema GATE — the same fail-closed rule, for the additive columns this build reads on hot paths:
  // users.is_platform_admin (every auth read), and funded_by on prospect_runs / lead_messages / channel_messages
  // (every Client Radar and outreach read). Drizzle selects every declared column, so a database without them would
  // 500 those requests; the previous instance keeps serving instead. The credit tables themselves are checked where
  // they are used, not here, so a database that ran the script is all this asks for.
  try {
    const creditColumns = await db.execute(sql`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND ((table_name = 'users' AND column_name = 'is_platform_admin')
          OR (table_name IN ('prospect_runs', 'lead_messages', 'channel_messages') AND column_name = 'funded_by'))`);
    const have = new Set((creditColumns.rows ?? []).map((r: any) => `${r.table_name}.${r.column_name}`));
    const wanted = ["users.is_platform_admin", "prospect_runs.funded_by", "lead_messages.funded_by", "channel_messages.funded_by"];
    const missingCredit = wanted.filter((n) => !have.has(n));
    if (missingCredit.length) {
      console.error(
        `REFUSING TO SERVE: this database is missing ${missingCredit.join(", ")}, which this build reads. ` +
          "Run once (additive, safe to repeat):\n    npx tsx --env-file=.env script/migrate-credits.ts\n" +
          "(If you are a developer seeing this locally, you are probably pointed at the shared production database.)",
      );
      process.exit(1);
    }
    log("schema gate: credit columns present");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the credits schema:", err);
    process.exit(1);
  }

  // Link credits GATE — the same fail-closed rule. Every new deal link spends a 'link' credit, which the credit_lots /
  // credit_packs CHECK constraints refuse until script/migrate-link-credits.ts has widened them: without this gate a
  // build on an unmigrated database would answer every new link with an error. Read-only (pg_constraint).
  try {
    const r = await db.execute(sql`
      SELECT c.conname, pg_get_constraintdef(c.oid) AS def FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = current_schema() AND c.conname IN ('credit_lots_kind_ck', 'credit_packs_kind_ck')`);
    const ok = new Set((r.rows ?? []).filter((x: any) => String(x.def).includes("'link'")).map((x: any) => String(x.conname)));
    const missingLink = ["credit_lots_kind_ck", "credit_packs_kind_ck"].filter((n) => !ok.has(n));
    if (missingLink.length) {
      console.error(
        `REFUSING TO SERVE: ${missingLink.join(", ")} does not allow link credits yet, which this build spends on every new deal link. ` +
          "Run once (safe to repeat):\n    bash script/prod-migrate.sh script/migrate-link-credits.ts\n" +
          "(If you are a developer seeing this locally, you are probably pointed at the shared production database.)",
      );
      process.exit(1);
    }
    log("schema gate: link credits ready");
  } catch (err) {
    console.error("REFUSING TO SERVE: could not verify the link credits schema:", err);
    process.exit(1);
  }

  // Billing configuration (allowance overrides, warn threshold, credit costs): loaded once before serving, then kept
  // fresh in the background. A failed load leaves the environment/code defaults in force (the pre-credits behaviour).
  await (await import("./billing/config-store")).primeBillingConfig();

  const httpServer = await registerRoutes(app);

  // Public server-rendered SEO/tool pages — MUST be registered before the SPA
  // catch-all (serveStatic / setupVite) so /tools/* and /blog/* return real
  // crawlable HTML instead of the SPA shell. Retired-page redirects go first
  // so a removed path can never fall through to a param route.
  registerLegacyRedirects(app);
  registerToolPages(app);
  registerBlogPages(app);
  registerCategoryPages(app);
  registerComparisonPages(app);
  // The price is on the homepage (link credits, shared/link-credits.ts): /pricing goes to that section.
  // Permanent: the separate pricing page is gone for good, so its search history moves to the homepage (SEO audit, 29 Nov 2026).
  app.get("/pricing", (_req, res) => res.redirect(301, "/#pricing"));

  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // One structured line for journalctl (type and route only, never the message: it may hold
    // customer data). The old version rethrew after responding, which handed the error to
    // Express's final handler — an unstructured stack dump and a destroyed socket.
    if (status >= 500) {
      console.error(JSON.stringify({ kind: "route_error", method: req.method, path: req.path, status, errorType: err?.name ?? "Error" }));
    }
    if (!res.headersSent) res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    // A client's link (/d/, /q/, /s/) gets a link preview naming who it is from (server/link-preview.ts), read from the
    // frozen share snapshot the client sees. A revoked or unknown link gets the generic preview.
    serveStatic(app, undefined, undefined, {
      linkPreview: async (kind, token) => {
        if (kind === "agreement") {
          const contract = await storage.getContractByShareToken(token);
          const snap = contract && !contract.clientShareRevokedAt ? (contract.clientSignShareSnapshot as AgreementShareSnapshot | null) : null;
          return snap ? { issuerName: snap.issuerName, title: snap.contractName } : null;
        }
        const quote = await storage.getQuoteByShareToken(token);
        const snap = quote && !quote.shareRevokedAt ? (quote.shareSnapshot as QuoteShareSnapshot | null) : null;
        return snap ? { issuerName: snap.issuerName, title: snap.dealTitle } : null;
      },
    });
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  const isProduction = process.env.NODE_ENV === "production";
  const host = isProduction ? "0.0.0.0" : "127.0.0.1";
  const listenOptions: any = { port, host };

  httpServer.listen(
    listenOptions,
    () => {
      log(`serving on ${host}:${port}`);
      // Said at every start, so a build that lost the assistant's how-to files is seen at once (it logs its own error too).
      import("./copilot/knowledge").then((m) => { const k = m.knowledgeStatus(); log(`assistant knowledge: ${k.howTo} how-to files loaded${k.howTo ? "" : " — NONE FOUND, the assistant is answering from the product facts only"}`); }).catch(() => {});
    },
  );
})();
