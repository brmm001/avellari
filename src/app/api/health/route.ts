import { NextResponse } from "next/server";
import { getActivePricingRule } from "@/lib/pricing-service";

export async function GET() {
  try {
    const rule = await getActivePricingRule();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      activePricingVersion: rule.versionNumber,
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      hasStorageConfig: Boolean(
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_ENDPOINT_URL_S3
      ),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
        reason: err instanceof Error ? err.message : "Database check failed",
      },
      { status: 200 }
    );
  }
}
