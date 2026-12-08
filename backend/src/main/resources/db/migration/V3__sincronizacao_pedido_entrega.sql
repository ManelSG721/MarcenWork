-- Permite diferenciar producao concluida de transporte e entrega concluida.
-- Mantem CONCLUIDO por compatibilidade com a Etapa 03 (equivale a pronto para entrega).
-- Esta migracao e aplicada automaticamente pelo Flyway, sem recriar tabelas.
ALTER TABLE pedido DROP CONSTRAINT IF EXISTS pedido_status_check;
ALTER TABLE pedido ADD CONSTRAINT pedido_status_check
    CHECK (status IN ('PENDENTE','EM_PRODUCAO','CONCLUIDO','EM_TRANSPORTE','ENTREGUE','CANCELADO'));

-- Reconciliacao de entregas ja cadastradas antes desta migracao.
UPDATE pedido p SET status = 'ENTREGUE'
FROM entrega e
WHERE e.id_pedido = p.id_pedido
  AND e.status = 'ENTREGUE'
  AND p.status IN ('CONCLUIDO','EM_TRANSPORTE');

UPDATE pedido p SET status = 'EM_TRANSPORTE'
FROM entrega e
WHERE e.id_pedido = p.id_pedido
  AND e.status IN ('EM_TRANSPORTE','PROBLEMA_NA_ENTREGA')
  AND p.status = 'CONCLUIDO';
