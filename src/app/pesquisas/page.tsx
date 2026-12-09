import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { researchStudies } from "@/db/schema";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import {
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Avellari Research — Pesquisas e Dados sobre Finanças Médicas",
  description:
    "Infraestrutura de estudos agregados e anonimizados da Avellari sobre prazos de pagamento hospitalar, remuneração de plantões e perfil financeiro médico.",
  path: "/pesquisas",
});

const PLANNED_TRACKS = [
  "Índice de remuneração dos plantões médicos",
  "Panorama dos prazos de pagamento hospitalar (30, 45, 60 e 90 dias)",
  "Remuneração médica por região do Brasil",
  "Remuneração de plantões por especialidade",
  "Impacto dos atrasos no fluxo de caixa médico",
  "Custo efetivo de antecipação de recebíveis na saúde",
  "Perfil financeiro dos médicos plantonistas (PF e PJ)",
];

export default async function PesquisasPage() {
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Avellari Research", path: "/pesquisas" },
  ];

  let publishedStudies: Array<typeof researchStudies.$inferSelect> = [];
  try {
    publishedStudies = await db
      .select()
      .from(researchStudies)
      .where(eq(researchStudies.status, "PUBLISHED"))
      .orderBy(desc(researchStudies.publishedAt));
  } catch {
    publishedStudies = [];
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: "/pesquisas",
            name: "Avellari Research — Pesquisas sobre Finanças Médicas",
            description:
              "Programa de estudos estatísticos agregados e anonimizados sobre remuneração médica e prazos hospitalares.",
            pageType: "CollectionPage",
            datePublished: "2026-12-09",
            dateModified: "2026-12-09",
            breadcrumb,
          }),
        ])}
      />
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          Avellari Research
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
          Dados proprietários e pesquisas sobre finanças médicas
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#55615D]">
          Nosso compromisso metodológico é absoluto: nunca publicamos números
          fictícios nem amostras insuficientes. Estudos somente são divulgados
          quando há base real agregada, anonimizada e autorizada.
        </p>

        {/* Published studies (real database only) */}
        <section className="mt-10">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#12382F]">
            Estudos publicados ({publishedStudies.length})
          </h2>
          {publishedStudies.length === 0 ? (
            <div className="mt-3 border border-[#12382F]/16 bg-[#FFFFFF] p-6 text-sm text-[#55615D]">
              <p className="font-semibold text-[#12382F]">
                Coleta e estruturação metodológica em andamento
              </p>
              <p className="mt-2 text-xs leading-relaxed">
                Ainda não há estudos publicados nesta seção porque a Avellari
                não divulga estatísticas sintéticas ou amostras abaixo do limite
                mínimo de anonimização. Assim que cada edição atingir amostra
                estatisticamente segura e revisão formal, os resultados
                completos e arquivos para download serão publicados aqui.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {publishedStudies.map((st) => (
                <article
                  key={st.id}
                  className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C4A875]">
                    {st.periodLabel} · Amostra: n = {st.sampleSize}
                  </span>
                  <h3 className="font-editorial text-2xl font-semibold text-[#12382F]">
                    {st.title}
                  </h3>
                  <p className="text-xs text-[#55615D]">
                    <strong>Origem:</strong> {st.dataOrigin} ·{" "}
                    <strong>Anonimização:</strong> {st.anonymizationCriteria}
                  </p>
                  <p className="text-xs text-[#55615D]">
                    <strong>Metodologia:</strong> {st.methodology}
                  </p>
                  <p className="text-xs text-[#55615D]">
                    <strong>Limitações:</strong> {st.limitations}
                  </p>
                  {st.findingsJson.length > 0 && (
                    <div className="grid gap-3 pt-2 sm:grid-cols-3">
                      {st.findingsJson.map((f) => (
                        <div key={f.metric} className="bg-[#F4F1EA] p-3">
                          <span className="text-[11px] text-[#55615D]">
                            {f.metric}
                          </span>
                          <p className="font-editorial text-2xl font-semibold text-[#12382F]">
                            {f.value} {f.unit || ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Planned Tracks & Safeguards */}
        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Linhas de pesquisa em estruturação
            </h2>
            <ul className="mt-4 space-y-2 text-xs text-[#171B1D]">
              {PLANNED_TRACKS.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="text-[#C4A875] font-semibold">—</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-6 space-y-3 text-xs text-[#55615D]">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#12382F]">
              Critérios obrigatórios de anonimização e rigor
            </h2>
            <p>
              • Eliminação completa de identificadores pessoais (CPF, CRM,
              nomes, CNPJs e nomes de hospitais individuais).
            </p>
            <p>
              • Divulgação apenas acima de limiares mínimos de agregação por
              região ou especialidade que impeçam reidentificação indireta.
            </p>
            <p>
              • Transparência explícita de período, tamanho amostral, origem dos
              dados, metodologia, limitações e data real de revisão.
            </p>
            <div className="pt-2">
              <Link href="/imprensa" className="font-semibold text-[#12382F] underline">
                Contato para imprensa e pesquisadores →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
