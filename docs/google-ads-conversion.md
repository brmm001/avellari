# Conversão de solicitação na Avellari

- Em **Metas → Conversões → Resumo**, localize ou crie a ação de site para a solicitação enviada. No trecho de evento, confirme `send_to: 'AW-ID/RÓTULO'` da conta correta.
- Configure `NEXT_PUBLIC_GOOGLE_ADS_ID` e `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL` com os dois componentes em produção e faça um novo build. Sem rótulo válido, a conversão direta não dispara. Não use o ID da campanha como ID ou rótulo de conversão.
- Confirme que a campanha Avellari usa essa ação para otimização e que outra regra de URL, GTM ou importação de GA4 não conta a mesma solicitação como outra conversão principal. Não use visita, simulação automática, início do cadastro ou clique em WhatsApp como a ação de solicitação concluída.
- Valide com Tag Assistant em ambiente de teste usando uma ação secundária de teste, seguida da conferência da ação de produção quando houver uma solicitação real. Com cookies essenciais, a tag direta não carrega. Com medição aceita, a tag base carrega; simulador e erros de envio não disparam a conversão. A solicitação confirmada pela API emite somente o destino `AW-ID/RÓTULO`, sem campos do formulário, valor ou identificador de solicitação no payload manual de conversão.
- Fonte: [Ajuda do Google Ads: configuração da tag e do snippet de evento](https://support.google.com/google-ads/answer/7548399?hl=pt-BR).
