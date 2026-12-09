import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { simulations } from "@/db/schema";
import {
  calculateServerSimulation,
  getActivePricingRule,
} from "@/lib/pricing-service";
import { addDaysISO, diffDaysFromToday } from "@/lib/validators";
import { checkRateLimit, getRequestMetadata } from "@/lib/audit";

export async function GET() {
  try {
    const rule = await getActivePricingRule();
    return NextResponse.json({
      versionId: rule.id,
      versionNumber: rule.versionNumber,
      minAmountCents: rule.minAmountCents,
      maxAmountCents: rule.maxAmountCents,
      minTermDays: rule.minTermDays,
      maxTermDays: rule.maxTermDays,
      eligiblePresetDays: [15, 30, 45, 60, 90].filter(
        (d) => d >= rule.minTermDays && d <= rule.maxTermDays
      ),
    });
  } catch (err) {
    console.error("[GET /api/simulations] error:", err);
    return NextResponse.json({
      versionId: "00000000-0000-0000-0000-000000000001",
      versionNumber: 1,
      minAmountCents: 50_000,
      maxAmountCents: 50_000_000,
      minTermDays: 5,
      maxTermDays: 120,
      eligiblePresetDays: [15, 30, 45, 60, 90],
    });
  }
}

const simSchema = z.object({
  amountCents: z.number().int().positive(),
  termDays: z.number().int().positive().optional(),
  expectedPaymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  payerCompanyId: z.string().uuid().optional().nullable(),
  couponCode: z.string().max(40).optional().nullable(),
  sessionKey: z.string().max(80).optional().nullable(),
  utmSource: z.string().max(100).optional().nullable(),
  utmMedium: z.string().max(100).optional().nullable(),
  utmCampaign: z.string().max(100).optional().nullable(),
  utmContent: z.string().max(100).optional().nullable(),
  utmTerm: z.string().max(100).optional().nullable(),
  referralCode: z.string().max(50).optional().nullable(),
  persist: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const meta = await getRequestMetadata();
    const rl = await checkRateLimit({
      key: `sim:${meta.ipAddress}`,
      limit: 180,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas simulações em sequência. Aguarde alguns segundos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = simSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informe um valor e prazo válidos para simular." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let termDays = data.termDays ?? 30;
    let expectedPaymentDate = data.expectedPaymentDate;

    if (expectedPaymentDate) {
      termDays = diffDaysFromToday(expectedPaymentDate);
    } else {
      expectedPaymentDate = addDaysISO(termDays);
    }

    const calc = await calculateServerSimulation({
      nominalCents: data.amountCents,
      termDays,
      payerCompanyId: data.payerCompanyId ?? null,
      couponCode: data.couponCode ?? null,
      allowFallbackIfDbUnavailable: true,
    });

    let simulationId: string | null = null;
    if (data.persist !== false && calc.fromDatabase) {
      try {
        const [inserted] = await db
          .insert(simulations)
          .values({
            sessionKey: data.sessionKey ?? null,
            amountCents: calc.nominalCents,
            termDays: calc.termDays,
            expectedPaymentDate,
            pricingRuleVersionId: calc.pricingRuleVersionId,
            monthlyRateBps: calc.monthlyRateBps,
            discountCents: calc.discountCents,
            iofCents: calc.iofCents,
            operationalFeeCents: calc.operationalFeeCents,
            totalCostCents: calc.totalCostCents,
            netAmountCents: calc.netCents,
            couponCode: calc.appliedCouponCode,
            utmSource: data.utmSource ?? null,
            utmMedium: data.utmMedium ?? null,
            utmCampaign: data.utmCampaign ?? null,
            utmContent: data.utmContent ?? null,
            utmTerm: data.utmTerm ?? null,
            referralCode: data.referralCode ?? null,
          })
          .returning({ id: simulations.id });
        simulationId = inserted.id;
      } catch (persistErr) {
        console.error(
          "[POST /api/simulations] telemetry insert skipped:",
          persistErr instanceof Error ? persistErr.message : persistErr
        );
      }
    }

    return NextResponse.json({
      simulationId,
      expectedPaymentDate,
      termDays: calc.termDays,
      nominalCents: calc.nominalCents,
      discountCents: calc.discountCents,
      iofCents: calc.iofCents,
      operationalFeeCents: calc.operationalFeeCents,
      otherCostsCents: calc.iofCents + calc.operationalFeeCents,
      totalCostCents: calc.totalCostCents,
      netCents: calc.netCents,
      monthlyRateBps: calc.monthlyRateBps,
      pricingRuleVersionId: calc.pricingRuleVersionId,
      pricingRuleVersionNumber: calc.pricingRuleVersionNumber,
      appliedCouponCode: calc.appliedCouponCode,
      disclaimer:
        "Simulação estimada com base nas regras vigentes. Sujeita à análise do recebível, confirmação do pagador e aprovação do parceiro financeiro.",
    });
  } catch (err) {
    console.error("[POST /api/simulations] error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível calcular a simulação.",
      },
      { status: 400 }
    );
  }
}
