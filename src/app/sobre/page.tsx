import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export const metadata: Metadata = buildPageMetadata({
  title: "Sobre a Avellari — Inteligência Financeira para Médicos",
  description:
    "Conheça a proposta da Avellari, nosso modelo de atuação tecnológica em antecipação de recebíveis médicos, governança, transparência e compromisso com o médico.",
  path: "/sobre",
});

export default function SobrePage() {
  return (
    <EditorialPageTemplate
      path="/sobre"
      pageType="AboutPage"
      eyebrow="Sobre a Avellari"
      h1="Seu trabalho. Seu dinheiro. Seu tempo."
      intro="A Avellari nasceu para resolver uma distorção cotidiana na carreira médica: trabalhar plantões extensos e aguardar 45, 60 ou 90 dias para receber por um serviço já entregue — oferecendo uma experiência digital simples por fora e financeiramente rigorosa por dentro."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Sobre", path: "/sobre" },
      ]}
      blocks={[
        {
          heading: "Modelo de atuação e natureza institucional",
          directAnswer: AVELLARI_ENTITY.operatingModel,
          paragraphs: [
            "Não somos um banco nem concedemos empréstimos bancários. Nosso papel é estruturar tecnologia de simulação, validação documental, análise de risco, formalização eletrônica de cessão de crédito e conciliação junto a parceiros financeiros devidamente estruturados.",
          ],
        },
        {
          heading: "Identificação empresarial e transparência cadastral",
          directAnswer:
            "Mantemos uma política rigorosa de transparência: apenas dados jurídicos e parceiros formalmente autorizados para divulgação são exibidos publicamente.",
          paragraphs: [
            "Campos societários ainda em fase de formalização ou atualização institucional aparecem explicitamente indicados abaixo até sua publicação definitiva.",
          ],
          table: {
            headers: ["Informação", "Status atual"],
            rows: [
              ["Marca comercial", AVELLARI_ENTITY.brandName],
              ["Razão social", AVELLARI_ENTITY.corporate.legalName || "Em atualização cadastral para divulgação pública"],
              ["CNPJ", AVELLARI_ENTITY.corporate.cnpj || "Em atualização cadastral para divulgação pública"],
              ["Área de atuação", AVELLARI_ENTITY.areaServed],
              ["E-mail oficial de atendimento", AVELLARI_ENTITY.corporate.publicEmail],
              ["Canal de privacidade (LGPD / DPO)", AVELLARI_ENTITY.corporate.dpoEmail],
              [
                "Parceiros financeiros divulgados",
                AVELLARI_ENTITY.publiclyDisclosedPartners.length > 0
                  ? AVELLARI_ENTITY.publiclyDisclosedPartners.join(", ")
                  : "Identificados formalmente na oferta definitiva e no contrato de cada operação",
              ],
            ],
          },
        },
        {
          heading: "Filosofia de produto",
          directAnswer:
            "Entrou na index. Simulou. Solicitou. O médico não precisa aprender um ERP nem preencher formulários burocráticos para entender quanto pode receber pelos plantões já feitos.",
          paragraphs: [
            "Simultaneamente, oferecemos às empresas médicas um portal corporativo independente e multi-tenant para confirmar escalas em lote e conciliar recebíveis cedidos com total rastreabilidade.",
          ],
        },
      ]}
    />
  );
}
