import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Termos de Uso e Condições Operacionais",
  description:
    "Termos de uso da plataforma Avellari, natureza tecnológica da originação, regras de cessão de recebíveis e transparência financeira.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
          Condições Gerais
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F]">
          Termos de Uso
        </h1>
        <div className="mt-8 space-y-6 border-t border-[#12382F]/14 pt-6 text-sm leading-relaxed text-[#171B1D]/85">
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              1. Natureza da Plataforma
            </h2>
            <p className="mt-2 text-[#55615D]">
              A Avellari disponibiliza infraestrutura tecnológica para
              simulação, organização documental, validação e formalização de
              operações de antecipação de recebíveis médicos junto a parceiros
              financeiros, securitizadoras, FIDCs e instituições autorizadas. A
              Avellari não custodiará recursos de terceiros sem estrutura
              jurídica e regulatória apropriada.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              2. Simulação vs. Contratação Definitiva
            </h2>
            <p className="mt-2 text-[#55615D]">
              As simulações exibidas na página inicial têm caráter estimativo e
              não constituem aprovação automática nem garantia de crédito. A
              operação somente se concretiza após validação dos recebíveis,
              análise do pagador, aprovação do parceiro financeiro, verificação
              da titularidade bancária e assinatura eletrônica da oferta
              definitiva pelo médico.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              3. Veracidade dos Recebíveis e Vedação à Duplicidade
            </h2>
            <p className="mt-2 text-[#55615D]">
              O solicitante declara que os plantões e serviços médicos já foram
              efetivamente prestados e que os direitos creditórios não foram
              cedidos, empenhados ou antecipados anteriormente a terceiros.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              4. Caráter Facultativo
            </h2>
            <p className="mt-2 text-[#55615D]">
              Quando disponibilizada em parceria com hospitais, clínicas ou
              cooperativas, a antecipação é estritamente facultativa, jamais
              condicionando a obtenção ou manutenção de escalas médicas.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
