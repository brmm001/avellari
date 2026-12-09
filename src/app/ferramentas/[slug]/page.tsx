import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { FinancialCalculatorSuite } from "@/components/tools/FinancialCalculatorSuite";
import {
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";
import { FREE_TOOLS } from "@/lib/tools-data";

const SUB_TOOLS = FREE_TOOLS.filter((t) => t.path.startsWith("/ferramentas/"));

export function generateStaticParams() {
  return SUB_TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = SUB_TOOLS.find((t) => t.slug === slug);
  if (!tool) return {};
  return buildPageMetadata({
    title: tool.metaTitle,
    description: tool.metaDescription,
    path: tool.path,
  });
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = SUB_TOOLS.find((t) => t.slug === slug);
  if (!tool) notFound();

  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Ferramentas", path: "/ferramentas" },
    { name: tool.shortName, path: tool.path },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: tool.path,
            name: tool.name,
            description: tool.metaDescription,
            datePublished: tool.publishedAt,
            dateModified: tool.updatedAt,
            breadcrumb,
          }),
        ])}
      />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          Ferramenta gratuita · Sem cadastro
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-5xl">
          {tool.name}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#55615D] sm:text-base">
          {tool.summary}
        </p>

        <div className="mt-8">
          <FinancialCalculatorSuite slug={tool.slug} />
        </div>

        {/* Methodology, Assumptions & Limitations (GEO/AEO requirement) */}
        <section className="mt-10 grid gap-6 border-t border-[#12382F]/14 pt-8 md:grid-cols-3 text-xs">
          <div className="bg-[#FFFFFF] border border-[#12382F]/12 p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Metodologia
            </h2>
            <p className="mt-2 leading-relaxed text-[#55615D]">
              {tool.methodology}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#12382F]/12 p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Premissas
            </h2>
            <ul className="mt-2 space-y-1.5 text-[#55615D]">
              {tool.assumptions.map((a) => (
                <li key={a}>• {a}</li>
              ))}
            </ul>
          </div>
          <div className="bg-[#FFFFFF] border border-[#12382F]/12 p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Limitações
            </h2>
            <ul className="mt-2 space-y-1.5 text-[#55615D]">
              {tool.limitations.map((l) => (
                <li key={l}>• {l}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Contextual CTA to Simulator */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-[#12382F]/18 bg-[#12382F] p-6 text-[#F4F1EA]">
          <div>
            <p className="font-editorial text-2xl font-semibold text-[#FFFFFF]">
              Quer receber antes pelos plantões já realizados?
            </p>
            <p className="mt-1 text-xs text-[#F4F1EA]/75">
              Simule sua antecipação na Avellari com as condições vigentes sem
              precisar criar conta.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/#simulador"
              className="bg-[#C4A875] px-5 py-3 text-xs font-semibold text-[#0B241E]"
            >
              Simular antecipação
            </Link>
            <Link
              href={tool.relatedInsightPath}
              className="border border-[#F4F1EA]/30 px-4 py-3 text-xs text-[#F4F1EA]"
            >
              Ler guia relacionado
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
