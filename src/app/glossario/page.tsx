import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import {
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";
import {
  GLOSSARY_LAST_UPDATED,
  GLOSSARY_TERMS,
} from "@/lib/glossary-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Glossário Financeiro Médico — 24 Termos Essenciais | Avellari",
  description:
    "Definições objetivas de recebível médico, cessão de crédito, deságio, FIDC, securitizadora, risco sacado, glosa, coobrigação e fluxo de caixa no contexto médico.",
  path: "/glossario",
});

const GROUPS = [
  "Operação e Cessão",
  "Custos, Risco e Fluxo",
  "Estrutura de Mercado e Funding",
  "Faturamento e Prática Médica",
] as const;

export default function GlossarioPage() {
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Glossário financeiro médico", path: "/glossario" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: "/glossario",
            name: "Glossário Financeiro Médico",
            description:
              "Central de 24 definições financeiras e jurídicas voltadas à realidade de médicos plantonistas, PJ e empresas de saúde.",
            pageType: "CollectionPage",
            datePublished: GLOSSARY_LAST_UPDATED,
            dateModified: GLOSSARY_LAST_UPDATED,
            breadcrumb,
          }),
        ])}
      />
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          {GLOSSARY_TERMS.length} termos especializados · Atualizado em {GLOSSARY_LAST_UPDATED}
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
          Glossário financeiro médico
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#55615D]">
          Conceitos essenciais sobre recebíveis médicos, cessão de crédito,
          custos financeiros e governança hospitalar explicados em linguagem
          direta com exemplos práticos.
        </p>

        {/* Quick alphabetical/anchor index */}
        <div className="mt-6 flex flex-wrap gap-1.5 border-y border-[#12382F]/14 py-4">
          {GLOSSARY_TERMS.map((t) => (
            <a
              key={t.slug}
              href={`#${t.slug}`}
              className="border border-[#12382F]/18 bg-[#FFFFFF] px-2.5 py-1 text-xs text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
            >
              {t.term}
            </a>
          ))}
        </div>

        <div className="mt-10 space-y-12">
          {GROUPS.map((groupName) => {
            const terms = GLOSSARY_TERMS.filter((t) => t.group === groupName);
            return (
              <section key={groupName}>
                <h2 className="font-editorial text-2xl font-semibold text-[#12382F] sm:text-3xl">
                  {groupName}
                </h2>
                <div className="mt-4 space-y-4">
                  {terms.map((item) => (
                    <article
                      key={item.slug}
                      id={item.slug}
                      className="scroll-mt-24 border border-[#12382F]/14 bg-[#FFFFFF] p-6"
                    >
                      <h3 className="text-lg font-semibold text-[#12382F]">
                        {item.term}
                      </h3>
                      <p className="mt-2 border-l-2 border-[#C4A875] bg-[#F4F1EA]/70 px-3.5 py-2.5 text-sm font-medium text-[#171B1D]">
                        {item.shortDefinition}
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-[#55615D] sm:text-sm">
                        <strong className="text-[#171B1D]">Na prática médica:</strong>{" "}
                        {item.medicalContext}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#55615D]">
                        <strong className="text-[#171B1D]">Exemplo:</strong>{" "}
                        {item.example}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#12382F]/10 pt-3 text-[11px]">
                        <div className="flex flex-wrap gap-3">
                          {item.relatedPaths.map((p) => (
                            <Link
                              key={p}
                              href={p}
                              className="font-semibold text-[#12382F] underline"
                            >
                              Ver {p === "/" ? "Simulador na página inicial" : p}
                            </Link>
                          ))}
                        </div>
                        {item.reference && (
                          <a
                            href={item.reference.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#55615D] underline"
                          >
                            Fonte: {item.reference.label}
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
