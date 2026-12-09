import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Documentos Necessários para Antecipar Plantões Médicos | Avellari",
  description:
    "Lista completa de comprovantes aceitos para antecipação de plantões e honorários médicos (PF e PJ). Nunca solicitamos prontuários ou dados de pacientes.",
  path: "/documentos-necessarios",
});

export default function DocumentosNecessariosPage() {
  return (
    <EditorialPageTemplate
      path="/documentos-necessarios"
      eyebrow="Comprovação segura"
      h1="Quais documentos são necessários para antecipar?"
      intro="Solicitamos apenas os comprovantes administrativos e fiscais necessários para confirmar a realização dos plantões e o valor a receber. Se não estiver com os arquivos no momento, é possível enviar a pré-solicitação e complementar depois."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Documentos necessários", path: "/documentos-necessarios" },
      ]}
      blocks={[
        {
          heading: "Comprovantes aceitos na solicitação",
          directAnswer:
            "Você pode anexar um ou mais arquivos (PDF, JPG, PNG, WEBP ou XML) diretamente pelo celular, câmera ou computador — sem precisar cadastrar cada plantão manualmente.",
          paragraphs: [
            "Quando o médico é vinculado a uma empresa médica parceira que já confirmou os plantões pelo Painel das Empresas, não é necessário reenviar documentos já validados.",
          ],
          table: {
            headers: ["Documento", "Quando utilizar", "Formatos aceitos"],
            rows: [
              ["Nota Fiscal (NFSe)", "Principal comprovante para médicos PJ e clínicas.", "PDF ou XML (com leitura assistida)"],
              ["Demonstrativo de pagamento", "Espelho de produção ou fechamento emitido pelo pagador.", "PDF, JPG, PNG, WEBP"],
              ["Escala de plantões", "Comprovação de plantões realizados e fechados pela unidade.", "PDF, JPG, PNG, WEBP"],
              ["Comprovante de realização", "Confirmação formal da coordenação médica ou sistema de ponto.", "PDF, JPG, PNG, WEBP"],
              ["Contrato de prestação", "Apoia validação de prazo de repasse e partes contratantes.", "PDF"],
            ],
          },
        },
        {
          heading: "O que NUNCA deve ser enviado",
          directAnswer:
            "Jamais anexe prontuários, laudos clínicos, prescrições, exames ou qualquer dado identificável de pacientes.",
          paragraphs: [
            "Em respeito ao Código de Ética Médica (CFM) e à LGPD, a análise da Avellari é estritamente administrativo-financeira e não trata dados de saúde de pacientes.",
          ],
        },
      ]}
    />
  );
}
