# MarcenWork — Etapa 05: Frontend Etapa 02 + Backend Etapa 04

**Versão de integração para testes locais do TCC.**

## Origem preservada

- `backend/`: código da **Etapa 04**, com Flyway V1–V4, regras de entrega/pedido, estimativa simplificada e APIs de relatório. Não foram apagadas nem substituídas essas migrações.
- `frontend/`: **layout e estilos originais da Etapa 02**. As páginas 01 a 22 permanecem presentes.
- O comportamento das telas 04–19 usa as rotas reais da API; os antigos scripts demonstrativos dessas telas foram desativados no HTML (as cópias permanecem na pasta `assets/js/modulos`).
- Painéis 02/03 e relatórios 20 passam a consultar dados reais. A Tela 03 exibe *visão geral*, sem identificação por funcionário.

## Ajustes de interface nesta versão

- Removidos avisos de contexto demonstrativo inseridos automaticamente nas telas conectadas; **avisos verdadeiros de erro/validação permanecem**.
- Dados reais de pedido, cliente, item e entrega substituem os exemplos em cabeçalhos das principais telas integradas.
- Cores de status: concluído/entregue em verde, em andamento/em transporte em azul, cancelado/problema em vermelho, pendente em neutro.
- Rodapés com contadores fictícios substituídos por totais efetivos; paginação visual falsa ocultada quando não funciona.
- Tipo de móvel inclui **Mesa, Estante, Rack, Escrivaninha, Bancada, Guarda-roupa, Cômoda, Sapateira, Nicho e Outros**. A opção Outros abre campo para especificar o tipo.
- Botão **Gerar estimativa** da Tela 10 consulta `/api/itens/{id}/estimativa`; permite salvar a área estimada em material cadastrado com unidade **m²**, caso o pedido ainda esteja editável. Cálculo simplificado para **TAMPO_MESA**, **PAINEL** ou **CAIXA_SEM_PORTAS**; não é plano de corte.
- Tela 20 apresenta pedidos por status, produção por etapa/status e materiais salvos por pedido. O relatório por responsável requer autenticação/atribuição real.
- Preservados identificadores ao retornar das etapas de produção. A confirmação de cancelamento da entrega foi reforçada.

## ANTES DE EXECUTAR (importante)

1. **Faça backup do banco `marcenwork` no pgAdmin** e mantenha uma cópia da sua Etapa 03/04 anterior.
2. Extraia este ZIP em **outra pasta**. Não misture arquivos de versões diferentes.
3. **Feche o Spring Boot antigo** (Ctrl+C no terminal que executa o Maven).
4. Abra a nova pasta `MarcenWork_Projeto_Reorganizado` no VS Code.
5. Em um PowerShell, entre em `backend` e configure a variável `DB_PASSWORD` **sem gravar sua senha no arquivo**:

   ```powershell
   $env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Senha do PostgreSQL" -AsSecureString)).Password
   ```

6. Nesse mesmo terminal, execute:

   ```powershell
   mvn spring-boot:run
   ```

7. Confira `http://localhost:8080/api/health` para verificar API e banco.
8. Abra `frontend/01-login.html` com **Live Server** (porta 5500). Não abra diretamente via `file://`.

As migrações do Flyway são executadas na inicialização do backend. Elas preservam as tabelas existentes, mas podem atualizar status conforme os dados de entrega. Não recrie o banco nem execute `V1` manualmente.

## Testes rápidos sugeridos

- Tela 04: ver clientes já salvos; Tela 05: editar um registro de teste.
- Tela 08: conferir o Pedido #1 e seu status após a migração da Etapa 04. Se a Entrega #1 já estiver ENTREGUE, o pedido deve refletir ENTREGUE.
- Tela 09: conferir opções Mesa e Outros e consultar medidas existentes.
- Tela 10: em **um pedido novo, ainda não finalizado**, usar Gerar estimativa; para salvar, escolher um material com unidade m².
- Tela 14: ver status de Corte/Montagem/Acabamento; não tentar alterar etapas de pedido já encerrado.
- Telas 17/19: verificar Entrega #1 como Entregue; não criar outra para o mesmo pedido.
- Tela 20: clicar Visualizar para dados reais.

## Pendências reais

- **Login e permissões ainda são demonstrativos.** Não há autenticação segura no backend; telas 01, 21 e 22 ainda não gerenciam usuários reais. **Não use em produção nem exponha a API à internet.**
- Os cálculos de materiais são geométricos e aproximados, sem ferragens, otimização de corte ou peças complexas.
- Não há testes completos com PostgreSQL real neste ambiente de preparação. Falhas devem ser registradas no teste local antes da apresentação.
- Os dados reais do seu banco não vêm dentro do ZIP. Continuam no PostgreSQL instalado na sua máquina.

## Arquivos de implementação

- `frontend/assets/js/core/api-real.js`: acesso à API.
- `frontend/assets/js/paginas/api-integracao.js`: integração das telas 04 a 19.
- `frontend/assets/js/paginas/painel-relatorios-api.js`: painéis 02/03 e relatórios 20.
- `backend/src/main/resources/db/migration`: migrações preservadas da Etapa 04.
