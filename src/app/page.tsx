import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnticipationFlow } from "@/components/AnticipationFlow";
import {
  FaqAccordion,
  ScrollToSimulatorButton,
  type FaqItem,
} from "@/components/FaqAccordion";
import { JsonLd } from "@/components/JsonLd";
import {
  buildFaqSchema,
  buildGraphJsonLd,
  buildPageMetadata,
  buildServiceSchema,
  buildWebPageSchema,
} from "@/lib/seo";
import { FREE_TOOLS } from "@/lib/tools-data";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Plantões Médicos | Simule Online | Avellari",
  description:
    "Simule a antecipação dos seus plantões e honorários médicos sem cadastro inicial. Confira as condições estimadas e envie sua solicitação online pela Avellari.",
  path: "/",
  keywords: [
    "antecipação de plantões médicos",
    "antecipação de plantão médico",
    "adiantamento de plantão",
    "antecipação de honorários médicos",
    "recebíveis médicos",
    "simulação de antecipação de plantão",
    "avellari",
  ],
});

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Preciso criar uma conta para simular?",
    answer:
      "Não. Você simula o valor líquido estimado diretamente na página inicial, informando apenas o valor a receber e a data prevista de pagamento. Caso decida prosseguir, sua conta Avellari é criada progressivamente durante a própria solicitação.",
  },
  {
    question: "Posso antecipar mais de um plantão?",
    answer:
      "Sim. Você pode incluir vários plantões ou recebíveis de uma única vez na mesma solicitação, informando valor e vencimento de cada um para análise conjunta.",
  },
  {
    question: "Meu hospital precisa ser parceiro?",
    answer:
      "Não é obrigatório. Você pode selecionar empresas já cadastradas ou informar manualmente o nome e CNPJ do hospital, clínica ou cooperativa responsável pelo pagamento. A viabilidade dependerá da validação do recebível e análise do pagador.",
  },
  {
    question: "Quanto custa antecipar?",
    answer:
      "O custo varia conforme o prazo até o vencimento, o perfil do pagador e as condições vigentes do parceiro financeiro. Antes de qualquer contratação, você visualiza todos os valores com total transparência na simulação e na oferta definitiva — deságio, tributos aplicáveis e valor líquido.",
  },
  {
    question: "Quais documentos são necessários?",
    answer:
      "Podem ser enviados nota fiscal (NFSe), demonstrativo de pagamento, escala de plantões, comprovante de realização ou contrato de prestação de serviços. Se não estiver com os arquivos no momento, é possível enviar a pré-solicitação e complementar depois. Nunca solicitamos dados clínicos ou prontuários de pacientes.",
  },
  {
    question: "Quando vou receber?",
    answer:
      "O desembolso ocorre após a validação dos recebíveis, aprovação do parceiro financeiro, confirmação da titularidade bancária e assinatura eletrônica da oferta definitiva. A data prevista de desembolso consta expressamente na sua oferta.",
  },
  {
    question: "Quem realiza o pagamento?",
    answer:
      "O desembolso é realizado diretamente pelo parceiro financeiro ou adquirente autorizado indicado na oferta definitiva e no instrumento de cessão, em conta bancária de mesma titularidade (CPF ou CNPJ) do profissional.",
  },
  {
    question: "Como acompanho minha solicitação?",
    answer:
      "Ao enviar sua solicitação, você recebe um número de protocolo e um link seguro autenticado com validade temporária para acompanhar cada etapa, complementar documentos ou revisar sua oferta definitiva.",
  },
];

export default function HomePage() {
  const jsonLd = buildGraphJsonLd([
    buildWebPageSchema({
      path: "/",
      name: "Antecipação de Plantões Médicos | Simule Online | Avellari",
      description:
        "Simule a antecipação dos seus plantões e honorários médicos sem cadastro inicial. Confira as condições estimadas e envie sua solicitação online pela Avellari.",
      datePublished: "2026-12-09",
      dateModified: "2026-12-09",
    }),
    buildServiceSchema({
      path: "/",
      name: "Antecipação de Recebíveis de Plantões e Honorários Médicos",
      description:
        "Plataforma tecnológica para simulação, validação documental e originação de antecipação de recebíveis de plantões e honorários médicos junto a parceiros financeiros autorizados.",
      serviceType: "Originação de antecipação de recebíveis médicos",
      audience: "Médicos Pessoa Física, Médicos Pessoa Jurídica e Empresas Médicas no Brasil",
    }),
    buildFaqSchema(FAQ_ITEMS),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd data={jsonLd} />
      <Header />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* HERO — SIMULATOR IMMEDIATELY VISIBLE ABOVE THE FOLD              */}
        {/* ================================================================ */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-3 sm:pt-6 sm:px-6 lg:px-8 lg:pb-24 lg:pt-14">
          <div className="grid items-start gap-4 sm:gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6 lg:pt-5">
              <p className="hidden text-[11px] font-semibold uppercase tracking-[0.2em] text-[#12382F]/75 sm:block">
                Avellari · Inteligência financeira para médicos
              </p>

              <h1 className="font-editorial text-[2rem] font-semibold leading-[1.06] tracking-[-0.01em] text-[#12382F] sm:mt-3 sm:text-5xl lg:text-[3.5rem]">
                Antecipe seus plantões médicos{" "}
                <span className="italic font-normal text-[#171B1D]">
                  e receba antes
                </span>
              </h1>

              <p className="hidden sm:block mt-3 max-w-lg text-sm leading-relaxed text-[#55615D] sm:mt-4 sm:text-base">
                <strong className="font-semibold text-[#171B1D]">
                  12 horas trabalhando. 60 dias esperando?
                </strong>{" "}
                Simule a antecipação dos honorários dos seus plantões realizados
                sem cadastro prévio e envie sua solicitação em minutos.
              </p>

              <div className="mt-9 hidden border-t border-[#12382F]/14 pt-6 lg:block">
                <p className="font-editorial text-lg italic text-[#12382F]">
                  Seu trabalho. Seu dinheiro. Seu tempo.
                </p>
                <div className="mt-5 grid grid-cols-3 gap-6 text-xs text-[#55615D]">
                  <div>
                    <span className="block font-semibold text-[#171B1D]">
                      Simulação imediata
                    </span>
                    <span className="mt-0.5 block">
                      Calcule em segundos, sem login prévio.
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold text-[#171B1D]">
                      Vários plantões
                    </span>
                    <span className="mt-0.5 block">
                      Envie um ou múltiplos recebíveis juntos.
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold text-[#171B1D]">
                      100% transparente
                    </span>
                    <span className="mt-0.5 block">
                      Custos e valor líquido claros antes do aceite.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AnticipationFlow />
              <div id="privacy-choice" />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* COMO FUNCIONA + O QUE É ANTECIPAÇÃO (GEO/AEO EXTRACTABLE)        */}
        {/* ================================================================ */}
        <section
          id="como-funciona"
          className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                  O que é e como funciona
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
                  Entrou. Simulou. Solicitou.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#55615D]">
                  A antecipação de plantões médicos permite converter honorários
                  de serviços já executados (previstos para 15 a 90 dias) em
                  liquidez antecipada por meio de cessão de crédito junto a
                  parceiros financeiros autorizados.
                </p>
                <Link
                  href="/como-funciona"
                  className="mt-4 inline-block text-xs font-semibold text-[#12382F] underline underline-offset-4"
                >
                  Ver guia completo de como funciona →
                </Link>
              </div>

              <div className="grid gap-6 sm:grid-cols-3 lg:col-span-7">
                <div className="border-t border-[#12382F]/14 pt-4">
                  <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                    01
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[#171B1D]">
                    Simule sua antecipação.
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#55615D]">
                    Informe valor e data prevista de recebimento e veja deságio,
                    tributos estimados e valor líquido na hora.
                  </p>
                </div>
                <div className="border-t border-[#12382F]/14 pt-4">
                  <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                    02
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[#171B1D]">
                    Envie sua solicitação.
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#55615D]">
                    Informe pagador, modalidade (PF ou PJ) e comprovantes sem
                    sair da mesma tela — ou envie pré-solicitação e complemente depois.
                  </p>
                </div>
                <div className="border-t border-[#12382F]/14 pt-4">
                  <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                    03
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[#171B1D]">
                    Receba após aprovação.
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#55615D]">
                    Após validação do recebível e aprovação do parceiro
                    financeiro, você revisa a oferta definitiva, assina pelo
                    celular e recebe em conta titular.
                  </p>
                </div>
              </div>
            </div>

            {/* Structured GEO Reference Grid: Quem pode, Recebíveis, Custos, Diferença entre etapas */}
            <div className="mt-14 grid gap-6 border-t border-[#12382F]/12 pt-10 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <div>
                <h3 className="font-semibold text-[#12382F]">Quem pode solicitar</h3>
                <p className="mt-2 leading-relaxed text-[#55615D]">
                  Médicos com CRM ativo atuando como{" "}
                  <Link href="/antecipacao-para-medicos-pj" className="underline text-[#12382F]">
                    Pessoa Jurídica (PJ)
                  </Link>{" "}
                  ou{" "}
                  <Link href="/antecipacao-para-medicos-autonomos" className="underline text-[#12382F]">
                    autônomo (PF)
                  </Link>{" "}
                  com serviços já prestados a hospitais, clínicas, cooperativas ou gestoras.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#12382F]">Recebíveis e documentos</h3>
                <p className="mt-2 leading-relaxed text-[#55615D]">
                  Analisamos plantões, honorários e{" "}
                  <Link href="/antecipacao-de-nota-fiscal-medica" className="underline text-[#12382F]">
                    NFSe médicas
                  </Link>
                  . Aceitamos nota fiscal, escala, demonstrativo ou contrato —{" "}
                  <Link href="/documentos-necessarios" className="underline text-[#12382F]">
                    nunca prontuários de pacientes
                  </Link>
                  .
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#12382F]">Cálculo de custos e aprovação</h3>
                <p className="mt-2 leading-relaxed text-[#55615D]">
                  O deságio é proporcional ao prazo e ao perfil do pagador, com
                  tributos exibidos separadamente.{" "}
                  <Link href="/taxas-e-condicoes" className="underline text-[#12382F]">
                    Veja a metodologia de cálculo
                  </Link>{" "}
                  antes de decidir.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#12382F]">
                  Simulação ≠ Contratação
                </h3>
                <p className="mt-2 leading-relaxed text-[#55615D]">
                  A simulação é estimativa; a solicitação inicia a verificação;
                  a contratação só ocorre quando você aceita e assina
                  eletronicamente a oferta definitiva.{" "}
                  <Link href="/seguranca" className="underline text-[#12382F]">
                    Segurança e LGPD
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* BENEFÍCIOS                                                       */}
        {/* ================================================================ */}
        <section className="border-t border-[#12382F]/12 bg-[#F4F1EA] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                  Benefícios
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
                  Simplicidade por fora. Rigor financeiro por dentro.
                </h2>
              </div>

              <div className="lg:col-span-8">
                <ul className="divide-y divide-[#12382F]/14 border-y border-[#12382F]/14">
                  {[
                    {
                      title: "Mais controle sobre seu fluxo de caixa",
                      desc: "Decida quando receber pelos plantões já prestados, sem depender exclusivamente do ciclo de repasse.",
                    },
                    {
                      title: "Solicitação totalmente digital",
                      desc: "Da simulação à assinatura eletrônica da oferta definitiva, todo o processo acontece diretamente pelo celular.",
                    },
                    {
                      title: "Antecipação de serviços já realizados",
                      desc: "Operação estruturada sobre direitos creditórios de plantões e honorários médicos efetivamente executados.",
                    },
                    {
                      title: "Transparência nas condições",
                      desc: "Valor nominal, deságio, tributos aplicáveis e valor líquido exibidos com clareza antes de qualquer aceite.",
                    },
                    {
                      title: "Atendimento especializado em médicos",
                      desc: "Fluxo desenhado para a realidade de profissionais PF e PJ, escalas hospitalares e cooperativas.",
                    },
                  ].map((b) => (
                    <li
                      key={b.title}
                      className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
                    >
                      <span className="text-sm font-semibold text-[#12382F] sm:w-2/5">
                        {b.title}
                      </span>
                      <span className="text-sm text-[#55615D] sm:w-3/5">
                        {b.desc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* PARA EMPRESAS MÉDICAS                                            */}
        {/* ================================================================ */}
        <section
          id="para-empresas"
          className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                  Para empresas médicas
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
                  Ofereça liquidez facultativa ao corpo clínico sem alterar seu
                  calendário de pagamentos.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#55615D] sm:text-base">
                  Hospitais, clínicas, cooperativas e gestoras de escalas
                  confirmam plantões realizados em lote pelo Painel das
                  Empresas. Os médicos vinculados visualizam seus recebíveis
                  validados automaticamente e escolhem livremente se desejam
                  antecipar.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/empresas"
                    className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B241E]"
                  >
                    Acessar Painel das Empresas
                  </Link>
                  <Link
                    href="/para-hospitais"
                    className="border border-[#12382F]/25 px-5 py-3 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
                  >
                    Para hospitais
                  </Link>
                  <Link
                    href="/para-gestoras-de-plantoes"
                    className="border border-[#12382F]/25 px-5 py-3 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
                  >
                    Para gestoras de plantões
                  </Link>
                </div>
              </div>

              <div className="border border-[#12382F]/14 bg-[#F4F1EA] p-6 lg:col-span-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#12382F]">
                  Governança e conformidade
                </p>
                <ul className="mt-4 space-y-3 text-sm text-[#171B1D]/85">
                  <li className="border-b border-[#12382F]/10 pb-2.5">
                    Confirmação individual ou em lote de plantões e honorários.
                  </li>
                  <li className="border-b border-[#12382F]/10 pb-2.5">
                    Instruções claras de liquidação e conciliação de recebíveis
                    cedidos.
                  </li>
                  <li>
                    Antecipação estritamente facultativa e independente da
                    obtenção ou manutenção de escalas médicas.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* FERRAMENTAS GRATUITAS & AVELLARI INSIGHTS (INTERNAL LINKING)     */}
        {/* ================================================================ */}
        <section className="border-t border-[#12382F]/12 bg-[#F4F1EA] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                    Ferramentas gratuitas
                  </p>
                  <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                    Calculadoras financeiras para médicos
                  </h2>
                </div>
                <Link
                  href="/ferramentas"
                  className="text-xs font-semibold text-[#12382F] underline underline-offset-4"
                >
                  Ver todas as 10 calculadoras →
                </Link>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {FREE_TOOLS.slice(1, 5).map((tool) => (
                  <Link
                    key={tool.slug}
                    href={tool.path}
                    className="border border-[#12382F]/14 bg-[#FFFFFF] p-4 transition-colors hover:border-[#12382F]"
                  >
                    <p className="text-sm font-semibold text-[#12382F]">
                      {tool.shortName}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#55615D]">
                      {tool.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                    Avellari Insights
                  </p>
                  <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                    Guias sobre recebíveis e finanças médicas
                  </h2>
                </div>
                <div className="flex gap-4 text-xs font-semibold text-[#12382F]">
                  <Link href="/glossario" className="underline underline-offset-4">
                    Glossário (24 termos)
                  </Link>
                  <Link href="/insights" className="underline underline-offset-4">
                    Todos os artigos →
                  </Link>
                </div>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {INSIGHTS_ARTICLES.slice(0, 3).map((art) => (
                  <Link
                    key={art.slug}
                    href={`/insights/${art.slug}`}
                    className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 transition-colors hover:border-[#12382F]"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C4A875]">
                      {art.category}
                    </span>
                    <h3 className="mt-2 text-sm font-semibold text-[#12382F]">
                      {art.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#55615D]">
                      {art.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* PERGUNTAS FREQUENTES                                             */}
        {/* ================================================================ */}
        <section
          id="faq"
          className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
                  Perguntas frequentes
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
                  Respostas diretas sobre como antecipar.
                </h2>
              </div>
              <Link
                href="/perguntas-frequentes"
                className="text-xs font-semibold text-[#12382F] underline underline-offset-4"
              >
                Central completa de dúvidas →
              </Link>
            </div>

            <div className="mt-8">
              <FaqAccordion items={FAQ_ITEMS} />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* CHAMADA FINAL                                                    */}
        {/* ================================================================ */}
        <section className="border-t border-[#12382F]/12 bg-[#12382F] py-16 text-[#F4F1EA] sm:py-20">
          <div className="mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
              Seu trabalho. Seu dinheiro. Seu tempo.
            </p>
            <h2 className="font-editorial mt-3 text-4xl font-semibold text-[#FFFFFF] sm:text-5xl">
              Seu tempo vale mais.
            </h2>
            <p className="mt-3 max-w-md text-sm text-[#F4F1EA]/75">
              Faça sua simulação em menos de 10 segundos e conheça as condições
              estimadas para os seus plantões realizados.
            </p>
            <div className="mt-7">
              <ScrollToSimulatorButton label="Simular antecipação" variant="light" />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
