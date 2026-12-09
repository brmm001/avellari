"use client";

import React, { useState } from "react";
import {
  formatBRL,
  formatCNPJInput,
  formatDateBR,
  parseBRLToCents,
} from "@/lib/validators";

export interface EntitiesPayload {
  doctors: Array<{
    id: string;
    fullName: string;
    email: string;
    accountStatus: string;
    cpfMasked: string;
    crm: string;
    personType: string;
    pjCnpj: string | null;
    whatsapp: string;
    kycStatus: string;
    crmVerificationStatus: string;
    riskRating: string;
    exposureLimitCents: number;
    bankSummaryMasked: string | null;
    bankOwnershipStatus: string;
  }>;
  companies: Array<{
    id: string;
    legalName: string;
    tradeName: string;
    cnpj: string;
    companyType: string;
    isPartnerCompany: boolean;
    riskRating: string;
    exposureLimitCents: number;
    defaultPaymentDays: number;
    onboardingStatus: string;
  }>;
  partners: Array<{
    id: string;
    name: string;
    legalName: string;
    cnpj: string;
    partnerType: string;
    integrationMode: string;
    fundingLimitCents: number;
    allocatedCents: number;
    baseFundingCostBps: number;
    defaultMonthlyRateBps: number;
    isActive: boolean;
  }>;
  receivables: Array<{
    id: string;
    solicitationId: string | null;
    payerName: string;
    description: string;
    invoiceNumber: string | null;
    dueDate: string;
    nominalCents: number;
    status: string;
    payerConfirmed: boolean;
    registryStatus: string;
  }>;
  riskAlerts: Array<{
    id: string;
    solicitationId: string;
    alertType: string;
    severity: string;
    description: string;
    status: string;
    createdAt: string;
  }>;
  contracts: Array<{
    id: string;
    contractNumber: string;
    solicitationId: string;
    partnerName: string;
    templateVersion: string;
    status: string;
    signedAt: string | null;
    documentSha256: string;
    bankSnapshotMasked: string;
  }>;
}

export function AdminEntitiesView({
  section,
  entities,
  onReload,
  onOpenSolicitation,
}: {
  section:
    | "medicos"
    | "empresas"
    | "pagadores"
    | "recebiveis"
    | "credito"
    | "parceiros"
    | "contratos"
    | "funding";
  entities: EntitiesPayload;
  onReload: () => void;
  onOpenSolicitation: (id: string) => void;
}) {
  const [feedback, setFeedback] = useState<string | null>(null);

  // New Company / Payer form
  const [compLegal, setCompLegal] = useState("");
  const [compTrade, setCompTrade] = useState("");
  const [compCnpj, setCompCnpj] = useState("");
  const [compType, setCompType] = useState<"HOSPITAL" | "CLINIC" | "COOPERATIVE" | "STAFFING_COMPANY" | "HEALTH_PLAN">("HOSPITAL");
  const [compRating, setCompRating] = useState<"A" | "B" | "C" | "D" | "E">("B");
  const [compLimit, setCompLimit] = useState("2.000.000,00");
  const [compPartner, setCompPartner] = useState(false);

  // New Financial Partner form
  const [partName, setPartName] = useState("");
  const [partLegal, setPartLegal] = useState("");
  const [partCnpj, setPartCnpj] = useState("");
  const [partType, setPartType] = useState<"SECURITIZADORA" | "FIDC" | "SCD" | "BANK" | "FACTORING">("FIDC");
  const [partLimit, setPartLimit] = useState("10.000.000,00");
  const [partCostBps, setPartCostBps] = useState(140);
  const [partRateBps, setPartRateBps] = useState(235);

  async function postEntityAction(payload: Record<string, unknown>, okMsg: string) {
    setFeedback(null);
    const res = await fetch("/api/admin/entities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setFeedback(res.ok ? okMsg : json.error || "Erro na operação.");
    if (res.ok) onReload();
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="border-l-2 border-[#12382F] bg-[#FFFFFF] px-4 py-2.5 text-xs font-medium text-[#12382F]">
          {feedback}
        </div>
      )}

      {/* MÉDICOS */}
      {section === "medicos" && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            Médicos cadastrados ({entities.doctors.length})
          </h2>
          <p className="mt-1 text-xs text-[#55615D]">
            Na ausência de bureau externo conectado, a conferência de CPF, CRM e
            titularidade bancária ocorre via validação manual explícita.
          </p>
          <div className="mt-4 divide-y divide-[#12382F]/10 text-xs">
            {entities.doctors.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <p className="font-semibold text-[#171B1D]">
                    {d.fullName} · {d.crm} ({d.personType})
                  </p>
                  <p className="text-[#55615D]">
                    CPF {d.cpfMasked} · {d.email} · Limite:{" "}
                    {formatBRL(d.exposureLimitCents)}
                  </p>
                  <p className="text-[11px] text-[#12382F]">
                    KYC: {d.kycStatus} · CRM: {d.crmVerificationStatus} · Banco:{" "}
                    {d.bankOwnershipStatus}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    postEntityAction(
                      {
                        action: "VERIFY_DOCTOR",
                        doctorId: d.id,
                        kycStatus: "MANUAL_VERIFIED",
                        crmVerificationStatus: "MANUAL_VERIFIED",
                        bankOwnershipStatus: d.bankSummaryMasked
                          ? "MANUAL_VERIFIED"
                          : "UNVERIFIED",
                        riskRating: "A",
                      },
                      `Validação manual confirmada para ${d.fullName}.`
                    )
                  }
                  className="border border-[#12382F] px-3 py-1.5 text-[11px] font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                >
                  Validar KYC/CRM manualmente
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EMPRESAS / PAGADORES */}
      {(section === "empresas" || section === "pagadores") && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postEntityAction(
                {
                  action: "CREATE_COMPANY",
                  legalName: compLegal,
                  tradeName: compTrade,
                  cnpj: compCnpj,
                  companyType: compType,
                  isPartnerCompany: compPartner,
                  riskRating: compRating,
                  exposureLimitCents: parseBRLToCents(compLimit),
                },
                "Empresa / pagador cadastrado com sucesso."
              );
              setCompLegal("");
              setCompTrade("");
              setCompCnpj("");
            }}
            className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3 lg:col-span-4 text-xs"
          >
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Novo pagador / empresa
            </h2>
            <input
              type="text"
              required
              placeholder="Nome fantasia"
              value={compTrade}
              onChange={(e) => setCompTrade(e.target.value)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="Razão social"
              value={compLegal}
              onChange={(e) => setCompLegal(e.target.value)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="CNPJ"
              value={compCnpj}
              onChange={(e) => setCompCnpj(formatCNPJInput(e.target.value))}
              className="w-full border border-[#12382F]/22 px-3 py-2 tabular-nums"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={compType}
                onChange={(e) =>
                  setCompType(e.target.value as typeof compType)
                }
                className="border border-[#12382F]/22 px-2 py-2"
              >
                <option value="HOSPITAL">Hospital</option>
                <option value="CLINIC">Clínica</option>
                <option value="COOPERATIVE">Cooperativa</option>
                <option value="STAFFING_COMPANY">Gestora de Escalas</option>
                <option value="HEALTH_PLAN">Operadora</option>
              </select>
              <select
                value={compRating}
                onChange={(e) =>
                  setCompRating(e.target.value as typeof compRating)
                }
                className="border border-[#12382F]/22 px-2 py-2"
              >
                <option value="A">Rating A</option>
                <option value="B">Rating B</option>
                <option value="C">Rating C</option>
                <option value="D">Rating D</option>
                <option value="E">Rating E</option>
              </select>
            </div>
            <input
              type="text"
              value={compLimit}
              onChange={(e) => setCompLimit(e.target.value)}
              placeholder="Limite de exposição (R$)"
              className="w-full border border-[#12382F]/22 px-3 py-2 tabular-nums"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={compPartner}
                onChange={(e) => setCompPartner(e.target.checked)}
                className="accent-[#12382F]"
              />
              Empresa médica parceira com portal ativo
            </label>
            <button
              type="submit"
              className="w-full bg-[#12382F] py-2.5 font-semibold text-[#FFFFFF]"
            >
              Cadastrar pagador
            </button>
          </form>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 lg:col-span-8 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              {section === "empresas" ? "Empresas médicas" : "Pagadores homologados"} (
              {entities.companies.length})
            </h2>
            <div className="mt-3 divide-y divide-[#12382F]/10">
              {entities.companies.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#171B1D]">
                      {c.tradeName} · Rating {c.riskRating}
                    </p>
                    <p className="text-[#55615D]">
                      {formatCNPJInput(c.cnpj)} · {c.companyType} · Limite{" "}
                      {formatBRL(c.exposureLimitCents)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px]">
                      {c.isPartnerCompany ? "Parceira" : "Pagador"} · {c.onboardingStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        postEntityAction(
                          {
                            action: "UPDATE_COMPANY",
                            companyId: c.id,
                            onboardingStatus:
                              c.onboardingStatus === "ACTIVE" ? "BLOCKED" : "ACTIVE",
                          },
                          `Status do pagador ${c.tradeName} atualizado.`
                        )
                      }
                      className="border border-[#12382F]/25 px-2.5 py-1 text-[11px]"
                    >
                      {c.onboardingStatus === "ACTIVE" ? "Bloquear" : "Ativar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RECEBÍVEIS */}
      {section === "recebiveis" && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 text-xs">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            Carteira de recebíveis ({entities.receivables.length})
          </h2>
          <div className="mt-4 divide-y divide-[#12382F]/10">
            {entities.receivables.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-semibold text-[#171B1D]">{r.description}</p>
                  <p className="text-[#55615D]">
                    {r.payerName} · Venc. {formatDateBR(r.dueDate)} ·{" "}
                    {r.invoiceNumber ? `NF ${r.invoiceNumber}` : "Sem NF"} · Registro:{" "}
                    {r.registryStatus}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums text-[#12382F]">
                    {formatBRL(r.nominalCents)}
                  </span>
                  <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2 py-0.5">
                    {r.status}
                  </span>
                  {r.solicitationId && (
                    <button
                      type="button"
                      onClick={() => onOpenSolicitation(r.solicitationId!)}
                      className="font-semibold text-[#12382F] underline"
                    >
                      Abrir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ANÁLISE DE CRÉDITO & RISCO */}
      {section === "credito" && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 text-xs">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            Fila de análise de risco e alertas antifraude ({entities.riskAlerts.length})
          </h2>
          <div className="mt-4 divide-y divide-[#12382F]/10">
            {entities.riskAlerts.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <span className="font-semibold text-amber-900">
                    [{a.severity}] {a.alertType}
                  </span>
                  <p className="text-[#171B1D]">{a.description}</p>
                  <p className="text-[11px] text-[#55615D]">Status: {a.status}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSolicitation(a.solicitationId)}
                    className="border border-[#12382F]/25 px-3 py-1 font-medium text-[#12382F]"
                  >
                    Inspecionar solicitação
                  </button>
                  {a.status === "OPEN" && (
                    <button
                      type="button"
                      onClick={() =>
                        postEntityAction(
                          { action: "RESOLVE_ALERT", alertId: a.id, status: "RESOLVED" },
                          "Alerta resolvido."
                        )
                      }
                      className="bg-[#12382F] px-3 py-1 font-semibold text-[#FFFFFF]"
                    >
                      Resolver
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PARCEIROS FINANCEIROS & FUNDING */}
      {(section === "parceiros" || section === "funding") && (
        <div className="grid gap-6 lg:grid-cols-12 text-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postEntityAction(
                {
                  action: "CREATE_PARTNER",
                  name: partName,
                  legalName: partLegal,
                  cnpj: partCnpj,
                  partnerType: partType,
                  integrationMode: "MANUAL",
                  fundingLimitCents: parseBRLToCents(partLimit),
                  baseFundingCostBps: Number(partCostBps),
                  defaultMonthlyRateBps: Number(partRateBps),
                },
                "Parceiro financeiro cadastrado."
              );
              setPartName("");
              setPartLegal("");
              setPartCnpj("");
            }}
            className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3 lg:col-span-4"
          >
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Novo financiador / FIDC
            </h2>
            <input
              type="text"
              required
              placeholder="Nome comercial"
              value={partName}
              onChange={(e) => setPartName(e.target.value)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="Razão social completa"
              value={partLegal}
              onChange={(e) => setPartLegal(e.target.value)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="CNPJ"
              value={partCnpj}
              onChange={(e) => setPartCnpj(formatCNPJInput(e.target.value))}
              className="w-full border border-[#12382F]/22 px-3 py-2 tabular-nums"
            />
            <select
              value={partType}
              onChange={(e) => setPartType(e.target.value as typeof partType)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            >
              <option value="SECURITIZADORA">Securitizadora</option>
              <option value="FIDC">FIDC</option>
              <option value="SCD">SCD / Instituição Financeira</option>
              <option value="BANK">Banco</option>
              <option value="FACTORING">Fomento</option>
            </select>
            <input
              type="text"
              value={partLimit}
              onChange={(e) => setPartLimit(e.target.value)}
              placeholder="Limite de funding (R$)"
              className="w-full border border-[#12382F]/22 px-3 py-2 tabular-nums"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-[#55615D]">Funding (bps/mês)</span>
                <input
                  type="number"
                  value={partCostBps}
                  onChange={(e) => setPartCostBps(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
              <div>
                <span className="text-[10px] text-[#55615D]">Taxa padrão (bps/mês)</span>
                <input
                  type="number"
                  value={partRateBps}
                  onChange={(e) => setPartRateBps(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-[#12382F] py-2.5 font-semibold text-[#FFFFFF]"
            >
              Adicionar financiador
            </button>
          </form>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 lg:col-span-8 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Múltiplos financiadores e linhas de funding ({entities.partners.length})
            </h2>
            {entities.partners.map((p) => {
              const pct =
                p.fundingLimitCents > 0
                  ? Math.min(100, Math.round((p.allocatedCents / p.fundingLimitCents) * 100))
                  : 0;
              return (
                <div
                  key={p.id}
                  className="border border-[#12382F]/12 bg-[#F4F1EA]/40 p-4 space-y-2"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[#12382F]">
                        {p.name} ({p.partnerType})
                      </p>
                      <p className="text-[#55615D]">
                        {p.legalName} · CNPJ {formatCNPJInput(p.cnpj)} · Modo:{" "}
                        {p.integrationMode}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-[#12382F]">
                        Alocado: {formatBRL(p.allocatedCents)} /{" "}
                        {formatBRL(p.fundingLimitCents)}
                      </p>
                      <p className="text-[#55615D]">
                        Custo {(p.baseFundingCostBps / 100).toFixed(2)}% a.m. · Taxa{" "}
                        {(p.defaultMonthlyRateBps / 100).toFixed(2)}% a.m.
                      </p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-[#12382F]/12">
                    <div
                      className="h-full bg-[#12382F]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CONTRATOS */}
      {section === "contratos" && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 text-xs">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            Instrumentos de cessão e contratos ({entities.contracts.length})
          </h2>
          <div className="mt-4 divide-y divide-[#12382F]/10">
            {entities.contracts.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-semibold text-[#12382F]">
                    {c.contractNumber} · {c.partnerName} · {c.status}
                  </p>
                  <p className="text-[#55615D]">
                    Minuta {c.templateVersion} · Conta: {c.bankSnapshotMasked}
                  </p>
                  <p className="font-mono text-[10px] text-[#55615D]">
                    SHA-256: {c.documentSha256}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSolicitation(c.solicitationId)}
                  className="font-semibold text-[#12382F] underline"
                >
                  Ver dossiê
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
