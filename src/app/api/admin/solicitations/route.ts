import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  doctors,
  documents,
  financialPartners,
  riskAlerts,
  solicitations,
  users,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { STATUS_LABELS, type SolicitationStatus } from "@/lib/validators";

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const riskLevel = searchParams.get("riskLevel");
  const q = (searchParams.get("q") || "").trim();

  const conditions = [];
  if (status && status !== "ALL") {
    conditions.push(eq(solicitations.status, status));
  }
  if (riskLevel && riskLevel !== "ALL") {
    conditions.push(eq(solicitations.riskLevel, riskLevel));
  }
  if (q) {
    conditions.push(
      or(
        ilike(solicitations.protocol, `%${q}%`),
        ilike(solicitations.payerNameInput, `%${q}%`),
        ilike(users.fullName, `%${q}%`),
        ilike(users.email, `%${q}%`),
        ilike(doctors.crmNumber, `%${q}%`)
      )
    );
  }

  const rows = await db
    .select({
      solicitation: solicitations,
      doctorName: users.fullName,
      doctorEmail: users.email,
      doctorCrmNumber: doctors.crmNumber,
      doctorCrmUf: doctors.crmUf,
      doctorCpfMasked: doctors.cpfMasked,
      doctorWhatsapp: doctors.whatsapp,
      partnerName: financialPartners.name,
    })
    .from(solicitations)
    .innerJoin(doctors, eq(solicitations.doctorId, doctors.id))
    .innerJoin(users, eq(doctors.userId, users.id))
    .leftJoin(
      financialPartners,
      eq(solicitations.financialPartnerId, financialPartners.id)
    )
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(solicitations.updatedAt))
    .limit(200);

  const [docCounts, alertCounts, adminsList] = await Promise.all([
    db
      .select({
        solicitationId: documents.solicitationId,
        count: sql<number>`count(*)::int`,
      })
      .from(documents)
      .groupBy(documents.solicitationId),
    db
      .select({
        solicitationId: riskAlerts.solicitationId,
        count: sql<number>`count(*)::int`,
      })
      .from(riskAlerts)
      .where(eq(riskAlerts.status, "OPEN"))
      .groupBy(riskAlerts.solicitationId),
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        role: users.role,
      })
      .from(users)
      .where(
        sql`${users.role} IN ('ADMIN', 'CREDIT_ANALYST', 'TREASURY', 'COMPLIANCE', 'COMMERCIAL')`
      ),
  ]);

  const docMap = new Map(docCounts.map((d) => [d.solicitationId, d.count]));
  const alertMap = new Map(alertCounts.map((a) => [a.solicitationId, a.count]));

  return NextResponse.json({
    admins: adminsList,
    solicitations: rows.map((r) => ({
      ...r.solicitation,
      statusLabel:
        STATUS_LABELS[r.solicitation.status as SolicitationStatus] ||
        r.solicitation.status,
      doctorName: r.doctorName,
      doctorEmail: r.doctorEmail,
      doctorCrm: `CRM/${r.doctorCrmUf} ${r.doctorCrmNumber}`,
      doctorCpfMasked: r.doctorCpfMasked,
      doctorWhatsapp: r.doctorWhatsapp,
      partnerName: r.partnerName,
      documentsCount: docMap.get(r.solicitation.id) ?? 0,
      openAlertsCount: alertMap.get(r.solicitation.id) ?? 0,
    })),
  });
}
