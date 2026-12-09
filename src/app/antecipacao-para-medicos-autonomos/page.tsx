import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Plantões para Médicos Autônomos (PF) | Avellari",
  description:
    "Médico pessoa física ou autônomo também pode simular e solicitar antecipação de plantões realizados. Veja documentos aceitos e regras de titularidade CPF.",
  path: "/antecipacao-para-medicos-autonomos",
});

export default function MedicosAutonomosPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-para-medicos-autonomos"
      eyebrow="Para médicos autônomos (PF)"
      h1="Antecipação de plantões para médicos autônomos e pessoa física"
      subtitle="Atua como pessoa física, via RPA ou cooperativa médica? Simule sem cadastro prévio e submeta seus recebíveis realizados para análise transparente."
      serviceName="Antecipação de Honorários para Médicos Pessoa Física"
      serviceType="Originação de antecipação de recebíveis médicos PF"
      audience="Médicos autônomos e recém-formados (Pessoa Física)"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação para médicos autônomos", path: "/antecipacao-para-medicos-autonomos" },
      ]}
      sections={[
        {
          heading: "Médico sem CNPJ pode solicitar antecipação?",
          directAnswer:
            "Sim. A Avellari permite selecionar Pessoa Física (PF) no fluxo de solicitação, analisando recebíveis comprovados por escala fechada, demonstrativo de pagamento, RPA ou contrato de prestação de serviços.",
          paragraphs: [
            "A elegibilidade e as condições definitivas dependem da confirmação do recebível, da verificação do pagador e dos critérios do parceiro financeiro para operações PF.",
          ],
        },
        {
          heading: "Regra obrigatória de titularidade bancária (CPF)",
          directAnswer:
            "Em operações de Pessoa Física, o desembolso após contratação só pode ser realizado em conta bancária cujo CPF titular coincida exatamente com o CPF do médico solicitante.",
          bullets: [
            "Não realizamos pagamentos em contas de terceiros.",
            "Ideal para médicos recém-formados nos primeiros ciclos de 45–60 dias de plantão.",
            "Sem exigência de abertura prévia de conta bancária específica.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Gestão para recém-formados", href: "/insights/gestao-financeira-medicos-recem-formados", desc: "Organize seus primeiros plantões." },
        { label: "Documentos necessários", href: "/documentos-necessarios", desc: "Comprovantes aceitos para PF e PJ." },
        { label: "Calculadora de plantões mensais", href: "/ferramentas/calculadora-plantoes-mensais", desc: "Planeje sua meta de renda mensal." },
        { label: "Para médicos PJ", href: "/antecipacao-para-medicos-pj", desc: "Quando você migrar para CNPJ médico." },
      ]}
    />
  );
}
