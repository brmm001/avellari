"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import {
  OfferAcceptanceBox,
  type ActiveOfferData,
} from "@/components/OfferAcceptanceBox";
import {
  DOC_TYPE_LABELS,
  formatBRL,
  formatDateBR,
} from "@/lib/validators";

interface TrackingPayload {
  solicitation: {
    id: string;
    protocol: string;
    status: string;
    statusLabel: string;
    payerName: string;
    personType: string;
    requestedAmountCents: number;
    estimatedDiscountCents: number;
    estimatedCostsCents: number;
    estimatedNetCents: number;
    expectedPaymentDate: string;
    submittedAt: string | null;
  };
  receivables: Array<{
    id: string;
    description: string;
    invoiceNumber: string | null;
    dueDate: string;
    nominalCents: number;
    status: string;
    payerConfirmed: boolean;
  }>;
  documents: Array<{
    id: string;
    docType: string;
    originalFilename: string;
    validationStatus: string;
    validationNotes: string | null;
  }>;
  activeOffer: ActiveOfferData | null;
  contracts: Array<{
    id: string;
    contractNumber: string;
    status: string;
    signedAt: string | null;
    documentSha256: string;
    bankSnapshotMasked: string;
  }>;
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token");
  const protocolParam = searchParams.get("protocol");

  const [data, setData] = useState<TrackingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Request secure link form state
  const [reqProtocol, setReqProtocol] = useState(protocolParam || "");
  const [reqIdentifier, setReqIdentifier] = useState("");
  const [reqLoading, setReqLoading] = useState(false);
  const [reqResult, setReqResult] = useState<{
    message: string;
    devHint?: { note: string; trackingPath: string };
  } | null>(null);

  // Complementary document upload state
  const [docType, setDocType] = useState("INVOICE");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const loadTracking = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const qs = new URLSearchParams();
      if (tokenParam) qs.set("token", tokenParam);
      if (protocolParam) qs.set("protocol", protocolParam);
      const res = await fetch(`/api/tracking?${qs.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setData(null);
        if (tokenParam) {
          setAuthError(err.error || "Link inválido ou expirado.");
        }
        return;
      }
      const json = await res.json();
      setData(json);
    } catch {
      setAuthError("Erro ao carregar acompanhamento.");
    } finally {
      setLoading(false);
    }
  }, [tokenParam, protocolParam]);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  async function handleRequestLink(e: React.FormEvent) {
    e.preventDefault();
    setReqLoading(true);
    setReqResult(null);
    try {
      const res = await fetch("/api/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          protocol: reqProtocol,
          identifier: reqIdentifier,
        }),
      });
      const json = await res.json();
      setReqResult({
        message: json.message || json.error,
        devHint: json.devHint,
      });
    } finally {
      setReqLoading(false);
    }
  }

  async function handleComplementaryUpload(files: FileList | null) {
    if (!files || !files[0] || !data) return;
    setUploading(true);
    setUploadMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", files[0]);
      fd.append("docType", docType);
      fd.append("solicitationId", data.solicitation.id);
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setUploadMsg(json.error || "Erro ao enviar arquivo.");
      } else {
        setUploadMsg("Documento anexado com segurança.");
        await loadTracking();
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      {loading ? (
        <div className="flex items-center gap-2 py-16 text-sm text-[#55615D]">
          <Loader2 className="h-4 w-4 animate-spin text-[#12382F]" />
          Verificando acesso seguro...
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#12382F]/14 pb-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
                Acompanhamento autenticado · {data.solicitation.protocol}
              </p>
              <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                {data.solicitation.statusLabel}
              </h1>
            </div>
            <Link
              href="/medico"
              className="border border-[#12382F]/25 px-4 py-2 text-xs font-semibold text-[#12382F] hover:border-[#12382F]"
            >
              Abrir Painel do Médico
            </Link>
          </div>

          {/* Active Definitive Offer (if available) */}
          {data.activeOffer &&
            data.activeOffer.status === "ACTIVE" &&
            (data.solicitation.status === "OFFER_AVAILABLE" ||
              data.solicitation.status === "AWAITING_SIGNATURE") && (
              <OfferAcceptanceBox
                offer={data.activeOffer}
                personType={data.solicitation.personType}
                onAccepted={loadTracking}
              />
            )}

          {/* Summary Grid */}
          <div className="grid gap-4 border border-[#12382F]/14 bg-[#FFFFFF] p-6 sm:grid-cols-4">
            <div>
              <span className="text-[11px] text-[#55615D]">Pagador</span>
              <p className="mt-1 text-sm font-semibold text-[#171B1D]">
                {data.solicitation.payerName}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-[#55615D]">Valor solicitado</span>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {formatBRL(data.solicitation.requestedAmountCents)}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-[#55615D]">Líquido estimado</span>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[#12382F]">
                {formatBRL(data.solicitation.estimatedNetCents)}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-[#55615D]">Vencimento</span>
              <p className="mt-1 text-sm font-medium tabular-nums">
                {formatDateBR(data.solicitation.expectedPaymentDate)}
              </p>
            </div>
          </div>

          {/* Receivables */}
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Recebíveis vinculados ({data.receivables.length})
            </h2>
            <div className="mt-3 divide-y divide-[#12382F]/10 text-xs">
              {data.receivables.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#171B1D]">{r.description}</p>
                    <p className="text-[#55615D]">
                      Vencimento: {formatDateBR(r.dueDate)}
                      {r.invoiceNumber ? ` · NF/Ref ${r.invoiceNumber}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums text-[#12382F]">
                      {formatBRL(r.nominalCents)}
                    </p>
                    <p className="text-[11px] text-[#55615D]">
                      {r.payerConfirmed
                        ? "Confirmado pelo pagador"
                        : "Em validação"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Documents + Complementary Upload */}
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Documentos ({data.documents.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="border border-[#12382F]/20 px-2.5 py-1.5 text-xs"
                >
                  <option value="INVOICE">Nota fiscal</option>
                  <option value="PAY_STATEMENT">Demonstrativo</option>
                  <option value="SHIFT_SCHEDULE">Escala de plantões</option>
                  <option value="COMPLETION_PROOF">Comprovante</option>
                  <option value="SERVICE_CONTRACT">Contrato</option>
                </select>
                <label className="inline-flex cursor-pointer items-center gap-1.5 bg-[#12382F] px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF]">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Enviar documento
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.xml"
                    onChange={(e) => handleComplementaryUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            {uploadMsg && (
              <p className="mt-2 text-xs font-medium text-[#12382F]">{uploadMsg}</p>
            )}

            {data.documents.length === 0 ? (
              <p className="mt-3 text-xs text-[#55615D]">
                Nenhum documento anexado ainda. Envie sua nota fiscal, escala ou
                demonstrativo para agilizar a validação.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#12382F]/10 text-xs">
                {data.documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <FileText className="h-3.5 w-3.5 text-[#12382F]" />
                      {doc.originalFilename} (
                      {DOC_TYPE_LABELS[doc.docType] || doc.docType})
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[#55615D]">
                        {doc.validationStatus}
                      </span>
                      <a
                        href={`/api/documents/${doc.id}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#12382F] underline"
                      >
                        Visualizar
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Contracts */}
          {data.contracts.length > 0 && (
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
                Instrumentos formalizados
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                {data.contracts.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 border border-[#12382F]/12 bg-[#F4F1EA]/50 p-3.5"
                  >
                    <div>
                      <p className="font-semibold text-[#12382F]">
                        {c.contractNumber} · {c.status}
                      </p>
                      <p className="text-[#55615D]">
                        Conta destino: {c.bankSnapshotMasked}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#55615D]">
                      {c.signedAt
                        ? `Assinado em ${new Date(c.signedAt).toLocaleString("pt-BR")}`
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto max-w-lg border border-[#12382F]/16 bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#12382F]">
            <Lock className="h-4 w-4 text-[#C4A875]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
              Acesso protegido
            </span>
          </div>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F]">
            Acompanhar minha solicitação
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#55615D]">
            Por segurança, não exibimos dados financeiros em links públicos.
            Informe seu protocolo e e-mail ou CPF para receber um link seguro
            com validade temporária.
          </p>

          {authError && (
            <p className="mt-4 border-l-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
              {authError}
            </p>
          )}

          <form onSubmit={handleRequestLink} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#171B1D]">
                Número do protocolo
              </label>
              <input
                type="text"
                required
                value={reqProtocol}
                onChange={(e) => setReqProtocol(e.target.value.toUpperCase())}
                placeholder="AVL-20261209-XXXXXX"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-sm uppercase tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171B1D]">
                E-mail ou CPF cadastrado
              </label>
              <input
                type="text"
                required
                value={reqIdentifier}
                onChange={(e) => setReqIdentifier(e.target.value)}
                placeholder="seu.email@exemplo.com ou 000.000.000-00"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={reqLoading}
              className="flex w-full items-center justify-center gap-2 bg-[#12382F] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-50"
            >
              {reqLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#C4A875]" />
              )}
              Receber link seguro de acompanhamento
            </button>
          </form>

          {reqResult && (
            <div className="mt-4 border-l-2 border-[#12382F] bg-[#F4F1EA] p-3.5 text-xs text-[#171B1D]">
              <p>{reqResult.message}</p>
              {reqResult.devHint && (
                <div className="mt-2 border-t border-[#12382F]/15 pt-2">
                  <p className="text-[11px] text-[#55615D]">
                    {reqResult.devHint.note}
                  </p>
                  <Link
                    href={reqResult.devHint.trackingPath}
                    className="mt-1 inline-block font-semibold text-[#12382F] underline"
                  >
                    Abrir acompanhamento seguro →
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-[#12382F]/12 pt-4 text-center text-xs text-[#55615D]">
            Já definiu sua senha?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#12382F] underline"
            >
              Entrar na conta
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}

export default function AcompanharPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-[#55615D]">
            Carregando...
          </div>
        }
      >
        <TrackingContent />
      </Suspense>
      <Footer />
    </div>
  );
}
