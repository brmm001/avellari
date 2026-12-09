import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Equipe Editorial e Revisão Técnica | Avellari",
  description:
    "Conheça como funciona o núcleo editorial da Avellari responsável pela produção, checagem factual e revisão técnica de conteúdos sobre finanças e recebíveis médicos.",
  path: "/equipe-editorial",
});

export default function EquipeEditorialPage() {
  return (
    <EditorialPageTemplate
      path="/equipe-editorial"
      eyebrow="Governança Editorial"
      h1="Equipe editorial e responsabilidade técnica"
      intro="Publicamos conteúdos sobre antecipação de recebíveis, fluxo de caixa e gestão financeira para médicos seguindo padrões estritos de verificação factual e transparência de autoria."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Avellari Insights", path: "/insights" },
        { name: "Equipe editorial", path: "/equipe-editorial" },
      ]}
      blocks={[
        {
          heading: "Núcleo Editorial Avellari",
          directAnswer:
            "Atualmente, os guias, ferramentas e verbetes do glossário são produzidos e mantidos pela Equipe Editorial Avellari — núcleo multidisciplinar interno de finanças, engenharia de produto e operações de recebíveis médicos.",
          paragraphs: [
            "Não utilizamos personas fictícias nem atribuímos artigos a autores ou revisores inexistentes. Quando especialistas externos (advogados, contadores médicos ou executivos de saúde) revisarem formalmente um material, seus nomes completos, registros profissionais e datas reais de revisão serão publicados de forma transparente.",
          ],
        },
        {
          heading: "Fluxo obrigatório antes da publicação",
          directAnswer:
            "Todo artigo passa por um pipeline estruturado: pesquisa em fontes primárias → rascunho → verificação factual → revisão especializada quando envolve temas jurídicos ou tributários → aprovação → monitoramento periódico.",
          paragraphs: [
            "Artigos financeiros e jurídicos nunca são publicados automaticamente sem validação humana.",
          ],
        },
      ]}
      cta={{ label: "Ler nossa Política Editorial", href: "/politica-editorial" }}
    />
  );
}
