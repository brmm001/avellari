import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";
import { JsonLd } from "@/components/JsonLd";
import {
  buildFaqSchema,
  buildGraphJsonLd,
  buildPageMetadata,
  buildWebPageSchema,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Perguntas Frequentes sobre Antecipação de Plantões Médicos | Avellari",
  description:
    "Tire todas as dúvidas sobre simulação sem cadastro, taxas, documentos, hospitais não parceiros, prazos de desembolso, contratos, PF/PJ e segurança na Avellari.",
  path: "/perguntas-frequentes",
});

const ALL_FAQS: FaqItem[] = [
  {
    question: "Preciso criar uma conta para simular?",
    answer:
      "Não. Você pode simular livremente na página inicial ou em /simulador sem cadastro prévio. Se decidir avançar, sua conta é criada progressivamente durante a solicitação com sua ciência.",
  },
  {
    question: "Posso antecipar mais de um plantão de uma só vez?",
    answer:
      "Sim. Na etapa de comprovação, você pode adicionar múltiplos plantões ou notas fiscais na mesma solicitação, informando o valor e a data de vencimento de cada um.",
  },
  {
    question: "Meu hospital, clínica ou cooperativa precisa ser parceiro da Avellari?",
    answer:
      "Não é obrigatório para enviar a pré-solicitação. Você pode pesquisar pagadores já cadastrados ou informar manualmente o nome e CNPJ (quando souber) do pagador responsável.",
  },
  {
    question: "Médico autônomo (PF) e médico PJ podem solicitar?",
    answer:
      "Sim. O fluxo suporta recebimento como Pessoa Física (CPF) ou Pessoa Jurídica (CNPJ), respeitando sempre a regra de desembolso exclusivo em conta bancária da mesma titularidade.",
  },
  {
    question: "Quanto custa antecipar um plantão?",
    answer:
      "O custo varia conforme o prazo até o vencimento, o perfil do pagador e o parceiro financeiro. Consulte /taxas-e-condicoes para ver a tabela vigente de simulação; os custos definitivos são exibidos na oferta antes da assinatura.",
  },
  {
    question: "Qual a diferença entre simulação, solicitação e contratação?",
    answer:
      "A simulação é apenas uma estimativa. A solicitação inicia a análise documental e de risco. A contratação só acontece se houver aprovação e você aceitar e assinar eletronicamente a oferta definitiva.",
  },
  {
    question: "Quais documentos são aceitos? E se eu não estiver com eles agora?",
    answer:
      "Aceitamos nota fiscal (PDF ou XML), demonstrativo de pagamento, escala de plantões, comprovante de realização ou contrato. Se não estiver com os arquivos no momento, você pode enviar a pré-solicitação e anexar depois pelo seu link seguro.",
  },
  {
    question: "A Avellari solicita prontuários ou dados de pacientes?",
    answer:
      "Nunca. A análise utiliza exclusivamente comprovantes administrativos e fiscais dos serviços médicos realizados.",
  },
  {
    question: "Quem realiza o pagamento e em qual conta recebo?",
    answer:
      "O desembolso é efetuado diretamente pelo parceiro financeiro ou adquirente autorizado identificado na oferta definitiva e no contrato de cessão, somente em conta bancária de titularidade do próprio cedente (CPF ou CNPJ).",
  },
  {
    question: "Como acompanho minha solicitação com segurança?",
    answer:
      "Após o envio, você recebe um número de protocolo e um link autenticado temporário. Por segurança, dados financeiros nunca ficam acessíveis em links públicos sem verificação.",
  },
  {
    question: "A Avellari é um banco?",
    answer:
      "Não. A Avellari atua como plataforma tecnológica de originação, validação e formalização de operações de antecipação de recebíveis médicos junto a parceiros financeiros autorizados, sem custódia de recursos de terceiros.",
  },
];

export default function PerguntasFrequentesPage() {
  const breadcrumb = [
    { name: "Início", path: "/" },
    { name: "Perguntas frequentes", path: "/perguntas-frequentes" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <JsonLd
        data={buildGraphJsonLd([
          buildWebPageSchema({
            path: "/perguntas-frequentes",
            name: "Perguntas Frequentes sobre Antecipação de Plantões Médicos",
            description:
              "Respostas objetivas sobre simulação, custos, documentação, titularidade bancária e segurança na Avellari.",
            datePublished: "2026-12-09",
            dateModified: "2026-12-09",
            breadcrumb,
          }),
          buildFaqSchema(ALL_FAQS),
        ])}
      />
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Breadcrumbs items={breadcrumb} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          Central de respostas
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
          Perguntas frequentes
        </h1>
        <p className="mt-3 text-base text-[#55615D]">
          Respostas diretas e transparentes sobre como antecipar plantões,
          honorários e notas fiscais médicas pela Avellari.
        </p>

        <div className="mt-8 bg-[#FFFFFF] px-6 py-2 border border-[#12382F]/14">
          <FaqAccordion items={ALL_FAQS} />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-[#12382F]/16 bg-[#FFFFFF] p-6">
          <div>
            <p className="font-semibold text-sm text-[#12382F]">
              Ainda tem alguma dúvida específica?
            </p>
            <p className="text-xs text-[#55615D]">
              Consulte nosso glossário financeiro médico ou fale com nossa equipe.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/#simulador"
              className="bg-[#12382F] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF]"
            >
              Simular agora
            </Link>
            <Link
              href="/contato"
              className="border border-[#12382F]/25 px-5 py-2.5 text-xs font-medium text-[#12382F]"
            >
              Falar com a Avellari
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
