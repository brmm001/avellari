import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Atuação Regional — PR, SC, RS, SP e Brasil | Avellari",
  description:
    "Como funciona o atendimento 100% digital da Avellari para médicos e empresas médicas no Paraná, Santa Catarina, Rio Grande do Sul, São Paulo e demais estados.",
  path: "/regioes",
});

export default function RegioesPage() {
  return (
    <EditorialPageTemplate
      path="/regioes"
      eyebrow="Cobertura Nacional & Expansão Regional"
      h1="Atendimento digital no Brasil com foco inicial no Sul e Sudeste"
      intro="A plataforma Avellari opera de forma 100% digital para médicos com CRM ativo em qualquer estado brasileiro, priorizando o desenvolvimento de parcerias com hospitais, cooperativas e gestoras de escalas no Paraná, Santa Catarina, Rio Grande do Sul e São Paulo."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Atuação regional", path: "/regioes" },
      ]}
      blocks={[
        {
          heading: "Como funciona a análise independente do estado?",
          directAnswer:
            "Você não precisa de um escritório físico local nem que seu hospital já seja conveniado. Todo o fluxo — simulação, envio de comprovantes, validação e assinatura eletrônica — acontece online pelo celular.",
          paragraphs: [
            "Seguimos uma política estrita contra páginas regionais artificiais (doorway pages): páginas estaduais dedicadas somente serão publicadas quando houver dados regionais exclusivos, parcerias locais autorizadas para divulgação e conteúdo próprio relevante para cada praça.",
          ],
          table: {
            headers: ["Região prioritária", "Perfil de demanda atendido", "Status da operação"],
            rows: [
              ["Paraná (PR)", "Plantonistas PF/PJ, hospitais regionais e gestoras de escalas.", "Atendimento 100% digital ativo"],
              ["Santa Catarina (SC)", "Corpo clínico de pronto-socorro, clínicas e cooperativas médicas.", "Atendimento 100% digital ativo"],
              ["Rio Grande do Sul (RS)", "Médicos plantonistas e redes hospitalares filantrópicas/privadas.", "Atendimento 100% digital ativo"],
              ["São Paulo (SP)", "Alto volume de plantões, médicos PJ e empresas terceirizadoras.", "Atendimento 100% digital ativo"],
              ["Demais estados do Brasil", "Solicitações digitais mediante análise do pagador e recebível.", "Atendimento 100% digital ativo"],
            ],
          },
        },
      ]}
    />
  );
}
