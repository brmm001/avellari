import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnticipationFlow } from "@/components/AnticipationFlow";

export interface SeoPageConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  bullets: string[];
  showSimulator?: boolean;
  ctaHref?: string;
  ctaLabel?: string;
}

export function SeoLandingTemplate({ config }: { config: SeoPageConfig }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                {config.eyebrow}
              </p>
              <h1 className="font-editorial mt-3 text-4xl font-semibold leading-[1.08] text-[#12382F] sm:text-5xl">
                {config.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#55615D]">
                {config.subtitle}
              </p>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#171B1D]/85">
                {config.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-[#12382F]/14 pt-6 text-sm text-[#171B1D]">
                {config.bullets.map((b) => (
                  <li key={b} className="flex gap-2.5">
                    <span className="font-semibold text-[#C4A875]">—</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {config.ctaHref && (
                <div className="mt-7">
                  <Link
                    href={config.ctaHref}
                    className="inline-block bg-[#12382F] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
                  >
                    {config.ctaLabel || "Acessar agora"}
                  </Link>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              {config.showSimulator !== false ? (
                <AnticipationFlow />
              ) : (
                <div className="border border-[#12382F]/16 bg-[#FFFFFF] p-8 space-y-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
                    Para hospitais, clínicas e cooperativas
                  </p>
                  <h2 className="font-editorial text-3xl font-semibold text-[#12382F]">
                    Portal dedicado com governança e conciliação
                  </h2>
                  <p className="text-sm leading-relaxed text-[#55615D]">
                    Confirme plantões e honorários em lote, acompanhe
                    recebíveis cedidos com instruções claras de liquidação e
                    ofereça liquidez opcional ao seu corpo clínico sem alterar
                    o fluxo de caixa da instituição.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href="/empresas"
                      className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF]"
                    >
                      Acessar Painel das Empresas
                    </Link>
                    <Link
                      href="/"
                      className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F]"
                    >
                      Simular como médico
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
