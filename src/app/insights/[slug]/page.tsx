import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { editorialArticles } from "@/db/schema";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { JsonLd } from "@/components/JsonLd";
import {
  buildArticleSchema,
  buildFaqSchema,
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";
import {
  getInsightBySlug,
  INSIGHTS_ARTICLES,
  type InsightArticle,
} from "@/lib/insights-data";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";
import { FREE_TOOLS } from "@/lib/tools-data";

export const dynamic = "force-dynamic";

async function resolveArticle(slug: string): Promise<{
  staticArticle?: InsightArticle;
  cmsArticle?: typeof editorialArticles.$inferSelect;
} | null> {
  const staticMatch = getInsightBySlug(slug);
  if (staticMatch) return { staticArticle: staticMatch };

  try {
    const rows = await db
      .select()
      .from(editorialArticles)
      .where(
        and(
          eq(editorialArticles.slug, slug),
          eq(editorialArticles.status, "PUBLISHED")
        )
      )
      .limit(1);
    if (rows[0]) return { cmsArticle: rows[0] };
  } catch {
    return null;
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveArticle(slug);
  if (!resolved) return {};

  if (resolved.staticArticle) {
    const a = resolved.staticArticle;
    return buildPageMetadata({
      title: a.metaTitle,
      description: a.metaDescription,
      path: `/insights/${a.slug}`,
      type: "article",
      publishedTime: `${a.publishedAt}T12:00:00Z`,
      modifiedTime: `${a.reviewedAt}T12:00:00Z`,
    });
  }

  const c = resolved.cmsArticle!;
  return buildPageMetadata({
    title: c.metaTitle || `${c.title} | Avellari Insights`,
    description: c.metaDescription || c.summary,
    path: `/insights/${c.slug}`,
    type: "article",
    publishedTime: (c.publishedAt || c.createdAt).toISOString(),
    modifiedTime: (c.reviewedAt || c.updatedAt).toISOString(),
  });
}

export default async function InsightArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await resolveArticle(slug);
  if (!resolved) notFound();

  if (resolved.cmsArticle && !resolved.staticArticle) {
    const c = resolved.cmsArticle;
    const path = `/insights/${c.slug}`;
    const pubIso = (c.publishedAt || c.createdAt).toISOString().slice(0, 10);
    const revIso = (c.reviewedAt || c.updatedAt).toISOString().slice(0, 10);
    const breadcrumb = [
      { name: "Início", path: "/" },
      { name: "Avellari Insights", path: "/insights" },
      { name: c.title, path },
    ];
    return (
      <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
        <JsonLd
          data={buildGraphJsonLd([
            buildWebPageSchema({
              path,
              name: c.title,
              description: c.summary,
              datePublished: pubIso,
              dateModified: revIso,
              breadcrumb,
            }),
            buildArticleSchema({
              path,
              headline: c.title,
              description: c.summary,
              datePublished: pubIso,
              dateModified: revIso,
              category: c.category,
              authorName: c.authorName,
              reviewerName: c.reviewerName,
            }),
          ])}
        />
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
          <Breadcrumbs items={breadcrumb} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C4A875]">
            {c.category}
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-5xl">
            {c.title}
          </h1>
          <p className="mt-4 text-base text-[#55615D]">{c.summary}</p>
          <div className="mt-4 flex flex-wrap gap-4 border-y border-[#12382F]/12 py-3 text-xs text-[#55615D]">
            <span>Autor: {c.authorName}</span>
            {c.reviewerName && <span>Revisor: {c.reviewerName}</span>}
            <span>Publicado: {pubIso}</span>
            <span>Revisado: {revIso}</span>
          </div>
          <article className="mt-8 space-y-4 whitespace-pre-wrap text-sm leading-relaxed text-[#171B1D] bg-[#FFFFFF] border border-[#12382F]/12 p-6 sm:p-8">
            {c.contentMarkdown}
          </article>
          {c.sourcesJson.length > 0 && (
            <section className="mt-8 border-t border-[#12382F]/14 pt-6 text-xs">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Referências e fontes
              </h2>
              <ul className="mt-3 space-y-1.5 text-[#55615D]">
                {c.sourcesJson.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline text-[#12382F]">
                      {s.title}
                    </a>{" "}
                    — {s.publisher}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  const art = resolved.staticArticle!;
  const path = `/insights/${art.slug}`;
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Avellari Insights", path: "/insights" },
    { name: art.title, path },
  ];

  const schemaNodes: Array<Record<string, unknown>> = [
    buildWebPageSchema({
      path,
      name: art.title,
      description: art.summary,
      datePublished: art.publishedAt,
      dateModified: art.reviewedAt,
      breadcrumb,
    }),
    buildArticleSchema({
      path,
      headline: art.title,
      description: art.summary,
      datePublished: art.publishedAt,
      dateModified: art.reviewedAt,
      category: art.category,
      authorName: art.authorName,
    }),
  ];
  if (art.faq && art.faq.length > 0) {
    schemaNodes.push(buildFaqSchema(art.faq));
  }

  const relatedArticles = INSIGHTS_ARTICLES.filter((x) =>
    art.relatedSlugs.includes(x.slug)
  );
  const relatedGlossary = GLOSSARY_TERMS.filter((g) =>
    art.glossarySlugs.includes(g.slug)
  );
  const relatedTool = FREE_TOOLS.find((t) => t.path === art.toolPath);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd data={buildGraphJsonLd(schemaNodes)} />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />

        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          {art.category} · {art.readingMinutes} min de leitura
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold leading-[1.08] text-[#12382F] sm:text-5xl">
          {art.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#55615D]">
          {art.summary}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-[#12382F]/14 py-3 text-xs text-[#55615D]">
          <span>
            Autor:{" "}
            <Link href="/equipe-editorial" className="underline text-[#12382F]">
              {art.authorName}
            </Link>
          </span>
          <span>Publicado em: {art.publishedAt}</span>
          <span>Última revisão: {art.reviewedAt}</span>
          <Link href="/politica-editorial" className="underline">
            Política editorial
          </Link>
        </div>

        {art.reviewerNote && (
          <div className="mt-5 border-l-2 border-[#C4A875] bg-[#FFFFFF] px-4 py-3 text-xs text-[#55615D]">
            {art.reviewerNote}
          </div>
        )}

        <article className="mt-8 space-y-10">
          {art.sections.map((sec) => (
            <section
              key={sec.heading}
              className="border-b border-[#12382F]/12 pb-8 last:border-b-0"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#12382F] sm:text-3xl">
                {sec.heading}
              </h2>
              <p className="mt-3 border-l-2 border-[#12382F] bg-[#FFFFFF] px-4 py-3 text-sm font-medium leading-relaxed text-[#171B1D]">
                {sec.directAnswer}
              </p>
              {sec.paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="mt-3 text-sm leading-relaxed text-[#55615D]"
                >
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="mt-4 space-y-2 text-sm text-[#171B1D]/85">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex gap-2.5">
                      <span className="font-semibold text-[#C4A875]">—</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {sec.table && (
                <div className="mt-4 overflow-x-auto border border-[#12382F]/14 bg-[#FFFFFF]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#12382F] text-[#F4F1EA]">
                      <tr>
                        {sec.table.headers.map((h) => (
                          <th key={h} className="px-3.5 py-2.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#12382F]/10">
                      {sec.table.rows.map((r, ri) => (
                        <tr key={ri}>
                          {r.map((c, ci) => (
                            <td key={ci} className="px-3.5 py-2.5 text-[#171B1D]">
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </article>

        {art.faq && art.faq.length > 0 && (
          <section className="mt-10 border border-[#12382F]/14 bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
              Perguntas frequentes deste guia
            </h2>
            <div className="mt-3">
              <FaqAccordion items={art.faq} />
            </div>
          </section>
        )}

        {/* Contextual CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 bg-[#12382F] p-6 text-[#F4F1EA]">
          <div>
            <p className="font-editorial text-2xl font-semibold text-[#FFFFFF]">
              Quer aplicar na prática com seus plantões?
            </p>
            <p className="mt-1 text-xs text-[#F4F1EA]/75">
              Simule na Avellari em segundos, sem criar conta previamente.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={art.commercialPath}
              className="bg-[#C4A875] px-5 py-3 text-xs font-semibold text-[#0B241E]"
            >
              {art.commercialCtaLabel}
            </Link>
            {relatedTool && (
              <Link
                href={relatedTool.path}
                className="border border-[#F4F1EA]/30 px-4 py-3 text-xs text-[#F4F1EA]"
              >
                Usar {relatedTool.shortName}
              </Link>
            )}
          </div>
        </div>

        {/* Automatic Internal Linking: Sources + Glossary + Cluster Siblings */}
        <section className="mt-10 grid gap-6 border-t border-[#12382F]/14 pt-8 md:grid-cols-2 text-xs">
          <div>
            <h2 className="font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Fontes primárias consultadas
            </h2>
            <ul className="mt-3 space-y-2 text-[#55615D]">
              {art.sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#12382F] underline"
                  >
                    {s.title}
                  </a>{" "}
                  — {s.publisher}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Termos do glossário e leituras do cluster
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {relatedGlossary.map((g) => (
                <Link
                  key={g.slug}
                  href={`/glossario#${g.slug}`}
                  className="border border-[#12382F]/20 bg-[#FFFFFF] px-2.5 py-1 text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                >
                  {g.term}
                </Link>
              ))}
            </div>
            <ul className="mt-4 space-y-2">
              {relatedArticles.map((ra) => (
                <li key={ra.slug}>
                  <Link
                    href={`/insights/${ra.slug}`}
                    className="font-semibold text-[#12382F] underline"
                  >
                    {ra.title} →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
