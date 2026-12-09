package br.com.marcenwork.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.math.BigDecimal;
import java.util.List;
import br.com.marcenwork.service.EstimativaGeometrica.*;

class EstimativaGeometricaTest {
    private final Dimensoes mesa = new Dimensoes(1,
        new BigDecimal("500"), new BigDecimal("75"), new BigDecimal("90"));

    @Test void calculaTampoMesaComPerda() {
        Resultado r = EstimativaGeometrica.calcular(Modelo.TAMPO_MESA, new BigDecimal("10"), List.of(mesa));
        assertEquals(0, r.areaLiquidaM2().compareTo(new BigDecimal("4.5")));
        assertEquals(0, r.areaComPerdaM2().compareTo(new BigDecimal("4.95")));
        assertEquals(0, r.bordaLinearMetros().compareTo(new BigDecimal("11.8")));
    }

    @Test void calculaPainel() {
        Resultado r = EstimativaGeometrica.calcular(Modelo.PAINEL, BigDecimal.ZERO, List.of(mesa));
        assertEquals(0, r.areaLiquidaM2().compareTo(new BigDecimal("3.75")));
    }

    @Test void rejeitaPerdaForaDosLimites() {
        assertThrows(IllegalArgumentException.class, () ->
            EstimativaGeometrica.calcular(Modelo.PAINEL, new BigDecimal("40"), List.of(mesa)));
    }
}
