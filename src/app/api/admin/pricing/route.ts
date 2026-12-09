import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  companies,
  financialPartners,
  pricingOverrides,
  pricingRuleVersions,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const [versions, overrides, payers, partners] = await Promise.all([
    db
      .select()
      .from(pricingRuleVersions)
      .orderBy(desc(pricingRuleVersions.versionNumber))
      .limit(20),
    db
      .select()
      .from(pricingOverrides)
      .orderBy(desc(pricingOverrides.createdAt))
      .limit(100),
    db
      .select({ id: companies.id, tradeName: companies.tradeName })
      .from(companies),
    db
      .select({ id: financialPartners.id, name: financialPartners.name })
      .from(financialPartners),
  ]);

  return NextResponse.json({
    activeVersion: versions.find((v) => v.isActive) ?? versions[0] ?? null,
    versions,
    overrides,
    payers,
    partners,
  });
}

const createVersionSchema = z.object({
  action: z.literal("CREATE_VERSION"),
  name: z.string().min(3).max(120),
  minAmountCents: z.number().int().positive(),
  maxAmountCents: z.number().int().positive(),
  minTermDays: z.number().int().min(1).max(180),
  maxTermDays: z.number().int().min(5).max(365),
  minMonthlyRateBps: z.number().int().min(10).max(2000),
  maxMonthlyRateBps: z.number().int().min(10).max(2000),
  termRatesJson: z
    .array(
      z.object({
        maxDays: z.number().int().positive(),
        monthlyRateBps: z.number().int().positive(),
      })
    )
    .min(1),
  avellariCommissionBps: z.number().int().min(0).max(1000),
  fundingCostBps: z.number().int().min(0).max(1500),
  iofFixedBps: z.number().int().min(0).max(200),
  iofDailyMicros: z.number().int().min(0).max(1000),
  operationalFeeCents: z.number().int().min(0),
  defaultDoctorLimitCents: z.number().int().positive(),
  defaultPayerLimitCents: z.number().int().positive(),
});

const createOverrideSchema = z.object({
  action: z.literal("CREATE_OVERRIDE"),
  pricingRuleVersionId: z.string().uuid(),
  payerCompanyId: z.string().uuid().nullable().optional(),
  financialPartnerId: z.string().uuid().nullable().optional(),
  customMonthlyRateBps: z.number().int().min(50).max(1500),
  customCommissionBps: z.number().int().min(0).max(1000).nullable().optional(),
  customFundingCostBps: z.number().int().min(0).max(1500).nullable().optional(),
});

const postSchema = z.discriminatedUnion("action", [
  createVersionSchema,
  createOverrideSchema,
]);

/**
 * POST /api/admin/pricing — Always inserts a NEW version; never alters historical offers or contracts!
 */
export async function POST(request: Request) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Parâmetros de precificação inválidos." },
      { status: 400 }
    );
  }

  if (parsed.data.action === "CREATE_VERSION") {
    const d = parsed.data;
    if (d.minAmountCents >= d.maxAmountCents) {
      return NextResponse.json(
        { error: "Valor mínimo deve ser menor que valor máximo." },
        { status: 400 }
      );
    }
    if (d.minMonthlyRateBps > d.maxMonthlyRateBps) {
      return NextResponse.json(
        { error: "Taxa mínima não pode exceder taxa máxima." },
        { status: 400 }
      );
    }

    const latest = await db
      .select()
      .from(pricingRuleVersions)
      .orderBy(desc(pricingRuleVersions.versionNumber))
      .limit(1);
    const nextVersionNumber = (latest[0]?.versionNumber ?? 0) + 1;

    const created = await db.transaction(async (tx) => {
      await tx
        .update(pricingRuleVersions)
        .set({ isActive: false })
        .where(eq(pricingRuleVersions.isActive, true));

      const [inserted] = await tx
        .insert(pricingRuleVersions)
        .values({
          versionNumber: nextVersionNumber,
          isActive: true,
          name: d.name.trim(),
          minAmountCents: d.minAmountCents,
          maxAmountCents: d.maxAmountCents,
          minTermDays: d.minTermDays,
          maxTermDays: d.maxTermDays,
          minMonthlyRateBps: d.minMonthlyRateBps,
          maxMonthlyRateBps: d.maxMonthlyRateBps,
          termRatesJson: d.termRatesJson,
          avellariCommissionBps: d.avellariCommissionBps,
          fundingCostBps: d.fundingCostBps,
          iofFixedBps: d.iofFixedBps,
          iofDailyMicros: d.iofDailyMicros,
          operationalFeeCents: d.operationalFeeCents,
          defaultDoctorLimitCents: d.defaultDoctorLimitCents,
          defaultPayerLimitCents: d.defaultPayerLimitCents,
          createdBy: auth.session.user.id,
        })
        .returning();
      return inserted;
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "PRICING_RULE_VERSION",
      entityId: created.id,
      action: "PRICING_VERSION_PUBLISHED",
      after: { versionNumber: created.versionNumber, name: created.name },
    });

    return NextResponse.json({ version: created });
  }

  const o = parsed.data;
  const [override] = await db
    .insert(pricingOverrides)
    .values({
      pricingRuleVersionId: o.pricingRuleVersionId,
      payerCompanyId: o.payerCompanyId ?? null,
      financialPartnerId: o.financialPartnerId ?? null,
      customMonthlyRateBps: o.customMonthlyRateBps,
      customCommissionBps: o.customCommissionBps ?? null,
      customFundingCostBps: o.customFundingCostBps ?? null,
      isActive: true,
    })
    .returning();

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "PRICING_OVERRIDE",
    entityId: override.id,
    action: "PRICING_OVERRIDE_CREATED",
    after: { customMonthlyRateBps: override.customMonthlyRateBps },
  });

  return NextResponse.json({ override });
}
