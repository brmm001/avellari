import type { Metadata } from "next";
import { SeoLandingTemplate } from "@/components/SeoLandingTemplate";

export const metadata: Metadata = {
  title: "Antecipação de Nota Fiscal Médica",
  description:
    "Antecipe notas fiscais de serviços médicos (NFSe) emitidas contra hospitais, clínicas e empresas de saúde com rapidez e segurança jurídica.",
};

export default function Page() {
  return (
    <SeoLandingTemplate
      config={{
        eyebrow: "Antecipação de nota fiscal médica",
        title: "Antecipe sua nota fiscal médica sem burocracia bancária.",
        subtitle:
          "Envie o PDF ou XML da sua NFSe médica, revise os dados e receba uma oferta definitiva clara para antecipação.",
        paragraphs: [
          "Se sua empresa médica já emitiu a nota fiscal referente a plantões ou honorários executados, você pode solicitar a antecipação diretamente no simulador ao lado.",
          "Nossa estrutura suporta leitura assistida de XML de NFSe para agilizar o preenchimento e revisão segura pela equipe especializada.",
        ],
        bullets: [
          "Upload seguro de NFSe (PDF, imagem ou XML) em cofre privado.",
          "Suporte para múltiplas notas fiscais na mesma operação.",
          "Cessão de crédito formalizada com assinatura eletrônica auditável.",
          "Visualização clara de deságio, IOF e valor líquido antes do aceite.",
        ],
      }}
    />
  );
}
