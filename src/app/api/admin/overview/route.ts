import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  companies,
  contracts,
  crmLeads,
  disbursements,
  doctors,
  financialPartners,
  receivables,
  riskAlerts,
  settlements,
  simulations,
  solicitations,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { getIntegrationStatusSummary } from "@/lib/integrations";
import { getTrialBalance } from "@/lib/ledger";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const [
    simCount,
    solByStatus,
    openAlertsCount,
    doctorsCount,
    companiesCount,
    partnersList,
    disbPending,
    settSummary,
    leadsByStage,
    trialBalance,
    integrations,
    recentContracts,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(simulations),
    db
      .select({
        status: solicitations.status,
        count: sql<number>`count(*)::int`,
        totalCents: sql<number>`COALESCE(SUM(${solicitations.requestedAmountCents}), 0)::bigint`,
      })
      .from(solicitations)
      .groupBy(solicitations.status),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(riskAlerts)
      .where(eq(riskAlerts.status, "OPEN")),
    db.select({ count: sql<number>`count(*)::int` }).from(doctors),
    db.select({ count: sql<number>`count(*)::int` }).from(companies),
    db.select().from(financialPartners),
    db
      .select({
        count: sql<number>`count(*)::int`,
        totalCents: sql<number>`COALESCE(SUM(${disbursements.amountCents}), 0)::bigint`,
      })
      .from(disbursements)
      .where(eq(disbursements.status, "PENDING_APPROVAL")),
    db
      .select({
        status: settlements.status,
        count: sql<number>`count(*)::int`,
        expectedCents: sql<number>`COALESCE(SUM(${settlements.expectedCents}), 0)::bigint`,
        receivedCents: sql<number>`COALESCE(SUM(${settlements.receivedCents}), 0)::bigint`,
      })
      .from(settlements)
      .groupBy(settlements.status),
    db
      .select({
        stage: crmLeads.stage,
        count: sql<number>`count(*)::int`,
      })
      .from(crmLeads)
      .groupBy(crmLeads.stage),
    getTrialBalance(),
    getIntegrationStatusSummary(),
    db
      .select({
        id: contracts.id,
        contractNumber: contracts.contractNumber,
        status: contracts.status,
        signedAt: contracts.signedAt,
        createdAt: contracts.createdAt,
      })
      .from(contracts)
      .orderBy(desc(contracts.createdAt))
      .limit(10),
  ]);

  // Commercial evidence is isolated from historical demo/QA records.
  // Fail closed: do not substitute raw operational totals when unavailable.
  const validation = await db.execute(sql`SELECT * FROM commercial_validation_summary`)
    .then((result) => result.rows[0] ?? null)
    .catch((error) => {
      console.error("Commercial validation summary unavailable", error);
      return null;
    });
  const receivablesCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(receivables);

  return NextResponse.json({
    adminUser: auth.session.user,
    commercialValidation: validation,
    kpis: {
      simulationsCount: simCount[0]?.count ?? 0,
      doctorsCount: doctorsCount[0]?.count ?? 0,
      companiesCount: companiesCount[0]?.count ?? 0,
      receivablesCount: receivablesCount[0]?.count ?? 0,
      openRiskAlertsCount: openAlertsCount[0]?.count ?? 0,
      pendingDisbursementsCount: disbPending[0]?.count ?? 0,
      pendingDisbursementsCents: Number(disbPending[0]?.totalCents ?? 0),
    },
    pipelineByStatus: solByStatus.map((r) => ({
      status: r.status,
      count: r.count,
      totalCents: Number(r.totalCents),
    })),
    leadsByStage,
    settlementSummary: settSummary.map((r) => ({
      status: r.status,
      count: r.count,
      expectedCents: Number(r.expectedCents),
      receivedCents: Number(r.receivedCents),
    })),
    partners: partnersList,
    trialBalance,
    integrations,
    recentContracts,
  });
}
