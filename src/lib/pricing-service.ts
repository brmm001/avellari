import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  coupons,
  pricingOverrides,
  pricingRuleVersions,
} from "@/db/schema";
import {
  calculateAnticipationPricing,
  type PricingCalculationResult,
} from "@/lib/financial-engine";

export async function getActivePricingRule() {
  const rows = await db
    .select()
    .from(pricingRuleVersions)
    .where(eq(pricingRuleVersions.isActive, true))
    .orderBy(desc(pricingRuleVersions.versionNumber))
    .limit(1);

  if (!rows[0]) {
    throw new Error(
      "Nenhuma regra financeira ativa configurada no motor de precificação."
    );
  }
  return rows[0];
}

export async function calculateServerSimulation(params: {
  nominalCents: number;
  termDays: number;
  payerCompanyId?: string | null;
  financialPartnerId?: string | null;
  couponCode?: string | null;
}): Promise<PricingCalculationResult & { appliedCouponCode: string | null }> {
  const rule = await getActivePricingRule();

  // Resolve most specific override (payer + partner > payer only > partner only)
  let selectedOverride = null;
  if (params.payerCompanyId || params.financialPartnerId) {
    const allOverrides = await db
      .select()
      .from(pricingOverrides)
      .where(
        and(
          eq(pricingOverrides.pricingRuleVersionId, rule.id),
          eq(pricingOverrides.isActive, true)
        )
      );

    selectedOverride =
      allOverrides.find(
        (o) =>
          o.payerCompanyId === params.payerCompanyId &&
          o.financialPartnerId === params.financialPartnerId
      ) ||
      allOverrides.find(
        (o) =>
          o.payerCompanyId === params.payerCompanyId &&
          o.financialPartnerId === null
      ) ||
      allOverrides.find(
        (o) =>
          o.payerCompanyId === null &&
          o.financialPartnerId === params.financialPartnerId
      ) ||
      null;
  }

  let couponDiscountBps = 0;
  let appliedCouponCode: string | null = null;
  if (params.couponCode && params.couponCode.trim()) {
    const cleanCode = params.couponCode.trim().toUpperCase();
    const cRows = await db
      .select()
      .from(coupons)
      .where(and(eq(coupons.code, cleanCode), eq(coupons.isActive, true)))
      .limit(1);
    const c = cRows[0];
    if (
      c &&
      (!c.expiresAt || c.expiresAt > new Date()) &&
      (c.maxUses === null || c.usedCount < c.maxUses)
    ) {
      couponDiscountBps = c.discountRateBpsOff;
      appliedCouponCode = c.code;
    }
  }

  const calc = calculateAnticipationPricing({
    nominalCents: params.nominalCents,
    termDays: params.termDays,
    rule,
    override: selectedOverride,
    couponDiscountBps,
    promoCode: params.couponCode ?? null,
    includeIof: true,
  });

  return { ...calc, appliedCouponCode };
}

export async function getAllActiveOverridesForRule(ruleId: string) {
  return db
    .select()
    .from(pricingOverrides)
    .where(
      and(
        eq(pricingOverrides.pricingRuleVersionId, ruleId),
        eq(pricingOverrides.isActive, true)
      )
    );
}
export { isNull };
