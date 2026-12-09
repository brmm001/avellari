import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Recebíveis Médicos | Cessão de Crédito | Avellari",
  description:
    "Estruture a antecipação de recebíveis médicos de forma digital e segura. Entenda como funciona a cessão de direitos creditórios para profissionais e clínicas.",
  path: "/antecipacao-de-recebiveis-medicos",
});

export default function RecebiveisMedicosPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-de-recebiveis-medicos"
      eyebrow="Recebíveis médicos"
      h1="Antecipação de recebíveis médicos com rigor financeiro"
      subtitle="Converta direitos creditórios de serviços médicos já realizados em liquidez imediata, com estrutura auditável, controle antiduplicidade e múltiplos parceiros financeiros."
      serviceName="Antecipação de Recebíveis Médicos"
      serviceType="Originação e estruturação de cessão de recebíveis médicos"
      audience="Médicos PF, Médicos PJ, Clínicas e Empresas Médicas"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação de recebíveis médicos", path: "/antecipacao-de-recebiveis-medicos" },
      ]}
      sections={[
        {
          heading: "O que são recebíveis médicos e como são estruturados?",
          directAnswer:
            "Recebíveis médicos são direitos de crédito gerados pela prestação comprovada de serviços assistenciais cujo pagamento pelo contratante ocorrerá em prazo futuro (geralmente de 15 a 90 dias).",
          paragraphs: [
            "A antecipação é formalizada por instrumento particular de cessão de crédito (Código Civil, arts. 286 a 298) junto a securitizadoras, FIDCs ou parceiros financeiros autorizados.",
          ],
        },
        {
          heading: "Controles de integridade e prevenção à duplicidade",
          directAnswer:
            "Cada recebível recebe uma assinatura única de integridade na plataforma (combinando cedente, pagador, nota/referência, vencimento e valor) para impedir que o mesmo crédito seja antecipado duas vezes.",
          bullets: [
            "Trava técnica no banco de dados contra duplicidade de recebíveis ativos.",
            "Verificação de titularidade bancária (CPF para PF / CNPJ para PJ).",
            "Aprovação em dupla alçada interna para operações de maior valor ou risco.",
            "Arquitetura pronta para integração com registradoras de recebíveis.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Diferença entre antecipação e empréstimo", href: "/insights/diferenca-antecipacao-e-emprestimo", desc: "Entenda a natureza jurídica da cessão." },
        { label: "Transparência operacional", href: "/transparencia", desc: "Como atuamos junto a FIDCs e securitizadoras." },
        { label: "Calculadora de deságio", href: "/ferramentas/calculadora-desagio", desc: "Calcule deságio e IOF passo a passo." },
        { label: "Glossário médico", href: "/glossario", desc: "FIDC, securitizadora, sacado e coobrigação." },
      ]}
    />
  );
}
