export interface GlossaryTerm {
  slug: string;
  term: string;
  group:
    | "Operação e Cessão"
    | "Custos, Risco e Fluxo"
    | "Estrutura de Mercado e Funding"
    | "Faturamento e Prática Médica";
  shortDefinition: string;
  medicalContext: string;
  example: string;
  reference?: { label: string; url: string };
  relatedPaths: string[];
}

export const GLOSSARY_LAST_UPDATED = "2026-12-09";

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    slug: "recebivel-medico",
    term: "Recebível médico",
    group: "Operação e Cessão",
    shortDefinition:
      "Direito creditório originado por um serviço médico já prestado (plantão, consulta, procedimento ou escala) cujo pagamento está programado para data futura.",
    medicalContext:
      "Na rotina médica, hospitais, clínicas, cooperativas e gestoras de escalas costumam repassar honorários entre 30 e 90 dias após a prestação. Esse valor a receber constitui um recebível médico.",
    example:
      "Um médico realiza 4 plantões de 12h no valor total de R$ 6.000,00 com pagamento previsto em 45 dias. Os R$ 6.000,00 são um recebível médico.",
    relatedPaths: ["/antecipacao-de-recebiveis-medicos", "/como-funciona"],
  },
  {
    slug: "cessao-de-credito",
    term: "Cessão de crédito",
    group: "Operação e Cessão",
    shortDefinition:
      "Negócio jurídico pelo qual o titular de um crédito (cedente) transfere o direito de recebê-lo a um terceiro (cessionário), nos termos dos artigos 286 a 298 do Código Civil Brasileiro.",
    medicalContext:
      "É o instrumento jurídico padrão utilizado na antecipação de recebíveis médicos, diferenciando a operação de um empréstimo bancário convencional.",
    example:
      "O médico (ou sua PJ) cede o direito de receber uma NFSe de R$ 10.000,00 ao parceiro financeiro e recebe antecipadamente o valor líquido acordado.",
    reference: {
      label: "Código Civil Brasileiro — Lei nº 10.406/2002 (arts. 286 a 298)",
      url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
    },
    relatedPaths: ["/insights/diferenca-antecipacao-e-emprestimo", "/transparencia"],
  },
  {
    slug: "cedente",
    term: "Cedente",
    group: "Operação e Cessão",
    shortDefinition:
      "Pessoa física ou jurídica que detém o direito creditório original e o transfere na operação de cessão de crédito.",
    medicalContext:
      "Na antecipação de plantões, o cedente é o próprio médico (PF) ou a pessoa jurídica médica (PJ) que executou o serviço e emitiu o comprovante ou nota fiscal.",
    example:
      "Dra. Ana (PF) ou Serviços Médicos Silva Ltda. (PJ) atuam como cedentes ao antecipar plantões realizados.",
    relatedPaths: ["/antecipacao-para-medicos-pj", "/antecipacao-para-medicos-autonomos"],
  },
  {
    slug: "cessionario",
    term: "Cessionário",
    group: "Operação e Cessão",
    shortDefinition:
      "Instituição ou veículo financeiro (como securitizadora, FIDC ou adquirente autorizado) que adquire o direito creditório do cedente e desembolsa o valor líquido antecipado.",
    medicalContext:
      "Na plataforma Avellari, o cessionário é identificado de forma expressa na oferta definitiva e no instrumento de cessão antes da assinatura.",
    example:
      "Um FIDC ou securitizadora parceira adquire os recebíveis validados e realiza o desembolso líquido na conta titular do cedente.",
    relatedPaths: ["/transparencia", "/como-funciona"],
  },
  {
    slug: "sacado",
    term: "Sacado",
    group: "Operação e Cessão",
    shortDefinition:
      "Devedor original do título ou obrigação financeira — ou seja, a instituição responsável por efetuar o pagamento na data de vencimento.",
    medicalContext:
      "No mercado de saúde, o sacado costuma ser o hospital, a clínica, a cooperativa médica ou a empresa terceirizadora/gestora de escalas.",
    example:
      "Quando um médico dá plantão em um hospital contratante que paga em 60 dias, esse hospital é o sacado da operação.",
    relatedPaths: ["/para-hospitais", "/para-gestoras-de-plantoes"],
  },
  {
    slug: "antecipacao-de-recebiveis",
    term: "Antecipação de recebíveis",
    group: "Operação e Cessão",
    shortDefinition:
      "Operação financeira pela qual um profissional ou empresa transforma valores já faturados ou serviços já prestados a prazo em liquidez antecipada, mediante deságio.",
    medicalContext:
      "Permite ao médico reduzir o descasamento entre o momento em que cumpre o plantão e o dia em que o hospital realiza o repasse.",
    example:
      "Receber em poucos dias após aprovação o valor líquido de um plantão cujo vencimento original seria em 60 dias.",
    relatedPaths: ["/", "/simulador"],
  },
  {
    slug: "desagio",
    term: "Deságio",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Diferença entre o valor nominal (de face) de um recebível e o valor pago por ele na aquisição antecipada, refletindo prazo, custo de funding e risco do pagador.",
    medicalContext:
      "É o principal componente de custo de uma antecipação de plantões. Quanto menor o prazo até o pagamento e melhor o perfil do sacado, menor tende a ser o deságio.",
    example:
      "Em um recebível de R$ 5.000,00 para 30 dias com deságio de 2,25% a.m., o deságio corresponde a R$ 112,50 (além de eventuais tributos aplicáveis).",
    relatedPaths: ["/ferramentas/calculadora-desagio", "/taxas-e-condicoes"],
  },
  {
    slug: "custo-efetivo",
    term: "Custo efetivo",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Percentual total que representa todos os encargos da operação (deságio, tributos como IOF e eventuais tarifas) em relação ao valor nominal ou ao valor efetivamente recebido.",
    medicalContext:
      "Comparar propostas olhando apenas a taxa nominal mensal pode distorcer a decisão. O custo efetivo do período mostra exatamente quanto do recebível permanece com o médico.",
    example:
      "Receber R$ 4.856,20 líquidos por um plantão de R$ 5.000,00 representa custo total de R$ 143,80 (2,88% sobre o valor nominal no período).",
    relatedPaths: [
      "/ferramentas/conversor-desagio-custo-efetivo",
      "/ferramentas/comparador-custo-antecipacao",
    ],
  },
  {
    slug: "fluxo-de-caixa",
    term: "Fluxo de caixa",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Controle cronológico de todas as entradas e saídas financeiras de uma pessoa física ou empresa em determinado período.",
    medicalContext:
      "Médicos que atuam em vários hospitais lidam com datas de pagamento diferentes (30, 45, 60 ou 90 dias) enquanto impostos e despesas vencem mensalmente.",
    example:
      "Mapear plantões realizados em dezembro que só entrarão em fevereiro evita descoberto bancário para pagar DAS/impostos em janeiro.",
    relatedPaths: [
      "/ferramentas/calculadora-fluxo-caixa-medico",
      "/insights/fluxo-de-caixa-medico-pj",
    ],
  },
  {
    slug: "capital-de-giro",
    term: "Capital de giro",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Reserva financeira necessária para sustentar despesas correntes (impostos, contabilidade, custos operacionais e pessoais) enquanto os recebíveis ainda não foram liquidados.",
    medicalContext:
      "Para médicos PJ e clínicas médicas, manter capital de giro evita recorrer a cheque especial ou cartão rotativo durante o ciclo de repasse hospitalar.",
    example:
      "Uma PJ médica com R$ 25.000/mês de despesas e prazo médio de recebimento de 60 dias precisa financiar dois meses de operação.",
    relatedPaths: ["/antecipacao-para-medicos-pj", "/insights/quando-antecipar-recebiveis-medicos"],
  },
  {
    slug: "prazo-medio-de-recebimento",
    term: "Prazo médio de recebimento (PMR)",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Média ponderada de dias decorridos entre a prestação do serviço ou faturamento e o efetivo ingresso do dinheiro em conta.",
    medicalContext:
      "Um plantonista que divide a carga entre um hospital que paga em 30 dias e outro que paga em 90 dias tem um PMR ponderado conforme o valor de cada escala.",
    example:
      "R$ 5.000 a 30 dias + R$ 5.000 a 90 dias resultam em prazo médio de recebimento de 60 dias.",
    relatedPaths: ["/ferramentas/calculadora-impacto-atrasos", "/ferramentas/comparador-propostas-plantao"],
  },
  {
    slug: "risco-de-credito",
    term: "Risco de crédito",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Probabilidade de o pagador (sacado) atrasar ou não cumprir a obrigação financeira na data acordada.",
    medicalContext:
      "Na antecipação de plantões, a análise de crédito avalia tanto a regularidade documental do serviço quanto o histórico de pagamentos e a concentração de exposição no hospital pagador.",
    example:
      "Hospitais com histórico consistente de liquidação e confirmação ativa tendem a apresentar menor risco de crédito.",
    relatedPaths: ["/taxas-e-condicoes", "/seguranca"],
  },
  {
    slug: "risco-sacado",
    term: "Risco sacado",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Modalidade estruturada em parceria com a empresa pagadora (sacado), que confirma previamente os títulos a pagar e permite condições competitivas aos prestadores.",
    medicalContext:
      "Hospitais e gestoras de escalas podem confirmar plantões em lote no Painel das Empresas Avellari, oferecendo antecipação facultativa ao corpo clínico sem alterar seu calendário de caixa.",
    example:
      "Uma gestora confirma os plantões fechados do mês; os médicos escolhem livremente se antecipam ou aguardam o vencimento original.",
    relatedPaths: ["/antecipacao-para-empresas-medicas", "/para-hospitais"],
  },
  {
    slug: "coobrigacao",
    term: "Coobrigação",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Cláusula contratual pela qual o cedente pode responder solidariamente pelo pagamento caso o sacado não liquide o título no vencimento, conforme os termos específicos do instrumento.",
    medicalContext:
      "É fundamental ler na oferta definitiva e no contrato de cessão quais são as responsabilidades do cedente quanto à existência do crédito (art. 295 do Código Civil) e eventual solvência do pagador.",
    example:
      "Na oferta definitiva da Avellari, o resumo de responsabilidades das partes e a íntegra da minuta ficam disponíveis antes da assinatura.",
    reference: {
      label: "Código Civil Brasileiro — Art. 295 e Art. 296",
      url: "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
    },
    relatedPaths: ["/transparencia", "/insights/como-escolher-empresa-antecipacao-plantoes"],
  },
  {
    slug: "inadimplencia",
    term: "Inadimplência",
    group: "Custos, Risco e Fluxo",
    shortDefinition:
      "Descumprimento do pagamento pelo devedor após o vencimento da obrigação financeira.",
    medicalContext:
      "O atraso ou inadimplência de hospitais e gestoras é um dos principais fatores que afetam o planejamento de médicos plantonistas e exige validação rigorosa na originação.",
    example:
      "Quando um título cedido vence sem liquidação pelo pagador, a operação entra em acompanhamento de cobrança e conciliação.",
    relatedPaths: ["/insights/hospital-atrasou-pagamento-plantoes", "/ferramentas/calculadora-impacto-atrasos"],
  },
  {
    slug: "funding",
    term: "Funding",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Origem do capital financeiro utilizado para adquirir os recebíveis e realizar o desembolso antecipado aos profissionais.",
    medicalContext:
      "O custo e a estabilidade do funding (via FIDCs, securitizadoras ou instituições parceiras) influenciam diretamente os limites disponíveis e o deságio da operação.",
    example:
      "Uma plataforma multi-funding pode conectar operações a diferentes parceiros financeiros conforme perfil de risco e prazo.",
    relatedPaths: ["/transparencia", "/como-funciona"],
  },
  {
    slug: "securitizadora",
    term: "Securitizadora",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Companhia especializada em adquirir direitos creditórios e estruturá-los em títulos lastreados para distribuição a investidores, regulada conforme a Lei nº 14.430/2022.",
    medicalContext:
      "Securitizadoras são veículos frequentes para aquisição de recebíveis médicos de hospitais, clínicas e prestadores PJ.",
    example:
      "Uma securitizadora parceira adquire o lote de recebíveis médicos validados e efetua o pagamento líquido ao médico cedente.",
    reference: {
      label: "Marco Legal da Securitização — Lei nº 14.430/2022",
      url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/L14430.htm",
    },
    relatedPaths: ["/transparencia", "/antecipacao-de-recebiveis-medicos"],
  },
  {
    slug: "fidc",
    term: "FIDC (Fundo de Investimento em Direitos Creditórios)",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Fundo de investimento regulado pela CVM que destina parcela preponderante de seu patrimônio líquido à aquisição de direitos creditórios, sob a Resolução CVM nº 175.",
    medicalContext:
      "FIDCs focados em saúde financiam recebíveis de honorários médicos, notas fiscais hospitalares e faturamento de clínicas.",
    example:
      "Um FIDC parceiro atua como adquirente dos direitos creditórios formalizados via cessão de crédito.",
    reference: {
      label: "Comissão de Valores Mobiliários — Resolução CVM nº 175",
      url: "https://conteudo.cvm.gov.br/legislacao/resolucoes/resol175.html",
    },
    relatedPaths: ["/transparencia", "/antecipacao-para-empresas-medicas"],
  },
  {
    slug: "factoring",
    term: "Factoring (Fomento Mercantil)",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Atividade comercial de prestação cumulativa de serviços de gestão de crédito e compra de direitos creditórios resultantes de vendas mercantis ou prestação de serviços.",
    medicalContext:
      "Diferencia-se estruturalmente de bancos, securitizadoras e FIDCs pelo regime societário, tributário e regulatório aplicável.",
    example:
      "Empresas de fomento tradicionalmente operam com duplicatas e notas fiscais de prestação de serviços PJ.",
    relatedPaths: ["/insights/diferenca-antecipacao-e-emprestimo"],
  },
  {
    slug: "liquidacao-financeira",
    term: "Liquidação financeira",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Etapa em que o pagamento devido pelo sacado é efetivamente creditado e baixado na conta indicada pelo cessionário, encerrando o ciclo do recebível.",
    medicalContext:
      "Após a cessão notificada, o hospital ou gestora liquida o título diretamente conforme as instruções do adquirente para evitar pagamento em duplicidade.",
    example:
      "No vencimento de 45 dias, o hospital efetua o pagamento ao parceiro adquirente e o recebível muda para status Liquidado.",
    relatedPaths: ["/para-gestoras-de-plantoes", "/insights/cessao-de-credito-medico-empresas"],
  },
  {
    slug: "conciliacao",
    term: "Conciliação financeira",
    group: "Estrutura de Mercado e Funding",
    shortDefinition:
      "Conferência sistemática entre os títulos cedidos, valores esperados, comprovantes bancários recebidos e lançamentos contábeis no razão financeiro.",
    medicalContext:
      "Essencial tanto para empresas médicas (contas a pagar vs. recebíveis cedidos) quanto para a tesouraria da operação, garantindo rastreabilidade e baixa correta.",
    example:
      "Cruzar a referência bancária informada pelo hospital com o título cedido no contrato e baixar o saldo no razão de partidas dobradas.",
    relatedPaths: ["/para-hospitais", "/para-gestoras-de-plantoes"],
  },
  {
    slug: "honorarios-medicos",
    term: "Honorários médicos",
    group: "Faturamento e Prática Médica",
    shortDefinition:
      "Remuneração devida ao profissional médico pela prestação de serviços assistenciais, como plantões, consultas, visitas, laudos e procedimentos.",
    medicalContext:
      "Podem ser pagos diretamente pelo hospital, por empresa terceirizada de escalas, por cooperativa ou via repasse de operadoras/convênios.",
    example:
      "Honorários referentes a uma escala mensal de pronto-socorro ou a procedimentos cirúrgicos já realizados.",
    relatedPaths: ["/antecipacao-de-honorarios-medicos", "/ferramentas/calculadora-hora-medica"],
  },
  {
    slug: "nota-fiscal-medica",
    term: "Nota fiscal médica (NFSe)",
    group: "Faturamento e Prática Médica",
    shortDefinition:
      "Nota Fiscal de Serviços Eletrônica emitida por pessoa jurídica médica (ou RPA, quando autônomo) para formalizar fiscalmente os serviços prestados ao contratante.",
    medicalContext:
      "É um dos principais documentos comprobatórios para validação de recebíveis PJ, contendo valor, tomador (CNPJ do pagador), data e discriminação dos serviços.",
    example:
      "Uma PJ médica emite NFSe em formato PDF/XML contra a gestora de plantões ao encerrar a competência mensal.",
    relatedPaths: ["/antecipacao-de-nota-fiscal-medica", "/documentos-necessarios"],
  },
  {
    slug: "glosa",
    term: "Glosa médica / hospitalar",
    group: "Faturamento e Prática Médica",
    shortDefinition:
      "Recusa parcial ou integral de pagamento de uma conta ou honorário médico por divergência administrativa, contratual ou técnica no faturamento.",
    medicalContext:
      "Glosas aumentam o risco de redução do valor líquido recebido e podem atrasar repasses; por isso, a validação documental e a confirmação do pagador são determinantes na antecipação.",
    example:
      "Divergência de horas registradas na escala ou ausência de assinatura de fechamento pode gerar retenção temporária até ajuste.",
    relatedPaths: ["/documentos-necessarios", "/insights/hospital-atrasou-pagamento-plantoes"],
  },
];
