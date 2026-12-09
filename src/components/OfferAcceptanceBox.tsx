"use client";

import React, { useState } from "react";
import { CheckCircle2, FileSignature, Loader2, Shield } from "lucide-react";
import {
  formatBRL,
  formatCNPJInput,
  formatCPFInput,
  formatDateBR,
} from "@/lib/validators";

export interface ActiveOfferData {
  id: string;
  status?: string;
  partnerName: string;
  partnerLegalName: string;
  partnerCnpj: string;
  nominalCents: number;
  discountCents: number;
  iofCents: number;
  otherFeesCents: number;
  netCents: number;
  monthlyRateBps: number;
  expectedDisbursementDate: string;
  expiresAt: string;
  responsibilitiesSummary: string;
  contractTextSnapshot: string;
}

export function OfferAcceptanceBox({
  offer,
  personType,
  onAccepted,
}: {
  offer: ActiveOfferData;
  personType: string;
  onAccepted: () => void;
}) {
  const [bankName, setBankName] = useState("");
  const [branch, setBranch] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountType, setAccountType] = useState<"CHECKING" | "SAVINGS" | "PAYMENT">("CHECKING");
  const [pixKey, setPixKey] = useState("");
  const [holderName, setHolderName] = useState("");
  const [holderDocument, setHolderDocument] = useState("");
  const [signaturePhrase, setSignaturePhrase] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [confirmOwnership, setConfirmOwnership] = useState(false);
  const [showFullContract, setShowFullContract] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signedContract, setSignedContract] = useState<{
    contractNumber: string;
    signatureHash: string;
    documentSha256: string;
  } | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/offers/${offer.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankName,
          branch,
          accountNumber,
          accountType,
          pixKey: pixKey || null,
          holderName,
          holderDocument,
          signaturePhrase,
          acceptedContractTerms: acceptedTerms,
          confirmOwnershipMatch: confirmOwnership,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível formalizar o aceite.");
        return;
      }
      setSignedContract({
        contractNumber: data.contract.contractNumber,
        signatureHash: data.contract.signatureHash,
        documentSha256: data.contract.documentSha256,
      });
      onAccepted();
    } catch {
      setError("Erro de rede ao assinar oferta.");
    } finally {
      setLoading(false);
    }
  }

  if (signedContract) {
    return (
      <div className="border border-[#12382F] bg-[#FFFFFF] p-6">
        <div className="flex items-center gap-2 text-[#12382F]">
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-[0.14em]">
            Assinatura eletrônica concluída
          </span>
        </div>
        <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#12382F]">
          Contrato {signedContract.contractNumber} formalizado
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[#55615D]">
          Sua operação seguiu para a fila de pagamento do parceiro financeiro{" "}
          <strong>{offer.partnerLegalName}</strong>. O desembolso será
          confirmado diretamente em sua conta bancária titular.
        </p>
        <div className="mt-4 border-t border-[#12382F]/12 pt-3 text-[11px] text-[#55615D] break-all space-y-1">
          <p>
            <strong>SHA-256 do documento:</strong> {signedContract.documentSha256}
          </p>
          <p>
            <strong>Evidência de assinatura:</strong> {signedContract.signatureHash}
          </p>
        </div>
      </div>
    );
  }

  const rateFormatted = (offer.monthlyRateBps / 100).toFixed(2).replace(".", ",");

  return (
    <div className="border-2 border-[#12382F] bg-[#FFFFFF] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
          <FileSignature className="h-3.5 w-3.5" />
          Oferta definitiva disponível
        </span>
        <span className="text-xs text-[#55615D]">
          Válida até{" "}
          <strong className="text-[#171B1D]">
            {new Date(offer.expiresAt).toLocaleString("pt-BR")}
          </strong>
        </span>
      </div>

      <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#12382F] sm:text-3xl">
        Condições definitivas para sua antecipação
      </h3>

      <div className="mt-5 grid gap-4 border-y border-[#12382F]/14 py-4 text-xs sm:grid-cols-2">
        <div className="space-y-2">
          <div>
            <span className="block text-[11px] text-[#55615D]">
              Instituição / Adquirente responsável
            </span>
            <strong className="text-sm text-[#171B1D]">
              {offer.partnerLegalName}
            </strong>
            <span className="block text-[11px] text-[#55615D]">
              CNPJ {formatCNPJInput(offer.partnerCnpj)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[#55615D]">
              Data prevista de desembolso
            </span>
            <strong className="text-sm text-[#171B1D]">
              {formatDateBR(offer.expectedDisbursementDate)}
            </strong>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-[#12382F]/10 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <div className="flex justify-between">
            <span className="text-[#55615D]">Valor nominal dos recebíveis</span>
            <span className="font-medium tabular-nums">
              {formatBRL(offer.nominalCents)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#55615D]">
              Deságio definitivo ({rateFormatted}% a.m.)
            </span>
            <span className="tabular-nums">− {formatBRL(offer.discountCents)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#55615D]">Tributos (IOF) e demais custos</span>
            <span className="tabular-nums">
              − {formatBRL(offer.iofCents + offer.otherFeesCents)}
            </span>
          </div>
          <div className="mt-2 flex justify-between border-t border-[#12382F]/12 pt-2">
            <span className="font-semibold text-[#12382F]">Valor líquido</span>
            <span className="font-editorial text-2xl font-semibold tabular-nums text-[#12382F]">
              {formatBRL(offer.netCents)}
            </span>
          </div>
        </div>
      </div>

      {/* Responsibilities & Contract preview */}
      <div className="mt-4 bg-[#F4F1EA] p-4 text-xs text-[#171B1D]">
        <p className="font-semibold text-[#12382F]">
          Responsabilidades das partes
        </p>
        <pre className="mt-2 whitespace-pre-wrap font-sans leading-relaxed text-[#55615D]">
          {offer.responsibilitiesSummary}
        </pre>
        <button
          type="button"
          onClick={() => setShowFullContract((v) => !v)}
          className="mt-3 text-xs font-semibold text-[#12382F] underline underline-offset-4"
        >
          {showFullContract
            ? "Ocultar instrumento de cessão completo"
            : "Ler instrumento de cessão completo"}
        </button>
        {showFullContract && (
          <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap border border-[#12382F]/15 bg-[#FFFFFF] p-3.5 font-sans text-[11px] leading-relaxed text-[#171B1D]">
            {offer.contractTextSnapshot}
          </pre>
        )}
      </div>

      {/* Bank details & Electronic Signature Form */}
      <form onSubmit={handleAccept} className="mt-5 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#12382F]">
            Dados bancários para recebimento (mesma titularidade{" "}
            {personType === "PJ" ? "CNPJ" : "CPF"})
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                Banco *
              </label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Ex: Itaú, BTG, Bradesco"
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                Tipo de conta *
              </label>
              <select
                value={accountType}
                onChange={(e) =>
                  setAccountType(
                    e.target.value as "CHECKING" | "SAVINGS" | "PAYMENT"
                  )
                }
                className="mt-1 w-full border border-[#12382F]/22 bg-[#FFFFFF] px-3 py-2 text-xs"
              >
                <option value="CHECKING">Conta Corrente</option>
                <option value="PAYMENT">Conta de Pagamento</option>
                <option value="SAVINGS">Poupança</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                Agência *
              </label>
              <input
                type="text"
                required
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="0001"
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                Conta com dígito *
              </label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="12345-6"
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                Nome / Razão social do titular *
              </label>
              <input
                type="text"
                required
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Mesmo titular da operação"
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#55615D]">
                {personType === "PJ" ? "CNPJ titular da conta *" : "CPF titular da conta *"}
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                value={holderDocument}
                onChange={(e) =>
                  setHolderDocument(
                    personType === "PJ"
                      ? formatCNPJInput(e.target.value)
                      : formatCPFInput(e.target.value)
                  )
                }
                placeholder={
                  personType === "PJ" ? "00.000.000/0001-00" : "000.000.000-00"
                }
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#55615D]">
                Chave Pix de mesma titularidade (opcional)
              </label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder="CPF, CNPJ, e-mail ou chave aleatória"
                className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#12382F]/12 pt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#12382F]">
              Assinatura eletrônica — Digite seu nome completo *
            </label>
            <input
              type="text"
              required
              value={signaturePhrase}
              onChange={(e) => setSignaturePhrase(e.target.value)}
              placeholder="Digite seu nome completo para formalizar a assinatura"
              className="mt-1 w-full border border-[#12382F]/25 px-3.5 py-2.5 text-sm font-medium text-[#12382F]"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2 text-xs text-[#171B1D]">
            <input
              type="checkbox"
              checked={confirmOwnership}
              onChange={(e) => setConfirmOwnership(e.target.checked)}
              className="mt-0.5 accent-[#12382F]"
            />
            <span>
              Confirmo que a conta bancária informada pertence à minha
              titularidade ({personType}) e autorizo verificação cadastral.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2 text-xs text-[#171B1D]">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 accent-[#12382F]"
            />
            <span>
              Li e aceito integralmente as condições definitivas e assino
              eletronicamente o Instrumento de Cessão de Recebíveis Médicos.
            </span>
          </label>
        </div>

        {error && (
          <p className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 bg-[#12382F] px-6 py-4 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B241E] disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Formalizando assinatura...
            </>
          ) : (
            <>
              <Shield className="h-4 w-4 text-[#C4A875]" />
              Aceitar e receber
            </>
          )}
        </button>
      </form>
    </div>
  );
}
