"use client";

import React, { useState } from "react";
import { formatBRL } from "@/lib/validators";

function toCents(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

function pct(n: number): string {
  if (!Number.isFinite(n)) return "0,00%";
  return `${n.toFixed(2).replace(".", ",")}%`;
}

export function FinancialCalculatorSuite({ slug }: { slug: string }) {
  // 1. Hora médica
  const [shiftVal, setShiftVal] = useState(1800);
  const [shiftHrs, setShiftHrs] = useState(12);
  const [commuteHrs, setCommuteHrs] = useState(1.5);
  const [directCosts, setDirectCosts] = useState(120);
  const [taxRateHm, setTaxRateHm] = useState(10);

  // 2. Plantões mensais
  const [dayCount, setDayCount] = useState(4);
  const [dayVal, setDayVal] = useState(1600);
  const [nightCount, setNightCount] = useState(4);
  const [nightVal, setNightVal] = useState(1900);
  const [wkndCount, setWkndCount] = useState(2);
  const [wkndVal, setWkndVal] = useState(2100);
  const [incomeGoal, setIncomeGoal] = useState(20000);

  // 3. Comparador de custo de antecipação
  const [compNominal, setCompNominal] = useState(10000);
  const [compDays, setCompDays] = useState(45);
  const [rateA, setRateA] = useState(2.35);
  const [feeA, setFeeA] = useState(0);
  const [iofA, setIofA] = useState(true);
  const [rateB, setRateB] = useState(2.9);
  const [feeB, setFeeB] = useState(50);
  const [iofB, setIofB] = useState(true);

  // 4. Calculadora de deságio
  const [desNominal, setDesNominal] = useState(5000);
  const [desDays, setDesDays] = useState(30);
  const [desMonthlyRate, setDesMonthlyRate] = useState(2.25);
  const [desIncludeIof, setDesIncludeIof] = useState(true);

  // 5. Conversor deságio -> custo efetivo
  const [convNominal, setConvNominal] = useState(5000);
  const [convNet, setConvNet] = useState(4800);
  const [convDays, setConvDays] = useState(30);

  // 6. Fluxo de caixa médico
  const [in30, setIn30] = useState(12000);
  const [in60, setIn60] = useState(15000);
  const [in90, setIn90] = useState(18000);
  const [monthlyFixedExp, setMonthlyFixedExp] = useState(14500);
  const [currentCash, setCurrentCash] = useState(5000);

  // 7. Impacto de atrasos
  const [delayedAmount, setDelayedAmount] = useState(12000);
  const [delayDays, setDelayDays] = useState(45);
  const [oppMonthlyRate, setOppMonthlyRate] = useState(1.0);
  const [altDebtRate, setAltDebtRate] = useState(6.5);

  // 8. Comparador de propostas de plantão
  const [pAVal, setPAVal] = useState(1700);
  const [pAHrs, setPAHrs] = useState(12);
  const [pACommute, setPACommute] = useState(1);
  const [pADays, setPADays] = useState(30);
  const [pBVal, setPBVal] = useState(1850);
  const [pBHrs, setPBHrs] = useState(12);
  const [pBCommute, setPBCommute] = useState(2);
  const [pBDays, setPBDays] = useState(90);
  const [pDiscountRate, setPDiscountRate] = useState(1.2);

  // 9. Remuneração médica líquida
  const [grossMonthly, setGrossMonthly] = useState(22000);
  const [regime, setRegime] = useState<"simples3" | "simples5" | "presumido" | "custom">("simples3");
  const [customTaxPct, setCustomTaxPct] = useState(10.5);
  const [inssValue, setInssValue] = useState(650);
  const [acctCosts, setAcctCosts] = useState(550);

  const inputClass =
    "mt-1 w-full border border-[#12382F]/22 bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums text-[#171B1D]";
  const labelClass = "block text-xs font-medium text-[#171B1D]";

  if (slug === "calculadora-hora-medica") {
    const totalHours = Math.max(0.5, shiftHrs + commuteHrs);
    const grossPerHour = shiftVal / Math.max(1, shiftHrs);
    const netAfterCostsAndTax = Math.max(
      0,
      shiftVal * (1 - taxRateHm / 100) - directCosts
    );
    const realPerHour = netAfterCostsAndTax / totalHours;

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Valor bruto do plantão (R$)</label>
            <input type="number" min={0} step={50} value={shiftVal} onChange={(e) => setShiftVal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Carga horária do plantão (h)</label>
            <input type="number" min={1} max={48} value={shiftHrs} onChange={(e) => setShiftHrs(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Deslocamento ida + volta (h)</label>
            <input type="number" min={0} max={12} step={0.5} value={commuteHrs} onChange={(e) => setCommuteHrs(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Custos diretos (transporte/alimentação R$)</label>
            <input type="number" min={0} step={10} value={directCosts} onChange={(e) => setDirectCosts(Number(e.target.value))} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Alíquota tributária estimada (%)</label>
            <input type="number" min={0} max={35} step={0.5} value={taxRateHm} onChange={(e) => setTaxRateHm(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-3">
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Hora bruta (no hospital)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#171B1D]">{formatBRL(toCents(grossPerHour))}/h</p>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Líquido do plantão</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#12382F]">{formatBRL(toCents(netAfterCostsAndTax))}</p>
          </div>
          <div className="border border-[#12382F] bg-[#12382F] p-4 text-[#F4F1EA]">
            <span className="text-[11px] text-[#C4A875]">Hora líquida real ({totalHours}h)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{formatBRL(toCents(realPerHour))}/h</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "calculadora-plantoes-mensais") {
    const totalShifts = dayCount + nightCount + wkndCount;
    const totalRevenue = dayCount * dayVal + nightCount * nightVal + wkndCount * wkndVal;
    const avgShift = totalShifts > 0 ? totalRevenue / totalShifts : 1800;
    const weeklyHours = (totalShifts * 12) / 4.33;
    const gap = Math.max(0, incomeGoal - totalRevenue);
    const extraNeeded = avgShift > 0 ? Math.ceil(gap / avgShift) : 0;

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Plantões diurnos/mês (12h)</label>
            <input type="number" min={0} max={31} value={dayCount} onChange={(e) => setDayCount(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Valor plantão diurno (R$)</label>
            <input type="number" min={0} step={50} value={dayVal} onChange={(e) => setDayVal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Plantões noturnos/mês (12h)</label>
            <input type="number" min={0} max={31} value={nightCount} onChange={(e) => setNightCount(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Valor plantão noturno (R$)</label>
            <input type="number" min={0} step={50} value={nightVal} onChange={(e) => setNightVal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Plantões fim de semana/mês (12h)</label>
            <input type="number" min={0} max={12} value={wkndCount} onChange={(e) => setWkndCount(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Valor fim de semana (R$)</label>
            <input type="number" min={0} step={50} value={wkndVal} onChange={(e) => setWkndVal(Number(e.target.value))} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Meta mensal bruta (R$)</label>
            <input type="number" min={0} step={500} value={incomeGoal} onChange={(e) => setIncomeGoal(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-3">
          <div className="border border-[#12382F] bg-[#12382F] p-4 text-[#F4F1EA]">
            <span className="text-[11px] text-[#C4A875]">Faturamento mensal ({totalShifts} plantões)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{formatBRL(toCents(totalRevenue))}</p>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Carga horária média</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#12382F]">{weeklyHours.toFixed(1).replace(".", ",")} h/sem</p>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Status frente à meta</span>
            <p className="mt-1 text-sm font-semibold text-[#12382F]">
              {gap === 0 ? "Meta atingida" : `Faltam ${formatBRL(toCents(gap))} (~${extraNeeded} plantão(ões))`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "comparador-custo-antecipacao") {
    const calcOffer = (rate: number, fee: number, useIof: boolean) => {
      const disc = compNominal * (rate / 100) * (compDays / 30);
      const iof = useIof ? compNominal * (0.0038 + 0.000082 * Math.min(compDays, 365)) : 0;
      const total = disc + iof + fee;
      const net = Math.max(0, compNominal - total);
      const effPeriod = compNominal > 0 ? (total / compNominal) * 100 : 0;
      return { disc, iof, total, net, effPeriod };
    };
    const a = calcOffer(rateA, feeA, iofA);
    const b = calcOffer(rateB, feeB, iofB);
    const diff = a.net - b.net;

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Valor nominal dos recebíveis (R$)</label>
            <input type="number" min={500} step={500} value={compNominal} onChange={(e) => setCompNominal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Prazo até vencimento (dias)</label>
            <input type="number" min={5} max={180} value={compDays} onChange={(e) => setCompDays(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border border-[#12382F]/18 bg-[#F4F1EA]/50 p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#12382F]">Proposta A</p>
            <div>
              <label className={labelClass}>Taxa mensal (% a.m.)</label>
              <input type="number" min={0} max={15} step={0.05} value={rateA} onChange={(e) => setRateA(Number(e.target.value))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Tarifa fixa adicional (R$)</label>
              <input type="number" min={0} step={10} value={feeA} onChange={(e) => setFeeA(Number(e.target.value))} className={inputClass} />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={iofA} onChange={(e) => setIofA(e.target.checked)} className="accent-[#12382F]" />
              Incluir estimativa de IOF
            </label>
            <div className="border-t border-[#12382F]/12 pt-2 text-xs">
              <p>Custo total: <strong className="tabular-nums">{formatBRL(toCents(a.total))} ({pct(a.effPeriod)})</strong></p>
              <p className="font-editorial text-2xl font-semibold text-[#12382F] tabular-nums mt-1">Líquido: {formatBRL(toCents(a.net))}</p>
            </div>
          </div>

          <div className="border border-[#12382F]/18 bg-[#F4F1EA]/50 p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#12382F]">Proposta B</p>
            <div>
              <label className={labelClass}>Taxa mensal (% a.m.)</label>
              <input type="number" min={0} max={15} step={0.05} value={rateB} onChange={(e) => setRateB(Number(e.target.value))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Tarifa fixa adicional (R$)</label>
              <input type="number" min={0} step={10} value={feeB} onChange={(e) => setFeeB(Number(e.target.value))} className={inputClass} />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={iofB} onChange={(e) => setIofB(e.target.checked)} className="accent-[#12382F]" />
              Incluir estimativa de IOF
            </label>
            <div className="border-t border-[#12382F]/12 pt-2 text-xs">
              <p>Custo total: <strong className="tabular-nums">{formatBRL(toCents(b.total))} ({pct(b.effPeriod)})</strong></p>
              <p className="font-editorial text-2xl font-semibold text-[#12382F] tabular-nums mt-1">Líquido: {formatBRL(toCents(b.net))}</p>
            </div>
          </div>
        </div>
        <div className="border-l-2 border-[#C4A875] bg-[#12382F] p-4 text-xs text-[#F4F1EA]">
          {Math.abs(diff) < 0.01
            ? "As duas propostas entregam o mesmo valor líquido."
            : diff > 0
              ? `A Proposta A entrega ${formatBRL(toCents(diff))} a mais no valor líquido para o prazo de ${compDays} dias.`
              : `A Proposta B entrega ${formatBRL(toCents(Math.abs(diff)))} a mais no valor líquido para o prazo de ${compDays} dias.`}
        </div>
      </div>
    );
  }

  if (slug === "calculadora-desagio") {
    const linearDisc = desNominal * (desMonthlyRate / 100) * (desDays / 30);
    const compoundFactor = Math.pow(1 + desMonthlyRate / 100, desDays / 30) - 1;
    const compoundDisc = desNominal * compoundFactor;
    const iof = desIncludeIof ? desNominal * (0.0038 + 0.000082 * Math.min(desDays, 365)) : 0;
    const netLinear = Math.max(0, desNominal - linearDisc - iof);

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Valor nominal (R$)</label>
            <input type="number" min={100} step={100} value={desNominal} onChange={(e) => setDesNominal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Prazo (dias)</label>
            <input type="number" min={1} max={365} value={desDays} onChange={(e) => setDesDays(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Taxa mensal (% a.m.)</label>
            <input type="number" min={0} max={15} step={0.05} value={desMonthlyRate} onChange={(e) => setDesMonthlyRate(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-[#171B1D]">
          <input type="checkbox" checked={desIncludeIof} onChange={(e) => setDesIncludeIof(e.target.checked)} className="accent-[#12382F]" />
          Somar estimativa de IOF de crédito (0,38% fixo + 0,0082%/dia)
        </label>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-3">
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Deságio linear (base 30d)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#171B1D]">{formatBRL(toCents(linearDisc))}</p>
            <span className="text-[11px] text-[#55615D]">Equiv. composto: {formatBRL(toCents(compoundDisc))}</span>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">IOF estimado</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#171B1D]">{formatBRL(toCents(iof))}</p>
          </div>
          <div className="bg-[#12382F] p-4 text-[#F4F1EA]">
            <span className="text-[11px] text-[#C4A875]">Líquido estimado (linear)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{formatBRL(toCents(netLinear))}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "conversor-desagio-custo-efetivo") {
    const discountReais = Math.max(0, convNominal - convNet);
    const nominalDiscountPct = convNominal > 0 ? (discountReais / convNominal) * 100 : 0;
    const effectivePeriodPct = convNet > 0 ? (discountReais / convNet) * 100 : 0;
    const monthlyLinearPct = convDays > 0 ? effectivePeriodPct * (30 / convDays) : 0;
    const monthlyCompoundPct =
      convNet > 0 && convDays > 0
        ? (Math.pow(convNominal / convNet, 30 / convDays) - 1) * 100
        : 0;

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Valor nominal do recebível (R$)</label>
            <input type="number" min={100} step={100} value={convNominal} onChange={(e) => setConvNominal(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Valor líquido recebido (R$)</label>
            <input type="number" min={1} step={50} value={convNet} onChange={(e) => setConvNet(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Prazo antecipado (dias)</label>
            <input type="number" min={1} max={365} value={convDays} onChange={(e) => setConvDays(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-4">
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Desconto em reais</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums">{formatBRL(toCents(discountReais))}</p>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Deságio s/ nominal</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums">{pct(nominalDiscountPct)}</p>
          </div>
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Custo efetivo no período</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#12382F]">{pct(effectivePeriodPct)}</p>
          </div>
          <div className="bg-[#12382F] p-4 text-[#F4F1EA]">
            <span className="text-[11px] text-[#C4A875]">Equivalente mensal (comp.)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{pct(monthlyCompoundPct)}</p>
            <span className="text-[10px] text-[#F4F1EA]/70">Linear: {pct(monthlyLinearPct)} a.m.</span>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "calculadora-fluxo-caixa-medico") {
    const m1 = currentCash + in30 - monthlyFixedExp;
    const m2 = m1 + in60 - monthlyFixedExp;
    const m3 = m2 + in90 - monthlyFixedExp;
    const minBalance = Math.min(m1, m2, m3);

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Saldo em caixa hoje (R$)</label>
            <input type="number" step={500} value={currentCash} onChange={(e) => setCurrentCash(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Despesas fixas + tributos por mês (R$)</label>
            <input type="number" min={0} step={500} value={monthlyFixedExp} onChange={(e) => setMonthlyFixedExp(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Entradas previstas em 0–30 dias (R$)</label>
            <input type="number" min={0} step={500} value={in30} onChange={(e) => setIn30(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Entradas previstas em 31–60 dias (R$)</label>
            <input type="number" min={0} step={500} value={in60} onChange={(e) => setIn60(Number(e.target.value))} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Entradas previstas em 61–90 dias (R$)</label>
            <input type="number" min={0} step={500} value={in90} onChange={(e) => setIn90(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-3">
          {[
            { label: "Saldo projetado — Mês 1", val: m1 },
            { label: "Saldo projetado — Mês 2", val: m2 },
            { label: "Saldo projetado — Mês 3", val: m3 },
          ].map((m) => (
            <div key={m.label} className={`p-4 ${m.val < 0 ? "border border-red-700/40 bg-red-50" : "bg-[#F4F1EA]"}`}>
              <span className="text-[11px] text-[#55615D]">{m.label}</span>
              <p className={`font-editorial mt-1 text-2xl font-semibold tabular-nums ${m.val < 0 ? "text-red-800" : "text-[#12382F]"}`}>
                {m.val < 0 ? `− ${formatBRL(toCents(Math.abs(m.val)))}` : formatBRL(toCents(m.val))}
              </p>
            </div>
          ))}
        </div>
        {minBalance < 0 && (
          <p className="border-l-2 border-red-700 bg-red-50 px-4 py-3 text-xs text-red-900">
            Gargalo de caixa identificado de{" "}
            <strong>{formatBRL(toCents(Math.abs(minBalance)))}</strong>. Avalie
            antecipar parte dos recebíveis de 60–90 dias apenas se o deságio for
            menor que o custo de financiamento bancário alternativo.
          </p>
        )}
      </div>
    );
  }

  if (slug === "calculadora-impacto-atrasos") {
    const oppCost = delayedAmount * (Math.pow(1 + oppMonthlyRate / 100, delayDays / 30) - 1);
    const debtCost = delayedAmount * (Math.pow(1 + altDebtRate / 100, delayDays / 30) - 1);

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Valor retido / em atraso (R$)</label>
            <input type="number" min={100} step={500} value={delayedAmount} onChange={(e) => setDelayedAmount(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Dias de atraso adicionais</label>
            <input type="number" min={1} max={365} value={delayDays} onChange={(e) => setDelayDays(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Custo de oportunidade mensal (ex: CDI % a.m.)</label>
            <input type="number" min={0} max={10} step={0.1} value={oppMonthlyRate} onChange={(e) => setOppMonthlyRate(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Custo alternativo se usar cheque especial/cartão (% a.m.)</label>
            <input type="number" min={0} max={25} step={0.25} value={altDebtRate} onChange={(e) => setAltDebtRate(Number(e.target.value))} className={inputClass} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-2">
          <div className="bg-[#F4F1EA] p-4">
            <span className="text-[11px] text-[#55615D]">Perda de rendimento (custo de oportunidade)</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#12382F]">{formatBRL(toCents(oppCost))}</p>
          </div>
          <div className="bg-[#12382F] p-4 text-[#F4F1EA]">
            <span className="text-[11px] text-[#C4A875]">Impacto se recorrer a crédito bancário caro</span>
            <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{formatBRL(toCents(debtCost))}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "comparador-propostas-plantao") {
    const pvA = pAVal / Math.pow(1 + pDiscountRate / 100, pADays / 30);
    const pvB = pBVal / Math.pow(1 + pDiscountRate / 100, pBDays / 30);
    const hrA = pvA / Math.max(1, pAHrs + pACommute);
    const hrB = pvB / Math.max(1, pBHrs + pBCommute);

    return (
      <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
        <div>
          <label className={labelClass}>Taxa de desconto mensal para valor presente (% a.m.)</label>
          <input type="number" min={0} max={10} step={0.1} value={pDiscountRate} onChange={(e) => setPDiscountRate(Number(e.target.value))} className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="bg-[#F4F1EA]/60 p-4 space-y-2">
            <p className="text-xs font-semibold text-[#12382F]">Escala / Proposta A</p>
            <input type="number" value={pAVal} onChange={(e) => setPAVal(Number(e.target.value))} placeholder="Valor (R$)" className={inputClass} />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={pAHrs} onChange={(e) => setPAHrs(Number(e.target.value))} placeholder="Horas" className={inputClass} />
              <input type="number" step={0.5} value={pACommute} onChange={(e) => setPACommute(Number(e.target.value))} placeholder="Desloc." className={inputClass} />
              <input type="number" value={pADays} onChange={(e) => setPADays(Number(e.target.value))} placeholder="Dias pgto" className={inputClass} />
            </div>
            <p className="pt-2 text-xs">Valor presente: <strong>{formatBRL(toCents(pvA))}</strong> · Hora real: <strong className="text-[#12382F]">{formatBRL(toCents(hrA))}/h</strong></p>
          </div>
          <div className="bg-[#F4F1EA]/60 p-4 space-y-2">
            <p className="text-xs font-semibold text-[#12382F]">Escala / Proposta B</p>
            <input type="number" value={pBVal} onChange={(e) => setPBVal(Number(e.target.value))} placeholder="Valor (R$)" className={inputClass} />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={pBHrs} onChange={(e) => setPBHrs(Number(e.target.value))} placeholder="Horas" className={inputClass} />
              <input type="number" step={0.5} value={pBCommute} onChange={(e) => setPBCommute(Number(e.target.value))} placeholder="Desloc." className={inputClass} />
              <input type="number" value={pBDays} onChange={(e) => setPBDays(Number(e.target.value))} placeholder="Dias pgto" className={inputClass} />
            </div>
            <p className="pt-2 text-xs">Valor presente: <strong>{formatBRL(toCents(pvB))}</strong> · Hora real: <strong className="text-[#12382F]">{formatBRL(toCents(hrB))}/h</strong></p>
          </div>
        </div>
        <div className="bg-[#12382F] p-4 text-xs text-[#F4F1EA]">
          {hrA >= hrB
            ? `Pela ótica de valor presente por hora dedicada, a Proposta A (${formatBRL(toCents(hrA))}/h) supera a Proposta B (${formatBRL(toCents(hrB))}/h).`
            : `Pela ótica de valor presente por hora dedicada, a Proposta B (${formatBRL(toCents(hrB))}/h) supera a Proposta A (${formatBRL(toCents(hrA))}/h).`}
        </div>
      </div>
    );
  }

  // 9. Calculadora de remuneração médica líquida (premissas configuráveis)
  const effectiveTaxPct =
    regime === "simples3"
      ? 8.5
      : regime === "simples5"
        ? 16.5
        : regime === "presumido"
          ? 14.33
          : customTaxPct;
  const taxReais = grossMonthly * (effectiveTaxPct / 100);
  const netMonthly = Math.max(0, grossMonthly - taxReais - inssValue - acctCosts);

  return (
    <div className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Faturamento mensal bruto (R$)</label>
          <input type="number" min={0} step={500} value={grossMonthly} onChange={(e) => setGrossMonthly(Number(e.target.value))} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Premissa de regime tributário</label>
          <select
            value={regime}
            onChange={(e) => setRegime(e.target.value as typeof regime)}
            className={inputClass}
          >
            <option value="simples3">Simples Nacional — Anexo III (ref. 8,5%)</option>
            <option value="presumido">Lucro Presumido (ref. 14,33% c/ ISS 3%)</option>
            <option value="simples5">Simples Nacional — Anexo V (ref. 16,5%)</option>
            <option value="custom">Informar alíquota efetiva exata (%)</option>
          </select>
        </div>
        {regime === "custom" && (
          <div className="sm:col-span-2">
            <label className={labelClass}>Alíquota efetiva informada pela sua contabilidade (%)</label>
            <input type="number" min={0} max={35} step={0.1} value={customTaxPct} onChange={(e) => setCustomTaxPct(Number(e.target.value))} className={inputClass} />
          </div>
        )}
        <div>
          <label className={labelClass}>INSS / Pró-labore estimado (R$/mês)</label>
          <input type="number" min={0} step={50} value={inssValue} onChange={(e) => setInssValue(Number(e.target.value))} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Contabilidade e custos fixos PJ (R$/mês)</label>
          <input type="number" min={0} step={50} value={acctCosts} onChange={(e) => setAcctCosts(Number(e.target.value))} className={inputClass} />
        </div>
      </div>
      <div className="grid gap-3 border-t border-[#12382F]/12 pt-5 sm:grid-cols-3">
        <div className="bg-[#F4F1EA] p-4">
          <span className="text-[11px] text-[#55615D]">Tributos estimados ({pct(effectiveTaxPct)})</span>
          <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums">{formatBRL(toCents(taxReais))}</p>
        </div>
        <div className="bg-[#F4F1EA] p-4">
          <span className="text-[11px] text-[#55615D]">INSS + Custos fixos</span>
          <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums">{formatBRL(toCents(inssValue + acctCosts))}</p>
        </div>
        <div className="bg-[#12382F] p-4 text-[#F4F1EA]">
          <span className="text-[11px] text-[#C4A875]">Remuneração líquida estimada</span>
          <p className="font-editorial mt-1 text-2xl font-semibold tabular-nums text-[#FFFFFF]">{formatBRL(toCents(netMonthly))}</p>
        </div>
      </div>
    </div>
  );
}
