package br.com.marcenwork.api;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import java.util.*;

/** Indicadores calculados no PostgreSQL; ainda sem interface de relatorios integrada. */
@RestController
@RequestMapping("/api/relatorios")
public class RelatorioController {
    private final JdbcTemplate jdbc;
    public RelatorioController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @GetMapping("/resumo")
    public Map<String,Object> resumo() {
        Map<String,Object> dados = new LinkedHashMap<>();
        dados.put("totalClientes", contar("SELECT count(*) FROM cliente"));
        dados.put("totalPedidos", contar("SELECT count(*) FROM pedido"));
        dados.put("totalItens", contar("SELECT count(*) FROM item_pedido"));
        dados.put("totalEntregas", contar("SELECT count(*) FROM entrega"));
        dados.put("pedidosAtrasados", contar("""
            SELECT count(*) FROM pedido WHERE prazo_entrega < CURRENT_DATE
            AND status NOT IN ('ENTREGUE','CANCELADO')
            """));
        dados.put("etapasAtrasadas", contar("SELECT count(*) FROM etapa_producao e JOIN item_pedido i ON i.id_item=e.id_item JOIN pedido p ON p.id_pedido=i.id_pedido WHERE e.status<>'CONCLUIDA' AND e.prazo<CURRENT_DATE AND p.status IN ('PENDENTE','EM_PRODUCAO')"));
        dados.put("etapasPendentes", contar("SELECT count(*) FROM etapa_producao WHERE status = 'PENDENTE'"));
        dados.put("etapasEmAndamento", contar("SELECT count(*) FROM etapa_producao WHERE status = 'EM_ANDAMENTO'"));
        dados.put("etapasConcluidas", contar("SELECT count(*) FROM etapa_producao WHERE status = 'CONCLUIDA'"));
        dados.put("pedidosPorStatus", agrupar("SELECT status, count(*) AS total FROM pedido GROUP BY status ORDER BY status"));
        dados.put("entregasPorStatus", agrupar("SELECT status, count(*) AS total FROM entrega GROUP BY status ORDER BY status"));
        return dados;
    }

    @GetMapping("/pedidos-atrasados")
    public List<Map<String,Object>> pedidosAtrasados() {
        return jdbc.queryForList("""
            SELECT p.id_pedido AS "idPedido", c.nome AS "cliente", p.descricao,
                   p.prazo_entrega AS "prazoEntrega", p.status,
                   (CURRENT_DATE - p.prazo_entrega) AS "diasAtraso"
            FROM pedido p JOIN cliente c ON c.id_cliente = p.id_cliente
            WHERE p.prazo_entrega < CURRENT_DATE
              AND p.status NOT IN ('ENTREGUE','CANCELADO')
            ORDER BY p.prazo_entrega ASC
            """);
    }

    @GetMapping("/producao")
    public List<Map<String,Object>> producao() {
        return jdbc.queryForList("""
            SELECT e.nome_etapa AS "etapa", e.status, count(*) AS "quantidade"
            FROM etapa_producao e
            GROUP BY e.nome_etapa, e.status
            ORDER BY CASE e.nome_etapa WHEN 'CORTE' THEN 1 WHEN 'MONTAGEM' THEN 2 ELSE 3 END, e.status
            """);
    }

    @GetMapping("/etapas-atrasadas")
    public List<Map<String,Object>> etapasAtrasadas() {
        return jdbc.queryForList("""
            SELECT e.id_etapa AS "idEtapa",p.id_pedido AS "idPedido",i.nome AS movel,
                e.nome_etapa AS etapa,e.prazo,e.status,u.nome AS responsavel,
                CURRENT_DATE-e.prazo AS "diasAtraso"
            FROM etapa_producao e JOIN item_pedido i ON i.id_item=e.id_item
            JOIN pedido p ON p.id_pedido=i.id_pedido LEFT JOIN usuario u ON u.id_usuario=e.id_usuario
            WHERE e.status<>'CONCLUIDA' AND e.prazo<CURRENT_DATE AND p.status IN ('PENDENTE','EM_PRODUCAO')
            ORDER BY e.prazo,e.id_etapa
            """);
    }

    private long contar(String sql) {
        Long total = jdbc.queryForObject(sql, Long.class);
        return total == null ? 0 : total;
    }
    private Map<String,Long> agrupar(String sql) {
        Map<String,Long> resultado = new LinkedHashMap<>();
        jdbc.query(sql, rs -> { resultado.put(rs.getString("status"), rs.getLong("total")); });
        return resultado;
    }
}
