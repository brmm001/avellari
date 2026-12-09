import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export const metadata: Metadata = buildPageMetadata({
  title: "Transparência, Governança e Modelo Operacional | Avellari",
  description:
    "Como a Avellari opera na antecipação de recebíveis médicos, papel dos parceiros financeiros adquirentes, não custódia de recursos e diferenciação clara entre etapas.",
  path: "/transparencia",
});

export default function TransparenciaPage() {
  return (
    <EditorialPageTemplate
      path="/transparencia"
      eyebrow="Transparência Financeira"
      h1="Como a Avellari opera com clareza em cada etapa"
      intro="Transparência não é um discurso de marketing: é arquitetura operacional. Explicamos exatamente o que a Avellari faz, quem realiza os pagamentos e quais são os direitos e responsabilidades de cada parte."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Transparência", path: "/transparencia" },
      ]}
      blocks={[
        {
          heading: "Natureza da atuação da Avellari",
          directAnswer: AVELLARI_ENTITY.operatingModel,
          paragraphs: [
            "Antes da formalização de qualquer operação, o médico visualiza na oferta definitiva a razão social e o CNPJ do parceiro financeiro (FIDC, securitizadora ou instituição parceira) responsável pela aquisição do recebível e pelo desembolso líquido.",
          ],
        },
        {
          heading: "Separação clara entre simulação, solicitação e contratação",
          directAnswer:
            "Simular não gera obrigação; enviar solicitação não equivale a operação aprovada; contratar exige aprovação expressa da oferta definitiva, confirmação da conta titular e assinatura eletrônica auditável.",
          paragraphs: [
            "Alterações futuras nas tabelas do motor financeiro nunca modificam ofertas já aceitas ou contratos assinados, pois todas as regras são versionadas e imutáveis por operação.",
          ],
          table: {
            headers: ["Etapa", "Há vínculo contratual?", "O que acontece"],
            rows: [
              ["Simulação", "Não", "Estimativa baseada nas regras vigentes do backend."],
              ["Solicitação", "Não", "Validação documental, checagem antiduplicidade e análise do pagador."],
              ["Oferta definitiva", "Somente se aceita", "Apresenta adquirente, deságio final, IOF, líquido, validade e minuta."],
              ["Contratação", "Sim", "Assinatura eletrônica com hash SHA-256 e conferência de titularidade bancária."],
            ],
          },
        },
        {
          heading: "Caráter estritamente facultativo em empresas parceiras",
          directAnswer:
            "Quando um hospital, clínica ou gestora integra o Painel das Empresas, a antecipação pelos médicos vinculados é sempre opcional e jamais pode condicionar a obtenção ou manutenção de plantões.",
          paragraphs: [
            "Todos os lançamentos financeiros de desembolso e liquidação conciliada são registrados em razão contábil imutável de partidas dobradas.",
          ],
        },
      ]}
    />
  );
}
