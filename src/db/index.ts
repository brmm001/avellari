import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

declare global {
  var __avellariPgPool: Pool | undefined;
}

function normalizeConnectionString(raw?: string): {
  connectionString?: string;
  useSsl: boolean;
} {
  if (!raw || !raw.trim()) {
    return { connectionString: undefined, useSsl: false };
  }
  const trimmed = raw.trim();
  const isLocal =
    trimmed.includes("localhost") || trimmed.includes("127.0.0.1");
  const wantsSsl =
    !isLocal &&
    (trimmed.includes("sslmode=") ||
      trimmed.includes(".neon.tech") ||
      trimmed.includes(".render.com") ||
      process.env.NODE_ENV === "production");

  // Strip channel_binding query param which can fail on some Node/pg builds
  let cleaned = trimmed;
  try {
    const u = new URL(trimmed);
    u.searchParams.delete("channel_binding");
    cleaned = u.toString();
  } catch {
    cleaned = trimmed.replace(/([?&])channel_binding=[^&]*(&?)/, "$1");
  }

  return { connectionString: cleaned, useSsl: wantsSsl };
}

function createPool(): Pool {
  const { connectionString, useSsl } = normalizeConnectionString(
    process.env.DATABASE_URL
  );
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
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
