import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação para Empresas Médicas, Hospitais e Cooperativas | Avellari",
  description:
    "Disponibilize antecipação facultativa aos médicos vinculados sem alterar seu calendário de pagamentos. Painel isolado com confirmação em lote e conciliação.",
  path: "/antecipacao-para-empresas-medicas",
});

export default function EmpresasMedicasPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-para-empresas-medicas"
      eyebrow="Para empresas médicas"
      h1="Liquidez facultativa para seu corpo clínico sem alterar seu fluxo de caixa"
      subtitle="Hospitais, clínicas, cooperativas e gestoras de escalas confirmam plantões em lote pelo Painel das Empresas Avellari, mantendo seu calendário habitual de pagamentos."
      serviceName="Plataforma de Antecipação Facultativa para Empresas Médicas"
      serviceType="Infraestrutura de confirmação de recebíveis e liquidação para empresas de saúde"
      audience="Hospitais, Clínicas, Cooperativas Médicas e Gestoras de Escalas"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação para empresas médicas", path: "/antecipacao-para-empresas-medicas" },
      ]}
      showSimulator={false}
      secondaryCta={{ label: "Acessar Painel das Empresas", href: "/empresas" }}
      sections={[
        {
          heading: "Como funciona para hospitais, clínicas e cooperativas?",
          directAnswer:
            "Sua equipe financeira ou de escalas cadastra ou importa os médicos e confirma os plantões realizados em lote. Os recebíveis confirmados aparecem automaticamente na conta dos médicos vinculados, que escolhem livremente se desejam antecipar.",
          bullets: [
            "Importação de médicos via planilha CSV e gestão de escalas integradas.",
            "Confirmação individual ou em lote de recebíveis com isolamento estrito por empresa.",
            "Visibilidade total de recebíveis cedidos com instruções explícitas de liquidação.",
            "Exportação de relatórios CSV para conciliação no ERP financeiro.",
          ],
        },
        {
          heading: "Princípio inegociável da facultatividade",
          directAnswer:
            "A antecipação é sempre opcional para o médico e completamente independente da obtenção ou manutenção de vagas e escalas médicas.",
          paragraphs: [
            "A instituição pagadora continua liquidando os honorários na data originalmente acordada — direcionando os títulos cedidos conforme as instruções formais de cessão de crédito.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Para hospitais", href: "/para-hospitais", desc: "Governança hospitalar e retenção clínica." },
        { label: "Para gestoras de plantões", href: "/para-gestoras-de-plantoes", desc: "Confirmação em lote e conciliação de escalas." },
        { label: "Cessão de crédito para empresas", href: "/insights/cessao-de-credito-medico-empresas", desc: "Como evitar pagamento duplicado." },
        { label: "Contato institucional", href: "/contato", desc: "Fale com nossa equipe de parcerias." },
      ]}
    />
  );
}
