import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { editorialArticles } from "@/db/schema";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import {
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";
import { INSIGHTS_ARTICLES, INSIGHTS_CATEGORIES } from "@/lib/insights-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Avellari Insights — Finanças Médicas, Plantões e Recebíveis",
  description:
    "Central editorial especializada em antecipação de plantões, honorários médicos, gestão de médicos PJ, atrasos hospitalares e cessão de crédito com fontes primárias.",
  path: "/insights",
});

export default async function InsightsHubPage() {
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Avellari Insights", path: "/insights" },
  ];

  // Combine curated articles with any PUBLISHED CMS articles in Postgres
  const allCards: Array<{
    slug: string;
    title: string;
    summary: string;
    category: string;
    publishedAt: string;
    reviewedAt: string;
  }> = INSIGHTS_ARTICLES.map((a) => ({
    slug: a.slug,
    title: a.title,
    summary: a.summary,
    category: a.category,
    publishedAt: a.publishedAt,
    reviewedAt: a.reviewedAt,
  }));

  try {
    const cmsPublished = await db
      .select()
      .from(editorialArticles)
      .where(eq(editorialArticles.status, "PUBLISHED"))
      .orderBy(desc(editorialArticles.publishedAt))
      .limit(50);
    for (const c of cmsPublished) {
      if (!allCards.some((x) => x.slug === c.slug)) {
        allCards.unshift({
          slug: c.slug,
          title: c.title,
          summary: c.summary,
          category: c.category,
          publishedAt: (c.publishedAt || c.createdAt).toISOString().slice(0, 10),
          reviewedAt: (c.reviewedAt || c.updatedAt).toISOString().slice(0, 10),
        });
      }
    }
  } catch {
    // Fallback cleanly to curated registry
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: "/insights",
            name: "Avellari Insights — Finanças e Recebíveis Médicos",
            description:
              "Artigos, guias práticos e análises sobre antecipação de plantões, fluxo de caixa médico PJ e cessão de recebíveis.",
            pageType: "CollectionPage",
            datePublished: "2026-12-09",
            dateModified: "2026-12-09",
            breadcrumb,
          }),
        ])}
      />
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Breadcrumbs items={breadcrumb} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
              Avellari Insights
            </p>
            <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
              Finanças médicas e recebíveis profissionais
            </h1>
            <p className="mt-3 max-w-2xl text-base text-[#55615D]">
              Conteúdos estruturados com fontes primárias (Código Civil, Receita
              Federal, CVM, Banco Central e CFM), metodologia transparente e
              foco prático para médicos e gestores de saúde.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#12382F]">
            <Link href="/glossario" className="border border-[#12382F]/25 px-3.5 py-2">
              Glossário (24 termos)
            </Link>
            <Link href="/pesquisas" className="border border-[#12382F]/25 px-3.5 py-2">
              Avellari Research
            </Link>
            <Link href="/rss.xml" className="border border-[#12382F]/25 px-3.5 py-2">
              RSS
            </Link>
          </div>
        </div>

        {/* Category anchors */}
        <div className="mt-6 flex flex-wrap gap-2 border-y border-[#12382F]/12 py-3 text-xs">
          {INSIGHTS_CATEGORIES.map((cat) => (
            <span
              key={cat}
              className="border border-[#12382F]/15 bg-[#FFFFFF] px-3 py-1 text-[#12382F]"
            >
              {cat}
            </span>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allCards.map((art) => (
            <Link
              key={art.slug}
              href={`/insights/${art.slug}`}
              className="flex flex-col justify-between border border-[#12382F]/14 bg-[#FFFFFF] p-6 transition-colors hover:border-[#12382F]"
            >
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C4A875]">
                  {art.category}
                </span>
                <h2 className="font-editorial mt-2 text-2xl font-semibold leading-snug text-[#12382F]">
                  {art.title}
                </h2>
                <p className="mt-2.5 text-xs leading-relaxed text-[#55615D]">
                  {art.summary}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#12382F]/10 pt-3 text-[11px] text-[#55615D]">
                <span>Atualizado em {art.reviewedAt}</span>
                <span className="font-semibold text-[#12382F]">Ler guia →</span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 border-t border-[#12382F]/12 pt-6 text-xs text-[#55615D] flex flex-wrap gap-4">
          <Link href="/equipe-editorial" className="underline text-[#12382F]">
            Sobre nossa Equipe Editorial
          </Link>
          <Link href="/politica-editorial" className="underline text-[#12382F]">
            Política Editorial e checagem factual
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
