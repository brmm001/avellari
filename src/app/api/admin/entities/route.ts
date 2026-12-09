import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  companies,
  contracts,
  doctors,
  economicGroups,
  financialPartners,
  receivables,
  riskAlerts,
  users,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { isValidCNPJ, onlyDigits } from "@/lib/validators";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const [
    doctorsList,
    companiesList,
    groupsList,
    partnersList,
    receivablesList,
    alertsList,
    contractsList,
  ] = await Promise.all([
    db
      .select({
        doctor: doctors,
        fullName: users.fullName,
        email: users.email,
        accountStatus: users.accountStatus,
      })
      .from(doctors)
      .innerJoin(users, eq(doctors.userId, users.id))
      .orderBy(desc(doctors.createdAt))
      .limit(150),
    db.select().from(companies).orderBy(desc(companies.createdAt)).limit(150),
    db.select().from(economicGroups).orderBy(desc(economicGroups.createdAt)),
    db.select().from(financialPartners).orderBy(desc(financialPartners.createdAt)),
    db
      .select()
      .from(receivables)
      .orderBy(desc(receivables.createdAt))
      .limit(200),
    db
      .select()
      .from(riskAlerts)
      .orderBy(desc(riskAlerts.createdAt))
      .limit(150),
    db
      .select({
        contract: contracts,
        partnerName: financialPartners.name,
      })
      .from(contracts)
      .innerJoin(
        financialPartners,
        eq(contracts.financialPartnerId, financialPartners.id)
      )
      .orderBy(desc(contracts.createdAt))
      .limit(100),
  ]);

  return NextResponse.json({
    doctors: doctorsList.map((d) => ({
      id: d.doctor.id,
      fullName: d.fullName,
      email: d.email,
      accountStatus: d.accountStatus,
      cpfMasked: d.doctor.cpfMasked,
      crm: `CRM/${d.doctor.crmUf} ${d.doctor.crmNumber}`,
      personType: d.doctor.personType,
      pjCnpj: d.doctor.pjCnpj,
      whatsapp: d.doctor.whatsapp,
      kycStatus: d.doctor.kycStatus,
      crmVerificationStatus: d.doctor.crmVerificationStatus,
      riskRating: d.doctor.riskRating,
      exposureLimitCents: d.doctor.exposureLimitCents,
      bankSummaryMasked: d.doctor.bankSummaryMasked,
      bankOwnershipStatus: d.doctor.bankOwnershipStatus,
      createdAt: d.doctor.createdAt,
    })),
    companies: companiesList,
    economicGroups: groupsList,
    partners: partnersList,
    receivables: receivablesList,
    riskAlerts: alertsList,
    contracts: contractsList.map((c) => ({
      id: c.contract.id,
      contractNumber: c.contract.contractNumber,
      solicitationId: c.contract.solicitationId,
      partnerName: c.partnerName,
      templateVersion: c.contract.templateVersion,
      status: c.contract.status,
      signedAt: c.contract.signedAt,
      documentSha256: c.contract.documentSha256,
      bankSnapshotMasked: c.contract.bankSnapshotMasked,
      payerNotifiedAt: c.contract.payerNotifiedAt,
    })),
  });
}

const entityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("VERIFY_DOCTOR"),
    doctorId: z.string().uuid(),
    kycStatus: z.enum(["PENDING", "MANUAL_VERIFIED", "REJECTED"]),
    crmVerificationStatus: z.enum(["UNVERIFIED", "MANUAL_VERIFIED", "FLAGGED"]),
    bankOwnershipStatus: z
      .enum(["UNVERIFIED", "PENDING_VERIFICATION", "MANUAL_VERIFIED", "MISMATCH"])
      .optional(),
    riskRating: z.enum(["A", "B", "C", "D", "UNRATED"]).optional(),
    exposureLimitCents: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("CREATE_COMPANY"),
    legalName: z.string().min(3).max(200),
    tradeName: z.string().min(2).max(160),
    cnpj: z.string().min(14),
    companyType: z.enum([
      "HOSPITAL",
      "CLINIC",
      "COOPERATIVE",
      "STAFFING_COMPANY",
      "HEALTH_PLAN",
    ]),
    isPartnerCompany: z.boolean().default(false),
    riskRating: z.enum(["A", "B", "C", "D", "E", "UNRATED"]).default("B"),
    exposureLimitCents: z.number().int().positive().default(200_000_000),
    defaultPaymentDays: z.number().int().min(5).max(120).default(45),
    economicGroupId: z.string().uuid().nullable().optional(),
  }),
  z.object({
    action: z.literal("UPDATE_COMPANY"),
    companyId: z.string().uuid(),
    riskRating: z.enum(["A", "B", "C", "D", "E", "UNRATED"]).optional(),
    exposureLimitCents: z.number().int().positive().optional(),
    onboardingStatus: z.enum(["PENDING", "ACTIVE", "BLOCKED"]).optional(),
    isPartnerCompany: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("CREATE_PARTNER"),
    name: z.string().min(2).max(120),
    legalName: z.string().min(3).max(200),
    cnpj: z.string().min(14),
    partnerType: z.enum(["SECURITIZADORA", "FIDC", "SCD", "BANK", "FACTORING"]),
    integrationMode: z.enum(["MANUAL", "API_WEBHOOK"]).default("MANUAL"),
    fundingLimitCents: z.number().int().positive(),
    baseFundingCostBps: z.number().int().min(10).max(1500),
    defaultMonthlyRateBps: z.number().int().min(50).max(1500),
  }),
  z.object({
    action: z.literal("RESOLVE_ALERT"),
    alertId: z.string().uuid(),
    status: z.enum(["ACKNOWLEDGED", "RESOLVED", "DISMISSED"]),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const parsed = entityActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Ação inválida." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  if (d.action === "VERIFY_DOCTOR") {
    await db
      .update(doctors)
      .set({
        kycStatus: d.kycStatus,
        crmVerificationStatus: d.crmVerificationStatus,
        ...(d.bankOwnershipStatus ? { bankOwnershipStatus: d.bankOwnershipStatus } : {}),
        ...(d.riskRating ? { riskRating: d.riskRating } : {}),
        ...(d.exposureLimitCents ? { exposureLimitCents: d.exposureLimitCents } : {}),
        updatedAt: now,
      })
      .where(eq(doctors.id, d.doctorId));

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "DOCTOR",
      entityId: d.doctorId,
      action: "DOCTOR_MANUAL_VERIFICATION_UPDATED",
      after: {
        kycStatus: d.kycStatus,
        crmVerificationStatus: d.crmVerificationStatus,
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_COMPANY") {
    const cleanCnpj = onlyDigits(d.cnpj);
    if (!isValidCNPJ(cleanCnpj)) {
      return NextResponse.json({ error: "CNPJ inválido." }, { status: 400 });
    }
    const [created] = await db
      .insert(companies)
      .values({
        legalName: d.legalName.trim(),
        tradeName: d.tradeName.trim(),
        cnpj: cleanCnpj,
        companyType: d.companyType,
        isPartnerCompany: d.isPartnerCompany,
        isRegisteredPayer: true,
        riskRating: d.riskRating,
        exposureLimitCents: d.exposureLimitCents,
        defaultPaymentDays: d.defaultPaymentDays,
        economicGroupId: d.economicGroupId ?? null,
      })
      .returning();

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "COMPANY",
      entityId: created.id,
      action: "COMPANY_CREATED",
      after: { tradeName: created.tradeName, riskRating: created.riskRating },
    });
    return NextResponse.json({ company: created });
  }

  if (d.action === "UPDATE_COMPANY") {
    await db
      .update(companies)
      .set({
        ...(d.riskRating ? { riskRating: d.riskRating } : {}),
        ...(d.exposureLimitCents ? { exposureLimitCents: d.exposureLimitCents } : {}),
        ...(d.onboardingStatus ? { onboardingStatus: d.onboardingStatus } : {}),
        ...(d.isPartnerCompany !== undefined
          ? { isPartnerCompany: d.isPartnerCompany }
          : {}),
        updatedAt: now,
      })
      .where(eq(companies.id, d.companyId));

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "COMPANY",
      entityId: d.companyId,
      action: "COMPANY_UPDATED",
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_PARTNER") {
    const cleanCnpj = onlyDigits(d.cnpj);
    if (!isValidCNPJ(cleanCnpj)) {
      return NextResponse.json({ error: "CNPJ do parceiro inválido." }, { status: 400 });
    }
    const [created] = await db
      .insert(financialPartners)
      .values({
        name: d.name.trim(),
        legalName: d.legalName.trim(),
        cnpj: cleanCnpj,
        partnerType: d.partnerType,
        integrationMode: d.integrationMode,
        fundingLimitCents: d.fundingLimitCents,
        baseFundingCostBps: d.baseFundingCostBps,
        defaultMonthlyRateBps: d.defaultMonthlyRateBps,
        isActive: true,
      })
      .returning();

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "FINANCIAL_PARTNER",
      entityId: created.id,
      action: "PARTNER_CREATED",
      after: { name: created.name, partnerType: created.partnerType },
    });
    return NextResponse.json({ partner: created });
  }

  if (d.action === "RESOLVE_ALERT") {
    await db
      .update(riskAlerts)
      .set({
        status: d.status,
        resolvedBy: auth.session.user.id,
        resolvedAt: now,
      })
      .where(eq(riskAlerts.id, d.alertId));

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "RISK_ALERT",
      entityId: d.alertId,
      action: `ALERT_${d.status}`,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });
}
