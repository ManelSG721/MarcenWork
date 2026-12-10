package br.com.marcenwork.service;

import org.springframework.jdbc.core.JdbcTemplate;

/** Deve ser chamada dentro da transação que detém ReservaEstoque.lock. */
public final class ConclusaoProducao {
    private ConclusaoProducao() {}

    public static boolean concluirSeCompleto(JdbcTemplate jdbc, Integer pedidoId) {
        return jdbc.update("""
            UPDATE pedido p SET status = 'CONCLUIDO'
            WHERE p.id_pedido = ? AND p.status IN ('PENDENTE','EM_PRODUCAO')
              AND EXISTS (SELECT 1 FROM item_pedido i WHERE i.id_pedido = p.id_pedido)
              AND NOT EXISTS (
                  SELECT 1 FROM item_pedido i WHERE i.id_pedido = p.id_pedido
                    AND (SELECT COUNT(DISTINCT e.nome_etapa) FROM etapa_producao e
                         WHERE e.id_item = i.id_item AND e.status = 'CONCLUIDA'
                           AND e.nome_etapa IN ('CORTE','MONTAGEM','ACABAMENTO')) <> 3
              )
            """, pedidoId) == 1;
    }
}
