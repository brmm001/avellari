import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { buildGraphJsonLd, buildWebPageSchema } from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export interface EditorialBlock {
  heading: string;
  directAnswer?: string;
  paragraphs: string[];
  bullets?: string[];
  table?: { headers: string[]; rows: string[][] };
}

export function EditorialPageTemplate({
  path,
  pageType = "WebPage",
  eyebrow,
  h1,
  intro,
  breadcrumb,
  blocks,
  updatedAt = "2026-12-09",
  cta = { label: "Simular antecipação agora", href: "/#simulador" },
}: {
  path: string;
  pageType?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";
  eyebrow: string;
  h1: string;
  intro: string;
  breadcrumb: BreadcrumbItem[];
  blocks: EditorialBlock[];
  updatedAt?: string;
  cta?: { label: string; href: string };
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path,
            name: h1,
            description: intro,
            pageType,
            datePublished: "2026-12-09",
            dateModified: updatedAt,
            breadcrumb,
          }),
        ])}
      />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />

        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          {eyebrow}
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold leading-[1.08] text-[#12382F] sm:text-5xl">
          {h1}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#55615D]">{intro}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-[#12382F]/12 py-3 text-[11px] text-[#55615D]">
          <span>
            Responsável:{" "}
            <Link href="/equipe-editorial" className="underline text-[#12382F]">
              {AVELLARI_ENTITY.editorialUnit.name}
            </Link>
          </span>
          <span>Atualizado em: {updatedAt}</span>
          <Link href="/politica-editorial" className="underline">
            Política editorial
          </Link>
        </div>

        <div className="mt-8 space-y-9">
          {blocks.map((block) => (
            <section
              key={block.heading}
              className="border-b border-[#12382F]/12 pb-8 last:border-b-0"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#12382F] sm:text-3xl">
                {block.heading}
              </h2>
              {block.directAnswer && (
                <p className="mt-3 border-l-2 border-[#C4A875] bg-[#FFFFFF] px-4 py-3 text-sm font-medium leading-relaxed text-[#171B1D]">
                  {block.directAnswer}
                </p>
              )}
              {block.paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="mt-3 text-sm leading-relaxed text-[#55615D]"
                >
                  {p}
                </p>
              ))}
              {block.bullets && (
                <ul className="mt-4 space-y-2 text-sm text-[#171B1D]/85">
                  {block.bullets.map((b) => (
                    <li key={b} className="flex gap-2.5">
                      <span className="font-semibold text-[#C4A875]">—</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {block.table && (
                <div className="mt-4 overflow-x-auto border border-[#12382F]/14 bg-[#FFFFFF]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#12382F] text-[#F4F1EA]">
                      <tr>
                        {block.table.headers.map((h) => (
                          <th key={h} className="px-3.5 py-2.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#12382F]/10">
                      {block.table.rows.map((r, ri) => (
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
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-[#12382F]/16 bg-[#FFFFFF] p-6">
          <div>
            <p className="font-editorial text-2xl font-semibold text-[#12382F]">
              Seu trabalho. Seu dinheiro. Seu tempo.
            </p>
            <p className="mt-1 text-xs text-[#55615D]">
              Simule em menos de 10 segundos sem precisar criar conta prévia.
            </p>
          </div>
          <Link
            href={cta.href}
            className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
          >
            {cta.label}
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
