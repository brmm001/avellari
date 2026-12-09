import type { Metadata } from "next";
import { SeoLandingTemplate } from "@/components/SeoLandingTemplate";

export const metadata: Metadata = {
  title: "Antecipação para Empresas Médicas, Hospitais e Cooperativas",
  description:
    "Disponibilize antecipação facultativa aos médicos vinculados ao seu hospital, clínica ou cooperativa sem alterar seu calendário habitual de pagamentos.",
};

export default function Page() {
  return (
    <SeoLandingTemplate
      config={{
        eyebrow: "Para empresas médicas",
        title: "Retenção e liquidez facultativa para o seu corpo clínico.",
        subtitle:
          "Disponibilize antecipação opcional de honorários aos médicos vinculados sem comprometer o capital de giro nem o calendário de pagamentos da instituição.",
        paragraphs: [
          "Através do Painel das Empresas Avellari, hospitais, clínicas, cooperativas e gestoras de escalas confirmam plantões realizados individualmente ou em lote.",
          "Os recebíveis confirmados ficam visíveis na conta dos médicos vinculados, que escolhem livremente se desejam antecipar — de forma sempre facultativa e independente da manutenção de escalas.",
        ],
        bullets: [
          "Importação de médicos por planilha e gestão de escalas integradas.",
          "Confirmação de recebíveis em lote com isolamento estrito por empresa.",
          "Controle transparente de recebíveis cedidos e instruções de liquidação.",
          "Conciliação financeira e exportação de relatórios em CSV.",
        ],
        showSimulator: false,
      }}
    />
  );
}
