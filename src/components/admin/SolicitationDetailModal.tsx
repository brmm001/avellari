"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  FileText,
  Loader2,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  addDaysISO,
  DOC_TYPE_LABELS,
  formatBRL,
  formatDateBR,
  STATUS_LABELS,
  type SolicitationStatus,
} from "@/lib/validators";

interface AdminUserOption {
  id: string;
  fullName: string;
  role: string;
}

interface SolicitationDetailResponse {
  solicitation: {
    id: string;
    protocol: string;
    status: string;
    statusLabel: string;
    allowedNextStatuses: string[];
    payerNameInput: string;
    payerCnpjInput: string | null;
    personType: string;
    pjCnpj: string | null;
    requestedAmountCents: number;
    estimatedDiscountCents: number;
    estimatedCostsCents: number;
    estimatedNetCents: number;
    expectedPaymentDate: string;
    assignedAdminId: string | null;
    financialPartnerId: string | null;
    riskScore: number | null;
    riskLevel: string;
    requiresDualApproval: boolean;
    firstApproverId: string | null;
    secondApproverId: string | null;
  };
  doctor: {
    id: string;
    fullName: string;
    email: string;
    cpfMasked: string;
    crm: string;
    whatsapp: string;
    kycStatus: string;
    crmVerificationStatus: string;
    bankSummaryMasked: string | null;
    bankOwnershipStatus: string;
  } | null;
  receivables: Array<{
    id: string;
    description: string;
    invoiceNumber: string | null;
    dueDate: string;
    nominalCents: number;
    status: string;
    payerConfirmed: boolean;
    registryStatus: string;
  }>;
  documents: Array<{
    id: string;
    docType: string;
    originalFilename: string;
    validationStatus: string;
    validationNotes: string | null;
  }>;
  notes: Array<{
    id: string;
    noteType: string;
    body: string;
    authorName: string | null;
    createdAt: string;
  }>;
  riskAlerts: Array<{
    id: string;
    alertType: string;
    severity: string;
    description: string;
    status: string;
  }>;
  offers: Array<{
    id: string;
    versionNumber: number;
    partnerName: string;
    nominalCents: number;
    netCents: number;
    status: string;
    expiresAt: string;
  }>;
  contracts: Array<{
    id: string;
    contractNumber: string;
    status: string;
    signedAt: string | null;
  }>;
  partners: Array<{
    id: string;
    name: string;
    partnerType: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorRole: string | null;
    createdAt: string;
  }>;
}

export function SolicitationDetailModal({
  solicitationId,
  admins,
  onClose,
  onUpdated,
}: {
  solicitationId: string;
  admins: AdminUserOption[];
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [detail, setDetail] = useState<SolicitationDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [noteBody, setNoteBody] = useState("");
  const [noteType, setNoteType] = useState<"INTERNAL" | "DOC_REQUEST" | "RISK_REVIEW">("INTERNAL");
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [disbDate, setDisbDate] = useState(addDaysISO(1));
  const [offerHours, setOfferHours] = useState(48);
  const [lastOfferLink, setLastOfferLink] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/solicitations/${solicitationId}`);
      if (res.ok) {
        const json: SolicitationDetailResponse = await res.json();
        setDetail(json);
        setSelectedPartnerId(
          json.solicitation.financialPartnerId || json.partners[0]?.id || ""
        );
      }
    } finally {
      setLoading(false);
    }
  }, [solicitationId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function patchSolicitation(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/solicitations/${solicitationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Operação não permitida.");
      } else {
        setMessage(json.message || "Atualização registrada na trilha de auditoria.");
        await loadDetail();
        onUpdated();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPartnerId) {
      setError("Selecione o parceiro financeiro adquirente.");
      return;
    }
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/solicitations/${solicitationId}/offer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            financialPartnerId: selectedPartnerId,
            expectedDisbursementDate: disbDate,
            validityHours: Number(offerHours),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Não foi possível publicar a oferta.");
      } else {
        setMessage("Oferta definitiva publicada e notificada ao médico.");
        setLastOfferLink(json.secureOfferPath || null);
        await loadDetail();
        onUpdated();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleResolveAlert(alertId: string, status: "RESOLVED" | "DISMISSED") {
    setBusy(true);
    try {
      await fetch("/api/admin/entities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESOLVE_ALERT", alertId, status }),
      });
      await loadDetail();
      onUpdated();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#0B241E]/55">
      <div className="flex h-full w-full max-w-3xl flex-col bg-[#F4F1EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#12382F]/14 bg-[#0B241E] px-6 py-4 text-[#F4F1EA]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Gestão de Solicitação
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#FFFFFF]">
              {detail ? `${detail.solicitation.protocol} · ${detail.solicitation.statusLabel}` : "Carregando..."}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="p-2 text-[#F4F1EA]/80 hover:text-[#FFFFFF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading || !detail ? (
            <div className="flex items-center gap-2 py-12 text-xs text-[#55615D]">
              <Loader2 className="h-4 w-4 animate-spin text-[#12382F]" />
              Carregando dossiê completo...
            </div>
          ) : (
            <>
              {message && (
                <div className="border-l-2 border-[#12382F] bg-[#FFFFFF] px-4 py-2.5 text-xs font-medium text-[#12382F]">
                  {message}
                  {lastOfferLink && (
                    <a
                      href={lastOfferLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 underline"
                    >
                      Abrir link seguro da oferta →
                    </a>
                  )}
                </div>
              )}
              {error && (
                <div className="border-l-2 border-red-700 bg-red-50 px-4 py-2.5 text-xs text-red-800">
                  {error}
                </div>
              )}

              {/* Doctor & Summary Card */}
              <div className="grid gap-4 border border-[#12382F]/14 bg-[#FFFFFF] p-4 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C4A875]">
                    Profissional
                  </p>
                  <p className="font-semibold text-sm text-[#171B1D]">
                    {detail.doctor?.fullName}
                  </p>
                  <p className="text-[#55615D]">
                    {detail.doctor?.crm} · CPF {detail.doctor?.cpfMasked}
                  </p>
                  <p className="text-[#55615D]">
                    {detail.doctor?.email} · {detail.doctor?.whatsapp}
                  </p>
                  <p className="text-[11px] text-[#12382F]">
                    KYC: {detail.doctor?.kycStatus} · Banco:{" "}
                    {detail.doctor?.bankSummaryMasked || "Não informado"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C4A875]">
                    Operação
                  </p>
                  <p className="font-semibold text-sm text-[#12382F]">
                    {detail.solicitation.payerNameInput} ({detail.solicitation.personType})
                  </p>
                  <p className="tabular-nums">
                    Solicitado:{" "}
                    <strong>{formatBRL(detail.solicitation.requestedAmountCents)}</strong>{" "}
                    · Líquido est.:{" "}
                    <strong className="text-[#12382F]">
                      {formatBRL(detail.solicitation.estimatedNetCents)}
                    </strong>
                  </p>
                  <p className="text-[#55615D]">
                    Vencimento: {formatDateBR(detail.solicitation.expectedPaymentDate)} ·
                    Risco: <strong>{detail.solicitation.riskLevel}</strong> (score{" "}
                    {detail.solicitation.riskScore ?? "—"})
                  </p>
                  {detail.solicitation.requiresDualApproval && (
                    <p className="font-semibold text-amber-800">
                      Dupla alçada exigida (1ª:{" "}
                      {detail.solicitation.firstApproverId ? "OK" : "Pendente"} | 2ª:{" "}
                      {detail.solicitation.secondApproverId ? "OK" : "Pendente"})
                    </p>
                  )}
                </div>
              </div>

              {/* Controls: Assignee & Status transitions */}
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#12382F]">Responsável:</span>
                    <select
                      value={detail.solicitation.assignedAdminId || ""}
                      onChange={(e) =>
                        patchSolicitation({
                          action: "ASSIGN",
                          assignedAdminId: e.target.value || null,
                        })
                      }
                      className="border border-[#12382F]/22 px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Não atribuído</option>
                      {admins.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.fullName} ({a.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => patchSolicitation({ action: "RUN_RISK" })}
                    className="border border-[#12382F]/25 px-3 py-1.5 text-xs font-medium text-[#12382F]"
                  >
                    Reavaliar risco/antifraude
                  </button>
                </div>

                <div>
                  <span className="block font-semibold text-[#12382F] mb-1.5">
                    Mover etapa no pipeline:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.solicitation.allowedNextStatuses
                      .filter((st) => st !== "PAID" && st !== "SETTLED" && st !== "APPROVED")
                      .map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            patchSolicitation({ action: "CHANGE_STATUS", status: st })
                          }
                          className="border border-[#12382F]/22 bg-[#F4F1EA] px-3 py-1.5 text-[11px] font-medium text-[#171B1D] hover:border-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                        >
                          → {STATUS_LABELS[st as SolicitationStatus] || st}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* Risk Alerts */}
              {detail.riskAlerts.length > 0 && (
                <div className="border border-amber-700/30 bg-amber-50/60 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4" />
                    Alertas de risco e antifraude ({detail.riskAlerts.length})
                  </div>
                  {detail.riskAlerts.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-700/15 pt-2"
                    >
                      <div>
                        <span className="font-semibold">
                          [{a.severity}] {a.alertType}:
                        </span>{" "}
                        {a.description}
                      </div>
                      {a.status === "OPEN" ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleResolveAlert(a.id, "RESOLVED")}
                            className="border border-[#12382F] px-2 py-0.5 text-[11px] font-medium text-[#12382F]"
                          >
                            Resolver
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveAlert(a.id, "DISMISSED")}
                            className="border border-[#55615D]/40 px-2 py-0.5 text-[11px]"
                          >
                            Descartar
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#12382F]">
                          {a.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Receivables validation */}
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4 space-y-2 text-xs">
                <h3 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                  Validação de recebíveis ({detail.receivables.length})
                </h3>
                {detail.receivables.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-[#12382F]/10 pt-2"
                  >
                    <div>
                      <p className="font-semibold">{r.description}</p>
                      <p className="text-[#55615D]">
                        {formatBRL(r.nominalCents)} · Venc. {formatDateBR(r.dueDate)} ·{" "}
                        {r.invoiceNumber ? `NF ${r.invoiceNumber}` : "Sem NF"} · Status:{" "}
                        {r.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patchSolicitation({
                          action: "VALIDATE_RECEIVABLE",
                          receivableId: r.id,
                          payerConfirmed: !r.payerConfirmed,
                        })
                      }
                      className={`px-3 py-1 text-[11px] font-semibold ${
                        r.payerConfirmed
                          ? "bg-[#12382F] text-[#FFFFFF]"
                          : "border border-[#12382F] text-[#12382F]"
                      }`}
                    >
                      {r.payerConfirmed ? "✓ Pagador confirmado" : "Confirmar recebível"}
                    </button>
                  </div>
                ))}
              </div>

              {/* Documents validation */}
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4 space-y-2 text-xs">
                <h3 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                  Documentos anexados ({detail.documents.length})
                </h3>
                {detail.documents.length === 0 ? (
                  <p className="text-[#55615D]">Nenhum documento enviado.</p>
                ) : (
                  detail.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-[#12382F]/10 pt-2"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-[#12382F]" />
                        <a
                          href={`/api/documents/${doc.id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#12382F] underline"
                        >
                          {doc.originalFilename}
                        </a>
                        <span className="text-[#55615D]">
                          ({DOC_TYPE_LABELS[doc.docType] || doc.docType}) ·{" "}
                          <strong>{doc.validationStatus}</strong>
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            patchSolicitation({
                              action: "VALIDATE_DOCUMENT",
                              documentId: doc.id,
                              validationStatus: "VALID",
                            })
                          }
                          className="border border-[#12382F] px-2 py-0.5 text-[11px] text-[#12382F]"
                        >
                          Validar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchSolicitation({
                              action: "VALIDATE_DOCUMENT",
                              documentId: doc.id,
                              validationStatus: "INVALID",
                              validationNotes: "Documento ilegível ou divergente.",
                            })
                          }
                          className="border border-red-700/40 px-2 py-0.5 text-[11px] text-red-800"
                        >
                          Rejeitar
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Approval & Definitive Offer Generation */}
              <div className="border border-[#12382F]/25 bg-[#FFFFFF] p-4 space-y-4 text-xs">
                <h3 className="flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                  <ShieldCheck className="h-4 w-4 text-[#C4A875]" />
                  Aprovação de crédito & Oferta definitiva
                </h3>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] text-[#55615D]">
                      Parceiro financeiro (FIDC/Securit.)
                    </label>
                    <select
                      value={selectedPartnerId}
                      onChange={(e) => setSelectedPartnerId(e.target.value)}
                      className="mt-1 w-full border border-[#12382F]/22 px-2.5 py-2 text-xs"
                    >
                      {detail.partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.partnerType})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#55615D]">
                      Previsão desembolso
                    </label>
                    <input
                      type="date"
                      value={disbDate}
                      onChange={(e) => setDisbDate(e.target.value)}
                      className="mt-1 w-full border border-[#12382F]/22 px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#55615D]">
                      Validade oferta (horas)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={offerHours}
                      onChange={(e) => setOfferHours(Number(e.target.value))}
                      className="mt-1 w-full border border-[#12382F]/22 px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.solicitation.status !== "APPROVED" &&
                    detail.solicitation.status !== "OFFER_AVAILABLE" &&
                    detail.solicitation.status !== "AWAITING_PAYMENT" &&
                    detail.solicitation.status !== "PAID" &&
                    detail.solicitation.status !== "SETTLED" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          patchSolicitation({
                            action: "APPROVE",
                            financialPartnerId: selectedPartnerId || undefined,
                          })
                        }
                        className="inline-flex items-center gap-1.5 bg-[#12382F] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                      >
                        <Check className="h-3.5 w-3.5 text-[#C4A875]" />
                        {detail.solicitation.requiresDualApproval &&
                        detail.solicitation.firstApproverId
                          ? "Confirmar 2ª alçada e aprovar"
                          : "Aprovar operação"}
                      </button>
                    )}

                  {(detail.solicitation.status === "APPROVED" ||
                    detail.solicitation.status === "OFFER_AVAILABLE") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublishOffer}
                      className="inline-flex items-center gap-1.5 bg-[#C4A875] px-4 py-2 text-xs font-semibold text-[#0B241E]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Gerar e disponibilizar oferta definitiva
                    </button>
                  )}
                </div>

                {detail.offers.length > 0 && (
                  <div className="border-t border-[#12382F]/10 pt-2 space-y-1">
                    {detail.offers.map((o) => (
                      <p key={o.id} className="text-[11px] text-[#55615D]">
                        Oferta v{o.versionNumber} ({o.partnerName}): líquido{" "}
                        <strong className="text-[#12382F]">
                          {formatBRL(o.netCents)}
                        </strong>{" "}
                        · Status: <strong>{o.status}</strong>
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Internal Notes & Document Request */}
              <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4 space-y-3 text-xs">
                <h3 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                  Observações internas e solicitação de documentos
                </h3>
                <div className="flex gap-2">
                  <select
                    value={noteType}
                    onChange={(e) =>
                      setNoteType(
                        e.target.value as "INTERNAL" | "DOC_REQUEST" | "RISK_REVIEW"
                      )
                    }
                    className="border border-[#12382F]/22 px-2 py-1.5 text-xs"
                  >
                    <option value="INTERNAL">Observação interna</option>
                    <option value="DOC_REQUEST">Solicitar documento ao médico</option>
                    <option value="RISK_REVIEW">Parecer de risco</option>
                  </select>
                  <input
                    type="text"
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Escreva uma nota ou documento pendente..."
                    className="flex-1 border border-[#12382F]/22 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy || noteBody.trim().length < 2}
                    onClick={async () => {
                      await patchSolicitation({
                        action: "ADD_NOTE",
                        noteType,
                        body: noteBody,
                      });
                      setNoteBody("");
                    }}
                    className="bg-[#12382F] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF]"
                  >
                    Registrar
                  </button>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {detail.notes.map((n) => (
                    <div
                      key={n.id}
                      className="border-l-2 border-[#C4A875] bg-[#F4F1EA]/60 px-3 py-2"
                    >
                      <p className="text-[11px] font-semibold text-[#12382F]">
                        [{n.noteType}] {n.authorName || "Sistema"} ·{" "}
                        {new Date(n.createdAt).toLocaleString("pt-BR")}
                      </p>
                      <p className="mt-0.5 text-[#171B1D]">{n.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
