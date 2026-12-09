export const UF_LIST = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type UfCode = (typeof UF_LIST)[number];

export const SOLICITATION_STATUSES = [
  "DRAFT",
  "NEW",
  "DOCS_PENDING",
  "PAYER_VALIDATION",
  "FINANCIAL_ANALYSIS",
  "SENT_TO_FUNDER",
  "APPROVED",
  "OFFER_AVAILABLE",
  "AWAITING_SIGNATURE",
  "AWAITING_PAYMENT",
  "PAID",
  "SETTLED",
  "REJECTED",
  "CANCELLED",
] as const;

export type SolicitationStatus = (typeof SOLICITATION_STATUSES)[number];

export const KANBAN_STATUSES: SolicitationStatus[] = [
  "NEW",
  "DOCS_PENDING",
  "PAYER_VALIDATION",
  "FINANCIAL_ANALYSIS",
  "SENT_TO_FUNDER",
  "APPROVED",
  "OFFER_AVAILABLE",
  "AWAITING_PAYMENT",
  "PAID",
  "SETTLED",
  "REJECTED",
  "CANCELLED",
];

export const STATUS_LABELS: Record<SolicitationStatus, string> = {
  DRAFT: "Rascunho (em preenchimento)",
  NEW: "Nova solicitação",
  DOCS_PENDING: "Documentação pendente",
  PAYER_VALIDATION: "Validação do pagador",
  FINANCIAL_ANALYSIS: "Análise financeira",
  SENT_TO_FUNDER: "Enviada ao financiador",
  APPROVED: "Aprovada",
  OFFER_AVAILABLE: "Oferta e assinatura",
  AWAITING_SIGNATURE: "Aguardando assinatura",
  AWAITING_PAYMENT: "Aguardando pagamento",
  PAID: "Paga",
  SETTLED: "Liquidada",
  REJECTED: "Recusada",
  CANCELLED: "Cancelada",
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  INVOICE: "Nota fiscal",
  PAY_STATEMENT: "Demonstrativo de pagamento",
  SHIFT_SCHEDULE: "Escala de plantões",
  COMPLETION_PROOF: "Comprovante de realização",
  SERVICE_CONTRACT: "Contrato de prestação de serviços",
  IDENTITY: "Documento de identificação",
  BANK_PROOF: "Comprovante bancário",
  PAYMENT_RECEIPT: "Comprovante de pagamento",
  OTHER: "Outro documento",
};

export const ALLOWED_STATUS_TRANSITIONS: Record<
  SolicitationStatus,
  SolicitationStatus[]
> = {
  DRAFT: ["NEW", "DOCS_PENDING", "CANCELLED"],
  NEW: ["DOCS_PENDING", "PAYER_VALIDATION", "FINANCIAL_ANALYSIS", "REJECTED", "CANCELLED"],
  DOCS_PENDING: ["NEW", "PAYER_VALIDATION", "FINANCIAL_ANALYSIS", "REJECTED", "CANCELLED"],
  PAYER_VALIDATION: ["DOCS_PENDING", "FINANCIAL_ANALYSIS", "SENT_TO_FUNDER", "REJECTED", "CANCELLED"],
  FINANCIAL_ANALYSIS: ["DOCS_PENDING", "PAYER_VALIDATION", "SENT_TO_FUNDER", "APPROVED", "REJECTED", "CANCELLED"],
  SENT_TO_FUNDER: ["FINANCIAL_ANALYSIS", "APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["OFFER_AVAILABLE", "REJECTED", "CANCELLED"],
  OFFER_AVAILABLE: ["AWAITING_PAYMENT", "CANCELLED", "REJECTED"],
  AWAITING_SIGNATURE: ["AWAITING_PAYMENT", "OFFER_AVAILABLE", "CANCELLED"],
  AWAITING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["SETTLED"],
  SETTLED: [],
  REJECTED: ["FINANCIAL_ANALYSIS"],
  CANCELLED: [],
};

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

export function isValidCPF(raw: string): boolean {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  if (rev !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  return rev === Number(cpf[10]);
}

export function isValidCNPJ(raw: string): boolean {
  const cnpj = onlyDigits(raw);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const calc = (base: string, weights: number[]) => {
    const sum = base
      .split("")
      .reduce((acc, ch, idx) => acc + Number(ch) * weights[idx], 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  const d1 = calc(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(cnpj[12])) return false;
  const d2 = calc(cnpj.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(cnpj[13]);
}

export function formatCPFInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function maskCPF(raw: string): string {
  const d = onlyDigits(raw);
  if (d.length !== 11) return "***.***.***-**";
  return `***.${d.slice(3, 6)}.***-${d.slice(9)}`;
}

export function formatCNPJInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  }
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function formatPhoneInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function maskPhone(raw: string): string {
  const d = onlyDigits(raw);
  if (d.length < 4) return "****";
  return `(${d.slice(0, 2)}) *****-${d.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function formatBRL(cents: number): string {
  const reais = cents / 100;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(reais);
}

export function parseBRLToCents(input: string): number {
  const digits = input.replace(/\D/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
}

/**
 * Parses natural Brazilian currency input into exact integer centavos:
 * - "5000" -> 500_000 (R$ 5.000,00)
 * - "5.000" -> 500_000 (R$ 5.000,00)
 * - "5.000,50" -> 500_050 (R$ 5.000,50)
 * - "5000,5" -> 500_050 (R$ 5.000,50)
 * - "5000.50" -> 500_050 (R$ 5.000,50)
 */
export function parseNaturalBRLToCents(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(",")) {
    const parts = cleaned.split(",");
    const intPart = parts[0].replace(/\./g, "") || "0";
    const decPart = (parts[1] || "").replace(/\D/g, "").slice(0, 2).padEnd(2, "0");
    return Number.parseInt(intPart, 10) * 100 + Number.parseInt(decPart, 10);
  }

  // No comma: check if a single dot with 1-2 decimal digits (e.g., "5000.50")
  const dotMatch = cleaned.match(/^(\d+)\.(\d{1,2})$/);
  if (dotMatch) {
    const intPart = Number.parseInt(dotMatch[1], 10);
    const decPart = Number.parseInt(dotMatch[2].padEnd(2, "0"), 10);
    return intPart * 100 + decPart;
  }

  // Otherwise dots are Brazilian thousands separators (e.g., "5.000" -> 5000 reais)
  normalized = cleaned.replace(/\./g, "");
  if (!normalized) return 0;
  return Number.parseInt(normalized, 10) * 100;
}

export function formatDateBR(isoDate: string | Date): string {
  const str =
    isoDate instanceof Date
      ? isoDate.toISOString().slice(0, 10)
      : isoDate.slice(0, 10);
  const [y, m, d] = str.split("-");
  if (!y || !m || !d) return str;
  return `${d}/${m}/${y}`;
}

export function addDaysISO(days: number, from = new Date()): string {
  const copy = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())
  );
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString().slice(0, 10);
}

export function diffDaysFromToday(isoDate: string, now = new Date()): number {
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return 0;
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / 86_400_000);
}
