import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação Facultativa de Honorários para Hospitais | Avellari",
  description:
    "Fortaleça a retenção do corpo clínico oferecendo antecipação opcional de plantões sem consumir capital de giro hospitalar e com conciliação auditável.",
  path: "/para-hospitais",
});

export default function ParaHospitaisPage() {
  return (
    <CommercialPageTemplate
      path="/para-hospitais"
      eyebrow="Para hospitais"
      h1="Previsibilidade para o corpo clínico sem pressionar o caixa do hospital"
      subtitle="Ofereça aos médicos credenciados a opção voluntária de antecipar honorários confirmados enquanto o hospital mantém seu ciclo regular de contas a pagar."
      serviceName="Solução de Antecipação Facultativa para Hospitais"
      serviceType="Gestão de confirmação de honorários e liquidação hospitalar"
      audience="Diretorias Financeiras e Clínicas de Hospitais no Brasil"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Para empresas médicas", path: "/antecipacao-para-empresas-medicas" },
        { name: "Para hospitais", path: "/para-hospitais" },
      ]}
      showSimulator={false}
      secondaryCta={{ label: "Falar com a equipe comercial", href: "/contato" }}
      sections={[
        {
          heading: "Por que hospitais adotam confirmação digital de recebíveis?",
          directAnswer:
            "O ciclo de faturamento junto a operadoras e convênios estende naturalmente o repasse aos médicos. Confirmando plantões realizados na Avellari, o hospital permite que o médico antecipe junto a parceiros financeiros externos sem que o hospital antecipe caixa próprio.",
          bullets: [
            "Zero impacto no cronograma de desembolso do hospital.",
            "Controle de acessos por perfil interno (Admin, Financeiro e Operacional).",
            "Registro claro dos títulos cedidos com instruções de liquidação ao cessionário.",
            "Proteção estrita LGPD: nenhum prontuário ou dado assistencial de paciente transita na plataforma.",
          ],
        },
        {
          heading: "Isolamento de dados e trilha de auditoria",
          directAnswer:
            "Cada hospital acessa exclusivamente os dados do seu próprio tenant, com registro auditável de todas as confirmações em lote e conciliações exportáveis em CSV.",
          paragraphs: [
            "A antecipação permanece estritamente facultativa para o corpo clínico.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Para gestoras de plantões", href: "/para-gestoras-de-plantoes", desc: "Gestão multi-unidades e importação CSV." },
        { label: "Segurança e LGPD", href: "/seguranca", desc: "Controles de isolamento e auditoria." },
        { label: "Cessão de crédito para empresas", href: "/insights/cessao-de-credito-medico-empresas", desc: "Art. 290 do Código Civil e conciliação." },
        { label: "Acessar Painel das Empresas", href: "/empresas", desc: "Portal corporativo dedicado." },
      ]}
    />
  );
}
