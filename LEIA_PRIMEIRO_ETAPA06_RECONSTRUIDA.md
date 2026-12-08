# MarcenWork — Etapa 6 reconstruída sobre a Etapa 5

Esta versão reúne a referência visual da Etapa 5 e as funcionalidades da Etapa 6 revisada, com correções de integração. Os ZIPs anteriores foram preservados.

## Como abrir
1. Extraia este ZIP em uma pasta nova. Abra a pasta interna `MarcenWork_Etapa06` no VS Code.
2. Encerre o backend anterior (Ctrl+C) e o Live Server anterior.
3. Na raiz do projeto, execute no PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\INICIAR_BACKEND_TESTE.ps1"
```

Se solicitada, informe a senha **existente** do PostgreSQL. Não é uma redefinição de senha. Não utilize o parâmetro opcional `-RecuperarAdmin` sem decidir expressamente redefinir a senha do administrador de testes.
4. Confira `http://localhost:8080/api/health` e confirme as conexões JDBC no pgAdmin para `marcenwork_test`. Não utilize o banco principal. Depois abra `frontend/01-login.html` pelo Live Server.

As migrações V1–V4 são idênticas às da Etapa 5, e V5–V6 são idênticas às da Etapa 6 revisada. Nenhuma migração foi executada aqui. Os registros já existentes no banco de testes não foram apagados. Se houver falha de validação Flyway, não execute repair, clean, drop ou edição manual do histórico sem análise. Retornar ao código anterior não desfaz migrações.

## Escopo
- Catálogo, fornecedores e vínculo de fornecedores com materiais.
- Recebimentos, estoque físico/reservado/disponível, alertas, histórico, retirada complementar e devoluções.
- Reserva após confirmação da estimativa e baixa na confirmação da retirada para Corte; não repetir na Montagem e no Acabamento.
- Consulta do pedido pelo cliente por código individual; não é um portal público implantado online.
- Animações CSS curtas, modais e recuperação dos estilos originais.

## Validação necessária
Ver `RELATORIO_REVISAO_ETAPA06.md`. A análise estática não comprova funcionamento em execução. Maven, PostgreSQL e testes integrados não foram executados nesta reconstrução. A disponibilidade por área não garante dimensões de chapas/retalhos adequadas ao corte. Não há plano de corte industrial.

Para instalar as dependências dos testes Playwright, caso necessário, utilize `npm.cmd ci` na raiz. Não execute a suíte antes de confirmar o isolamento do banco e ler `PLAYWRIGHT_TESTS.md`. A versão não inclui caches, node_modules nem relatórios antigos de execução.
