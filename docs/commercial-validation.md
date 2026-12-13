# Validação comercial Avellari (FIDC)

Objetivo: medir demanda externa, aceitação de condições indicativas, originação elegível e margem. Base histórica preservada e não usada como tração. 

## Classificação
Uma conta nova não é um cliente real confirmado. Um analista deve validar origem externa e CRM; classificar a conta em commercial_validation_review com justificativa e data. Não usar cadastro interno, testes ou dados simulados como evidência. O painel operacional histórico não é um relatório para funding.

## Preço e aquisição
Testar preço indicativo de 5% por 30 dias primeiro; depois 4% e 6% em coortes sequenciais comparáveis, preservando versões de preço e sem alterar contratos históricos. Funding hipotético de 2% não é contrato. Calcular margem de contribuição após funding, CAC, tributos, custos e perdas; objetivo >= 50% da receita de deságio. Não prometer aprovação ou disponibilidade. Medir Google Search e Meta separadamente via UTMs; não transmitir CPF, documentos, valores ou dados bancários para redes de anúncios. Não aumentar investimento ou ativar Meta sem autorização, elegibilidade e conexão da conta.

## Verificação
Executar npm test e build, validar uma visita sem interação (não gera simulação persistida), clique, envio e classificação em ambiente de teste. Checar métricas em /admin -> Visão geral e confirmar que dados anteriores não contam. Não usar dados de testes em produção.
