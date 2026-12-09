export interface ToolDefinition {
  slug: string;
  path: string;
  name: string;
  shortName: string;
  metaTitle: string;
  metaDescription: string;
  summary: string;
  methodology: string;
  assumptions: string[];
  limitations: string[];
  relatedCommercialPath: string;
  relatedInsightPath: string;
  publishedAt: string;
  updatedAt: string;
}

export const FREE_TOOLS: ToolDefinition[] = [
  {
    slug: "simulador-antecipacao-plantoes",
    path: "/simulador",
    name: "Simulador de Antecipação de Plantões",
    shortName: "Simulador de antecipação",
    metaTitle: "Simulador de Antecipação de Plantões Médicos Online | Avellari",
    metaDescription:
      "Simule online quanto você pode receber antecipando seus plantões e honorários médicos. Cálculo transparente via regras vigentes sem exigir cadastro.",
    summary:
      "Estima o deságio, tributos aplicáveis e valor líquido com base nas regras financeiras vigentes no motor da Avellari.",
    methodology:
      "Aplica cálculo pro-rata linear em base comercial de 30 dias sobre o valor nominal em centavos inteiros (BigInt) com arredondamento half-up e IOF estimado.",
    assumptions: [
      "Regras vigentes carregadas diretamente do motor financeiro do backend.",
      "Serviços médicos já realizados e pendentes de liquidação futura.",
    ],
    limitations: [
      "Valores são estimados; a oferta definitiva depende da validação do recebível, do pagador e do parceiro financeiro.",
    ],
    relatedCommercialPath: "/",
    relatedInsightPath: "/insights/o-que-e-antecipacao-de-plantao-medico",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-hora-medica",
    path: "/ferramentas/calculadora-hora-medica",
    name: "Calculadora de Remuneração por Hora Médica",
    shortName: "Valor da hora médica",
    metaTitle: "Calculadora de Valor da Hora Médica em Plantões | Avellari",
    metaDescription:
      "Calcule o valor real da sua hora médica em plantões de 6h, 12h ou 24h considerando tempo de deslocamento, custos e carga mensal.",
    summary:
      "Descubra o valor bruto e efetivo da sua hora trabalhada em plantões médicos considerando deslocamento e despesas diretas.",
    methodology:
      "Divide o valor líquido do plantão (honorário menos custos diretos informados) pelo total de horas efetivamente dedicadas (horas de plantão + deslocamento).",
    assumptions: [
      "Inclui opção de contabilizar tempo de deslocamento ida e volta.",
      "Permite descontar custos diretos de transporte, alimentação ou tributo estimado.",
    ],
    limitations: [
      "Não substitui apuração contábil oficial da sua PJ ou declaração de IRPF.",
    ],
    relatedCommercialPath: "/antecipacao-de-honorarios-medicos",
    relatedInsightPath: "/insights/gestao-financeira-medicos-recem-formados",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-plantoes-mensais",
    path: "/ferramentas/calculadora-plantoes-mensais",
    name: "Calculadora de Plantões Mensais",
    shortName: "Plantões mensais",
    metaTitle: "Calculadora de Plantões Médicos Mensais e Faturamento | Avellari",
    metaDescription:
      "Planeje quantos plantões mensais são necessários para atingir sua meta de renda e visualize a carga horária semanal equivalente.",
    summary:
      "Calcule faturamento mensal estimado, horas trabalhadas por semana e quantos plantões faltam para atingir sua meta financeira.",
    methodology:
      "Multiplica a quantidade de plantões diurnos, noturnos e de fim de semana pelos respectivos valores e compara com a meta mensal informada.",
    assumptions: [
      "Mês-base comercial de 4,33 semanas para cálculo da carga horária semanal média.",
    ],
    limitations: [
      "Valores brutos antes de impostos, glosas ou descontos de cooperativa, salvo se você informar o valor já líquido.",
    ],
    relatedCommercialPath: "/",
    relatedInsightPath: "/insights/gestao-financeira-medicos-recem-formados",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "comparador-custo-antecipacao",
    path: "/ferramentas/comparador-custo-antecipacao",
    name: "Comparador de Custo de Antecipação",
    shortName: "Comparador de custo",
    metaTitle: "Comparador de Custo de Antecipação de Recebíveis Médicos | Avellari",
    metaDescription:
      "Compare duas propostas de antecipação de plantões lado a lado pelo valor líquido final, custo total e taxa efetiva mensal.",
    summary:
      "Coloque duas propostas de antecipação lado a lado e identifique qual entrega maior valor líquido considerando deságio, IOF e tarifas adicionais.",
    methodology:
      "Calcula para ambas as propostas o desconto nominal, tributos/tarifas informados, valor líquido entregue e custo efetivo total no período e mensalizado.",
    assumptions: [
      "Base comercial de 30 dias para proporcionalidade de taxa mensal.",
    ],
    limitations: [
      "Além do custo financeiro, avalie cláusulas contratuais, prazo de desembolso e existência de coobrigação.",
    ],
    relatedCommercialPath: "/taxas-e-condicoes",
    relatedInsightPath: "/insights/como-escolher-empresa-antecipacao-plantoes",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-desagio",
    path: "/ferramentas/calculadora-desagio",
    name: "Calculadora de Deságio de Recebíveis",
    shortName: "Calculadora de deságio",
    metaTitle: "Calculadora de Deságio de Recebíveis Médicos | Avellari",
    metaDescription:
      "Calcule exatamente o valor do deságio e o líquido a receber com base no valor nominal, prazo em dias e taxa mensal.",
    summary:
      "Simule cenários de deságio simples (pro-rata 30 dias) e composto para entender o impacto do prazo sobre seus recebíveis.",
    methodology:
      "Apresenta o deságio linear (Valor × Taxa Mensal × Dias / 30) e o equivalente exponencial, exibindo também estimativa de IOF (0,38% fixo + 0,0082% ao dia, teto 365 dias).",
    assumptions: [
      "Alíquotas de referência do IOF de crédito conforme Decreto nº 6.306/2007 (verifique aplicabilidade jurídica conforme veículo cessionário).",
    ],
    limitations: [
      "Instrumento educativo; cada adquirente/FIDC aplica metodologia contratual própria detalhada na oferta.",
    ],
    relatedCommercialPath: "/taxas-e-condicoes",
    relatedInsightPath: "/insights/diferenca-antecipacao-e-emprestimo",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "conversor-desagio-custo-efetivo",
    path: "/ferramentas/conversor-desagio-custo-efetivo",
    name: "Conversor de Deságio em Custo Efetivo do Período",
    shortName: "Deságio → Custo efetivo",
    metaTitle: "Conversor de Deságio em Custo Efetivo Mensal e do Período | Avellari",
    metaDescription:
      "Converta o desconto nominal de uma oferta de antecipação no custo efetivo sobre o valor líquido recebido e na taxa mensal equivalente.",
    summary:
      "Informe quanto vale seu recebível e quanto você recebeu líquido para descobrir o custo real sobre o capital antecipado.",
    methodology:
      "Calcula o custo percentual sobre o nominal ((Nominal - Líquido) / Nominal), o custo efetivo sobre o valor líquido ((Nominal / Líquido) - 1) e a equivalente mensal em base de 30 dias.",
    assumptions: [
      "Base comercial de 30 dias para equivalência mensal composta e linear.",
    ],
    limitations: [
      "Não incorpora custos indiretos externos (como tarifas bancárias do seu banco).",
    ],
    relatedCommercialPath: "/taxas-e-condicoes",
    relatedInsightPath: "/insights/quando-antecipar-recebiveis-medicos",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-fluxo-caixa-medico",
    path: "/ferramentas/calculadora-fluxo-caixa-medico",
    name: "Calculadora de Fluxo de Caixa Médico",
    shortName: "Fluxo de caixa médico",
    metaTitle: "Calculadora de Fluxo de Caixa para Médicos Plantonistas e PJ | Avellari",
    metaDescription:
      "Projete entradas de múltiplos hospitais (30, 45, 60 e 90 dias) frente às suas despesas mensais e identifique gargalos de caixa.",
    summary:
      "Visualize o descasamento entre o mês em que você trabalha e o mês em que os honorários caem na conta.",
    methodology:
      "Soma entradas previstas por faixa de prazo (0–30d, 31–60d, 61–90d) e compara com o total de despesas fixas e tributos mensais.",
    assumptions: [
      "Considera entradas líquidas informadas pelo usuário para os próximos 3 meses.",
    ],
    limitations: [
      "Não contabiliza variações futuras de escala nem eventuais glosas imprevistas.",
    ],
    relatedCommercialPath: "/antecipacao-para-medicos-pj",
    relatedInsightPath: "/insights/fluxo-de-caixa-medico-pj",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-impacto-atrasos",
    path: "/ferramentas/calculadora-impacto-atrasos",
    name: "Calculadora de Impacto dos Atrasos Hospitalares",
    shortName: "Impacto dos atrasos",
    metaTitle: "Calculadora de Impacto dos Atrasos em Pagamentos Médicos | Avellari",
    metaDescription:
      "Estime o custo de oportunidade e o impacto no seu caixa quando um hospital ou gestora atrasa o pagamento dos plantões.",
    summary:
      "Calcule quanto dinheiro fica represado e qual o custo financeiro estimado de esperar 30, 60 ou 90 dias além do previsto.",
    methodology:
      "Aplica a taxa de custo de oportunidade ou juro alternativo (ex.: CDI mensal ou rotativo evitado) sobre o montante atrasado proporcionalmente aos dias de atraso.",
    assumptions: [
      "Permite configurar livremente a taxa de referência mensal (CDI, inflação ou custo de capital próprio).",
    ],
    limitations: [
      "Simulação financeira educativa; não calcula multas ou juros contratuais devidos pelo hospital.",
    ],
    relatedCommercialPath: "/",
    relatedInsightPath: "/insights/hospital-atrasou-pagamento-plantoes",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "comparador-propostas-plantao",
    path: "/ferramentas/comparador-propostas-plantao",
    name: "Comparador de Propostas de Plantão",
    shortName: "Comparador de plantões",
    metaTitle: "Comparador de Propostas de Plantão Médico (Valor vs. Prazo) | Avellari",
    metaDescription:
      "Compare duas propostas de plantão considerando valor bruto, carga horária, distância e prazo de pagamento (30, 60 ou 90 dias).",
    summary:
      "Um plantão que paga um pouco mais em 90 dias compensa frente a outro que paga em 30 dias? Compare o valor presente líquido por hora.",
    methodology:
      "Desconta cada proposta pelo prazo de recebimento usando o custo de capital informado pelo médico e divide o resultado líquido pelas horas totais envolvidas.",
    assumptions: [
      "Taxa de desconto configurável pelo usuário para trazer pagamentos futuros a valor presente.",
    ],
    limitations: [
      "Fatores qualitativos (complexidade da unidade, equipe, estrutura e risco do contratante) devem ser avaliados em conjunto.",
    ],
    relatedCommercialPath: "/antecipacao-de-honorarios-medicos",
    relatedInsightPath: "/insights/quando-antecipar-recebiveis-medicos",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
  {
    slug: "calculadora-remuneracao-liquida",
    path: "/ferramentas/calculadora-remuneracao-liquida",
    name: "Calculadora de Remuneração Médica Líquida (Premissas Configuráveis)",
    shortName: "Remuneração médica líquida",
    metaTitle: "Calculadora de Remuneração Médica Líquida PJ e PF | Avellari",
    metaDescription:
      "Estime sua remuneração médica líquida a partir do faturamento mensal, informando a alíquota efetiva do seu regime tributário e custos fixos.",
    summary:
      "Estime o valor líquido mensal a partir de premissas tributárias configuráveis (Simples Nacional Anexo III/V, Lucro Presumido ou Pessoa Física).",
    methodology:
      "Deduz do faturamento bruto mensal a alíquota efetiva tributária selecionada ou customizada, contribuição previdenciária informada e despesas contábeis/operacionais.",
    assumptions: [
      "Premissas orientativas configuráveis: Anexo III (Fator R ≥ 28%, faixa inicial de referência ~6%–11,2%), Lucro Presumido (~11,33% a 16,33% conforme ISS municipal) ou alíquota personalizada.",
      "Base legal de referência: LC nº 123/2006 (Simples Nacional) e legislação federal/municipal de ISS.",
    ],
    limitations: [
      "O cálculo tributário real depende do faturamento acumulado dos últimos 12 meses (RBT12), Fator R, pró-labore e ISS do município. Consulte sempre sua contabilidade médica.",
    ],
    relatedCommercialPath: "/antecipacao-para-medicos-pj",
    relatedInsightPath: "/insights/fluxo-de-caixa-medico-pj",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
  },
];
