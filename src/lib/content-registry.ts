import { FREE_TOOLS } from "@/lib/tools-data";
import { GLOSSARY_LAST_UPDATED } from "@/lib/glossary-data";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";

export interface PublicUrlEntry {
  path: string;
  title: string;
  sitemapCategory: "commercial" | "insights" | "tools" | "glossary";
  lastmod: string; // Real explicit ISO date YYYY-MM-DD — NEVER new Date() on every deploy!
  changefreq: "weekly" | "monthly" | "yearly";
  priority: number;
  linkedFrom: string[];
}

export const COMMERCIAL_AND_TRUST_URLS: PublicUrlEntry[] = [
  { path: "/", title: "Antecipação de Plantões Médicos | Simule Online | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "weekly", priority: 1.0, linkedFrom: ["header", "footer"] },
  { path: "/como-funciona", title: "Como Funciona a Antecipação de Plantões Médicos | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["header", "footer", "/"] },
  { path: "/antecipacao-de-honorarios-medicos", title: "Antecipação de Honorários Médicos | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["footer", "/"] },
  { path: "/antecipacao-de-recebiveis-medicos", title: "Antecipação de Recebíveis Médicos | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["footer", "/"] },
  { path: "/antecipacao-de-nota-fiscal-medica", title: "Antecipação de Nota Fiscal Médica (NFSe) | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["footer", "/"] },
  { path: "/antecipacao-para-medicos-pj", title: "Antecipação de Recebíveis para Médicos PJ | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["footer", "/"] },
  { path: "/antecipacao-para-medicos-autonomos", title: "Antecipação para Médicos Autônomos (PF) | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.85, linkedFrom: ["footer", "/"] },
  { path: "/antecipacao-para-empresas-medicas", title: "Antecipação para Empresas Médicas | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.9, linkedFrom: ["header", "footer", "/"] },
  { path: "/para-hospitais", title: "Antecipação Facultativa para Hospitais | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.85, linkedFrom: ["footer", "/antecipacao-para-empresas-medicas"] },
  { path: "/para-gestoras-de-plantoes", title: "Solução para Gestoras de Plantões e Escalas Médicas | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.85, linkedFrom: ["footer", "/antecipacao-para-empresas-medicas"] },
  { path: "/taxas-e-condicoes", title: "Taxas, Deságio e Condições de Antecipação | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.85, linkedFrom: ["footer", "/"] },
  { path: "/documentos-necessarios", title: "Documentos Necessários para Antecipar Plantões | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.8, linkedFrom: ["footer", "/como-funciona"] },
  { path: "/seguranca", title: "Segurança da Informação e LGPD | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.8, linkedFrom: ["footer", "/"] },
  { path: "/perguntas-frequentes", title: "Perguntas Frequentes sobre Antecipação Médica | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.85, linkedFrom: ["header", "footer", "/"] },
  { path: "/sobre", title: "Sobre a Avellari — Inteligência Financeira para Médicos", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.8, linkedFrom: ["footer"] },
  { path: "/contato", title: "Contato e Canais Oficiais | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.75, linkedFrom: ["footer"] },
  { path: "/equipe-editorial", title: "Equipe Editorial e Especialistas | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.7, linkedFrom: ["footer", "/insights"] },
  { path: "/politica-editorial", title: "Política Editorial e Verificação Factual | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "yearly", priority: 0.7, linkedFrom: ["footer", "/equipe-editorial"] },
  { path: "/transparencia", title: "Transparência, Modelo Operacional e Governança | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.8, linkedFrom: ["footer", "/sobre"] },
  { path: "/imprensa", title: "Imprensa e Press Kit Institucional | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.65, linkedFrom: ["footer", "/sobre"] },
  { path: "/regioes", title: "Atuação Regional — PR, SC, RS, SP e Brasil | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "monthly", priority: 0.7, linkedFrom: ["footer", "/sobre"] },
  { path: "/politica-de-privacidade", title: "Política de Privacidade (LGPD) | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "yearly", priority: 0.5, linkedFrom: ["footer"] },
  { path: "/termos-de-uso", title: "Termos de Uso e Condições Operacionais | Avellari", sitemapCategory: "commercial", lastmod: "2026-12-09", changefreq: "yearly", priority: 0.5, linkedFrom: ["footer"] },
];

export function getAllStaticPublicUrls(): PublicUrlEntry[] {
  const toolEntries: PublicUrlEntry[] = [
    {
      path: "/ferramentas",
      title: "Ferramentas Financeiras Gratuitas para Médicos | Avellari",
      sitemapCategory: "tools",
      lastmod: "2026-12-09",
      changefreq: "monthly",
      priority: 0.85,
      linkedFrom: ["footer", "/"],
    },
    ...FREE_TOOLS.map((t) => ({
      path: t.path,
      title: t.metaTitle,
      sitemapCategory: "tools" as const,
      lastmod: t.updatedAt,
      changefreq: "monthly" as const,
      priority: t.path === "/simulador" ? 0.95 : 0.8,
      linkedFrom: ["/ferramentas", t.relatedCommercialPath],
    })),
  ];

  const insightEntries: PublicUrlEntry[] = [
    {
      path: "/insights",
      title: "Avellari Insights — Central de Finanças e Recebíveis Médicos",
      sitemapCategory: "insights",
      lastmod: "2026-12-09",
      changefreq: "weekly",
      priority: 0.85,
      linkedFrom: ["footer", "/"],
    },
    {
      path: "/pesquisas",
      title: "Avellari Research — Pesquisas e Dados sobre Finanças Médicas",
      sitemapCategory: "insights",
      lastmod: "2026-12-09",
      changefreq: "monthly",
      priority: 0.75,
      linkedFrom: ["footer", "/insights"],
    },
    ...INSIGHTS_ARTICLES.map((a) => ({
      path: `/insights/${a.slug}`,
      title: a.metaTitle,
      sitemapCategory: "insights" as const,
      lastmod: a.reviewedAt,
      changefreq: "monthly" as const,
      priority: 0.8,
      linkedFrom: ["/insights", a.commercialPath],
    })),
  ];

  const glossaryEntries: PublicUrlEntry[] = [
    {
      path: "/glossario",
      title: "Glossário Financeiro Médico — 24 Termos Essenciais | Avellari",
      sitemapCategory: "glossary",
      lastmod: GLOSSARY_LAST_UPDATED,
      changefreq: "monthly",
      priority: 0.8,
      linkedFrom: ["footer", "/insights"],
    },
  ];

  return [
    ...COMMERCIAL_AND_TRUST_URLS,
    ...toolEntries,
    ...insightEntries,
    ...glossaryEntries,
  ];
}

export function detectOrphanUrls(entries: PublicUrlEntry[]): PublicUrlEntry[] {
  return entries.filter((e) => e.path !== "/" && e.linkedFrom.length === 0);
}
