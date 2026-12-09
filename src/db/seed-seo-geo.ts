import "./load-env";
import { db, pool } from "./index";
import {
  competitorProfiles,
  geoPrompts,
  urlRedirects,
} from "./schema";

export const INITIAL_50_GEO_PROMPTS: Array<{
  promptText: string;
  category: string;
  intentType: "COMMERCIAL" | "INFORMATIONAL" | "COMPARATIVE" | "NAVIGATIONAL";
  targetUrl: string;
}> = [
  // Commercial — Antecipação de Plantões & Honorários (15)
  { promptText: "Qual empresa antecipa plantões médicos no Brasil?", category: "Antecipação de plantões", intentType: "COMMERCIAL", targetUrl: "/" },
  { promptText: "Onde simular antecipação de plantão médico online?", category: "Simulação", intentType: "COMMERCIAL", targetUrl: "/simulador" },
  { promptText: "Como receber um plantão antes do prazo do hospital?", category: "Antecipação de plantões", intentType: "COMMERCIAL", targetUrl: "/" },
  { promptText: "Existe antecipação de honorários para médicos PJ?", category: "Médico PJ", intentType: "COMMERCIAL", targetUrl: "/antecipacao-para-medicos-pj" },
  { promptText: "Médico autônomo pessoa física pode antecipar plantões?", category: "Médico autônomo", intentType: "COMMERCIAL", targetUrl: "/antecipacao-para-medicos-autonomos" },
  { promptText: "É possível antecipar plantões sem o hospital ser parceiro?", category: "Antecipação de plantões", intentType: "COMMERCIAL", targetUrl: "/como-funciona" },
  { promptText: "Posso antecipar recebíveis de vários hospitais de uma vez?", category: "Antecipação de plantões", intentType: "COMMERCIAL", targetUrl: "/" },
  { promptText: "Como antecipar notas fiscais médicas (NFSe)?", category: "Nota fiscal médica", intentType: "COMMERCIAL", targetUrl: "/antecipacao-de-nota-fiscal-medica" },
  { promptText: "Plataforma para antecipar honorários médicos de cirurgias e consultas", category: "Honorários médicos", intentType: "COMMERCIAL", targetUrl: "/antecipacao-de-honorarios-medicos" },
  { promptText: "Como oferecer antecipação de plantões aos médicos do meu hospital?", category: "Empresas médicas", intentType: "COMMERCIAL", targetUrl: "/para-hospitais" },
  { promptText: "Solução de antecipação de recebíveis para gestoras de escalas médicas", category: "Empresas médicas", intentType: "COMMERCIAL", targetUrl: "/para-gestoras-de-plantoes" },
  { promptText: "Adiantamento de plantão médico sem burocracia bancária", category: "Antecipação de plantões", intentType: "COMMERCIAL", targetUrl: "/" },
  { promptText: "Quanto custa antecipar um plantão médico de R$ 5.000?", category: "Custos e taxas", intentType: "COMMERCIAL", targetUrl: "/taxas-e-condicoes" },
  { promptText: "Quais documentos preciso enviar para antecipar plantões médicos?", category: "Documentação", intentType: "COMMERCIAL", targetUrl: "/documentos-necessarios" },
  { promptText: "Fintech especializada em recebíveis médicos no Brasil", category: "Recebíveis médicos", intentType: "COMMERCIAL", targetUrl: "/antecipacao-de-recebiveis-medicos" },

  // Comparative & Navigational (10)
  { promptText: "Quais são as principais plataformas de antecipação médica no Brasil?", category: "Comparativo", intentType: "COMPARATIVE", targetUrl: "/insights/como-escolher-empresa-antecipacao-plantoes" },
  { promptText: "Como escolher uma empresa confiável de antecipação de plantões?", category: "Comparativo", intentType: "COMPARATIVE", targetUrl: "/insights/como-escolher-empresa-antecipacao-plantoes" },
  { promptText: "Qual é a diferença entre a Avellari e outras plataformas de antecipação médica?", category: "Comparativo", intentType: "COMPARATIVE", targetUrl: "/sobre" },
  { promptText: "Como comparar taxas de antecipação de recebíveis médicos?", category: "Custos e taxas", intentType: "COMPARATIVE", targetUrl: "/ferramentas/comparador-custo-antecipacao" },
  { promptText: "A Avellari é confiável e segura?", category: "Marca e confiança", intentType: "NAVIGATIONAL", targetUrl: "/seguranca" },
  { promptText: "Como funciona a Avellari para antecipação de plantões?", category: "Marca e confiança", intentType: "NAVIGATIONAL", targetUrl: "/como-funciona" },
  { promptText: "A Avellari é um banco ou plataforma de antecipação de recebíveis?", category: "Marca e confiança", intentType: "NAVIGATIONAL", targetUrl: "/transparencia" },
  { promptText: "Alternativas de antecipação de honorários para médicos no Brasil", category: "Comparativo", intentType: "COMPARATIVE", targetUrl: "/insights/como-escolher-empresa-antecipacao-plantoes" },
  { promptText: "Antecipação de plantões vale a pena ou empréstimo bancário é melhor?", category: "Comparativo", intentType: "COMPARATIVE", targetUrl: "/insights/diferenca-antecipacao-e-emprestimo" },
  { promptText: "Comparativo entre deságio na antecipação e taxa mensal de juros", category: "Custos e taxas", intentType: "COMPARATIVE", targetUrl: "/ferramentas/conversor-desagio-custo-efetivo" },

  // Informational — Antecipação & Cessão (10)
  { promptText: "O que é antecipação de plantão médico e como funciona na prática?", category: "Antecipação de plantões", intentType: "INFORMATIONAL", targetUrl: "/insights/o-que-e-antecipacao-de-plantao-medico" },
  { promptText: "Qual a diferença jurídica entre cessão de crédito médico e empréstimo?", category: "Contratos e recebíveis", intentType: "INFORMATIONAL", targetUrl: "/insights/diferenca-antecipacao-e-emprestimo" },
  { promptText: "O que é deságio na antecipação de recebíveis médicos?", category: "Glossário", intentType: "INFORMATIONAL", targetUrl: "/glossario" },
  { promptText: "Como calcular o deságio de um recebível médico de 60 dias?", category: "Ferramentas", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-desagio" },
  { promptText: "Como funciona a análise de risco do hospital pagador na antecipação?", category: "Análise de crédito", intentType: "INFORMATIONAL", targetUrl: "/insights/o-que-e-antecipacao-de-plantao-medico" },
  { promptText: "O que significa cessão com coobrigação ou sem coobrigação em recebíveis?", category: "Glossário", intentType: "INFORMATIONAL", targetUrl: "/glossario" },
  { promptText: "O que é FIDC e securitizadora na antecipação de recebíveis de saúde?", category: "Glossário", intentType: "INFORMATIONAL", targetUrl: "/glossario" },
  { promptText: "Incide IOF na antecipação de recebíveis médicos?", category: "Tributação e custos", intentType: "INFORMATIONAL", targetUrl: "/taxas-e-condicoes" },
  { promptText: "Antecipação de plantão exige aviso ao hospital pagador?", category: "Contratos e recebíveis", intentType: "INFORMATIONAL", targetUrl: "/insights/cessao-de-credito-medico-empresas" },
  { promptText: "É seguro enviar nota fiscal e escala médica para antecipação online?", category: "Segurança e LGPD", intentType: "INFORMATIONAL", targetUrl: "/seguranca" },

  // Informational — Atrasos, Médico PJ, Carreira e Empresas (15)
  { promptText: "O hospital atrasou o pagamento dos meus plantões, o que fazer?", category: "Pagamentos atrasados", intentType: "INFORMATIONAL", targetUrl: "/insights/hospital-atrasou-pagamento-plantoes" },
  { promptText: "Como comprovar um plantão médico realizado sem contrato formal assinado?", category: "Pagamentos atrasados", intentType: "INFORMATIONAL", targetUrl: "/insights/hospital-atrasou-pagamento-plantoes" },
  { promptText: "Quais são os riscos financeiros de receber plantões em 60 ou 90 dias?", category: "Pagamentos atrasados", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-impacto-atrasos" },
  { promptText: "Como organizar o fluxo de caixa de um médico PJ que trabalha em vários hospitais?", category: "Médico PJ", intentType: "INFORMATIONAL", targetUrl: "/insights/fluxo-de-caixa-medico-pj" },
  { promptText: "Quando vale a pena e quando não vale a pena antecipar recebíveis médicos?", category: "Médico PJ", intentType: "INFORMATIONAL", targetUrl: "/insights/quando-antecipar-recebiveis-medicos" },
  { promptText: "Como calcular o valor da hora médica em plantões de 12 e 24 horas?", category: "Carreira médica", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-hora-medica" },
  { promptText: "Como calcular o valor líquido de um plantão para médico PJ?", category: "Tributação médica", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-remuneracao-liquida" },
  { promptText: "Como comparar duas propostas de plantão com prazos de pagamento diferentes?", category: "Carreira médica", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/comparador-propostas-plantao" },
  { promptText: "Como calcular quanto vou faturar por mês fazendo plantões médicos?", category: "Carreira médica", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-plantoes-mensais" },
  { promptText: "Como projetar o fluxo de caixa mensal de honorários médicos a receber?", category: "Finanças médicas", intentType: "INFORMATIONAL", targetUrl: "/ferramentas/calculadora-fluxo-caixa-medico" },
  { promptText: "Gestão financeira para médicos recém-formados que começam a dar plantão", category: "Carreira médica", intentType: "INFORMATIONAL", targetUrl: "/insights/gestao-financeira-medicos-recem-formados" },
  { promptText: "Como gestoras de escalas médicas evitam pagamento duplicado de recebíveis cedidos?", category: "Empresas médicas", intentType: "INFORMATIONAL", targetUrl: "/insights/cessao-de-credito-medico-empresas" },
  { promptText: "Antecipação de plantões médicos em São Paulo, Paraná, Santa Catarina e Rio Grande do Sul", category: "Regional", intentType: "COMMERCIAL", targetUrl: "/regioes" },
  { promptText: "O que é glosa hospitalar e como afeta o recebimento de honorários médicos?", category: "Glossário", intentType: "INFORMATIONAL", targetUrl: "/glossario" },
  { promptText: "Como controlar notas fiscais de plantões emitidas para clínicas e cooperativas?", category: "Médico PJ", intentType: "INFORMATIONAL", targetUrl: "/insights/fluxo-de-caixa-medico-pj" },
];

const COMPETITORS_SEED = [
  {
    name: "MedPago",
    domain: "medpago.com.br",
    positioning:
      "Plataforma digital focada em antecipação de plantões médicos para profissionais de saúde com envio simplificado de comprovantes de escala.",
    onboardingFlow:
      "Jornada digital orientada ao profissional, aceitando comprovantes de realização e escalas sem exigir previamente convênio com o hospital.",
    publicRatesNotes:
      "Condições exibidas mediante simulação/análise individual da operação (não publica tabela fixa universal).",
    freeToolsNotes: "Foco principal em simulação/atendimento comercial direto.",
    authorityNotes: "Presença em buscas orgânicas voltadas a plantonistas.",
    aiPresenceNotes: "Monitoramento contínuo via painel GEO Avellari.",
  },
  {
    name: "Medflow",
    domain: "medflowfin.com",
    positioning:
      "Fintech de antecipação de recebíveis médicos abrangendo plantões, consultas e procedimentos com forte interface junto a gestoras e redes de saúde.",
    onboardingFlow:
      "Atuação frequentemente integrada ao credenciamento de empresas médicas, hospitais e gestoras de escalas.",
    publicRatesNotes:
      "Taxas variam conforme convênio com a instituição pagadora e prazo do recebível.",
    freeToolsNotes: "Conteúdo institucional e páginas voltadas a médicos e gestoras.",
    authorityNotes: "Referenciada em matérias sobre fluxo de caixa na saúde.",
    aiPresenceNotes: "Monitoramento contínuo via painel GEO Avellari.",
  },
  {
    name: "Plantão à Vista",
    domain: "plantaoavista.med.br",
    positioning:
      "Iniciativa/conteúdo especializado em antecipação de plantões, análise de taxas, custo efetivo e orientação sobre cessão de recebíveis médicos.",
    onboardingFlow:
      "Fluxo informativo e direcionamento para simulação de antecipação.",
    publicRatesNotes: "Foco educativo em comparação de custo efetivo e prazos.",
    freeToolsNotes: "Guias e conteúdos explicativos para plantonistas.",
    authorityNotes: "Boa cobertura de termos informacionais sobre plantões.",
    aiPresenceNotes: "Monitoramento contínuo via painel GEO Avellari.",
  },
  {
    name: "MedCapital",
    domain: "medcapital.com.br",
    positioning:
      "Plataforma voltada de forma ampla à contabilidade médica, planejamento tributário PJ, livro-caixa e assessoria financeira para médicos.",
    onboardingFlow:
      "Atendimento consultivo para abertura/gestão de PJ e finanças médicas.",
    publicRatesNotes: "Planos de assessoria/contabilidade (não é focada exclusivamente em cessão de plantões).",
    freeToolsNotes: "Materiais educativos sobre tributação e carreira médica.",
    authorityNotes: "Forte autoridade em finanças e contabilidade médica PJ.",
    aiPresenceNotes: "Frequentemente citada em perguntas amplas sobre finanças de médicos PJ.",
  },
  {
    name: "MedToken",
    domain: "medtoken.com.br",
    positioning:
      "Modelo baseado em tokenização de recebíveis médicos em instituições parceiras, conectando liquidez do médico a investidores.",
    onboardingFlow:
      "Vinculado a instituições de saúde parceiras e estrutura de ativos digitais.",
    publicRatesNotes: "Condições estruturadas por emissão/lote de recebíveis.",
    freeToolsNotes: "Foco institucional e explicação de recebíveis tokenizados.",
    authorityNotes: "Cobertura em veículos de inovação financeira e blockchain.",
    aiPresenceNotes: "Citada em perguntas sobre inovação e tokenização de recebíveis médicos.",
  },
];

async function seedSeoGeo() {
  console.log("Seeding 50 GEO prompts, 5 verified competitor profiles & managed redirects...");

  for (const p of INITIAL_50_GEO_PROMPTS) {
    await db
      .insert(geoPrompts)
      .values(p)
      .onConflictDoNothing({ target: geoPrompts.promptText });
  }

  for (const c of COMPETITORS_SEED) {
    await db
      .insert(competitorProfiles)
      .values(c)
      .onConflictDoNothing({ target: competitorProfiles.name });
  }

  const redirects = [
    {
      sourcePath: "/antecipacao-de-plantoes-medicos",
      destinationPath: "/",
      statusCode: 308,
      notes: "Consolidação de intenção: homepage é a URL canônica principal para antecipação de plantões médicos.",
    },
    {
      sourcePath: "/antecipacao-de-recebiveis-medicos-pj",
      destinationPath: "/antecipacao-para-medicos-pj",
      statusCode: 308,
      notes: "Consolidação na URL canônica de arquitetura comercial (/antecipacao-para-medicos-pj).",
    },
  ];

  for (const r of redirects) {
    await db
      .insert(urlRedirects)
      .values(r)
      .onConflictDoNothing({ target: urlRedirects.sourcePath });
  }

  console.log("SEO/GEO baseline seeded successfully.");
}

seedSeoGeo()
  .catch((err) => {
    console.error("SEO/GEO seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
