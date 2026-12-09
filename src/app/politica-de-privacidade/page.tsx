import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export const metadata: Metadata = buildPageMetadata({
  title: "Política de Privacidade (LGPD) | Avellari",
  description:
    "Política de privacidade, segurança da informação, retenção de dados e exercício de direitos do titular conforme a LGPD na plataforma Avellari.",
  path: "/politica-de-privacidade",
});

export default function PrivacyPolicyPage() {
  return (
    <EditorialPageTemplate
      path="/politica-de-privacidade"
      eyebrow="LGPD · Lei nº 13.709/2018"
      h1="Política de Privacidade"
      intro="Explicamos de forma clara quais dados coletamos, para qual finalidade legal eles são tratados, como protegemos seus documentos e como exercer seus direitos como titular."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Política de Privacidade", path: "/politica-de-privacidade" },
      ]}
      blocks={[
        {
          heading: "1. Dados coletados e finalidade estrita",
          directAnswer:
            "Coletamos exclusivamente os dados necessários para simulação, identificação profissional (nome, CPF, CRM, e-mail, WhatsApp, CNPJ quando PJ), validação de recebíveis, prevenção a fraudes, análise de crédito e formalização contratual. Jamais solicitamos nem armazenamos prontuários ou dados clínicos de pacientes.",
          paragraphs: [
            "O tratamento fundamenta-se na execução de procedimentos preliminares e contratos solicitados pelo titular, cumprimento de obrigação legal/regulatória, prevenção à fraude e legítimo interesse ou consentimento específico quando aplicável.",
          ],
        },
        {
          heading: "2. Segurança, criptografia e armazenamento privado",
          directAnswer:
            "CPF, dados bancários e credenciais MFA são criptografados em repouso (AES-256-GCM) e trafegam sob TLS/HTTPS. Documentos residem em armazenamento privado S3 com links temporários autenticados, nunca em URLs públicas.",
          paragraphs: [
            "Logs internos mascaram dados pessoais sensíveis. Ferramentas de gravação de sessão ou publicidade nunca são carregadas em telas financeiras, documentais ou painéis autenticados.",
          ],
        },
        {
          heading: "3. Marketing, cookies e consentimento independente",
          directAnswer:
            "Nenhuma solicitação é condicionada ao aceite de publicidade. Nunca enviamos CPF, CRM, e-mail, CNPJ pessoal, valores financeiros ou dados bancários para plataformas de anúncios ou analytics de terceiros.",
          paragraphs: [
            "A medição opcional de navegação pública respeita a escolha de consentimento exibida ao visitante e pode ser revogada a qualquer momento.",
          ],
        },
        {
          heading: "4. Retenção e direitos do titular (art. 18 da LGPD)",
          directAnswer: `Você pode exportar seus dados cadastrais (JSON), revogar consentimentos comerciais ou solicitar retificação/eliminação pelo Painel do Médico (aba Perfil) ou pelo e-mail ${AVELLARI_ENTITY.corporate.dpoEmail}.`,
          paragraphs: [
            "Registros relacionados a contratos formalizados, cessões e lançamentos contábeis obedecem aos prazos legais e regulatórios de guarda obrigatória.",
          ],
        },
      ]}
    />
  );
}
