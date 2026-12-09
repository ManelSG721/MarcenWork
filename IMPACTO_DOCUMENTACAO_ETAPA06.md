# Impacto acadêmico — proposta de atualização DDE, ERS e DEM

Complemento para revisar com os documentos acadêmicos existentes. Não substitui DDE/ERS/DEM oficiais nem inventa numeração definitiva de requisitos. A entrevista qualitativa relatou controle manual, madeiras com dimensões variadas, materiais complementares, contato manual com fornecedores, responsáveis por corte/montagem/acabamento, prazos variáveis e comunicação direta. A implementação trata esses pontos dentro do escopo já definido.

| Requisito proposto | Comportamento |
|---|---|
| RF Estoque | Consultar catálogo, saldo, mínimo, largura/espessura; registrar entrada/saída, histórico, motivo, vínculo opcional ao pedido. |
| RF Disponibilidade | Comparar estimativa total de cada material por pedido com o saldo na mesma unidade. |
| RF Indicadores | Consultar materiais críticos, movimentações por período e etapas atrasadas. |
| RF Acompanhamento | Administrador gera/revoga código por pedido; cliente consulta estado, etapas, prazo e entrega com código válido. |
| RF Histórico | Registrar responsável de cada etapa e usuário autenticado, data, transição e observação no histórico. |
| RN Estoque | Quantidade positiva; saldo não negativo; unidade não pode mudar quando houver vínculos; estimar não baixa estoque. |
| RN Acesso | Administrador grava estoque e emite/revoga códigos; funcionário consulta estoque e mantém operações já permitidas de produção/entrega. |
| RN Acompanhamento | Código aleatório de 32 bytes, válido 30 dias, hash armazenado, revogação/rotação, escopo somente do pedido. |
| RN Atraso | Conclusão de etapa fora do prazo requer justificativa; ordem das etapas permanece. |
| RNF Segurança | Sem senha fixa, sem expor informações internas; validação no servidor; ambiente local, publicação remota depende de HTTPS. |

## DEM — adições

- MATERIAL: estoque_minimo NUMERIC(12,3), largura_mm NUMERIC(12,3) opcional, espessura_mm NUMERIC(12,3) opcional. Saldo derivado da soma de entradas menos saídas.
- MOVIMENTACAO_ESTOQUE: id_movimentacao BIGINT PK, id_material FK obrigatório, tipo, quantidade, motivo, id_pedido FK opcional, id_usuario FK obrigatório, data_movimentacao TIMESTAMPTZ. MATERIAL 1:N MOVIMENTACAO_ESTOQUE; PEDIDO 0:N MOVIMENTACAO_ESTOQUE (cada movimento liga-se a 0..1 pedido); USUARIO 1:N MOVIMENTACAO_ESTOQUE.
- ACESSO_ACOMPANHAMENTO: id_pedido PK/FK, token_hash UNIQUE, expira_em, criado_por FK USUARIO. PEDIDO 1:0..1 ACESSO_ACOMPANHAMENTO; USUARIO 1:N ACESSO_ACOMPANHAMENTO. Não é uma entidade de cliente autenticado; é acesso restrito a um pedido.
- HISTORICO_ETAPA: observacao TEXT opcional; eventos anteriores não são reconstruídos. ETAPA_PRODUCAO mantém o responsável já existente.
- Telas 23 (estoque) e 24 (consulta de cliente), inclusão de modais em login, estoque, estimativa e detalhes do pedido, mais ajustes nas telas de produção e relatórios. Atualizar wireframes e revisar RF/RN/RNF oficiais em conjunto.

## Fora do escopo nesta etapa

Sem alteração automática de saldos por status, plano de corte avançado, precificação, gestão de compras ou integração de fornecedores. A justificativa de atraso é registrada; retrabalho formal com reabertura de etapas seria uma ampliação das regras de sequência e permanece fora do escopo. Acompanhamento em aparelho remoto depende de implantação segura; não faz parte da versão local de demonstração.


## Complemento da revisão: fornecedores, reservas e retirada
- DDE: acrescentar gestão simplificada de fornecedores, entrada vinculada, saldo físico/reservado/disponível, reserva integral por item, baixa na confirmação da retirada, liberação no cancelamento e devolução/retirada complementar manual.
- ERS: administrador cadastra/edita/desativa fornecedores, gerencia vínculos N:N (no máximo um principal por material), confirma reservas e registra movimentos manuais. Funcionário consulta e confirma retirada ao iniciar Corte, com baixa automática transacional. Estimativa não é consumo. Reserva insuficiente mantém estimativa salva sem reserva parcial; produção bloqueada. Mudança de medidas recalcula geometria registrada e exige revisão de quantidades manuais; cancelamento libera somente reserva não consumida.
- DEM: FORNECEDOR, MATERIAL_FORNECEDOR (PK composta), RESERVA_MATERIAL (PK composta item/material), HISTORICO_RESERVA; MOVIMENTACAO_ESTOQUE recebe FKs opcionais fornecedor e item; ITEM_MATERIAL recebe metadados de geometria e flag de revisão. V6 aditiva.
- Wireframes: Tela 25 (Fornecedores), modais de cadastro e vínculos; Tela 23 apresenta três saldos e histórico de reservas; Tela 10 apresenta disponibilidade e situação da reserva; Tela 14/15 confirma retirada. Total de 25 telas.
- Manter o controle de estoque por unidade de material, sem plano de corte, compras automáticas, financeiro ou portal autenticado do cliente.
