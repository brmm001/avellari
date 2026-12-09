import type { Metadata } from "next";
import { SeoLandingTemplate } from "@/components/SeoLandingTemplate";

export const metadata: Metadata = {
  title: "Antecipação de Honorários Médicos",
  description:
    "Tenha previsibilidade no seu fluxo de caixa antecipando honorários médicos de procedimentos, consultas e plantões já prestados.",
};

export default function Page() {
  return (
    <SeoLandingTemplate
      config={{
        eyebrow: "Antecipação de honorários médicos",
        title: "Previsibilidade financeira para seus honorários médicos.",
        subtitle:
          "Transforme honorários de serviços já executados em liquidez imediata, com condições transparentes e assinatura eletrônica pelo celular.",
        paragraphs: [
          "Prazos extensos de faturamento e repasse em hospitais, clínicas e cooperativas não precisam imobilizar o seu planejamento pessoal ou patrimonial.",
          "Na Avellari, você simula gratuitamente, envia os comprovantes disponíveis e acompanha cada etapa por link seguro autenticado.",
        ],
        bullets: [
          "Análise estruturada sobre serviços médicos já realizados.",
          "Atendimento especializado em profissionais da saúde.",
          "Zero exposição de dados clínicos ou prontuários de pacientes.",
          "Pagamento direto pelo parceiro financeiro em conta de mesma titularidade.",
        ],
      }}
    />
  );
}
