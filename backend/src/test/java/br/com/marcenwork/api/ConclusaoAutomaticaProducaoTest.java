package br.com.marcenwork.api;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ConclusaoAutomaticaProducaoTest {
    private static final int ETAPA = 10, ITEM = 20, PEDIDO = 30, USUARIO = 40;

    private JdbcTemplate preparar(String etapaStatus, String pedidoStatus) {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        Map<String, Object> etapa = Map.of("id_item", ITEM, "nome_etapa", "ACABAMENTO", "status", etapaStatus);
        when(jdbc.queryForList("SELECT * FROM etapa_producao WHERE id_etapa=? FOR UPDATE", ETAPA))
            .thenReturn(List.of(etapa));
        when(jdbc.queryForList("SELECT * FROM etapa_producao WHERE id_etapa = ?", ETAPA))
            .thenReturn(List.of(etapa));
        when(jdbc.queryForList("SELECT id_pedido FROM item_pedido WHERE id_item = ?", ITEM))
            .thenReturn(List.of(Map.of("id_pedido", PEDIDO)));
        when(jdbc.queryForObject("SELECT status FROM pedido WHERE id_pedido = ?", String.class, PEDIDO))
            .thenReturn(pedidoStatus);
        when(jdbc.queryForObject("SELECT count(*) FROM usuario WHERE id_usuario = ? AND ativo = TRUE", Integer.class, USUARIO))
            .thenReturn(1);
        when(jdbc.queryForObject(contains("WHERE id_item = ? AND nome_etapa = ? AND status = 'CONCLUIDA'"), eq(Integer.class), eq(ITEM), eq("MONTAGEM")))
            .thenReturn(1);
        when(jdbc.queryForObject("SELECT prazo<CURRENT_DATE FROM etapa_producao WHERE id_etapa=?", Boolean.class, ETAPA))
            .thenReturn(false);
        return jdbc;
    }

    private void atualizar(JdbcTemplate jdbc, String status) {
        MockHttpServletRequest http = new MockHttpServletRequest();
        http.setAttribute("mw.usuarioId", USUARIO);
        new ProducaoController(jdbc).atualizar(ETAPA,
            new ProducaoController.StatusRequest(status, USUARIO, null, false), http);
    }

    @Test void verificaConclusaoDoPedidoAoConcluirEtapa() {
        JdbcTemplate jdbc = preparar("EM_ANDAMENTO", "EM_PRODUCAO");
        atualizar(jdbc, "CONCLUIDA");
        verify(jdbc).update(contains("UPDATE pedido p SET status = 'CONCLUIDO'"), eq(PEDIDO));
    }

    @Test void naoConcluiPedidoAoIniciarEtapa() {
        JdbcTemplate jdbc = preparar("PENDENTE", "EM_PRODUCAO");
        atualizar(jdbc, "EM_ANDAMENTO");
        verify(jdbc, never()).update(contains("UPDATE pedido p SET status = 'CONCLUIDO'"), eq(PEDIDO));
    }

    @Test void permiteConclusaoDiretaQuandoDependenciaConcluida() {
        JdbcTemplate jdbc = preparar("PENDENTE", "EM_PRODUCAO");
        atualizar(jdbc, "CONCLUIDA");
        verify(jdbc).update(contains("UPDATE pedido p SET status = 'CONCLUIDO'"), eq(PEDIDO));
        verify(jdbc, never()).update(contains("data_inicio = CURRENT_DATE"), any(), eq(ETAPA));
    }

    @Test void bloqueiaConclusaoDiretaSemDependencia() {
        JdbcTemplate jdbc = preparar("PENDENTE", "EM_PRODUCAO");
        when(jdbc.queryForObject(contains("WHERE id_item = ? AND nome_etapa = ? AND status = 'CONCLUIDA'"), eq(Integer.class), eq(ITEM), eq("MONTAGEM"))).thenReturn(0);
        assertThrows(ResponseStatusException.class, () -> atualizar(jdbc, "CONCLUIDA"));
        verify(jdbc, never()).update(contains("UPDATE pedido p SET status = 'CONCLUIDO'"), eq(PEDIDO));
    }

    @Test void pedidoCanceladoNaoPodeSerAlterado() {
        JdbcTemplate jdbc = preparar("EM_ANDAMENTO", "CANCELADO");
        assertThrows(ResponseStatusException.class, () -> atualizar(jdbc, "CONCLUIDA"));
        verify(jdbc, never()).update(contains("UPDATE pedido p SET status = 'CONCLUIDO'"), eq(PEDIDO));
    }
}
