"use client";

import React, { useState } from "react";
import { Download, Send } from "lucide-react";
import { formatBRL, formatDateBR, parseBRLToCents } from "@/lib/validators";

export interface TreasuryPayload {
  disbursements: Array<{
    id: string;
    contractNumber: string;
    protocol: string;
    payerName: string;
    partnerName: string;
    bankSnapshotMasked: string;
    amountCents: number;
    status: string;
    sourceType: string;
    externalReference: string | null;
    confirmedAt: string | null;
  }>;
  settlements: Array<{
    id: string;
    contractNumber: string;
    description: string;
    payerName: string;
    expectedCents: number;
    receivedCents: number;
    expectedDate: string;
    status: string;
    reconciliationReference: string | null;
  }>;
  trialBalance: Array<{
    code: string;
    name: string;
    accountType: string;
    totalDebitCents: number;
    totalCreditCents: number;
    balanceCents: number;
  }>;
  recentLedger: Array<{
    id: string;
    referenceType: string;
    referenceId: string;
    description: string;
    createdAt: string;
    entries: Array<{
      id: string;
      direction: string;
      amountCents: number;
    }>;
  }>;
}

export interface GrowthPayload {
  leads: Array<{
    id: string;
    fullName: string;
    email: string | null;
    whatsapp: string | null;
    crmUf: string | null;
    notes?: string | null;
    stage: string;
    utmSource: string | null;
    utmCampaign: string | null;
    updatedAt: string;
  }>;
  templates: Array<{
    id: string;
    key: string;
    name: string;
    channel: string;
    triggerStage: string;
    subject: string | null;
    bodyTemplate: string;
    maxSendsPerLead: number;
    isActive: boolean;
  }>;
  campaigns: Array<{
    id: string;
    name: string;
    channel: string;
    utmCampaign: string;
    budgetCents: number;
    spentCents: number;
  }>;
  coupons: Array<{
    id: string;
    code: string;
    description: string;
    discountRateBpsOff: number;
    usedCount: number;
    maxUses: number | null;
    isActive: boolean;
  }>;
  referrals: Array<{
    id: string;
    code: string;
    ownerName: string;
    partnerType: string;
    commissionBps: number;
    conversionsCount: number;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipientMasked: string;
    templateKey: string;
    deliveryStatus: string;
    createdAt: string;
  }>;
  utmAttribution: Array<{
    source: string;
    simulations: number;
    solicitations: number;
    converted: number;
  }>;
  recurrence: {
    totalDoctorsWithSolicitations: number;
    recurringDoctors: number;
  };
}

export interface PricingPayload {
  activeVersion: {
    id: string;
    versionNumber: number;
    name: string;
    minAmountCents: number;
    maxAmountCents: number;
    minTermDays: number;
    maxTermDays: number;
    minMonthlyRateBps: number;
    maxMonthlyRateBps: number;
    termRatesJson: Array<{ maxDays: number; monthlyRateBps: number }>;
    avellariCommissionBps: number;
    fundingCostBps: number;
    iofFixedBps: number;
    iofDailyMicros: number;
    operationalFeeCents: number;
    defaultDoctorLimitCents: number;
    defaultPayerLimitCents: number;
  } | null;
  versions: Array<{
    id: string;
    versionNumber: number;
    name: string;
    isActive: boolean;
    minMonthlyRateBps: number;
    maxMonthlyRateBps: number;
    createdAt: string;
  }>;
  overrides: Array<{
    id: string;
    payerCompanyId: string | null;
    financialPartnerId: string | null;
    customMonthlyRateBps: number;
  }>;
  payers: Array<{ id: string; tradeName: string }>;
  partners: Array<{ id: string; name: string }>;
}

export interface AuditPayload {
  auditLogs: Array<{
    id: string;
    actorRole: string | null;
    entityType: string;
    entityId: string;
    action: string;
    ipAddress: string | null;
    createdAt: string;
  }>;
  lgpdRequests: Array<{
    id: string;
    requestType: string;
    status: string;
    notes: string | null;
    createdAt: string;
  }>;
  integrationJobs: Array<{
    id: string;
    adapterName: string;
    operation: string;
    status: string;
    attempts: number;
    lastError: string | null;
  }>;
  webhookEvents: Array<{
    id: string;
    provider: string;
    eventId: string;
    signatureValid: boolean;
    processedStatus: string;
    receivedAt: string;
  }>;
  integrations: Array<{
    name: string;
    key: string;
    configured: boolean;
    mode: string;
  }>;
}

export function AdminFinanceGrowthViews({
  section,
  treasury,
  growth,
  pricing,
  audit,
  onReload,
}: {
  section:
    | "tesouraria"
    | "conciliacao"
    | "cobranca"
    | "crm"
    | "marketing"
    | "relatorios"
    | "auditoria"
    | "configuracoes";
  treasury: TreasuryPayload | null;
  growth: GrowthPayload | null;
  pricing: PricingPayload | null;
  audit: AuditPayload | null;
  onReload: () => void;
}) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [disbRefs, setDisbRefs] = useState<Record<string, string>>({});
  const [settRefs, setSettRefs] = useState<Record<string, string>>({});

  // Marketing forms
  const [couponCode, setCouponCode] = useState("");
  const [couponDesc, setCouponDesc] = useState("");
  const [couponBps, setCouponBps] = useState(20);
  const [refCode, setRefCode] = useState("");
  const [refOwner, setRefOwner] = useState("");
  const [campName, setCampName] = useState("");
  const [campUtm, setCampUtm] = useState("");
  const [campBudget, setCampBudget] = useState("10.000,00");

  // Pricing new version form
  const av = pricing?.activeVersion;
  const [ruleName, setRuleName] = useState(
    av ? `Tabela Avellari v${av.versionNumber + 1}` : "Nova Tabela"
  );
  const [rate15, setRate15] = useState(av?.termRatesJson[0]?.monthlyRateBps ?? 210);
  const [rate30, setRate30] = useState(av?.termRatesJson[1]?.monthlyRateBps ?? 225);
  const [rate45, setRate45] = useState(av?.termRatesJson[2]?.monthlyRateBps ?? 235);
  const [rate60, setRate60] = useState(av?.termRatesJson[3]?.monthlyRateBps ?? 245);
  const [rate90, setRate90] = useState(av?.termRatesJson[4]?.monthlyRateBps ?? 260);
  const [commBps, setCommBps] = useState(av?.avellariCommissionBps ?? 65);
  const [fundBps, setFundBps] = useState(av?.fundingCostBps ?? 145);
  const [iofFixed, setIofFixed] = useState(av?.iofFixedBps ?? 38);
  const [opFee, setOpFee] = useState(av?.operationalFeeCents ?? 0);

  // Override form
  const [ovPayerId, setOvPayerId] = useState("");
  const [ovPartnerId, setOvPartnerId] = useState("");
  const [ovRateBps, setOvRateBps] = useState(195);

  async function postJson(url: string, body: Record<string, unknown>, okMsg: string) {
    setFeedback(null);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    setFeedback(res.ok ? okMsg : json.error || "Erro na ação.");
    if (res.ok) onReload();
  }

  return (
    <div className="space-y-5 text-xs">
      {feedback && (
        <div className="border-l-2 border-[#12382F] bg-[#FFFFFF] px-4 py-2.5 font-medium text-[#12382F]">
          {feedback}
        </div>
      )}

      {/* TESOURARIA */}
      {section === "tesouraria" && treasury && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            Tesouraria — Fila de desembolsos ({treasury.disbursements.length})
          </h2>
          <p className="text-[#55615D]">
            A plataforma jamais simula pagamentos bancários reais. Confirme o
            desembolso somente após comprovante de pagamento efetivo pelo
            parceiro financeiro ou evento webhook BaaS autenticado — isso gera
            lançamento imutável no Razão Contábil.
          </p>
          <div className="divide-y divide-[#12382F]/10">
            {treasury.disbursements.map((d) => (
              <div key={d.id} className="py-3.5 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#12382F]">
                      {d.contractNumber} · Protocolo {d.protocol} · {d.partnerName}
                    </p>
                    <p className="text-[#55615D]">
                      Pagador: {d.payerName} · Destino: {d.bankSnapshotMasked}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-sm text-[#12382F]">
                      {formatBRL(d.amountCents)}
                    </p>
                    <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2 py-0.5 text-[11px]">
                      {d.status}
                    </span>
                  </div>
                </div>
                {d.status !== "CONFIRMED" ? (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Código E2E Pix / Comprovante bancário do parceiro"
                      value={disbRefs[d.id] || ""}
                      onChange={(e) =>
                        setDisbRefs((p) => ({ ...p, [d.id]: e.target.value }))
                      }
                      className="flex-1 min-w-[220px] border border-[#12382F]/22 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        postJson(
                          "/api/admin/treasury",
                          {
                            action: "CONFIRM_DISBURSEMENT",
                            disbursementId: d.id,
                            externalReference: disbRefs[d.id] || "",
                            sourceType: "MANUAL_BANK_RECEIPT",
                          },
                          `Desembolso ${d.contractNumber} confirmado e contabilizado no Razão.`
                        )
                      }
                      className="bg-[#12382F] px-4 py-1.5 font-semibold text-[#FFFFFF]"
                    >
                      Confirmar desembolso + Razão
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#55615D]">
                    Confirmado via {d.sourceType} · Ref: {d.externalReference}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONCILIAÇÃO & COBRANÇA */}
      {(section === "conciliacao" || section === "cobranca") && treasury && (
        <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
            {section === "conciliacao"
              ? "Conciliação de liquidações"
              : "Gestão de cobrança e inadimplência"}
          </h2>
          <div className="divide-y divide-[#12382F]/10">
            {treasury.settlements
              .filter((s) =>
                section === "cobranca"
                  ? ["OVERDUE", "DEFAULTED", "PENDING"].includes(s.status)
                  : true
              )
              .map((s) => (
                <div key={s.id} className="py-3.5 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#12382F]">
                        {s.contractNumber} · {s.payerName}
                      </p>
                      <p className="text-[#55615D]">
                        {s.description} · Venc. {formatDateBR(s.expectedDate)} ·
                        Ref empresa: {s.reconciliationReference || "—"}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold">
                        Recebido {formatBRL(s.receivedCents)} /{" "}
                        {formatBRL(s.expectedCents)}
                      </p>
                      <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2 py-0.5 text-[11px]">
                        {s.status}
                      </span>
                    </div>
                  </div>

                  {s.status !== "SETTLED" && (
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        placeholder="Ref. conciliação bancária"
                        value={settRefs[s.id] ?? s.reconciliationReference ?? ""}
                        onChange={(e) =>
                          setSettRefs((p) => ({ ...p, [s.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[200px] border border-[#12382F]/22 px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          postJson(
                            "/api/admin/treasury",
                            {
                              action: "RECONCILE_SETTLEMENT",
                              settlementId: s.id,
                              receivedCents: Math.max(
                                1,
                                s.expectedCents - s.receivedCents
                              ),
                              reconciliationReference:
                                settRefs[s.id] ||
                                s.reconciliationReference ||
                                "CONCILIADO-MANUAL",
                            },
                            `Liquidação ${s.contractNumber} conciliada integralmente no Razão.`
                          )
                        }
                        className="bg-[#12382F] px-4 py-1.5 font-semibold text-[#FFFFFF]"
                      >
                        Conciliar e liquidar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          postJson(
                            "/api/admin/treasury",
                            {
                              action: "MARK_OVERDUE",
                              settlementId: s.id,
                              status: "OVERDUE",
                            },
                            "Marcado em cobrança (em atraso)."
                          )
                        }
                        className="border border-amber-700/40 px-3 py-1.5 text-amber-900"
                      >
                        Marcar em atraso
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* CRM & RECUPERAÇÃO DE ABANDONO */}
      {section === "crm" && growth && (
        <div className="space-y-5">
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              CRM Comercial e Recuperação de Solicitações ({growth.leads.length})
            </h2>
            <p className="mt-1 text-[#55615D]">
              Dispare recuperação por WhatsApp ou e-mail com link seguro
              respeitando limites de frequência e preferências LGPD.
            </p>
            <div className="mt-4 divide-y divide-[#12382F]/10">
              {growth.leads.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#171B1D]">
                      {l.fullName} {l.crmUf ? `(CRM/${l.crmUf})` : ""} ·{" "}
                      <span className="text-[#12382F]">{l.stage === "INSTITUTION" ? "Credenciamento de empresa" : l.stage === "PROPOSAL_REQUESTED" ? "Pedido de proposta" : l.stage}</span>
                    </p>
                    <p className="text-[#55615D]">
                      {l.email || "—"} · {l.whatsapp || "—"} · Origem:{" "}
                      {l.utmSource || "Direto"}
                    </p>
                  </div>
                  {(l.stage === "INSTITUTION" || l.stage === "PROPOSAL_REQUESTED") ? <div>
                    <p>{l.notes}</p>
                    <p>{l.utmCampaign} · {new Date(l.updatedAt).toLocaleDateString("pt-BR")}</p>
                    {l.whatsapp && <a className="underline font-semibold" target="_blank" rel="noopener noreferrer" href={"https://wa.me/55"+l.whatsapp.replace(/\D/g,"")}>{l.stage === "INSTITUTION" ? "Abrir WhatsApp da empresa" : "Abrir WhatsApp do contato"}</a>}
                  </div> : (<div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        postJson(
                          "/api/admin/growth",
                          {
                            action: "SEND_RECOVERY",
                            leadId: l.id,
                            templateKey:
                              l.stage === "DOCS_PENDING"
                                ? "DOCS_PENDING_WHATSAPP"
                                : "ABANDONED_DRAFT_WHATSAPP",
                          },
                          "Mensagem de recuperação WhatsApp processada."
                        )
                      }
                      className="inline-flex items-center gap-1 border border-[#12382F] px-3 py-1 font-medium text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                    >
                      <Send className="h-3 w-3" />
                      Recuperar WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        postJson(
                          "/api/admin/growth",
                          {
                            action: "SEND_RECOVERY",
                            leadId: l.id,
                            templateKey: "ABANDONED_DRAFT_EMAIL",
                          },
                          "E-mail de recuperação processado."
                        )
                      }
                      className="border border-[#12382F]/25 px-3 py-1"
                    >
                      Recuperar E-mail
                    </button>
                  </div>)}
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3">
            <h3 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Mensagens configuráveis de recuperação
            </h3>
            {growth.templates.map((t) => (
              <div
                key={t.id}
                className="border border-[#12382F]/12 bg-[#F4F1EA]/40 p-3.5"
              >
                <p className="font-semibold text-[#12382F]">
                  {t.name} ({t.channel} · máx {t.maxSendsPerLead} envios)
                </p>
                <p className="mt-1 text-[#55615D]">{t.bodyTemplate}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MARKETING, UTMs, CUPONS & INDICAÇÕES */}
      {section === "marketing" && growth && (
        <div className="space-y-5">
          <DirectCampaign />
          <div className="border-l-2 border-[#C4A875] bg-[#FFFFFF] px-4 py-3 text-[#55615D]">
            <strong className="text-[#12382F]">Compliance de Mídia:</strong>{" "}
            Eventos de conversão enviam exclusivamente parâmetros agregados e
            UTMs — CPF, documentos, dados bancários e valores sensíveis nunca são
            enviados a plataformas publicitárias.
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postJson(
                  "/api/admin/growth",
                  {
                    action: "CREATE_COUPON",
                    code: couponCode,
                    description: couponDesc,
                    discountRateBpsOff: Number(couponBps),
                  },
                  "Cupom criado."
                );
                setCouponCode("");
                setCouponDesc("");
              }}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5"
            >
              <h3 className="font-semibold text-[#12382F]">Novo cupom</h3>
              <input
                type="text"
                required
                placeholder="CÓDIGO (ex: MEDICO25)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <input
                type="text"
                required
                placeholder="Descrição"
                value={couponDesc}
                onChange={(e) => setCouponDesc(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <input
                type="number"
                value={couponBps}
                onChange={(e) => setCouponBps(Number(e.target.value))}
                placeholder="Redução em bps/mês"
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2 font-semibold text-[#FFFFFF]"
              >
                Criar cupom
              </button>
              <div className="pt-2 space-y-1">
                {growth.coupons.map((c) => (
                  <p key={c.id} className="text-[11px] text-[#55615D]">
                    <strong>{c.code}</strong> (-{c.discountRateBpsOff} bps) · usos:{" "}
                    {c.usedCount}
                  </p>
                ))}
              </div>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postJson(
                  "/api/admin/growth",
                  {
                    action: "CREATE_REFERRAL",
                    code: refCode,
                    ownerName: refOwner,
                    partnerType: "COMMERCIAL_PARTNER",
                    commissionBps: 15,
                  },
                  "Link de indicação criado."
                );
                setRefCode("");
                setRefOwner("");
              }}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5"
            >
              <h3 className="font-semibold text-[#12382F]">Links de indicação</h3>
              <input
                type="text"
                required
                placeholder="Código (ex: DRSOUZA)"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value.toUpperCase())}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <input
                type="text"
                required
                placeholder="Parceiro / Indicador"
                value={refOwner}
                onChange={(e) => setRefOwner(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2 font-semibold text-[#FFFFFF]"
              >
                Gerar link (?ref=...)
              </button>
              <div className="pt-2 space-y-1">
                {growth.referrals.map((r) => (
                  <p key={r.id} className="text-[11px] text-[#55615D]">
                    <strong>/?ref={r.code}</strong> ({r.ownerName}) · conv.:{" "}
                    {r.conversionsCount}
                  </p>
                ))}
              </div>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postJson(
                  "/api/admin/growth",
                  {
                    action: "CREATE_CAMPAIGN",
                    name: campName,
                    channel: "GOOGLE_ADS",
                    utmCampaign: campUtm,
                    budgetCents: parseBRLToCents(campBudget),
                  },
                  "Campanha registrada."
                );
                setCampName("");
                setCampUtm("");
              }}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5"
            >
              <h3 className="font-semibold text-[#12382F]">Campanhas & CAC</h3>
              <input
                type="text"
                required
                placeholder="Nome da campanha"
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <input
                type="text"
                required
                placeholder="utm_campaign"
                value={campUtm}
                onChange={(e) => setCampUtm(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-1.5"
              />
              <input
                type="text"
                value={campBudget}
                onChange={(e) => setCampBudget(e.target.value)}
                placeholder="Orçamento (R$)"
                className="w-full border border-[#12382F]/22 px-3 py-1.5 tabular-nums"
              />
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2 font-semibold text-[#FFFFFF]"
              >
                Salvar campanha
              </button>
              <p className="pt-2 text-[11px] text-[#55615D]">
                Recorrência: {growth.recurrence.recurringDoctors} de{" "}
                {growth.recurrence.totalDoctorsWithSolicitations} médicos com 2+
                operações.
              </p>
            </form>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h3 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Conversão por canal (UTM)
            </h3>
            <table className="mt-3 w-full text-left">
              <thead className="border-b border-[#12382F]/14 text-[11px] text-[#55615D]">
                <tr>
                  <th className="py-2">Origem (utm_source)</th>
                  <th className="py-2">Simulações</th>
                  <th className="py-2">Solicitações</th>
                  <th className="py-2">Contratadas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12382F]/10 tabular-nums">
                {growth.utmAttribution.map((u) => (
                  <tr key={u.source}>
                    <td className="py-2 font-semibold">{u.source}</td>
                    <td className="py-2">{u.simulations}</td>
                    <td className="py-2">{u.solicitations}</td>
                    <td className="py-2 text-[#12382F] font-semibold">
                      {u.converted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RELATÓRIOS & RAZÃO CONTÁBIL */}
      {section === "relatorios" && treasury && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/admin/audit?export=solicitations-csv"
              className="inline-flex items-center gap-1.5 bg-[#12382F] px-4 py-2.5 font-semibold text-[#FFFFFF]"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar Solicitações (CSV)
            </a>
            <a
              href="/api/admin/audit?export=trial-balance-csv"
              className="inline-flex items-center gap-1.5 border border-[#12382F] px-4 py-2.5 font-semibold text-[#12382F]"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar Balancete do Razão (CSV)
            </a>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Balancete — Razão Financeiro de Partidas Dobradas (Imutável)
            </h2>
            <table className="mt-4 w-full text-left">
              <thead className="border-b border-[#12382F]/14 text-[11px] text-[#55615D]">
                <tr>
                  <th className="py-2">Código</th>
                  <th className="py-2">Conta</th>
                  <th className="py-2">Natureza</th>
                  <th className="py-2 text-right">Débitos</th>
                  <th className="py-2 text-right">Créditos</th>
                  <th className="py-2 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12382F]/10 tabular-nums">
                {treasury.trialBalance.map((row) => (
                  <tr key={row.code}>
                    <td className="py-2 font-mono">{row.code}</td>
                    <td className="py-2 font-medium">{row.name}</td>
                    <td className="py-2 text-[#55615D]">{row.accountType}</td>
                    <td className="py-2 text-right">
                      {formatBRL(row.totalDebitCents)}
                    </td>
                    <td className="py-2 text-right">
                      {formatBRL(row.totalCreditCents)}
                    </td>
                    <td className="py-2 text-right font-semibold text-[#12382F]">
                      {formatBRL(row.balanceCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDITORIA & LGPD & WEBHOOKS */}
      {section === "auditoria" && audit && (
        <div className="space-y-5">
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Trilha de Auditoria Imutável ({audit.auditLogs.length})
            </h2>
            <div className="mt-3 max-h-96 overflow-y-auto divide-y divide-[#12382F]/10">
              {audit.auditLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="font-semibold text-[#12382F]">
                      {l.action}
                    </span>{" "}
                    · {l.entityType} ({l.entityId.slice(0, 8)}…) · Papel:{" "}
                    {l.actorRole || "SISTEMA"}
                  </div>
                  <span className="text-[#55615D] tabular-nums">
                    {new Date(l.createdAt).toLocaleString("pt-BR")} · IP{" "}
                    {l.ipAddress || "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#12382F]">
                  Fila de Integrações ({audit.integrationJobs.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    postJson(
                      "/api/admin/audit",
                      { action: "PROCESS_JOBS" },
                      "Fila de integrações processada."
                    )
                  }
                  className="border border-[#12382F] px-3 py-1 font-medium text-[#12382F]"
                >
                  Processar fila
                </button>
              </div>
              <div className="mt-3 divide-y divide-[#12382F]/10">
                {audit.integrationJobs.slice(0, 15).map((j) => (
                  <div key={j.id} className="py-2">
                    <p className="font-semibold">
                      {j.adapterName} · {j.operation} · [{j.status}]
                    </p>
                    {j.lastError && (
                      <p className="text-[11px] text-[#55615D]">{j.lastError}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <h3 className="font-semibold text-[#12382F]">
                Requisições LGPD ({audit.lgpdRequests.length})
              </h3>
              <div className="mt-3 divide-y divide-[#12382F]/10">
                {audit.lgpdRequests.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <p className="font-semibold">
                        {r.requestType} · {r.status}
                      </p>
                      <p className="text-[#55615D]">
                        {new Date(r.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    {r.status === "OPEN" && (
                      <button
                        type="button"
                        onClick={() =>
                          postJson(
                            "/api/admin/audit",
                            {
                              action: "RESOLVE_LGPD",
                              requestId: r.id,
                              status: "COMPLETED",
                            },
                            "Requisição LGPD concluída."
                          )
                        }
                        className="bg-[#12382F] px-3 py-1 font-semibold text-[#FFFFFF]"
                      >
                        Concluir
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURAÇÕES — MOTOR FINANCEIRO VERSIONADO & INTEGRAÇÕES */}
      {section === "configuracoes" && pricing && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postJson(
                "/api/admin/pricing",
                {
                  action: "CREATE_VERSION",
                  name: ruleName,
                  minAmountCents: av?.minAmountCents ?? 50_000,
                  maxAmountCents: av?.maxAmountCents ?? 50_000_000,
                  minTermDays: av?.minTermDays ?? 5,
                  maxTermDays: av?.maxTermDays ?? 120,
                  minMonthlyRateBps: av?.minMonthlyRateBps ?? 150,
                  maxMonthlyRateBps: av?.maxMonthlyRateBps ?? 490,
                  termRatesJson: [
                    { maxDays: 15, monthlyRateBps: Number(rate15) },
                    { maxDays: 30, monthlyRateBps: Number(rate30) },
                    { maxDays: 45, monthlyRateBps: Number(rate45) },
                    { maxDays: 60, monthlyRateBps: Number(rate60) },
                    { maxDays: 90, monthlyRateBps: Number(rate90) },
                    { maxDays: 120, monthlyRateBps: Number(rate90) + 15 },
                  ],
                  avellariCommissionBps: Number(commBps),
                  fundingCostBps: Number(fundBps),
                  iofFixedBps: Number(iofFixed),
                  iofDailyMicros: av?.iofDailyMicros ?? 82,
                  operationalFeeCents: Number(opFee),
                  defaultDoctorLimitCents: av?.defaultDoctorLimitCents ?? 15_000_000,
                  defaultPayerLimitCents: av?.defaultPayerLimitCents ?? 200_000_000,
                },
                "Nova versão do motor financeiro publicada! Ofertas e contratos anteriores permanecem inalterados."
              );
            }}
            className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3 lg:col-span-7"
          >
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Motor Financeiro — Publicar nova versão (Atual: v{av?.versionNumber})
            </h2>
            <p className="text-[#55615D]">
              Alterações criam uma nova versão imutável. Nenhuma mudança de taxa
              altera retroativamente ofertas aceitas ou operações contratadas.
            </p>
            <input
              type="text"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="w-full border border-[#12382F]/22 px-3 py-2"
            />
            <div className="grid grid-cols-5 gap-2">
              {[
                { label: "15d (bps)", val: rate15, set: setRate15 },
                { label: "30d (bps)", val: rate30, set: setRate30 },
                { label: "45d (bps)", val: rate45, set: setRate45 },
                { label: "60d (bps)", val: rate60, set: setRate60 },
                { label: "90d (bps)", val: rate90, set: setRate90 },
              ].map((t) => (
                <div key={t.label}>
                  <span className="block text-[10px] text-[#55615D]">{t.label}</span>
                  <input
                    type="number"
                    value={t.val}
                    onChange={(e) => t.set(Number(e.target.value))}
                    className="w-full border border-[#12382F]/22 px-2 py-1.5 tabular-nums"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <span className="block text-[10px] text-[#55615D]">Comissão (bps)</span>
                <input
                  type="number"
                  value={commBps}
                  onChange={(e) => setCommBps(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
              <div>
                <span className="block text-[10px] text-[#55615D]">Funding (bps)</span>
                <input
                  type="number"
                  value={fundBps}
                  onChange={(e) => setFundBps(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
              <div>
                <span className="block text-[10px] text-[#55615D]">IOF fixo (bps)</span>
                <input
                  type="number"
                  value={iofFixed}
                  onChange={(e) => setIofFixed(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
              <div>
                <span className="block text-[10px] text-[#55615D]">Tarifa (cent.)</span>
                <input
                  type="number"
                  value={opFee}
                  onChange={(e) => setOpFee(Number(e.target.value))}
                  className="w-full border border-[#12382F]/22 px-2 py-1.5"
                />
              </div>
            </div>
            <button
              type="submit"
              className="bg-[#12382F] px-5 py-2.5 font-semibold text-[#FFFFFF]"
            >
              Publicar nova versão de taxas
            </button>

            <div className="border-t border-[#12382F]/12 pt-3">
              <p className="font-semibold text-[#12382F]">Histórico de versões</p>
              {pricing.versions.map((v) => (
                <p key={v.id} className="text-[11px] text-[#55615D]">
                  v{v.versionNumber} — {v.name}{" "}
                  {v.isActive ? "(ATIVA)" : "(histórica)"}
                </p>
              ))}
            </div>
          </form>

          <div className="space-y-5 lg:col-span-5">
            {av && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  postJson(
                    "/api/admin/pricing",
                    {
                      action: "CREATE_OVERRIDE",
                      pricingRuleVersionId: av.id,
                      payerCompanyId: ovPayerId || null,
                      financialPartnerId: ovPartnerId || null,
                      customMonthlyRateBps: Number(ovRateBps),
                    },
                    "Taxa específica por pagador/parceiro configurada."
                  );
                }}
                className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5"
              >
                <h3 className="font-semibold text-[#12382F]">
                  Taxa específica por pagador ou parceiro
                </h3>
                <select
                  value={ovPayerId}
                  onChange={(e) => setOvPayerId(e.target.value)}
                  className="w-full border border-[#12382F]/22 px-2.5 py-2"
                >
                  <option value="">Qualquer pagador</option>
                  {pricing.payers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.tradeName}
                    </option>
                  ))}
                </select>
                <select
                  value={ovPartnerId}
                  onChange={(e) => setOvPartnerId(e.target.value)}
                  className="w-full border border-[#12382F]/22 px-2.5 py-2"
                >
                  <option value="">Qualquer parceiro</option>
                  {pricing.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={ovRateBps}
                  onChange={(e) => setOvRateBps(Number(e.target.value))}
                  placeholder="Taxa mensal (bps)"
                  className="w-full border border-[#12382F]/22 px-3 py-1.5"
                />
                <button
                  type="submit"
                  className="w-full border border-[#12382F] py-2 font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                >
                  Salvar regra específica
                </button>
              </form>
            )}

            {audit && (
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2">
                <h3 className="font-semibold text-[#12382F]">
                  Adaptadores de Integração
                </h3>
                {audit.integrations.map((intg) => (
                  <div
                    key={intg.key}
                    className="flex items-center justify-between border-b border-[#12382F]/8 py-1.5 text-[11px]"
                  >
                    <span>{intg.name}</span>
                    <span
                      className={`font-semibold ${
                        intg.configured ? "text-[#12382F]" : "text-amber-800"
                      }`}
                    >
                      {intg.mode}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


function DirectCampaign() {
  const channels = [
    ["instagram", "social", "Fez o plantão e o pagamento ficou para daqui a 60 dias? Simule a antecipação na Avellari e confira o custo e o valor líquido."],
    ["grupo", "comunidade", "Para quem faz plantões e recebe em outra data, a Avellari permite comparar o valor a receber com o líquido estimado da antecipação. Faça a simulação antes de decidir."],
    ["whatsapp", "optin", "Olá! Aqui é o Brayan, da Avellari. Conforme você pediu, segue o simulador de plantões. Se quiser ajuda com o prazo, responda por aqui. Para encerrar o contato, escreva SAIR."],
    ["bio", "social", "Quanto do seu plantão você receberia antecipando? Confira a estimativa na Avellari."],
    ["parceiro", "parceria", "Trabalha por escala? Veja quanto custaria antecipar os plantões já realizados e compare com o pagamento na data prevista."]
  ];
  const [index, change] = useState(0);
  const [code, edit] = useState("pr01");
  const [notice, inform] = useState("");
  const [channel, medium, copy] = channels[index];
  const query = new URLSearchParams({utm_source: channel+"_"+code, utm_medium: medium, utm_campaign:"plantao_pr"});
  const link = (typeof window === "undefined" ? "" : window.location.origin) + "/plantao?" + query;
  const message = copy + " Condições sujeitas à análise. " + link;
  return <section className="bg-white p-5 space-y-3 border border-[#12382F]/20">
    <h3 className="text-lg font-semibold">Captação de plantonistas</h3>
    <p>Use um código por publicação, sem dados pessoais. Compare as origens na tabela de conversão. Publique em grupos com autorização e use WhatsApp apenas para contatos solicitados.</p>
    <label>Canal <select className="border p-2 mr-4" value={index} onChange={e=>{change(Number(e.target.value)); inform("");}}>
      {channels.map(([name],i)=><option key={name} value={i}>{name}</option>)}
    </select></label>
    <label>Código <input className="border p-2" maxLength={18} value={code} onChange={e=>{edit(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g,"")); inform("");}}/></label>
    {code ? <>
      <textarea aria-label="Mensagem para divulgação" readOnly className="block w-full border p-3" rows={5} value={message}/>
      {[link,message].map((value,i)=><button type="button" key={i} className="mr-2 bg-[#12382F] text-white px-4 py-2" onClick={async()=>{
        try {await navigator.clipboard.writeText(value); inform(i?"Mensagem copiada":"Link copiado");}
        catch {inform("Selecione o texto acima e copie manualmente.");}
      }}>{i?"Copiar mensagem":"Copiar link"}</button>)}
      <span role="status">{notice}</span>
    </> : <p>Preencha o código para gerar o link.</p>}
  </section>;
}
