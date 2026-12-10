import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

declare global {
  var __avellariPgPool: Pool | undefined;
}

function resolveRawDatabaseUrl(): { raw?: string; envKeyUsed: string } {
  const candidates: Array<[string, string | undefined]> = [
    ["DATABASE_URL", process.env.DATABASE_URL],
    ["DATABASE_URL_UNPOOLED", process.env.DATABASE_URL_UNPOOLED],
    ["POSTGRES_URL", process.env.POSTGRES_URL],
    ["NEON_DATABASE_URL", process.env.NEON_DATABASE_URL],
  ];
  for (const [key, val] of candidates) {
    const stripped = (val || "").trim().replace(/^['"]+|['"]+$/g, "").trim();
    if (stripped.length > 0) {
      return { raw: stripped, envKeyUsed: key };
    }
  }
  return { raw: undefined, envKeyUsed: "NONE" };
}

function normalizeConnectionString(raw?: string): {
  connectionString?: string;
  useSsl: boolean;
  targetHost: string;
} {
  if (!raw || !raw.trim()) {
    return {
      connectionString: undefined,
      useSsl: false,
      targetHost: "unconfigured (defaults to 127.0.0.1:5432)",
    };
  }
  const trimmed = raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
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
  let targetHost = "unknown";
  try {
    const u = new URL(trimmed);
    u.searchParams.delete("channel_binding");
    cleaned = u.toString();
    targetHost = u.hostname || "unknown";
  } catch {
    cleaned = trimmed.replace(/([?&])channel_binding=[^&]*(&?)/, "$1");
  }

  return { connectionString: cleaned, useSsl: wantsSsl, targetHost };
}

export function getDatabaseConfigDiagnostics() {
  const { raw, envKeyUsed } = resolveRawDatabaseUrl();
  const { targetHost, useSsl } = normalizeConnectionString(raw);
  return {
    configured: Boolean(raw),
    envKeyUsed,
    targetHost,
    useSsl,
  };
}

function createPool(): Pool {
  const { raw, envKeyUsed } = resolveRawDatabaseUrl();
  const { connectionString, useSsl } = normalizeConnectionString(raw);
  if (!connectionString) {
    console.error(
      "[Avellari DB] Nenhuma variável DATABASE_URL/DATABASE_URL_UNPOOLED/POSTGRES_URL configurada! Configure DATABASE_URL no painel do Render/Vercel."
    );
  } else if (envKeyUsed !== "DATABASE_URL") {
    console.warn(`[Avellari DB] Usando fallback ${envKeyUsed} para conexão PostgreSQL.`);
  }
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
