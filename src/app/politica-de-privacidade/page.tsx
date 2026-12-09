import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD)",
  description:
    "Política de privacidade, segurança da informação, retenção de dados e exercício de direitos do titular conforme a LGPD na plataforma Avellari.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
          LGPD · Transparência e Proteção de Dados
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F]">
          Política de Privacidade
        </h1>
        <div className="mt-8 space-y-6 border-t border-[#12382F]/14 pt-6 text-sm leading-relaxed text-[#171B1D]/85">
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              1. Dados coletados e finalidade estrita
            </h2>
            <p className="mt-2 text-[#55615D]">
              Coletamos exclusivamente os dados necessários para simulação,
              identificação profissional (nome, CPF, CRM, e-mail, WhatsApp,
              CNPJ quando PJ), validação de recebíveis médicos, prevenção a
              fraudes, análise de crédito e formalização contratual.{" "}
              <strong>
                A Avellari jamais solicita nem armazena prontuários ou dados
                clínicos de pacientes.
              </strong>
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              2. Segurança, criptografia e armazenamento privado
            </h2>
            <p className="mt-2 text-[#55615D]">
              Dados sensíveis como CPF, dados bancários e credenciais MFA são
              armazenados com criptografia AES-256-GCM em repouso e tráfego
              criptografado em trânsito. Documentos comprobatórios residem em
              armazenamento privado com acesso autenticado por links
              temporários, nunca em URLs públicas.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              3. Marketing e consentimento independente
            </h2>
            <p className="mt-2 text-[#55615D]">
              A contratação ou solicitação de antecipação jamais é condicionada
              ao aceite de comunicações publicitárias. Nunca enviamos CPF,
              documentos, dados bancários ou valores financeiros sensíveis para
              plataformas de anúncios.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#12382F]">
              4. Retenção e direitos dos titulares (art. 18 da LGPD)
            </h2>
            <p className="mt-2 text-[#55615D]">
              Você pode consultar, exportar seus dados, revogar consentimentos
              comerciais ou solicitar retificação/eliminação diretamente pelo
              Painel do Médico (aba Perfil). Registros relacionados a contratos
              formalizados e lançamentos financeiros obedecem aos prazos legais
              e regulatórios de guarda obrigatória.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
