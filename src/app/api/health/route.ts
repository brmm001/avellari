import { NextResponse } from "next/server";
import { getDatabaseConfigDiagnostics } from "@/db";
import { getCryptoConfigDiagnostics } from "@/lib/crypto";
import { getActivePricingRule } from "@/lib/pricing-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbDiag = getDatabaseConfigDiagnostics();
  const cryptoDiag = getCryptoConfigDiagnostics();
  try {
    const rule = await getActivePricingRule();
    return NextResponse.json({
      status:
        cryptoDiag.hasEncryptionKey && cryptoDiag.hasSessionHmacSecret
          ? "ok"
          : "config_missing",
      database: "connected",
      activePricingVersion: rule.versionNumber,
      hasDatabaseUrl: dbDiag.configured,
      envKeyUsed: dbDiag.envKeyUsed,
      targetHost: dbDiag.targetHost,
      ...cryptoDiag,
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
        ...cryptoDiag,
        reason: err instanceof Error ? err.message : "Database check failed",
      },
      { status: 200 }
    );
  }
}
