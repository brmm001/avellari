import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  companies,
  companyDoctors,
  contracts,
  doctors,
  financialPartners,
  receivables,
  settlements,
  shifts,
  users,
} from "@/db/schema";
import { requireCompanySession } from "@/lib/auth";

export async function GET() {
  const auth = await requireCompanySession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const companyId = auth.companyId;
  const [compRows, linkedDocs, shiftRows, recRows, settRows, teamRows] =
    await Promise.all([
      db.select().from(companies).where(eq(companies.id, companyId)).limit(1),
      db
        .select({
          linkId: companyDoctors.id,
          specialty: companyDoctors.specialty,
          status: companyDoctors.status,
          doctorId: doctors.id,
          fullName: users.fullName,
          email: users.email,
          crmNumber: doctors.crmNumber,
          crmUf: doctors.crmUf,
          cpfMasked: doctors.cpfMasked,
        })
        .from(companyDoctors)
        .innerJoin(doctors, eq(companyDoctors.doctorId, doctors.id))
        .innerJoin(users, eq(doctors.userId, users.id))
        .where(eq(companyDoctors.companyId, companyId)),
      db
        .select()
        .from(shifts)
        .where(eq(shifts.companyId, companyId))
        .orderBy(desc(shifts.shiftDate))
        .limit(100),
      db
        .select()
        .from(receivables)
        .where(eq(receivables.companyId, companyId))
        .orderBy(desc(receivables.createdAt))
        .limit(200),
      db
        .select({
          settlement: settlements,
          contractNumber: contracts.contractNumber,
          partnerLegalName: financialPartners.legalName,
          partnerCnpj: financialPartners.cnpj,
        })
        .from(settlements)
        .innerJoin(contracts, eq(settlements.contractId, contracts.id))
        .innerJoin(
          financialPartners,
          eq(contracts.financialPartnerId, financialPartners.id)
        )
        .where(eq(settlements.payerCompanyId, companyId))
        .orderBy(desc(settlements.expectedDate)),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.companyId, companyId)),
    ]);

  const totalPayablesCents = recRows
    .filter((r) => !["SETTLED", "CANCELLED", "REJECTED"].includes(r.status))
    .reduce((sum, r) => sum + r.nominalCents, 0);

  const cededReceivables = recRows.filter((r) =>
    ["CEDED", "PAID_TO_DOCTOR", "SETTLED"].includes(r.status)
  );
  const cededTotalCents = cededReceivables.reduce(
    (sum, r) => sum + r.nominalCents,
    0
  );

  const pendingConfirmationCount = recRows.filter(
    (r) => !r.payerConfirmed && !["CANCELLED", "REJECTED"].includes(r.status)
  ).length;

  return NextResponse.json({
    company: compRows[0],
    currentUserRole: auth.session.user.role,
    metrics: {
      linkedDoctorsCount: linkedDocs.length,
      shiftsCount: shiftRows.length,
      pendingConfirmationCount,
      totalPayablesCents,
      cededCount: cededReceivables.length,
      cededTotalCents,
    },
    doctors: linkedDocs,
    shifts: shiftRows,
    receivables: recRows,
    settlements: settRows.map((s) => ({
      ...s.settlement,
      contractNumber: s.contractNumber,
      beneficiaryLegalName: s.partnerLegalName,
      beneficiaryCnpj: s.partnerCnpj,
      liquidationInstruction: `Liquidar diretamente à Cessionária ${s.partnerLegalName} (CNPJ ${s.partnerCnpj}) — Contrato ${s.contractNumber}`,
    })),
    team: teamRows,
  });
}
