import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, rateLimitBuckets } from "@/db/schema";
import { redactSensitiveForLog } from "@/lib/crypto";

export async function getRequestMetadata(): Promise<{
  ipAddress: string;
  userAgent: string;
}> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    const ipAddress =
      forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || "127.0.0.1";
    const userAgent = (h.get("user-agent") || "unknown").slice(0, 300);
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: "internal", userAgent: "internal" };
  }
}

export async function writeAuditLog(params: {
  actorUserId?: string | null;
  actorRole?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
  userAgent?: string;
}) {
  const meta =
    params.ipAddress && params.userAgent
      ? { ipAddress: params.ipAddress, userAgent: params.userAgent }
      : await getRequestMetadata();

  await db.insert(auditLogs).values({
    actorUserId: params.actorUserId ?? null,
    actorRole: params.actorRole ?? null,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    beforeJson: params.before ? redactSensitiveForLog(params.before) : null,
    afterJson: params.after ? redactSensitiveForLog(params.after) : null,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });
}

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + params.windowSeconds * 1000);

  try {
    const result = await db.execute<{ count: number; reset_at: Date }>(sql`
      INSERT INTO rate_limit_buckets (key, count, reset_at)
      VALUES (${params.key}, 1, ${nextReset})
      ON CONFLICT (key) DO UPDATE SET
        count = CASE
          WHEN rate_limit_buckets.reset_at <= NOW() THEN 1
          ELSE rate_limit_buckets.count + 1
        END,
        reset_at = CASE
          WHEN rate_limit_buckets.reset_at <= NOW() THEN ${nextReset}
          ELSE rate_limit_buckets.reset_at
        END
      RETURNING count, reset_at
    `);
    const row = result.rows[0];
    const count = Number(row?.count ?? 1);
    const resetAt = row?.reset_at ? new Date(row.reset_at) : nextReset;
    return {
      allowed: count <= params.limit,
      remaining: Math.max(0, params.limit - count),
      resetAt,
    };
  } catch {
    // Fail open if rate limit table isn't reachable so availability is preserved
    return { allowed: true, remaining: params.limit, resetAt: nextReset };
  }
}
