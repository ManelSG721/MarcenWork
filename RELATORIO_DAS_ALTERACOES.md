# MarcenWork — Etapa 03: integração incremental (base: ZIP enviado em 24/11/2026)

## Arquivo-base
`MarcenWork_Etapa02_ORIGINAL - Copia.zip`, com 22 páginas, Java 21, Spring Boot 4.0.9, Flyway e PostgreSQL.
Os arquivos `target/` do backup foram deliberadamente excluídos deste novo ZIP; o Maven os gera novamente.

## Alterações realizadas

### Frontend
- Adicionado `assets/js/core/api-real.js`: funções HTTP com mensagens de erro e base local (`localhost:8080`).
- Adicionado `assets/js/paginas/api-integracao.js`: conexão das páginas **04 a 19** com endpoints reais, inclusive pesquisas, cadastro/edição e navegação pelos IDs recebidos.
- A lista e o formulário de clientes usam `/api/clientes` e deixam de usar o armazenamento local demonstrativo.
- Pedidos, itens, medidas e materiais passam a utilizar registros reais; telas de detalhes recebem IDs via URL.
- Tela 10 lista e ajusta **quantidades de materiais preenchidas manualmente**, com armazenamento em `item_material`. Não chama isso de cálculo automático.
- Telas 13–16 consultam/alteram produção e histórico reais, com usuário de referência ID 1 provisório.
- Telas 17–19 consultam e alteram entregas reais; o cadastro usa somente pedidos concluídos sem outra entrega.
- Scripts demonstrativos de módulos já integrados deixaram de ser carregados nessas páginas, evitando duplo tratamento de cliques e mistura com `localStorage`.
- `navegacao-demo.js` mantém as rotas, mas não executa a lógica local nas telas 04, 05 e 06 integradas.
- Telas **01–03, 20–22** ganharam avisos explícitos de que continuam demonstrativas.

### Backend
- `ItemController`: adicionados `PUT /api/itens/{itemId}`, `PUT /api/medidas/{medidaId}` e `DELETE /api/medidas/{medidaId}`.
- Novo `ItemMaterialController`: `GET /api/itens/{id}/materiais`, `PUT /api/itens/{id}/materiais/{materialId}`, `DELETE` no mesmo caminho.
- `application.properties`: `server.address=127.0.0.1` para não expor o servidor além da máquina local.
- Os scripts Flyway V1 e V2 **não foram alterados**. Nenhuma operação apaga o banco.

## Limitações que NÃO devem ser omitidas na apresentação

1. Não há login, autorização por perfil nem senha segura na API. O formulário de login é uma simulação de navegação.
2. O histórico atribui ações ao usuário de referência 1; isso não prova qual funcionário fez a operação.
3. Os painéis, relatórios e a gestão de usuários continuam sendo exemplos visuais/demonstrativos.
4. O sistema não executa otimização de chapas, cálculo automático de ferragens nem cálculo completo de materiais. A quantificação é manual na nova Tela 10.
5. Foram verificadas a sintaxe dos JavaScripts e as referências locais dos arquivos HTML. **Não foi possível executar o projeto no PostgreSQL do usuário nem compilar com Maven neste ambiente.** O Windows do usuário deverá executar os testes do `GUIA_INICIANTE.md`.
6. Use somente dados fictícios. Este pacote é uma versão de desenvolvimento local, NÃO destinada à internet.

## Próximas prioridades

1. Compilar a Etapa 03 no computador do usuário e corrigir quaisquer erros específicos do ambiente.
2. Confirmar um cliente cadastrado pela Tela 05 e listado pela Tela 04 após recarregar.
3. Validar um pedido real até a entrega e o histórico.
4. Implementar autenticação/autorização e então integrar usuários, painéis e relatórios reais.
5. Implementar a estimativa automática com regras definidas e conferência do responsável.
