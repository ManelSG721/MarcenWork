package br.com.marcenwork.api;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class AcompanhamentoLimiteTest {
    @Test void bloqueiaAposCincoConsultasInvalidasAoMesmoPedido() {
        var controller = new AcompanhamentoController(mock(JdbcTemplate.class));
        var consulta = new AcompanhamentoController.Consulta(1, "0123");
        for (int i=0; i<5; i++) {
            assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> controller.consultar(consulta)).getStatusCode());
        }
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, assertThrows(ResponseStatusException.class,
            () -> controller.consultar(consulta)).getStatusCode());
    }
}
