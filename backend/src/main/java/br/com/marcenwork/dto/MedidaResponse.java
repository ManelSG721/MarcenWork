package br.com.marcenwork.dto;
import java.math.BigDecimal;
public record MedidaResponse(Integer idMedida, Integer idItem,
    BigDecimal largura, BigDecimal altura, BigDecimal profundidade) {}
