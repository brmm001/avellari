import { formatBRL, formatDateBR } from "@/lib/validators";

export interface CessionContractParams {
  contractNumber: string;
  protocol: string;
  templateVersion: string;
  doctorName: string;
  doctorCpfMasked: string;
  doctorCrm: string;
  personType: "PF" | "PJ";
  pjCnpj?: string | null;
  partnerLegalName: string;
  partnerCnpj: string;
  payerName: string;
  payerCnpj?: string | null;
  nominalCents: number;
  discountCents: number;
  iofCents: number;
  otherFeesCents: number;
  netCents: number;
  monthlyRateBps: number;
  expectedDisbursementDate: string;
  receivablesSummary: Array<{
    description: string;
    invoiceNumber?: string | null;
    dueDate: string;
    nominalCents: number;
  }>;
}

export function buildCessionContractText(params: CessionContractParams): {
  contractText: string;
  responsibilitiesSummary: string;
} {
  const ratePct = (params.monthlyRateBps / 100).toFixed(2).replace(".", ",");
  const cedenteDoc =
    params.personType === "PJ" && params.pjCnpj
      ? `Pessoa Jurídica (CNPJ ${params.pjCnpj}), representada por ${params.doctorName} (${params.doctorCrm})`
      : `${params.doctorName}, CPF ${params.doctorCpfMasked}, ${params.doctorCrm}`;

  const recLines = params.receivablesSummary
    .map(
      (r, idx) =>
        `  ${idx + 1}. ${r.description}${r.invoiceNumber ? ` (NF/Ref: ${r.invoiceNumber})` : ""} — Vencimento: ${formatDateBR(r.dueDate)} — Valor nominal: ${formatBRL(r.nominalCents)}`
    )
    .join("\n");

  const contractText = [
    `INSTRUMENTO PARTICULAR DE CESSÃO E AQUISIÇÃO DE DIREITOS CREDITÓRIOS MÉDICOS`,
    `Contrato nº ${params.contractNumber} | Protocolo ${params.protocol} | Minuta ${params.templateVersion}`,
    `[AVISO REGULATÓRIO: Minuta-base sujeita à revisão jurídica formal antes da operação em produção.]`,
    ``,
    `1. PARTES`,
    `CEDENTE: ${cedenteDoc}.`,
    `CESSIONÁRIA / ADQUIRENTE: ${params.partnerLegalName}, CNPJ ${params.partnerCnpj}.`,
    `INTERVENIENTE TECNOLÓGICA (PLATAFORMA): Avellari Tecnologia Financeira Ltda., atuando exclusivamente como plataforma de originação, formalização e acompanhamento, sem custódia de recursos de terceiros.`,
    `SACADO / PAGADOR: ${params.payerName}${params.payerCnpj ? ` (CNPJ ${params.payerCnpj})` : ""}.`,
    ``,
    `2. OBJETO E DECLARAÇÃO DE EXISTÊNCIA`,
    `O CEDENTE cede e transfere à CESSIONÁRIA, em caráter irrevogável e irretratável, os direitos creditórios abaixo discriminados, declarando expressamente que os serviços médicos correspondentes já foram integralmente prestados e que os créditos estão livres de ônus, cessões anteriores ou disputas:`,
    recLines,
    ``,
    `3. CONDIÇÕES FINANCEIRAS DEFINITIVAS`,
    `- Valor Nominal Total dos Recebíveis: ${formatBRL(params.nominalCents)}`,
    `- Taxa Efetiva de Deságio: ${ratePct}% ao mês (base linear 30 dias)`,
    `- Deságio Definitivo: ${formatBRL(params.discountCents)}`,
    `- Tributos (IOF estimado/aplicável): ${formatBRL(params.iofCents)}`,
    `- Demais Custos Operacionais: ${formatBRL(params.otherFeesCents)}`,
    `- VALOR LÍQUIDO DE AQUISIÇÃO A DESEMBOLSAR: ${formatBRL(params.netCents)}`,
    `- Previsão de Desembolso pela Cessionária: ${formatDateBR(params.expectedDisbursementDate)} (exclusivamente em conta bancária de mesma titularidade CPF/CNPJ do Cedente, após validação final).`,
    ``,
    `4. NOTIFICAÇÃO AO PAGADOR E LIQUIDAÇÃO`,
    `O CEDENTE autoriza a notificação formal ao Sacado/Pagador nos termos do art. 290 do Código Civil Brasileiro, devendo a liquidação ocorrer diretamente conforme instruções da CESSIONÁRIA.`,
    ``,
    `5. RESPONSABILIDADES E VERACIDADE`,
    `O CEDENTE responde pela existência, legitimidade e veracidade dos direitos creditórios cedidos (art. 295 do Código Civil), obrigando-se a não negociar nem ceder novamente os mesmos títulos. Caso receba diretamente do Pagador valor referente a crédito já cedido, compromete-se a repassá-lo integralmente à CESSIONÁRIA.`,
    ``,
    `6. ASSINATURA ELETRÔNICA E TRILHA DE AUDITORIA`,
    `As partes reconhecem a validade da assinatura eletrônica realizada neste ambiente autenticado, com registro de data, hora UTC, endereço IP, hash criptográfico SHA-256 desta minuta e verificação de titularidade, nos termos da MP nº 2.200-2/2001 e Lei nº 14.063/2020.`,
  ].join("\n");

  const responsibilitiesSummary = [
    "• Cedente: garante que os plantões/serviços já foram realizados, que o recebível não foi cedido a terceiros e informa conta bancária de sua titularidade.",
    `• Cessionária (${params.partnerLegalName}): realiza o desembolso líquido de ${formatBRL(params.netCents)} após verificações finais e assume o acompanhamento da liquidação junto ao pagador.`,
    "• Avellari: disponibiliza a plataforma tecnológica, formalização digital e conciliação, sem custodiar recursos de terceiros.",
  ].join("\n");

  return { contractText, responsibilitiesSummary };
}
