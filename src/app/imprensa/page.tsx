import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export const metadata: Metadata = buildPageMetadata({
  title: "Imprensa e Press Kit Institucional | Avellari",
  description:
    "Materiais institucionais, posicionamento oficial, identidade visual e canal de imprensa da Avellari para jornalistas, portais médicos, podcasts e associações.",
  path: "/imprensa",
});

export default function ImprensaPage() {
  return (
    <EditorialPageTemplate
      path="/imprensa"
      eyebrow="Press Kit & Autoridade Externa"
      h1="Sala de imprensa e materiais institucionais"
      intro="Recursos oficiais para veículos jornalísticos, portais de medicina, podcasts, contabilidades médicas, universidades e associações profissionais interessados em finanças e recebíveis na saúde."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Sobre", path: "/sobre" },
        { name: "Imprensa", path: "/imprensa" },
      ]}
      blocks={[
        {
          heading: "Descrição oficial para citação",
          directAnswer: AVELLARI_ENTITY.shortDescription,
          paragraphs: [
            `Slogan oficial: "${AVELLARI_ENTITY.slogan}". Posicionamento: "${AVELLARI_ENTITY.positioning}".`,
            `Contato exclusivo para imprensa, entrevistas e solicitação de dados metodológicos: ${AVELLARI_ENTITY.corporate.pressEmail}.`,
          ],
        },
        {
          heading: "Recursos públicos disponíveis para referência",
          directAnswer:
            "Disponibilizamos gratuitamente 10 calculadoras financeiras médicas, um glossário com 24 termos essenciais, guias técnicos em Avellari Insights e infraestrutura aberta para futuras pesquisas anonimizadas em Avellari Research.",
          paragraphs: [
            "Veículos e contabilidades médicas podem referenciar livremente nossas ferramentas públicas (/ferramentas) e definições (/glossario) com atribuição clara à fonte.",
          ],
          bullets: [
            "Identidade visual: paleta Verde Imperial (#12382F), Champagne (#C4A875), Marfim (#F4F1EA) e logotipo tipográfico em minúsculas (avellari).",
            "Feed editorial RSS aberto em /rss.xml.",
            "Documentação consolidada de links públicos em /llms.txt.",
          ],
        },
      ]}
      cta={{ label: "Conhecer ferramentas gratuitas", href: "/ferramentas" }}
    />
  );
}
