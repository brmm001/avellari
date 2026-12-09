import type { Metadata } from "next";
import { CommercialPageTemplate } from "@/components/CommercialPageTemplate";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Como Funciona a Antecipação de Plantões Médicos | Avellari",
  description:
    "Veja passo a passo como simular, enviar comprovantes, receber oferta definitiva e assinar eletronicamente sua antecipação de plantões médicos na Avellari.",
  path: "/como-funciona",
});

export default function ComoFuncionaPage() {
  return (
    <CommercialPageTemplate
      path="/como-funciona"
      eyebrow="Passo a passo transparente"
      h1="Como funciona a antecipação de plantões na Avellari"
      subtitle="Da simulação instantânea sem cadastro até o desembolso pelo parceiro financeiro: entenda cada etapa, prazos e critérios de aprovação."
      serviceName="Antecipação Digital de Plantões e Honorários Médicos"
      serviceType="Originação de cessão de recebíveis médicos"
      audience="Médicos PF, Médicos PJ e Empresas Médicas"
      breadcrumb={[
        { name: "Início", path: "/" },
        { name: "Como funciona", path: "/como-funciona" },
      ]}
      sections={[
        {
          heading: "Etapa 1 — Simulação instantânea sem cadastro",
          directAnswer:
            "Você informa o valor total a receber e a data prevista de pagamento (ou escolhe entre 15, 30, 45, 60 ou 90 dias) para ver deságio estimado, tributos aplicáveis e valor líquido.",
          paragraphs: [
            "A simulação consulta diretamente as regras vigentes do motor financeiro da Avellari no servidor. Não exigimos criação prévia de conta nem login para simular.",
          ],
        },
        {
          heading: "Etapa 2 — Solicitação progressiva sem sair da mesma página",
          directAnswer:
            "Ao clicar em Quero receber antecipadamente, você preenche nome, CPF, CRM/UF, WhatsApp, e-mail, informa o hospital ou empresa pagadora e anexa seus comprovantes pelo celular ou computador.",
          bullets: [
            "Aceita um ou múltiplos plantões/notas na mesma solicitação.",
            "Não bloqueia pré-solicitações caso o hospital ainda não seja cadastrado.",
            "Permite enviar pré-solicitação e complementar documentos depois.",
            "Cria sua conta progressivamente e emite link seguro para acompanhamento.",
          ],
        },
        {
          heading: "Etapa 3 — Validação documental, risco e oferta definitiva",
          directAnswer:
            "A equipe da Avellari valida a existência do serviço prestado, verifica ausência de duplicidade ou cessão anterior, analisa o pagador e submete a operação ao parceiro financeiro.",
          paragraphs: [
            "Aprovada a operação, você recebe uma oferta definitiva com a identificação do adquirente (FIDC/Securitizadora), deságio definitivo, tributos, valor líquido, validade e responsabilidades das partes.",
          ],
        },
        {
          heading: "Etapa 4 — Conferência de titularidade, assinatura e desembolso",
          directAnswer:
            "A contratação somente ocorre após você confirmar sua conta bancária de mesma titularidade (CPF ou CNPJ) e assinar eletronicamente o instrumento de cessão pelo celular.",
          paragraphs: [
            "O desembolso é realizado diretamente pelo parceiro financeiro indicado no contrato após as verificações finais.",
          ],
        },
      ]}
      faq={[
        {
          question: "Enviar uma solicitação me obriga a contratar?",
          answer:
            "Não. A solicitação inicia apenas a análise. A contratação só se formaliza se você revisar e aceitar expressamente a oferta definitiva.",
        },
        {
          question: "Posso retomar uma solicitação interrompida?",
          answer:
            "Sim. Após a etapa de identificação, salvamos seu rascunho com segurança e geramos um link temporário autenticado para continuar de onde parou.",
        },
      ]}
      relatedLinks={[
        { label: "Taxas e condições", href: "/taxas-e-condicoes", desc: "Metodologia de cálculo do deságio e IOF." },
        { label: "Documentos necessários", href: "/documentos-necessarios", desc: "Comprovantes aceitos sem prontuários clínicos." },
        { label: "Segurança e LGPD", href: "/seguranca", desc: "Criptografia, cofre privado e privacidade." },
        { label: "Simulador online", href: "/simulador", desc: "Calcule em segundos sem cadastro." },
      ]}
    />
  );
}
