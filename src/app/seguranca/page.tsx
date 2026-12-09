import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Segurança da Informação, Criptografia e LGPD | Avellari",
  description:
    "Conheça a arquitetura de segurança da Avellari: criptografia AES-256-GCM, cofre privado S3, autenticação com MFA, controle antiduplicidade e direitos LGPD.",
  path: "/seguranca",
});

export default function SegurancaPage() {
  return (
    <EditorialPageTemplate
      path="/seguranca"
      eyebrow="Segurança e Proteção de Dados"
      h1="Segurança bancária e conformidade LGPD em cada etapa"
      intro="Projetamos a Avellari para ser simples por fora e rigorosa por dentro. Seus documentos, CPF, dados bancários e contratos são protegidos por múltiplas camadas técnicas e controles de acesso auditáveis."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Segurança e LGPD", path: "/seguranca" },
      ]}
      blocks={[
        {
          heading: "Proteção de dados sensíveis e documentos",
          directAnswer:
            "CPF, dados bancários e credenciais MFA são criptografados em repouso com AES-256-GCM; documentos comprobatórios residem em bucket S3 estritamente privado e jamais são expostos em URLs públicas.",
          paragraphs: [
            "Cada arquivo enviado passa por validação de tipo MIME, verificação de assinatura binária (magic bytes) e registro de hash criptográfico SHA-256. O download só é autorizado via verificação RBAC + propriedade, gerando acesso temporário autenticado.",
          ],
          bullets: [
            "Tráfego criptografado em trânsito via HTTPS/TLS com cabeçalhos CSP, X-Frame-Options: DENY e nosniff.",
            "Senhas protegidas com scrypt e salt aleatório individual; sessões com cookies HttpOnly e SameSite.",
            "Autenticação em dois fatores (MFA TOTP RFC 6238) obrigatória para toda a equipe administrativa.",
            "Isolamento rigoroso por tenant no Painel das Empresas Médicas.",
            "Razão financeiro de partidas dobradas e trilha de auditoria protegidos contra alteração ou exclusão direta no banco de dados.",
          ],
        },
        {
          heading: "Privacidade, LGPD e marketing responsável",
          directAnswer:
            "Não condicionamos solicitações ao aceite de comunicações publicitárias e nunca transmitimos CPF, CRM, documentos, valores financeiros ou dados bancários para plataformas de anúncios ou gravação de sessão.",
          paragraphs: [
            "Telas financeiras, documentais e painéis autenticados são bloqueados para indexação (noindex) e livres de rastreadores publicitários. Pelo Painel do Médico, o titular pode exportar seus dados em JSON ou registrar solicitações previstas no art. 18 da LGPD.",
          ],
        },
      ]}
    />
  );
}
