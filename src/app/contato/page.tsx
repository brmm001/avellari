import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export const metadata: Metadata = buildPageMetadata({
  title: "Contato e Canais Oficiais | Avellari",
  description:
    "Entre em contato com a equipe da Avellari para suporte a médicos, parcerias com hospitais e gestoras de escalas, privacidade LGPD ou imprensa.",
  path: "/contato",
});

export default function ContatoPage() {
  return (
    <EditorialPageTemplate
      path="/contato"
      pageType="ContactPage"
      eyebrow="Canais oficiais"
      h1="Fale com a Avellari"
      intro="Atendimento direto para médicos com solicitações em andamento, hospitais, clínicas, gestoras de escalas, parceiros financeiros e solicitações de privacidade."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Contato", path: "/contato" },
      ]}
      blocks={[
        {
          heading: "Canais de atendimento verificados",
          directAnswer: `Para suporte operacional e dúvidas comerciais, escreva para ${AVELLARI_ENTITY.corporate.publicEmail} ou utilize nosso canal oficial de WhatsApp.`,
          paragraphs: [
            "Por segurança, nunca envie CPF completo, senhas ou documentos pessoais por canais não autenticados. Utilize sempre o link seguro da sua solicitação ou o Painel do Médico.",
          ],
          table: {
            headers: ["Finalidade", "Canal oficial"],
            rows: [
              ["Atendimento a médicos e operações", AVELLARI_ENTITY.corporate.publicEmail],
              ["Parcerias com hospitais, gestoras e funding", AVELLARI_ENTITY.corporate.publicEmail],
              ["Privacidade e exercício de direitos (LGPD)", AVELLARI_ENTITY.corporate.dpoEmail],
              ["Imprensa e solicitações editoriais", AVELLARI_ENTITY.corporate.pressEmail],
            ],
          },
        },
        {
          heading: "Já possui protocolo de solicitação?",
          directAnswer:
            "Acesse diretamente a página Acompanhar solicitação (/acompanhar) para visualizar o status, anexar documentos pendentes ou revisar sua oferta definitiva.",
          paragraphs: [
            "Se preferir iniciar uma nova simulação, o simulador está disponível diretamente na página inicial sem necessidade de cadastro.",
          ],
        },
      ]}
      cta={{ label: "Acompanhar minha solicitação", href: "/acompanhar" }}
    />
  );
}
