import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Simulador de Antecipação de Plantões Médicos Online | Avellari",
  description:
    "Simule online quanto você pode receber antecipando seus plantões e honorários médicos. Cálculo transparente conectado às regras vigentes sem cadastro prévio.",
  path: "/simulador",
});

export default function SimuladorPage() {
  return (
    <CommercialPageTemplate
      path="/simulador"
      eyebrow="Simulador conectado ao motor financeiro"
      h1="Simulador de antecipação de plantões e honorários médicos"
      subtitle="Informe quanto você tem para receber e quando receberia. Veja imediatamente a estimativa de deságio, tributos e valor líquido."
      serviceName="Simulador Online de Antecipação Médica"
      serviceType="Simulação de antecipação de recebíveis médicos"
      audience="Médicos PF e PJ no Brasil"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Ferramentas", path: "/ferramentas" },
        { name: "Simulador", path: "/simulador" },
      ]}
      sections={[
        {
          heading: "Como o simulador da Avellari calcula o valor líquido?",
          directAnswer:
            "O simulador consulta em tempo real as regras financeiras versionadas do backend, aplicando deságio linear pro-rata em base comercial de 30 dias com precisão inteira em centavos e estimativa de IOF.",
          table: {
            headers: ["Item exibido", "Significado"],
            rows: [
              ["Valor dos seus plantões", "Soma nominal dos honorários ou notas fiscais já realizados."],
              ["Data prevista de pagamento", "Vencimento original informado pelo hospital, clínica ou cooperativa."],
              ["Deságio estimado", "Custo financeiro proporcional ao prazo em dias até o vencimento."],
              ["Demais custos estimados", "Estimativa de tributos (IOF) e eventual tarifa quando aplicável."],
              ["Você poderá receber", "Valor líquido estimado antes da validação final do recebível e pagador."],
            ],
          },
        },
        {
          heading: "Limitações e transparência da simulação",
          directAnswer:
            "Os números exibidos são estimativas educativas e pré-operacionais. A oferta definitiva pode variar conforme o risco do hospital pagador, a confirmação dos documentos e as condições do parceiro financeiro.",
          paragraphs: [
            "Nenhuma informação financeira digitada no simulador é enviada para plataformas de publicidade.",
          ],
        },
      ]}
      relatedLinks={[
        { label: "Taxas e condições", href: "/taxas-e-condicoes", desc: "Veja a tabela vigente e regras de cálculo." },
        { label: "Calculadora de deságio", href: "/ferramentas/calculadora-desagio", desc: "Simule taxas customizadas livremente." },
        { label: "Comparador de custo", href: "/ferramentas/comparador-custo-antecipacao", desc: "Compare duas propostas lado a lado." },
        { label: "Como funciona", href: "/como-funciona", desc: "Entenda todas as etapas da operação." },
      ]}
    />
  );
}
