import type { PromotionalRule, TermRateTier } from "@/db/schema";

export interface PricingRuleInput {
  id: string;
  versionNumber: number;
  minAmountCents: number;
  maxAmountCents: number;
  minTermDays: number;
  maxTermDays: number;
  minMonthlyRateBps: number;
  maxMonthlyRateBps: number;
  termRatesJson: TermRateTier[];
  avellariCommissionBps: number;
  fundingCostBps: number;
  iofFixedBps: number; // e.g. 38 = 0.38%
  iofDailyMicros: number; // e.g. 82 = 0.0082% per day (82 / 1_000_000)
  operationalFeeCents: number;
  promotionalRulesJson?: PromotionalRule[];
}

export interface PricingOverrideInput {
  customMonthlyRateBps: number;
  customCommissionBps?: number | null;
  customFundingCostBps?: number | null;
}

export interface PricingCalculationParams {
  nominalCents: number;
  termDays: number;
  rule: PricingRuleInput;
  override?: PricingOverrideInput | null;
  couponDiscountBps?: number;
  promoCode?: string | null;
  includeIof?: boolean;
}

export interface PricingCalculationResult {
  pricingRuleVersionId: string;
  pricingRuleVersionNumber: number;
  nominalCents: number;
  termDays: number;
  monthlyRateBps: number;
  effectivePeriodRateBps: number;
  discountCents: number;
  iofCents: number;
  operationalFeeCents: number;
  totalCostCents: number;
  netCents: number;
  avellariCommissionCents: number;
  fundingCostCents: number;
}

/**
 * Exact integer half-up division using BigInt — eliminates IEEE-754 floating-point drift.
 */
export function mulDivRoundHalfUp(
  amount: number,
  numerator: number,
  denominator: number
): number {
  if (denominator <= 0) {
    throw new Error("Denominator must be positive.");
  }
  const num = BigInt(Math.round(amount)) * BigInt(Math.round(numerator));
  const den = BigInt(Math.round(denominator));
  const half = den / BigInt(2);
  const result = (num + half) / den;
  return Number(result);
}

export function resolveTermMonthlyRateBps(
  termDays: number,
  tiers: TermRateTier[],
  fallbackBps: number
): number {
  const sorted = [...tiers].sort((a, b) => a.maxDays - b.maxDays);
  for (const tier of sorted) {
    if (termDays <= tier.maxDays) return tier.monthlyRateBps;
  }
  return sorted.length > 0 ? sorted[sorted.length - 1].monthlyRateBps : fallbackBps;
}

export function calculateAnticipationPricing(
  params: PricingCalculationParams
): PricingCalculationResult {
  const { nominalCents, termDays, rule, override, couponDiscountBps = 0 } = params;

  if (!Number.isInteger(nominalCents) || nominalCents <= 0) {
    throw new Error("O valor nominal deve ser um inteiro positivo em centavos.");
  }
  if (nominalCents < rule.minAmountCents) {
    throw new Error(
      `Valor mínimo para simulação é R$ ${(rule.minAmountCents / 100).toFixed(2).replace(".", ",")}.`
    );
  }
  if (nominalCents > rule.maxAmountCents) {
    throw new Error(
      `Valor máximo para simulação direta é R$ ${(rule.maxAmountCents / 100).toFixed(2).replace(".", ",")}.`
    );
  }
  if (termDays < rule.minTermDays || termDays > rule.maxTermDays) {
    throw new Error(
      `Prazo elegível entre ${rule.minTermDays} e ${rule.maxTermDays} dias.`
    );
  }

  let monthlyRateBps = override
    ? override.customMonthlyRateBps
    : resolveTermMonthlyRateBps(
        termDays,
        rule.termRatesJson,
        rule.minMonthlyRateBps
      );

  // Apply promotional rule if matching code
  if (params.promoCode && rule.promotionalRulesJson) {
    const match = rule.promotionalRulesJson.find(
      (p) =>
        p.active &&
        p.code.trim().toUpperCase() === params.promoCode!.trim().toUpperCase()
    );
    if (match) {
      monthlyRateBps -= match.rateDiscountBps;
    }
  }

  // Apply coupon discount bps
  if (couponDiscountBps > 0) {
    monthlyRateBps -= couponDiscountBps;
  }

  // Clamp strictly between configured floor & ceiling
  monthlyRateBps = Math.max(
    rule.minMonthlyRateBps,
    Math.min(rule.maxMonthlyRateBps, monthlyRateBps)
  );

  // Linear pro-rata 30-day commercial basis using exact BigInt arithmetic:
  // discount = nominal * (monthlyRateBps / 10_000) * (termDays / 30)
  const discountCents = mulDivRoundHalfUp(
    nominalCents,
    monthlyRateBps * termDays,
    30 * 10_000
  );

  // IOF calculation (optional toggle, default true for transparency; 0.38% fixed + daily capped at 365 days)
  const includeIof = params.includeIof ?? true;
  let iofCents = 0;
  if (includeIof && (rule.iofFixedBps > 0 || rule.iofDailyMicros > 0)) {
    const cappedDays = Math.min(termDays, 365);
    const fixedIof = mulDivRoundHalfUp(nominalCents, rule.iofFixedBps, 10_000);
    const dailyIof = mulDivRoundHalfUp(
      nominalCents,
      rule.iofDailyMicros * cappedDays,
      1_000_000
    );
    iofCents = fixedIof + dailyIof;
  }

  const operationalFeeCents = rule.operationalFeeCents;
  const totalCostCents = discountCents + iofCents + operationalFeeCents;
  const netCents = nominalCents - totalCostCents;

  if (netCents <= 0) {
    throw new Error("Custos excedem o valor nominal para os parâmetros informados.");
  }

  // Internal revenue & funding decomposition
  const commissionBps =
    override?.customCommissionBps ?? rule.avellariCommissionBps;
  const fundingBps = override?.customFundingCostBps ?? rule.fundingCostBps;

  const avellariCommissionCents = mulDivRoundHalfUp(
    nominalCents,
    commissionBps * termDays,
    30 * 10_000
  );
  const fundingCostCents = mulDivRoundHalfUp(
    nominalCents,
    fundingBps * termDays,
    30 * 10_000
  );

  const effectivePeriodRateBps = mulDivRoundHalfUp(
    totalCostCents,
    10_000,
    nominalCents
  );

  return {
    pricingRuleVersionId: rule.id,
    pricingRuleVersionNumber: rule.versionNumber,
    nominalCents,
    termDays,
    monthlyRateBps,
    effectivePeriodRateBps,
    discountCents,
    iofCents,
    operationalFeeCents,
    totalCostCents,
    netCents,
    avellariCommissionCents,
    fundingCostCents,
  };
}
