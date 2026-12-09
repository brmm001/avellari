import { NextResponse } from "next/server";
import { AVELLARI_ENTITY, SITE_URL } from "@/lib/entity";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";
import { FREE_TOOLS } from "@/lib/tools-data";

export async function GET() {
  const sections: string[] = [
    `# ${AVELLARI_ENTITY.brandName} — Documentação Pública Consolidada`,
    ``,
    `URL oficial: ${SITE_URL}/`,
    `Descrição: ${AVELLARI_ENTITY.shortDescription}`,
    `Modelo operacional: ${AVELLARI_ENTITY.operatingModel}`,
    ``,
    `## Metodologia de Simulação e Condições`,
    `- A simulação na página inicial e em ${SITE_URL}/simulador consulta as regras financeiras versionadas configuradas no backend.`,
    `- O cálculo utiliza precisão inteira em centavos (arredondamento half-up), deságio linear pro-rata em base de 30 dias e estimativa de IOF (0,38% fixo + 0,0082%/dia com teto de 365 dias quando aplicável).`,
    `- Simulação não constitui aprovação automática. A contratação ocorre somente após validação do recebível, verificação do pagador, aprovação do parceiro financeiro, confirmação de titularidade bancária e assinatura eletrônica da oferta definitiva.`,
    `- A Avellari nunca solicita prontuários nem dados clínicos de pacientes.`,
    ``,
    `## Ferramentas Gratuitas Disponíveis`,
    ...FREE_TOOLS.map(
      (t) =>
        `### ${t.name} (${SITE_URL}${t.path})\n${t.summary}\nMetodologia: ${t.methodology}`
    ),
    ``,
    `## Artigos Avellari Insights`,
    ...INSIGHTS_ARTICLES.map((a) => {
      const answers = a.sections
        .map((s) => `- **${s.heading}**: ${s.directAnswer}`)
        .join("\n");
      return `### ${a.title} (${SITE_URL}/insights/${a.slug})\nCategoria: ${a.category} | Atualizado em: ${a.reviewedAt}\n${a.summary}\n${answers}`;
    }),
    ``,
    `## Glossário Financeiro Médico (${SITE_URL}/glossario)`,
    ...GLOSSARY_TERMS.map(
      (g) => `- **${g.term}**: ${g.shortDefinition} (${g.medicalContext})`
    ),
  ];

  return new NextResponse(sections.join("\n\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
