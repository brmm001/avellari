import { NextResponse } from "next/server";
import { and, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { companies } from "@/db/schema";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  const baseCond = and(
    eq(companies.isRegisteredPayer, true),
    eq(companies.onboardingStatus, "ACTIVE")
  );

  const rows = await db
    .select({
      id: companies.id,
      tradeName: companies.tradeName,
      legalName: companies.legalName,
      cnpj: companies.cnpj,
      companyType: companies.companyType,
      isPartnerCompany: companies.isPartnerCompany,
      defaultPaymentDays: companies.defaultPaymentDays,
    })
    .from(companies)
    .where(
      q
        ? and(
            baseCond,
            or(
              ilike(companies.tradeName, `%${q}%`),
              ilike(companies.legalName, `%${q}%`),
              ilike(companies.cnpj, `%${q.replace(/\D/g, "") || q}%`)
            )
          )
        : baseCond
    )
    .limit(15);

  return NextResponse.json({ payers: rows });
}
