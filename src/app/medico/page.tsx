"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  FileText,
  Home,
  Loader2,
  LogOut,
  PlusCircle,
  Shield,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import { AvellariLogo } from "@/components/AvellariLogo";
import {
  OfferAcceptanceBox,
  type ActiveOfferData,
} from "@/components/OfferAcceptanceBox";
import {
  DOC_TYPE_LABELS,
  formatBRL,
  formatCNPJInput,
  formatDateBR,
  formatPhoneInput,
} from "@/lib/validators";

type DoctorTab = "inicio" | "antecipar" | "solicitacoes" | "documentos" | "perfil";

interface DoctorDashboardData {
  profile: {
    fullName: string;
    email: string;
    accountStatus: string;
    hasPassword: boolean;
    cpfMasked: string;
    crmNumber: string;
    crmUf: string;
    whatsapp: string;
    personType: "PF" | "PJ";
    pjCnpj: string | null;
    pjLegalName: string | null;
    kycStatus: string;
    bankSummaryMasked: string | null;
    bankOwnershipStatus: string;
    marketingOptIn: boolean;
  };
  metrics: {
    totalAnticipatedCents: number;
    inProgressCount: number;
    availableValidatedCount: number;
    availableValidatedTotalCents: number;
    pendingDocsCount: number;
  };
  availableReceivables: Array<{
    id: string;
    payerName: string;
    description: string;
    invoiceNumber: string | null;
    dueDate: string;
    nominalCents: number;
    payerConfirmed: boolean;
  }>;
  solicitations: Array<{
    id: string;
    protocol: string;
    status: string;
    statusLabel: string;
    payerNameInput: string;
    personType: string;
    requestedAmountCents: number;
    estimatedNetCents: number;
    expectedPaymentDate: string;
    createdAt: string;
    activeOffer: ActiveOfferData | null;
  }>;
  documents: Array<{
    id: string;
    solicitationId: string | null;
    docType: string;
    originalFilename: string;
    sizeBytes: number;
    validationStatus: string;
    validationNotes: string | null;
    createdAt: string;
  }>;
  contracts: Array<{
    id: string;
    contractNumber: string;
    solicitationId: string;
    status: string;
    signedAt: string | null;
    bankSnapshotMasked: string;
  }>;
}

export default function DoctorPanelPage() {
  const router = useRouter();
  const [tab, setTab] = useState<DoctorTab>("inicio");
  const [data, setData] = useState<DoctorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);

  // Quick 1-click anticipation state for company-validated receivables
  const [selectedRecIds, setSelectedRecIds] = useState<string[]>([]);
  const [quickPersonType, setQuickPersonType] = useState<"PF" | "PJ">("PF");
  const [quickPjCnpj, setQuickPjCnpj] = useState("");
  const [quickConfirmed, setQuickConfirmed] = useState(true);
  const [quickTerms, setQuickTerms] = useState(false);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickFeedback, setQuickFeedback] = useState<string | null>(null);

  // Selected solicitation to view offer
  const [expandedSolId, setExpandedSolId] = useState<string | null>(null);

  // Upload state
  const [uploadDocType, setUploadDocType] = useState("INVOICE");
  const [uploadSolId, setUploadSolId] = useState("");
  const [uploading, setUploading] = useState(false);

  // Profile & password & LGPD
  const [profileWhatsapp, setProfileWhatsapp] = useState("");
  const [profilePersonType, setProfilePersonType] = useState<"PF" | "PJ">("PF");
  const [profilePjCnpj, setProfilePjCnpj] = useState("");
  const [profileMarketing, setProfileMarketing] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/doctor/dashboard");
      if (res.status === 401 || res.status === 403) {
        setUnauth(true);
        setData(null);
        return;
      }
      const json: DoctorDashboardData = await res.json();
      setData(json);
      setUnauth(false);
      setProfileWhatsapp(formatPhoneInput(json.profile.whatsapp || ""));
      setProfilePersonType(json.profile.personType);
      setQuickPersonType(json.profile.personType);
      if (json.profile.pjCnpj) {
        setProfilePjCnpj(formatCNPJInput(json.profile.pjCnpj));
        setQuickPjCnpj(formatCNPJInput(json.profile.pjCnpj));
      }
      setProfileMarketing(json.profile.marketingOptIn);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  async function handleQuickAnticipate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedRecIds.length === 0) {
      setQuickFeedback("Selecione ao menos um recebível validado.");
      return;
    }
    setQuickSubmitting(true);
    setQuickFeedback(null);
    try {
      const res = await fetch("/api/solicitations/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personType: quickPersonType,
          pjCnpj: quickPersonType === "PJ" ? quickPjCnpj : null,
          servicesAlreadyPerformed: quickConfirmed,
          acceptedTermsPrivacy: quickTerms,
          existingReceivableIds: selectedRecIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setQuickFeedback(json.error || "Não foi possível enviar.");
        return;
      }
      setSelectedRecIds([]);
      setQuickFeedback(`Solicitação ${json.protocol} enviada com sucesso!`);
      await loadDashboard();
      setTab("solicitacoes");
    } finally {
      setQuickSubmitting(false);
    }
  }

  async function handleUploadDoc(files: FileList | null) {
    if (!files || !files[0]) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", files[0]);
      fd.append("docType", uploadDocType);
      if (uploadSolId) fd.append("solicitationId", uploadSolId);
      await fetch("/api/documents/upload", { method: "POST", body: fd });
      await loadDashboard();
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/doctor/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        whatsapp: profileWhatsapp,
        personType: profilePersonType,
        pjCnpj: profilePersonType === "PJ" ? profilePjCnpj : null,
        marketingOptIn: profileMarketing,
      }),
    });
    const json = await res.json();
    setProfileMsg(res.ok ? "Perfil atualizado." : json.error);
    await loadDashboard();
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/auth/claim-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    const json = await res.json();
    setProfileMsg(
      res.ok
        ? "Senha definida! Agora você também pode entrar com e-mail e senha."
        : json.error
    );
    if (res.ok) setNewPassword("");
    await loadDashboard();
  }

  async function handleLgpdExport() {
    const res = await fetch("/api/doctor/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType: "EXPORT" }),
    });
    const json = await res.json();
    if (res.ok && json.exportBundle) {
      const blob = new Blob([JSON.stringify(json.exportBundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "avellari-meus-dados-lgpd.json";
      a.click();
      URL.revokeObjectURL(url);
      setProfileMsg("Exportação LGPD concluída.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F1EA] text-sm text-[#55615D]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#12382F]" />
        Carregando seu painel...
      </div>
    );
  }

  if (unauth || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F1EA] px-4 text-center">
        <AvellariLogo size="lg" />
        <h1 className="font-editorial mt-5 text-3xl font-semibold text-[#12382F]">
          Painel do Médico
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#55615D]">
          O acesso ao painel é opcional para simular. Entre com sua senha ou use
          seu link seguro enviado após a primeira solicitação.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF]"
          >
            Entrar com e-mail e senha
          </Link>
          <Link
            href="/acompanhar"
            className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F]"
          >
            Acessar com protocolo
          </Link>
          <Link
            href="/"
            className="px-4 py-3 text-sm text-[#55615D] underline"
          >
            Simular na página inicial
          </Link>
        </div>
      </div>
    );
  }

  // Exact 5 navigation items required in Section 8
  const navItems: Array<{ key: DoctorTab; label: string; icon: React.ReactNode }> = [
    { key: "inicio", label: "Início", icon: <Home className="h-4 w-4" /> },
    { key: "antecipar", label: "Antecipar", icon: <PlusCircle className="h-4 w-4" /> },
    { key: "solicitacoes", label: "Minhas solicitações", icon: <Wallet className="h-4 w-4" /> },
    { key: "documentos", label: "Documentos", icon: <FileText className="h-4 w-4" /> },
    { key: "perfil", label: "Perfil", icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#12382F]/12 bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/">
              <AvellariLogo size="sm" />
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium transition-colors ${
                    tab === item.key
                      ? "bg-[#12382F] text-[#FFFFFF]"
                      : "text-[#55615D] hover:bg-[#F4F1EA] hover:text-[#12382F]"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#55615D] sm:inline">
              Dr(a). <strong className="text-[#171B1D]">{data.profile.fullName}</strong> · CRM/{data.profile.crmUf} {data.profile.crmNumber}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[#12382F]/20 px-3 py-1.5 text-xs text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Mobile 5-option nav */}
        <nav className="grid grid-cols-5 border-t border-[#12382F]/10 bg-[#FFFFFF] md:hidden">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${
                tab === item.key
                  ? "border-b-2 border-[#12382F] text-[#12382F]"
                  : "text-[#55615D]"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-1">{item.label.split(" ")[0]}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* ================================================================ */}
        {/* TAB 1: INÍCIO                                                    */}
        {/* ================================================================ */}
        {tab === "inicio" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
                  Painel do Médico
                </p>
                <h1 className="font-editorial text-3xl font-semibold text-[#12382F]">
                  Olá, Dr(a). {data.profile.fullName.split(" ")[0]}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setTab("antecipar")}
                className="inline-flex items-center gap-2 bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
              >
                <PlusCircle className="h-4 w-4 text-[#C4A875]" />
                Nova antecipação
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                  Total antecipado
                </span>
                <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#12382F]">
                  {formatBRL(data.metrics.totalAnticipatedCents)}
                </p>
              </div>
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                  Em andamento
                </span>
                <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#171B1D]">
                  {data.metrics.inProgressCount}
                </p>
              </div>
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                  Recebíveis validados disponíveis
                </span>
                <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#12382F]">
                  {formatBRL(data.metrics.availableValidatedTotalCents)}
                </p>
                <span className="text-[11px] text-[#55615D]">
                  {data.metrics.availableValidatedCount} item(ns) confirmado(s)
                </span>
              </div>
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                  Documentos pendentes
                </span>
                <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#171B1D]">
                  {data.metrics.pendingDocsCount}
                </p>
              </div>
            </div>

            {/* Active Offer Spotlight if any */}
            {data.solicitations
              .filter((s) => s.activeOffer && s.status === "OFFER_AVAILABLE")
              .map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-[#C4A875] bg-[#12382F] p-5 text-[#F4F1EA]"
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C4A875]">
                      Oferta definitiva pronta · {s.protocol}
                    </p>
                    <p className="mt-1 text-sm">
                      Valor líquido disponível:{" "}
                      <strong>{formatBRL(s.activeOffer!.netCents)}</strong>{" "}
                      ({s.activeOffer!.partnerName})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedSolId(s.id);
                      setTab("solicitacoes");
                    }}
                    className="bg-[#C4A875] px-5 py-2.5 text-xs font-semibold text-[#0B241E]"
                  >
                    Revisar e aceitar oferta
                  </button>
                </div>
              ))}

            {/* History */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Histórico de operações
              </h2>
              {data.solicitations.length === 0 ? (
                <p className="mt-3 text-xs text-[#55615D]">
                  Nenhuma operação registrada ainda.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[#12382F]/10 text-xs">
                  {data.solicitations.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <span className="font-semibold text-[#12382F]">
                          {s.protocol}
                        </span>{" "}
                        · {s.payerNameInput}
                        <span className="block text-[11px] text-[#55615D]">
                          Vencimento: {formatDateBR(s.expectedPaymentDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold tabular-nums">
                          {formatBRL(s.requestedAmountCents)}
                        </span>
                        <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px] font-medium text-[#12382F]">
                          {s.statusLabel}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: ANTECIPAR (Pre-validated 1-click OR new flow)             */}
        {/* ================================================================ */}
        {tab === "antecipar" && (
          <div className="space-y-6">
            <div>
              <h1 className="font-editorial text-3xl font-semibold text-[#12382F]">
                Antecipar recebíveis
              </h1>
              <p className="mt-1 text-xs text-[#55615D]">
                Seus dados cadastrais já estão salvos. Selecione recebíveis
                validados por empresas parceiras sem precisar reenviar documentos
                ou inicie uma nova simulação.
              </p>
            </div>

            {data.availableReceivables.length > 0 ? (
              <form
                onSubmit={handleQuickAnticipate}
                className="border border-[#12382F]/16 bg-[#FFFFFF] p-6 space-y-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                  Recebíveis confirmados por empresas médicas (prontos para
                  antecipação)
                </p>
                <div className="divide-y divide-[#12382F]/10 border-y border-[#12382F]/12">
                  {data.availableReceivables.map((rec) => {
                    const checked = selectedRecIds.includes(rec.id);
                    return (
                      <label
                        key={rec.id}
                        className="flex cursor-pointer items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedRecIds((prev) =>
                                checked
                                  ? prev.filter((x) => x !== rec.id)
                                  : [...prev, rec.id]
                              )
                            }
                            className="accent-[#12382F]"
                          />
                          <div>
                            <p className="font-semibold text-[#171B1D]">
                              {rec.description}
                            </p>
                            <p className="text-[#55615D]">
                              {rec.payerName} · Venc. {formatDateBR(rec.dueDate)}{" "}
                              ·{" "}
                              <span className="text-[#12382F] font-medium">
                                Validado pela empresa
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold tabular-nums text-[#12382F]">
                          {formatBRL(rec.nominalCents)}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium">Receber como</label>
                    <select
                      value={quickPersonType}
                      onChange={(e) =>
                        setQuickPersonType(e.target.value as "PF" | "PJ")
                      }
                      className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                    >
                      <option value="PF">Pessoa Física (PF)</option>
                      <option value="PJ">Pessoa Jurídica (PJ)</option>
                    </select>
                  </div>
                  {quickPersonType === "PJ" && (
                    <div>
                      <label className="block text-xs font-medium">CNPJ PJ</label>
                      <input
                        type="text"
                        required
                        value={quickPjCnpj}
                        onChange={(e) =>
                          setQuickPjCnpj(formatCNPJInput(e.target.value))
                        }
                        className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={quickConfirmed}
                    onChange={(e) => setQuickConfirmed(e.target.checked)}
                    className="accent-[#12382F]"
                  />
                  Confirmo que os serviços já foram realizados.
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    required
                    checked={quickTerms}
                    onChange={(e) => setQuickTerms(e.target.checked)}
                    className="accent-[#12382F]"
                  />
                  Concordo com os Termos de Uso e Política de Privacidade.
                </label>

                {quickFeedback && (
                  <p className="text-xs font-medium text-[#12382F]">
                    {quickFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={quickSubmitting || selectedRecIds.length === 0}
                  className="inline-flex items-center gap-2 bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] disabled:opacity-50"
                >
                  {quickSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4 text-[#C4A875]" />
                  )}
                  Solicitar antecipação dos selecionados
                </button>
              </form>
            ) : (
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 text-xs text-[#55615D]">
                Nenhum recebível pré-confirmado por empresas médicas no momento.
              </div>
            )}

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#12382F]">
                  Antecipar outro plantão ou hospital
                </h2>
                <p className="text-xs text-[#55615D]">
                  Use o simulador instantâneo para enviar novos recebíveis de
                  qualquer pagador.
                </p>
              </div>
              <Link
                href="/"
                className="border border-[#12382F] px-5 py-2.5 text-xs font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
              >
                Ir para o simulador
              </Link>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: MINHAS SOLICITAÇÕES                                       */}
        {/* ================================================================ */}
        {tab === "solicitacoes" && (
          <div className="space-y-4">
            <h1 className="font-editorial text-3xl font-semibold text-[#12382F]">
              Minhas solicitações
            </h1>
            {data.solicitations.map((s) => (
              <div
                key={s.id}
                className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#C4A875]">
                      {s.protocol}
                    </span>
                    <h2 className="text-base font-semibold text-[#171B1D]">
                      {s.payerNameInput} · {formatBRL(s.requestedAmountCents)}
                    </h2>
                    <p className="text-xs text-[#55615D]">
                      Líquido estimado: {formatBRL(s.estimatedNetCents)} ·
                      Vencimento: {formatDateBR(s.expectedPaymentDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-3 py-1 text-xs font-semibold text-[#12382F]">
                      {s.statusLabel}
                    </span>
                    {s.activeOffer && s.status === "OFFER_AVAILABLE" && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSolId(expandedSolId === s.id ? null : s.id)
                        }
                        className="bg-[#12382F] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                      >
                        {expandedSolId === s.id ? "Fechar oferta" : "Ver oferta definitiva"}
                      </button>
                    )}
                  </div>
                </div>

                {expandedSolId === s.id && s.activeOffer && (
                  <OfferAcceptanceBox
                    offer={s.activeOffer}
                    personType={s.personType}
                    onAccepted={loadDashboard}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: DOCUMENTOS                                                */}
        {/* ================================================================ */}
        {tab === "documentos" && (
          <div className="space-y-5">
            <h1 className="font-editorial text-3xl font-semibold text-[#12382F]">
              Documentos privados
            </h1>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] text-[#55615D]">
                  Tipo de documento
                </label>
                <select
                  value={uploadDocType}
                  onChange={(e) => setUploadDocType(e.target.value)}
                  className="mt-1 border border-[#12382F]/22 px-3 py-2 text-xs"
                >
                  <option value="INVOICE">Nota fiscal</option>
                  <option value="PAY_STATEMENT">Demonstrativo</option>
                  <option value="SHIFT_SCHEDULE">Escala de plantões</option>
                  <option value="COMPLETION_PROOF">Comprovante de realização</option>
                  <option value="SERVICE_CONTRACT">Contrato</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#55615D]">
                  Vincular à solicitação (opcional)
                </label>
                <select
                  value={uploadSolId}
                  onChange={(e) => setUploadSolId(e.target.value)}
                  className="mt-1 border border-[#12382F]/22 px-3 py-2 text-xs"
                >
                  <option value="">Geral do perfil</option>
                  {data.solicitations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.protocol} — {s.payerNameInput}
                    </option>
                  ))}
                </select>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 bg-[#12382F] px-4 py-2 text-xs font-semibold text-[#FFFFFF]">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Anexar arquivo
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.xml"
                  onChange={(e) => handleUploadDoc(e.target.files)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] divide-y divide-[#12382F]/10">
              {data.documents.length === 0 ? (
                <p className="p-6 text-xs text-[#55615D]">
                  Nenhum documento armazenado ainda.
                </p>
              ) : (
                data.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#171B1D]">
                        {doc.originalFilename}
                      </p>
                      <p className="text-[#55615D]">
                        {DOC_TYPE_LABELS[doc.docType] || doc.docType} · Status:{" "}
                        {doc.validationStatus}
                      </p>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#12382F] underline"
                    >
                      Baixar (link privado)
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: PERFIL & LGPD                                             */}
        {/* ================================================================ */}
        {tab === "perfil" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveProfile}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-4"
            >
              <h1 className="font-editorial text-2xl font-semibold text-[#12382F]">
                Meus dados cadastrais
              </h1>
              <div className="grid grid-cols-2 gap-3 text-xs text-[#55615D] border-b border-[#12382F]/10 pb-4">
                <div>
                  <span className="block">CPF</span>
                  <strong className="text-[#171B1D]">{data.profile.cpfMasked}</strong>
                </div>
                <div>
                  <span className="block">CRM</span>
                  <strong className="text-[#171B1D]">
                    CRM/{data.profile.crmUf} {data.profile.crmNumber}
                  </strong>
                </div>
                <div>
                  <span className="block">Validação KYC</span>
                  <strong className="text-[#171B1D]">{data.profile.kycStatus}</strong>
                </div>
                <div>
                  <span className="block">Conta bancária</span>
                  <strong className="text-[#171B1D]">
                    {data.profile.bankSummaryMasked || "Não cadastrada"}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium">WhatsApp</label>
                <input
                  type="text"
                  value={profileWhatsapp}
                  onChange={(e) =>
                    setProfileWhatsapp(formatPhoneInput(e.target.value))
                  }
                  className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium">Modalidade</label>
                  <select
                    value={profilePersonType}
                    onChange={(e) =>
                      setProfilePersonType(e.target.value as "PF" | "PJ")
                    }
                    className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                  >
                    <option value="PF">Pessoa Física</option>
                    <option value="PJ">Pessoa Jurídica</option>
                  </select>
                </div>
                {profilePersonType === "PJ" && (
                  <div>
                    <label className="block text-xs font-medium">CNPJ PJ</label>
                    <input
                      type="text"
                      value={profilePjCnpj}
                      onChange={(e) =>
                        setProfilePjCnpj(formatCNPJInput(e.target.value))
                      }
                      className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-[#55615D]">
                <input
                  type="checkbox"
                  checked={profileMarketing}
                  onChange={(e) => setProfileMarketing(e.target.checked)}
                  className="accent-[#12382F]"
                />
                Aceito receber comunicações comerciais da Avellari.
              </label>

              <button
                type="submit"
                className="bg-[#12382F] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF]"
              >
                Salvar alterações
              </button>
              {profileMsg && (
                <p className="text-xs font-medium text-[#12382F]">{profileMsg}</p>
              )}
            </form>

            <div className="space-y-6">
              <form
                onSubmit={handleSetPassword}
                className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3"
              >
                <h2 className="text-sm font-semibold text-[#12382F]">
                  {data.profile.hasPassword
                    ? "Alterar senha de acesso"
                    : "Definir senha da conta progressiva"}
                </h2>
                <p className="text-xs text-[#55615D]">
                  Sua conta foi criada progressivamente. Defina uma senha para
                  entrar diretamente quando quiser.
                </p>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nova senha (mín. 8 caracteres)"
                  className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="border border-[#12382F] px-4 py-2 text-xs font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                >
                  Salvar senha
                </button>
              </form>

              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3">
                <div className="flex items-center gap-2 text-[#12382F]">
                  <Shield className="h-4 w-4 text-[#C4A875]" />
                  <h2 className="text-sm font-semibold">
                    Direitos do titular (LGPD)
                  </h2>
                </div>
                <p className="text-xs text-[#55615D]">
                  Você pode exportar seus dados cadastrais e consentimentos a
                  qualquer momento ou solicitar eliminação (observada a guarda
                  legal de operações financeiras).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleLgpdExport}
                    className="inline-flex items-center gap-1.5 border border-[#12382F]/25 px-3.5 py-2 text-xs font-medium text-[#12382F]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar meus dados (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/doctor/profile", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ requestType: "ERASURE" }),
                      });
                      const j = await res.json();
                      setProfileMsg(j.message || "Registrado.");
                    }}
                    className="border border-red-700/30 px-3.5 py-2 text-xs text-red-800"
                  >
                    Solicitar eliminação
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
