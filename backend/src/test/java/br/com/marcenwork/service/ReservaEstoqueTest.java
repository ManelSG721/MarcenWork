package br.com.marcenwork.service;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ReservaEstoqueTest {
    private static final String ESTIMATIVAS="SELECT id_material,quantidade_estimada FROM item_material WHERE id_item=? ORDER BY id_material";
    private static final String RESERVAS="SELECT id_material,quantidade FROM reserva_material WHERE id_item=? ORDER BY id_material";
    private static final String DISPONIVEL="""
            SELECT COALESCE((SELECT SUM(CASE WHEN tipo='ENTRADA' THEN quantidade ELSE -quantidade END) FROM movimentacao_estoque WHERE id_material=?),0)
            -COALESCE((SELECT SUM(quantidade) FROM reserva_material WHERE id_material=?),0)
            """;
    private JdbcTemplate base(){
        JdbcTemplate j=mock(JdbcTemplate.class);
        when(j.queryForObject("SELECT count(*) FROM etapa_producao WHERE id_item=? AND status<>'PENDENTE'",Integer.class,1)).thenReturn(0);
        when(j.queryForObject("SELECT p.status FROM pedido p JOIN item_pedido i ON i.id_pedido=p.id_pedido WHERE i.id_item=?",String.class,1)).thenReturn("PENDENTE");
        when(j.queryForObject("SELECT count(*) FROM item_material WHERE id_item=? AND revisao_necessaria",Integer.class,1)).thenReturn(0);
        when(j.queryForList(ESTIMATIVAS,1)).thenReturn(List.of(Map.of("id_material",2,"quantidade_estimada",new BigDecimal("4.950"))));
        when(j.queryForList(RESERVAS,1)).thenReturn(List.of());
        when(j.queryForList("DELETE FROM reserva_material WHERE id_item=? RETURNING id_material,quantidade",1)).thenReturn(List.of());
        return j;
    }
    @Test void faltaNaoCriaReserva(){
        JdbcTemplate j=base();when(j.queryForObject(DISPONIVEL,BigDecimal.class,2,2)).thenReturn(new BigDecimal("4"));
        assertFalse(ReservaEstoque.reservar(j,1,3));
        verify(j,never()).update(eq("INSERT INTO reserva_material(id_item,id_material,quantidade) VALUES (?,?,?)"),anyInt(),anyInt(),any(BigDecimal.class));
    }
    @Test void reservaIntegral(){
        JdbcTemplate j=base();when(j.queryForObject(DISPONIVEL,BigDecimal.class,2,2)).thenReturn(new BigDecimal("50.875"));
        assertTrue(ReservaEstoque.reservar(j,1,3));
        verify(j).update("INSERT INTO reserva_material(id_item,id_material,quantidade) VALUES (?,?,?)",1,2,new BigDecimal("4.950"));
    }
    @Test void repetirReservaIdenticaNaoDuplica(){
        JdbcTemplate j=base();when(j.queryForList(RESERVAS,1)).thenReturn(List.of(Map.of("id_material",2,"quantidade",new BigDecimal("4.95"))));
        assertTrue(ReservaEstoque.reservar(j,1,3));
        verify(j,never()).queryForList("DELETE FROM reserva_material WHERE id_item=? RETURNING id_material,quantidade",1);
        verify(j,never()).update(eq("INSERT INTO reserva_material(id_item,id_material,quantidade) VALUES (?,?,?)"),anyInt(),anyInt(),any(BigDecimal.class));
    }
    @Test void corteSemReservaBloqueado(){
        JdbcTemplate j=base();assertThrows(ResponseStatusException.class,()->ReservaEstoque.consumir(j,1,4,3));
    }
    @Test void revisaoPendenteLiberaReserva(){
        JdbcTemplate j=base();when(j.queryForObject("SELECT count(*) FROM item_material WHERE id_item=? AND revisao_necessaria",Integer.class,1)).thenReturn(1);
        assertFalse(ReservaEstoque.reservar(j,1,3));
        verify(j).queryForList("DELETE FROM reserva_material WHERE id_item=? RETURNING id_material,quantidade",1);
    }
}
