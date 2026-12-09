import { NextResponse } from "next/server";
import { db } from "@/db";
import { seoAuditRuns } from "@/db/schema";
import {
  detectOrphanUrls,
  getAllStaticPublicUrls,
} from "@/lib/content-registry";
import {
  isPrivatePath,
  isProductionIndexable,
  SITE_URL,
} from "@/lib/entity";
import { getIndexNowKey } from "@/lib/indexnow";
import { getActivePricingRule } from "@/lib/pricing-service";

/**
 * POST /api/cron/seo-audit — Scheduled SEO/GEO technical audit runner.
 * Protected strictly by CRON_SECRET Bearer token (for Render Cron Jobs or Vercel Cron).
 */
export async function POST(request: Request) {
  const expected = (process.env.CRON_SECRET || "").trim();
  const authHeader = request.headers.get("authorization") || "";
  if (!expected || authHeader !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const cadenceRaw = (searchParams.get("cadence") || "DAILY").toUpperCase();
  const cadence = ["DAILY", "WEEKLY", "MONTHLY"].includes(cadenceRaw)
    ? cadenceRaw
    : "DAILY";

  const urls = getAllStaticPublicUrls();
  const orphans = detectOrphanUrls(urls);
  const privateLeaks = urls.filter((u) => isPrivatePath(u.path));
  const duplicateTitles = urls.length - new Set(urls.map((u) => u.title)).size;

  let activePricingVersion: number | null = null;
  let pricingOk = false;
  try {
    const r = await getActivePricingRule();
    activePricingVersion = r.versionNumber;
    pricingOk = true;
  } catch {
    pricingOk = false;
  }

  const issuesCount =
    orphans.length + privateLeaks.length + duplicateTitles + (pricingOk ? 0 : 1);

  const [run] = await db
    .insert(seoAuditRuns)
    .values({
      cadence,
      status: issuesCount === 0 ? "OK" : "WARNING",
      issuesCount,
      summaryJson: {
        siteUrl: SITE_URL,
        checkedPublicUrls: urls.length,
        orphansCount: orphans.length,
        privateLeaksCount: privateLeaks.length,
        duplicateTitlesCount: duplicateTitles,
        pricingRuleSynced: pricingOk,
        activePricingVersion,
        productionIndexable: isProductionIndexable(),
        indexNowConfigured: Boolean(getIndexNowKey()),
      },
    })
    .returning();

  return NextResponse.json({ ok: true, auditRun: run });
}
