"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  CreditCard,
  FileCheck2,
  FileText,
  Globe,
  Kanban,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Receipt,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { AvellariLogo } from "@/components/AvellariLogo";
import { SolicitationDetailModal } from "@/components/admin/SolicitationDetailModal";
import {
  AdminEntitiesView,
  type EntitiesPayload,
} from "@/components/admin/AdminOperationsViews";
import {
  AdminFinanceGrowthViews,
  type AuditPayload,
  type GrowthPayload,
  type PricingPayload,
  type TreasuryPayload,
} from "@/components/admin/AdminFinanceGrowthViews";
import {
  AdminSeoGeoView,
  type SeoGeoPayload,
} from "@/components/admin/AdminSeoGeoView";
import {
  formatBRL,
  KANBAN_STATUSES,
  STATUS_LABELS,
  type SolicitationStatus,
} from "@/lib/validators";

// Exact 18 menu sections from Section 10
type AdminSection =
  | "visao-geral"
  | "solicitacoes"
  | "medicos"
  | "empresas"
  | "pagadores"
  | "recebiveis"
  | "credito"
  | "parceiros"
  | "contratos"
  | "funding"
  | "tesouraria"
  | "conciliacao"
  | "cobranca"
  | "crm"
  | "marketing"
  | "seo-geo"
  | "relatorios"
  | "auditoria"
  | "configuracoes";

const ADMIN_MENU: Array<{
  key: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "visao-geral", label: "Visão geral", icon: LayoutDashboard },
  { key: "solicitacoes", label: "Solicitações", icon: Kanban },
  { key: "medicos", label: "Médicos", icon: Stethoscope },
  { key: "empresas", label: "Empresas", icon: Building2 },
  { key: "pagadores", label: "Pagadores", icon: Landmark },
  { key: "recebiveis", label: "Recebíveis", icon: Receipt },
  { key: "credito", label: "Análise de crédito", icon: ShieldAlert },
  { key: "parceiros", label: "Parceiros financeiros", icon: Briefcase },
  { key: "contratos", label: "Contratos", icon: FileCheck2 },
  { key: "funding", label: "Funding", icon: Wallet },
  { key: "tesouraria", label: "Tesouraria", icon: CreditCard },
  { key: "conciliacao", label: "Conciliação", icon: Scale },
  { key: "cobranca", label: "Cobrança", icon: AlertTriangle },
  { key: "crm", label: "CRM", icon: Users },
  { key: "marketing", label: "Marketing", icon: Megaphone },
  { key: "seo-geo", label: "Aquisição e SEO/GEO", icon: Globe },
  { key: "relatorios", label: "Relatórios", icon: BarChart3 },
  { key: "auditoria", label: "Auditoria", icon: FileText },
  { key: "configuracoes", label: "Configurações", icon: Settings },
];

interface SolicitationCard {
  id: string;
  protocol: string;
  status: SolicitationStatus;
  statusLabel: string;
  payerNameInput: string;
  doctorName: string;
  doctorCrm: string;
  requestedAmountCents: number;
  estimatedNetCents: number;
  riskLevel: string;
  requiresDualApproval: boolean;
  documentsCount: number;
  openAlertsCount: number;
}

interface OverviewPayload {
  adminUser: { fullName: string; email: string; role: string };
  commercialValidation?: {
    started_at: string;
    sessions: string | number;
    simulation_intents: string | number;
    anticipation_intents: string | number;
    candidate_doctors: string | number;
    submitted_doctors: string | number;
    submitted_cents: string | number;
    verified_external_doctors: string | number;
    qualified_requests: string | number;
    qualified_cents: string | number;
    accepted_offers: string | number;
    indicative_interest_requests?: string | number;
    indicative_interest_external?: string | number;
    legacy_test_accounts: string | number;
    unverified_review_accounts: string | number;
  } | null;
  commercialReviewQueue?: Array<{doctor_id:string; protocol:string; classification:string; crm_verification_status:string}>;
  kpis: {
    simulationsCount: number;
    doctorsCount: number;
    companiesCount: number;
    receivablesCount: number;
    openRiskAlertsCount: number;
    pendingDisbursementsCount: number;
    pendingDisbursementsCents: number;
  };
  pipelineByStatus: Array<{ status: string; count: number; totalCents: number }>;
  leadsByStage: Array<{ stage: string; count: number }>;
  integrations: Array<{ name: string; key: string; configured: boolean; mode: string }>;
}

export default function AdminPanelPage() {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("solicitacoes");
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<"OK" | "LOGIN" | "MFA">("OK");

  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [reviewEvidence, setReviewEvidence] = useState<Record<string,string>>({});
  const [reviewFeedback, setReviewFeedback] = useState("");
  async function classifyCommercialDoctor(doctorId:string, classification:string) {
    const evidence = (reviewEvidence[doctorId] || "").trim();
    if (evidence.length < 12) { setReviewFeedback("Informe uma evidência verificável (mínimo 12 caracteres)."); return; }
    try {
      const response = await fetch("/api/admin/overview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({doctorId,classification,evidence})});
      const result = await response.json();
      if (!response.ok) { setReviewFeedback(result.error || "Falha na revisão."); return; }
      setReviewFeedback("Classificação registrada.");
      const updated = await fetch("/api/admin/overview");
      if (updated.ok) setOverview(await updated.json());
    } catch { setReviewFeedback("Falha na conexão."); }
  }
  const [solicitations, setSolicitations] = useState<SolicitationCard[]>([]);
  const [admins, setAdmins] = useState<Array<{ id: string; fullName: string; role: string }>>([]);
  const [entities, setEntities] = useState<EntitiesPayload | null>(null);
  const [treasury, setTreasury] = useState<TreasuryPayload | null>(null);
  const [growth, setGrowth] = useState<GrowthPayload | null>(null);
  const [pricing, setPricing] = useState<PricingPayload | null>(null);
  const [audit, setAudit] = useState<AuditPayload | null>(null);
  const [seoGeo, setSeoGeo] = useState<SeoGeoPayload | null>(null);

  // Filters for Solicitations Kanban
  const [searchQ, setSearchQ] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [activeModalSolId, setActiveModalSolId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const ovRes = await fetch("/api/admin/overview");
      if (ovRes.status === 401) {
        setAuthState("LOGIN");
        return;
      }
      if (ovRes.status === 403) {
        const err = await ovRes.json().catch(() => ({}));
        setAuthState(
          err.code === "MFA_REQUIRED" || err.code === "MFA_ENROLL_REQUIRED"
            ? "MFA"
            : "LOGIN"
        );
        return;
      }
      setAuthState("OK");
      const ovJson = await ovRes.json();
      setOverview(ovJson);

      const qs = new URLSearchParams();
      if (searchQ) qs.set("q", searchQ);
      if (riskFilter !== "ALL") qs.set("riskLevel", riskFilter);

      const [solRes, entRes, treasRes, grRes, prRes, audRes, seoRes] =
        await Promise.all([
          fetch(`/api/admin/solicitations?${qs.toString()}`),
          fetch("/api/admin/entities"),
          fetch("/api/admin/treasury"),
          fetch("/api/admin/growth"),
          fetch("/api/admin/pricing"),
          fetch("/api/admin/audit"),
          fetch("/api/admin/seo-geo"),
        ]);

      if (solRes.ok) {
        const j = await solRes.json();
        setSolicitations(j.solicitations || []);
        setAdmins(j.admins || []);
      }
      if (entRes.ok) setEntities(await entRes.json());
      if (treasRes.ok) setTreasury(await treasRes.json());
      if (grRes.ok) setGrowth(await grRes.json());
      if (prRes.ok) setPricing(await prRes.json());
      if (audRes.ok) setAudit(await audRes.json());
      if (seoRes.ok) setSeoGeo(await seoRes.json());
    } finally {
      setLoading(false);
    }
  }, [searchQ, riskFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (authState === "LOGIN" || authState === "MFA") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F1EA] px-4 text-center">
        <AvellariLogo size="lg" />
        <h1 className="font-editorial mt-4 text-3xl font-semibold text-[#12382F]">
          {authState === "MFA"
            ? "Verificação MFA obrigatória"
            : "Painel Administrativo Avellari"}
        </h1>
        <p className="mt-2 max-w-md text-xs text-[#55615D]">
          {authState === "MFA"
            ? "O acesso ao painel administrativo exige verificação em duas etapas (TOTP)."
            : "Área restrita à equipe interna de crédito, tesouraria, compliance e comercial."}
        </p>
        <Link
          href="/login"
          className="mt-6 bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF]"
        >
          Autenticar com MFA
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F4F1EA]">
      {/* Sidebar — All 18 requested Admin Sections */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#12382F]/15 bg-[#0B241E] text-[#F4F1EA] lg:flex">
        <div className="border-b border-[#F4F1EA]/10 px-5 py-4">
          <Link href="/">
            <AvellariLogo variant="light" size="sm" />
          </Link>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#C4A875]">
            Operações & Crédito
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {ADMIN_MENU.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#12382F] text-[#FFFFFF] border-l-2 border-[#C4A875]"
                    : "text-[#F4F1EA]/75 hover:bg-[#12382F]/50 hover:text-[#FFFFFF]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#C4A875]" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#F4F1EA]/10 p-4 text-xs">
          <p className="font-semibold text-[#FFFFFF] truncate">
            {overview?.adminUser.fullName}
          </p>
          <p className="text-[10px] text-[#C4A875]">{overview?.adminUser.role} · MFA OK</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-1.5 border border-[#F4F1EA]/25 py-1.5 text-[11px] hover:bg-[#12382F]"
          >
            <LogOut className="h-3 w-3" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (including mobile section picker) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#12382F]/12 bg-[#FFFFFF] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as AdminSection)}
              className="border border-[#12382F]/22 px-2.5 py-1.5 text-xs font-semibold text-[#12382F] lg:hidden"
            >
              {ADMIN_MENU.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <h1 className="font-editorial text-2xl font-semibold text-[#12382F]">
              {ADMIN_MENU.find((m) => m.key === section)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/admin/prospeccao" className="border border-[#12382F]/22 px-3 py-1.5 font-medium text-[#12382F]">Prospecção B2B</Link>
            <button
              type="button"
              onClick={loadAll}
              className="border border-[#12382F]/22 px-3 py-1.5 font-medium text-[#12382F] hover:bg-[#F4F1EA]"
            >
              Atualizar dados
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-5">
          {loading && !overview ? (
            <div className="flex items-center gap-2 py-12 text-xs text-[#55615D]">
              <Loader2 className="h-4 w-4 animate-spin text-[#12382F]" />
              Carregando painel operacional...
            </div>
          ) : (
            <>
              {/* VISÃO GERAL */}
              {section === "visao-geral" && overview && (
                <div className="space-y-6">
                  <div className="border border-[#12382F]/20 bg-white p-5">
                    <h2 className="font-semibold text-[#12382F]">Validação comercial — FIDC</h2>
                    {overview.commercialValidation ? (
                      <>
                        <p className="mt-1 text-xs text-[#55615D]">
                          Nova base desde {new Date(overview.commercialValidation.started_at).toLocaleString("pt-BR", {timeZone:"America/Sao_Paulo"})}. Registros anteriores e testes não entram nesta validação. Sessões podem incluir robôs e acessos internos.
                        </p>
                        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                          {[
                            ["Sessões observadas", overview.commercialValidation.sessions],
                            ["Interações com simulador", overview.commercialValidation.simulation_intents],
                            ["Inícios de solicitação", overview.commercialValidation.anticipation_intents],
                            ["Médicos candidatos (não verificados)", overview.commercialValidation.candidate_doctors],
                            ["Médicos com pedido enviado", overview.commercialValidation.submitted_doctors],
                            ["Volume solicitado (não verificado)", formatBRL(Number(overview.commercialValidation.submitted_cents))],
                            ["Médicos externos verificados", overview.commercialValidation.verified_external_doctors],
                            ["Pedidos qualificados", overview.commercialValidation.qualified_requests],
                            ["Volume qualificado", formatBRL(Number(overview.commercialValidation.qualified_cents))],
                            ["Interesse indicativo com preço conferido", overview.commercialValidation.indicative_interest_requests ?? 0],
                            ["Interesse indicativo de externos", overview.commercialValidation.indicative_interest_external ?? 0],
                            ["Ofertas aceitas por externos", overview.commercialValidation.accepted_offers],
                          ].map(([label, value]) => (
                            <div key={label} className="border border-[#12382F]/10 p-3">
                              <p className="text-xs text-[#55615D]">{label}</p>
                              <p className="mt-1 text-xl font-semibold text-[#12382F]">{value}</p>
                            </div>
                          ))}
                        </div>
                        <p className="mt-3 text-xs text-[#55615D]">Contas de teste segregadas: {overview.commercialValidation.legacy_test_accounts}. Contas em revisão: {overview.commercialValidation.unverified_review_accounts}. Volume qualificado exige origem externa confirmada, pedido enviado, serviço realizado e comprovação documental e do pagador. Não representa carteira financiada.</p>
                      </>
                    ) : <p className="mt-2 text-sm text-amber-800">Base comercial indisponível. Não utilizar totais históricos para o FIDC.</p>}
                  </div>
                  <div className="border border-[#12382F]/15 bg-white p-5 text-xs">
                    <h2 className="font-semibold text-[#12382F]">Revisão de origem comercial</h2>
                    <p className="mt-1 text-[#55615D]">Classifique como externo somente após confirmar origem e identidade, com evidência. Não inclua CPF ou dados bancários na justificativa.</p>
                    {reviewFeedback && <p role="status" className="mt-2">{reviewFeedback}</p>}
                    {(overview.commercialReviewQueue || []).map(candidate => (
                      <div key={candidate.doctor_id} className="mt-3 border-t border-[#12382F]/15 pt-3">
                        <p>Protocolo {candidate.protocol} · {candidate.classification} · CRM {candidate.crm_verification_status}</p>
                        <input className="mt-2 w-full border border-[#12382F]/20 p-2" placeholder="Evidência da classificação" value={reviewEvidence[candidate.doctor_id] || ""} onChange={e => setReviewEvidence(p => ({...p,[candidate.doctor_id]:e.target.value}))} />
                        <div className="mt-2 flex flex-wrap gap-2">
                          {[["EXTERNAL","Confirmar externo"],["TEST","Marcar teste"],["UNVERIFIED","Não verificado"]].map(([classification,label]) => <button key={classification} type="button" className="border border-[#12382F]/25 px-3 py-2" onClick={() => classifyCommercialDoctor(candidate.doctor_id,classification)}>{label}</button>)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="border-l-2 border-amber-700 bg-white px-4 py-3 text-xs text-[#55615D]">Atenção: os indicadores operacionais históricos abaixo incluem testes e demonstrações. Não representam demanda externa validada.</p>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                        Registros de simulação (histórico)
                      </span>
                      <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                        {overview.kpis.simulationsCount}
                      </p>
                    </div>
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                        Médicos / Pagadores
                      </span>
                      <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                        {overview.kpis.doctorsCount} / {overview.kpis.companiesCount}
                      </p>
                    </div>
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                        Alertas de risco abertos
                      </span>
                      <p className="font-editorial mt-1 text-3xl font-semibold text-amber-800">
                        {overview.kpis.openRiskAlertsCount}
                      </p>
                    </div>
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                        Aguardando desembolso ({overview.kpis.pendingDisbursementsCount})
                      </span>
                      <p className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#12382F]">
                        {formatBRL(overview.kpis.pendingDisbursementsCents)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 text-xs">
                      <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                        Distribuição por etapa do pipeline
                      </h2>
                      <div className="mt-3 divide-y divide-[#12382F]/10">
                        {overview.pipelineByStatus.map((p) => (
                          <div
                            key={p.status}
                            className="flex justify-between py-2 tabular-nums"
                          >
                            <span>
                              {STATUS_LABELS[p.status as SolicitationStatus] || p.status}
                            </span>
                            <span>
                              <strong>{p.count}</strong> · {formatBRL(p.totalCents)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 text-xs">
                      <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                        Funil comercial e abandono (CRM)
                      </h2>
                      <div className="mt-3 divide-y divide-[#12382F]/10">
                        {overview.leadsByStage.map((l) => (
                          <div key={l.stage} className="flex justify-between py-2">
                            <span>{l.stage}</span>
                            <strong>{l.count}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SOLICITAÇÕES — 12-STAGE KANBAN PIPELINE */}
              {section === "solicitacoes" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#12382F]/14 bg-[#FFFFFF] p-3.5 text-xs">
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <div className="relative min-w-[220px] flex-1 max-w-sm">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#55615D]" />
                        <input
                          type="text"
                          value={searchQ}
                          onChange={(e) => setSearchQ(e.target.value)}
                          placeholder="Buscar protocolo, médico, CRM ou pagador..."
                          className="w-full border border-[#12382F]/20 py-1.5 pl-8 pr-3 text-xs"
                        />
                      </div>
                      <select
                        value={riskFilter}
                        onChange={(e) => setRiskFilter(e.target.value)}
                        className="border border-[#12382F]/20 px-2.5 py-1.5 text-xs"
                      >
                        <option value="ALL">Todos os riscos</option>
                        <option value="LOW">Risco Baixo</option>
                        <option value="MEDIUM">Risco Médio</option>
                        <option value="HIGH">Risco Alto</option>
                        <option value="CRITICAL">Risco Crítico</option>
                      </select>
                    </div>

                    <div className="flex border border-[#12382F]/20">
                      <button
                        type="button"
                        onClick={() => setViewMode("kanban")}
                        className={`px-3 py-1.5 font-medium ${
                          viewMode === "kanban"
                            ? "bg-[#12382F] text-[#FFFFFF]"
                            : "text-[#171B1D]"
                        }`}
                      >
                        Kanban ({KANBAN_STATUSES.length} etapas)
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("table")}
                        className={`px-3 py-1.5 font-medium ${
                          viewMode === "table"
                            ? "bg-[#12382F] text-[#FFFFFF]"
                            : "text-[#171B1D]"
                        }`}
                      >
                        Lista
                      </button>
                    </div>
                  </div>

                  {viewMode === "kanban" ? (
                    <div className="flex gap-3 overflow-x-auto pb-4">
                      {KANBAN_STATUSES.map((colStatus) => {
                        const cards = solicitations.filter((s) =>
                          colStatus === "OFFER_AVAILABLE"
                            ? s.status === "OFFER_AVAILABLE" ||
                              s.status === "AWAITING_SIGNATURE"
                            : s.status === colStatus
                        );
                        return (
                          <div
                            key={colStatus}
                            className="w-64 shrink-0 border border-[#12382F]/14 bg-[#FFFFFF]"
                          >
                            <div className="flex items-center justify-between border-b border-[#12382F]/12 bg-[#F4F1EA] px-3 py-2.5">
                              <span className="text-[11px] font-semibold text-[#12382F]">
                                {STATUS_LABELS[colStatus]}
                              </span>
                              <span className="bg-[#12382F] px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFFFF] tabular-nums">
                                {cards.length}
                              </span>
                            </div>
                            <div className="p-2 space-y-2 max-h-[65vh] overflow-y-auto">
                              {cards.map((card) => (
                                <button
                                  key={card.id}
                                  type="button"
                                  onClick={() => setActiveModalSolId(card.id)}
                                  className="w-full border border-[#12382F]/14 bg-[#FFFFFF] p-3 text-left transition-colors hover:border-[#12382F]"
                                >
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className="font-semibold text-[#C4A875]">
                                      {card.protocol}
                                    </span>
                                    <span
                                      className={`font-semibold ${
                                        card.riskLevel === "CRITICAL" ||
                                        card.riskLevel === "HIGH"
                                          ? "text-red-700"
                                          : "text-[#55615D]"
                                      }`}
                                    >
                                      {card.riskLevel}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-xs font-semibold text-[#171B1D] truncate">
                                    {card.doctorName}
                                  </p>
                                  <p className="text-[11px] text-[#55615D] truncate">
                                    {card.payerNameInput}
                                  </p>
                                  <div className="mt-2 flex items-center justify-between border-t border-[#12382F]/10 pt-2 text-[11px] tabular-nums">
                                    <strong className="text-[#12382F]">
                                      {formatBRL(card.requestedAmountCents)}
                                    </strong>
                                    <span className="text-[#55615D]">
                                      {card.documentsCount} doc · {card.openAlertsCount} alerta
                                    </span>
                                  </div>
                                </button>
                              ))}
                              {cards.length === 0 && (
                                <p className="py-6 text-center text-[11px] text-[#55615D]/60">
                                  Sem solicitações
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="border border-[#12382F]/14 bg-[#FFFFFF] overflow-x-auto text-xs">
                      <table className="w-full text-left">
                        <thead className="border-b border-[#12382F]/14 bg-[#F4F1EA] text-[11px] text-[#55615D]">
                          <tr>
                            <th className="p-3">Protocolo</th>
                            <th className="p-3">Médico</th>
                            <th className="p-3">Pagador</th>
                            <th className="p-3">Valor</th>
                            <th className="p-3">Status</th>
                            <th className="p-3">Risco</th>
                            <th className="p-3">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#12382F]/10">
                          {solicitations.map((s) => (
                            <tr key={s.id}>
                              <td className="p-3 font-semibold text-[#12382F]">
                                {s.protocol}
                              </td>
                              <td className="p-3">
                                {s.doctorName}
                                <span className="block text-[10px] text-[#55615D]">
                                  {s.doctorCrm}
                                </span>
                              </td>
                              <td className="p-3">{s.payerNameInput}</td>
                              <td className="p-3 tabular-nums font-semibold">
                                {formatBRL(s.requestedAmountCents)}
                              </td>
                              <td className="p-3">{s.statusLabel}</td>
                              <td className="p-3">{s.riskLevel}</td>
                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() => setActiveModalSolId(s.id)}
                                  className="font-semibold text-[#12382F] underline"
                                >
                                  Gerenciar
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ENTITIES SECTIONS */}
              {entities &&
                (section === "medicos" ||
                  section === "empresas" ||
                  section === "pagadores" ||
                  section === "recebiveis" ||
                  section === "credito" ||
                  section === "parceiros" ||
                  section === "contratos" ||
                  section === "funding") && (
                  <AdminEntitiesView
                    section={section}
                    entities={entities}
                    onReload={loadAll}
                    onOpenSolicitation={(id) => setActiveModalSolId(id)}
                  />
                )}

              {/* AQUISIÇÃO E SEO/GEO */}
              {section === "seo-geo" && (
                <AdminSeoGeoView data={seoGeo} onReload={loadAll} />
              )}

              {/* FINANCE, GROWTH, AUDIT & PRICING SECTIONS */}
              {(section === "tesouraria" ||
                section === "conciliacao" ||
                section === "cobranca" ||
                section === "crm" ||
                section === "marketing" ||
                section === "relatorios" ||
                section === "auditoria" ||
                section === "configuracoes") && (
                <AdminFinanceGrowthViews
                  section={section}
                  treasury={treasury}
                  growth={growth}
                  pricing={pricing}
                  audit={audit}
                  onReload={loadAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {activeModalSolId && (
        <SolicitationDetailModal
          solicitationId={activeModalSolId}
          admins={admins}
          onClose={() => setActiveModalSolId(null)}
          onUpdated={loadAll}
        />
      )}
    </div>
  );
}
