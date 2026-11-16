import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // A request that cannot get a connection should fail in seconds, not hang until nginx's 300s timeout.
  connectionTimeoutMillis: 10_000,
});

// An idle client's error (network blip, server restart) is emitted on the pool;
// with no listener, Node treats it as fatal and the whole process dies.
pool.on("error", (err) => {
  console.error(JSON.stringify({ kind: "pg_pool_error", errorType: err?.name ?? "Error" }));
});

export const db = drizzle(pool, { schema });
