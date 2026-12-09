import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Recebíveis para Médicos PJ | Simule Online | Avellari",
  description:
    "Solução digital de antecipação de plantões e notas fiscais para médicos Pessoa Jurídica (PJ). Recebimento exclusivo em conta de titularidade do seu CNPJ.",
  path: "/antecipacao-para-medicos-pj",
});

export default function MedicosPjPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-para-medicos-pj"
      eyebrow="Para médicos PJ"
      h1="Inteligência financeira para médicos que atuam como PJ"
      subtitle="Antecipe recebíveis emitidos pela sua pessoa jurídica médica com conferência de titularidade CNPJ, envio de múltiplas notas e transparência total."
      serviceName="Antecipação de Recebíveis para Médicos Pessoa Jurídica"
      serviceType="Originação de antecipação de recebíveis médicos PJ"
      audience="Médicos Pessoa Jurídica (CNPJ médico) no Brasil"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação para médicos PJ", path: "/antecipacao-para-medicos-pj" },
      ]}
      sections={[
        {
          heading: "Como funciona a antecipação para médicos PJ?",
          directAnswer:
            "Na etapa de comprovação, você seleciona Pessoa Jurídica (PJ), informa o CNPJ emissor e anexa as notas fiscais (PDF ou XML), demonstrativos ou escalas dos plantões já cumpridos.",
          paragraphs: [
            "Médicos PJ frequentemente enfrentam descasamento entre o vencimento mensal de tributos (DAS/ISS/INSS) e o prazo de 45 a 90 dias praticado por hospitais e gestoras de escalas.",
            "Após aprovação da oferta definitiva, o desembolso ocorre exclusivamente em conta bancária cuja titularidade corresponda ao mesmo CNPJ da operação.",
          ],
        },
        {
          heading: "Boas práticas financeiras para sua PJ médica",
          directAnswer:
            "Avalie sempre se o custo efetivo da antecipação compensa frente ao seu fluxo de caixa e utilize o histórico organizado no Painel do Médico para conciliação contábil.",
          bullets: [
            "Mantenha conta bancária PJ separada da conta pessoal.",
            "Organize NFSe por pagador e data prevista de pagamento.",
            "Use nosso conversor de custo efetivo antes de decidir antecipar.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Nota fiscal médica (NFSe)", href: "/antecipacao-de-nota-fiscal-medica", desc: "Upload assistido de PDF e XML." },
        { label: "Fluxo de caixa médico PJ", href: "/insights/fluxo-de-caixa-medico-pj", desc: "Guia prático de organização PJ." },
        { label: "Calculadora de fluxo de caixa", href: "/ferramentas/calculadora-fluxo-caixa-medico", desc: "Projete seus próximos 90 dias." },
        { label: "Quando antecipar vale a pena", href: "/insights/quando-antecipar-recebiveis-medicos", desc: "Critérios racionais de decisão." },
      ]}
    />
  );
}
