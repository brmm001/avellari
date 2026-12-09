import type { Metadata } from "next";
import { SeoLandingTemplate } from "@/components/SeoLandingTemplate";

export const metadata: Metadata = {
  title: "Antecipação de Plantões Médicos",
  description:
    "Simule e solicite a antecipação de plantões médicos já realizados em minutos, sem burocracia e com transparência total nos custos.",
};

export default function Page() {
  return (
    <SeoLandingTemplate
      config={{
        eyebrow: "Antecipação de plantões médicos",
        title: "Receba antes pelos plantões que você já realizou.",
        subtitle:
          "Você cumpriu sua escala, mas o pagamento só cai em 30, 45 ou 60 dias? Simule agora sem criar conta prévia e veja o valor líquido estimado.",
        paragraphs: [
          "A Avellari foi estruturada especificamente para a rotina de médicos plantonistas. Você pode antecipar um ou vários plantões de uma única vez, seja atuando como pessoa física ou jurídica.",
          "Todo o fluxo acontece pelo celular, com transparência absoluta de deságio, tributos aplicáveis e valor líquido antes de qualquer compromisso.",
        ],
        bullets: [
          "Simulação instantânea em menos de 10 segundos, sem login prévio.",
          "Possibilidade de incluir múltiplos plantões na mesma solicitação.",
          "Seu hospital ou cooperativa não precisa ser previamente conveniado.",
          "Contratação formalizada somente após aprovação da oferta definitiva.",
        ],
      }}
    />
  );
}
