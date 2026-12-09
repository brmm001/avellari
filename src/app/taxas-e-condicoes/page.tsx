import type { Metadata } from "next";
import { EditorialPageTemplate } from "@/components/EditorialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";
import { getActivePricingRule } from "@/lib/pricing-service";
import { formatBRL } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Taxas, Deságio e Condições de Antecipação Médica | Avellari",
  description:
    "Confira como o deságio e os tributos são calculados na Avellari, quais parâmetros influenciam a taxa e consulte a tabela de referência vigente no motor financeiro.",
  path: "/taxas-e-condicoes",
});

export default async function TaxasECondicoesPage() {
  let ruleInfo: {
    versionNumber: number;
    minAmount: string;
    maxAmount: string;
    minDays: number;
    maxDays: number;
    iofFixedPct: string;
    iofDailyPct: string;
    opFee: string;
    tiers: Array<{ maxDays: number; monthlyRateBps: number }>;
  } = {
    versionNumber: 1,
    minAmount: "R$ 500,00",
    maxAmount: "R$ 500.000,00",
    minDays: 5,
    maxDays: 120,
    iofFixedPct: "0,38%",
    iofDailyPct: "0,0082%",
    opFee: "R$ 0,00",
    tiers: [
      { maxDays: 15, monthlyRateBps: 210 },
      { maxDays: 30, monthlyRateBps: 225 },
      { maxDays: 45, monthlyRateBps: 235 },
      { maxDays: 60, monthlyRateBps: 245 },
      { maxDays: 90, monthlyRateBps: 260 },
      { maxDays: 120, monthlyRateBps: 275 },
    ],
  };

  try {
    const active = await getActivePricingRule();
    ruleInfo = {
      versionNumber: active.versionNumber,
      minAmount: formatBRL(active.minAmountCents),
      maxAmount: formatBRL(active.maxAmountCents),
      minDays: active.minTermDays,
      maxDays: active.maxTermDays,
      iofFixedPct: `${(active.iofFixedBps / 100).toFixed(2).replace(".", ",")}%`,
      iofDailyPct: `${(active.iofDailyMicros / 10_000).toFixed(4).replace(".", ",")}%`,
      opFee: formatBRL(active.operationalFeeCents),
      tiers: active.termRatesJson,
    };
  } catch {
    // Fallback display if DB unavailable during static inspection
  }

  return (
    <EditorialPageTemplate
      path="/taxas-e-condicoes"
      eyebrow={`Motor Financeiro Vigente · Versão v${ruleInfo.versionNumber}`}
      h1="Taxas, deságio e metodologia de cálculo"
      intro="Na Avellari, todas as simulações consultam diretamente a tabela versionada vigente no backend. Veja abaixo os parâmetros atuais de referência, como o cálculo funciona e o que influencia a oferta definitiva."
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Taxas e condições", path: "/taxas-e-condicoes" },
      ]}
      blocks={[
        {
          heading: "Tabela de referência vigente para simulação",
          directAnswer: `As faixas abaixo correspondem exatamente à versão v${ruleInfo.versionNumber} ativa no motor de precificação da Avellari para simulações entre ${ruleInfo.minAmount} e ${ruleInfo.maxAmount}, com prazos de ${ruleInfo.minDays} a ${ruleInfo.maxDays} dias.`,
          paragraphs: [
            "Nenhuma alteração futura de taxas modifica retroativamente ofertas já aceitas ou operações contratadas, pois cada operação preserva permanentemente a versão de precificação utilizada.",
          ],
          table: {
            headers: ["Prazo até vencimento", "Taxa mensal de referência (simulação)"],
            rows: ruleInfo.tiers.map((t) => [
              `Até ${t.maxDays} dias`,
              `${(t.monthlyRateBps / 100).toFixed(2).replace(".", ",")}% ao mês (base linear 30 dias)`,
            ]),
          },
        },
        {
          heading: "Fórmula exata de cálculo e tributos estimados",
          directAnswer:
            "O deságio estimado é calculado proporcionalmente aos dias até o vencimento (Valor Nominal × Taxa Mensal × Dias / 30), com aritmética inteira em centavos e arredondamento half-up, somado à estimativa de IOF quando aplicável.",
          paragraphs: [
            `Na tabela vigente, a estimativa de tributos considera IOF de referência de ${ruleInfo.iofFixedPct} fixo mais ${ruleInfo.iofDailyPct} ao dia (limitado a 365 dias) e tarifa operacional configurada em ${ruleInfo.opFee}.`,
            "Pagadores homologados ou parceiros financeiros específicos podem possuir condições diferenciadas, sempre detalhadas na oferta definitiva antes da assinatura.",
          ],
        },
        {
          heading: "O que determina a condição definitiva?",
          directAnswer:
            "A taxa final da oferta definitiva depende da validação documental do recebível, do perfil de risco e histórico de pagamento do hospital/empresa pagadora, do prazo exato até o vencimento e das condições do parceiro financeiro adquirente.",
          paragraphs: [
            "Você nunca assume compromisso ao simular ou enviar uma solicitação. A contratação só se formaliza se você concordar expressamente com os valores finais apresentados na oferta definitiva.",
          ],
        },
      ]}
      cta={{ label: "Simular com a tabela vigente", href: "/simulador" }}
    />
  );
}
