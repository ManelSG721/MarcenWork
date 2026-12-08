# MarcenWork — Guia simples para abrir e testar a Etapa 03

Esta versão **não está pronta para produção**: o login, as permissões e alguns relatórios ainda são demonstrativos.
Use apenas dados fictícios e **não publique a API na internet**.

## Antes de começar

- Você já tem Java, Maven, PostgreSQL 17, pgAdmin 4, VS Code e Live Server.
- O banco `marcenwork` já foi criado e a API `/api/clientes` já respondeu no seu PC.
- **Não execute `criar_banco.sql` nem recrie as tabelas**. O Flyway mantém os dados já existentes.
- Mantenha um backup da sua pasta anterior antes de trocar de versão.

## 1. Fechar a execução antiga

No VS Code **antigo**, clique no terminal em que o Spring Boot está rodando e pressione **Ctrl + C**. Isso evita que duas versões disputem a porta 8080. Seu banco e cadastros não são apagados.

## 2. Abrir esta versão

1. Extraia o novo ZIP em uma pasta diferente da anterior.
2. Abra o VS Code e selecione **Arquivo > Abrir pasta**.
3. Abra a pasta **MarcenWork_Projeto_Reorganizado** deste novo ZIP.
4. Clique em **Terminal > Novo terminal** e confira se aparece `PS` (PowerShell).
5. Digite: `cd backend` e pressione Enter.

## 3. Fornecer a senha do PostgreSQL

No PowerShell dentro da pasta `backend`, cole **somente** esta linha:

```powershell
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Senha do PostgreSQL" -AsSecureString)).Password
```

Digite sua senha do PostgreSQL quando o terminal pedir. Ela não aparecerá na tela. **Nunca envie sua senha no chat.**

## 4. Iniciar o backend NOVO

Ainda no mesmo terminal, execute:

```powershell
mvn spring-boot:run
```

Deixe o terminal aberto. No navegador acesse `http://localhost:8080/api/health`.
O esperado é uma resposta com `"api":"online"` e `"banco":"conectado"`.

Se aparecer `Address already in use` / `Port 8080 already in use`, algum backend antigo ainda está aberto. Encerre a execução anterior. **Não altere o banco.**

Se aparecer `BUILD FAILURE`, tire uma foto das linhas que mostram **o primeiro erro** (não envie sua senha).

## 5. Abrir o frontend

1. No mesmo projeto, expanda `frontend > site`.
2. Clique com o botão direito em `04-lista-clientes.html`.
3. Selecione **Open with Live Server**.
4. O endereço ideal começa com `http://127.0.0.1:5500/` ou `http://localhost:5500/`.

Se o Live Server abrir em outra porta (ex.: 5501), a API poderá bloquear por CORS. Use a porta 5500 ou ajuste `CorsConfig.java` conscientemente antes de prosseguir.

### Primeiro teste — sem modificar nada

Na Tela 04, procure **Cliente Teste MarcenWork**, que já foi cadastrado anteriormente no PostgreSQL. Se ele aparecer, a integração inicial está funcionando.

### Segundo teste — cadastro por tela

1. Na Tela 04, clique em **Novo Cliente**.
2. Na Tela 05, informe um nome **fictício** e clique em **Salvar**.
3. Volte à Tela 04; o cliente deverá aparecer. Confira também em `http://localhost:8080/api/clientes`.

### Terceiro teste — pedido e móvel

1. Na Tela 06, clique em **Novo pedido**.
2. Na Tela 07, selecione o cliente, informe descrição e prazo no formato `dd/mm/aaaa` (prazo de hoje ou futuro) e clique em **Salvar pedido**.
3. Na Tela 08, clique em **Adicionar Item**.
4. Na Tela 09, preencha nome do móvel, tipo e ao menos uma medida positiva. Clique em **Salvar item**.
5. Na Tela 11/12 cadastre materiais; na Tela 10 associe **quantidades manuais** ao móvel pelo botão **Adicionar**. O cálculo automático ainda não foi feito.

### Quarto teste — produção e entrega

1. Na Tela 08, clique em **Produção** para abrir o planejamento (Tela 13).
2. Planeje três prazos em ordem: Corte, Montagem e Acabamento.
3. Na Tela 14, clique em **Atualizar** e use a Tela 15 para iniciar e concluir cada etapa. Cada etapa requer dois passos (Em andamento, Concluída), na ordem correta.
4. Consulte o histórico na Tela 16.
5. Volte à Tela 08 e clique **Concluir produção do pedido** depois de terminar todas as etapas de todos os móveis.
6. Na Tela 17, clique **Nova entrega**. Na Tela 18 selecione esse pedido concluído, preencha os dados e salve/agende.
7. Na Tela 19, faça as mudanças de status respeitando a sequência (Agendada → Em transporte → Entregue).

Observação: produção/histórico usam provisoriamente o **usuário de referência ID 1** criado pelo Flyway, não a identidade de um funcionário autenticado.

## O que está conectado e o que ainda não está

- **Conectadas à API:** telas 04–19, nos limites das operações já existentes/implementadas nesta versão.
- **Ainda demonstrativas:** tela 01 (login), telas 02 e 03 (painéis), tela 20 (relatórios), telas 21 e 22 (gestão de usuários).
- **Estimativa:** cadastro de quantidades pelo usuário e consulta ao banco na Tela 10. **Não há cálculo automático validado de materiais**.
- **Faltam:** autenticação verdadeira, controle de perfis no backend, relatórios reais, validações funcionais completas e testes de integração em seu Windows/PostgreSQL.

## Se algo não funcionar

1. Confirme `http://localhost:8080/api/health`.
2. Confirme que abriu o **projeto novo**, não a versão antiga.
3. No navegador pressione **F12 > Console** e copie a primeira mensagem vermelha.
4. No VS Code, confira a última mensagem do terminal do Spring Boot.
5. Envie apenas o erro e qual tela estava aberta; não envie senhas.
