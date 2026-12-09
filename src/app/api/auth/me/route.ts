import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { companies, doctors } from "@/db/schema";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  let doctorProfile = null;
  let companyProfile = null;

  if (session.user.role === "DOCTOR") {
    const docRows = await db
      .select({
        id: doctors.id,
        cpfMasked: doctors.cpfMasked,
        crmNumber: doctors.crmNumber,
        crmUf: doctors.crmUf,
        personType: doctors.personType,
        pjCnpj: doctors.pjCnpj,
        kycStatus: doctors.kycStatus,
        bankSummaryMasked: doctors.bankSummaryMasked,
        bankOwnershipStatus: doctors.bankOwnershipStatus,
      })
      .from(doctors)
      .where(eq(doctors.userId, session.user.id))
      .limit(1);
    doctorProfile = docRows[0] ?? null;
  }

  if (session.user.companyId) {
    const compRows = await db
      .select({
        id: companies.id,
        tradeName: companies.tradeName,
        legalName: companies.legalName,
        cnpj: companies.cnpj,
        companyType: companies.companyType,
      })
      .from(companies)
      .where(eq(companies.id, session.user.companyId))
      .limit(1);
    companyProfile = compRows[0] ?? null;
  }

  return NextResponse.json({
    authenticated: true,
    mfaVerified: Boolean(session.mfaVerifiedAt),
    requiresMfa: isAdminRole(session.user.role) && !session.mfaVerifiedAt,
    user: session.user,
    doctor: doctorProfile,
    company: companyProfile,
  });
}
