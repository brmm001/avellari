# Prospecção B2B sem novas mensalidades

Módulo isolado em /admin/prospeccao, restrito a ADMIN/COMMERCIAL com MFA. Não muda cadastro, crédito, funding, cobrança ou pagamentos.

## Ativação
1. Revisar o PR e executar npm run typecheck, npm test e npm run build.
2. Aplicar scripts/prospeccao-b2b.sql primeiro em banco de teste; após aprovação, aplicar no ambiente de produção usando conexão segura já configurada.
3. Publicar pelo fluxo normal, acessar /admin/prospeccao com MFA.

## Operação
A pesquisa recorrente deve fornecer lotes JSON de até 100 registros, com fonte pública verificável para cada empresa. Não coletar contatos pessoais de grupos fechados; registrar canais comerciais e evidências. Campos e categorias aparecem na interface. Domínios duplicados são ignorados. Score é heurístico, não dado financeiro validado. Valores de médicos e prazo podem ficar ausentes. A fila ordena contatos vencidos e potencial. Registrar autorização/base aplicável, resposta, próxima data ou opt-out. Não enviar e-mails em massa. Rascunhos são preparados localmente, envio depende de revisão humana.

WhatsApp: não há integração não oficial ou disparos automáticos neste PR. Confirmar enquadramento do produto na política Meta antes de utilizar o canal. Não armazenar sessões QR nem credenciais no GitHub. O módulo não utiliza serviço pago adicional, nem chamadas de IA; automação de coleta/atendimento e integração com a tarefa recorrente permanecem etapas futuras.

Rollback: reverter o código do PR; preservar a tabela e seus registros para auditoria, sem alterar tabelas financeiras.
