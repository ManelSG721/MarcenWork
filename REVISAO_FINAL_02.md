# Revisão final 02 — MarcenWork

Atualização incremental sobre a base enviada após o commit de integração da versão 7.10.

- Produção: permite Pendente → Concluída diretamente. O Corte exige confirmação e baixa de estoque em qualquer saída de Pendente. Dependências e histórico permanecem obrigatórios; conclusão direta não inventa data de início.
- Entregas: administrador pode selecionar Reagendar na lista, ou escolher pedido com entrega cancelada em Nova entrega. Reutiliza o mesmo registro e conserva o histórico; registra a previsão anterior e a nova. O fluxo salva Pendente e, se solicitado, agenda.
- Interface: ações administrativas ocultadas com base no perfil; edição geral dos pedidos aberta somente em Pendente/Em produção. A autorização da API permanece vigente.
- Portal: exibe nome da transportadora e rastreio quando cadastrados, exceto entrega/pedido cancelado. Não divulga contato potencialmente pessoal. A cópia de acesso contém número do pedido e código; não envia mensagens automaticamente.
- Segurança local: cinco tentativas de login por conta e cem consultas globais por janela fixa de 15 minutos; sucesso limpa contador da conta. Limites em memória reiniciam junto com a API. Registra falhas sem armazenar senha/email. Erros genéricos não incluem stack trace. Cabeçalho nosniff na API. Não é uma auditoria de segurança para publicação online.
- Inicializador e health atualizados para 7-final-2, evitando reutilizar backend 7-final-1.

## Validação pendente no ambiente Windows

1. Encerre todos os servidores antigos. Aplique o ZIP na pasta de publicação. Inicie pelo BAT; confirme banco marcenwork_test e versão 7-final-2. Nenhuma migração nova foi incluída.
2. Administrador: confirme ausência de Editar Pedido em pedido entregue; funcionário: confirme ausência de Novo Cliente, Nova entrega e outras ações administrativas. Verifique acesso negado na API (não somente botões).
3. Novo pedido com reserva: tente concluir Corte diretamente; cancele a confirmação e verifique que o estado e estoque não mudaram; confirme e confira baixa única; tente concluir Acabamento antes de Montagem (deve bloquear); conclua Montagem e Acabamento e confira pedido pronto para entrega.
4. Pedido pronto: agende entrega, cancele, reagende com nova data e confira o histórico e o fluxo até Entregue.
5. Portal: gere código, copie mensagem, consulte com número do pedido e código e confira transportadora/rastreio.
6. Teste o limitador de login com conta de teste inexistente (não bloqueie sua conta administrativa). Execute Maven e Playwright usando somente marcenwork_test.

Verificado aqui: sintaxe JavaScript, inspeção estática dos arquivos alterados, integridade do ZIP. Maven e testes Java/Playwright/PostgreSQL não executados nesta revisão. Verificação de credenciais limitada ao conteúdo do ZIP; histórico Git não incluído. Dependências externas do frontend (CDN) permanecem, requerem avaliação antes de publicar online.
