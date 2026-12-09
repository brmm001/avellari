"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  CheckSquare,
  Download,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AvellariLogo } from "@/components/AvellariLogo";
import {
  addDaysISO,
  formatBRL,
  formatCNPJInput,
  formatCPFInput,
  formatDateBR,
  formatPhoneInput,
  parseBRLToCents,
  UF_LIST,
} from "@/lib/validators";

type CompanyTab =
  | "overview"
  | "doctors"
  | "shifts"
  | "receivables"
  | "settlements"
  | "users";

interface CompanyOverview {
  company: {
    id: string;
    legalName: string;
    tradeName: string;
    cnpj: string;
    companyType: string;
    defaultPaymentDays: number;
  };
  currentUserRole: string;
  metrics: {
    linkedDoctorsCount: number;
    shiftsCount: number;
    pendingConfirmationCount: number;
    totalPayablesCents: number;
    cededCount: number;
    cededTotalCents: number;
  };
  doctors: Array<{
    linkId: string;
    doctorId: string;
    fullName: string;
    email: string;
    crmNumber: string;
    crmUf: string;
    cpfMasked: string;
    specialty: string | null;
    status: string;
  }>;
  shifts: Array<{
    id: string;
    doctorId: string;
    shiftDate: string;
    hours: number;
    unitName: string;
    specialty: string | null;
    amountCents: number;
    expectedPaymentDate: string;
    status: string;
  }>;
  receivables: Array<{
    id: string;
    doctorId: string;
    description: string;
    invoiceNumber: string | null;
    dueDate: string;
    nominalCents: number;
    status: string;
    payerConfirmed: boolean;
  }>;
  settlements: Array<{
    id: string;
    contractNumber: string;
    expectedCents: number;
    receivedCents: number;
    expectedDate: string;
    status: string;
    reconciliationReference: string | null;
    beneficiaryLegalName: string;
    beneficiaryCnpj: string;
    liquidationInstruction: string;
  }>;
  team: Array<{
    id: string;
    fullName: string;
    email: string;
    role: string;
    isActive: boolean;
  }>;
}

export default function CompanyPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<CompanyTab>("overview");
  const [data, setData] = useState<CompanyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add Doctor form
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docCpf, setDocCpf] = useState("");
  const [docCrm, setDocCrm] = useState("");
  const [docUf, setDocUf] = useState<(typeof UF_LIST)[number]>("SP");
  const [docWhatsapp, setDocWhatsapp] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("");

  // Shift form
  const [shiftDoctorId, setShiftDoctorId] = useState("");
  const [shiftDate, setShiftDate] = useState(addDaysISO(0));
  const [shiftHours, setShiftHours] = useState(12);
  const [shiftUnit, setShiftUnit] = useState("");
  const [shiftAmount, setShiftAmount] = useState("1.800,00");
  const [shiftDueDate, setShiftDueDate] = useState(addDaysISO(45));

  // Receivable form & batch selection
  const [recDoctorId, setRecDoctorId] = useState("");
  const [recDesc, setRecDesc] = useState("");
  const [recInvoice, setRecInvoice] = useState("");
  const [recAmount, setRecAmount] = useState("3.600,00");
  const [recDueDate, setRecDueDate] = useState(addDaysISO(45));
  const [recConfirmNow, setRecConfirmNow] = useState(true);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  // Settlement payment reference form
  const [settRefMap, setSettRefMap] = useState<Record<string, string>>({});

  // Team user form
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPass, setUserPass] = useState("");
  const [userRole, setUserRole] = useState<
    "COMPANY_ADMIN" | "COMPANY_FINANCE" | "COMPANY_OPERATOR"
  >("COMPANY_FINANCE");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/company/overview");
      if (res.status === 401 || res.status === 403) {
        setUnauth(true);
        setData(null);
        return;
      }
      const json: CompanyOverview = await res.json();
      setData(json);
      setUnauth(false);
      if (json.doctors[0]) {
        setShiftDoctorId((prev) => prev || json.doctors[0].doctorId);
        setRecDoctorId((prev) => prev || json.doctors[0].doctorId);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function handleAddDoctor(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/company/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: docName,
        email: docEmail,
        cpf: docCpf,
        crmNumber: docCrm,
        crmUf: docUf,
        whatsapp: docWhatsapp,
        specialty: docSpecialty || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || "Erro ao cadastrar médico.");
      return;
    }
    setDocName("");
    setDocEmail("");
    setDocCpf("");
    setDocCrm("");
    setDocWhatsapp("");
    setDocSpecialty("");
    setFeedback("Médico cadastrado e vinculado com sucesso.");
    await loadOverview();
  }

  async function handleCsvImport(files: FileList | null) {
    if (!files || !files[0]) return;
    setFeedback(null);
    const text = await files[0].text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setFeedback("Planilha CSV deve conter cabeçalho e ao menos uma linha.");
      return;
    }
    // Expected columns: nome,email,cpf,crm,uf,whatsapp,especialidade
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ""));
      return {
        fullName: cols[0] || "",
        email: cols[1] || "",
        cpf: cols[2] || "",
        crmNumber: cols[3] || "",
        crmUf: (cols[4] || "SP").toUpperCase(),
        whatsapp: cols[5] || "",
        specialty: cols[6] || null,
      };
    });
    const res = await fetch("/api/company/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doctors: rows }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? `Importação concluída: ${json.importedCount} médico(s) vinculados.${json.errors?.length ? ` Erros: ${json.errors.join("; ")}` : ""}`
        : json.error || "Falha na importação CSV."
    );
    await loadOverview();
  }

  async function handleAddShift(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/company/shifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctorId: shiftDoctorId,
        shiftDate,
        hours: Number(shiftHours),
        unitName: shiftUnit,
        amountCents: parseBRLToCents(shiftAmount),
        expectedPaymentDate: shiftDueDate,
        status: "COMPLETED",
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? "Plantão registrado na escala." : json.error);
    if (res.ok) setShiftUnit("");
    await loadOverview();
  }

  async function handleAddReceivable(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/company/receivables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctorId: recDoctorId,
        description: recDesc,
        invoiceNumber: recInvoice || null,
        nominalCents: parseBRLToCents(recAmount),
        dueDate: recDueDate,
        confirmImmediately: recConfirmNow,
      }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? recConfirmNow
          ? "Recebível cadastrado e confirmado — já disponível na conta do médico!"
          : "Recebível cadastrado aguardando confirmação."
        : json.error
    );
    if (res.ok) {
      setRecDesc("");
      setRecInvoice("");
    }
    await loadOverview();
  }

  async function handleBatchConfirm() {
    if (selectedBatchIds.length === 0) return;
    setFeedback(null);
    const res = await fetch("/api/company/receivables", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receivableIds: selectedBatchIds }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? `${json.confirmedCount} recebível(is) confirmado(s) em lote.`
        : json.error
    );
    setSelectedBatchIds([]);
    await loadOverview();
  }

  async function handleInformSettlement(settlementId: string) {
    const ref = settRefMap[settlementId];
    if (!ref || ref.trim().length < 3) {
      setFeedback("Informe o código/referência da liquidação bancária.");
      return;
    }
    const res = await fetch("/api/company/settlements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settlementId,
        reconciliationReference: ref,
      }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? "Referência de liquidação registrada para conciliação final."
        : json.error
    );
    await loadOverview();
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/company/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: userName,
        email: userEmail,
        password: userPass,
        role: userRole,
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? "Usuário da empresa criado." : json.error);
    if (res.ok) {
      setUserName("");
      setUserEmail("");
      setUserPass("");
    }
    await loadOverview();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F1EA] text-sm text-[#55615D]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#12382F]" />
        Carregando Painel das Empresas...
      </div>
    );
  }

  if (unauth || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F1EA] px-4 text-center">
        <AvellariLogo size="lg" />
        <h1 className="font-editorial mt-5 text-3xl font-semibold text-[#12382F]">
          Painel das Empresas Médicas
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#55615D]">
          Ambiente independente e isolado para hospitais, clínicas, cooperativas
          e gestoras de escalas confirmarem plantões e conciliarem liquidações.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login"
            className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF]"
          >
            Entrar como Empresa Médica
          </Link>
          <Link
            href="/"
            className="border border-[#12382F]/25 px-6 py-3 text-sm text-[#12382F]"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  const doctorNameById = new Map(
    data.doctors.map((d) => [d.doctorId, `${d.fullName} (CRM/${d.crmUf} ${d.crmNumber})`])
  );

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <header className="sticky top-0 z-30 border-b border-[#12382F]/14 bg-[#0B241E] text-[#F4F1EA]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <AvellariLogo variant="light" size="sm" />
            </Link>
            <span className="hidden h-5 w-px bg-[#F4F1EA]/20 sm:inline-block" />
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-[#FFFFFF]">
                {data.company.tradeName}
              </p>
              <p className="text-[10px] text-[#C4A875]">
                CNPJ {formatCNPJInput(data.company.cnpj)} · {data.currentUserRole}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 border border-[#F4F1EA]/25 px-3 py-1.5 text-xs text-[#F4F1EA] hover:bg-[#12382F]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-[#F4F1EA]/12 px-4 sm:px-6">
          {[
            { key: "overview", label: "Visão Geral", icon: Building2 },
            { key: "doctors", label: "Médicos & Planilhas", icon: Users },
            { key: "shifts", label: "Escalas & Plantões", icon: Calendar },
            { key: "receivables", label: "Honorários & Confirmação", icon: CheckSquare },
            { key: "settlements", label: "Cedidos & Conciliação", icon: Receipt },
            { key: "users", label: "Usuários & Permissões", icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as CompanyTab)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition-colors ${
                  tab === item.key
                    ? "border-[#C4A875] text-[#FFFFFF]"
                    : "border-transparent text-[#F4F1EA]/70 hover:text-[#FFFFFF]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* Mandatory compliance notice */}
        <div className="border-l-2 border-[#C4A875] bg-[#FFFFFF] px-4 py-3 text-xs text-[#55615D]">
          <strong className="text-[#12382F]">Diretriz de conformidade:</strong>{" "}
          A antecipação de recebíveis pelos médicos vinculados é estritamente{" "}
          <strong>facultativa</strong> e independente da obtenção ou manutenção
          de vagas e escalas médicas. Dados isolados exclusivamente à sua empresa.
        </div>

        {feedback && (
          <div className="border border-[#12382F]/25 bg-[#FFFFFF] px-4 py-3 text-xs font-medium text-[#12382F]">
            {feedback}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Médicos vinculados
              </span>
              <p className="font-editorial mt-2 text-3xl font-semibold text-[#12382F]">
                {data.metrics.linkedDoctorsCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Pendentes de confirmação
              </span>
              <p className="font-editorial mt-2 text-3xl font-semibold text-[#171B1D]">
                {data.metrics.pendingConfirmationCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Contas a pagar (honorários)
              </span>
              <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#12382F]">
                {formatBRL(data.metrics.totalPayablesCents)}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Recebíveis cedidos ({data.metrics.cededCount})
              </span>
              <p className="font-editorial mt-2 text-3xl font-semibold tabular-nums text-[#12382F]">
                {formatBRL(data.metrics.cededTotalCents)}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: DOCTORS & CSV IMPORT */}
        {tab === "doctors" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddDoctor}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3 lg:col-span-5"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                Cadastrar / Vincular médico
              </h2>
              <input
                type="text"
                required
                placeholder="Nome completo"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <input
                type="email"
                required
                placeholder="E-mail"
                value={docEmail}
                onChange={(e) => setDocEmail(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="CPF"
                  value={docCpf}
                  onChange={(e) => setDocCpf(formatCPFInput(e.target.value))}
                  className="border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="text"
                  required
                  placeholder="WhatsApp"
                  value={docWhatsapp}
                  onChange={(e) =>
                    setDocWhatsapp(formatPhoneInput(e.target.value))
                  }
                  className="border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="CRM"
                  value={docCrm}
                  onChange={(e) => setDocCrm(e.target.value)}
                  className="col-span-2 border border-[#12382F]/22 px-3 py-2 text-xs"
                />
                <select
                  value={docUf}
                  onChange={(e) =>
                    setDocUf(e.target.value as (typeof UF_LIST)[number])
                  }
                  className="border border-[#12382F]/22 px-2 py-2 text-xs"
                >
                  {UF_LIST.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Especialidade (opcional)"
                value={docSpecialty}
                onChange={(e) => setDocSpecialty(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2.5 text-xs font-semibold text-[#FFFFFF]"
              >
                Vincular profissional
              </button>

              <div className="border-t border-[#12382F]/12 pt-4">
                <p className="text-xs font-semibold text-[#12382F]">
                  Importação em lote (CSV)
                </p>
                <p className="mt-1 text-[11px] text-[#55615D]">
                  Colunas: nome,email,cpf,crm,uf,whatsapp,especialidade
                </p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 border border-[#12382F] px-3.5 py-2 text-xs font-medium text-[#12382F]">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Importar planilha CSV
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={(e) => handleCsvImport(e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>
            </form>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 lg:col-span-7">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Corpo clínico vinculado ({data.doctors.length})
              </h2>
              <div className="mt-3 divide-y divide-[#12382F]/10 text-xs">
                {data.doctors.map((d) => (
                  <div
                    key={d.linkId}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <p className="font-semibold text-[#171B1D]">{d.fullName}</p>
                      <p className="text-[#55615D]">
                        CRM/{d.crmUf} {d.crmNumber} · CPF {d.cpfMasked} · {d.email}
                      </p>
                    </div>
                    <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2.5 py-0.5 text-[11px]">
                      {d.specialty || "Clínica Geral"}
                    </span>
                  </div>
                ))}
                {data.doctors.length === 0 && (
                  <p className="py-4 text-[#55615D]">
                    Nenhum médico vinculado ainda.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SHIFTS & SCHEDULES */}
        {tab === "shifts" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddShift}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3 lg:col-span-4"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                Registrar plantão realizado
              </h2>
              <select
                required
                value={shiftDoctorId}
                onChange={(e) => setShiftDoctorId(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              >
                <option value="">Selecione o médico</option>
                {data.doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    {d.fullName} (CRM/{d.crmUf} {d.crmNumber})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Unidade / Setor (ex: Pronto-Socorro Adulto)"
                value={shiftUnit}
                onChange={(e) => setShiftUnit(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#55615D]">
                    Data do plantão
                  </label>
                  <input
                    type="date"
                    value={shiftDate}
                    onChange={(e) => setShiftDate(e.target.value)}
                    className="w-full border border-[#12382F]/22 px-2 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#55615D]">
                    Carga horária (h)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    value={shiftHours}
                    onChange={(e) => setShiftHours(Number(e.target.value))}
                    className="w-full border border-[#12382F]/22 px-2 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#55615D]">
                    Honorário (R$)
                  </label>
                  <input
                    type="text"
                    value={shiftAmount}
                    onChange={(e) => setShiftAmount(e.target.value)}
                    className="w-full border border-[#12382F]/22 px-2 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#55615D]">
                    Previsão pagamento
                  </label>
                  <input
                    type="date"
                    value={shiftDueDate}
                    onChange={(e) => setShiftDueDate(e.target.value)}
                    className="w-full border border-[#12382F]/22 px-2 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2.5 text-xs font-semibold text-[#FFFFFF]"
              >
                Lançar plantão
              </button>
            </form>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 lg:col-span-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Escalas e plantões lançados ({data.shifts.length})
              </h2>
              <div className="mt-3 divide-y divide-[#12382F]/10 text-xs">
                {data.shifts.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <p className="font-semibold text-[#171B1D]">
                        {doctorNameById.get(s.doctorId) || "Médico"} · {s.unitName}
                      </p>
                      <p className="text-[#55615D]">
                        Plantão {formatDateBR(s.shiftDate)} ({s.hours}h) · Pgto{" "}
                        {formatDateBR(s.expectedPaymentDate)}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-[#12382F]">
                      {formatBRL(s.amountCents)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: RECEIVABLES & BATCH CONFIRMATION */}
        {tab === "receivables" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddReceivable}
              className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3 lg:col-span-4"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                Cadastrar recebível / honorário
              </h2>
              <select
                required
                value={recDoctorId}
                onChange={(e) => setRecDoctorId(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              >
                <option value="">Selecione o médico</option>
                {data.doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    {d.fullName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Descrição (ex: Plantões UTI — Dez/2026)"
                value={recDesc}
                onChange={(e) => setRecDesc(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Nº Nota Fiscal / Lote (opcional)"
                value={recInvoice}
                onChange={(e) => setRecInvoice(e.target.value)}
                className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={recAmount}
                  onChange={(e) => setRecAmount(e.target.value)}
                  className="border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="date"
                  required
                  value={recDueDate}
                  onChange={(e) => setRecDueDate(e.target.value)}
                  className="border border-[#12382F]/22 px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#171B1D]">
                <input
                  type="checkbox"
                  checked={recConfirmNow}
                  onChange={(e) => setRecConfirmNow(e.target.checked)}
                  className="accent-[#12382F]"
                />
                Confirmar imediatamente (visível na conta do médico)
              </label>
              <button
                type="submit"
                className="w-full bg-[#12382F] py-2.5 text-xs font-semibold text-[#FFFFFF]"
              >
                Salvar recebível
              </button>
            </form>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                  Recebíveis da empresa ({data.receivables.length})
                </h2>
                <button
                  type="button"
                  disabled={selectedBatchIds.length === 0}
                  onClick={handleBatchConfirm}
                  className="bg-[#12382F] px-4 py-2 text-xs font-semibold text-[#FFFFFF] disabled:opacity-40"
                >
                  Confirmar em lote ({selectedBatchIds.length})
                </button>
              </div>
              <div className="divide-y divide-[#12382F]/10 text-xs">
                {data.receivables.map((r) => {
                  const checked = selectedBatchIds.includes(r.id);
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="flex items-center gap-3">
                        {!r.payerConfirmed && (
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedBatchIds((prev) =>
                                checked
                                  ? prev.filter((x) => x !== r.id)
                                  : [...prev, r.id]
                              )
                            }
                            className="accent-[#12382F]"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-[#171B1D]">
                            {r.description}
                          </p>
                          <p className="text-[#55615D]">
                            {doctorNameById.get(r.doctorId) || "Médico"} · Venc.{" "}
                            {formatDateBR(r.dueDate)} · Status: {r.status}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold tabular-nums text-[#12382F]">
                          {formatBRL(r.nominalCents)}
                        </p>
                        <span
                          className={`text-[11px] font-medium ${
                            r.payerConfirmed ? "text-[#12382F]" : "text-amber-700"
                          }`}
                        >
                          {r.payerConfirmed
                            ? "Confirmado"
                            : "Pendente confirmação"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CEDED RECEIVABLES, LIQUIDATION INSTRUCTIONS & CSV EXPORT */}
        {tab === "settlements" && (
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                  Recebíveis cedidos e instruções de liquidação
                </h2>
                <p className="text-xs text-[#55615D]">
                  Liquide os títulos cedidos diretamente ao adquirente indicado
                  abaixo e informe a referência bancária para conciliação.
                </p>
              </div>
              <a
                href="/api/company/settlements?format=csv"
                className="inline-flex items-center gap-1.5 border border-[#12382F] px-4 py-2 text-xs font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar relatório CSV
              </a>
            </div>

            {data.settlements.length === 0 ? (
              <p className="py-6 text-xs text-[#55615D]">
                Nenhum recebível cedido registrado para esta empresa até o momento.
              </p>
            ) : (
              <div className="divide-y divide-[#12382F]/12 text-xs">
                {data.settlements.map((s) => (
                  <div key={s.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#12382F]">
                          {s.contractNumber}
                        </span>{" "}
                        · Vencimento {formatDateBR(s.expectedDate)} ·{" "}
                        <strong>{formatBRL(s.expectedCents)}</strong>
                      </div>
                      <span className="border border-[#12382F]/20 bg-[#F4F1EA] px-2.5 py-0.5 font-medium">
                        {s.status}
                      </span>
                    </div>
                    <p className="bg-[#F4F1EA]/70 px-3 py-2 text-[11px] text-[#171B1D]">
                      <strong>Instrução de liquidação:</strong>{" "}
                      {s.liquidationInstruction}
                    </p>
                    {s.status !== "SETTLED" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Referência TED/Pix/Comprovante"
                          value={settRefMap[s.id] ?? s.reconciliationReference ?? ""}
                          onChange={(e) =>
                            setSettRefMap((prev) => ({
                              ...prev,
                              [s.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[200px] border border-[#12382F]/22 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleInformSettlement(s.id)}
                          className="bg-[#12382F] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                        >
                          Informar liquidação
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: COMPANY USERS & RBAC */}
        {tab === "users" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {data.currentUserRole === "COMPANY_ADMIN" && (
              <form
                onSubmit={handleCreateUser}
                className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3 lg:col-span-4"
              >
                <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                  Novo usuário interno
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Nome completo"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="E-mail corporativo"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Senha inicial (mín. 8 chars)"
                  value={userPass}
                  onChange={(e) => setUserPass(e.target.value)}
                  className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                />
                <select
                  value={userRole}
                  onChange={(e) =>
                    setUserRole(
                      e.target.value as
                        | "COMPANY_ADMIN"
                        | "COMPANY_FINANCE"
                        | "COMPANY_OPERATOR"
                    )
                  }
                  className="w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                >
                  <option value="COMPANY_ADMIN">Administrador da Empresa</option>
                  <option value="COMPANY_FINANCE">Financeiro / Confirmação</option>
                  <option value="COMPANY_OPERATOR">Operacional / Escalas</option>
                </select>
                <button
                  type="submit"
                  className="w-full bg-[#12382F] py-2.5 text-xs font-semibold text-[#FFFFFF]"
                >
                  Criar usuário
                </button>
              </form>
            )}

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 lg:col-span-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Usuários e permissões ({data.team.length})
              </h2>
              <div className="mt-3 divide-y divide-[#12382F]/10 text-xs">
                {data.team.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="font-semibold text-[#171B1D]">{u.fullName}</p>
                      <p className="text-[#55615D]">
                        {u.email} · {u.role}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#12382F]">
                      {u.isActive ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
