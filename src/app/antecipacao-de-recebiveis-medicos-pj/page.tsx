import type { Metadata } from "next";
import { SeoLandingTemplate } from "@/components/SeoLandingTemplate";

export const metadata: Metadata = {
  title: "Antecipação de Recebíveis para Médicos PJ",
  description:
    "Solução digital de antecipação de recebíveis para médicos pessoa jurídica (PJ): antecipe notas fiscais e honorários de plantões realizados.",
};

export default function Page() {
  return (
    <SeoLandingTemplate
      config={{
        eyebrow: "Recebíveis para médicos PJ",
        title: "Inteligência financeira para médicos que atuam como PJ.",
        subtitle:
          "Antecipe recebíveis emitidos pela sua pessoa jurídica médica com conferência de titularidade CNPJ e transparência total nos custos.",
        paragraphs: [
          "Médicos PJ enfrentam descasamento frequente entre o cumprimento dos plantões, a emissão da nota fiscal, o pagamento de tributos e o recebimento efetivo do hospital ou empresa terceirizadora.",
          "Com a Avellari, sua PJ simula em segundos, envia múltiplos recebíveis de uma só vez e recebe o valor líquido diretamente na conta bancária titular do seu CNPJ.",
        ],
        bullets: [
          "Recebimento exclusivo em conta de titularidade do CNPJ cadastrado.",
          "Possibilidade de antecipar várias notas ou escalas juntas.",
          "Sem contratos amarrados nem exigência de reciprocidade bancária.",
          "Histórico organizado no Painel do Médico para controle contábil.",
        ],
      }}
    />
  );
}
