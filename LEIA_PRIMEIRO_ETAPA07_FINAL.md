# MarcenWork — candidato final da Etapa 7

Base: commit 2053375 (ZIP enviado da Etapa 7.9). Inclui pacote 7.10 e correções incrementais. Não contém banco, senhas, pasta .git ou artefatos compilados.

## Antes de iniciar
- Aplicar o ZIP de atualização na pasta de publicação, mantendo .git. Não commitar antes da validação.
- Encerrar os servidores antigos. A API nova identifica a versão e a pasta do inicializador em /api/health. O frontend não reutiliza um servidor de outra pasta.
- O inicializador usa somente marcenwork_test. A migração V7 acrescenta quatro campos à tabela entrega; não edita migrações anteriores. Se os dados de teste forem importantes, faça backup antes de iniciar.
- Executar INICIAR_MARCENWORK.bat, fornecer credenciais existentes e recarregar a página com Ctrl+Shift+R.

## Verificação prioritária
1. Acessar http://localhost:8080/api/health. Confirmar nomeBanco marcenwork_test e versao 7-final-1.
2. Criar pedido com um móvel, reserva confirmada, planejar e completar as três etapas. Status deve mudar para CONCLUIDO (pronto para entrega), sem sincronizar manualmente. Com dois móveis, só concluir após todas as etapas dos dois. Pedidos antigos completos podem usar sincronização manual.
3. Agendar entrega própria e terceirizada. Confirmar transportadora, contato e rastreio opcionais, e avanço de status. Sem integração externa.
4. Abrir pedido entregue. Ações de edição do pedido e adição de móveis devem ficar ocultas; acesso direto à edição deve ser somente leitura e backend deve rejeitar alterações.
5. Criar pedido usando o campo único de cliente. Selecionar uma sugestão (nome e ID). Conferir edição mantendo o cliente original.
6. Gerar código de 4 dígitos, inclusive zeros iniciais. Consultar portal com número do pedido e código. Gerar novamente e conferir revogação anterior. Códigos longos antigos exigem reemissão. A combinação pedido + código identifica o acesso; o mesmo código pode ocorrer em pedidos diferentes. Validade de 30 dias.
7. Conferir datas na linha do tempo (datas reais ou indicação de não registradas/inválidas). Não inventar datas de registros antigos.
8. Conferir relatórios, impressão, atrasos e permissões do funcionário.

## Limites da revisão
- Causa provável da conclusão automática: reutilização de backend de etapa anterior. Regra SQL existente está presente; foi preservada e o retorno da atualização agora informa se concluiu o pedido. O inicializador impede mistura de versões. Não foi possível reproduzir o ambiente Windows/PostgreSQL aqui.
- Limite local de consultas do cliente: cinco tentativas por pedido por janela de uma hora e sessenta globais; sucesso limpa o contador do pedido. Contadores em memória reiniciam com a API. Código de quatro dígitos é adequado apenas ao protótipo local com API em loopback; para exposição pública, utilizar autenticação mais forte e controles persistentes. Não compartilhe dados reais em uma instância pública sem revisão de segurança.
- Datas antigas não são alteradas no banco.
- Verificação executada: sintaxe de todos os JavaScripts (node --check) e oito cenários da regra SQL de conclusão em SQLite com adaptação de alias. Não equivalem à execução no PostgreSQL. Maven, Playwright e inicializador Windows ainda precisam de validação real.
