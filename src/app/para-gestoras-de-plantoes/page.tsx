import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Plantões para Gestoras de Escalas Médicas | Avellari",
  description:
    "Integre escalas realizadas, confirme honorários em lote e reduza atrito financeiro com plantonistas sem alterar o ciclo de repasse da sua gestora médica.",
  path: "/para-gestoras-de-plantoes",
});

export default function ParaGestorasPage() {
  return (
    <CommercialPageTemplate
      path="/para-gestoras-de-plantoes"
      eyebrow="Para gestoras de plantões e escalas"
      h1="Escalas fechadas, recebíveis confirmados em lote e liquidação conciliada"
      subtitle="Empresas terceirizadoras de serviços médicos podem confirmar plantões realizados em poucos cliques, liberando antecipação opcional aos médicos vinculados sem retrabalho documental."
      serviceName="Solução para Gestoras de Plantões e Escalas Médicas"
      serviceType="Confirmação em lote de escalas e conciliação de recebíveis cedidos"
      audience="Empresas terceirizadoras e gestoras de escalas médicas"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Para empresas médicas", path: "/antecipacao-para-empresas-medicas" },
        { name: "Para gestoras de plantões", path: "/para-gestoras-de-plantoes" },
      ]}
      showSimulator={false}
      secondaryCta={{ label: "Solicitar demonstração", href: "/contato" }}
      sections={[
        {
          heading: "Como a Avellari reduz atrito na operação de escalas?",
          directAnswer:
            "Quando a gestora importa os médicos por planilha CSV e confirma os plantões concluídos em lote no Painel das Empresas, o médico já visualiza seus recebíveis validados e consegue solicitar antecipação sem precisar reenviar comprovantes já validados.",
          bullets: [
            "Redução de ruído administrativo no fechamento mensal de plantões.",
            "Prevenção automática de duplicidade e controle claro de cessões.",
            "Conciliação financeira simplificada com referência de liquidação e exportação CSV.",
            "Arquitetura pronta para integração futura com sistemas de gestão de escalas.",
          ],
        },
        {
          heading: "Controle de contas a pagar e recebíveis cedidos",
          directAnswer:
            "A aba Cedidos & Conciliação separa claramente o que continua sendo pago ao médico e o que foi formalmente cedido ao parceiro financeiro adquirente, evitando erros de pagamento duplicado.",
          paragraphs: [
            "A adesão à antecipação é sempre livre e facultativa para cada profissional da escala.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Para empresas médicas", href: "/antecipacao-para-empresas-medicas", desc: "Visão geral para instituições." },
        { label: "Para hospitais", href: "/para-hospitais", desc: "Solução para unidades hospitalares." },
        { label: "Cessão de crédito médico", href: "/insights/cessao-de-credito-medico-empresas", desc: "Governança e art. 290 do Código Civil." },
        { label: "Glossário: Risco sacado", href: "/glossario", desc: "Entenda risco sacado e liquidação." },
      ]}
    />
  );
}
