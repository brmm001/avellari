import { NextResponse } from "next/server";
import { getDatabaseConfigDiagnostics } from "@/db";
import { getActivePricingRule } from "@/lib/pricing-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbDiag = getDatabaseConfigDiagnostics();
  try {
    const rule = await getActivePricingRule();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      activePricingVersion: rule.versionNumber,
      hasDatabaseUrl: dbDiag.configured,
      envKeyUsed: dbDiag.envKeyUsed,
      targetHost: dbDiag.targetHost,
      hasStorageConfig: Boolean(
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_ENDPOINT_URL_S3
      ),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        hasDatabaseUrl: dbDiag.configured,
        envKeyUsed: dbDiag.envKeyUsed,
        targetHost: dbDiag.targetHost,
        reason: err instanceof Error ? err.message : "Database check failed",
      },
      { status: 200 }
    );
  }
}
