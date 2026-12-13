import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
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
  const reviewQueue = await db.execute(sql`
    SELECT DISTINCT ON (d.id) d.id AS doctor_id, s.protocol,
      coalesce(r.classification, 'UNVERIFIED') AS classification,
      d.crm_verification_status
    FROM doctors d JOIN solicitations s ON s.doctor_id=d.id
    CROSS JOIN commercial_validation_baseline b
    LEFT JOIN commercial_validation_review r ON r.doctor_id=d.id
    WHERE d.created_at>=b.started_at AND s.created_at>=b.started_at
    ORDER BY d.id, s.created_at DESC
  `).then(result => result.rows).catch(() => []);
  const receivablesCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(receivables);

  return NextResponse.json({
    adminUser: auth.session.user,
    commercialValidation: validation,
    commercialReviewQueue: reviewQueue,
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

const reviewSchema = z.object({
  doctorId: z.string().uuid(),
  classification: z.enum(["TEST", "UNVERIFIED", "EXTERNAL"]),
  evidence: z.string().trim().min(12).max(500),
});
export async function POST(request: Request) {
  const auth = await requireAdminSession({allowedRoles:["ADMIN"]});
  if (!auth.ok) return NextResponse.json({error:auth.error,code:auth.code},{status:auth.status});
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({error:"Informe a classificação e uma justificativa verificável."},{status:400});
  const d = parsed.data;
  const result = await db.execute(sql`
    INSERT INTO commercial_validation_review(doctor_id,classification,evidence,reviewed_at)
    SELECT id,${d.classification},${d.evidence},now() FROM doctors WHERE id=${d.doctorId}::uuid
    ON CONFLICT(doctor_id) DO UPDATE SET classification=excluded.classification,evidence=excluded.evidence,reviewed_at=excluded.reviewed_at
    RETURNING doctor_id
  `);
  if (!result.rows.length) return NextResponse.json({error:"Médico não encontrado."},{status:404});
  await writeAuditLog({actorUserId:auth.session.user.id,actorRole:auth.session.user.role,entityType:"DOCTOR",entityId:d.doctorId,action:"COMMERCIAL_ORIGIN_REVIEWED",after:{classification:d.classification,evidence:d.evidence}});
  return NextResponse.json({ok:true});
}
