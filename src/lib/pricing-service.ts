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
  type PricingRuleInput,
} from "@/lib/financial-engine";

const DEFAULT_SERVER_RULE_VALUES = {
  versionNumber: 1,
  isActive: true,
  name: "Tabela Padrão Avellari v1",
  minAmountCents: 50_000,
  maxAmountCents: 50_000_000,
  minTermDays: 5,
  maxTermDays: 120,
  minMonthlyRateBps: 150,
  maxMonthlyRateBps: 490,
  termRatesJson: [
    { maxDays: 15, monthlyRateBps: 210 },
    { maxDays: 30, monthlyRateBps: 225 },
    { maxDays: 45, monthlyRateBps: 235 },
    { maxDays: 60, monthlyRateBps: 245 },
    { maxDays: 90, monthlyRateBps: 260 },
    { maxDays: 120, monthlyRateBps: 275 },
  ],
  avellariCommissionBps: 65,
  fundingCostBps: 145,
  iofFixedBps: 38,
  iofDailyMicros: 82,
  operationalFeeCents: 0,
  defaultDoctorLimitCents: 15_000_000,
  defaultPayerLimitCents: 200_000_000,
  promotionalRulesJson: [
    {
      code: "PRIMEIRAANTECIPACAO",
      label: "Condição de boas-vindas (-20 bps/mês)",
      rateDiscountBps: 20,
      active: true,
    },
  ],
};

const FALLBACK_SERVER_RULE: PricingRuleInput = {
  id: "00000000-0000-0000-0000-000000000001",
  ...DEFAULT_SERVER_RULE_VALUES,
};

export async function getActivePricingRule() {
  const rows = await db
    .select()
    .from(pricingRuleVersions)
    .where(eq(pricingRuleVersions.isActive, true))
    .orderBy(desc(pricingRuleVersions.versionNumber))
    .limit(1);

  if (rows[0]) {
    return rows[0];
  }

  // If the table is reachable but empty (e.g., fresh database after migrate without seed),
  // bootstrap v1 automatically so the simulator works immediately.
  const [inserted] = await db
    .insert(pricingRuleVersions)
    .values(DEFAULT_SERVER_RULE_VALUES)
    .onConflictDoNothing({ target: pricingRuleVersions.versionNumber })
    .returning();

  if (inserted) return inserted;

  const retry = await db
    .select()
    .from(pricingRuleVersions)
    .orderBy(desc(pricingRuleVersions.versionNumber))
    .limit(1);

  if (!retry[0]) {
    throw new Error(
      "Nenhuma regra financeira ativa configurada no motor de precificação."
    );
  }
  return retry[0];
}

export async function calculateServerSimulation(params: {
  nominalCents: number;
  termDays: number;
  payerCompanyId?: string | null;
  financialPartnerId?: string | null;
  couponCode?: string | null;
  allowFallbackIfDbUnavailable?: boolean;
}): Promise<
  PricingCalculationResult & {
    appliedCouponCode: string | null;
    fromDatabase: boolean;
  }
> {
  let rule: PricingRuleInput;
  let fromDatabase = true;

  try {
    rule = await getActivePricingRule();
  } catch (err) {
    if (!params.allowFallbackIfDbUnavailable) {
      throw err;
    }
    console.error(
      "[Avellari Pricing] Database unreachable during simulation; using backend default pricing table:",
      err instanceof Error ? err.message : err
    );
    rule = FALLBACK_SERVER_RULE;
    fromDatabase = false;
  }

  // Resolve most specific override (payer + partner > payer only > partner only)
  let selectedOverride = null;
  if (fromDatabase && (params.payerCompanyId || params.financialPartnerId)) {
    try {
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
    } catch {
      selectedOverride = null;
    }
  }

  let couponDiscountBps = 0;
  let appliedCouponCode: string | null = null;
  if (fromDatabase && params.couponCode && params.couponCode.trim()) {
    try {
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
    } catch {
      couponDiscountBps = 0;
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

  return { ...calc, appliedCouponCode, fromDatabase };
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
