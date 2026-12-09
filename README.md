# MarcenWork

Sistema web para apoiar a gestão de uma pequena marcenaria, reunindo o
acompanhamento de clientes e pedidos com estimativas de materiais, produção,
estoque e fornecedores.

> As funcionalidades descritas correspondem ao escopo presente no código.
> A existência de telas, endpoints ou testes não comprova, por si só, que o
> sistema foi validado em execução. Consulte a seção [Testes](#testes).

## Funcionalidades

O código contempla:

- Cadastro e consulta de clientes, pedidos, móveis e materiais.
- Estimativas de materiais e comparação com a disponibilidade em estoque.
- Acompanhamento das etapas de produção, responsáveis, prazos e histórico.
- Registro de entregas e relatórios operacionais.
- Controle de estoque, movimentações e reservas de materiais.
- Cadastro de fornecedores e associação com materiais.
- Consulta de acompanhamento do pedido pelo cliente, em modo de leitura e
  mediante código individual.
- Autenticação e permissões para perfis administrativos e de funcionário.

## Tecnologias

- **Backend:** Java 21, Spring Boot 4, Spring MVC, Spring Data JPA,
  Bean Validation, Flyway e PostgreSQL.
- **Frontend:** HTML, CSS e JavaScript.
- **Testes de interface:** Playwright, Node.js e Chromium.
- **Build do backend:** Maven.

## Estrutura do projeto

```text
backend/
  pom.xml
  sql/
  src/
    main/java/                 API e regras de negócio
    main/resources/            Configurações e migrações Flyway
frontend/
  *.html                       Telas da aplicação
  assets/                      CSS, JavaScript e recursos estáticos
tests/                         Testes Playwright
package.json                   Comandos e dependências dos testes
package-lock.json              Versões fixadas das dependências Node
playwright.config.js           Configuração do Playwright
INICIAR_BACKEND_TESTE.ps1      Inicialização local apontada ao banco de teste
```

## Pré-requisitos

- Windows com PowerShell para usar o script de inicialização fornecido.
- JDK 21 e Maven.
- PostgreSQL local e um banco de teste isolado chamado `marcenwork_test`,
  com usuário autorizado para a aplicação.
- Node.js 20 ou superior e npm para instalar e executar os testes.
- Chromium instalado pelo Playwright para a execução dos testes de navegador.
- Um servidor estático para o frontend, como a extensão Live Server do VS Code.

Não use o banco de produção. A inicialização do backend pode aplicar migrações
Flyway ao banco configurado.

## Instalação e execução local

### Backend

1. Confirme que o PostgreSQL está disponível e que a conexão será feita
   exclusivamente com `marcenwork_test`.
2. Na raiz do projeto, inicie o backend pelo script:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\INICIAR_BACKEND_TESTE.ps1"
   ```

   O script define a URL do banco de teste e inicia o Spring Boot em
   `127.0.0.1:8080`. Se `DB_PASSWORD` não estiver definida, ele solicita a
   senha existente do PostgreSQL. Não use a opção `-RecuperarAdmin` salvo se
   decidir explicitamente redefinir a credencial do administrador **do banco
   de teste**.

3. Antes de continuar, abra `http://localhost:8080/api/health` e confirme que
   a resposta identifica `marcenwork_test`. Se indicar outro banco ou a
   confirmação estiver ausente, pare o backend.
4. Sirva a pasta `frontend/` com Live Server na porta 5500 e abra
   `01-login.html`. O frontend local utiliza a API em
   `http://localhost:8080/api`.

### Frontend

No VS Code, abra `frontend/01-login.html` com Live Server. Mantenha o backend
em execução em outro terminal. Para uso fora do ambiente local, são
necessárias configuração de hospedagem, HTTPS e revisão da configuração de
rede; esta documentação não declara uma implantação pública validada.

## Testes

Os testes Playwright exigem backend e frontend iniciados separadamente e um
banco isolado. A configuração confere `MW_TEST_DB_URL` e o endpoint de saúde
do backend; a suíte aborta se o nome confirmado não for `marcenwork_test`.
Se `DB_URL` estiver definida no terminal dos testes, ela deve corresponder a
`MW_TEST_DB_URL`.

1. Na raiz do projeto, instale as dependências e o navegador:

   ```powershell
   npm.cmd ci
   npx.cmd playwright install chromium
   ```

2. No terminal usado para os testes, configure a URL do banco isolado e a URL
   do frontend. Configure também as credenciais de teste já existentes no
   banco, sem gravá-las em arquivos versionados:

   ```powershell
   $env:MW_TEST_DB_URL = "jdbc:postgresql://localhost:5432/marcenwork_test"
   $env:DB_URL = $env:MW_TEST_DB_URL
   $env:MW_TEST_BASE_URL = "http://localhost:5500"
   $env:MW_TEST_ADMIN_EMAIL = "<email-administrador-de-teste>"
   $env:MW_TEST_EMPLOYEE_EMAIL = "<email-funcionario-de-teste>"
   ```

   Informe as senhas na sessão sem gravá-las em arquivos:

   ```powershell
   $adminSecret = Read-Host "Senha do administrador de teste" -AsSecureString
   $env:MW_TEST_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $adminSecret).Password
   $employeeSecret = Read-Host "Senha do funcionário de teste" -AsSecureString
   $env:MW_TEST_EMPLOYEE_PASSWORD = [System.Net.NetworkCredential]::new('', $employeeSecret).Password
   Remove-Variable adminSecret, employeeSecret
   ```

   `MW_TEST_ITEM_ID` é opcional e habilita verificações adicionais quando
   aponta para um item preparado no banco isolado. Encerre o terminal dos
   testes quando terminar para descartar as variáveis de ambiente da sessão.

3. Execute a suíte:

   ```powershell
   npm.cmd run test:e2e
   ```

   Para abrir o navegador durante os testes ou exibir o relatório HTML:

   ```powershell
   npm.cmd run test:e2e:headed
   npm.cmd run test:e2e:report
   ```

Os testes não iniciam os servidores automaticamente. Os testes que usam o
fixture de leitura bloqueiam chamadas de escrita à API e permitem a requisição
de login necessária para autenticação. A execução bem-sucedida precisa ser
verificada no ambiente correspondente; não se presume que todas as
funcionalidades estejam validadas.
