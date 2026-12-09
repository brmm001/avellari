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
import { FREE_TOOLS } from "@/lib/tools-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Ferramentas Financeiras Gratuitas para Médicos | Avellari",
  description:
    "10 calculadoras gratuitas e sem cadastro para médicos: simulador de antecipação de plantões, hora médica, deságio, custo efetivo, fluxo de caixa PJ e remuneração líquida.",
  path: "/ferramentas",
});

export default function FerramentasHubPage() {
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Ferramentas gratuitas", path: "/ferramentas" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: "/ferramentas",
            name: "Ferramentas Financeiras Gratuitas para Médicos",
            description:
              "10 calculadoras financeiras gratuitas e transparentes desenvolvidas para médicos plantonistas e PJ.",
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
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          100% Gratuitas · Sem Cadastro
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
          Ferramentas financeiras para médicos
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#55615D]">
          Calculadoras transparentes com metodologia aberta, premissas
          explícitas e zero envio de valores financeiros para plataformas de
          anúncios.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FREE_TOOLS.map((tool, idx) => (
            <Link
              key={tool.slug}
              href={tool.path}
              className="flex flex-col justify-between border border-[#12382F]/14 bg-[#FFFFFF] p-6 transition-colors hover:border-[#12382F]"
            >
              <div>
                <span className="font-editorial text-2xl font-semibold text-[#C4A875]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h2 className="mt-2 text-base font-semibold text-[#12382F]">
                  {tool.name}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#55615D]">
                  {tool.summary}
                </p>
              </div>
              <span className="mt-5 inline-block text-xs font-semibold text-[#12382F] underline underline-offset-4">
                Abrir ferramenta →
              </span>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
