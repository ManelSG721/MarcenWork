# Etapa 6 revisada — leia primeiro `LEIA_PRIMEIRO_ETAPA06_REVISAO.md`

As instruções abaixo são o histórico da primeira versão da Etapa 6. As novas regras de reservas, fornecedores e retirada prevalecem.

# MarcenWork — Etapa 6

Versão de desenvolvimento baseada no backup Etapa 5 de 07/12/2026. Abra esta pasta, separada da Etapa 5, no VS Code. O ZIP original permanece intacto. Esta versão contém código-fonte e migrações, não uma cópia dos dados do PostgreSQL.

## Iniciar com segurança (Windows, PowerShell)

1. Extraia a Etapa 6 para uma **pasta nova**. Não substitua a Etapa 5.
2. Pare o Spring Boot anterior se estiver em execução na porta 8080. Mantenha PostgreSQL ativo e o banco `marcenwork_test` já existente.
3. Na raiz desta pasta, execute `cd backend`, `$env:DB_URL = 'jdbc:postgresql://localhost:5432/marcenwork_test'` e `mvn spring-boot:run '-Dspring-boot.run.arguments=--spring.datasource.url=jdbc:postgresql://localhost:5432/marcenwork_test'` no mesmo terminal. O backend usa DB_PASSWORD se já estiver configurada; se o PostgreSQL exigir senha e a variável não estiver definida, será necessário configurá-la. Não crie outra senha para iniciar. Alternativamente, se a política do PowerShell permitir, use `./INICIAR_BACKEND_TESTE.ps1` na raiz. Não use uma instância anterior do backend nem execute o script antigo que criava `marcenwork`.
4. Abra `http://localhost:8080/api/health` e confirme `nomeBanco: marcenwork_test`. **Se não for esse nome, pare o processo.** A migração Flyway V5 é aditiva e aplica-se automaticamente à base conectada. A configuração padrão desta versão aponta para `marcenwork_test`; o banco principal não foi alterado nem deve ser usado nesta fase.
5. Abra `frontend/site` como raiz do Live Server na porta 5500. Abra `01-login.html` e use as credenciais existentes do ambiente de testes. Não é necessário reinstalar o PostgreSQL ou modificar sua senha.

### Somente se o login do administrador de teste continuar falhando

A Etapa 5 ignorava hashes PBKDF2 existentes durante a inicialização. A Etapa 6 preserva esse comportamento normal. Existe agora recuperação **opcional e explícita** do administrador de teste, não uma redefinição automática. Pare o backend, execute `./INICIAR_BACKEND_TESTE.ps1 -RecuperarAdmin` na raiz, informe a senha que deseja usar (pode ser a mesma pretendida anteriormente, entre 12 e 128 caracteres), e confira o aviso de sucesso. A recuperação verifica `current_database()`, perfil e estado ativo, gera hash com salt novo e preserva ID, e-mail e perfil. Não grava a senha em arquivos nem a exibe. A variável temporária é removida ao encerrar o script. Após recuperação, pare o processo e reinicie normalmente, sem `-RecuperarAdmin`. Não use o modo de recuperação com o banco principal. Não há credenciais padrão novas no ZIP.

## Novidades

- Tela 23 — Controle de estoque: saldos por material/unidade, entrada e saída manual, motivo, pedido opcional, responsável autenticado, histórico, mínimo, largura e espessura. Bloqueio de saldo negativo com transação e bloqueio por material. O saldo nasce zero porque não é possível deduzir estoque físico a partir de estimativas anteriores. Registre o inventário inicial por entrada com motivo específico. Estornos são novos movimentos compensatórios, não exclusões do histórico.
- Catálogo ampliado: categorias MDF, compensado, madeira maciça, acabamento, ferragens, fita de borda, cola, parafusos e outros; unidades m², m, un, chapa, kg, L. Cadastre cada variação real com nome e unidade coerentes; configure as dimensões no estoque. Não há conversão automática de chapa para m². Não altere unidades de registros vinculados. O catálogo não foi preenchido com materiais ou quantidades inventadas.
- Estimativa: mantém geometria original; modal de inclusão/ajuste de materiais complementares, observação e quantidade conferida. Estoque não baixa ao estimar. A comparação por pedido informa disponibilidade e falta na mesma unidade; não é reserva nem calcula consumo restante após baixas.
- Relatórios: movimentações por período, materiais críticos, comparação com estimativas e etapas atrasadas; indicadores de estoque também no painel.
- Produção: responsáveis independentes por etapa, nome real no planejamento e acompanhamento, observação gravada por evento histórico, indicação de atraso e justificativa exigida ao concluir etapa atrasada. Não cria etapas de retrabalho nem reabre etapas encerradas automaticamente.
- Tela 24 — Acompanhamento do cliente: acesso somente leitura por código aleatório individual de 30 dias. O administrador gera ou revoga no detalhe do pedido, o código novo invalida o anterior e somente o hash SHA-256 do código fica armazenado. O cliente consulta o pedido associado, móveis, etapas, prazo e entrega, sem receber dados cadastrais, responsáveis internos, estoque, observações ou credenciais. O código é uma credencial: compartilhar apenas com o cliente. A consulta não exige criar um terceiro perfil de funcionário.
- Login: modal de falha de autenticação e indisponibilidade da API, sem alerta nativo. Corrigidos dados demonstrativos e a exibição fixa do tipo de móvel; retirada da navegação simulada e das páginas auxiliares de demonstração com gravação. As tabelas foram esvaziadas e preenchidas pela API, mantendo modelos neutros nas listas que precisam clonar linhas. Os números reais no banco não são apagados. 

## Limites deliberados

A API mantém `server.address=127.0.0.1` e URLs locais. A Tela 24 funciona como demonstração local; para uso real pelo cliente em outro aparelho, seria necessário publicar frontend/API com HTTPS, configuração de CORS e hospedagem apropriada. Não abra portas do seu computador nem exponha o banco para simular isso. Não incluí e-commerce, fornecedor integrado, compras automáticas, frete grátis, pedidos complexos de arquitetos, precificação, reserva/baixa automática nem plano de corte. Não inventei coeficientes de consumo para cola, ferragens e parafusos: registro manual por unidade é mais seguro sem dados reais. O saldo não substitui conferência física. A entrevista foi qualitativa e não definiu essas regras. 

## Migração e retorno

Migração V5 acrescenta colunas a `material`, tabelas `movimentacao_estoque`, `acesso_acompanhamento` e observação em `historico_etapa`, sem editar V1–V4. Voltar ao ZIP da Etapa 5 recupera o código anterior, mas **não desfaz uma migração do banco**. Faça backup PostgreSQL separado antes de migrar uma base que contenha dados relevantes. Nunca faça Flyway clean, DROP DATABASE nem apague o banco principal. Para voltar a uma versão anterior em uma base migrada, use uma base separada com um backup compatível; não force versões de migração nem altere checksums.

## Validação e estado da entrega

- Análise sintática Java e JavaScript realizada; ver relatório de validação. Não foi possível executar Maven/compilar com dependências Spring nem aplicar SQL em PostgreSQL neste ambiente. A tentativa de execução de cenários simulados no Chromium foi bloqueada pelo ambiente (`ERR_BLOCKED_BY_ADMINISTRATOR`), antes de validar as telas. Não há alegação de que os testes passaram de ponta a ponta.
- Os 13 casos Playwright da Etapa 5 estão preservados e 3 casos de leitura da Etapa 6 foram acrescentados. O arquivo global-setup verifica o nome real do banco através de `/api/health` e aborta se não for `marcenwork_test`. Não executar a suíte contra a Etapa 5, cujo health não retorna nomeBanco. Os testes de leitura usam credenciais de teste configuradas no terminal; use `npm.cmd ci` e `npx.cmd playwright install chromium` somente se dependências/navegador precisarem ser instalados. Não gravar senhas em arquivos.
- Uma vez iniciado o sistema, faça a checagem essencial: login, abrir Estoque, registrar entrada e saída em material sintético, consultar histórico, gerar/consultar/revogar código individual. Verifique a produção antiga e a nova. Esses são os pontos críticos, não é necessário atrasar a implementação por repetir todos os testes antigos.
- A recuperação opcional do login também depende da execução real no banco de teste; a causa original da senha inválida não foi confirmada.
