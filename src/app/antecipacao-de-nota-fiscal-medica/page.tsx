import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Nota Fiscal Médica (NFSe) | Simule Online | Avellari",
  description:
    "Antecipe notas fiscais de serviços médicos (NFSe) emitidas para hospitais, clínicas e cooperativas. Envie PDF ou XML com segurança e transparência na Avellari.",
  path: "/antecipacao-de-nota-fiscal-medica",
});

export default function NotaFiscalMedicaPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-de-nota-fiscal-medica"
      eyebrow="Nota fiscal médica (NFSe)"
      h1="Antecipe sua nota fiscal médica sem burocracia bancária"
      subtitle="Envie o PDF ou XML da sua NFSe médica, revise os dados extraídos automaticamente e receba uma oferta definitiva transparente."
      serviceName="Antecipação de Nota Fiscal Médica (NFSe)"
      serviceType="Originação de cessão de notas fiscais de serviços médicos"
      audience="Médicos PJ e Clínicas Médicas"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação de nota fiscal médica", path: "/antecipacao-de-nota-fiscal-medica" },
      ]}
      sections={[
        {
          heading: "Como funciona a antecipação de NFSe médica?",
          directAnswer:
            "Após emitir a Nota Fiscal de Serviços Eletrônica (NFSe) referente a plantões ou honorários já prestados, você simula o valor na Avellari e anexa o arquivo PDF ou XML diretamente no fluxo.",
          paragraphs: [
            "Quando o arquivo XML da NFSe é enviado, a plataforma lê automaticamente número da nota, valor e CNPJ do tomador para sugerir o preenchimento, sempre sujeito à sua revisão antes do envio.",
          ],
        },
        {
          heading: "Requisitos essenciais para análise da nota fiscal",
          directAnswer:
            "A NFSe deve referir-se a serviços médicos efetivamente concluídos, estar sem cancelamento ou glosa pendente e possuir conta bancária de destino vinculada ao mesmo CNPJ emissor.",
          bullets: [
            "Múltiplas notas fiscais podem ser enviadas juntas na mesma solicitação.",
            "Validação documental feita em ambiente privado criptografado.",
            "Liquidação futura notificada formalmente ao tomador (pagador).",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Antecipação para médicos PJ", href: "/antecipacao-para-medicos-pj", desc: "Regras de titularidade e conta PJ." },
        { label: "Documentos necessários", href: "/documentos-necessarios", desc: "Formatos aceitos (PDF, XML, imagem)." },
        { label: "Fluxo de caixa para médico PJ", href: "/insights/fluxo-de-caixa-medico-pj", desc: "Como conciliar NFSe e impostos." },
        { label: "Calculadora de remuneração líquida", href: "/ferramentas/calculadora-remuneracao-liquida", desc: "Estime seu líquido PJ com premissas." },
      ]}
    />
  );
}
