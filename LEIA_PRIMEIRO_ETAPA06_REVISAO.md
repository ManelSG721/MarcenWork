# MarcenWork — Etapa 6 revisada

Versão baseada no ZIP `MarcenWork_Etapa06_Estoque_Acompanhamento_Cliente.zip`, mantido intacto. A revisão integra estoque, fornecedores, estimativas e produção, com 25 telas. Não há dados pessoais, senhas, saldo inicial fictício ou pedidos de demonstração adicionados por esta revisão.

## 1. Iniciar com segurança
- Extraia em uma pasta nova e preserve os backups das Etapas 5 e 6.
- Abra a pasta `MarcenWork_Etapa06` no VS Code. Encerre qualquer backend anterior na porta 8080.
- Use `INICIAR_BACKEND_TESTE.ps1` na raiz (ou os comandos já usados, com `DB_URL=jdbc:postgresql://localhost:5432/marcenwork_test`). O script especifica a URL do banco isolado explicitamente. A senha existente do PostgreSQL deve estar configurada; não é necessário redefini-la. O modo `-RecuperarAdmin` é opcional, não padrão.
- Consulte http://localhost:8080/api/health e confirme `nomeBanco: marcenwork_test` antes de entrar ou registrar qualquer dado. O Live Server deve servir `frontend/01-login.html` na porta 5500. Evite abrir o frontend antigo.
- Flyway aplicará a V6 sobre as migrações anteriores. As V1–V5 não foram modificadas. Não execute a revisão contra o banco principal. Se quiser voltar a uma versão anterior, lembre que trocar o ZIP não reverte migrações; mantenha o banco de teste separado.

## 2. Fluxo operacional
1. Tela 25 — cadastre fornecedor e vincule materiais. Um material pode ter vários fornecedores; só um pode ser principal. Desativar fornecedor não apaga seu histórico.
2. Tela 23 — registre recebimento em sua unidade de estoque; selecione o fornecedor vinculado se houver. Para materiais em m², a área de chapas pode ser preenchida a partir de quantidade × comprimento × largura. Exemplo: 10 × 275 × 185 / 10000 = 50,875 m². Confira a quantidade antes de salvar.
3. Cadastre o pedido e seus móveis e medidas. Tela 10 — gere e salve a estimativa geométrica, ou adicione materiais complementares manualmente (ferragens, fita, cola, parafusos). Não há coeficientes inventados. Ao salvar, a API tenta reservar TODOS os materiais daquele item. A reserva não altera o saldo físico.
4. Se faltar material ou uma estimativa precisar de revisão, a estimativa fica salva, mas não há reserva parcial. Uma reserva antiga desse item é liberada se a nova composição não puder ser atendida. Após repor estoque ou corrigir estimativas, utilize **Confirmar reserva de materiais** na Tela 10. Outros itens/pedidos mantêm as próprias reservas.
5. Ao alterar medidas antes da produção, estimativas geométricas criadas nesta revisão são recalculadas usando modelo e margem registrados. Estimativas manuais ou anteriores sem esses metadados são marcadas para conferência. Alterar tipo/características requer nova conferência. Salve/ajuste cada quantidade pendente; a reserva é então tentada novamente. Após início da produção, medidas/estimativas são bloqueadas; utilize retirada complementar ou devolução controlada.
6. Planeje as etapas. Tela 14 ou 15 — ao iniciar CORTE, confirme a retirada física dos materiais. A transação registra as saídas, consome as reservas e atualiza a etapa. Sem reserva integral ou confirmação explícita, não inicia. Montagem e acabamento não repetem baixa. Itens que já haviam iniciado produção antes da revisão não recebem baixa retroativa.
7. Tela 23 — consulte os saldos físico, reservado e disponível, histórico de saídas e eventos de reserva. Os alertas usam saldo disponível; a comparação por pedido considera sua reserva e retirada automática. O botão Fornecedores mostra contatos ativos e reposição para o mínimo.
8. Cancelamento libera somente reservas não consumidas. O administrador pode registrar **Retirada extra** para pedido em produção ou **Devolução** de material reaproveitável, identificando o pedido; a devolução não pode exceder as retiradas automáticas/complementares ainda não devolvidas daquele pedido e material. Saída/ajuste manual não pode consumir estoque reservado. Estoque histórico não é preenchido automaticamente.
9. Entrega e acompanhamento do cliente (Tela 24) permanecem como na versão anterior. A consulta pública usa código individual; acesso externo real exige implantação segura.

## 3. Permissões e segurança
- Administrador: catálogo, fornecedores/vínculos, entradas, estimativas/reservas, saídas, devoluções, ajustes e administração. Funcionário: leitura de estoque/fornecedores e confirmação de retirada ao atualizar etapa; sem acesso a cadastros ou movimentos administrativos. A API mantém o filtro de permissões, não depende apenas de ocultar botões.
- As escritas relacionadas a reservas e estoque usam transações e um bloqueio transacional PostgreSQL compartilhado; há restrições de unicidade para reserva e baixa automática. A serialização é propositalmente simples para pequena marcenaria.
- Estoque por área não assegura viabilidade geométrica de corte; chapas, peças e retalhos não são rastreados individualmente. Compras, precificação e plano de corte industrial seguem fora do escopo.
- Animações apenas CSS, duração 130–180 ms, sem dependências adicionais, respeitando preferência de movimento reduzido.

## 4. Verificação recomendada (curta, somente banco isolado)
1. Compile o backend (`mvn test` na pasta backend) e inicie conforme seção 1. Faça login com as credenciais existentes; recuperação de senha continua opcional se necessária.
2. Cadastre fornecedor e material em m², vincule-os e registre 50,875 m² de entrada. Crie pedido/item de teste com estimativa de 4,950 m². Confira físico 50,875, reservado 4,950, disponível 45,925.
3. Salve novamente a mesma estimativa: não duplica reserva. Confirme retirada ao iniciar Corte: físico 45,925, reservado zero, disponível 45,925. Uma repetição deve ser rejeitada; demais etapas não realizam nova baixa.
4. Crie outro item com estoque insuficiente: estimativa salva sem reserva, corte bloqueado. Reponha estoque e confirme reserva. Cancele antes da retirada: reserva liberada, sem alterar saldo físico.
5. Teste alteração de medidas e revisão de materiais manuais. Verifique que funcionário não cadastra fornecedor nem registra saída manual. Confira histórico e devolução limitada. Estes são critérios de aceitação, não resultados já comprovados.

## 5. Documentação e validação
- `IMPACTO_DOCUMENTACAO_ETAPA06.md` inclui o complemento de DDE, ERS, DEM e wireframes.
- `VALIDACAO_ETAPA06_REVISAO.txt` registra verificações efetivamente executadas e limitações.
- `ReservaEstoqueTest.java` e `EstoqueControllerTest.java` incluem casos de unidade para falta de saldo, reserva, idempotência, revisão e bloqueio de saída. O Playwright anterior foi preservado, mas não executado nem ampliado para cobrir integralmente esta revisão.
- `LEIA_PRIMEIRO_ETAPA06.md` documenta a primeira versão da Etapa 6; esta revisão prevalece em caso de diferenças.
