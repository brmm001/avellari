import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Antecipação de Honorários Médicos | Simule Online | Avellari",
  description:
    "Antecipe honorários médicos de plantões, procedimentos e consultas já realizados. Simulação online transparente para médicos PF e PJ pela Avellari.",
  path: "/antecipacao-de-honorarios-medicos",
});

export default function HonorariosMedicosPage() {
  return (
    <CommercialPageTemplate
      path="/antecipacao-de-honorarios-medicos"
      eyebrow="Antecipação de honorários médicos"
      h1="Previsibilidade financeira para seus honorários médicos"
      subtitle="Transforme honorários de plantões, procedimentos e atendimentos já executados em caixa antecipado com transparência total antes de qualquer aceite."
      serviceName="Antecipação de Honorários Médicos"
      serviceType="Originação de cessão de honorários médicos"
      audience="Médicos especialistas, clínicos e cirurgiões (PF e PJ)"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Antecipação de honorários médicos", path: "/antecipacao-de-honorarios-medicos" },
      ]}
      sections={[
        {
          heading: "Quais honorários médicos podem ser analisados?",
          directAnswer:
            "Podem ser submetidos à análise honorários de serviços médicos comprovadamente já prestados a hospitais, clínicas, cooperativas e empresas gestoras de saúde, com previsão de pagamento definida.",
          bullets: [
            "Plantões médicos diurnos, noturnos e de sobreaviso já cumpridos.",
            "Honorários de procedimentos, visitas hospitalares e consultas faturadas via clínica ou cooperativa.",
            "Notas fiscais de serviços médicos (NFSe) ou demonstrativos de produção fechados.",
          ],
        },
        {
          heading: "Como funciona a validação sem expor pacientes?",
          directAnswer:
            "A análise utiliza exclusivamente documentos administrativos e fiscais (NFSe, demonstrativo de repasse, escala fechada ou contrato). Jamais solicitamos prontuários ou dados clínicos de pacientes.",
          paragraphs: [
            "Todo documento enviado é armazenado em cofre S3 privado com acesso restrito por links temporários autenticados.",
          ],
        },
      ]}
      faq={[
        {
          question: "Posso antecipar honorários de mais de uma clínica ou hospital?",
          answer:
            "Sim. Você pode enviar solicitações para diferentes pagadores e acompanhar todas as operações em andamento no Painel do Médico.",
        },
      ]}
      relatedLinks={[
        { label: "Nota fiscal médica (NFSe)", href: "/antecipacao-de-nota-fiscal-medica", desc: "Antecipe NFSe médica em PDF ou XML." },
        { label: "Para médicos PJ", href: "/antecipacao-para-medicos-pj", desc: "Operação voltada a empresas médicas PJ." },
        { label: "Calculadora de hora médica", href: "/ferramentas/calculadora-hora-medica", desc: "Calcule o valor real da sua hora." },
        { label: "Glossário financeiro médico", href: "/glossario", desc: "Entenda deságio, glosa e cessão." },
      ]}
    />
  );
}
