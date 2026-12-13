"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  addDaysISO,
  DOC_TYPE_LABELS,
  formatBRL,
  formatCNPJInput,
  formatCPFInput,
  formatDateBR,
  formatPhoneInput,
  isValidCNPJ,
  isValidCPF,
  onlyDigits,
  parseNaturalBRLToCents,
  STATUS_LABELS,
  UF_LIST,
  type SolicitationStatus,
} from "@/lib/validators";
import { emitPublicAttributionEvent } from "@/lib/attribution";
import { trackGoogleAdsApplication } from "@/lib/google-ads";

interface SimulationResult {
  simulationId: string | null;
  expectedPaymentDate: string;
  termDays: number;
  nominalCents: number;
  discountCents: number;
  iofCents: number;
  otherCostsCents: number;
  totalCostCents: number;
  netCents: number;
  monthlyRateBps: number;
  pricingRuleVersionId: string;
  pricingRuleVersionNumber: number;
  appliedCouponCode: string | null;
  disclaimer: string;
}

interface UploadedDoc {
  id: string;
  docType: string;
  originalFilename: string;
  sizeBytes: number;
  extractedSuggestions?: {
    source: string;
    suggestedAmountCents?: number;
    suggestedInvoiceNumber?: string;
    suggestedPayerCnpj?: string;
    suggestedDueDate?: string;
    note: string;
  };
}

interface ReceivableDraft {
  id: string;
  description: string;
  invoiceNumber: string;
  dueDate: string;
  amountDisplay: string;
  nominalCents: number;
}

interface SubmissionConfirmation {
  solicitationId: string;
  protocol: string;
  status: string;
  requestedAmountCents: number;
  estimatedNetCents: number;
  estimatedCostsCents: number;
  expectedPaymentDate: string;
  payerName: string;
  documentsCount: number;
  docsPending: boolean;
  trackingPath: string;
  nextSteps: string[];
}

const PRESET_DAYS = [15, 30, 45, 60, 90] as const;
const PRESET_AMOUNTS = [
  { label: "R$ 1.200", cents: 120_000 },
  { label: "R$ 2.500", cents: 250_000 },
  { label: "R$ 5.000", cents: 500_000 },
  { label: "R$ 10.000", cents: 1_000_000 },
] as const;

function formatAmountDisplay(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function AnticipationFlow({
  initialAmountCents = 500_000,
  initialDays = 30,
  initialResumeToken = null,
}: {
  initialAmountCents?: number;
  initialDays?: number;
  initialResumeToken?: string | null;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 — Simulator state
  const [amountCents, setAmountCents] = useState<number>(initialAmountCents);
  const [amountInput, setAmountInput] = useState<string>(
    (initialAmountCents / 100).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
  const [dateMode, setDateMode] = useState<"preset" | "exact">("preset");
  const [termDays, setTermDays] = useState<number>(initialDays);
  const [exactDate, setExactDate] = useState<string>(addDaysISO(initialDays));
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [simLoading, setSimLoading] = useState<boolean>(false);
  const [simError, setSimError] = useState<string | null>(null);

  // Marketing UTM & coupon context (no PII)
  const [utm, setUtm] = useState<{
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    referralCode?: string;
    couponCode?: string;
  }>({});

  // Step 2 — Identification & Payer
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [crmNumber, setCrmNumber] = useState("");
  const [crmUf, setCrmUf] = useState<(typeof UF_LIST)[number]>("SP");
  const [payerSearch, setPayerSearch] = useState("");
  const [payerCnpjInput, setPayerCnpjInput] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftProtocol, setDraftProtocol] = useState<string | null>(null);

  // Step 3 — Proof, Receivables & Submission
  const [personType, setPersonType] = useState<"PF" | "PJ">("PF");
  const [pjCnpj, setPjCnpj] = useState("");
  const [pjLegalName, setPjLegalName] = useState("");
  const [servicesConfirmed, setServicesConfirmed] = useState(false);
  const [receivableItems, setReceivableItems] = useState<ReceivableDraft[]>([]);
  const [selectedDocType, setSelectedDocType] = useState("INVOICE");
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [indicativeInterest, setIndicativeInterest] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  // General form state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<SubmissionConfirmation | null>(null);

  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef(step);
  const formErrorRef = useRef<HTMLParagraphElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const simAbortRef = useRef<AbortController | null>(null);
  const [interacted, setInteracted] = useState(false);
  const identificationStarted = useRef(false);
  const simCompletedFiredRef = useRef(false);

  // The simulator and forms replace one another in place. Bring the new step
  // into view without opening the mobile keyboard before the visitor is ready.
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    const heading = stepHeadingRef.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  useEffect(() => {
    if (!formError) return;
    const feedback = formErrorRef.current;
    feedback?.focus({ preventScroll: true });
    feedback?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [step, formError]);

  // Capture URL query UTMs / coupon / resume token once on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextUtm = {
      utmSource: params.get("utm_source") || undefined,
      utmMedium: params.get("utm_medium") || undefined,
      utmCampaign: params.get("utm_campaign") || undefined,
      referralCode: params.get("ref") || undefined,
      couponCode: params.get("cupom") || undefined,
    };
    if (Object.values(nextUtm).some(Boolean)) {
      setUtm(nextUtm);
    }

    const resumeToken = initialResumeToken || params.get("retomar");
    if (resumeToken) {
      fetch(`/api/solicitations/resume?token=${encodeURIComponent(resumeToken)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.solicitation) return;
          const s = data.solicitation;
          setDraftId(s.id);
          setDraftProtocol(s.protocol);
          setAmountCents(s.requestedAmountCents);
          setAmountInput(
            (s.requestedAmountCents / 100).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          );
          setExactDate(s.expectedPaymentDate);
          setFullName(data.doctor.fullName || "");
          setEmail(data.doctor.email || "");
          setWhatsapp(formatPhoneInput(data.doctor.whatsapp || ""));
          setCrmNumber(data.doctor.crmNumber || "");
          if (UF_LIST.includes(data.doctor.crmUf)) {
            setCrmUf(data.doctor.crmUf);
          }
          setPayerSearch(s.payerNameInput || "");
          setPersonType(s.personType === "PJ" ? "PJ" : "PF");
          if (s.pjCnpj) setPjCnpj(formatCNPJInput(s.pjCnpj));
          setReceivableItems([
            {
              id: "rec-1",
              description: `Plantões médicos — ${s.payerNameInput}`,
              invoiceNumber: "",
              dueDate: s.expectedPaymentDate,
              nominalCents: s.requestedAmountCents,
              amountDisplay: (s.requestedAmountCents / 100).toLocaleString(
                "pt-BR",
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
              ),
            },
          ]);
          if (Array.isArray(data.documents)) {
            setUploadedDocs(data.documents);
          }
          setStep(3);
        })
        .catch(() => undefined);
    }
  }, [initialResumeToken]);

  // Listen for "Simular antecipação" scroll+focus event from footer/CTA
  useEffect(() => {
    const handler = () => {
      setStep(1);
      setTimeout(() => amountInputRef.current?.focus(), 200);
    };
    window.addEventListener("avellari:focus-simulator", handler);
    return () => window.removeEventListener("avellari:focus-simulator", handler);
  }, []);

  // Backend-driven live simulation with AbortController (zero hardcoded rates in frontend!)
  const runSimulation = useCallback(
    async (
      cents: number,
      mode: "preset" | "exact",
      days: number,
      dateIso: string,
      payerId?: string | null,
      persist = false
    ) => {
      if (cents < 50_000) {
        setSimLoading(false);
        setSimError(
          cents === 0
            ? "Informe quanto você tem para receber."
            : "Valor mínimo para simulação é R$ 500,00."
        );
        return;
      }
      if (mode === "exact" && !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        setSimLoading(false);
        setSimError("Selecione uma data prevista válida.");
        return;
      }

      simAbortRef.current?.abort();
      const controller = new AbortController();
      simAbortRef.current = controller;

      setSimLoading(true);
      setSimError(null);
      try {
        const res = await fetch("/api/simulations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            amountCents: cents,
            ...(mode === "exact"
              ? { expectedPaymentDate: dateIso }
              : { termDays: days }),
            payerCompanyId: payerId ?? null,
            couponCode: utm.couponCode ?? null,
            utmSource: utm.utmSource ?? null,
            utmMedium: utm.utmMedium ?? null,
            utmCampaign: utm.utmCampaign ?? null,
            referralCode: utm.referralCode ?? null,
            persist,
            sessionKey: (() => { try { return window.sessionStorage.getItem("av_attr_sid"); } catch { return null; } })(),
          }),
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setSimError(data.error || "Não foi possível simular com estes valores.");
        } else {
          setSimulation(data);
          if (persist && !simCompletedFiredRef.current) {
            simCompletedFiredRef.current = true;
            emitPublicAttributionEvent("simulation_completed");
          }
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setSimError("Conexão instável. Tente simular novamente.");
      } finally {
        if (!controller.signal.aborted) {
          setSimLoading(false);
        }
      }
    },
    [utm]
  );

  useEffect(() => {
    // Keep the quote (including its ID) when moving to identification.
    if (step !== 1) return;
    setSimLoading(true);
    const t = setTimeout(() => {
      runSimulation(amountCents, dateMode, termDays, exactDate, null, interacted);
    }, 150);
    return () => {
      clearTimeout(t);
      simAbortRef.current?.abort();
    };
  }, [amountCents, dateMode, termDays, exactDate, runSimulation, step, interacted]);

  function startSimulation() {
    if (!interacted) {
      setInteracted(true);
      emitPublicAttributionEvent("simulation_started");
    }
  }

  function handleAmountChange(raw: string) {
    startSimulation();
    // Allow natural Brazilian typing: "5000", "5.000", "5.000,50", "5000,50"
    const sanitized = raw.replace(/[^\d.,]/g, "");
    setAmountInput(sanitized);
    setAmountCents(parseNaturalBRLToCents(sanitized));
  }

  function handleAmountBlur() {
    if (amountCents > 0) {
      setAmountInput(formatAmountDisplay(amountCents));
    }
  }

  function selectPresetAmount(cents: number) {
    startSimulation();
    setAmountCents(cents);
    setAmountInput(formatAmountDisplay(cents));
  }

  useEffect(() => { setIndicativeInterest(false); }, [simulation?.netCents, simulation?.nominalCents, simulation?.pricingRuleVersionId]);

  function handleStartSolicitation() {
    if (!simulation) {
      setSimError("Aguarde o cálculo da simulação para prosseguir.");
      return;
    }
    startSimulation();
    emitPublicAttributionEvent("anticipation_started");
    setFormError(null);
    setStep(2);
  }

  async function handleStep2Continue(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payerName = payerSearch.trim();
    if (fullName.trim().length < 3) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Informe seu nome completo.");
      return;
    }
    if (!isValidCPF(cpf)) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Verifique o CPF informado — os dígitos não conferem.");
      return;
    }
    if (onlyDigits(whatsapp).length < 10) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Informe um número de WhatsApp com DDD.");
      return;
    }
    if (!email.includes("@")) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Informe um e-mail válido.");
      return;
    }
    if (crmNumber.trim().length < 3) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Informe o número do seu CRM.");
      return;
    }
    if (payerName.length < 2) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("Informe o hospital ou empresa responsável pelo pagamento.");
      return;
    }
    if (payerCnpjInput && !isValidCNPJ(payerCnpjInput)) {
      emitPublicAttributionEvent("identification_invalid");
      setFormError("CNPJ do pagador inválido. Corrija ou deixe em branco para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/solicitations/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          website: honeypot,
          simulationId: simulation?.simulationId ?? null,
          amountCents: simulation?.nominalCents ?? amountCents,
          expectedPaymentDate:
            simulation?.expectedPaymentDate ?? addDaysISO(termDays),
          termDays: simulation?.termDays ?? termDays,
          fullName: fullName.trim(),
          cpf,
          whatsapp,
          email: email.trim(),
          crmNumber: crmNumber.trim(),
          crmUf,
          payerCompanyId: null,
          payerNameInput: payerName,
          payerCnpjInput: payerCnpjInput || null,
          couponCode: utm.couponCode ?? null,
          utmSource: utm.utmSource ?? null,
          utmMedium: utm.utmMedium ?? null,
          utmCampaign: utm.utmCampaign ?? null,
          referralCode: utm.referralCode ?? null,
          existingDraftId: draftId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        emitPublicAttributionEvent("draft_save_failed");
        setFormError(data.error || "Não foi possível salvar seus dados.");
        return;
      }

      setDraftId(data.solicitationId);
      setDraftProtocol(data.protocol);
      if (data.pricing && simulation) {
        setSimulation({
          ...simulation,
          nominalCents: data.pricing.nominalCents,
          discountCents: data.pricing.discountCents,
          iofCents: data.pricing.iofCents,
          otherCostsCents: data.pricing.otherCostsCents,
          totalCostCents: data.pricing.totalCostCents,
          netCents: data.pricing.netCents,
        });
      }

      // Pre-populate receivables list with simulation item if empty
      if (receivableItems.length === 0) {
        const nom = data.pricing?.nominalCents ?? amountCents;
        setReceivableItems([
          {
            id: "rec-1",
            description: `Plantões médicos — ${data.payerName}`,
            invoiceNumber: "",
            dueDate: simulation?.expectedPaymentDate ?? addDaysISO(termDays),
            nominalCents: nom,
            amountDisplay: (nom / 100).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
          },
        ]);
      }

      emitPublicAttributionEvent("application_step_completed", { stepNumber: 2 });
      emitPublicAttributionEvent("generate_lead");
      setStep(3);
    } catch {
      emitPublicAttributionEvent("draft_save_failed");
      setFormError("Erro de comunicação ao salvar o andamento.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setFormError(null);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("docType", selectedDocType);
        if (draftId) fd.append("solicitationId", draftId);

        const res = await fetch("/api/documents/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || `Falha ao enviar ${file.name}.`);
          continue;
        }
        setUploadedDocs((prev) => [...prev, data.document]);
      }
    } catch {
      setFormError("Erro ao enviar documento. Tente novamente.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function applyDocumentSuggestion(doc: UploadedDoc) {
    const s = doc.extractedSuggestions;
    if (!s) return;
    setReceivableItems((prev) => {
      if (prev.length === 0) return prev;
      const first = { ...prev[0] };
      if (s.suggestedAmountCents) {
        first.nominalCents = s.suggestedAmountCents;
        first.amountDisplay = (s.suggestedAmountCents / 100).toLocaleString(
          "pt-BR",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        );
      }
      if (s.suggestedInvoiceNumber) {
        first.invoiceNumber = s.suggestedInvoiceNumber;
      }
      if (s.suggestedDueDate) {
        first.dueDate = s.suggestedDueDate;
      }
      return [first, ...prev.slice(1)];
    });
  }

  function addReceivableRow() {
    setReceivableItems((prev) => [
      ...prev,
      {
        id: `rec-${Date.now()}`,
        description: `Plantão adicional — ${payerSearch.trim() || "Pagador"}`,
        invoiceNumber: "",
        dueDate: simulation?.expectedPaymentDate ?? addDaysISO(termDays),
        nominalCents: 150_000,
        amountDisplay: "1.500,00",
      },
    ]);
  }

  function updateReceivableRow(
    id: string,
    patch: Partial<ReceivableDraft>
  ) {
    setReceivableItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function removeReceivableRow(id: string) {
    setReceivableItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((i) => i.id !== id)
    );
  }

  const totalReceivablesCents = receivableItems.reduce(
    (sum, r) => sum + r.nominalCents,
    0
  );

  // Sync simulation when doctor edits/adds multiple receivables in Step 3
  useEffect(() => {
    if (step !== 3 || totalReceivablesCents < 50_000) return;
    const latestDue = receivableItems
      .map((r) => r.dueDate)
      .sort()
      .slice(-1)[0];
    if (!latestDue) return;
    const t = setTimeout(() => {
      runSimulation(
        totalReceivablesCents,
        "exact",
        termDays,
        latestDue,
        null,
        false
      );
    }, 300);
    return () => clearTimeout(t);
  }, [step, totalReceivablesCents, receivableItems, termDays, runSimulation]);

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (personType === "PJ" && !isValidCNPJ(pjCnpj)) {
      emitPublicAttributionEvent("submission_invalid");
      setFormError("Informe um CNPJ válido para recebimento como Pessoa Jurídica.");
      return;
    }
    if (!servicesConfirmed) {
      emitPublicAttributionEvent("submission_invalid");
      setFormError(
        "Confirme que os serviços médicos correspondentes já foram realizados."
      );
      return;
    }
    if (!acceptedTerms) {
      emitPublicAttributionEvent("submission_invalid");
      setFormError("Aceite os Termos de Uso e Política de Privacidade para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/solicitations/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          solicitationId: draftId,
          personType,
          pjCnpj: personType === "PJ" ? pjCnpj : null,
          pjLegalName: personType === "PJ" ? pjLegalName || null : null,
          servicesAlreadyPerformed: true,
          acceptedTermsPrivacy: true,
          indicativeQuote: indicativeInterest && simulation && !simLoading ? {
            nominalCents: simulation.nominalCents,
            netCents: simulation.netCents,
            monthlyRateBps: simulation.monthlyRateBps,
            pricingRuleVersionId: simulation.pricingRuleVersionId,
          } : undefined,
          marketingOptIn,
          sendWithoutDocsNow: uploadedDocs.length === 0,
          documentIds: uploadedDocs.map((d) => d.id),
          receivables: receivableItems.map((r) => ({
            description: r.description,
            invoiceNumber: r.invoiceNumber || null,
            dueDate: r.dueDate,
            nominalCents: r.nominalCents,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        emitPublicAttributionEvent("submission_failed");
        setFormError(data.error || "Não foi possível concluir a solicitação.");
        return;
      }

      emitPublicAttributionEvent("application_step_completed", { stepNumber: 3 });
      emitPublicAttributionEvent("application_submitted");
      trackGoogleAdsApplication(data.solicitationId);
      setConfirmation(data);
      setStep(4);
    } catch {
      emitPublicAttributionEvent("submission_failed");
      setFormError("Erro de rede ao enviar sua solicitação.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappSupport =
    process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT || "5511999999999";

  // =========================================================================
  // STEP 4 — CONFIRMATION SCREEN (IN-PLACE)
  // =========================================================================
  if (step === 4 && confirmation) {
    const waText = encodeURIComponent(
      `Olá! Acabei de enviar minha solicitação na Avellari (Protocolo ${confirmation.protocol}).`
    );
    return (
      <div
        data-clarity-mask="true"
        className="border border-[#12382F]/18 bg-[#FFFFFF] p-6 sm:p-8"
      >
        <div className="flex items-center gap-2.5 text-[#12382F]">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#12382F] text-[#C4A875]">
            <Check className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
            Protocolo {confirmation.protocol}
          </span>
        </div>

        <h2 ref={stepHeadingRef} tabIndex={-1} className="scroll-mt-28 font-editorial mt-4 text-3xl font-semibold text-[#12382F] focus:outline-none">
          Sua solicitação foi recebida!
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#55615D]">
          Nossa equipe irá validar seus recebíveis e buscar as condições
          disponíveis para sua antecipação.
        </p>

        <div className="mt-6 border-y border-[#12382F]/12 py-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#55615D]">Protocolo</span>
            <span className="font-semibold tabular-nums text-[#171B1D]">
              {confirmation.protocol}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#55615D]">Valor solicitado</span>
            <span className="font-medium tabular-nums text-[#171B1D]">
              {formatBRL(confirmation.requestedAmountCents)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#55615D]">Valor líquido estimado</span>
            <span className="font-semibold tabular-nums text-[#12382F]">
              {formatBRL(confirmation.estimatedNetCents)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#55615D]">Status atual</span>
            <span className="inline-flex items-center border border-[#C4A875]/60 bg-[#F4F1EA] px-2.5 py-0.5 text-xs font-medium text-[#12382F]">
              {STATUS_LABELS[confirmation.status as SolicitationStatus] ||
                confirmation.status}
            </span>
          </div>
        </div>

        {confirmation.docsPending && (
          <div className="mt-4 border-l-2 border-[#C4A875] bg-[#F4F1EA] px-4 py-3 text-xs text-[#171B1D]">
            <strong className="font-semibold text-[#12382F]">
              Documentação pendente:
            </strong>{" "}
            Você poderá anexar nota fiscal, escala ou comprovante de realização
            diretamente pela página de acompanhamento seguro.
          </div>
        )}

        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#55615D]">
            Próximas etapas
          </p>
          <ol className="mt-2.5 space-y-2 text-xs text-[#171B1D]/85">
            {confirmation.nextSteps.map((st, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="font-semibold text-[#C4A875]">{idx + 1}.</span>
                <span>{st}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={confirmation.trackingPath}
            className="flex flex-1 items-center justify-center gap-2 bg-[#12382F] px-5 py-3.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#0B241E]"
          >
            Acompanhar minha solicitação
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={`https://wa.me/${whatsappSupport}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => emitPublicAttributionEvent("contact_clicked")}
            className="flex items-center justify-center gap-2 border border-[#12382F]/25 px-5 py-3.5 text-sm font-medium text-[#12382F] transition-colors hover:border-[#12382F]"
          >
            <MessageCircle className="h-4 w-4" />
            Falar com a Avellari
          </a>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-[#55615D]">
          <Link href="/medico" className="underline underline-offset-4 hover:text-[#12382F]">
            Ir para o Painel do Médico
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setDraftId(null);
              setUploadedDocs([]);
              setReceivableItems([]);
              setStep(1);
            }}
            className="underline underline-offset-4 hover:text-[#12382F]"
          >
            Nova simulação
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="simulador"
      className="border border-[#12382F]/18 bg-[#FFFFFF] p-5 sm:p-8"
    >
      {/* Progress bar shown once doctor starts Steps 2 or 3 */}
      {step > 1 && (
        <div className="mb-6">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em]">
            <span className="text-[#12382F]">1. Simulação</span>
            <span
              className={step >= 2 ? "text-[#12382F] font-semibold" : "text-[#55615D]/60"}
            >
              2. Identificação
            </span>
            <span
              className={step >= 3 ? "text-[#12382F] font-semibold" : "text-[#55615D]/60"}
            >
              3. Comprovação
            </span>
          </div>
          <div className="mt-2 h-[2px] w-full bg-[#12382F]/12">
            <div
              className="h-full bg-[#12382F] transition-all duration-300"
              style={{ width: step === 2 ? "66%" : "100%" }}
            />
          </div>

          {simulation && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[#12382F]/10 bg-[#F4F1EA]/70 px-3.5 py-2 text-xs">
              <span className="text-[#55615D]">
                Plantões:{" "}
                <strong className="tabular-nums text-[#171B1D]">
                  {formatBRL(simulation.nominalCents)}
                </strong>{" "}
                · {formatDateBR(simulation.expectedPaymentDate)}
              </span>
              <span className="font-semibold tabular-nums text-[#12382F]">
                Líquido est.: {formatBRL(simulation.netCents)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 1 — INSTANT SIMULATOR (ONLY 2 INPUTS, ZERO SIGNUP)             */}
      {/* =================================================================== */}
      {step === 1 && (
        <div>
          <div className="flex items-center justify-between">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="scroll-mt-28 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#45685D] focus:outline-none">
              Simule online
            </h2>
            <span className="text-[11px] text-[#55615D]">Sem cadastro</span>
          </div>

          {/* Input 1: Valor a receber */}
          <div className="mt-4">
            <label
              htmlFor="av-amount"
              className="block text-sm font-medium text-[#171B1D]"
            >
              Valor total dos plantões realizados
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-medium text-[#55615D]">
                R$
              </span>
              <input
                ref={amountInputRef}
                id="av-amount"
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={handleAmountBlur}
                placeholder="5.000,00"
                className="w-full border border-[#12382F]/22 bg-[#FFFFFF] py-3.5 pl-11 pr-4 text-2xl font-semibold tabular-nums text-[#12382F] transition-colors focus:border-[#12382F]"
              />
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {PRESET_AMOUNTS.map((preset) => {
                const active = amountCents === preset.cents;
                return (
                  <button
                    key={preset.cents}
                    type="button"
                    onClick={() => selectPresetAmount(preset.cents)}
                    className={`border py-1.5 text-[11px] font-medium tabular-nums transition-colors ${
                      active
                        ? "border-[#12382F] bg-[#F4F1EA] text-[#12382F]"
                        : "border-[#12382F]/14 bg-[#FFFFFF] text-[#55615D] hover:border-[#12382F] hover:text-[#12382F]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input 2: Quando receberia */}
          <div className="mt-5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#171B1D]">
                Pagamento previsto
              </label>
              <button
                type="button"
                onClick={() => {
                  startSimulation();
                  setDateMode((m) => (m === "preset" ? "exact" : "preset"));
                }}
                className="text-xs font-medium text-[#12382F] underline underline-offset-4"
              >
                {dateMode === "preset" ? "Informar data exata" : "Usar prazos rápidos"}
              </button>
            </div>

            {dateMode === "preset" ? (
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {PRESET_DAYS.map((days) => {
                  const active = termDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        startSimulation();
                        setTermDays(days);
                        setExactDate(addDaysISO(days));
                      }}
                      className={`border py-2.5 text-xs font-medium tabular-nums transition-colors ${
                        active
                          ? "border-[#12382F] bg-[#12382F] text-[#FFFFFF]"
                          : "border-[#12382F]/18 bg-[#FFFFFF] text-[#171B1D] hover:border-[#12382F]"
                      }`}
                    >
                      {days} dias
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2.5">
                <input
                  type="date"
                  value={exactDate}
                  min={addDaysISO(5)}
                  max={addDaysISO(120)}
                  onChange={(e) => { startSimulation(); setExactDate(e.target.value); }}
                  className="w-full border border-[#12382F]/22 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#171B1D]"
                />
              </div>
            )}
          </div>

          {/* Live Backend Calculation Breakdown */}
          <div className="mt-4 sm:mt-6 sm:border-t sm:border-[#12382F]/12 sm:pt-5">
            {simError ? (
              <p className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
                {simError}
              </p>
            ) : simulation ? (
              <div>
                {/* Absolute Visual Spotlight on Net Value */}
                <div aria-live="polite" aria-busy={simLoading} className="border border-[#12382F]/15 bg-[#F4F1EA] px-4 py-3">
                  <p className="mb-2 flex flex-wrap justify-between gap-1 border-b border-[#12382F]/15 pb-2 text-xs text-[#55615D]">
                    <span>Sem antecipar · {formatDateBR(simulation.expectedPaymentDate)}</span>
                    <strong className="tabular-nums">{formatBRL(simulation.nominalCents)}</strong>
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-[0.1em] text-[#55615D]">
                      Com antecipação · estimativa
                    </span>
                    {simLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#12382F]" />
                    )}
                  </div>
                  <p
                    data-testid="simulator-net-value"
                    className="font-editorial mt-1 text-4xl font-semibold tabular-nums leading-none text-[#12382F] sm:text-[2.75rem]"
                  >
                    {formatBRL(simulation.netCents)}
                  </p>
                  <p className="mt-2 text-xs text-[#12382F]">
                    Custo total estimado em {simulation.termDays} dias: {formatBRL(simulation.totalCostCents)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 py-6 text-xs text-[#55615D]">
                <Loader2 className="h-4 w-4 animate-spin text-[#12382F]" />
                Calculando com as condições vigentes...
              </div>
            )}

            {simulation && !simError && (
              <details className="mt-2 text-xs text-[#12382F]">
                <summary className="cursor-pointer py-1 underline underline-offset-4">
                  Como calculamos o valor?
                </summary>
                <div className="space-y-2 text-xs sm:text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#55615D]">Valor dos seus plantões</span>
                    <span className="font-medium tabular-nums text-[#171B1D]">
                      {formatBRL(simulation.nominalCents)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#55615D]">
                      Data prevista de pagamento
                    </span>
                    <span className="tabular-nums text-[#171B1D]">
                      {formatDateBR(simulation.expectedPaymentDate)} ({simulation.termDays} dias)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#55615D]">Deságio estimado</span>
                    <span className="tabular-nums text-[#171B1D]">
                      − {formatBRL(simulation.discountCents)}
                    </span>
                  </div>
                  {simulation.otherCostsCents > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#55615D]">
                        Demais custos estimados (IOF/tributos)
                      </span>
                      <span className="tabular-nums text-[#171B1D]">
                        − {formatBRL(simulation.otherCostsCents)}
                      </span>
                    </div>
                  )}
                </div>

              </details>
            )}
            <button
              type="button"
              onClick={handleStartSolicitation}
              disabled={!simulation || simLoading || Boolean(simError)}
              className="mt-3 flex w-full items-center justify-center gap-2 bg-[#12382F] px-6 py-4 text-sm font-semibold tracking-[0.01em] text-[#FFFFFF] transition-colors hover:bg-[#0B241E] disabled:opacity-50"
            >
              Solicitar antecipação
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-3 text-[11px] leading-relaxed text-[#55615D]">
              Fase piloto: a simulação e o envio são manifestações de interesse, sem compromisso. A liberação depende de funding disponível, validação dos recebíveis e aprovação do parceiro financeiro; não há garantia de desembolso.
            </p>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 2 — IDENTIFICATION & PAYER (IN-PLACE PROGRESSIVE FORM)         */}
      {/* =================================================================== */}
      {step === 2 && (
        <form
          onChange={() => {
            if (!identificationStarted.current) {
              identificationStarted.current = true;
              emitPublicAttributionEvent("identification_started");
            }
          }}
          onInvalidCapture={(event) => {
            if (event.target === event.currentTarget.querySelector(":invalid")) {
              emitPublicAttributionEvent("identification_invalid");
            }
          }}
          onSubmit={handleStep2Continue}
          data-clarity-mask="true"
          className="space-y-4"
        >
          {/* Honeypot field */}
          <input
            type="text"
            name="website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
          />

          <div>
            <h2 ref={stepHeadingRef} tabIndex={-1} className="scroll-mt-28 font-editorial text-2xl font-semibold text-[#12382F] focus:outline-none">
              Seus dados e quem paga o plantão
            </h2>
            <p className="mt-1 text-sm text-[#55615D]">
              Informe seus dados e o nome do hospital, clínica ou cooperativa. O pagador não precisa ser parceiro da Avellari para você pedir a análise.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="av-ident-name" className="block text-xs font-medium text-[#171B1D]">
                Nome completo
              </label>
              <input
                type="text"
                required
                id="av-ident-name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr(a). Nome Completo"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm text-[#171B1D]"
              />
            </div>

            <div>
              <label htmlFor="av-ident-cpf" className="block text-xs font-medium text-[#171B1D]">
                CPF
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                id="av-ident-cpf"
                value={cpf}
                onChange={(e) => setCpf(formatCPFInput(e.target.value))}
                placeholder="000.000.000-00"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm tabular-nums text-[#171B1D]"
              />
            </div>

            <div>
              <label htmlFor="av-ident-phone" className="block text-xs font-medium text-[#171B1D]">
                WhatsApp
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                id="av-ident-phone"
                autoComplete="tel-national"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatPhoneInput(e.target.value))}
                placeholder="(11) 99999-9999"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm tabular-nums text-[#171B1D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="av-ident-email" className="block text-xs font-medium text-[#171B1D]">
                E-mail
              </label>
              <input
                type="email"
                required
                id="av-ident-email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com.br"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm text-[#171B1D]"
              />
            </div>

            <div>
              <label htmlFor="av-ident-crm" className="block text-xs font-medium text-[#171B1D]">
                CRM
              </label>
              <input
                type="text"
                required
                id="av-ident-crm"
                value={crmNumber}
                onChange={(e) => setCrmNumber(e.target.value)}
                placeholder="123456"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm tabular-nums text-[#171B1D]"
              />
            </div>

            <div>
              <label htmlFor="av-ident-crm-uf" className="block text-xs font-medium text-[#171B1D]">
                UF do CRM
              </label>
              <select
                id="av-ident-crm-uf"
                value={crmUf}
                onChange={(e) =>
                  setCrmUf(e.target.value as (typeof UF_LIST)[number])
                }
                className="mt-1 w-full border border-[#12382F]/22 bg-[#FFFFFF] px-3 py-2.5 text-base sm:text-sm text-[#171B1D]"
              >
                {UF_LIST.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Manual Payer Input (Hospital / Company Name + Optional CNPJ) */}
          <div className="pt-1 space-y-2.5">
            <div>
              <label htmlFor="av-ident-payer" className="block text-xs font-medium text-[#171B1D]">
                Hospital ou empresa responsável pelo pagamento
              </label>
              <input
                type="text"
                required
                id="av-ident-payer"
                value={payerSearch}
                onChange={(e) => setPayerSearch(e.target.value)}
                placeholder="Digite o nome do hospital, clínica ou cooperativa"
                className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-base sm:text-sm text-[#171B1D]"
              />
            </div>

            <details open={payerCnpjInput ? true : undefined}>
              <summary className="min-h-11 cursor-pointer py-3 text-xs font-medium text-[#12382F]">
                Adicionar CNPJ do pagador (opcional)
              </summary>
              <label htmlFor="av-ident-payer-cnpj" className="block text-xs font-medium text-[#55615D]">
                CNPJ do pagador (opcional)
              </label>
              <input
                id="av-ident-payer-cnpj"
                type="text"
                inputMode="numeric"
                value={payerCnpjInput}
                onChange={(e) =>
                  setPayerCnpjInput(formatCNPJInput(e.target.value))
                }
                placeholder="00.000.000/0001-00"
                className="mt-1 w-full border border-[#12382F]/20 px-3 py-2.5 text-base sm:text-sm tabular-nums text-[#171B1D]"
              />
              {payerCnpjInput && (
                <button
                  type="button"
                  className="mt-1 min-h-11 text-xs font-medium text-[#12382F] underline"
                  onClick={() => {
                    setPayerCnpjInput("");
                    setFormError(null);
                  }}
                >
                  Remover CNPJ opcional
                </button>
              )}
            </details>
          </div>

          {formError && (
            <p ref={formErrorRef} role="alert" tabIndex={-1} className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(1);
              }}
              className="flex items-center gap-1.5 border border-[#12382F]/22 px-4 py-3 text-xs font-medium text-[#12382F] hover:border-[#12382F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex flex-1 items-center justify-center gap-2 bg-[#12382F] px-5 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B241E] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando andamento...
                </>
              ) : (
                <>
                  Salvar e continuar
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-[#55615D]">
            Ao avançar, salvamos seu rascunho de forma segura para que você possa
            retomar caso interrompa o preenchimento.
          </p>
        </form>
      )}

      {/* =================================================================== */}
      {/* STEP 3 — PROOF, RECEIVABLES, UPLOAD & FINAL SUBMISSION              */}
      {/* =================================================================== */}
      {step === 3 && (
        <form
          onInvalidCapture={(event) => {
            if (event.target === event.currentTarget.querySelector(":invalid")) {
              emitPublicAttributionEvent("submission_invalid");
            }
          }}
          onSubmit={handleFinalSubmit}
          data-clarity-mask="true"
          className="space-y-5"
        >
          <div>
            <h2 ref={stepHeadingRef} tabIndex={-1} className="scroll-mt-28 font-editorial text-2xl font-semibold text-[#12382F] focus:outline-none">
              Comprovação e conclusão
            </h2>
            <p className="mt-1 text-xs text-[#55615D]">
              {draftProtocol
                ? `Rascunho ${draftProtocol} salvo. `
                : ""}
              Informe a modalidade de recebimento e envie os comprovantes disponíveis.
            </p>
          </div>

          {/* PF vs PJ */}
          <div>
            <label className="block text-xs font-medium text-[#171B1D]">
              Como você receberá estes honorários?
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPersonType("PF")}
                className={`border py-2.5 text-xs font-semibold transition-colors ${
                  personType === "PF"
                    ? "border-[#12382F] bg-[#12382F] text-[#FFFFFF]"
                    : "border-[#12382F]/20 text-[#171B1D]"
                }`}
              >
                Pessoa Física (PF)
              </button>
              <button
                type="button"
                onClick={() => setPersonType("PJ")}
                className={`border py-2.5 text-xs font-semibold transition-colors ${
                  personType === "PJ"
                    ? "border-[#12382F] bg-[#12382F] text-[#FFFFFF]"
                    : "border-[#12382F]/20 text-[#171B1D]"
                }`}
              >
                Pessoa Jurídica (PJ)
              </button>
            </div>

            {personType === "PJ" && (
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#55615D]">
                    CNPJ da sua PJ médica *
                  </label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    value={pjCnpj}
                    onChange={(e) => setPjCnpj(formatCNPJInput(e.target.value))}
                    placeholder="00.000.000/0001-00"
                    className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#55615D]">
                    Razão social (opcional)
                  </label>
                  <input
                    type="text"
                    value={pjLegalName}
                    onChange={(e) => setPjLegalName(e.target.value)}
                    placeholder="Serviços Médicos Ltda."
                    className="mt-1 w-full border border-[#12382F]/22 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Receivables list — supports multiple shifts at once */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#171B1D]">
                Recebíveis / plantões incluídos ({receivableItems.length})
              </label>
              <button
                type="button"
                onClick={addReceivableRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#12382F] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar outro plantão
              </button>
            </div>

            <div className="mt-2 space-y-2.5">
              {receivableItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="border border-[#12382F]/15 bg-[#F4F1EA]/45 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        updateReceivableRow(item.id, {
                          description: e.target.value,
                        })
                      }
                      placeholder={`Descrição do recebível ${idx + 1}`}
                      className="flex-1 border border-[#12382F]/18 bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                    />
                    {receivableItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeReceivableRow(item.id)}
                        aria-label="Remover item"
                        className="p-1 text-[#55615D] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="block text-[10px] text-[#55615D]">
                        Valor (R$)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.amountDisplay}
                        onChange={(e) => {
                          const sanitized = e.target.value.replace(/[^\d.,]/g, "");
                          updateReceivableRow(item.id, {
                            nominalCents: parseNaturalBRLToCents(sanitized),
                            amountDisplay: sanitized,
                          });
                        }}
                        onBlur={() => {
                          if (item.nominalCents > 0) {
                            updateReceivableRow(item.id, {
                              amountDisplay: formatAmountDisplay(item.nominalCents),
                            });
                          }
                        }}
                        className="mt-0.5 w-full border border-[#12382F]/18 bg-[#FFFFFF] px-2 py-1.5 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#55615D]">
                        Vencimento
                      </span>
                      <input
                        type="date"
                        value={item.dueDate}
                        onChange={(e) =>
                          updateReceivableRow(item.id, { dueDate: e.target.value })
                        }
                        className="mt-0.5 w-full border border-[#12382F]/18 bg-[#FFFFFF] px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#55615D]">
                        Nº NF / Ref (opc.)
                      </span>
                      <input
                        type="text"
                        value={item.invoiceNumber}
                        onChange={(e) =>
                          updateReceivableRow(item.id, {
                            invoiceNumber: e.target.value,
                          })
                        }
                        placeholder="Ex: 1042"
                        className="mt-0.5 w-full border border-[#12382F]/18 bg-[#FFFFFF] px-2 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Multi-document private upload (camera + computer) */}
          <div className="border border-[#12382F]/15 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#12382F]">
                Documentos comprobatórios
              </label>
              <select
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                className="border border-[#12382F]/20 bg-[#FFFFFF] px-2.5 py-1 text-[11px] text-[#171B1D]"
              >
                <option value="INVOICE">Nota fiscal</option>
                <option value="PAY_STATEMENT">Demonstrativo de pagamento</option>
                <option value="SHIFT_SCHEDULE">Escala de plantões</option>
                <option value="COMPLETION_PROOF">Comprovante de realização</option>
                <option value="SERVICE_CONTRACT">Contrato de prestação de serviços</option>
              </select>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,.xml"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 border border-[#12382F] px-3.5 py-2 text-xs font-medium text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Anexar arquivos (PDF, foto, XML)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#12382F]/22 px-3 py-2 text-xs text-[#171B1D] hover:border-[#12382F] sm:hidden">
                <Camera className="h-3.5 w-3.5 text-[#12382F]" />
                Tirar foto
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
              </label>
            </div>

            <p className="mt-2 text-[11px] text-[#55615D]">
              Envio criptografado para armazenamento privado. Não anexe prontuários
              ou dados clínicos de pacientes.
            </p>

            {uploadedDocs.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {uploadedDocs.map((d) => (
                  <li
                    key={d.id}
                    className="border border-[#12382F]/12 bg-[#F4F1EA]/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate font-medium text-[#171B1D]">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#12382F]" />
                        {d.originalFilename}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#55615D]">
                        {DOC_TYPE_LABELS[d.docType] || d.docType}
                      </span>
                    </div>
                    {d.extractedSuggestions &&
                      (d.extractedSuggestions.suggestedAmountCents ||
                        d.extractedSuggestions.suggestedInvoiceNumber) && (
                        <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#12382F]/10 pt-1.5 text-[11px] text-[#12382F]">
                          <span>{d.extractedSuggestions.note}</span>
                          <button
                            type="button"
                            onClick={() => applyDocumentSuggestion(d)}
                            className="shrink-0 font-semibold underline"
                          >
                            Revisar e aplicar
                          </button>
                        </div>
                      )}
                  </li>
                ))}
              </ul>
            )}

            {uploadedDocs.length === 0 && (
              <p className="mt-3 text-sm text-[#12382F]">
                Sem documentos agora? Envie a pré-solicitação e anexe os comprovantes depois.
              </p>
            )}
          </div>

          {/* Final Summary */}
          <div className="border border-[#12382F]/15 bg-[#F4F1EA] p-4 text-xs space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Resumo da solicitação
            </p>
            <div className="flex justify-between">
              <span className="text-[#55615D]">Valor solicitado</span>
              <span className="font-semibold tabular-nums">
                {formatBRL(totalReceivablesCents || amountCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#55615D]">Valor líquido estimado</span>
              <span className="font-semibold tabular-nums text-[#12382F]">
                {simulation ? formatBRL(simulation.netCents) : "Calculando..."}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#55615D]">Empresa pagadora</span>
              <span className="font-medium text-right">
                {payerSearch}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#55615D]">Data prevista</span>
              <span className="tabular-nums">
                {formatDateBR(
                  simulation?.expectedPaymentDate ?? addDaysISO(termDays)
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#55615D]">Documentos</span>
              <span>
                {uploadedDocs.length > 0
                  ? `${uploadedDocs.length} enviado(s)`
                  : "Pendente (complementação posterior)"}
              </span>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 border border-[#12382F]/15 p-3 text-xs text-[#171B1D]">
            <input type="checkbox" checked={indicativeInterest} onChange={(e) => setIndicativeInterest(e.target.checked)} className="mt-0.5 accent-[#12382F]" />
            <span>Tenho interesse em antecipar pelo valor líquido estimado acima, caso haja funding e aprovação. Esta manifestação não constitui contrato nem garante liberação. (Opcional)</span>
          </label>
          {/* Required Confirmations + Optional Marketing (LGPD compliant) */}
          <div className="space-y-2.5 text-xs text-[#171B1D]">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={servicesConfirmed}
                onChange={(e) => setServicesConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#12382F]"
              />
              <span>
                Confirmo que os serviços médicos referentes aos recebíveis acima{" "}
                <strong>já foram realizados</strong>.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[#12382F]"
              />
              <span>
                Li e concordo com os{" "}
                <Link
                  href="/termos-de-uso"
                  target="_blank"
                  className="text-[#12382F] underline"
                >
                  Termos de Uso
                </Link>{" "}
                e{" "}
                <Link
                  href="/politica-de-privacidade"
                  target="_blank"
                  className="text-[#12382F] underline"
                >
                  Política de Privacidade
                </Link>
                , ciente da criação da minha conta Avellari para acompanhamento.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-[#55615D]">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5 accent-[#12382F]"
              />
              <span>
                (Opcional) Desejo receber novidades e conteúdos financeiros da
                Avellari.
              </span>
            </label>
          </div>

          {formError && (
            <p ref={formErrorRef} role="alert" tabIndex={-1} className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(2);
              }}
              className="flex items-center gap-1.5 border border-[#12382F]/22 px-4 py-3 text-xs font-medium text-[#12382F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="flex flex-1 items-center justify-center gap-2 bg-[#12382F] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B241E] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando solicitação...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-[#C4A875]" />
                  {uploadedDocs.length ? "Enviar solicitação" : "Enviar pré-solicitação"}
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-[#55615D]">
            O envio desta solicitação inicia a análise documental e financeira; a
            contratação só ocorre após sua aprovação expressa da oferta
            definitiva.
          </p>
        </form>
      )}
    </div>
  );
}
