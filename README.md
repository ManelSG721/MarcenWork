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
INICIAR_MARCENWORK.bat         Inicialização local do sistema com dois cliques
INICIAR_MARCENWORK.ps1         Verificações e servidor local do frontend
INICIAR_BACKEND_TESTE.ps1      Inicialização local apontada ao banco de teste
```

## Pré-requisitos

- Windows com PowerShell para usar o inicializador fornecido.
- JDK 21 ou superior e Maven disponíveis no `PATH`.
- PostgreSQL local e um banco de teste isolado chamado `marcenwork_test`,
  com usuário autorizado para a aplicação.
- Node.js 20 ou superior e npm para instalar e executar os testes.
- Chromium instalado pelo Playwright para a execução dos testes de navegador.

Não use o banco de produção. A inicialização do backend pode aplicar migrações
Flyway ao banco configurado.

## Instalação e execução local

### Iniciar o sistema

1. Instale e inicie o PostgreSQL local. O banco `marcenwork_test` deve estar
   criado e preparado para a aplicação.
2. Na raiz do projeto, abra `INICIAR_MARCENWORK.bat` com dois cliques.
3. Informe o usuário e a senha existentes do PostgreSQL quando solicitados. A
   senha é lida como entrada segura e usada apenas no processo do backend; não
   é gravada em arquivo. O inicializador direciona o backend exclusivamente a
   `marcenwork_test`, verifica a confirmação da API, inicia o servidor estático
   local do frontend e abre a tela de login no navegador.
4. O backend usa `http://localhost:8080` e o frontend usa a porta 5500, ou
   5501 se a primeira estiver ocupada (por exemplo, pelo Live Server). O
   inicializador só reutiliza um frontend que identifique o servidor local do
   MarcenWork; não encerra processos de outros programas. O frontend é
   iniciado como processo independente e não depende do VS Code nem do Live
   Server. Se ambas as portas estiverem ocupadas, informe o conflito e feche
   um servidor antes de reiniciar. Se o backend falhar, os registros do
   Maven/Spring são exibidos no console com a senha redigida. Se o backend já
   estiver ativo de uma execução anterior, reinicie-o para carregar a origem
   local alternativa da porta 5501.

Para iniciar somente o backend manualmente, o script
`INICIAR_BACKEND_TESTE.ps1` continua disponível e também usa exclusivamente o
banco `marcenwork_test`. Para uso fora do ambiente local, são necessárias
configuração de hospedagem, HTTPS e revisão da configuração de rede; esta
documentação não declara uma implantação pública validada.

## Testes

Os testes Playwright exigem backend e frontend em execução e um banco isolado;
ambos podem ser iniciados com `INICIAR_MARCENWORK.bat`. A configuração confere
`MW_TEST_DB_URL` e o endpoint de saúde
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
   $env:MW_TEST_BASE_URL = "http://localhost:5500" # use 5501 se o inicializador escolher a porta alternativa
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
