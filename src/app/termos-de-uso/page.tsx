import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Termos de Uso e Condições Operacionais | Avellari",
  description:
    "Termos de uso da plataforma Avellari, natureza tecnológica da originação, regras de cessão de recebíveis, vedação à duplicidade e transparência financeira.",
  path: "/termos-de-uso",
});

export default function TermsPage() {
  return (
    <EditorialPageTemplate
      path="/termos-de-uso"
      eyebrow="Condições Gerais"
      h1="Termos de Uso"
      intro="Regras de utilização da plataforma Avellari, transparência sobre o papel dos parceiros financeiros adquirentes e compromissos de veracidade dos recebíveis."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Termos de Uso", path: "/termos-de-uso" },
      ]}
      blocks={[
        {
          heading: "1. Natureza da plataforma",
          directAnswer:
            "A Avellari disponibiliza infraestrutura tecnológica para simulação, organização documental, validação e formalização de operações de antecipação de recebíveis médicos junto a parceiros financeiros autorizados, sem custódia de recursos de terceiros.",
          paragraphs: [
            "A identificação completa do adquirente/cessionário responsável pelo desembolso consta expressamente em cada oferta definitiva e instrumento de cessão.",
          ],
        },
        {
          heading: "2. Simulação vs. contratação definitiva",
          directAnswer:
            "As simulações exibidas na página inicial e nas ferramentas gratuitas são estimativas e não representam aprovação automática nem garantia de taxa.",
          paragraphs: [
            "A operação só se formaliza após validação dos recebíveis, análise do pagador, aprovação do parceiro financeiro, verificação de titularidade bancária e assinatura eletrônica expressa da oferta definitiva pelo médico.",
          ],
        },
        {
          heading: "3. Veracidade dos recebíveis e vedação à duplicidade",
          directAnswer:
            "O solicitante declara que os plantões e serviços médicos já foram integralmente realizados e que os créditos não foram cedidos, empenhados ou antecipados anteriormente a terceiros.",
          paragraphs: [
            "A plataforma bloqueia tecnicamente a duplicidade de recebíveis ativos e mantém trilha auditável de todas as etapas.",
          ],
        },
        {
          heading: "4. Caráter facultativo em empresas médicas",
          directAnswer:
            "Quando disponibilizada em parceria com hospitais, clínicas, cooperativas ou gestoras de escalas, a antecipação é estritamente opcional e nunca condiciona a obtenção ou manutenção de vagas médicas.",
          paragraphs: [
            "Minutas contratuais disponibilizadas na plataforma devem passar por revisão jurídica específica antes da operação comercial em escala.",
          ],
        },
      ]}
    />
  );
}
