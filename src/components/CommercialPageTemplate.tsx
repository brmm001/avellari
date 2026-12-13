import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";
import { AnticipationFlow } from "@/components/AnticipationFlow";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";
import { JsonLd } from "@/components/JsonLd";
import {
  buildFaqSchema,
  buildGraphJsonLd,
  buildServiceSchema,
  buildWebPageSchema,
} from "@/lib/seo";
import { AVELLARI_ENTITY } from "@/lib/entity";

export interface CommercialSectionBlock {
  heading: string;
  directAnswer: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: { headers: string[]; rows: string[][] };
}

export interface CommercialPageProps {
  path: string;
  eyebrow: string;
  h1: string;
  subtitle: string;
  serviceName: string;
  serviceType: string;
  audience: string;
  breadcrumb: BreadcrumbItem[];
  showSimulator?: boolean;
  secondaryCta?: { label: string; href: string };
  sections: CommercialSectionBlock[];
  faq?: FaqItem[];
  relatedLinks: Array<{ label: string; href: string; desc: string }>;
  updatedAt?: string;
}

export function CommercialPageTemplate(props: CommercialPageProps) {
  const updatedAt = props.updatedAt || "2026-12-09";
  const schemaNodes: Array<Record<string, unknown>> = [
    buildWebPageSchema({
      path: props.path,
      name: props.h1,
      description: props.subtitle,
      datePublished: "2026-12-09",
      dateModified: updatedAt,
      breadcrumb: props.breadcrumb,
    }),
    buildServiceSchema({
      path: props.path,
      name: props.serviceName,
      description: props.subtitle,
      serviceType: props.serviceType,
      audience: props.audience,
    }),
  ];
  if (props.faq && props.faq.length > 0) {
    schemaNodes.push(buildFaqSchema(props.faq));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd data={buildGraphJsonLd(schemaNodes)} />
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-12">
          <Breadcrumbs items={props.breadcrumb} />

          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className={props.showSimulator !== false ? "lg:col-span-6" : "lg:col-span-7"}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                {props.eyebrow}
              </p>
              <h1 className="font-editorial mt-3 text-4xl font-semibold leading-[1.08] text-[#12382F] sm:text-5xl">
                {props.h1}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#55615D]">
                {props.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {props.showSimulator === false && (
                  <Link
                    href="/credenciamento"
                    className="bg-[#12382F] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
                  >
                    Solicitar credenciamento
                  </Link>
                )}
                {props.secondaryCta && (
                  <Link
                    href={props.secondaryCta.href}
                    className="border border-[#12382F]/25 px-6 py-3.5 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
                  >
                    {props.secondaryCta.label}
                  </Link>
                )}
              </div>

              <p className="mt-6 border-t border-[#12382F]/12 pt-4 text-[11px] text-[#55615D]">
                Fonte: <Link href="/equipe-editorial" className="underline">{AVELLARI_ENTITY.editorialUnit.name}</Link> · Atualizado em {updatedAt}. Simulações são estimadas e sujeitas à análise do recebível, do pagador e do parceiro financeiro.
              </p>
            </div>

            <div className={props.showSimulator !== false ? "lg:col-span-6" : "lg:col-span-5"}>
              {props.showSimulator !== false ? (
                <AnticipationFlow />
              ) : (
                <div className="border border-[#12382F]/16 bg-[#FFFFFF] p-7 space-y-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
                    Governança para Instituições de Saúde
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#12382F]">
                    Confirme os plantões da sua equipe em lote
                  </h2>
                  <p className="text-sm leading-relaxed text-[#55615D]">
                    Confirme escalas e recebíveis em lote, acompanhe cessões com
                    instruções de liquidação e ofereça liquidez estritamente
                    facultativa ao corpo clínico sem alterar seu calendário de
                    caixa.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Link
                      href="/empresas"
                      className="bg-[#12382F] px-5 py-3 text-xs font-semibold text-[#FFFFFF]"
                    >
                      Acessar Painel das Empresas
                    </Link>
                    <Link
                      href="/credenciamento"
                      className="border border-[#12382F]/25 px-5 py-3 text-xs font-medium text-[#12382F]"
                    >
                      Quero credenciar minha empresa
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* GEO / AEO Structured Answer Sections */}
        <section className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-14 sm:py-16">
          <div className="mx-auto max-w-4xl space-y-10 px-4 sm:px-6 lg:px-8">
            {props.sections.map((sec) => (
              <article
                key={sec.heading}
                className="border-b border-[#12382F]/10 pb-8 last:border-b-0"
              >
                <h2 className="font-editorial text-2xl font-semibold text-[#12382F] sm:text-3xl">
                  {sec.heading}
                </h2>
                {/* Direct extractable answer for humans & AI search engines */}
                <p className="mt-3 border-l-2 border-[#C4A875] bg-[#F4F1EA]/70 px-4 py-3 text-sm font-medium leading-relaxed text-[#171B1D]">
                  {sec.directAnswer}
                </p>
                {sec.paragraphs?.map((p, idx) => (
                  <p
                    key={idx}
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
                  <div className="mt-4 overflow-x-auto border border-[#12382F]/14">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F4F1EA] text-[#12382F]">
                        <tr>
                          {sec.table.headers.map((h) => (
                            <th key={h} className="px-3.5 py-2.5 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#12382F]/10">
                        {sec.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3.5 py-2.5 text-[#171B1D]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        {props.faq && props.faq.length > 0 && (
          <section className="border-t border-[#12382F]/12 bg-[#F4F1EA] py-14">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                Perguntas frequentes
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F]">
                Dúvidas comuns sobre esta modalidade
              </h2>
              <div className="mt-6">
                <FaqAccordion items={props.faq} />
              </div>
            </div>
          </section>
        )}

        {/* Contextual Internal Linking */}
        <section className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#12382F]">
              Conteúdos, ferramentas e páginas relacionadas
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {props.relatedLinks.map((rl) => (
                <Link
                  key={rl.href}
                  href={rl.href}
                  className="border border-[#12382F]/14 bg-[#F4F1EA]/40 p-4 transition-colors hover:border-[#12382F]"
                >
                  <p className="text-sm font-semibold text-[#12382F]">{rl.label}</p>
                  <p className="mt-1 text-xs text-[#55615D]">{rl.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
