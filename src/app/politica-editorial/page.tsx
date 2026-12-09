import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Política Editorial e Verificação Factual | Avellari",
  description:
    "Critérios de fontes primárias, revisão jurídica/tributária, correções transparentes e vedação a promessas comerciais enganosas nos conteúdos da Avellari.",
  path: "/politica-editorial",
});

export default function PoliticaEditorialPage() {
  return (
    <EditorialPageTemplate
      path="/politica-editorial"
      eyebrow="Padrão Editorial"
      h1="Política editorial e critérios de verificação"
      intro="Cada guia, calculadora, glossário ou pesquisa da Avellari obedece a regras explícitas de independência factual, uso de fontes primárias verificáveis e honestidade sobre limitações."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Avellari Insights", path: "/insights" },
        { name: "Política editorial", path: "/politica-editorial" },
      ]}
      blocks={[
        {
          heading: "1. Prioridade absoluta a fontes primárias",
          directAnswer:
            "Fundamentamos afirmações legais, regulatórias e tributárias em legislação oficial (Planalto), Banco Central do Brasil, CVM, Receita Federal, Conselho Federal de Medicina (CFM), IBGE, Ministério da Saúde e estudos acadêmicos verificáveis.",
          paragraphs: [
            "Nunca inventamos estatísticas, citações, decisões judiciais, depoimentos de médicos ou pesquisas sem amostra real e metodologia publicada.",
          ],
        },
        {
          heading: "2. Transparência em conteúdos comparativos e financeiros",
          directAnswer:
            "Quando publicamos guias comparativos sobre o mercado de antecipação médica, sinalizamos expressamente que o conteúdo é produzido pela própria Avellari e evitamos adjetivos sem comprovação objetiva (como 'maior', 'melhor' ou 'mais barata').",
          paragraphs: [
            "Da mesma forma, nenhuma taxa ou prazo de aprovação é prometido como garantido: toda página deixa claro que a contratação depende da análise do recebível, do pagador e do parceiro financeiro.",
          ],
        },
        {
          heading: "3. Datas reais de publicação, revisão e correções",
          directAnswer:
            "Datas de publicação e última revisão refletem exclusivamente alterações substanciais reais — nunca atualizamos artificialmente a data de todas as páginas a cada deploy.",
          paragraphs: [
            "Caso identifique qualquer imprecisão técnica em nossos artigos ou calculadoras, informe nossa equipe pelo canal de contato para correção auditada.",
          ],
        },
      ]}
      cta={{ label: "Explorar Avellari Insights", href: "/insights" }}
    />
  );
}
