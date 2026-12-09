export interface InsightSource {
  title: string;
  publisher: string;
  url: string;
}

export interface InsightSection {
  heading: string;
  directAnswer: string;
  paragraphs: string[];
  bullets?: string[];
  table?: { headers: string[]; rows: string[][] };
}

export interface InsightArticle {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  category:
    | "Antecipação de plantões"
    | "Pagamentos hospitalares"
    | "Gestão financeira para médicos PJ"
    | "Carreira médica"
    | "Gestão de empresas médicas"
    | "Contratos e recebíveis";
  cluster:
    | "antecipacao-medica"
    | "pagamentos-atrasados"
    | "medico-pj"
    | "carreira-remuneracao"
    | "empresas-medicas"
    | "comparativo";
  publishedAt: string;
  reviewedAt: string;
  readingMinutes: number;
  authorName: string;
  reviewerNote?: string;
  commercialPath: string;
  commercialCtaLabel: string;
  toolPath: string;
  glossarySlugs: string[];
  relatedSlugs: string[];
  sections: InsightSection[];
  faq?: Array<{ question: string; answer: string }>;
  sources: InsightSource[];
}

export const INSIGHTS_CATEGORIES = [
  "Antecipação de plantões",
  "Pagamentos hospitalares",
  "Gestão financeira para médicos PJ",
  "Carreira médica",
  "Gestão de empresas médicas",
  "Contratos e recebíveis",
] as const;

export const INSIGHTS_ARTICLES: InsightArticle[] = [
  {
    slug: "o-que-e-antecipacao-de-plantao-medico",
    title: "O que é antecipação de plantão médico e como funciona na prática",
    metaTitle: "O Que É Antecipação de Plantão Médico e Como Funciona | Avellari",
    metaDescription:
      "Entenda como funciona a antecipação de plantões médicos por cessão de recebíveis, quais documentos são analisados, como o deságio é calculado e os cuidados antes de contratar.",
    summary:
      "Guia objetivo sobre a cessão de recebíveis de plantões médicos já realizados: etapas, análise do pagador, cálculo transparente de custos e diferença entre simulação e contratação.",
    category: "Antecipação de plantões",
    cluster: "antecipacao-medica",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 6,
    authorName: "Equipe Editorial Avellari",
    commercialPath: "/",
    commercialCtaLabel: "Simular antecipação de plantões agora",
    toolPath: "/simulador",
    glossarySlugs: ["recebivel-medico", "cessao-de-credito", "desagio", "sacado"],
    relatedSlugs: [
      "diferenca-antecipacao-e-emprestimo",
      "quando-antecipar-recebiveis-medicos",
      "como-escolher-empresa-antecipacao-plantoes",
    ],
    sections: [
      {
        heading: "O que é a antecipação de plantões médicos?",
        directAnswer:
          "A antecipação de plantões médicos é uma operação de cessão de recebíveis pela qual o médico (PF ou PJ) recebe antecipadamente o valor líquido de serviços médicos que já executou e cujo pagamento pelo hospital, clínica ou cooperativa ocorrerá em data futura.",
        paragraphs: [
          "No Brasil, é comum que hospitais, operadoras e empresas gestoras de escalas paguem plantões em ciclos de 30, 45, 60 ou até 90 dias após o encerramento da competência. Nesse intervalo, o médico já entregou o trabalho, mas ainda não dispõe do recurso em conta.",
          "Por meio da cessão de crédito prevista nos artigos 286 a 298 do Código Civil (Lei nº 10.406/2002), o direito creditório comprovado é transferido a um adquirente autorizado (como securitizadora, FIDC ou instituição parceira), que adianta o valor líquido descontando o deságio e os tributos aplicáveis.",
        ],
      },
      {
        heading: "Como funciona o processo do início ao pagamento?",
        directAnswer:
          "O fluxo passa por quatro etapas distintas: simulação estimada, envio da solicitação com comprovação do serviço, análise documental e do pagador, e contratação eletrônica somente após sua aprovação expressa da oferta definitiva.",
        paragraphs: [
          "É essencial separar simulação de contratação. Na simulação, você vê uma estimativa transparente baseada em valor e prazo. Na solicitação, a equipe verifica se o plantão foi efetivamente realizado, checa inexistência de duplicidade ou cessão anterior e avalia o risco do pagador.",
        ],
        bullets: [
          "1. Simulação: informe valor a receber e data prevista (ou prazo de 15 a 90 dias) para ver deságio e valor líquido estimado.",
          "2. Solicitação e comprovação: informe seus dados, o hospital/empresa pagadora e anexe nota fiscal, escala ou demonstrativo.",
          "3. Validação e aprovação: conferência documental, validação do recebível junto ao pagador e aprovação do parceiro financeiro.",
          "4. Oferta definitiva e desembolso: revisão de custos finais, verificação de titularidade bancária, assinatura eletrônica e pagamento pelo adquirente.",
        ],
      },
      {
        heading: "Exemplo numérico verificável",
        directAnswer:
          "Em um recebível de R$ 5.000,00 com vencimento em 30 dias e taxa ilustrativa de 2,25% ao mês (base linear 30 dias), o deságio estimado é de R$ 112,50; somando-se IOF de referência (0,38% fixo + 0,0082%/dia = R$ 31,30), o custo total estimado é R$ 143,80 e o valor líquido estimado é R$ 4.856,20.",
        paragraphs: [
          "Os números acima ilustram a metodologia matemática exata utilizada no simulador. As condições definitivas variam conforme o pagador, o prazo exato até o vencimento, o veículo adquirente e eventuais tributos aplicáveis à estrutura contratada.",
        ],
        table: {
          headers: ["Componente", "Fórmula / Critério", "Exemplo (R$ 5.000 / 30d)"],
          rows: [
            ["Valor nominal", "Valor comprovado dos plantões realizados", "R$ 5.000,00"],
            ["Deságio estimado", "Nominal × taxa mensal × (dias / 30)", "− R$ 112,50"],
            ["IOF estimado", "0,38% fixo + 0,0082% × dias (teto 365d)", "− R$ 31,30"],
            ["Valor líquido estimado", "Nominal − deságio − tributos/custos", "R$ 4.856,20"],
          ],
        },
      },
      {
        heading: "Quais são os principais cuidados e limitações?",
        directAnswer:
          "Somente serviços efetivamente realizados podem ser antecipados, o mesmo recebível jamais pode ser cedido duas vezes e a conta bancária de destino deve obrigatoriamente pertencer ao mesmo CPF (PF) ou CNPJ (PJ) do cedente.",
        paragraphs: [
          "Além disso, nunca anexe prontuários ou dados clínicos de pacientes na documentação — a validação exige apenas comprovação administrativa/fiscal da prestação e do valor a receber.",
        ],
      },
    ],
    faq: [
      {
        question: "Posso antecipar vários plantões em uma única solicitação?",
        answer:
          "Sim. Você pode agrupar múltiplos plantões ou notas fiscais na mesma solicitação, informando valor e vencimento de cada recebível.",
      },
      {
        question: "O hospital precisa ser parceiro da Avellari?",
        answer:
          "Não é obrigatório para iniciar a pré-solicitação. Você pode informar manualmente o nome e CNPJ do pagador, ficando a aprovação sujeita à validação do recebível e análise do sacado.",
      },
    ],
    sources: [
      {
        title: "Código Civil Brasileiro — Da Cessão de Crédito (Arts. 286 a 298)",
        publisher: "Planalto / Presidência da República (Lei nº 10.406/2002)",
        url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
      },
      {
        title: "Regulamento do IOF — Decreto nº 6.306/2007",
        publisher: "Receita Federal / Planalto",
        url: "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm",
      },
      {
        title: "Lei nº 14.063/2020 — Assinaturas Eletrônicas",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l14063.htm",
      },
    ],
  },
  {
    slug: "diferenca-antecipacao-e-emprestimo",
    title: "Qual é a diferença entre antecipação de recebíveis e empréstimo bancário?",
    metaTitle: "Diferença Entre Antecipação de Recebíveis e Empréstimo Médico | Avellari",
    metaDescription:
      "Compare antecipação de plantões médicos (cessão de crédito) com empréstimo pessoal ou capital de giro: natureza jurídica, endividamento, análise de risco e custos.",
    summary:
      "Entenda por que antecipar honorários de plantões já realizados não equivale a contratar um empréstimo tradicional e quando cada instrumento faz sentido.",
    category: "Contratos e recebíveis",
    cluster: "antecipacao-medica",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 5,
    authorName: "Equipe Editorial Avellari",
    commercialPath: "/antecipacao-de-recebiveis-medicos",
    commercialCtaLabel: "Simular antecipação de recebíveis",
    toolPath: "/ferramentas/calculadora-desagio",
    glossarySlugs: ["cessao-de-credito", "desagio", "risco-de-credito", "coobrigacao"],
    relatedSlugs: [
      "o-que-e-antecipacao-de-plantao-medico",
      "quando-antecipar-recebiveis-medicos",
    ],
    sections: [
      {
        heading: "Resposta direta: por que não são a mesma operação?",
        directAnswer:
          "No empréstimo, você toma dinheiro emprestado de uma instituição financeira e cria uma dívida parcelada com juros; na antecipação de recebíveis, você transfere por cessão de crédito um valor que já trabalhou para receber, convertendo um ativo futuro em caixa presente mediante deságio.",
        paragraphs: [
          "Essa distinção jurídica (mútuo bancário vs. cessão onerosa de direitos creditórios nos arts. 286–298 do Código Civil) impacta tanto a análise de risco — que passa a considerar fortemente a qualidade do hospital ou empresa pagadora — quanto a organização do balanço do médico PJ.",
        ],
        table: {
          headers: ["Critério", "Antecipação de Recebíveis", "Empréstimo Bancário"],
          rows: [
            ["Natureza jurídica", "Cessão de crédito de serviço já prestado", "Contrato de mútuo (dívida nova)"],
            ["Lastro", "Plantões, honorários ou NFSe comprovados", "Score pessoal/PJ ou garantias reais"],
            ["Liquidação", "Pagamento esperado pelo sacado no vencimento", "Parcelas mensais pagas pelo tomador"],
            ["Foco da análise", "Veracidade do serviço e risco do pagador", "Endividamento e capacidade do tomador"],
          ],
        },
      },
      {
        heading: "Atenção às cláusulas de responsabilidade",
        directAnswer:
          "Mesmo não sendo um empréstimo tradicional, o cedente sempre responde pela existência e legitimidade do crédito (art. 295 do Código Civil), devendo verificar expressamente na minuta se há ou não cláusula de coobrigação em caso de inadimplência do sacado.",
        paragraphs: [
          "Leia sempre a oferta definitiva e o instrumento contratual completo antes da assinatura eletrônica. Na Avellari, todas as condições, responsabilidades e o adquirente responsável são exibidos previamente.",
        ],
      },
    ],
    sources: [
      {
        title: "Código Civil Brasileiro — Arts. 286 a 298 e Arts. 586 a 592",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
      },
      {
        title: "Resolução CVM nº 175 — Fundos de Investimento (Anexo Normativo II — FIDC)",
        publisher: "Comissão de Valores Mobiliários (CVM)",
        url: "https://conteudo.cvm.gov.br/legislacao/resolucoes/resol175.html",
      },
    ],
  },
  {
    slug: "hospital-atrasou-pagamento-plantoes",
    title: "O hospital atrasou o pagamento dos meus plantões: como agir e proteger seu caixa",
    metaTitle: "Hospital Atrasou Pagamento de Plantões: Como Comprovar e Agir | Avellari",
    metaDescription:
      "Saiba como organizar comprovantes de plantões realizados, reduzir exposição a atrasos de hospitais e gestoras e quais passos práticos adotar sem prometer resultados jurídicos.",
    summary:
      "Checklist administrativo e financeiro para médicos lidarem com atrasos de pagamento hospitalar, documentarem plantões realizados e mitigarem concentração em um único pagador.",
    category: "Pagamentos hospitalares",
    cluster: "pagamentos-atrasados",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 6,
    authorName: "Equipe Editorial Avellari",
    reviewerNote:
      "Conteúdo informativo de gestão financeira. Medidas judiciais ou trabalhistas devem sempre ser avaliadas por advogado habilitado conforme o contrato específico.",
    commercialPath: "/documentos-necessarios",
    commercialCtaLabel: "Ver documentos aceitos para análise",
    toolPath: "/ferramentas/calculadora-impacto-atrasos",
    glossarySlugs: ["inadimplencia", "glosa", "prazo-medio-de-recebimento", "nota-fiscal-medica"],
    relatedSlugs: [
      "fluxo-de-caixa-medico-pj",
      "quando-antecipar-recebiveis-medicos",
    ],
    sections: [
      {
        heading: "Primeiro passo: organize provas documentais sem expor pacientes",
        directAnswer:
          "Antes de qualquer cobrança administrativa ou avaliação financeira, reúna provas objetivas da execução dos plantões — preservando estritamente o sigilo médico (sem prontuários ou dados de pacientes).",
        paragraphs: [
          "Muitos atrasos se prolongam por falhas administrativas de fechamento de escala ou divergência na emissão da nota fiscal. Manter um dossiê mensal organizado reduz drasticamente o risco de glosas e disputas.",
        ],
        bullets: [
          "Escala oficial publicada ou espelho de ponto/fechamento da unidade.",
          "Contrato de prestação de serviços (PJ, cooperativa ou RPA) com prazo de pagamento expresso.",
          "Nota Fiscal de Serviços (NFSe) emitida e protocolo/e-mail de envio ao faturamento.",
          "Demonstrativo de produção ou confirmação escrita da coordenação de escala.",
        ],
      },
      {
        heading: "Como reduzir a vulnerabilidade do seu caixa a atrasos de 60–90 dias",
        directAnswer:
          "Diversificar pagadores, medir o prazo médio de recebimento (PMR) e constituir reserva equivalente a pelo menos dois meses de despesas fixas são as medidas estruturais mais eficazes contra atrasos.",
        paragraphs: [
          "Importante: recebíveis já vencidos e inadimplidos normalmente não são elegíveis para antecipação comum — a antecipação atua sobre recebíveis a vencer, de pagadores regulares, ajudando a estabilizar o fluxo de caixa preventivamente.",
        ],
      },
    ],
    sources: [
      {
        title: "Código de Ética Médica — Sigilo Profissional (Resolução CFM nº 2.217/2018)",
        publisher: "Conselho Federal de Medicina (CFM)",
        url: "https://portal.cfm.org.br/etica-medica/codigo-2010/codigo-de-etica-medica-res-2217-2018/",
      },
      {
        title: "Lei Geral de Proteção de Dados (Lei nº 13.709/2018)",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
      },
    ],
  },
  {
    slug: "fluxo-de-caixa-medico-pj",
    title: "Como organizar o fluxo de caixa e as notas fiscais de um médico PJ",
    metaTitle: "Fluxo de Caixa e Notas Fiscais para Médico PJ: Guia Prático | Avellari",
    metaDescription:
      "Aprenda a controlar recebimentos de múltiplos hospitais, separar conta PJ de PF, conciliar NFSe e evitar descasamento de impostos mensais.",
    summary:
      "Método prático para médicos que atuam como Pessoa Jurídica em diferentes hospitais, clínicas e cooperativas manterem previsibilidade de caixa e controle fiscal.",
    category: "Gestão financeira para médicos PJ",
    cluster: "medico-pj",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 6,
    authorName: "Equipe Editorial Avellari",
    reviewerNote:
      "Orientações gerais de organização financeira; decisões de enquadramento tributário (Simples Nacional, Fator R, Lucro Presumido) devem ser validadas com contador especializado.",
    commercialPath: "/antecipacao-para-medicos-pj",
    commercialCtaLabel: "Conhecer antecipação para médicos PJ",
    toolPath: "/ferramentas/calculadora-fluxo-caixa-medico",
    glossarySlugs: ["fluxo-de-caixa", "capital-de-giro", "nota-fiscal-medica", "prazo-medio-de-recebimento"],
    relatedSlugs: [
      "quando-antecipar-recebiveis-medicos",
      "gestao-financeira-medicos-recem-formados",
    ],
    sections: [
      {
        heading: "Por que o médico PJ sente aperto de caixa mesmo faturando bem?",
        directAnswer:
          "O aperto surge do descasamento entre o regime de competência dos impostos/despesas mensais e o prazo real de recebimento dos hospitais (frequentemente 45 a 90 dias).",
        paragraphs: [
          "Quando o profissional emite a NFSe no início do mês seguinte ao plantão, os tributos e despesas fixas (contador, CRM, aluguel, pró-labore) vencem em semanas, enquanto o valor da nota pode demorar dois meses para cair na conta PJ.",
        ],
        bullets: [
          "Separe rigorosamente conta bancária PJ (CNPJ) da conta pessoal (CPF).",
          "Registre cada plantão por data de execução, data prevista de pagamento e número da NFSe.",
          "Provisione o percentual tributário assim que emitir a nota fiscal.",
          "Avalie a antecipação de forma estratégica quando o custo do deságio for inferior ao custo de financiamento bancário ou atraso de obrigações.",
        ],
      },
    ],
    sources: [
      {
        title: "Lei Complementar nº 123/2006 — Estatuto Nacional da Microempresa e Empresa de Pequeno Porte (Simples Nacional)",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm",
      },
    ],
  },
  {
    slug: "quando-antecipar-recebiveis-medicos",
    title: "Quando vale a pena — e quando NÃO vale a pena — antecipar recebíveis médicos",
    metaTitle: "Quando Vale a Pena (e Quando Não Vale) Antecipar Plantões | Avellari",
    metaDescription:
      "Critérios objetivos e transparentes para o médico decidir quando a antecipação de plantões faz sentido financeiro e quando é melhor aguardar o vencimento.",
    summary:
      "Análise imparcial de custo-benefício: em quais cenários antecipar protege seu patrimônio e em quais situações esperar o prazo original é a escolha mais racional.",
    category: "Gestão financeira para médicos PJ",
    cluster: "medico-pj",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 5,
    authorName: "Equipe Editorial Avellari",
    commercialPath: "/taxas-e-condicoes",
    commercialCtaLabel: "Entender taxas e condições",
    toolPath: "/ferramentas/conversor-desagio-custo-efetivo",
    glossarySlugs: ["custo-efetivo", "desagio", "capital-de-giro"],
    relatedSlugs: [
      "fluxo-de-caixa-medico-pj",
      "diferenca-antecipacao-e-emprestimo",
      "como-escolher-empresa-antecipacao-plantoes",
    ],
    sections: [
      {
        heading: "Quando antecipar pode fazer sentido financeiro?",
        directAnswer:
          "A antecipação tende a fazer sentido quando o custo efetivo do deságio é menor do que o custo alternativo que o médico enfrentaria sem liquidez imediata — como juros de cheque especial, cartão rotativo, multas tributárias ou perda de desconto relevante à vista.",
        paragraphs: [
          "Também pode ajudar na transição de recém-formados que começaram a dar plantões mas ainda enfrentarão 45 a 60 dias até o primeiro repasse hospitalar.",
        ],
      },
      {
        heading: "Quando NÃO vale a pena antecipar?",
        directAnswer:
          "Não vale a pena antecipar se você já possui reserva de liquidez disponível sem penalidade ou se o recurso antecipado ficará parado em conta sem rendimento nem necessidade real, pagando deságio sem retorno correspondente.",
        paragraphs: [
          "Na Avellari, acreditamos que transparência inclui dizer claramente quando esperar o vencimento é a decisão mais econômica. Use o conversor de custo efetivo antes de decidir.",
        ],
      },
    ],
    sources: [
      {
        title: "Taxas de juros de operações de crédito — Estatísticas Públicas",
        publisher: "Banco Central do Brasil (BCB)",
        url: "https://www.bcb.gov.br/estatisticas/txjuros",
      },
    ],
  },
  {
    slug: "gestao-financeira-medicos-recem-formados",
    title: "Gestão financeira para médicos recém-formados: hora médica, escalas e caixa",
    metaTitle: "Gestão Financeira para Médicos Recém-Formados e Plantonistas | Avellari",
    metaDescription:
      "Como calcular sua hora médica real, comparar plantões de 12h e 24h, estruturar sua reserva inicial e lidar com os primeiros 60 dias até o pagamento.",
    summary:
      "Os fundamentos financeiros dos primeiros anos de plantão: cálculo de hora líquida, comparação de escalas e planejamento do ciclo de pagamento hospitalar.",
    category: "Carreira médica",
    cluster: "carreira-remuneracao",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 5,
    authorName: "Equipe Editorial Avellari",
    commercialPath: "/",
    commercialCtaLabel: "Simular antecipação de plantões",
    toolPath: "/ferramentas/calculadora-hora-medica",
    glossarySlugs: ["honorarios-medicos", "fluxo-de-caixa", "prazo-medio-de-recebimento"],
    relatedSlugs: [
      "fluxo-de-caixa-medico-pj",
      "o-que-e-antecipacao-de-plantao-medico",
    ],
    sections: [
      {
        heading: "Como avaliar corretamente uma proposta de plantão?",
        directAnswer:
          "Não olhe apenas o valor bruto do plantão: divida o valor líquido (após impostos e deslocamento) pelo total de horas dedicadas e considere o prazo de pagamento (30, 60 ou 90 dias).",
        paragraphs: [
          "Um plantão de 12h que exige 2 horas extras de deslocamento ocupa 14 horas reais. Quando somado a um prazo de pagamento de 60 ou 90 dias, o valor presente real pode ser menor do que uma escala mais próxima com pagamento em 30 dias.",
        ],
      },
    ],
    sources: [
      {
        title: "Demografia Médica no Brasil — Dados Públicos",
        publisher: "CFM / FMUSP",
        url: "https://portal.cfm.org.br/",
      },
    ],
  },
  {
    slug: "cessao-de-credito-medico-empresas",
    title: "Cessão de crédito médico para hospitais e gestoras: governança e conciliação",
    metaTitle: "Cessão de Crédito Médico para Hospitais e Gestoras de Escalas | Avellari",
    metaDescription:
      "Como hospitais, clínicas e empresas de escalas médicas estruturam confirmação em lote, notificação de cessão (art. 290 CC) e conciliação sem risco de pagamento duplicado.",
    summary:
      "Guia técnico para diretores financeiros e gestores de escalas médicas oferecerem antecipação facultativa ao corpo clínico com segurança jurídica e controle de contas a pagar.",
    category: "Gestão de empresas médicas",
    cluster: "empresas-medicas",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 6,
    authorName: "Equipe Editorial Avellari",
    commercialPath: "/antecipacao-para-empresas-medicas",
    commercialCtaLabel: "Conhecer solução para empresas médicas",
    toolPath: "/simulador",
    glossarySlugs: ["risco-sacado", "cessao-de-credito", "liquidacao-financeira", "conciliacao"],
    relatedSlugs: [
      "o-que-e-antecipacao-de-plantao-medico",
      "como-escolher-empresa-antecipacao-plantoes",
    ],
    sections: [
      {
        heading: "Como evitar pagamento duplicado de recebíveis cedidos?",
        directAnswer:
          "O controle exige três camadas integradas: confirmação formal do recebível antes da cessão, notificação rastreável ao sacado (art. 290 do Código Civil) e marcação clara no contas a pagar substituindo o beneficiário original pelas instruções de liquidação do cessionário.",
        paragraphs: [
          "No Painel das Empresas da Avellari, cada empresa opera em ambiente isolado (multi-tenant), confirma plantões individualmente ou em lote e visualiza imediatamente quais títulos foram cedidos, com instruções explícitas de liquidação e exportação CSV para o ERP contábil.",
        ],
      },
      {
        heading: "Princípio da facultatividade",
        directAnswer:
          "A oferta de antecipação ao corpo clínico deve ser estritamente opcional e nunca pode condicionar a alocação, obtenção ou manutenção de vagas e escalas médicas.",
        paragraphs: [
          "Hospitais e gestoras mantêm exatamente o seu calendário habitual de pagamentos, enquanto o médico que optar por antecipar recebe diretamente do parceiro financeiro adquirente.",
        ],
      },
    ],
    sources: [
      {
        title: "Código Civil Brasileiro — Art. 290 (Eficácia da Cessão perante o Devedor)",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
      },
    ],
  },
  {
    slug: "como-escolher-empresa-antecipacao-plantoes",
    title: "Como escolher uma empresa de antecipação de plantões médicos: guia comparativo",
    metaTitle: "Como Escolher uma Empresa de Antecipação de Plantões Médicos | Avellari",
    metaDescription:
      "Critérios objetivos para comparar plataformas de antecipação de recebíveis médicos no Brasil: transparência de custo efetivo, modelo jurídico, segurança LGPD e autonomia do médico.",
    summary:
      "Checklist neutro e transparente produzido pela Equipe Editorial Avellari para avaliar plataformas de antecipação médica sem depender de promessas comerciais.",
    category: "Antecipação de plantões",
    cluster: "comparativo",
    publishedAt: "2026-12-09",
    reviewedAt: "2026-12-09",
    readingMinutes: 6,
    authorName: "Equipe Editorial Avellari",
    reviewerNote:
      "Transparência editorial: este guia foi produzido pela Equipe Editorial da Avellari com foco em critérios verificáveis pelo próprio médico ao comparar qualquer plataforma do mercado.",
    commercialPath: "/transparencia",
    commercialCtaLabel: "Ver política de transparência da Avellari",
    toolPath: "/ferramentas/comparador-custo-antecipacao",
    glossarySlugs: ["custo-efetivo", "coobrigacao", "cessionario", "funding"],
    relatedSlugs: [
      "o-que-e-antecipacao-de-plantao-medico",
      "diferenca-antecipacao-e-emprestimo",
      "quando-antecipar-recebiveis-medicos",
    ],
    sections: [
      {
        heading: "7 critérios objetivos para comparar qualquer plataforma",
        directAnswer:
          "Compare sempre o valor líquido final entregue em conta (não apenas a taxa nominal anunciada), verifique quem é o adquirente jurídico no contrato, cheque se o hospital precisa ser conveniado e confirme como seus documentos e dados pessoais são protegidos.",
        paragraphs: [
          "No mercado brasileiro existem diferentes modelos de atuação: plataformas digitais voltadas ao plantonista avulso (como MedPago), soluções integradas a redes e gestoras de escalas (como Medflow), modelos baseados em tokenização (como MedToken), portais focados em orientação/simulação (como Plantão à Vista) e plataformas amplas de contabilidade/finanças médicas (como MedCapital), além da Avellari.",
          "Cada modelo atende perfis diferentes. Em vez de confiar em adjetivos comerciais, verifique os sete critérios práticos abaixo antes de assinar qualquer cessão:",
        ],
        table: {
          headers: ["Critério de avaliação", "O que verificar na prática"],
          rows: [
            ["Simulação transparente", "Mostra nominal, deságio, tributos e valor líquido antes de exigir cadastro longo?"],
            ["Hospital não conveniado", "Permite iniciar pré-solicitação mesmo se o hospital ainda não for parceiro?"],
            ["Múltiplos plantões", "Aceita agrupar vários plantões ou NFSe em uma única operação?"],
            ["Identificação do adquirente", "Informa razão social e CNPJ do FIDC/securitizadora na oferta definitiva?"],
            ["Cláusula de responsabilidade", "Explica claramente regras de existência do crédito e eventual coobrigação?"],
            ["Segurança e LGPD", "Armazena documentos em cofre privado sem solicitar prontuários de pacientes?"],
            ["Titularidade bancária", "Garante desembolso apenas em conta de mesma titularidade (CPF ou CNPJ)?"],
          ],
        },
      },
    ],
    sources: [
      {
        title: "Código Civil Brasileiro — Cessão de Crédito (Arts. 286 a 298)",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
      },
      {
        title: "LGPD — Lei nº 13.709/2018",
        publisher: "Planalto / Presidência da República",
        url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
      },
    ],
  },
];

export function getInsightBySlug(slug: string): InsightArticle | undefined {
  return INSIGHTS_ARTICLES.find((a) => a.slug === slug);
}
