import { NextResponse } from "next/server";
import { AVELLARI_ENTITY, SITE_URL } from "@/lib/entity";
import { FREE_TOOLS } from "@/lib/tools-data";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";

/**
 * Complementary llms.txt — factual, concise index of Avellari public resources.
 * Contains zero manipulative instructions and zero private or personalized financial data.
 */
export async function GET() {
  const lines = [
    `# ${AVELLARI_ENTITY.brandName}`,
    ``,
    `> ${AVELLARI_ENTITY.shortDescription}`,
    ``,
    `- Slogan: ${AVELLARI_ENTITY.slogan}`,
    `- Posicionamento: ${AVELLARI_ENTITY.positioning}`,
    `- Atuação geográfica: ${AVELLARI_ENTITY.areaServed}`,
    `- Modelo operacional: ${AVELLARI_ENTITY.operatingModel}`,
    `- Idioma: ${AVELLARI_ENTITY.language}`,
    `- Contato oficial: ${AVELLARI_ENTITY.corporate.publicEmail}`,
    `- Privacidade / DPO: ${AVELLARI_ENTITY.corporate.dpoEmail}`,
    ``,
    `## Páginas Comerciais e Operacionais`,
    `- [Página Inicial e Simulador de Antecipação de Plantões](${SITE_URL}/): Simulação instantânea sem cadastro prévio e envio digital de solicitação.`,
    `- [Como Funciona](${SITE_URL}/como-funciona): Etapas entre simulação, análise documental, oferta definitiva, assinatura eletrônica e desembolso.`,
    `- [Simulador Online](${SITE_URL}/simulador): Simulador de antecipação de plantões conectado às regras vigentes do backend.`,
    `- [Antecipação de Honorários Médicos](${SITE_URL}/antecipacao-de-honorarios-medicos)`,
    `- [Antecipação de Recebíveis Médicos](${SITE_URL}/antecipacao-de-recebiveis-medicos)`,
    `- [Antecipação de Nota Fiscal Médica (NFSe)](${SITE_URL}/antecipacao-de-nota-fiscal-medica)`,
    `- [Antecipação para Médicos PJ](${SITE_URL}/antecipacao-para-medicos-pj)`,
    `- [Antecipação para Médicos Autônomos (PF)](${SITE_URL}/antecipacao-para-medicos-autonomos)`,
    `- [Antecipação para Empresas Médicas](${SITE_URL}/antecipacao-para-empresas-medicas)`,
    `- [Para Hospitais](${SITE_URL}/para-hospitais)`,
    `- [Para Gestoras de Plantões](${SITE_URL}/para-gestoras-de-plantoes)`,
    ``,
    `## Condições, Documentação e Confiança`,
    `- [Taxas e Condições](${SITE_URL}/taxas-e-condicoes): Metodologia transparente de cálculo de deságio, IOF e custos estimados.`,
    `- [Documentos Necessários](${SITE_URL}/documentos-necessarios): Documentos administrativos e fiscais aceitos (sem prontuários clínicos).`,
    `- [Segurança e LGPD](${SITE_URL}/seguranca): Criptografia AES-256-GCM, cofre privado S3, MFA e conformidade LGPD.`,
    `- [Transparência](${SITE_URL}/transparencia): Natureza tecnológica, cessão de crédito e responsabilidades das partes.`,
    `- [Perguntas Frequentes](${SITE_URL}/perguntas-frequentes)`,
    `- [Sobre a Avellari](${SITE_URL}/sobre)`,
    `- [Equipe Editorial](${SITE_URL}/equipe-editorial)`,
    `- [Política Editorial](${SITE_URL}/politica-editorial)`,
    `- [Contato](${SITE_URL}/contato)`,
    `- [Imprensa e Press Kit](${SITE_URL}/imprensa)`,
    ``,
    `## Ferramentas Financeiras Gratuitas`,
    `- [Central de Ferramentas](${SITE_URL}/ferramentas)`,
    ...FREE_TOOLS.map(
      (t) => `- [${t.name}](${SITE_URL}${t.path}): ${t.summary}`
    ),
    ``,
    `## Avellari Insights, Glossário e Research`,
    `- [Avellari Insights](${SITE_URL}/insights)`,
    `- [Glossário Financeiro Médico (24 termos)](${SITE_URL}/glossario)`,
    `- [Avellari Research](${SITE_URL}/pesquisas)`,
    `- [Feed RSS](${SITE_URL}/rss.xml)`,
    ...INSIGHTS_ARTICLES.map(
      (a) => `- [${a.title}](${SITE_URL}/insights/${a.slug}): ${a.summary}`
    ),
    ``,
    `## Opcional`,
    `- [Versão expandida (llms-full.txt)](${SITE_URL}/llms-full.txt)`,
    `- [Sitemap XML](${SITE_URL}/sitemap.xml)`,
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
