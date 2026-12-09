# Testes Playwright — MarcenWork Etapa 5

Os testes são de login, navegação e consulta. As operações de gravar, editar e
excluir não são executadas. O fixture de testes também bloqueia chamadas de
escrita à API, permitindo somente `POST /api/auth/login`.

## Preparação

1. Use uma instância PostgreSQL **isolada**, por exemplo `marcenwork_test`, com
   schema/migrações aplicados e dados de teste não produtivos. O backend já
   permite configurar a conexão pelas variáveis `DB_URL`, `DB_USER` e
   `DB_PASSWORD`; nenhuma alteração no backend é necessária. A configuração
   Playwright exige `MW_TEST_DB_URL` e recusa um banco cujo nome não termine
   em `_test`. Se `DB_URL` também estiver definido no terminal dos testes, ele
   precisa ser igual a `MW_TEST_DB_URL`.
2. Inicie o backend na porta 8080 com essas variáveis apontando para o banco
   isolado. No PowerShell:

   ```powershell
   $env:MW_TEST_DB_URL = "jdbc:postgresql://localhost:5432/marcenwork_test"
   $env:DB_URL = $env:MW_TEST_DB_URL
   $env:DB_USER = "<usuario-do-banco-de-teste>"
   $env:DB_PASSWORD = "<senha-do-banco-de-teste>"
   mvn -f backend/pom.xml spring-boot:run
   ```

3. Inicie o frontend por Live Server na porta 5500 (ou defina
   `MW_TEST_BASE_URL` para a URL servida).
4. Em outro terminal PowerShell, defina credenciais de usuários já existentes
   no banco isolado. Não use credenciais de produção:

   ```powershell
   $env:MW_TEST_DB_URL = "jdbc:postgresql://localhost:5432/marcenwork_test"
   $env:MW_TEST_BASE_URL = "http://localhost:5500"
   $env:MW_TEST_ADMIN_EMAIL = "<email-administrador-de-teste>"
   $env:MW_TEST_ADMIN_PASSWORD = "<senha-administrador-de-teste>"
   $env:MW_TEST_EMPLOYEE_EMAIL = "<email-funcionario-de-teste>"
   $env:MW_TEST_EMPLOYEE_PASSWORD = "<senha-funcionario-de-teste>"
   $env:MW_TEST_ITEM_ID = "<id-de-item-de-teste>"
   ```

   `MW_TEST_ITEM_ID` deve ser um item previamente preparado no banco isolado,
   com medidas e pelo menos uma etapa pendente/em andamento, para habilitar
   as verificações dos modais das telas 10 e 14. Não é necessário preencher
   esse ID para os demais testes. O teste de entrega só abre e fecha o modal;
   não seleciona nem grava entrega.

## Execução (somente quando você decidir)

```powershell
npm.cmd run test:e2e
```

Para abrir o navegador:

```powershell
npm.cmd run test:e2e:headed
```

Para abrir o relatório HTML após a execução:

```powershell
npm.cmd run test:e2e:report
```

Os testes não iniciam o backend nem o Live Server automaticamente. As
credenciais só são lidas de variáveis de ambiente e não devem ser incluídas
em arquivos versionados. O projeto e o frontend usam a API fixa em
`http://localhost:8080/api`.
