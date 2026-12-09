import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

declare global {
  var __avellariPgPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString: connectionString || undefined,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 15_000,
    ssl: connectionString?.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : undefined,
  });
  try {
    attachDatabasePool(pool);
  } catch {
    // attachDatabasePool is a no-op outside Vercel Fluid compute
  }
  return pool;
}

export const pool = globalThis.__avellariPgPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalThis.__avellariPgPool = pool;
}

export const db = drizzle(pool, { schema });
export type DbClient = typeof db;
