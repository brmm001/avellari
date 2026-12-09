import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnticipationFlow } from "@/components/AnticipationFlow";
import {
  FaqAccordion,
  ScrollToSimulatorButton,
  type FaqItem,
} from "@/components/FaqAccordion";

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
      "Podem ser enviados nota fiscal, demonstrativo de pagamento, escala de plantões, comprovante de realização ou contrato de prestação de serviços. Se não estiver com os arquivos no momento, é possível enviar a pré-solicitação e complementar depois. Nunca solicitamos dados clínicos ou prontuários de pacientes.",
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
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* HERO — THE SIMULATOR IS IMMEDIATELY VISIBLE ABOVE THE FOLD       */}
        {/* ================================================================ */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pb-24 lg:pt-14">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left column (Desktop) / Compact header above simulator (Mobile) */}
            <div className="lg:col-span-6 lg:pt-6">
              <p className="hidden text-[11px] font-semibold uppercase tracking-[0.2em] text-[#12382F]/75 sm:block">
                Inteligência financeira para médicos
              </p>

              <h1 className="font-editorial text-[2rem] font-semibold leading-[1.06] tracking-[-0.01em] text-[#12382F] sm:mt-4 sm:text-5xl lg:text-[3.65rem]">
                12 horas trabalhando.{" "}
                <span className="italic font-normal text-[#171B1D]">
                  60 dias esperando?
                </span>
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#55615D] sm:mt-5 sm:text-base">
                Antecipe os honorários dos seus plantões realizados e tenha
                liberdade para receber antes.
              </p>

              {/* Editorial signature line — desktop only to keep mobile ultra-tight above fold */}
              <div className="mt-10 hidden border-t border-[#12382F]/14 pt-6 lg:block">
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

            {/* Right column — Interactive Simulator & Progressive In-Place Flow */}
            <div className="lg:col-span-6">
              <AnticipationFlow />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* COMO FUNCIONA (Section 17)                                       */}
        {/* ================================================================ */}
        <section
          id="como-funciona"
          className="border-t border-[#12382F]/12 bg-[#FFFFFF] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
              Como funciona
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
              Entrou. Simulou. Solicitou.
            </h2>

            <div className="mt-10 grid gap-8 border-t border-[#12382F]/12 pt-8 md:grid-cols-3">
              <div>
                <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                  01
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#171B1D]">
                  Simule sua antecipação.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#55615D]">
                  Informe o valor dos plantões já realizados e a data prevista
                  de pagamento. Veja na hora a estimativa de custos e valor
                  líquido.
                </p>
              </div>

              <div>
                <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                  02
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#171B1D]">
                  Envie sua solicitação.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#55615D]">
                  Preencha apenas os dados essenciais, indique o pagador e anexe
                  seus comprovantes pelo celular ou computador — sem sair da
                  mesma tela.
                </p>
              </div>

              <div>
                <span className="font-editorial text-3xl font-semibold text-[#C4A875]">
                  03
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#171B1D]">
                  Receba após aprovação e contratação.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#55615D]">
                  Após validação do recebível e aprovação do parceiro financeiro,
                  você revisa a oferta definitiva, assina eletronicamente pelo
                  celular e recebe em sua conta titular.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* BENEFÍCIOS (Section 17)                                          */}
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
        {/* PARA EMPRESAS MÉDICAS (Section 17)                               */}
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
                  Hospitais, clínicas, cooperativas e empresas de gestão de
                  escalas podem confirmar plantões realizados em lote pelo
                  Painel das Empresas. Os médicos vinculados visualizam seus
                  recebíveis validados automaticamente e escolhem, de forma
                  totalmente opcional, se desejam antecipar.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/empresas"
                    className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#0B241E]"
                  >
                    Acessar Painel das Empresas
                  </Link>
                  <Link
                    href="/antecipacao-para-empresas-medicas"
                    className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F] transition-colors hover:border-[#12382F]"
                  >
                    Conhecer detalhes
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
        {/* PERGUNTAS FREQUENTES (Section 17)                                */}
        {/* ================================================================ */}
        <section
          id="faq"
          className="border-t border-[#12382F]/12 bg-[#F4F1EA] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
              Perguntas frequentes
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#12382F] sm:text-4xl">
              Respostas diretas sobre como antecipar.
            </h2>

            <div className="mt-8">
              <FaqAccordion items={FAQ_ITEMS} />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* CHAMADA FINAL (Section 17)                                       */}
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
