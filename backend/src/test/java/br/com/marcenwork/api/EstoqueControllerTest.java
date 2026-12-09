package br.com.marcenwork.api;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EstoqueControllerTest {
    private static final String BLOQUEIO="SELECT id_material FROM material WHERE id_material=? FOR UPDATE";
    private static final String SALDO="""
            SELECT COALESCE((SELECT SUM(CASE WHEN tipo='ENTRADA' THEN quantidade ELSE -quantidade END) FROM movimentacao_estoque WHERE id_material=?),0)
            -COALESCE((SELECT SUM(quantidade) FROM reserva_material WHERE id_material=?),0)
            """;
    @Test void bloqueiaSaidaSuperiorAoSaldo() {
        JdbcTemplate jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForList(BLOQUEIO,1)).thenReturn(List.of(Map.of("id_material",1)));
        when(jdbc.queryForObject(SALDO,BigDecimal.class,1,1)).thenReturn(new BigDecimal("2"));
        var controller=new EstoqueController(jdbc);
        var e=assertThrows(ResponseStatusException.class,()->controller.movimentar(1,
            new EstoqueController.Movimento("SAIDA",new BigDecimal("3"),"Consumo",null,null,null),new MockHttpServletRequest()));
        assertEquals(409,e.getStatusCode().value());
        verify(jdbc).queryForList(BLOQUEIO,1);
        verify(jdbc).queryForObject(SALDO,BigDecimal.class,1,1);
        verify(jdbc,never()).queryForMap(anyString(),any(Object[].class));
    }
    @Test void materialInexistenteNaoGeraMovimento() {
        JdbcTemplate jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForList(BLOQUEIO,99)).thenReturn(List.of());
        var e=assertThrows(ResponseStatusException.class,()->new EstoqueController(jdbc).movimentar(99,
            new EstoqueController.Movimento("ENTRADA",BigDecimal.ONE,"Compra",null,null,null),new MockHttpServletRequest()));
        assertEquals(404,e.getStatusCode().value());
        verify(jdbc).queryForList(BLOQUEIO,99);verify(jdbc,never()).queryForMap(anyString(),any(Object[].class));
    }
}
